import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { findTopicMeta } from '../src/data/innovaCatalog.js';
import { generateDeterministicProblem, generateOpenLabChallenge } from '../src/data/innovaTemplates.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 8787);
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

const supabaseAdmin =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
    : null;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

/**
 * Gemini API ga strukturali JSON so'rov yuboradi (model fallback bilan).
 */
async function callGeminiJson(prompt, schema) {
  if (!GEMINI_API_KEY) return null;

  const modelsToTry = Array.from(new Set([GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-flash-latest']));
  for (const model of modelsToTry) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
            ...(schema ? { responseSchema: schema } : {}),
          },
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!response.ok) continue;
      const data = await response.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;
      return { parsed: JSON.parse(raw), model };
    } catch {
      // Keyingi modelga o'tish
    }
  }
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(GEMINI_API_KEY),
    geminiModel: GEMINI_MODEL,
    supabaseConfigured: Boolean(supabaseAdmin),
  });
});

/**
 * POST /api/generate-session
 * Body: { topicId, difficulty, mode: "quiz_10" | "open_lab" }
 */
app.post('/api/generate-session', async (req, res) => {
  try {
    const topicId = Number(req.body?.topicId) || 26;
    const difficulty = ['oson', 'orta', 'qiyin'].includes(req.body?.difficulty)
      ? req.body.difficulty
      : 'orta';
    const mode = req.body?.mode === 'open_lab' ? 'open_lab' : 'quiz_10';
    const topicMeta = findTopicMeta(topicId) || findTopicMeta(26);

    if (mode === 'open_lab') {
      const baseLab = generateOpenLabChallenge(topicMeta.id, difficulty);

      if (GEMINI_API_KEY) {
        const prompt = [
          "Siz O'zbekistondagi Sardor Berdiyevning 'Innova to'plam 2023' fizika laboratoriya tizimi AI yordamchisisiz.",
          "Vazifa: Berilgan interaktiv ochiq laboratoriya topshirig'ini akademik o'zbek tilida boyiting, ammo BARCHA sonlar, birliklar va $...$ KaTeX formulalari aynan saqlansin.",
          `Mavzu: ${topicMeta.id}-mavzu. ${topicMeta.title} (${topicMeta.page}-bet)`,
          `Asl topshiriq: ${baseLab.questionHtml}`,
          `Maqsad kattalik: ${baseLab.targetLabel} = ${baseLab.targetValue} ${baseLab.unit}`,
        ].join('\n');

        const schema = {
          type: 'OBJECT',
          properties: {
            questionHtml: { type: 'STRING' },
            labHint: { type: 'STRING' },
          },
          required: ['questionHtml', 'labHint'],
        };

        const aiResult = await callGeminiJson(prompt, schema);
        if (aiResult?.parsed?.questionHtml && !aiResult.parsed.questionHtml.includes('<script')) {
          return res.json({
            mode: 'open_lab',
            engineSource: 'gemini-ai',
            model: aiResult.model,
            lab: {
              ...baseLab,
              questionHtml: aiResult.parsed.questionHtml.trim(),
              labHint: aiResult.parsed.labHint?.trim() || baseLab.labHint,
              engineSource: 'gemini-ai',
            },
          });
        }
      }

      return res.json({
        mode: 'open_lab',
        engineSource: 'math-engine',
        lab: { ...baseLab, engineSource: 'math-engine' },
      });
    }

    // mode === 'quiz_10': 10 ta bir-biridan farqli masala
    const seenQuestions = new Set();
    const baseProblems = [];
    let attempts = 0;
    while (baseProblems.length < 10 && attempts < 40) {
      attempts += 1;
      const p = generateDeterministicProblem(topicMeta.id, difficulty);
      if (!seenQuestions.has(p.questionHtml) || attempts > 25) {
        seenQuestions.add(p.questionHtml);
        baseProblems.push({ ...p, index: baseProblems.length + 1 });
      }
    }

    if (GEMINI_API_KEY) {
      const prompt = [
        "Siz O'zbekistondagi Sardor Berdiyevning 'Innova to'plam 2023' fizika kitobi uslubida test tuzuvchi AI yordamchisisiz.",
        "Quyidagi 10 ta deterministik masalaning har biri uchun BARCHA sonlarni, fizik belgilarni, birliklarni va $...$ KaTeX formulalarni 100% O'ZGARISHSIZ qoldirib, faqat o'zbekcha ssenariy/kontekstni xilma-xil va hayotiy qilib yozing.",
        `Mavzu: ${topicMeta.id}-mavzu. ${topicMeta.title}`,
        'Masalalar:',
        ...baseProblems.map((p, i) => `${i + 1}. ${p.questionHtml}`),
      ].join('\n');

      const schema = {
        type: 'OBJECT',
        properties: {
          scenarios: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
        },
        required: ['scenarios'],
      };

      const aiResult = await callGeminiJson(prompt, schema);
      const scenarios = aiResult?.parsed?.scenarios;
      if (Array.isArray(scenarios) && scenarios.length >= 1) {
        const enriched = baseProblems.map((p, idx) => {
          const text = scenarios[idx];
          const valid = typeof text === 'string' && text.trim().length > 25 && !text.includes('<script');
          return {
            ...p,
            questionHtml: valid ? text.trim() : p.questionHtml,
            engineSource: valid ? 'gemini-ai' : 'math-engine',
          };
        });
        return res.json({
          mode: 'quiz_10',
          engineSource: 'gemini-ai',
          model: aiResult.model,
          problems: enriched,
        });
      }
    }

    return res.json({
      mode: 'quiz_10',
      engineSource: 'math-engine',
      problems: baseProblems.map((p) => ({ ...p, engineSource: 'math-engine' })),
    });
  } catch (err) {
    return res.status(500).json({ error: 'Sessiya yaratishda xatolik', detail: String(err?.message || err) });
  }
});

