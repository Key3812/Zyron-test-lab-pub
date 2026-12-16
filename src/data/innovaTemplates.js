/**
 * Innova to'plam 2023 (Sardor Berdiyev) — Fizik-matematik masala generatori.
 * Barcha 15 bo'lim (145 mavzu + Birliklar) uchun deterministik hisob-kitoblar,
 * 5 ta unikal test varianti (A-E), bosqichma-bosqich KaTeX yechim va
 * jonli simulyatsiya parametrlarini yaratadi.
 */

import { findTopicMeta } from './innovaCatalog.js';

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function roundClean(num, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

function formatNum(num) {
  const clean = roundClean(num, 2);
  return Number.isInteger(clean) ? String(clean) : String(clean);
}

/**
 * To'g'ri javob asosida 5 ta unikal (A, B, C, D, E) sonli variant yaratadi.
 */
export function buildOptions(correctValue, unit, candidateDistractors = []) {
  const exact = roundClean(correctValue, 2);
  const pool = new Set([exact]);

  for (const d of candidateDistractors) {
    const val = roundClean(d, 2);
    if (Number.isFinite(val) && val > 0 && val !== exact) {
      pool.add(val);
    }
    if (pool.size >= 5) break;
  }

  const multipliers = [0.5, 1.5, 2, 0.25, 1.25, 0.75, 3, 0.8, 1.2];
  let idx = 0;
  while (pool.size < 5 && idx < multipliers.length) {
    const candidate = roundClean(exact * multipliers[idx], 2);
    if (candidate > 0 && candidate !== exact) pool.add(candidate);
    idx += 1;
  }

  let step = 1;
  while (pool.size < 5) {
    const candidate = roundClean(exact + step, 2);
    if (candidate > 0) pool.add(candidate);
    step += 1;
  }

  const values = Array.from(pool).slice(0, 5);
  for (let i = values.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }

  const letters = ['A', 'B', 'C', 'D', 'E'];
  const correctIndex = values.indexOf(exact);

  return {
    options: values.map((val, i) => ({
      letter: letters[i],
      value: val,
      label: unit ? `${formatNum(val)} ${unit}` : formatNum(val),
    })),
    correctLetter: letters[correctIndex],
    correctValue: exact,
  };
}

/**
 * Matnli (birliklar / nazariy) variantlar uchun 5 ta variant tuzadi.
 */
export function buildTextOptions(correctLabel, distractors) {
  const pool = [correctLabel, ...distractors.filter((d) => d !== correctLabel)].slice(0, 5);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const correctIndex = pool.indexOf(correctLabel);
  return {
    options: pool.map((lbl, i) => ({
      letter: letters[i],
      value: lbl,
      label: lbl,
    })),
    correctLetter: letters[correctIndex],
    correctValue: correctLabel,
  };
}

// ============================================================================
// 26-MAVZU: YERNING SUN'IY YO'LDOSHLARI. KOSMIK TEZLIKLAR (67-bet)
// ============================================================================

const TOPIC_26_TEMPLATES = [
  {
    problemNumber: 12,
    difficulties: ['oson', 'orta'],
    generate(difficulty) {
      const R = 6400;
      const g0 = 10;
      const v1 = 8;
      const factors = difficulty === 'oson' ? [2, 3] : [2, 3, 4, 5];
      const n = pickRandom(factors);
      const k = n * n - 1;
      const h = k * R;
      const vOrbit = roundClean(v1 / n, 2);
      const gAtH = roundClean(g0 / (n * n), 3);

      const askVelocity = difficulty === 'oson' ? Math.random() > 0.35 : Math.random() > 0.5;

      if (askVelocity) {
        const opt = buildOptions(vOrbit, 'km/s', [v1 / (n + 1), v1 / k, v1 * n, v1 / Math.sqrt(k)]);
        return {
          topicId: 26,
          problemNumber: 14,
          difficulty,
          simType: 'orbital',
          questionHtml: `Yer sirtidan $h = ${h}\\text{ km}$ balandlikda doiraviy orbita bo‘ylab uchayotgan sun’iy yo‘ldoshning orbital tezligini ($\\text{km/s}$) toping. ($R_{\\text{Yer}} = 6400\\text{ km}$, $v_1 = 8\\text{ km/s}$)`,
          ...opt,
          solutionSteps: [
            {
              title: '1. Orbital tezlik formulasi',
              tex: `v(h) = \\frac{v_1}{\\sqrt{1 + \\frac{h}{R}}}, \\quad v_1 = \\sqrt{g_0 R} = 8\\text{ km/s}`,
            },
            {
              title: "2. Balandlik nisbatini qo'yish",
              tex: `\\frac{h}{R} = \\frac{${h}}{${R}} = ${k} \\implies \\sqrt{1 + ${k}} = ${n}`,
            },
            {
              title: '3. Yakuniy hisob',
              tex: `v = \\frac{8}{${n}} = ${formatNum(vOrbit)}\\text{ km/s}`,
            },
          ],
          simParams: {
            mode: 'orbital',
            planetName: 'Yer',
            R_km: R,
            h_km: h,
            g0,
            g_h: gAtH,
            v_kms: vOrbit,
            v1_kms: v1,
            unknownField: 'v',
          },
        };
      }

      const opt = buildOptions(h, 'km', [n * R, (n - 1) * R, (k + 1) * R, n * n * R]);
      return {
        topicId: 26,
        problemNumber: 15,
        difficulty,
        simType: 'orbital',
        questionHtml: `Sun’iy yo‘ldoshning doiraviy orbitadagi tezligi birinchi kosmik tezlikdan (${v1} km/s) $${n}$ marta kichik bo‘lib, $${formatNum(vOrbit)}\\text{ km/s}$ ga teng. Yo‘ldosh Yer sirtidan qanday $h$ balandlikda ($\\text{km}$) harakatlanmoqda? ($R_{\\text{Yer}} = 6400\\text{ km}$)`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Orbital tezlik va balandlik bog‘lanishi',
            tex: `v = \\frac{v_1}{\\sqrt{1 + \\frac{h}{R}}} \\implies 1 + \\frac{h}{R} = \\left(\\frac{v_1}{v}\\right)^2`,
          },
          {
            title: "2. Sonlarni qo'yish",
            tex: `1 + \\frac{h}{R} = ${n}^2 = ${n * n}`,
          },
          {
            title: '3. Yakuniy hisob',
            tex: `h = (${n * n} - 1) \\cdot 6400 = ${h}\\text{ km}`,
          },
        ],
        simParams: {
          mode: 'orbital',
          planetName: 'Yer',
          R_km: R,
          h_km: h,
          g0,
          g_h: gAtH,
          v_kms: vOrbit,
          v1_kms: v1,
          unknownField: 'h',
        },
      };
    },
  },
  {
    problemNumber: 17,
    difficulties: ['oson', 'orta', 'qiyin'],
    generate(difficulty) {
      const planets = [
        { name: 'Mars', R: 3400, g0: 3.7 },
        { name: 'Saturn', R: 60000, g0: 11.4 },
        { name: 'Oy', R: 1700, g0: 1.6 },
        { name: 'Neptun', R: 24600, g0: 11.2 },
      ];
      const pl = pickRandom(planets);
      const hMult = difficulty === 'qiyin' ? pickRandom([1, 3]) : 0;
      const h = hMult * pl.R;
      const v1 = roundClean(Math.sqrt(pl.g0 * pl.R * 1000) / 1000, 1);
      const vAtH = roundClean(v1 / Math.sqrt(1 + hMult), 1);
      const gH = roundClean(pl.g0 / ((1 + hMult) ** 2), 2);
      const answer = h === 0 ? v1 : vAtH;

      const opt = buildOptions(answer, 'km/s', [answer * 2, answer / 2, roundClean(answer * 1.41, 1), answer + 2.4]);
      return {
        topicId: 26,
        problemNumber: h === 0 ? 6 : 17,
        difficulty,
        simType: 'orbital',
        questionHtml: `${pl.name} sayyorasining radiusi $R = ${pl.R}\\text{ km}$, sirtidagi erkin tushish tezlanishi $g_0 = ${pl.g0}\\text{ m/s}^2$. ${h === 0 ? `Ushbu sayyora uchun birinchi kosmik tezlikni ($\\text{km/s}$) hisoblang.` : `Sayyora sirtidan $h = ${h}\\text{ km}$ balandlikda doiraviy orbita bo‘ylab uchayotgan yo‘ldosh tezligini ($\\text{km/s}$) toping.`}`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Sayyora uchun birinchi kosmik tezlik',
            tex: `v_1 = \\sqrt{g_0 R} = \\sqrt{${pl.g0} \\cdot ${pl.R}\\cdot 10^3} \\approx ${v1}\\text{ km/s}`,
          },
          ...(h > 0
            ? [
                {
                  title: '2. h balandlikdagi tezlik',
                  tex: `v = \\frac{v_1}{\\sqrt{1 + h/R}} = \\frac{${v1}}{\\sqrt{1 + ${hMult}}} = ${answer}\\text{ km/s}`,
                },
              ]
            : [
                {
                  title: '2. Yakuniy natija',
                  tex: `v_1 = ${v1}\\text{ km/s}`,
                },
              ]),
        ],
        simParams: {
          mode: 'orbital',
          planetName: pl.name,
          R_km: pl.R,
          h_km: h || Math.round(pl.R * 0.25),
          g0: pl.g0,
          g_h: gH,
          v_kms: answer,
          v1_kms: v1,
          unknownField: 'v',
        },
      };
    },
  },
  {
    problemNumber: 24,
    difficulties: ['qiyin'],
    generate(difficulty) {
      const R = 6400;
      const g0 = 10;
      const n = pickRandom([4, 9, 16, 25]);
      const k = Math.round(Math.sqrt(n)) - 1;
      const h = (n - 1) * R;
      const gH = roundClean(g0 / (n * n), 3);
      const vOrbit = roundClean(8 / Math.sqrt(n), 2);
      const periodRatio = roundClean(n ** 1.5, 1);

      const opt = buildOptions(periodRatio, 'marta', [n, Math.sqrt(n), n * n, k + 1]);
      return {
        topicId: 26,
        problemNumber: 21,
        difficulty,
        simType: 'orbital',
        questionHtml: `Sun’iy yo‘ldoshning doiraviy orbitasi radiusi $${n}$ marta orttirildi. Uning sayyora atrofida aylanish davri $T$ necha marta ortadi? (Keplerning III qonuni asosida)`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Keplerning III qonuni',
            tex: `T = 2\\pi\\sqrt{\\frac{r^3}{GM}} \\implies T \\propto r^{3/2} = \\sqrt{r^3}`,
          },
          {
            title: "2. Radius o'zgarishini qo'yish",
            tex: `\\frac{T_2}{T_1} = \\left(\\frac{r_2}{r_1}\\right)^{3/2} = ${n}^{3/2} = \\left(\\sqrt{${n}}\\right)^3`,
          },
          {
            title: '3. Yakuniy hisob',
            tex: `\\frac{T_2}{T_1} = ${formatNum(periodRatio)}\\text{ marta ortadi}`,
          },
        ],
        simParams: {
          mode: 'orbital',
          planetName: 'Yer',
          R_km: R,
          h_km: h,
          g0,
          g_h: gH,
          v_kms: vOrbit,
          v1_kms: 8,
          unknownField: 'v',
        },
      };
    },
  },
];

