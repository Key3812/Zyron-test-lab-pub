import React, { useMemo } from 'react';
import katex from 'katex';

/**
 * Matn ichidagi $, $$...$$, \(...\) va \[...\] belgilaridagi LaTeX formulalarini
 * KaTeX orqali xavfsiz render qiladi. Datada ba'zan formulalar ikki marta
 * qochirilgan backslash bilan yozilgan bo'lsa-da (masalan, "\\\\frac"), bu
 * funksiya ularni bitta backslashga tushiradi. Aks holda KaTeX "vec" yoki
 * "frac" so'zlarini og'zaki matn sifatida chiqaradi.
 */

const BS = String.fromCharCode(92);

const normalizeLatex = (value) => {
  let out = String(value ?? '');
  const double = BS + BS;
  while (out.includes(double)) out = out.split(double).join(BS);
  return out;
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function splitMath(raw) {
  const nodes = [];
  let lastIndex = 0;
  let i = 0;

  const pushMath = (content, isDisplay) => {
    nodes.push({ type: 'math', content, isDisplay });
  };

  while (i < raw.length) {
    const ch = raw[i];

    if (ch === '$') {
      if (raw[i + 1] === '$') {
        const end = raw.indexOf('$$', i + 2);
        if (end !== -1) {
          if (i > lastIndex) nodes.push({ type: 'text', content: raw.slice(lastIndex, i) });
          pushMath(raw.slice(i + 2, end), true);
          i = end + 2;
          lastIndex = i;
          continue;
        }
      } else {
        const end = raw.indexOf('$', i + 1);
        if (end !== -1) {
          if (i > lastIndex) nodes.push({ type: 'text', content: raw.slice(lastIndex, i) });
          pushMath(raw.slice(i + 1, end), false);
          i = end + 1;
          lastIndex = i;
          continue;
        }
      }
    }

    if (raw.startsWith(BS + '(', i)) {
      const end = raw.indexOf(BS + ')', i + 2);
      if (end !== -1) {
        if (i > lastIndex) nodes.push({ type: 'text', content: raw.slice(lastIndex, i) });
        pushMath(raw.slice(i + 2, end), false);
        i = end + 2;
        lastIndex = i;
        continue;
      }
    }

    if (raw.startsWith(BS + '[', i)) {
      const end = raw.indexOf(BS + ']', i + 2);
      if (end !== -1) {
        if (i > lastIndex) nodes.push({ type: 'text', content: raw.slice(lastIndex, i) });
        pushMath(raw.slice(i + 2, end), true);
        i = end + 2;
        lastIndex = i;
        continue;
      }
    }

    i += 1;
  }

  if (lastIndex < raw.length) {
    nodes.push({ type: 'text', content: raw.slice(lastIndex) });
  }
  return nodes;
}

function renderKatex(tex, displayMode) {
  const normalized = normalizeLatex(tex);
  try {
    return katex.renderToString(normalized, {
      displayMode,
      throwOnError: true,
      strict: 'ignore',
    });
  } catch {
    return null;
  }
}

/** Faqat xatolar uchun oxirgi qayta ishlash: LaTeX belgilarini o'qiladi. */
function latexToPlain(tex) {
  return normalizeLatex(tex).split(BS).join('').replace(/[{}]/g, '');
}

/** Prosa matnidagi qavs ichidagi LaTeX formulalarni $...$ bilan ajratib qo'yadi. */
function wrapParenthesizedMath(text) {
  const source = String(text ?? '');
  if (!source.includes(BS)) return source;
  const hasCommand = /\\[A-Za-z]/.test(source);
  if (!hasCommand) return source;

  let out = '';
  let i = 0;
  while (i < source.length) {
    if (source[i] === '(') {
      let depth = 0;
      let j = i;
      let found = false;
      for (; j < source.length; j += 1) {
        const ch = source[j];
        if (ch === '(') depth += 1;
        else if (ch === ')') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      if (j < source.length && depth === 0) {
        const inner = source.slice(i + 1, j);
        if (/\\[A-Za-z]/.test(inner)) {
          out += '($' + inner + '$)';
          i = j + 1;
          continue;
        }
      }
    }
    out += source[i];
    i += 1;
  }
  return out;
}

/** Prosa matnidagi yozma LaTeX belgilarini (masalan \mu_s, F_f) alohida math bo'yicha render qiladi. */
const MATH_TOKEN = /\\|[_^]/;

function renderProse(content, keyPrefix) {
  // To'liq ifodalar MathText bosqichida $...$ ga o'tkaziladi; bu funksiya
  // qolgan oddiy matnni saqlab qoladi (qisman math bo'lmagan bo'lganda
  // KaTeX xatosi o'rniga o'qiladigan prosa chiqadi).
  return [<React.Fragment key={keyPrefix}>{content}</React.Fragment>];
}

export function MathText({ text, className = '' }) {
  const parts = useMemo(() => {
    const raw = String(text ?? '');
    if (!raw.trim()) return [];
    const processed = raw.includes('$') ? raw : wrapParenthesizedMath(raw);
    return splitMath(processed).flatMap((part, index) => {
      if (part.type === 'text') {
        return renderProse(part.content, `t-${index}`);
      }
      const html = renderKatex(part.content, part.isDisplay);
      if (!html) {
        return (
          <span key={`m-${index}`} className="text-rose-200">
            {latexToPlain(part.content)}
          </span>
        );
      }
      return (
        <span
          key={`m-${index}`}
          className={part.isDisplay ? 'block my-1.5 overflow-x-auto' : 'inline-block align-baseline'}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    });
  }, [text]);

  return <span className={className}>{parts}</span>;
}

export function PureTex({ tex, displayMode = true, className = '' }) {
  const html = useMemo(() => {
    const normalized = normalizeLatex(tex);
    try {
      return katex.renderToString(normalized, {
        displayMode,
        throwOnError: true,
        strict: 'ignore',
      });
    } catch {
      return `<span class="katex-fallback text-rose-200">${escapeHtml(latexToPlain(normalized))}</span>`;
    }
  }, [tex, displayMode]);

  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

const SYMBOL_MAP = {
  s: 's',
  v0: 'v_0',
  v0x: 'v_{0x}',
  v0y: 'v_{0y}',
  v1: 'v_1',
  v2: 'v_2',
  "v1'": "v_1'",
  "v2'": "v_2'",
  "v'": "v'",
  m: 'm',
  m1: 'm_1',
  m2: 'm_2',
  F: 'F',
  F1: 'F_1',
  F2: 'F_2',
  Fb: 'F_b',
  Fparallel: 'F_' + BS + 'parallel',
  Fperp: 'F_' + BS + 'perp',
  a: 'a',
  g: 'g',
  t: 't',
  r: 'r',
  d: 'd',
  x: 'x',
  y: 'y',
  p: 'p',
  q: 'q',
  Q: 'Q',
  E: 'E',
  h: 'h',
  T: 'T',
  k: 'k',
  n: 'n',
  f: 'f',
  c: 'c',
  B: 'B',
  I: 'I',
  L: 'L',
  N: 'N',
  P: 'P',
  U: 'U',
  V: 'V',
  W: 'W',
  We: 'W_e',
  y0: 'y_0',
  p0: 'p_0',
  p1: 'p_1',
  p2: 'p_2',
  T1: 'T_1',
  T2: 'T_2',
  Q1: 'Q_1',
  Q2: 'Q_2',
  R1: 'R_1',
  R2: 'R_2',
  Rtotal: 'R_{' + BS + 'text{total}}',
  M1: 'M_1',
  M2: 'M_2',
  d1: 'd_1',
  d2: 'd_2',
  V1: 'V_1',
  V2: 'V_2',
  n1: 'n_1',
  n2: 'n_2',
  q1: 'q_1',
  q2: 'q_2',
  A1: 'A_1',
  A2: 'A_2',
  do: 'd_o',
  di: 'd_i',
  Kmax: 'K_{' + BS + 'max}',
  omega: BS + 'omega',
  rho: BS + 'rho',
  lambda: BS + 'lambda',
  mu: BS + 'mu',
  alpha: BS + 'alpha',
  epsilon: BS + 'varepsilon',
  eta: BS + 'eta',
  theta1: BS + 'theta_1',
  theta2: BS + 'theta_2',
  nu: BS + 'nu',
  phi: BS + 'phi',
  Phi: BS + 'Phi',
  'Δ': BS + 'Delta',
  'α': BS + 'alpha',
  'ω': BS + 'omega',
  'ρ': BS + 'rho',
  'ν': BS + 'nu',
  'θ1': BS + 'theta_1',
  'θ2': BS + 'theta_2',
  'Δx': BS + 'Delta x',
  [BS + 'Delta x']: BS + 'Delta x',
  eV: BS + 'text{eV}',
};

export function symbolToTex(symbol) {
  const value = normalizeLatex(symbol).trim();
  if (!value) return '';
  if (SYMBOL_MAP[value]) return SYMBOL_MAP[value];
  // Umumiy nomlanish: harflar + raqam (masalan, m1 -> m_1)
  const simple = value.match(/^([A-Za-z])(\d+)('*)$/);
  if (simple) return `${simple[1]}_{${simple[2]}}${simple[3]}`;
  return value;
}

export function SymbolTex({ symbol, className = '' }) {
  const html = useMemo(() => {
    const tex = symbolToTex(symbol);
    if (!tex) return null;
    try {
      return katex.renderToString(tex, {
        displayMode: false,
        throwOnError: true,
        strict: 'ignore',
      });
    } catch {
      return null;
    }
  }, [symbol]);

  if (!html) return <span className={className}>{symbol}</span>;
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}