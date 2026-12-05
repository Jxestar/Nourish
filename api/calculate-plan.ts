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

    const {
      age,
      sex,
      heightCm,
      weightKg,
      targetWeightKg,
      activityLevel,
      goal,
    } = (rawBody ?? {}) as {
      age?: number;
      sex?: string;
      heightCm?: number;
      weightKg?: number;
      targetWeightKg?: number;
      activityLevel?: string;
      goal?: string;
    };

    const parsedAge = Number(age);
    const parsedHeight = Number(heightCm);
    const parsedWeight = Number(weightKg);

    if (
      !Number.isFinite(parsedAge) ||
      parsedAge < 13 ||
      parsedAge > 110 ||
      !Number.isFinite(parsedHeight) ||
      parsedHeight < 100 ||
      parsedHeight > 250 ||
      !Number.isFinite(parsedWeight) ||
      parsedWeight < 30 ||
      parsedWeight > 300
    ) {
      res.status(400).json({
        error: 'Please enter valid age (13–110), height (100–250 cm), and weight (30–300 kg).',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'AI calculator is not configured yet. Please add GEMINI_API_KEY in Vercel Environment Variables and redeploy.',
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

    const safeGoal = String(goal || 'maintain_weight').slice(0, 40);
    const safeActivity = String(activityLevel || 'moderate').slice(0, 40);
    const safeSex = String(sex || 'unspecified').slice(0, 30);
    const parsedTarget =
      targetWeightKg && Number.isFinite(Number(targetWeightKg))
        ? Number(targetWeightKg)
        : undefined;

    const userPrompt = [
      'Calculate a personalized daily nutrition and hydration plan using evidence-based Mifflin-St Jeor BMR and TDEE methodology.',
      `Profile: Age ${parsedAge} years, Sex: ${safeSex}, Height: ${parsedHeight} cm, Current Weight: ${parsedWeight} kg${parsedTarget ? `, Target Weight: ${parsedTarget} kg` : ''}.`,
      `Activity Level: ${safeActivity}.`,
      `Primary Goal: ${safeGoal} (options include lose_weight, maintain_weight, gain_muscle, gain_weight, recomposition).`,
      'Ensure dailyCalories is safe and realistic (never below 1200 kcal), proteinG is appropriately tailored (higher for gain_muscle, lose_weight, and recomposition), and 4*proteinG + 4*carbsG + 9*fatG closely matches dailyCalories.',
      'Also recommend dailyWaterMl (typically 2000-4000 ml adjusted for weight and activity).',
    ].join('\n');

    const callPlanModel = async (modelName: string) => {
      const config: Record<string, unknown> = {
        systemInstruction:
          'You are a registered sports dietitian. Return strictly valid JSON matching the requested schema. Keep rationale concise (2 sentences) and tips short and practical.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dailyCalories: {type: Type.NUMBER, description: 'Recommended daily kilocalories.'},
            proteinG: {type: Type.NUMBER, description: 'Daily protein target in grams.'},
            carbsG: {type: Type.NUMBER, description: 'Daily carbohydrates target in grams.'},
            fatG: {type: Type.NUMBER, description: 'Daily dietary fat target in grams.'},
            dailyWaterMl: {type: Type.NUMBER, description: 'Recommended daily water intake in ml.'},
            estimatedBmr: {type: Type.NUMBER, description: 'Estimated Basal Metabolic Rate (kcal).'},
            estimatedTdee: {
              type: Type.NUMBER,
              description: 'Estimated Total Daily Energy Expenditure (kcal).',
            },
            weeklyPaceLabel: {
              type: Type.STRING,
              description:
                'Short label for expected pace, e.g. "~0.4 kg / week steady loss" or "Lean surplus (+250 kcal)".',
            },
            rationale: {
              type: Type.STRING,
              description: 'Concise 2-sentence explanation tailored to the user profile and goal.',
            },
            tips: {
              type: Type.ARRAY,
              description: 'Three short, practical nutrition and hydration tips.',
              items: {type: Type.STRING},
            },
          },
          required: [
            'dailyCalories',
            'proteinG',
            'carbsG',
            'fatG',
            'dailyWaterMl',
            'estimatedBmr',
            'estimatedTdee',
            'weeklyPaceLabel',
            'rationale',
            'tips',
          ],
        },
      };
      if (modelName === 'gemini-4-hydrogen') {
        config.thinkingConfig = {thinkingLevel: ThinkingLevel.LOW};
      }

      const resp = await ai.models.generateContent({
        model: modelName,
        contents: [{role: 'user', parts: [{text: userPrompt}]}],
        config,
      });
      const rawText = (resp.text ?? '').trim();
      if (!rawText) throw new Error('Empty response from Gemini');
      return extractJson(rawText) as {
        dailyCalories: number;
        proteinG: number;
        carbsG: number;
        fatG: number;
        dailyWaterMl: number;
        estimatedBmr: number;
        estimatedTdee: number;
        weeklyPaceLabel: string;
        rationale: string;
        tips: string[];
      };
    };

    let result;
    try {
      result = await callPlanModel('gemini-3.1-flash-lite');
    } catch (primaryErr) {
      const primaryMsg = primaryErr instanceof Error ? primaryErr.message : '';
      if (
        primaryMsg.includes('API_KEY_INVALID') ||
        primaryMsg.includes('PERMISSION_DENIED') ||
        primaryMsg.includes('403')
      ) {
        throw primaryErr;
      }
      result = await callPlanModel('gemini-4-hydrogen');
    }

    res.status(200).json({
      dailyCalories: Math.max(
        1200,
        Math.min(6000, Math.round(Number(result.dailyCalories) || 2000)),
      ),
      proteinG: Math.max(40, Math.min(400, Math.round(Number(result.proteinG) || 140))),
      carbsG: Math.max(40, Math.min(800, Math.round(Number(result.carbsG) || 220))),
      fatG: Math.max(30, Math.min(250, Math.round(Number(result.fatG) || 65))),
      dailyWaterMl: Math.max(
        1500,
        Math.min(5000, Math.round((Number(result.dailyWaterMl) || 2500) / 50) * 50),
      ),
      estimatedBmr: Math.max(900, Math.round(Number(result.estimatedBmr) || 1600)),
      estimatedTdee: Math.max(1200, Math.round(Number(result.estimatedTdee) || 2200)),
      weeklyPaceLabel: String(result.weeklyPaceLabel || 'Balanced daily target').slice(0, 70),
      rationale: String(
        result.rationale || 'Personalized targets calculated from your stats and goal.',
      ).slice(0, 420),
      tips: Array.isArray(result.tips)
        ? result.tips.slice(0, 3).map((t) => String(t).slice(0, 140))
        : [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('Plan calculation error:', err);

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
        error: 'Rate limit reached for AI plan calculation. Please wait a moment and try again.',
      });
      return;
    }

    res.status(500).json({
      error: 'Unable to calculate your AI nutrition plan right now. Please try again.',
    });
  }
}
