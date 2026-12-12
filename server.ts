import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const VALID_THEMES = ['space', 'ramadan', 'moral', 'ocean'] as const;
const VALID_LANGUAGES = ['english', 'arabic-english', 'bengali-english'] as const;
const VALID_GENDERS = ['Boy', 'Girl'] as const;
const VALID_SCENE_THEMES = [
  'rocket-launch',
  'crescent-sky',
  'ringed-planet',
  'lantern-courtyard',
  'eid-rooftop',
  'starry-desert',
  'forest-path',
  'stone-archway',
  'mountain-dawn',
  'coral-arch',
  'submarine-glide',
  'sunlit-kelp',
  'cozy-home',
  'library-nook',
] as const;

type ThemeId = (typeof VALID_THEMES)[number];
type LanguageId = (typeof VALID_LANGUAGES)[number];

const THEME_DESCRIPTIONS: Record<ThemeId, string> = {
  space:
    "Space Explorer: '[Name]'s Rocket Mission to the Stars' — a wonder-filled journey exploring crescent moons, planets, and constellations while reflecting with gratitude on creation, patience, and curiosity.",
  ramadan:
    "Ramadan & Eid: '[Name] and the Secret of the Eid Crescent' — a heartwarming evening preparing lanterns, sharing kindness with neighbors and parents, and spotting the glowing Eid crescent moon.",
  moral:
    "Moral Adventure: '[Name] and the Lantern of Truth' — a tranquil mountain and forest expedition where honesty, courage, and keeping promises light the path forward.",
  ocean:
    "Ocean Discovery: '[Name]'s Deep Sea Journey' — a calm exploration inside a brass submarine discovering coral gardens, kelp forests, and underwater wonders while practicing stewardship and thankfulness.",
};

const LANGUAGE_INSTRUCTIONS: Record<LanguageId, string> = {
  english:
    'Write in warm, lyrical English tailored to the child’s age. You may naturally include gentle Islamic expressions of gratitude or kindness like "Alhamdulillah", "Bismillah", or "MashaAllah" where fitting.',
  'arabic-english':
    'Write as an Arabic-English bilingual storybook. Each page should contain 2–3 warm English sentences paired naturally with 1–2 simple, heartwarming Arabic sentences (in clear Arabic script with brief English meaning woven gently so parents and children can read together).',
  'bengali-english':
    'Write as a Bengali-English bilingual storybook. Each page should contain 2–3 warm English sentences paired naturally with 1–2 simple, heartwarming Bengali sentences (in clear Bengali script, বাংলা, so families can read both languages together at bedtime).',
};

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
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

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function isModelOrQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return /404|429|not_found|not found|resource_exhausted|quota|rate limit|model|unsupported|overloaded|503/i.test(
    msg
  );
}