// ============================================================================
// 33-MAVZU: IMPULSNING SAQLANISH QONUNI (92-bet)
// ============================================================================

const TOPIC_33_TEMPLATES = [
  {
    problemNumber: 2,
    difficulties: ['oson', 'orta'],
    generate(difficulty) {
      const m1 = randInt(2, 6);
      const m2 = randInt(3, 8);
      const v1 = randInt(4, 12);
      const isOpposite = difficulty === 'orta' && Math.random() > 0.45;
      const v2 = isOpposite ? -randInt(2, 6) : randInt(1, 5);
      const vFinal = roundClean((m1 * v1 + m2 * v2) / (m1 + m2), 2);
      const absFinal = Math.abs(vFinal);

      const opt = buildOptions(absFinal, 'm/s', [
        Math.abs((m1 * v1 - m2 * v2) / (m1 + m2)) + 0.5,
        (Math.abs(v1) + Math.abs(v2)) / 2,
        roundClean((m1 * v1) / m2, 2),
        absFinal + 1.5,
      ]);

      const dirPhrase = isOpposite
        ? `unga qarama-qarshi yo‘nalishda $v_2 = ${Math.abs(v2)}\\text{ m/s}$ tezlik bilan kelayotgan`
        : `xuddi shu yo‘nalishda $v_2 = ${v2}\\text{ m/s}$ tezlik bilan harakatlanayotgan`;

      return {
        topicId: 33,
        problemNumber: isOpposite ? 3 : 2,
        difficulty,
        simType: 'collision',
        questionHtml: `Massasi $m_1 = ${m1}\\text{ kg}$ va tezligi $v_1 = ${v1}\\text{ m/s}$ bo‘lgan aravacha ${dirPhrase} massasi $m_2 = ${m2}\\text{ kg}$ bo‘lgan ikkinchi aravacha bilan noelastik to‘qnashib, birgalikda harakatlana boshladi. To‘qnashuvdan keyingi umumiy tezlik modulini ($\\text{m/s}$) toping.`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Impulsning saqlanish qonuni',
            tex: `m_1 \\vec{v}_1 + m_2 \\vec{v}_2 = (m_1 + m_2) \\vec{v}`,
          },
          {
            title: "2. Proyeksiyalash va sonlarni qo'yish",
            tex: `v = \\frac{${m1} \\cdot ${v1} ${v2 >= 0 ? '+' : '-'} ${m2} \\cdot ${Math.abs(v2)}}{${m1} + ${m2}} = \\frac{${m1 * v1 + m2 * v2}}{${m1 + m2}}`,
          },
          {
            title: '3. Yakuniy hisob',
            tex: `|v| = ${formatNum(absFinal)}\\text{ m/s}`,
          },
        ],
        simParams: {
          mode: 'collision',
          collisionType: 'inelastic',
          m1,
          m2,
          v1,
          v2,
          v1After: vFinal,
          v2After: vFinal,
          p1: m1 * v1,
          p2: m2 * v2,
          bodyLabel: 'Aravacha',
        },
      };
    },
  },
  {
    problemNumber: 24,
    difficulties: ['orta', 'qiyin'],
    generate(difficulty) {
      const pairs = [
        { m1: 2, m2: 6, v1: 8 },
        { m1: 3, m2: 9, v1: 12 },
        { m1: 6, m2: 2, v1: 8 },
        { m1: 4, m2: 12, v1: 10 },
      ];
      const { m1, m2, v1 } = pickRandom(pairs);
      const v1After = roundClean(((m1 - m2) / (m1 + m2)) * v1, 2);
      const v2After = roundClean(((2 * m1) / (m1 + m2)) * v1, 2);

      const opt = buildOptions(v2After, 'm/s', [
        (m1 * v1) / (m1 + m2),
        Math.abs(v1After) + 1,
        v1,
        v2After / 2,
      ]);

      return {
        topicId: 33,
        problemNumber: 24,
        difficulty,
        simType: 'collision',
        questionHtml: `Massasi $m_1 = ${m1}\\text{ kg}$ bo‘lgan shar $v_1 = ${v1}\\text{ m/s}$ tezlik bilan harakatlanib, tinch turgan $m_2 = ${m2}\\text{ kg}$ massali shar bilan mutlaq elastik markaziy to‘qnashadi. To‘qnashuvdan keyin ikkinchi sharning tezligi $v_2'$ ($\\text{m/s}$) nimaga teng bo‘ladi?`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Impuls va energiya saqlanish qonunlari',
            tex: `m_1 v_1 = m_1 v_1' + m_2 v_2', \\quad v_2' = \\frac{2 m_1}{m_1 + m_2} v_1`,
          },
          {
            title: "2. Sonlarni qo'yish",
            tex: `v_2' = \\frac{2 \\cdot ${m1}}{${m1} + ${m2}} \\cdot ${v1} = \\frac{${2 * m1 * v1}}{${m1 + m2}}`,
          },
          {
            title: '3. Yakuniy hisob',
            tex: `v_2' = ${formatNum(v2After)}\\text{ m/s} \\quad (v_1' = ${formatNum(v1After)}\\text{ m/s})`,
          },
        ],
        simParams: {
          mode: 'collision',
          collisionType: 'elastic',
          m1,
          m2,
          v1,
          v2: 0,
          v1After,
          v2After,
          p1: m1 * v1,
          p2: 0,
          bodyLabel: 'Shar',
        },
      };
    },
  },
  {
    problemNumber: 30,
    difficulties: ['qiyin'],
    generate(difficulty) {
      const configs = [
        { m1: 2, m2: 2, v1: 6, v2: 0 },
        { m1: 3, m2: 6, v1: 9, v2: 0 },
        { m1: 4, m2: 4, v1: 5, v2: -3 },
        { m1: 2, m2: 6, v1: 8, v2: -4 },
      ];
      const { m1, m2, v1, v2 } = pickRandom(configs);
      const vFinal = roundClean((m1 * v1 + m2 * v2) / (m1 + m2), 2);
      const dQ = roundClean((m1 * m2 * ((v1 - v2) ** 2)) / (2 * (m1 + m2)), 2);

      const opt = buildOptions(dQ, 'J', [
        roundClean(0.5 * m1 * v1 * v1, 2),
        roundClean(0.5 * (m1 + m2) * vFinal * vFinal, 2),
        dQ * 2,
        dQ / 2,
      ]);

      const dirText =
        v2 === 0
          ? `tinch turgan $m_2 = ${m2}\\text{ kg}$ massali ikkinchi jismga urilib, birga harakatlana boshladi`
          : `o‘ziga qarama-qarshi $v_2 = ${Math.abs(v2)}\\text{ m/s}$ tezlik bilan kelayotgan $m_2 = ${m2}\\text{ kg}$ massali jism bilan to‘qnashib yopishib qoldi`;

      return {
        topicId: 33,
        problemNumber: 30,
        difficulty,
        simType: 'collision',
        questionHtml: `Massasi $m_1 = ${m1}\\text{ kg}$ bo‘lgan jism $v_1 = ${v1}\\text{ m/s}$ tezlik bilan harakatlanib, ${dirText}. To‘qnashuv natijasida qancha issiqlik miqdori ($\\text{J}$) ajralib chiqqan?`,
        ...opt,
        solutionSteps: [
          {
            title: '1. Keltirilgan massa formulasi',
            tex: `Q = \\frac{m_1 m_2}{2(m_1 + m_2)}(v_1 - v_2)^2`,
          },
          {
            title: "2. Sonlarni qo'yish",
            tex: `Q = \\frac{${m1} \\cdot ${m2}}{2(${m1} + ${m2})}(${v1} - (${v2}))^2 = ${formatNum(dQ)}\\text{ J}`,
          },
          {
            title: '3. Umumiy tezlik nazorati',
            tex: `v = ${formatNum(vFinal)}\\text{ m/s}, \\quad \\Delta E_k = Q = ${formatNum(dQ)}\\text{ J}`,
          },
        ],
        simParams: {
          mode: 'collision',
          collisionType: 'inelastic',
          m1,
          m2,
          v1,
          v2,
          v1After: vFinal,
          v2After: vFinal,
          p1: m1 * v1,
          p2: m2 * v2,
          bodyLabel: 'Jism',
        },
      };
    },
  },
];

