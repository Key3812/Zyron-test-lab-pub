/**
 * Innova Physics AI Lab — Backend API & Fallback Masala/Lab Generator Xizmati.
 *
 * 1. Avval Backend API (`POST /api/generate-session`) ga murojaat qiladi.
 * 2. Backend ishlamayotgan bo'lsa, to'g'ridan-to'g'ri Gemini API yoki
 *    deterministik matematik dvigatelga (offline fallback) o'tadi.
 */

import {
  generateDeterministicProblem,
  generateOpenLabChallenge,
} from '../data/innovaTemplates.js';

const API_BASE = (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8787').replace(/\/$/, '');
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function resolveGeminiApiKey() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) {
      return String(import.meta.env.VITE_GEMINI_API_KEY).trim();
    }
  } catch {
    // ignore
  }
  return '';
}

export function isGeminiConfigured() {
  return Boolean(resolveGeminiApiKey());
}

/**
 * 10 ta savoldan iborat test sessiyasi yoki bitta Ochiq Laboratoriya topshirig'ini yuklaydi.
 */
export async function generateSession({ topicId, difficulty, mode }) {
  // 1. Try Express Backend first
  try {
    const res = await fetch(`${API_BASE}/api/generate-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId, difficulty, mode }),
      signal: AbortSignal.timeout(13000),
    });
    if (res.ok) {
      const data = await res.json();
      if (mode === 'open_lab' && data?.lab) {
        return { ...data, via: 'backend' };
      }
      if (mode === 'quiz_10' && Array.isArray(data?.problems) && data.problems.length === 10) {
        return {
          ...data,
          via: 'backend',
          problems: data.problems.map((p, idx) => ({ ...p, sceneVariant: idx % 7 })),
        };
      }
    }
  } catch {
    // Backend offline — fall back cleanly
  }

  // 2. Local / Direct Gemini fallback
  if (mode === 'open_lab') {
    const lab = generateOpenLabChallenge(topicId, difficulty);
    return {
      mode: 'open_lab',
      engineSource: 'math-engine',
      via: 'local-fallback',
      lab: { ...lab, engineSource: 'math-engine' },
    };
  }

  const seen = new Set();
  const problems = [];
  let guard = 0;
  while (problems.length < 10 && guard < 40) {
    guard += 1;
    const p = generateDeterministicProblem(topicId, difficulty);
    if (!seen.has(p.questionHtml) || guard > 24) {
      seen.add(p.questionHtml);
      problems.push({
        ...p,
        index: problems.length + 1,
        sceneVariant: problems.length % 7,
        engineSource: 'math-engine',
      });
    }
  }

  return {
    mode: 'quiz_10',
    engineSource: 'math-engine',
    via: 'local-fallback',
    problems,
  };
}

/**
 * Tanlangan masala bo'yicha Gemini AI ustozdan tushuntirish oladi.
 */
export async function fetchAiTutorInsight(problem, selectedLetter) {
  // Try backend proxy first
  try {
    const res = await fetch(`${API_BASE}/api/ai-tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem, selectedLetter }),
      signal: AbortSignal.timeout(9000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.insight) return data.insight;
    }
  } catch {
    // Fall back to direct Gemini if VITE_GEMINI_API_KEY exists
  }

  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    return "Backend va Gemini API kaliti ulanmagan. Yuqoridagi bosqichma-bosqich yechimdan foydalanishingiz mumkin.";
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const isCorrect = selectedLetter === problem.correctLetter;

  const prompt = [
    "Siz 'Innova to'plam 2023' bo'yicha o'zbek tilida dars beruvchi tajribali fizika ustozisiz.",
    `Mavzu: ${problem.topicId}. ${problem.topicTitle}`,
    `Masala: ${problem.questionHtml}`,
    `O'quvchi tanlagan variant: ${selectedLetter || 'Tanlanmagan'}. To'g'ri javob: ${problem.correctLetter}.`,
    isCorrect
      ? "O'quvchi to'g'ri topdi! 2-3 jumlada asosiy fizik qonuniyat va tez eslab qolish usulini tushuntiring."
      : "O'quvchi adashdi. 2-3 jumlada xato nimada ekanini va to'g'ri formulani qanday qo'llash kerakligini tushuntiring.",
    'Formulalar uchun $...$ KaTeX belgisidan foydalaning.',
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.55, maxOutputTokens: 260 },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty AI response');
  return text.trim();
}