async function generateStoryWithRetry(prompt: string, systemInstruction: string) {
  const ai = createGeminiClient();
  const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const;
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Full storybook title including the child name.' },
              subtitle: { type: Type.STRING, description: 'Warm 1-line subtitle describing the bedtime adventure.' },
              dedication: { type: Type.STRING, description: 'Polished dedication message for Page 1.' },
              moralLesson: { type: Type.STRING, description: 'Clear 1-sentence Halal moral takeaway for the child.' },
              pages: {
                type: Type.ARRAY,
                description: 'Exactly 12 sequential story pages.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER, description: 'Page number from 1 to 12.' },
                    heading: { type: Type.STRING, description: 'Short chapter/page heading (2-5 words).' },
                    text: { type: Type.STRING, description: '3 to 5 warm, age-appropriate sentences for this page.' },
                    sceneTheme: {
                      type: Type.STRING,
                      enum: [...VALID_SCENE_THEMES],
                      description: 'Faceless scenic illustration motif matching the page narrative.',
                    },
                    accentColor: {
                      type: Type.STRING,
                      description: 'Hex color accent matching the mood, e.g. #D97706 or #059669 or #1E1B4B.',
                    },
                  },
                  required: ['pageNumber', 'heading', 'text', 'sceneTheme', 'accentColor'],
                },
              },
            },
            required: ['title', 'subtitle', 'dedication', 'moralLesson', 'pages'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        throw new Error('Empty response received from Gemini.');
      }

      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length < 12) {
        throw new Error('Generated story did not include all 12 pages.');
      }

      const pages = parsed.pages.slice(0, 12).map((p: Record<string, unknown>, idx: number) => {
        const scene =
          typeof p.sceneTheme === 'string' &&
          (VALID_SCENE_THEMES as readonly string[]).includes(p.sceneTheme)
            ? p.sceneTheme
            : VALID_SCENE_THEMES[idx % VALID_SCENE_THEMES.length];
        const hex =
          typeof p.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.accentColor)
            ? p.accentColor
            : '#D97706';

        return {
          pageNumber: idx + 1,
          heading: sanitizeText(p.heading, 80) || `Chapter ${idx + 1}`,
          text: sanitizeText(p.text, 1200),
          sceneTheme: scene,
          accentColor: hex,
        };
      });

      return {
        title: sanitizeText(parsed.title, 120),
        subtitle: sanitizeText(parsed.subtitle, 160),
        dedication: sanitizeText(parsed.dedication, 360),
        moralLesson: sanitizeText(parsed.moralLesson, 220),
        pages,
      };
    } catch (err) {
      lastError = err;
      const hasNextModel = i < modelsToTry.length - 1;
      if (hasNextModel && isModelOrQuotaError(err)) {
        continue;
      }
      if (hasNextModel) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'noortales-api' });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    const checkoutUrl =
      process.env.LEMON_SQUEEZY_CHECKOUT_URL?.trim() ||
      process.env.VITE_LEMON_SQUEEZY_CHECKOUT_URL?.trim() ||
      '';
    res.json({
      lemonSqueezyCheckoutUrl: checkoutUrl,
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.post('/api/stories/generate', async (req: Request, res: Response) => {
    try {
      const childName = sanitizeText(req.body?.childName, 40);
      const ageNum = Number(req.body?.age);
      const gender = req.body?.gender;
      const favoriteColor = sanitizeText(req.body?.favoriteColor, 30) || 'Golden Amber';
      const cityCountry = sanitizeText(req.body?.cityCountry, 60);
      const theme = req.body?.theme;
      const language = req.body?.language;
      const dedication = sanitizeText(req.body?.dedication, 320);

      if (!childName || childName.length < 2) {
        res.status(400).json({ error: 'Please enter the child’s name (at least 2 characters).' });
        return;
      }
      if (!Number.isInteger(ageNum) || ageNum < 2 || ageNum > 10) {
        res.status(400).json({ error: 'Age must be a whole number between 2 and 10.' });
        return;
      }
      if (!(VALID_GENDERS as readonly string[]).includes(gender)) {
        res.status(400).json({ error: 'Please select Boy or Girl.' });
        return;
      }
      if (!(VALID_THEMES as readonly string[]).includes(theme)) {
        res.status(400).json({ error: 'Please select a valid adventure theme.' });
        return;
      }
      if (!(VALID_LANGUAGES as readonly string[]).includes(language)) {
        res.status(400).json({ error: 'Please select a valid storybook language.' });
        return;
      }

      const typedTheme = theme as ThemeId;
      const typedLang = language as LanguageId;

      const systemInstruction = [
        'You are the lead children’s author at NoorTales, crafting 100% Halal, gentle, heartwarming personalized bedtime storybooks.',
        'STRICT CONTENT RULES:',
        '- Teach positive Islamic-friendly moral values: honesty, courage, gratitude, kindness to parents, sharing, and curiosity about nature & space.',
        '- STRICTLY NO magic, sorcery, spells, wizards, witches, shirk, fairies, ghosts, scary monsters, violence, or musical instruments.',
        '- Visual scenes must be 100% FACELESS scenery (stars, rockets, crescent moons, lanterns, mountains, forests, coral reefs, submarines, cozy rooms). Never describe close-up faces or animal characters with anthropomorphic traits.',
        '- Every single page (1 through 12) must naturally mention the child’s name at least once.',
        '- Keep each page to 3–5 warm, soothing sentences appropriate for the specified reading age.',
        '- Ensure a cohesive narrative arc: Pages 1–3 introduce the setting and wonder; Pages 4–8 build a gentle moral discovery or challenge solved with truthfulness/patience/kindness; Pages 9–12 bring joyful resolution, family warmth, gratitude, and peaceful bedtime rest.',
        LANGUAGE_INSTRUCTIONS[typedLang],
      ].join('\n');

      const locationNote = cityCountry
        ? `The child lives in or near ${cityCountry}; weave a warm nod to their hometown sky or neighborhood naturally into Page 1 or 2.`
        : '';

      const dedicationPrompt = dedication
        ? `Incorporate and preserve this parent dedication warmly: "${dedication}".`
        : `Write a loving bedtime dedication from the child's parents welcoming ${childName} to this adventure.`;

      const userPrompt = [
        `Create a complete 12-page personalized children's storybook for:`,
        `- Child Name: ${childName}`,
        `- Age: ${ageNum} years old`,
        `- Boy/Girl: ${gender}`,
        `- Favorite Color: ${favoriteColor} (weave this color naturally into objects like their backpack, lantern glow, rocket stripe, or submarine ribbon)`,
        locationNote,
        `- Adventure Theme: ${THEME_DESCRIPTIONS[typedTheme]}`,
        `- Language Mode: ${typedLang}`,
        `- Dedication: ${dedicationPrompt}`,
        `Return strict JSON matching the requested schema with exactly 12 pages.`,
      ]
        .filter(Boolean)
        .join('\n');

      const story = await generateStoryWithRetry(userPrompt, systemInstruction);
      res.json({ story });
    } catch (error) {
      console.error('Story generation error:', error);
      const rawMessage =
        error instanceof Error ? error.message : 'Unable to generate storybook right now.';

      if (rawMessage.includes('GEMINI_API_KEY')) {
        res.status(503).json({
          error: 'Story generation is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (/PERMISSION_DENIED|API_KEY_INVALID|API key not valid/i.test(rawMessage)) {
        res.status(403).json({
          error: 'Story generation is temporarily unavailable. Please check your API key in Settings > Secrets.',
        });
        return;
      }

      if (/RESOURCE_EXHAUSTED|quota|429/i.test(rawMessage)) {
        res.status(429).json({
          error: 'Our storytelling desk is busy right now. Please wait a moment and try again.',
        });
        return;
      }

      res.status(500).json({
        error: 'We could not finish weaving your story right now. Please try again in a moment.',
      });
    }
  });

  const waitlistRecords: Array<{ id: string; email: string; childName: string; theme: string; createdAt: string }> = [];

  app.post('/api/waitlist', (req: Request, res: Response) => {
    const email = sanitizeText(req.body?.email, 120);
    const childName = sanitizeText(req.body?.childName, 40) || 'Little Explorer';
    const theme = sanitizeText(req.body?.theme, 30) || 'space';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const entry = {
      id: `hc_${Date.now().toString(36)}`,
      email,
      childName,
      theme,
      createdAt: new Date().toISOString(),
    };
    waitlistRecords.push(entry);
    res.status(201).json({ entry });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoorTales server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NoorTales server:', err);
  process.exit(1);
});
