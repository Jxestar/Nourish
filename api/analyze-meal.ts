import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (data: unknown) => void;
}

function extractJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Model returned malformed JSON');
  }
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({error: 'Method not allowed'});
      return;
    }

    let rawBody = req.body;
    if (typeof rawBody === 'string') {
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        res.status(400).json({error: 'Invalid JSON request body.'});
        return;
      }
    }

    const {description, imageBase64, mimeType} = (rawBody ?? {}) as {
      description?: string;
      imageBase64?: string;
      mimeType?: string;
    };

    const cleanDescription = typeof description === 'string' ? description.trim() : '';
    const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;

    if (!cleanDescription && !hasImage) {
      res.status(400).json({
        error: 'Please provide a meal photo or a short description of what you ate.',
      });
      return;
    }

    if (cleanDescription.length > 1000) {
      res.status(400).json({
        error: 'Meal description is too long. Please keep it under 1,000 characters.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'AI meal scanning is not configured yet. Please add GEMINI_API_KEY in Vercel Environment Variables and redeploy.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const parts: Array<
      | {text: string}
      | {inlineData: {mimeType: string; data: string}}
    > = [];

    if (hasImage) {
      const allowedMimeTypes = new Set([
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif',
      ]);
      const resolvedMime =
        typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
          ? mimeType
          : 'image/jpeg';
      const strippedBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;
      parts.push({
        inlineData: {
          mimeType: resolvedMime,
          data: strippedBase64,
        },
      });
    }

    const promptLines = [
      'Analyze this meal and break it into individual food items with USDA-aligned nutrition estimates.',
      cleanDescription
        ? `User meal notes: "${cleanDescription}"`
        : 'Identify all visible food and drink components from the photo and estimate realistic serving sizes.',
      'Round calories to whole integers and protein, carbs, fat, and fiber to 1 decimal place.',
      'Keep each name under 6 words and each servingLabel concise (e.g., "1 bowl (280 g)", "2 large eggs", "12 oz").',
    ];
    parts.push({text: promptLines.join('\n')});

    const callModel = async (modelName: string) => {
      const config: Record<string, unknown> = {
        systemInstruction:
          'You are a fast, accurate nutrition calculator. Return strictly valid JSON matching the schema with concise item names and serving labels. Never include commentary or scratchpad text inside JSON string fields. Estimate realistic portions where calories roughly equal 4*protein + 4*carbs + 9*fat.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Brief one-sentence nutrition summary.',
            },
            items: {
              type: Type.ARRAY,
              description: 'Individual food items detected in the meal.',
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {type: Type.STRING, description: 'Short food item name.'},
                  servingLabel: {
                    type: Type.STRING,
                    description: 'Short serving size such as "1 cup (200 g)" or "2 eggs".',
                  },
                  calories: {type: Type.NUMBER, description: 'Total kilocalories.'},
                  protein: {type: Type.NUMBER, description: 'Protein in grams.'},
                  carbs: {type: Type.NUMBER, description: 'Carbohydrates in grams.'},
                  fat: {type: Type.NUMBER, description: 'Total fat in grams.'},
                  fiber: {type: Type.NUMBER, description: 'Dietary fiber in grams.'},
                },
                required: ['name', 'servingLabel', 'calories', 'protein', 'carbs', 'fat'],
              },
            },
          },
          required: ['summary', 'items'],
        },
      };
      if (modelName === 'gemini-4-hydrogen') {
        config.thinkingConfig = {thinkingLevel: ThinkingLevel.LOW};
      }

      const resp = await ai.models.generateContent({
        model: modelName,
        contents: [{role: 'user', parts}],
        config,
      });
      const rawText = (resp.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response from Gemini');
      }
      return extractJson(rawText) as {
        summary?: string;
        items?: Array<{
          name: string;
          servingLabel: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          fiber?: number;
        }>;
      };
    };

    let parsed;
    try {
      parsed = await callModel('gemini-3.1-flash-lite');
    } catch (primaryErr) {
      const primaryMsg = primaryErr instanceof Error ? primaryErr.message : '';
      if (
        primaryMsg.includes('API_KEY_INVALID') ||
        primaryMsg.includes('PERMISSION_DENIED') ||
        primaryMsg.includes('403')
      ) {
        throw primaryErr;
      }
      parsed = await callModel('gemini-4-hydrogen');
    }

    const sanitizedItems = (parsed.items ?? []).map((item) => ({
      name: String(item.name || 'Food item').slice(0, 80),
      servingLabel: String(item.servingLabel || '1 serving').slice(0, 48),
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      protein: Math.max(0, Math.round((Number(item.protein) || 0) * 10) / 10),
      carbs: Math.max(0, Math.round((Number(item.carbs) || 0) * 10) / 10),
      fat: Math.max(0, Math.round((Number(item.fat) || 0) * 10) / 10),
      fiber: Math.max(0, Math.round((Number(item.fiber) || 0) * 10) / 10),
    }));

    res.status(200).json({
      summary: parsed.summary || 'Estimated nutrition breakdown',
      items: sanitizedItems,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('Meal analysis error:', err);

    if (
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED') ||
      message.includes('403')
    ) {
      res.status(403).json({
        error: 'Gemini API key was rejected. Please verify your GEMINI_API_KEY secret.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Rate limit reached for AI scanning. Please wait a moment and try again.',
      });
      return;
    }

    res.status(500).json({
      error: 'Unable to analyze that meal right now. Please try again or enter macros manually.',
    });
  }
}