/**
 * POST /api/ai-tutor
 */
app.post('/api/ai-tutor', async (req, res) => {
  try {
    const { problem, selectedLetter } = req.body || {};
    if (!problem) return res.status(400).json({ error: 'Masala yuborilmadi' });
    if (!GEMINI_API_KEY) {
      return res.json({
        insight: "Gemini API kaliti sozlanmagan. Bosqichma-bosqich yechimdan foydalanishingiz mumkin.",
      });
    }

    const isCorrect = selectedLetter === problem.correctLetter;
    const prompt = [
      "Siz 'Innova to'plam 2023' bo'yicha o'zbek tilida dars beruvchi fizika ustozisiz.",
      `Mavzu: ${problem.topicId}. ${problem.topicTitle}`,
      `Masala: ${problem.questionHtml}`,
      `O'quvchi tanlovi: ${selectedLetter || 'Tanlanmagan'}. To'g'ri javob: ${problem.correctLetter}.`,
      isCorrect
        ? "O'quvchi to'g'ri topdi! 2-3 jumlada asosiy fizik qonuniyat va tez eslab qolish usulini ayting."
        : "O'quvchi xato qildi. 2-3 jumlada qaysi joyda adashgan bo'lishi mumkinligini va to'g'ri formulani tushuntiring.",
      'Formulalar uchun $...$ KaTeX ishlating.',
    ].join('\n');

    const schema = {
      type: 'OBJECT',
      properties: { insight: { type: 'STRING' } },
      required: ['insight'],
    };
    const result = await callGeminiJson(prompt, schema);
    return res.json({
      insight: result?.parsed?.insight || "Yechim bosqichlaridagi formulalarni diqqat bilan tekshirib chiqing.",
    });
  } catch {
    return res.status(500).json({ error: 'AI ustoz javob bera olmadi' });
  }
});

app.listen(PORT, () => {
  console.log(`Innova Physics AI Backend listening on http://localhost:${PORT}`);
});
