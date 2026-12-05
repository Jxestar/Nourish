import 'dotenv/config';
import express from 'express';
import {createServer as createHttpServer} from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '12mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok'});
  });

  app.post('/api/analyze-meal', async (req, res) => {
    try {
      const {description, imageBase64, mimeType} = req.body as {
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

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI meal scanning is not configured yet. Please check your Gemini API key in Settings > Secrets, or log your meal using Search or Manual entry.',
        });
        return;
      }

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

      const extractJson = (raw: string) => {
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
      };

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
                    name: {
                      type: Type.STRING,
                      description: 'Short food item name.',
                    },
                    servingLabel: {
                      type: Type.STRING,
                      description: 'Short serving size such as "1 cup (200 g)" or "2 eggs".',
                    },
                    calories: {
                      type: Type.NUMBER,
                      description: 'Total kilocalories.',
                    },
                    protein: {
                      type: Type.NUMBER,
                      description: 'Protein in grams.',
                    },
                    carbs: {
                      type: Type.NUMBER,
                      description: 'Carbohydrates in grams.',
                    },
                    fat: {
                      type: Type.NUMBER,
                      description: 'Total fat in grams.',
                    },
                    fiber: {
                      type: Type.NUMBER,
                      description: 'Dietary fiber in grams.',
                    },
                  },
                  required: [
                    'name',
                    'servingLabel',
                    'calories',
                    'protein',
                    'carbs',
                    'fat',
                  ],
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

      let parsed: {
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
        // Fallback retry with gemini-4-hydrogen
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

      res.json({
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
          error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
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
  });

  app.post('/api/calculate-plan', async (req, res) => {
    try {
      const {
        age,
        sex,
        heightCm,
        weightKg,
        targetWeightKg,
        activityLevel,
        goal,
      } = req.body as {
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

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI calculator is not configured yet. Please check your Gemini API key in Settings > Secrets.',
        });
        return;
      }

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

      const extractJson = (raw: string) => {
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
      };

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
                description: 'Short label for expected pace, e.g. "~0.4 kg / week steady loss" or "Lean surplus (+250 kcal)".',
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

      res.json({
        dailyCalories: Math.max(1200, Math.min(6000, Math.round(Number(result.dailyCalories) || 2000))),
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
        rationale: String(result.rationale || 'Personalized targets calculated from your stats and goal.').slice(0, 420),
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
          error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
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
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.path.startsWith('/api/')) {
        const message = err instanceof Error ? err.message : 'Unexpected server error';
        res.status(400).json({error: message});
        return;
      }
      next(err);
    },
  );

  const httpServer = createHttpServer(app);

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: {server: httpServer},
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nourish server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