// ============================================================================
// BARCHA 15 BO'LIM UCHUN FIZIK GENERATORLAR
// ============================================================================

const MODE_FACTORIES = {
  kinematics: (topic, difficulty) => {
    if (topic.id <= 4) {
      // Tekis harakat: poyezd ko'prik / tunneldan o'tishi (Innova 2-mavzu #9, #12, #14)
      const vKmh = pickRandom([36, 54, 72, 90]);
      const v = vKmh / 3.6;
      const lTrain = pickRandom([150, 200, 250, 300]);
      const lBridge = pickRandom([300, 450, 600, 750]);
      const t = roundClean((lTrain + lBridge) / v, 1);
      const opt = buildOptions(t, 's', [
        roundClean(lBridge / v, 1),
        roundClean(lTrain / v, 1),
        t * 2,
        roundClean((lTrain + lBridge) / vKmh, 1),
      ]);
      return {
        topicId: topic.id,
        problemNumber: randInt(9, 15),
        difficulty,
        simType: 'kinematics',
        questionHtml: `Uzunligi $l_1 = ${lTrain}\\text{ m}$ va tezligi $v = ${vKmh}\\text{ km/h}$ bo‘lgan poyezd uzunligi $l_2 = ${lBridge}\\text{ m}$ bo‘lgan ko‘prikdan necha sekundda to‘liq o‘tib ketadi?`,
        ...opt,
        solutionSteps: [
          { title: "1. Tezlikni m/s ga o'tkazish", tex: `v = \\frac{${vKmh}}{3.6} = ${v}\\text{ m/s}` },
          { title: '2. Umumiy bosib o‘tilgan yo‘l', tex: `S = l_1 + l_2 = ${lTrain} + ${lBridge} = ${lTrain + lBridge}\\text{ m}` },
          { title: '3. O‘tish vaqti', tex: `t = \\frac{S}{v} = \\frac{${lTrain + lBridge}}{${v}} = ${formatNum(t)}\\text{ s}` },
        ],
        simParams: { mode: 'kinematics', v0: v, a: 0, t, s: lTrain + lBridge, v, label: 'Poyezd' },
      };
    }

    const a = difficulty === 'oson' ? randInt(2, 4) : randInt(3, 8);
    const t = difficulty === 'qiyin' ? randInt(6, 12) : randInt(3, 6);
    const v0 = difficulty === 'oson' ? 0 : randInt(2, 10);
    const s = v0 * t + 0.5 * a * t * t;
    const v = v0 + a * t;
    const opt = buildOptions(s, 'm', [v0 * t + a * t * t, v * t, s / 2, s + a * t]);

    return {
      topicId: topic.id,
      problemNumber: randInt(4, 24),
      difficulty,
      simType: 'kinematics',
      questionHtml: `Jism $v_0 = ${v0}\\text{ m/s}$ boshlang‘ich tezlik va $a = ${a}\\text{ m/s}^2$ o‘zgarmas tezlanish bilan to‘g‘ri chiziqli harakat qilmoqda. $t = ${t}\\text{ s}$ vaqt ichida jism qanday $S$ yo‘l bosib o‘tadi?`,
      ...opt,
      solutionSteps: [
        { title: '1. Ko‘chish formulasi', tex: `S = v_0 t + \\frac{a t^2}{2}` },
        { title: "2. Sonlarni qo'yish", tex: `S = ${v0} \\cdot ${t} + \\frac{${a} \\cdot ${t}^2}{2}` },
        { title: '3. Yakuniy hisob', tex: `S = ${v0 * t} + ${0.5 * a * t * t} = ${s}\\text{ m}` },
      ],
      simParams: { mode: 'kinematics', v0, a, t, s, v, label: 'Avtomobil' },
    };
  },

  projectile: (topic, difficulty) => {
    const g = 10;
    const angles = [
      { deg: 30, sin: 0.5, cos: 0.87 },
      { deg: 37, sin: 0.6, cos: 0.8 },
      { deg: 53, sin: 0.8, cos: 0.6 },
      { deg: 45, sin: 0.71, cos: 0.71 },
    ];
    const ang = difficulty === 'oson' ? angles[0] : pickRandom(angles.slice(0, 3));
    const v0 = pickRandom([20, 30, 40, 50]);
    const vy = roundClean(v0 * ang.sin, 1);
    const vx = roundClean(v0 * ang.cos, 1);
    const tFlight = roundClean((2 * vy) / g, 2);
    const hMax = roundClean((vy * vy) / (2 * g), 2);
    const range = roundClean(vx * tFlight, 1);

    const askRange = difficulty !== 'oson';
    if (askRange) {
      const opt = buildOptions(range, 'm', [roundClean(v0 * tFlight, 1), hMax, range / 2, range * 1.5]);
      return {
        topicId: topic.id,
        problemNumber: randInt(12, 36),
        difficulty,
        simType: 'projectile',
        questionHtml: `Jism gorizontga $\\alpha = ${ang.deg}^\\circ$ burchak ostida $v_0 = ${v0}\\text{ m/s}$ tezlik bilan otildi. Jismning uchish uzoqligini ($\\text{m}$) toping. ($g = 10\\text{ m/s}^2$, $\\sin ${ang.deg}^\\circ = ${ang.sin}$, $\\cos ${ang.deg}^\\circ = ${ang.cos}$)`,
        ...opt,
        solutionSteps: [
          { title: '1. Tezlik tashkil etuvchilari va uchish vaqti', tex: `t = \\frac{2 v_0 \\sin\\alpha}{g} = \\frac{2 \\cdot ${v0} \\cdot ${ang.sin}}{10} = ${tFlight}\\text{ s}` },
          { title: '2. Gorizontal tezlik', tex: `v_x = v_0 \\cos\\alpha = ${v0} \\cdot ${ang.cos} = ${vx}\\text{ m/s}` },
          { title: '3. Uchish uzoqligi', tex: `S = v_x \\cdot t = ${vx} \\cdot ${tFlight} = ${range}\\text{ m}` },
        ],
        simParams: { mode: 'projectile', v0, deg: ang.deg, vx, vy, tFlight, hMax, range, unknownField: 'S' },
      };
    }

    const opt = buildOptions(hMax, 'm', [roundClean((v0 * v0) / (2 * g), 1), tFlight * 10, hMax * 2, hMax / 2]);
    return {
      topicId: topic.id,
      problemNumber: randInt(5, 18),
      difficulty,
      simType: 'projectile',
      questionHtml: `Sharcha gorizontga $\\alpha = ${ang.deg}^\\circ$ burchak ostida $v_0 = ${v0}\\text{ m/s}$ boshlang‘ich tezlik bilan otildi. Sharchaning maksimal ko‘tarilish balandligi $H_{\\max}$ ($\\text{m}$) nimaga teng? ($g = 10\\text{ m/s}^2$, $\\sin ${ang.deg}^\\circ = ${ang.sin}$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Maksimal balandlik formulasi', tex: `H_{\\max} = \\frac{(v_0 \\sin\\alpha)^2}{2g}` },
        { title: "2. Sonlarni qo'yish", tex: `H_{\\max} = \\frac{(${v0} \\cdot ${ang.sin})^2}{2 \\cdot 10} = \\frac{${vy}^2}{20}` },
        { title: '3. Yakuniy hisob', tex: `H_{\\max} = ${formatNum(hMax)}\\text{ m}` },
      ],
      simParams: { mode: 'projectile', v0, deg: ang.deg, vx, vy, tFlight, hMax, range, unknownField: 'H' },
    };
  },

  orbital: (topic, difficulty) => {
    const picked = pickRandom(TOPIC_26_TEMPLATES).generate(difficulty);
    return { ...picked, topicId: topic.id };
  },

  collision: (topic, difficulty) => pickRandom(TOPIC_33_TEMPLATES).generate(difficulty),

  dynamics: (topic, difficulty) => {
    const m = randInt(2, 10);
    const mu = difficulty === 'oson' ? 0.2 : pickRandom([0.1, 0.25, 0.3, 0.4]);
    const g = 10;
    const F = m * g * mu + m * randInt(2, 6);
    const Ffr = roundClean(mu * m * g, 2);
    const a = roundClean((F - Ffr) / m, 2);
    const opt = buildOptions(a, 'm/s²', [F / m, (F + Ffr) / m, a * 2, mu * g]);

    return {
      topicId: topic.id,
      problemNumber: randInt(4, 28),
      difficulty,
      simType: 'dynamics',
      questionHtml: `Gorizontal sirtda turgan massasi $m = ${m}\\text{ kg}$ bo‘lgan jismga gorizontal yo‘nalishda $F = ${formatNum(F)}\\text{ N}$ kuch ta’sir etmoqda. Sirpanish ishqalanish koeffitsiyenti $\\mu = ${mu}$ bo‘lsa, jismning tezlanishini ($\\text{m/s}^2$) toping. ($g = 10\\text{ m/s}^2$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Nyutonning II qonuni', tex: `m a = F - F_{\\text{ishq}} = F - \\mu m g` },
        { title: "2. Sonlarni qo'yish", tex: `${m} a = ${formatNum(F)} - ${mu} \\cdot ${m} \\cdot 10 = ${formatNum(F - Ffr)}\\text{ N}` },
        { title: '3. Yakuniy hisob', tex: `a = \\frac{${formatNum(F - Ffr)}}{${m}} = ${formatNum(a)}\\text{ m/s}^2` },
      ],
      simParams: { mode: 'dynamics', m, F, Ffr, a, mu },
    };
  },

  statika: (topic, difficulty) => {
    const l1 = pickRandom([20, 30, 40, 50]);
    const l2 = pickRandom([60, 80, 100, 120]);
    const m1 = pickRandom([6, 9, 12, 15]);
    const m2 = roundClean((m1 * l1) / l2, 2);
    const opt = buildOptions(m2, 'kg', [roundClean((m1 * l2) / l1, 2), m1, m2 * 2, m2 + 1.5]);

    return {
      topicId: topic.id,
      problemNumber: randInt(3, 22),
      difficulty,
      simType: 'statika',
      questionHtml: `Vaznsiz richagning chap yelkasiga tayanch nuqtasidan $l_1 = ${l1}\\text{ cm}$ masofada massasi $m_1 = ${m1}\\text{ kg}$ bo‘lgan yuk osilgan. Richag muvozanatda qolishi uchun tayanchdan $l_2 = ${l2}\\text{ cm}$ masofadagi o‘ng yelkasiga qanday $m_2$ ($\\text{kg}$) yuk osish kerak?`,
      ...opt,
      solutionSteps: [
        { title: '1. Kuch momentlari qoidasi', tex: `M_1 = M_2 \\implies m_1 g l_1 = m_2 g l_2` },
        { title: "2. Sonlarni qo'yish", tex: `m_2 = \\frac{m_1 l_1}{l_2} = \\frac{${m1} \\cdot ${l1}}{${l2}}` },
        { title: '3. Yakuniy hisob', tex: `m_2 = ${formatNum(m2)}\\text{ kg}` },
      ],
      simParams: { mode: 'statika', l1, l2, m1, m2 },
    };
  },

  fluid: (topic, difficulty) => {
    const rhoLiquid = 1000;
    const g = 10;
    const V_litr = pickRandom([2, 4, 5, 8, 10]);
    const V = V_litr / 1000;
    const FA = roundClean(rhoLiquid * g * V, 1);
    const rhoBody = pickRandom([2500, 2700, 4000, 7800]);
    const mBody = roundClean(rhoBody * V, 2);
    const opt = buildOptions(FA, 'N', [FA * 2, FA / 2, mBody * g, FA + 10]);

    return {
      topicId: topic.id,
      problemNumber: randInt(5, 29),
      difficulty,
      simType: 'fluid',
      questionHtml: `Hajmi $V = ${V_litr}\\text{ litr}$ bo‘lgan jism suvga ($\\rho = 1000\\text{ kg/m}^3$) to‘liq botirildi. Jismga ta’sir etuvchi Arximed (itarib chiqaruvchi) kuchini ($\\text{N}$) aniqlang. ($g = 10\\text{ m/s}^2$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Hajmni SI ga o‘tkazish', tex: `V = ${V_litr}\\text{ l} = ${V}\\text{ m}^3` },
        { title: '2. Arximed kuchi formulasi', tex: `F_A = \\rho_{\\text{suy}} \\cdot g \\cdot V = 1000 \\cdot 10 \\cdot ${V}` },
        { title: '3. Yakuniy hisob', tex: `F_A = ${formatNum(FA)}\\text{ N}` },
      ],
      simParams: { mode: 'fluid', V_litr, rhoLiquid, rhoBody, FA, mBody },
    };
  },

  oscillation: (topic, difficulty) => {
    const g = 10;
    const k = pickRandom([1, 2, 3, 4]);
    const Lclean = k * k;
    const T = 2 * k;
    const opt = buildOptions(T, 's', [k, 4 * k, T * 2, roundClean(Math.sqrt(Lclean), 2)]);

    return {
      topicId: topic.id,
      problemNumber: randInt(2, 18),
      difficulty,
      simType: 'oscillation',
      questionHtml: `Uzunligi $l = ${Lclean}\\text{ m}$ bo‘lgan matematik mayatnikning kichik tebranishlar davrini ($\\text{s}$) aniqlang. ($g = \\pi^2 \\approx 10\\text{ m/s}^2$ deb olinsin)`,
      ...opt,
      solutionSteps: [
        { title: '1. Gyuygens formulasi', tex: `T = 2\\pi\\sqrt{\\frac{l}{g}}` },
        { title: "2. Sonlarni qo'yish", tex: `T = 2\\pi\\sqrt{\\frac{${Lclean}}{\\pi^2}} = 2\\sqrt{${Lclean}}` },
        { title: '3. Yakuniy hisob', tex: `T = 2 \\cdot ${k} = ${T}\\text{ s}` },
      ],
      simParams: { mode: 'oscillation', L: Lclean, T, g },
    };
  },

  thermo: (topic, difficulty) => {
    const nu = pickRandom([1, 2, 3, 4]);
    const dT = pickRandom([50, 100, 150, 200]);
    const R = 8.31;
    const dU = roundClean(1.5 * nu * R * dT, 1);
    const opt = buildOptions(dU, 'J', [
      roundClean(nu * R * dT, 1),
      roundClean(2.5 * nu * R * dT, 1),
      dU * 2,
      dU / 2,
    ]);

    return {
      topicId: topic.id,
      problemNumber: randInt(5, 22),
      difficulty,
      simType: 'thermo',
      questionHtml: `$\\nu = ${nu}\\text{ mol}$ bir atomli ideal gaz izoxorik ravishda $\\Delta T = ${dT}\\text{ K}$ ga qizdirildi. Gazning ichki energiyasi o‘zgarishini ($\\text{J}$) toping. ($R = 8.31\\text{ J/(mol}\\cdot\\text{K)}$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Bir atomli gaz ichki energiyasi', tex: `\\Delta U = \\frac{3}{2}\\nu R \\Delta T` },
        { title: "2. Sonlarni qo'yish", tex: `\\Delta U = 1.5 \\cdot ${nu} \\cdot 8.31 \\cdot ${dT}` },
        { title: '3. Yakuniy hisob', tex: `\\Delta U = ${formatNum(dU)}\\text{ J}` },
      ],
      simParams: { mode: 'thermo', nu, dT, dU },
    };
  },

  electro: (topic, difficulty) => {
    const q1 = pickRandom([2, 3, 4, 6]); // uC
    const q2 = pickRandom([3, 4, 6, 8]); // uC
    const rCm = pickRandom([3, 6, 10, 30]);
    const r = rCm / 100;
    const kConst = 9e9;
    const F = roundClean((kConst * q1 * 1e-6 * q2 * 1e-6) / (r * r), 2);
    const opt = buildOptions(F, 'N', [roundClean(F / 2, 2), roundClean(F * 2, 2), roundClean(F * r, 2), roundClean(F / 10, 2)]);

    return {
      topicId: topic.id,
      problemNumber: randInt(4, 24),
      difficulty,
      simType: 'electro',
      questionHtml: `Vakuumda bir-biridan $r = ${rCm}\\text{ cm}$ masofada joylashgan $q_1 = ${q1}\\text{ }\\mu\\text{C}$ va $q_2 = ${q2}\\text{ }\\mu\\text{C}$ nuqtaviy zaryadlarning o‘zaro ta’sir kuchini ($\\text{N}$) hisoblang. ($k = 9 \\cdot 10^9\\text{ N}\\cdot\\text{m}^2/\\text{C}^2$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Kulon qonuni', tex: `F = k \\frac{|q_1| \\cdot |q_2|}{r^2}` },
        { title: "2. Sonlarni SI ga o'tkazish", tex: `F = 9 \\cdot 10^9 \\cdot \\frac{${q1}\\cdot 10^{-6} \\cdot ${q2}\\cdot 10^{-6}}{(${r})^2}` },
        { title: '3. Yakuniy hisob', tex: `F = ${formatNum(F)}\\text{ N}` },
      ],
      simParams: { mode: 'electro', q1, q2, rCm, F },
    };
  },

  circuit: (topic, difficulty) => {
    const U = pickRandom([12, 24, 36, 48, 60]);
    const R1 = pickRandom([2, 4, 6]);
    const R2 = pickRandom([4, 6, 8]);
    const isParallel = difficulty === 'qiyin' || (difficulty === 'orta' && Math.random() > 0.5);
    const Req = isParallel ? roundClean((R1 * R2) / (R1 + R2), 2) : R1 + R2;
    const I = roundClean(U / Req, 2);
    const P = roundClean(U * I, 2);

    const opt = buildOptions(I, 'A', [
      roundClean(U / R1, 2),
      roundClean(U / R2, 2),
      isParallel ? roundClean(U / (R1 + R2), 2) : roundClean(U / ((R1 * R2) / (R1 + R2)), 2),
      I * 2,
    ]);

    return {
      topicId: topic.id,
      problemNumber: randInt(6, 26),
      difficulty,
      simType: 'circuit',
      questionHtml: `Kuchlanishi $U = ${U}\\text{ V}$ bo‘lgan tarmoqqa qarshiliklari $R_1 = ${R1}\\text{ }\\Omega$ va $R_2 = ${R2}\\text{ }\\Omega$ bo‘lgan ikkita rezistor ${isParallel ? 'parallel' : 'ketma-ket'} ulandi. Zanjirdagi umumiy tok kuchini ($\\text{A}$) aniqlang.`,
      ...opt,
      solutionSteps: [
        {
          title: isParallel ? '1. Parallel ulash va Om qonuni' : '1. Ketma-ket ulash va Om qonuni',
          tex: isParallel
            ? `R_{\\text{um}} = \\frac{R_1 R_2}{R_1 + R_2} = ${formatNum(Req)}\\text{ }\\Omega`
            : `R_{\\text{um}} = R_1 + R_2 = ${R1} + ${R2} = ${Req}\\text{ }\\Omega`,
        },
        { title: '2. Tok kuchini hisoblash', tex: `I = \\frac{U}{R_{\\text{um}}} = \\frac{${U}}{${formatNum(Req)}}` },
        { title: '3. Yakuniy hisob', tex: `I = ${formatNum(I)}\\text{ A} \\quad (P = ${formatNum(P)}\\text{ W})` },
      ],
      simParams: { mode: 'circuit', connection: isParallel ? 'parallel' : 'series', U, R1, R2, Req, I, P },
    };
  },

  magnetism: (topic, difficulty) => {
    const B = pickRandom([0.2, 0.4, 0.5, 0.8]);
    const I = pickRandom([5, 10, 15, 20]);
    const lCm = pickRandom([20, 40, 50, 80]);
    const l = lCm / 100;
    const angle = difficulty === 'oson' ? 90 : pickRandom([30, 90]);
    const sinA = angle === 30 ? 0.5 : 1;
    const F = roundClean(B * I * l * sinA, 2);
    const opt = buildOptions(F, 'N', [roundClean(F * 2, 2), roundClean(F / 2, 2), roundClean(B * I * lCm, 1), F + 1]);

    return {
      topicId: topic.id,
      problemNumber: randInt(4, 21),
      difficulty,
      simType: 'magnetism',
      questionHtml: `Induksiyasi $B = ${B}\\text{ T}$ bo‘lgan bir jinsli magnit maydonda uzunligi $l = ${lCm}\\text{ cm}$ bo‘lgan to‘g‘ri o‘tkazgichdan $I = ${I}\\text{ A}$ tok o‘tmoqda. O‘tkazgich maydon kuch chiziqlariga $${angle}^\\circ$ burchak ostida joylashgan bo‘lsa, unga ta’sir etuvchi Amper kuchini ($\\text{N}$) toping.`,
      ...opt,
      solutionSteps: [
        { title: '1. Amper kuchi formulasi', tex: `F_A = B \\cdot I \\cdot l \\cdot \\sin\\alpha` },
        { title: "2. Sonlarni SI ga o'tkazish", tex: `F_A = ${B} \\cdot ${I} \\cdot ${l} \\cdot \\sin ${angle}^\\circ` },
        { title: '3. Yakuniy hisob', tex: `F_A = ${formatNum(F)}\\text{ N}` },
      ],
      simParams: { mode: 'magnetism', B, I, lCm, angle, F },
    };
  },

  optics: (topic, difficulty) => {
    if (topic.id >= 137) {
      // Fotoeffekt / Fotonlar (138, 140-mavzu)
      const hnu = pickRandom([4.2, 5.0, 6.2, 7.5]); // eV
      const A = pickRandom([2.0, 2.2, 2.5, 3.0]); // eV
      const Ek = roundClean(hnu - A, 2);
      const opt = buildOptions(Ek, 'eV', [roundClean(hnu + A, 2), A, roundClean(Ek * 2, 2), roundClean(Ek / 2, 2)]);
      return {
        topicId: topic.id,
        problemNumber: randInt(8, 32),
        difficulty,
        simType: 'optics',
        subMode: 'photoelectric',
        questionHtml: `Metall sirtiga energiyasi $E_{\\text{foton}} = ${hnu}\\text{ eV}$ bo‘lgan fotonlar tushmoqda. Elektronlarning metalldan chiqish ishi $A_{\\text{chiq}} = ${A}\\text{ eV}$ ga teng bo‘lsa, uchib chiqqan fotoelektronlarning maksimal kinetik energiyasini ($\\text{eV}$) aniqlang.`,
        ...opt,
        solutionSteps: [
          { title: '1. Eynshteynning fotoeffekt tenglamasi', tex: `h\\nu = A_{\\text{chiq}} + E_{k,\\max}` },
          { title: "2. Sonlarni qo'yish", tex: `E_{k,\\max} = ${hnu} - ${A}` },
          { title: '3. Yakuniy hisob', tex: `E_{k,\\max} = ${formatNum(Ek)}\\text{ eV}` },
        ],
        simParams: { mode: 'optics', subMode: 'photoelectric', hnu, A, Ek },
      };
    }

    const configs = [
      { F: 20, d: 30, f: 60 },
      { F: 15, d: 30, f: 30 },
      { F: 12, d: 20, f: 30 },
      { F: 10, d: 15, f: 30 },
      { F: 25, d: 50, f: 50 },
    ];
    const { F, d, f } = pickRandom(configs);
    const opt = buildOptions(f, 'cm', [d + F, Math.abs(d - F), f / 2, f * 2]);

    return {
      topicId: topic.id,
      problemNumber: randInt(3, 19),
      difficulty,
      simType: 'optics',
      subMode: 'lens',
      questionHtml: `Fokus masofasi $F = ${F}\\text{ cm}$ bo‘lgan yig‘uvchi linzadan $d = ${d}\\text{ cm}$ masofada buyum joylashtirilgan. Buyumning haqiqiy tasviri linzadan qanday $f$ masofada ($\\text{cm}$) hosil bo‘ladi?`,
      ...opt,
      solutionSteps: [
        { title: '1. Yupqa linza formulasi', tex: `\\frac{1}{F} = \\frac{1}{d} + \\frac{1}{f} \\implies f = \\frac{d \\cdot F}{d - F}` },
        { title: "2. Sonlarni qo'yish", tex: `f = \\frac{${d} \\cdot ${F}}{${d} - ${F}} = \\frac{${d * F}}{${d - F}}` },
        { title: '3. Yakuniy hisob', tex: `f = ${f}\\text{ cm}` },
      ],
      simParams: { mode: 'optics', subMode: 'lens', F, d, f },
    };
  },

  nuclear: (topic, difficulty) => {
    const T = pickRandom([8, 16, 24, 30]); // sutka or soat
    const k = difficulty === 'oson' ? pickRandom([2, 3]) : pickRandom([2, 3, 4]);
    const t = k * T;
    const N0 = pickRandom([16, 32, 64, 80]);
    const decayedPct = roundClean((1 - 1 / (2 ** k)) * 100, 2);
    const remaining = roundClean(N0 / (2 ** k), 2);

    const askPct = Math.random() > 0.45;
    if (askPct) {
      const opt = buildOptions(decayedPct, '%', [roundClean(100 / (2 ** k), 2), 50, 62.5, 90]);
      return {
        topicId: topic.id,
        problemNumber: randInt(9, 22),
        difficulty,
        simType: 'nuclear',
        questionHtml: `Radioaktiv izotopning yarim yemirilish davri $T = ${T}\\text{ sutka}$. $t = ${t}\\text{ sutka}$ vaqt ichida boshlang‘ich atomlarning necha foizi ($) yemiriladi?`.replace('($)', '($\\%$)'),
        ...opt,
        solutionSteps: [
          { title: '1. Yarim yemirilish davrlari soni', tex: `n = \\frac{t}{T} = \\frac{${t}}{${T}} = ${k}` },
          { title: '2. Qolgan va yemirilgan ulush', tex: `\\frac{N}{N_0} = 2^{-${k}} = \\frac{1}{${2 ** k}}, \\quad \\eta_{\\text{yem}} = \\left(1 - \\frac{1}{${2 ** k}}\\right)\\cdot 100\\%` },
          { title: '3. Yakuniy hisob', tex: `\\eta_{\\text{yem}} = ${formatNum(decayedPct)}\\%` },
        ],
        simParams: { mode: 'nuclear', T, t, k, N0, remaining, decayedPct },
      };
    }

    const opt = buildOptions(remaining, 'g', [N0 - remaining, remaining * 2, N0 / k, remaining / 2]);
    return {
      topicId: topic.id,
      problemNumber: randInt(5, 19),
      difficulty,
      simType: 'nuclear',
      questionHtml: `Boshlang‘ich massasi $m_0 = ${N0}\\text{ g}$ bo‘lgan radioaktiv moddaning yarim yemirilish davri $T = ${T}\\text{ soat}$. $t = ${t}\\text{ soat}$ dan keyin uning necha gramm qismi yemirilmay qoladi?`,
      ...opt,
      solutionSteps: [
        { title: '1. Radioaktiv yemirilish qonuni', tex: `m = m_0 \\cdot 2^{-t/T}` },
        { title: "2. Sonlarni qo'yish", tex: `m = ${N0} \\cdot 2^{-${t}/${T}} = ${N0} \\cdot 2^{-${k}}` },
        { title: '3. Yakuniy hisob', tex: `m = \\frac{${N0}}{${2 ** k}} = ${formatNum(remaining)}\\text{ g}` },
      ],
      simParams: { mode: 'nuclear', T, t, k, N0, remaining, decayedPct },
    };
  },

  units: (topic, difficulty) => {
    const bank = [
      {
        num: 1,
        expr: `\\frac{\\text{kg} \\cdot \\text{m}^2}{\\text{s}^3}`,
        answer: 'Quvvat',
        distractors: ['Energiya', 'Kuch', 'Magnit induksiyasi', 'Elektr kuchlanganligi'],
        tex: `[P] = \\frac{[A]}{[t]} = \\frac{\\text{J}}{\\text{s}} = \\frac{\\text{kg}\\cdot\\text{m}^2}{\\text{s}^3}`,
      },
      {
        num: 3,
        expr: `\\frac{\\text{kg}}{\\text{m} \\cdot \\text{s}^2}`,
        answer: 'Bosim',
        distractors: ['Kuch', 'Impuls', 'Ish', 'Tezlik'],
        tex: `[p] = \\frac{[F]}{[S]} = \\frac{\\text{kg}\\cdot\\text{m}/\\text{s}^2}{\\text{m}^2} = \\frac{\\text{kg}}{\\text{m}\\cdot\\text{s}^2}`,
      },
      {
        num: 4,
        expr: `\\frac{\\text{kg} \\cdot \\text{m}^2}{\\text{s}}`,
        answer: 'Plank doimiysi',
        distractors: ['Energiya', 'Impuls', 'Bolsman doimiysi', 'Bosim'],
        tex: `[h] = \\frac{[E]}{[\\nu]} = \\text{J}\\cdot\\text{s} = \\frac{\\text{kg}\\cdot\\text{m}^2}{\\text{s}}`,
      },
      {
        num: 8,
        expr: `\\frac{\\text{N} \\cdot \\text{s}}{\\text{C} \\cdot \\text{m}}`,
        answer: 'Magnit maydon induksiyasi',
        distractors: ['Elektr maydon kuchlanganligi', 'Energiya', 'Tezlik', 'Qarshilik'],
        tex: `[B] = \\frac{[F]}{[q][v]} = \\frac{\\text{N}}{\\text{C}\\cdot (\\text{m}/\\text{s})} = \\frac{\\text{N}\\cdot\\text{s}}{\\text{C}\\cdot\\text{m}}`,
      },
      {
        num: 11,
        expr: `\\frac{\\text{N} \\cdot \\text{m}}{\\text{C}}`,
        answer: 'Potensial (Kuchlanish)',
        distractors: ['Kuch', 'Zaryad', 'Elektr sig‘im', 'Magnit oqimi'],
        tex: `[\\varphi] = \\frac{[A]}{[q]} = \\frac{\\text{J}}{\\text{C}} = \\frac{\\text{N}\\cdot\\text{m}}{\\text{C}}`,
      },
    ];
    const item = pickRandom(bank);
    const opt = buildTextOptions(item.answer, item.distractors);
    return {
      topicId: topic.id,
      problemNumber: item.num,
      difficulty,
      simType: 'units',
      questionHtml: `$${item.expr}$ o‘lchov birligi quyidagi fizik kattalik yoki doimiylardan qaysi biriga mos keladi?`,
      ...opt,
      solutionSteps: [
        { title: '1. Asosiy formuladan birlik chiqarish', tex: item.tex },
        { title: '2. Yakuniy javob', tex: `\\text{Kattalik: } \\textbf{${item.answer}}` },
      ],
      simParams: { mode: 'units', expr: item.expr, answer: item.answer },
    };
  },
};

const SCENE_OVERRIDES = {
  circular_transmission: (topic, difficulty) => {
    const r1 = pickRandom([10, 15, 20, 30]); // cm
    const r2 = pickRandom([5, 10, 15]); // cm
    const omega1 = pickRandom([4, 6, 8, 12]); // rad/s
    const omega2 = roundClean((omega1 * r1) / r2, 2);
    const opt = buildOptions(omega2, 'rad/s', [roundClean((omega1 * r2) / r1, 2), omega1, omega2 * 2, omega2 / 2]);
    return {
      topicId: topic.id,
      problemNumber: randInt(2, 16),
      difficulty,
      simType: 'kinematics',
      questionHtml: `Radiuslari $R_1 = ${r1}\\text{ cm}$ va $R_2 = ${r2}\\text{ cm}$ bo‘lgan ikkita shkiv tasma yordamida ulangan. Birinchi shkiv $\\omega_1 = ${omega1}\\text{ rad/s}$ burchak tezlik bilan aylansa, ikkinchi shkivning burchak tezligini ($\\text{rad/s}$) toping.`,
      ...opt,
      solutionSteps: [
        { title: '1. Tasmali uzatmada chiziqli tezlik tengligi', tex: `v_1 = v_2 \\implies \\omega_1 R_1 = \\omega_2 R_2` },
        { title: '2. Burchak tezlikni topish', tex: `\\omega_2 = \\frac{\\omega_1 R_1}{R_2} = \\frac{${omega1} \\cdot ${r1}}{${r2}} = ${formatNum(omega2)}\\text{ rad/s}` },
      ],
      simParams: { mode: 'kinematics', r1, r2, omega1, omega2, v: roundClean((omega1 * r1) / 100, 2) },
    };
  },
  elevator_weight: (topic, difficulty) => {
    const m = randInt(40, 80);
    const a = pickRandom([2, 3, 4, 5]);
    const g = 10;
    const isUp = Math.random() > 0.45;
    const P = m * (isUp ? g + a : g - a);
    const opt = buildOptions(P, 'N', [m * g, m * (isUp ? g - a : g + a), m * a, P + 100]);
    return {
      topicId: topic.id,
      problemNumber: randInt(3, 18),
      difficulty,
      simType: 'dynamics',
      questionHtml: `Massasi $m = ${m}\\text{ kg}$ bo‘lgan yuk lift ichida $a = ${a}\\text{ m/s}^2$ tezlanish bilan vertikal ${isUp ? 'yuqoriga' : 'pastga'} harakatlanmoqda. Yukning lift poliga ko‘rsatadigan vaznini ($\\text{N}$) toping. ($g = 10\\text{ m/s}^2$)`,
      ...opt,
      solutionSteps: [
        { title: '1. Liftdagi jism vazni formulasi', tex: isUp ? `P = m(g + a)` : `P = m(g - a)` },
        { title: '2. Yakuniy hisob', tex: `P = ${m} \\cdot (10 ${isUp ? '+' : '-'} ${a}) = ${P}\\text{ N}` },
      ],
      simParams: { mode: 'dynamics', m, a, g, isUp, P },
    };
  },
  spring_hooke: (topic, difficulty) => {
    const k = pickRandom([100, 200, 250, 400]);
    const xCm = pickRandom([2, 4, 5, 8]);
    const F = roundClean(k * (xCm / 100), 2);
    const opt = buildOptions(F, 'N', [F * 2, F / 2, k * xCm, F + 5]);
    return {
      topicId: topic.id,
      problemNumber: randInt(4, 20),
      difficulty,
      simType: 'oscillation',
      questionHtml: `Bikrligi $k = ${k}\\text{ N/m}$ bo‘lgan prujina tashqi kuch ta’sirida $\\Delta x = ${xCm}\\text{ cm}$ ga cho‘zildi. Prujinada hosil bo‘lgan elastiklik kuchini ($\\text{N}$) aniqlang.`,
      ...opt,
      solutionSteps: [
        { title: '1. Guk qonuni', tex: `F = k \\cdot \\Delta x` },
        { title: '2. Hisoblash', tex: `F = ${k} \\cdot ${xCm / 100} = ${formatNum(F)}\\text{ N}` },
      ],
      simParams: { mode: 'oscillation', k, xCm, F, L: 4 },
    };
  },
  lorentz_helix_3d: (topic, difficulty) => {
    const q = pickRandom([2, 4, 5]); // uC
    const v = pickRandom([10, 20, 30]); // km/s -> *1e3
    const B = pickRandom([0.2, 0.4, 0.5]);
    const F = roundClean(q * 1e-6 * v * 1e3 * B * 1000, 3); // mN
    const opt = buildOptions(F, 'mN', [F * 2, F / 2, roundClean(F * 1.5, 3), F + 2]);
    return {
      topicId: topic.id,
      problemNumber: randInt(6, 22),
      difficulty,
      simType: 'magnetism',
      questionHtml: `Zaryadi $q = ${q}\\text{ }\\mu\\text{C}$ bo‘lgan zarracha induksiyasi $B = ${B}\\text{ T}$ bo‘lgan magnit maydonga kuch chiziqlariga tik ravishda $v = ${v}\\text{ km/s}$ tezlik bilan uchib kirdi. Zarrachaga ta’sir etuvchi Lorens kuchini ($\\text{mN}$) toping.`,
      ...opt,
      solutionSteps: [
        { title: '1. Lorens kuchi formulasi', tex: `F_L = q v B \\sin 90^\\circ` },
        { title: '2. Yakuniy hisob', tex: `F_L = ${q}\\cdot 10^{-6} \\cdot ${v * 1000} \\cdot ${B} = ${formatNum(F)}\\text{ mN}` },
      ],
      simParams: { mode: 'magnetism', q, v, B, F },
    };
  },
  gravity_well: (topic, difficulty) => {
    if (topic.id === 19) {
      const scenarios = [
        { name: 'Qurilish krani ko‘tarayotgan po‘lat to‘sin', m: pickRandom([120, 250, 400, 600]), g: 10, body: 'Yer' },
        { name: 'Mars sirtidagi tadqiqot roveri', m: pickRandom([180, 300, 450, 600]), g: 3.7, body: 'Mars' },
        { name: 'Oy yuzasidagi skafandrli astronavt', m: pickRandom([80, 100, 120, 150]), g: 1.6, body: 'Oy' },
        { name: 'Yupiter atmosferasidagi zond', m: pickRandom([40, 60, 80, 100]), g: 24.8, body: 'Yupiter' },
        { name: 'Daraxtdan tushayotgan olma', m: pickRandom([0.2, 0.3, 0.5]), g: 10, body: 'Yer' },
      ];
      const sc = pickRandom(scenarios);
      const F = roundClean(sc.m * sc.g, 2);
      const opt = buildOptions(F, 'N', [roundClean(F * 2, 2), roundClean(F / 2, 2), roundClean(sc.m * 9.8 + 15, 2), roundClean(F + 25, 2)]);
      return {
        topicId: topic.id,
        problemNumber: randInt(2, 18),
        difficulty,
        simType: 'dynamics',
        questionHtml: `Hayotiy masala (${sc.body}): Massasi $m = ${sc.m}\\text{ kg}$ bo‘lgan **${sc.name.toLowerCase()}** ga ta’sir etuvchi og‘irlik kuchini ($\\text{N}$) hisoblang. ($g = ${sc.g}\\text{ m/s}^2$)`,
        ...opt,
        solutionSteps: [
          { title: '1. Og‘irlik kuchi formulasi', tex: `F_{\\text{og‘ir}} = m \\cdot g` },
          { title: '2. Hisoblash', tex: `F = ${sc.m} \\cdot ${sc.g} = ${formatNum(F)}\\text{ N}` },
        ],
        simParams: { mode: 'dynamics', m: sc.m, F, mu: 0, planetName: sc.body, g0: sc.g },
      };
    }

    const rScale = pickRandom([2, 3, 4, 5]);
    const F0 = pickRandom([180, 360, 500, 720]);
    const Fnew = roundClean(F0 / (rScale * rScale), 2);
    const planet = pickRandom(['Mars', 'Oy', 'Yupiter', 'Yer']);
    const opt = buildOptions(Fnew, 'N', [roundClean(F0 / rScale, 2), roundClean(F0 * rScale, 2), roundClean(Fnew * 2, 2), F0]);
    return {
      topicId: topic.id,
      problemNumber: randInt(5, 24),
      difficulty,
      simType: 'orbital',
      questionHtml: `Butun olam tortishish qonuni (${planet}): Ikki kosmik kema orasidagi masofa $${rScale}$ marta orttirilsa, dastlab $F_0 = ${F0}\\text{ N}$ bo‘lgan gravitatsion tortishish kuchi necha Nyuton bo‘lib qoladi?`,
      ...opt,
      solutionSteps: [
        { title: '1. Butun olam tortishish qonuni', tex: `F = G \\frac{m_1 m_2}{r^2} \\implies F \\propto \\frac{1}{r^2}` },
        { title: '2. Hisoblash', tex: `F = \\frac{${F0}}{${rScale}^2} = \\frac{${F0}}{${rScale * rScale}} = ${formatNum(Fnew)}\\text{ N}` },
      ],
      simParams: { mode: 'orbital', planetName: planet, R_km: 3390, h_km: 1200, g0: 3.71 },
    };
  },
  capacitor_3d: (topic, difficulty) => {
    const C = pickRandom([4, 6, 8, 10]); // uF
    const U = pickRandom([10, 20, 30, 50]); // V
    const W = roundClean(0.5 * C * U * U * 1e-3, 2); // mJ
    const opt = buildOptions(W, 'mJ', [W * 2, W / 2, C * U, W + 1.5]);
    return {
      topicId: topic.id,
      problemNumber: randInt(4, 18),
      difficulty,
      simType: 'electro',
      questionHtml: `Sig‘imi $C = ${C}\\text{ }\\mu\\text{F}$ bo‘lgan yassi kondensator $U = ${U}\\text{ V}$ kuchlanishgacha zaryadlandi. Kondensator elektr maydoni energiyasini ($\\text{mJ}$) toping.`,
      ...opt,
      solutionSteps: [
        { title: '1. Kondensator energiyasi', tex: `W = \\frac{C U^2}{2}` },
        { title: '2. Hisoblash', tex: `W = \\frac{${C}\\cdot 10^{-6} \\cdot ${U}^2}{2} = ${formatNum(W)}\\text{ mJ}` },
      ],
      simParams: { mode: 'electro', C, U, W, q1: C, q2: U, rCm: 5 },
    };
  },
};

export function generateDeterministicProblem(topicId, difficulty) {
  const topicMeta = findTopicMeta(topicId) || findTopicMeta(26);
  const attachMeta = (base) => ({
    ...base,
    topicId: topicMeta.id,
    topicTitle: topicMeta.title,
    chapterTitle: topicMeta.chapterTitle,
    bookPage: topicMeta.page,
    sceneKey: topicMeta.sceneKey,
    sceneGroup: topicMeta.sceneGroup,
  });

  if (topicMeta.id === 26) {
    const matching = TOPIC_26_TEMPLATES.filter((t) => t.difficulties.includes(difficulty));
    const chosen = pickRandom(matching.length ? matching : TOPIC_26_TEMPLATES);
    return attachMeta(chosen.generate(difficulty));
  }

  if (topicMeta.id === 33) {
    const matching = TOPIC_33_TEMPLATES.filter((t) => t.difficulties.includes(difficulty));
    const chosen = pickRandom(matching.length ? matching : TOPIC_33_TEMPLATES);
    return attachMeta(chosen.generate(difficulty));
  }

  if (SCENE_OVERRIDES[topicMeta.sceneKey] && (topicMeta.sceneKey === 'gravity_well' || Math.random() > 0.2)) {
    return attachMeta(SCENE_OVERRIDES[topicMeta.sceneKey](topicMeta, difficulty));
  }

  const simType = topicMeta.simType || 'dynamics';
  const factory = MODE_FACTORIES[simType] || MODE_FACTORIES.dynamics;
  return attachMeta(factory(topicMeta, difficulty));
}

/**
 * Ochiq Laboratoriya (Open Lab) rejimi uchun interaktiv eksperimental topshiriq yaratadi.
 * O'quvchi slayderlar orqali parametrlarni o'zgartirib, simulyatsiyani ishga tushiradi va
 * aniq sonli javobni kiritib tekshiradi.
 */
export function generateOpenLabChallenge(topicId, difficulty) {
  const topicMeta = findTopicMeta(topicId) || findTopicMeta(26);
  const simType = topicMeta.simType || 'dynamics';

  if (simType === 'orbital') {
    const R = 6400;
    const g0 = 10;
    const v1 = 8;
    const factor = difficulty === 'oson' ? 2 : difficulty === 'orta' ? pickRandom([2, 3]) : pickRandom([3, 4]);
    const h = (factor * factor - 1) * R;
    const vTarget = roundClean(v1 / factor, 2);

    return {
      topicId: topicMeta.id,
      topicTitle: topicMeta.title,
      chapterTitle: topicMeta.chapterTitle,
      bookPage: topicMeta.page,
      sceneKey: topicMeta.sceneKey,
      sceneGroup: topicMeta.sceneGroup,
      problemNumber: randInt(10, 26),
      difficulty,
      simType: 'orbital',
      questionHtml: `Laboratoriya vazifasi: Yer sirtidan $h = ${h}\\text{ km}$ balandlikda sun’iy yo‘ldoshni doiraviy barqaror orbitaga chiqarish uchun unga qanday orbital tezlik $v$ ($\\text{km/s}$) berish kerak? Slayder orqali tezlikni sinab ko‘ring va aniq qiymatni kiriting.`,
      targetLabel: 'Orbital tezlik (v)',
      targetValue: vTarget,
      tolerance: 0.15,
      unit: 'km/s',
      formulaTex: `v = \\frac{v_1}{\\sqrt{1 + \\frac{h}{R}}} = \\sqrt{\\frac{g_0 R^2}{R + h}}`,
      labHint: `Agar $v < ${vTarget}\\text{ km/s}$ bo‘lsa yo‘ldosh ichkariga spiral qiladi, $v \\ge ${roundClean(vTarget * 1.414, 2)}\\text{ km/s}$ bo‘lsa Yerni tark etadi!`,
      sliders: [
        { key: 'h_km', label: 'Orbita balandligi (h)', unit: 'km', min: 3200, max: 57600, step: 3200, defaultValue: h },
        { key: 'v_kms', label: 'Uchirish tezligi (v)', unit: 'km/s', min: 1.0, max: 12.0, step: 0.1, defaultValue: roundClean(Math.max(1.5, vTarget - 1.2), 1) },
      ],
      simParams: {
        mode: 'orbital',
        planetName: 'Yer',
        R_km: R,
        h_km: h,
        g0,
        g_h: roundClean(g0 / (factor * factor), 3),
        v_kms: roundClean(Math.max(1.5, vTarget - 1.2), 1),
        v1_kms: v1,
        targetV: vTarget,
      },
      solutionSteps: [
        { title: '1. Gravitatsion tortishish va markazga intilma kuch', tex: `\\frac{GMm}{r^2} = \\frac{mv^2}{r} \\implies v = \\sqrt{\\frac{g_0 R^2}{R+h}}` },
        { title: '2. Hisoblash', tex: `v = \\frac{8}{\\sqrt{1 + ${h}/6400}} = \\frac{8}{${factor}} = ${formatNum(vTarget)}\\text{ km/s}` },
      ],
    };
  }

  if (simType === 'collision') {
    const m1 = randInt(3, 8);
    const m2 = randInt(2, 6);
    const v1 = randInt(4, 10);
    const v2 = difficulty === 'qiyin' ? -randInt(2, 5) : 0;
    const vFinal = roundClean((m1 * v1 + m2 * v2) / (m1 + m2), 2);

    return {
      topicId: topicMeta.id,
      topicTitle: topicMeta.title,
      chapterTitle: topicMeta.chapterTitle,
      bookPage: topicMeta.page,
      sceneKey: topicMeta.sceneKey,
      sceneGroup: topicMeta.sceneGroup,
      problemNumber: randInt(4, 20),
      difficulty,
      simType: 'collision',
      questionHtml: `Impuls laboratoriyasi: Massasi $m_1 = ${m1}\\text{ kg}$ va tezligi $v_1 = ${v1}\\text{ m/s}$ bo‘lgan kema ${v2 === 0 ? 'tinch turgan' : `qarama-qarshi $v_2 = ${Math.abs(v2)}\\text{ m/s}$ tezlikdagi`} $m_2 = ${m2}\\text{ kg}$ kapsulaga noelastik tutashadi. Tutashishdan keyingi umumiy tezlikni ($\\text{m/s}$) hisoblang va simulyatsiyada $P_{\\text{bosh}} = P_{\\text{yak}}$ ekanini tekshiring.`,
      targetLabel: "Umumiy tezlik (v')",
      targetValue: Math.abs(vFinal),
      tolerance: 0.15,
      unit: 'm/s',
      formulaTex: `m_1 \\vec{v}_1 + m_2 \\vec{v}_2 = (m_1 + m_2)\\vec{v}'`,
      labHint: `Boshlang'ich jami impuls $P_{\\text{bosh}} = ${m1 * v1 + m2 * v2}\\text{ kg}\\cdot\\text{m/s}$ to'qnashuvdan keyin ham o'zgarmaydi.`,
      sliders: [
        { key: 'm1', label: 'Kema massasi (m₁)', unit: 'kg', min: 1, max: 15, step: 1, defaultValue: m1 },
        { key: 'v1', label: 'Kema tezligi (v₁)', unit: 'm/s', min: 1, max: 15, step: 0.5, defaultValue: v1 },
        { key: 'm2', label: 'Kapsula massasi (m₂)', unit: 'kg', min: 1, max: 15, step: 1, defaultValue: m2 },
        { key: 'v2', label: 'Kapsula tezligi (v₂)', unit: 'm/s', min: -10, max: 10, step: 0.5, defaultValue: v2 },
      ],
      simParams: {
        mode: 'collision',
        collisionType: 'inelastic',
        m1,
        m2,
        v1,
        v2,
        v1After: vFinal,
        v2After: vFinal,
        p1: m1 * v1,
        p2: m2 * v2,
        bodyLabel: 'Kema',
      },
      solutionSteps: [
        { title: '1. Impuls saqlanish qonuni', tex: `v' = \\frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}` },
        { title: '2. Yakuniy tezlik', tex: `v' = \\frac{${m1 * v1 + m2 * v2}}{${m1 + m2}} = ${formatNum(Math.abs(vFinal))}\\text{ m/s}` },
      ],
    };
  }

  if (simType === 'projectile') {
    const v0 = pickRandom([20, 30, 40]);
    const deg = pickRandom([30, 37, 53]);
    const sinMap = { 30: 0.5, 37: 0.6, 53: 0.8 };
    const cosMap = { 30: 0.87, 37: 0.8, 53: 0.6 };
    const vx = roundClean(v0 * cosMap[deg], 1);
    const vy = roundClean(v0 * sinMap[deg], 1);
    const tFlight = roundClean((2 * vy) / 10, 2);
    const range = roundClean(vx * tFlight, 1);
    const hMax = roundClean((vy * vy) / 20, 1);

    return {
      topicId: topicMeta.id,
      topicTitle: topicMeta.title,
      chapterTitle: topicMeta.chapterTitle,
      bookPage: topicMeta.page,
      sceneKey: topicMeta.sceneKey,
      sceneGroup: topicMeta.sceneGroup,
      problemNumber: randInt(10, 34),
      difficulty,
      simType: 'projectile',
      questionHtml: `Ballistika laboratoriyasi: Snaryad gorizontga $\\alpha = ${deg}^\\circ$ burchak ostida $v_0 = ${v0}\\text{ m/s}$ tezlik bilan otildi. Uchish uzoqligini ($\\text{m}$) hisoblang va slayderlar orqali parvoz trayektoriyasini tekshiring. ($g = 10\\text{ m/s}^2$, $\\sin ${deg}^\\circ = ${sinMap[deg]}$, $\\cos ${deg}^\\circ = ${cosMap[deg]}$)`,
      targetLabel: 'Uchish uzoqligi (S)',
      targetValue: range,
      tolerance: 2.5,
      unit: 'm',
      formulaTex: `S = \\frac{v_0^2 \\sin(2\\alpha)}{g}, \\quad H_{\\max} = \\frac{(v_0 \\sin\\alpha)^2}{2g}`,
      labHint: `Eng uzoq uchish burchagi $\\alpha = 45^\\circ$ bo'lganda kuzatiladi.`,
      sliders: [
        { key: 'v0', label: 'Boshlang‘ich tezlik (v₀)', unit: 'm/s', min: 10, max: 60, step: 2, defaultValue: v0 },
        { key: 'deg', label: 'Otish burchagi (α)', unit: '°', min: 15, max: 80, step: 1, defaultValue: deg },
      ],
      simParams: { mode: 'projectile', v0, deg, vx, vy, tFlight, hMax, range },
      solutionSteps: [
        { title: '1. Uchish vaqti', tex: `t = \\frac{2 v_0 \\sin\\alpha}{g} = ${tFlight}\\text{ s}` },
        { title: '2. Uchish uzoqligi', tex: `S = v_0 \\cos\\alpha \\cdot t = ${range}\\text{ m}` },
      ],
    };
  }

  // Universal fallback Open Lab mapped from deterministic problem
  const base = generateDeterministicProblem(topicMeta.id, difficulty);
  const numericVal = typeof base.correctValue === 'number' ? base.correctValue : 10;
  const firstOpt = base.options.find((o) => o.letter === base.correctLetter);
  const unitMatch = firstOpt?.label?.replace(/^[\d.,-]+\s*/, '') || '';

  return {
    topicId: topicMeta.id,
    topicTitle: topicMeta.title,
    chapterTitle: topicMeta.chapterTitle,
    bookPage: topicMeta.page,
    sceneKey: topicMeta.sceneKey,
    sceneGroup: topicMeta.sceneGroup,
    problemNumber: base.problemNumber,
    difficulty,
    simType: base.simType,
    questionHtml: base.questionHtml,
    targetLabel: 'Aniq qiymat',
    targetValue: numericVal,
    tolerance: Math.max(0.1, Math.abs(numericVal) * 0.03),
    unit: unitMatch,
    formulaTex: base.solutionSteps?.[0]?.tex || 'F = m \\cdot a',
    labHint: 'Simulyatsiya parametrlarini o‘zgartirib, kattaliklar orasidagi bog‘lanishni kuzating.',
    sliders: buildSlidersForMode(base.simType, base.simParams),
    simParams: base.simParams,
    solutionSteps: base.solutionSteps,
  };
}

function buildSlidersForMode(simType, p = {}) {
  switch (simType) {
    case 'dynamics':
      return [
        { key: 'm', label: 'Massa (m)', unit: 'kg', min: 1, max: 20, step: 1, defaultValue: p.m || 5 },
        { key: 'F', label: 'Tortish kuchi (F)', unit: 'N', min: 5, max: 120, step: 2, defaultValue: p.F || 30 },
        { key: 'mu', label: 'Ishqalanish (μ)', unit: '', min: 0, max: 0.6, step: 0.05, defaultValue: p.mu || 0.2 },
      ];
    case 'oscillation':
      return [
        { key: 'L', label: 'Mayatnik uzunligi (l)', unit: 'm', min: 0.5, max: 16, step: 0.5, defaultValue: p.L || 4 },
      ];
    case 'circuit':
      return [
        { key: 'U', label: 'Kuchlanish (U)', unit: 'V', min: 6, max: 120, step: 6, defaultValue: p.U || 24 },
        { key: 'R1', label: 'Qarshilik R₁', unit: 'Ω', min: 1, max: 20, step: 1, defaultValue: p.R1 || 4 },
        { key: 'R2', label: 'Qarshilik R₂', unit: 'Ω', min: 1, max: 20, step: 1, defaultValue: p.R2 || 6 },
      ];
    default:
      return [];
  }
}
