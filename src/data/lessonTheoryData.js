/**
 * Sabab-mavzularning nazariy konfiguratsiyasi.
 *
 * Bu fayl — "naparnik" (second developer) uchun mo’ljallangan:
 *   1) `THEORY_OVERRIDES` ichiga mavzu raqami kaliti sifatida qo’lamankingiz yozing.
 *   2) Faqat `formula`, `variables`, `applies`, `boundaries` va `params` talab etiladi.
 *   3) Agar mavzu bu yerda bo’lmasa, `generateLessonTheory()` avtomatik
 *      `innovaCatalog.js`dagi `sceneKey` bo’yicha formulani hosil qiladi.
 *      Shu tariqa UI komponenti hech qanday bo’sh holatda ishlamaydi.
 *
 * Namuna:
 *   14: {
 *     formula: '\\\\vec{F} = m\\\\vec{a}',
 *     variables: [
 *       { symbol: 'F', name: 'Kuch', unit: 'N', note: 'Vector' },
 *       ...
 *     ],
 *     applies: '...',
 *     boundaries: '...',
 *     params: [{ key: 'm', label: 'Massa', min: 0.1, max: 50, step: 0.1, defaultValue: 1, unit: 'kg' }],
 *   }
 *
 * Foydalanish: `getLessonTheory(topicMeta)` — har doim shu funksiyadan oling,
 * to’g’ridan-to’g’ri obyektni import qilmang (fallback saqlanib qoladi).
 */

const v = (symbol, name, unit, note = '') => ({ symbol, name, unit, note });

const p = (key, label, min, max, step, defaultValue, unit, simKey = key) => ({
  key,
  label,
  min,
  max,
  step,
  defaultValue,
  unit,
  simKey,
});

const THEORY_OVERRIDES = {
  14: {
    formula: '\\\\vec{F} = m\\\\vec{a}',
    variables: [
      v('F', 'Natija kuchi', 'N', 'Kuch vektori'),
      v('m', 'Massa', 'kg', 'Jismning massasi'),
      v('a', 'Tezlanish', 'm/s²', 'Vektor tezlanish'),
    ],
    applies: 'Nyutonning birinchi qonuni sharoitida: jism bilan ishlaydigan barcha kuchlarning natijasi (summasi) masi va tezlanishni belgilaydi. Tekis sharoitda \(F = ma\) kalibr yotadi.',
    boundaries: 'Massa o’zgarmas deb qabul qilinadi; relativistik tezliklarda (\(v \\to c\)) bu shakl noto’g’ri bo’ladi. Yopiq sistemada umumiy impuls saqlanadi, lekin alohida kuchlar summasi tashqi kuchlar bo’ysunadi.',
    params: [
      p('m', 'Massa (m)', 0.1, 50, 0.1, 2, 'kg', 'm'),
      p('a', 'Tezlanish (a)', 0, 20, 0.1, 2, 'm/s²', 'a'),
    ],
  },
  16: {
    formula: '\\\\vec{F} = m\\\\vec{a}',
    variables: [
      v('F', 'Natija kuchi', 'N', ''),
      v('m', 'Massa', 'kg', ''),
      v('a', 'Tezlanish', 'm/s²', ''),
    ],
    applies: 'Jismga ta’sir qiluvchi barcha kuchlarning vektorski summasi uning massasi va tezlanishga teng. Ishlab chiqarishda real kuchlar (agrash, tortish, gvaytaris) alohida qidiriladi.',
    boundaries: 'Massa o’zgarmas; plastik deformatsiya kichik bo’lishi kerak. Kuchlar vektor sifatida qo’shilsa, natija kuchi bo’lishi mumkin — skalyar qo’shish xato.',
    params: [
      p('m', 'Massa (m)', 0.1, 50, 0.1, 2, 'kg', 'm'),
      p('F', 'Kuch (F)', 0, 200, 1, 20, 'N', 'F'),
    ],
  },
  17: {
    formula: 'm_1\\\\vec{v}_1 + m_2\\\\vec{v}_2 = m_1\\\\vec{v}_1\' + m_2\\\\vec{v}_2\'',
    variables: [
      v('m1', 'Birinchi massa', 'kg', ''),
      v('m2', 'Ikkinchi massa', 'kg', ''),
      v('v1', 'Birinchi boshlang’ichi tezligi', 'm/s', ''),
      v('v2', 'Ikkinchi boshlang’ichi tezligi', 'm/s', ''),
      v("v1'", 'Birinchi keyingi tezligi', 'm/s', ''),
      v("v2'", 'Ikkinchi keyingi tezligi', 'm/s', ''),
    ],
    applies: 'Yopiq sistemada (tashqi gorizontal kuch yo’q) zaxira olib tashlangan jismlarning umumiy impulsi saqlanadi. Jismlar uchraganingizdan keyin ham qo’llaniladi.',
    boundaries: 'Tashqi impuls (masalan, yer yoki dvigatel) bo’lsa, saqlanish buziladi. Elastik va ney_elastik to’qnashuvlar uchun energiya shartlari farq qiladi; bu formulaga faqat impuls qo’llaniladi.',
    params: [
      p('m1', 'm₁ (kg)', 0.1, 20, 0.1, 2, 'kg', 'm1'),
      p('m2', 'm₂ (kg)', 0.1, 20, 0.1, 2, 'kg', 'm2'),
      p('v1', 'v₁ (m/s)', -20, 20, 0.1, 6, 'm/s', 'v1'),
    ],
  },
  18: {
    formula: 'F = G\\\\frac{m_1 m_2}{r^2}',
    variables: [
      v('F', 'Tortishish kuchi', 'N', ''),
      v('G', 'Gravitatsiyay qonuniy koeffitsiyent', 'N·m²/kg²', '6.674×10⁻¹¹'),
      v('m1', 'Birinchi massa', 'kg', ''),
      v('m2', 'Ikkinchi massa', 'kg', ''),
      v('r', "Markazlar orasidagi masofa", 'm', ''),
    ],
    applies: 'Ikkita massali jism orasidagi gravitatsion tortishish kuchi. Yo’nalish har doim markazlarni bog’lovchi chiziq bo’ylab, har bir jismga markazga qarab.',
    boundaries: 'Makroskopik massalar va kichik masofalar uchun umumiy relativnostik teoriyasi aniqroq; \(r \\to 0\) da klassik formulа bulutlanadi. Massalar nuqtaviy deb qabul qilinadi.',
    params: [
      p('m1', 'm₁ (kg)', 1e20, 1e26, 1e20, 5.972e24, 'kg', 'm1'),
      p('m2', 'm₂ (kg)', 1e20, 1e26, 1e20, 7.342e22, 'kg', 'm2'),
      p('r', 'r (m)', 1, 1e9, 1, 3.844e8, 'm', 'r'),
    ],
  },
  20: {
    formula: 'F = -k\\\\Delta x',
    variables: [
      v('F', 'Elastiklik kuchi', 'N', ''),
      v('k', 'Prujina qattiqlik', 'N/m', ''),
      v('\\\\Delta x', 'Deformatsiya', 'm', ''),
    ],
    applies: 'Prujina (yoki deformatsiyalangan poyabzar) kuchi deformatsiyaga proporsional. Kichik deformatsiyalarda va elastik sohada aniq.',
    boundaries: 'Ruboff chegarasidan keyin kuch deformatsiyadan mustaqil bo’lishi mumkin; plastik deformatsiya yuz bergunda formula amalga oshmaydi. Massasiz prujina deb qabul qilinadi.',
    params: [
      p('k', 'k (N/m)', 1, 10000, 10, 200, 'N/m', 'k'),
      p('x', 'Δx (m)', -0.5, 0.5, 0.01, 0.1, 'm', 'x'),
    ],
  },
  21: {
    formula: 'W = m g',
    variables: [
      v('W', "Vazn (og’irlik kuchi)", 'N', ''),
      v('m', 'Massa', 'kg', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
    ],
    applies: "Jismning Yer (yoki boshqa sayyora) sirtiga ta’sir qiluvchi og’irlik kuchi. Vertikal yo’nalishda vazn va tortishish kuchi bir xil.",
    boundaries: "Gravitatsiya maydoni bir xil deb qabul qilinadi (\(g\) balandlik bo’yicha o’zgarmaydi). Yuqori balandlikda \(g\) kamayadi; vazn vektor sifatida quyiqa yo’nalgan.",
    params: [
      p('m', 'Massa (m)', 0.1, 200, 0.1, 2, 'kg', 'm'),
      p('g', 'g (m/s²)', 0, 25, 0.01, 9.81, 'm/s²', 'g'),
    ],
  },
  23: {
    formula: 'y = y_0 + v_{0y}t - \\\\frac{1}{2}gt^2',
    variables: [
      v('y', "Vertikal pozitsiya", 'm', ''),
      v('y0', 'Boshlang’ichi balandlik', 'm', ''),
      v('v0y', 'Boshlang’ichi vertikal tezlik', 'm/s', ''),
      v('g', 'Gravitatsiya tezligi', 'm/s²', ''),
      v('t', 'Vaqt', 's', ''),
    ],
    applies: "Vertikal yo’nalishda o’tib borayotgan jismning harakati, gorizontal tezlik o’zgarmaydi va gvaytaris harakatlanishi \(a_y = -g\) bilan tavsiflanadi.",
    boundaries: "Havo qarshiligi hisobga olinmagan; \(g\) doimiy. Juda yuqori tezliklarda relativistik tafsilotlar, juda kichik jismlaruda diffuse bilan farqlar paydo bo’ladi.",
    params: [
      p('v0', 'v₀ (m/s)', 0, 100, 0.1, 30, 'm/s', 'v0'),
      p('deg', 'α (°)', 0, 90, 1, 45, '°', 'deg'),
    ],
  },
  25: {
    formula: 'R = \\\\frac{v_0^2 \\\\sin(2\\\\alpha)}{g}',
    variables: [
      v('R', "Maksimal masofa (range)", 'm', ''),
      v('v0', 'Boshlang’ichi tezlik', 'm/s', ''),
      v('α', "O’tish burchagi", '°', ''),
      v('g', 'Gravitatsiya tezligi', 'm/s²', ''),
    ],
    applies: "Birxil kenglikka ega tekis yerda, gorizontal boshqa og’irliksiz o’tilgan jismning maksimal masofasi. \(45°\) burchagida maksimal.",
    boundaries: 'Havo qarshiligi va jismning o’lchami hisobga olinmagan; qamar shakli boulsa, formulа aniq emas. \(y_0 \\ne 0\) bo’lsa, qo’shimcha hadtabo ladi.',
    params: [
      p('v0', 'v₀ (m/s)', 1, 100, 0.1, 30, 'm/s', 'v0'),
      p('deg', 'α (°)', 1, 89, 1, 45, '°', 'deg'),
    ],
  },
  26: {
    formula: 'v = \\\\sqrt{\\\\frac{GM}{r}}',
    variables: [
      v('v', 'Doiraviy orbital tezlik', 'm/s', ''),
      v('G', 'Gravitatsiyay qonuni', 'N·m²/kg²', ''),
      v('M', "Markaz jismining massasi", 'kg', ''),
      v('r', "Orbital radiusi", 'm', ''),
    ],
    applies: "Nuqtaviy markaz atrofida doiraviy orbitada qayta qayta aylanayotgan kichik jism uchun barqaror orbital tezlik. \(r = R + h\).",
    boundaries: "Orbital ayanshoq bo’lsa, tezlik nuqta va \(v = \\sqrt{GM(2/r - 1/E)}\) shakliga o’tadi. Atmosfera va gravitatsiyon kaunti hisobga olinmagan; \(r \\le R\) da jism sayyora tushadi.",
    params: [
      p('R_km', 'R (km)', 1000, 100000, 100, 6400, 'km', 'R_km'),
      p('h_km', 'h (km)', 0, 200000, 100, 1200, 'km', 'h_km'),
    ],
  },
  33: {
    formula: 'm_1\\\\vec{v}_1 + m_2\\\\vec{v}_2 = (m_1+m_2)\\\\vec{v}\'',
    variables: [
      v('m1', 'Birinchi massa', 'kg', ''),
      v('m2', 'Ikkinchi massa', 'kg', ''),
      v('v1', 'Birinchi tezlik', 'm/s', ''),
      v('v2', 'Ikkinchi tezlik', 'm/s', ''),
      v("v'", 'Umumiy keyingi tezlik', 'm/s', ''),
    ],
    applies: 'Ney_elastik to’qnashuvda jismlar birgalikda harakat qiladi; umumiy impuls saqlanadi. Yopiq sistemada tashqi kuch yo’q.',
    boundaries: "To’qnashuvdan oldingi va keyingi tezliklar gorizontal bo’lishi kerak; vertikal kuchlar (gvaytaris, qog’oz) ta’sir qilsa, shart buziladi. Massalar o’zgarmas.",
    params: [
      p('m1', 'm₁ (kg)', 0.1, 20, 0.1, 4, 'kg', 'm1'),
      p('m2', 'm₂ (kg)', 0.1, 20, 0.1, 4, 'kg', 'm2'),
      p('v1', 'v₁ (m/s)', -20, 20, 0.1, 6, 'm/s', 'v1'),
    ],
  },
  42: {
    formula: 'F_2 = F_1 \\\\frac{A_2}{A_1}',
    variables: [
      v('F1', 'Kirish kuchi', 'N', ''),
      v('F2', 'Chiqish kuchi', 'N', ''),
      v('A1', 'Kirish kesimi', 'm²', ''),
      v('A2', 'Chiqish kesimi', 'm²', ''),
    ],
    applies: 'Paskal qonuni bo yicha ochiq, zichlik xaritasi maydoneshidagi suyuqlikda bosim bir xil boylab tarqaladi. Gidravlik pressda kuch maydon nisbati bilan oshadi.',
    boundaries: "Suyuqlik zichligi va ishqoriyasi majburiy; bosim yo’qolishi, issiqlik almashishi va dinamik oqim hisobga olinmagan. Maydonlar tekis bo’lishi kerak.",
    params: [
      p('F1', 'F₁ (N)', 1, 10000, 1, 100, 'N', 'F1'),
      p('A2', 'A₂ (m²)', 0.001, 10, 0.001, 0.01, 'm²', 'A2'),
    ],
  },
  47: {
    formula: 'F_b = \\\\rho V g',
    variables: [
      v('Fb', "Arximed kuchi", 'N', ''),
      v('ρ', "Suyulik zichligi", 'kg/m³', ''),
      v('V', "Suyulikka chuqur kirgan hajm", 'm³', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
    ],
    applies: "Suyulik ichida qayta qayta suvingan jismga ta’sir qiluvchi yuqoroga yo’nalgan Arximed kuchi. Ajralib tushgan hajm suyuqlik hajmiga teng.",
    boundaries: "Jism suyuqlikda butunlay chuqur kirgan bo’lsa, V butun hajm; qisman qisturoyda faqat quchurlangan qismi. Suyuqlik zichligi va \(g\) bir xil; suv absorbtsiyasi hisobga olinmagan.",
    params: [
      p('rho', 'ρ (kg/m³)', 100, 20000, 10, 1000, 'kg/m³', 'rho'),
      p('V', 'V (m³)', 0.0001, 10, 0.0001, 0.002, 'm³', 'V'),
    ],
  },
  51: {
    formula: 'T = 2\\\\pi\\\\sqrt{\\\\frac{L}{g}}',
    variables: [
      v('T', "Tebranish davri", 's', ''),
      v('L', "Mayatnik uzunligi", 'm', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
    ],
    applies: "Kichik burchaklari bilan silliq tebrayotgan oddiy mayatnikning garmonik davri. \(L\) o’zakdan og’iz ag’zadagi uzunlik.",
    boundaries: "Boshak kattа bo’lsa, aniq Teng-Moyler tenglamasi kerak; \(T = 4\\\\sqrt{L/g}\\\\cdot K(\\\\sin(\\\\theta_0/2))\). Mayatnikning massasi davrivga ta’sir qilmaydi (silliq zanjir).",
    params: [
      p('L', 'L (m)', 0.1, 20, 0.01, 2, 'm', 'L'),
      p('g', 'g (m/s²)', 0, 25, 0.01, 9.81, 'm/s²', 'g'),
    ],
  },
  58: {
    formula: 'pV = nRT',
    variables: [
      v('p', "Gaz bosimi", 'Pa', ''),
      v('V', "Gaz hajmi", 'm³', ''),
      v('n', "Mole soni", 'mol', ''),
      v('R', "Universal gaz qonuni", 'J/(mol·K)', '8.314'),
      v('T', "Absolyut temperatura", 'K', ''),
    ],
    applies: "Ideal gaz holatida bosim, hajm va mole soni o’rtasidagi bog’liqlik. Gaz molekulalararo ta’sir va hajm hisobga olinmagan.",
    boundaries: "Nisbiy yuqori bosimda va kam haroratda real gazlik ko’payadi; van der Waals tizimi kerak. \(T\) absolyut Kelvin da bo’lishi kerak.",
    params: [
      p('T', "T (K)", 100, 2000, 1, 300, 'K', 'T'),
      p('V', 'V (m³)', 0.001, 100, 0.001, 0.0224, 'm³', 'V'),
    ],
  },
  64: {
    formula: '\\\\frac{p_1}{T_1} = \\\\frac{p_2}{T_2}',
    variables: [
      v('p1', 'Boshlang’ichi bosim', 'Pa', ''),
      v('T1', 'Boshlang’ichi harorat', 'K', ''),
      v('p2', 'Keyingi bosim', 'Pa', ''),
      v('T2', 'Keyingi harorat', 'K', ''),
    ],
    applies: "Hajm o’zgarmaydigan (izovoltemik) jarayonda ideal gazning bosimi absolyut haroratga proporsional.",
    boundaries: "Hajm aniq o’zgarmaydi; real gazlik va reaksiyalar hisobga olinmagan. Harorat Kelvin da bo’lishi shart, Celsius da emas.",
    params: [
      p('T1', "T₁ (K)", 100, 2000, 1, 300, 'K', 'T1'),
      p('T2', "T₂ (K)", 100, 2000, 1, 400, 'K', 'T2'),
    ],
  },
  78: {
    formula: 'F = k\\\\frac{|q_1 q_2|}{r^2}',
    variables: [
      v('F', "Elektr tortishish/karshilash kuchi", 'N', ''),
      v('k', "Elektr konstitutiy koeffitsiyenti", 'N·m²/C²', '8.988×10⁹'),
      v('q1', 'Birinchi zaryad', 'C', ''),
      v('q2', 'Ikkinchi zaryad', 'C', ''),
      v('r', "Zaryadlar orasidagi masofa", 'm', ''),
    ],
    applies: "Ikkita nuqtaviy elektr zaryad orasidagi Kulon kuchi. Yonali zaryadlar ishqoriy, bir xil zaryadlar karshilash.",
    boundaries: "Zaryadlar nuqtaviy yoki maydoni masofadan nisbatan kichik bo’lsa kerak; dielektrik orasida \(k\) izolyator qobig’i bilan o’zgaradi. \(r \\to 0\) da formulа modellashtirish cheklangan.",
    params: [
      p('q1', 'q₁ (C)', -1e-6, 1e-6, 1e-8, 1e-6, 'C', 'q1'),
      p('q2', 'q₂ (C)', -1e-6, 1e-6, 1e-8, 1e-6, 'C', 'q2'),
    ],
  },
  86: {
    formula: 'C = Q\\\\Delta V',
    variables: [
      v('C', "Kondensator sig’imi", 'F', ''),
      v('Q', "Zaryad", 'C', ''),
      v('V', "Kuchlanish", 'V', ''),
    ],
    applies: "Ideal kondensatorda sig’im zaryad va kuchlanish nisbati. Parallel plastinkalar bo’ysunish sig’imini oshiradi.",
    boundaries: "Dielektrik qob’i issiqlik/elektr mehnat chegarasini buzmasligi kerak; real kondensatorda qarshilik va saqlanish sig’imi bor. \(V\) to’g’ri yo’nalishda o’lchanadi.",
    params: [
      p('Q', 'Q (C)', 0, 0.01, 0.0001, 0.001, 'C', 'Q'),
      p('V', 'V (V)', 0, 1000, 1, 12, 'V', 'V'),
    ],
  },
  89: {
    formula: 'I = \\\\frac{Q}{t}',
    variables: [
      v('I', "Elektrik toki", 'A', ''),
      v('Q', "O’tkazilgan zaryad", 'C', ''),
      v('t', "Vaqt", 's', ''),
    ],
    applies: "Bir nuqtada o’tkazilgan zaryadning vaqtga nisbati. Tok doimiy bo’lsa, shunday hisoblash aniq.",
    boundaries: "Tok o’zgarmaydigan (doimiy) deb qabul qilinadi; o’zgaruvchan tok uchun o’rtacha tok ishlatiladi. Zaryad saqlanish qonuni tashqi zaryad oqimiga bo’ysunadi.",
    params: [
      p('Q', 'Q (C)', 0, 100, 0.1, 10, 'C', 'Q'),
      p('t', 't (s)', 0.1, 1000, 0.1, 2, 's', 't'),
    ],
  },
  91: {
    formula: '\\\\frac{1}{R_{total}} = \\\\frac{1}{R_1} + \\\\frac{1}{R_2}',
    variables: [
      v('Rtotal', "Umumiy qarshilik (parallel)", 'Ω', ''),
      v('R1', 'Birinchi qarshilik', 'Ω', ''),
      v('R2', 'Ikkinchi qarshilik', 'Ω', ''),
    ],
    applies: "Parallel ulanishdagi rezistorlarning umumiy qarshili. Har bir uchruchka bir xil kuchlanishga ega.",
    boundaries: "Rezistorlar ideal, unutgar xarakterga ega. Ketma-ket ulanishda \(R_{total}=R_1+R_2\) bo’ladi; ampermetr/voltmetr ichki qarshiligi hisobga olinmagan.",
    params: [
      p('R1', 'R₁ (Ω)', 0.1, 100000, 1, 10, 'Ω', 'R1'),
      p('R2', 'R₂ (Ω)', 0.1, 100000, 1, 10, 'Ω', 'R2'),
    ],
  },
  104: {
    formula: 'F = I L B \\\\sin\\\\alpha',
    variables: [
      v('F', "Magnit maydonda tok bilan boshlanadigan kuch", 'N', ''),
      v('I', "Tok kuchi", 'A', ''),
      v('L', "Tok o’tkan chiziq uzunligi", 'm', ''),
      v('B', "Magnit maydon siqilishi", 'T', ''),
      v('α', "Tok yo’nalishi va maydon o’rtasidagi burchak", '°', ''),
    ],
    applies: "Doimiy magnit maydonda elektrik tok o’tkazuvchi chiziq kuchiga ta’sir qiladi. Kuch to’rtburchak Lorentz qonuni bilan bog’lanadi.",
    boundaries: "Tok yo’nalishi doimiy; maydon bir xil va tor deb qabul qilinadi. \(B\) maydon siqilishi, \(L\) chiziq maydonda. Superkonduktivlik va relativistik tafsilotlar hisobga olinmagan.",
    params: [
      p('I', 'I (A)', 0, 1000, 0.1, 10, 'A', 'I'),
      p('B', 'B (T)', 0, 10, 0.01, 1, 'T', 'B'),
    ],
  },
  106: {
    formula: 'F = qvB \\\\sin\\\\alpha',
    variables: [
      v('F', "Lorens kuchi", 'N', ''),
      v('q', "Zaryad", 'C', ''),
      v('v', "Zaryad tezligi", 'm/s', ''),
      v('B', "Magnit maydon siqilishi", 'T', ''),
      v('α', "Tezlik va maydon o’rtasidagi burchak", '°', ''),
    ],
    applies: "Harakantagi elektr zaryad magnit maydonda ta’sir qiluvchi kuch. Yonali zaryad va maydon perpendicular bo’lsa, kuch maksimal.",
    boundaries: "Zaryad qotbdan harakatlantirilsa, elektr maydon ham hisobga olinishi kerak. Maydon bir xil, zaryad nuqtaviy. \(v > c\) da relativistik tafsilotlar.",
    params: [
      p('q', 'q (C)', -1e-6, 1e-6, 1e-9, 1e-6, 'C', 'q'),
      p('B', 'B (T)', 0, 10, 0.01, 1, 'T', 'B'),
    ],
  },
  123: {
    formula: 'n_1\\\\sin\\\\theta_1 = n_2\\\\sin\\\\theta_2',
    variables: [
      v('n1', "Birinchi muhit sindirishi", '', ''),
      v('θ1', "Birinchi burchak", '°', ''),
      v('n2', "Ikkinchi muhit sindirishi", '', ''),
      v('θ2', "Ikkinchi burchak", '°', ''),
    ],
    applies: "Yorug’lik ikki muhit o’rtasidagi sirtda sinishi. Burchak normalga o’lchanadi.",
    boundaries: "Sirt tekis, yorug’lik to’lqini maydoni katta, sochilish/so’rilish hisobga olinmagan. To’la ichki qaytishda \(\\theta_1 \\ge \\arcsin(n_2/n_1)\) bo’ladi.",
    params: [
      p('n1', 'n₁', 1, 4, 0.01, 1.5, '', 'n1'),
      p('n2', 'n₂', 1, 4, 0.01, 1.33, '', 'n2'),
    ],
  },
  129: {
    formula: '\\\\frac{1}{f} = \\\\frac{1}{d_o} + \\\\frac{1}{d_i}',
    variables: [
      v('f', "Linza fokus masofasi", 'm', ''),
      v('do', "Jism uzoqligi", 'm', ''),
      v('di', "Harakat uzoqligi", 'm', ''),
    ],
    applies: "Qobiq (silliq) linza uchun o’tish formulasi. Real obyekt va tasvir uzoqliklari linza fazovasi bo’yicha belgilanadi.",
    boundaries: "Tachqir (thin lens) yaqinroq qoidasi; keng maydonli/gipotetik linzalar uchun aniq emas. \(d_o\) yoki \(d_i\) teng bo’lsa, tasvir cheksiz.",
    params: [
      p('f', 'f (m)', 0.05, 5, 0.01, 0.2, 'm', 'f'),
      p('do', 'd₀ (m)', 0.05, 100, 0.01, 1, 'm', 'do'),
    ],
  },
  136: {
    formula: 'E = mc^2',
    variables: [
      v('E', "Massa-energiya bog’lanishi", 'J', ''),
      v('m', "Massa", 'kg', ''),
      v('c', "Shed vaqt tezligi", 'm/s', '299792458'),
    ],
    applies: "Massa va energiya o’rtasidagi bog’liqlik. Massaning energiyaga aylanishi yoki energiyaning massaga aylanishi tavsifi.",
    boundaries: "Relativistik nazariya; massaviy kuchlar/saktlashtirish hisobga olinmagan. \(c\) vakuumda doimiy. Kichik massalar uchun energiya katta bo’ladi.",
    params: [
      p('m', 'm (kg)', 1e-30, 1000, 1e-12, 1e-3, 'kg', 'm'),
    ],
  },
  140: {
    formula: 'E = h\\\\nu',
    variables: [
      v('E', "Foton energiyasi", 'J', ''),
      v('h', "Plank kontenti", 'J·s', '6.626×10⁻³⁴'),
      v('ν', "Tomon chastotasi", 'Hz', ''),
    ],
    applies: "Yorug’lik fotonlariga ajralishida foton energiyasi to’lqin chastotasi proporsional. Fotoeffektda uchragan energiya izolyator uchib ketish chegarasini o’zgartiradi.",
    boundaries: "Yorug’lik to’lqin modeli; klassik elektrodinamika kuchli maydonda boshqacha. \(h\) doimiy. Foton massasi nol.",
    params: [
      p('nu', 'ν (Hz)', 1e12, 1e20, 1e12, 5e14, 'Hz', 'nu'),
    ],
  },
};

const SCENE_THEORY = {
  rectilinear_motion: {
    formula: 's = v_0 t + \\\\frac{1}{2} a t^2',
    variables: [
      v('s', "Saroх (ko’chish)", 'm', ''),
      v('v0', 'Boshlang’ichi tezlik', 'm/s', ''),
      v('a', "Tezlanish", 'm/s²', ''),
      v('t', 'Vaqt', 's', ''),
    ],
    applies: 'Bilan-bilan tezlanishi doimiy tekis chiziqli harakatda ko\'chish. \(v_0\) boshlang\'ichi tezlik, \(a\) tezlanish.',
    boundaries: 'Tekis chiziq, doimiy tezlanish, jism nuqtaviy. Havo qarshiligi va yutish hisobga olinmagan; \(a=0\) bo\'lsa \(s=v_0t\).',
    params: [
      p('v0', 'v₀ (m/s)', -50, 50, 0.1, 0, 'm/s', 'v0'),
      p('a', 'a (m/s²)', -20, 20, 0.1, 2, 'm/s²', 'a'),
      p('t', 't (s)', 0, 20, 0.1, 3, 's', 't'),
    ],
  },
  two_body_pursuit: {
    formula: '\\\\frac{dx}{dt} = v_1 - v_2',
    variables: [
      v('v1', 'Uchragan jism tezligi', 'm/s', ''),
      v('v2', 'Quvvatlovchi jism tezligi', 'm/s', ''),
      v('d', "Boshlang’ichi masofa", 'm', ''),
    ],
    applies: "Ikki jismning bir-birini kuzatishda nisbati tezlik va uchrash momentini hisoblash uchun.",
    boundaries: 'Bitta to\'g\'ri chiziqda, doimiy tezliklar. Havo qarshiligi, o\'lcham va tashqi kuchlar hisobga olinmagan.',
    params: [
      p('v1', 'v₁ (m/s)', -50, 50, 0.1, 10, 'm/s', 'v1'),
      p('v2', 'v₂ (m/s)', -50, 50, 0.1, 0, 'm/s', 'v2'),
    ],
  },
  circular_transmission: {
    formula: 'v = \\\\omega r',
    variables: [
      v('v', 'Chiziqlik tezlik', 'm/s', ''),
      v('ω', 'Burchak tezligi', 'rad/s', ''),
      v('r', "Aylanma radiusi", 'm', ''),
    ],
    applies: "Aylanma harakatidagi jismning chiziqlik tezligi burchak tezligi va radiusga proporsional. Aksrya/drill mehanizmlarida tezlik almashtirish.",
    boundaries: 'Doimiy radius va burchak tezligi; tebranish/kutilmaydigan o\'zgaruvchan harakatda qo\'shimcha hadlar. \(r=0\) da tezlik nol.',
    params: [
      p('omega', 'ω (rad/s)', 0, 20, 0.1, 3, 'rad/s', 'omega'),
      p('r', 'r (m)', 0.05, 5, 0.01, 1, 'm', 'r'),
    ],
  },
  inclined_plane_forces: {
    formula: 'F_\\\\parallel = m g \\\\sin\\\\alpha,\\\\quad F_\\\\perp = m g \\\\cos\\\\alpha',
    variables: [
      v('m', 'Massa', 'kg', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('α', "Sirt burchagi", '°', ''),
      v('Fparallel', "Sirtga parallel kuch", 'N', ''),
      v('Fperp', "Sirtga perpendicular kuch", 'N', ''),
    ],
    applies: "Naklonidora jismga ta’sir qiluvchi gvaytaris kuchi parallel/perpendicular komponentlariga ajratiladi. Agrash kuchi \(F_f = \\\\mu F_\\\\perp\).",
    boundaries: "Sirt tekis, juda kichik tezlikda agrash \(F_f = \\\\mu_s F_\\\\perp\), harakatda \(F_f = \\\\mu_k F_\\\\perp\). Sirt egilishi va jismning o’lchami hisobga olinmagan; \(α=90°\) da \(F_\\\\perp=0\).",
    params: [
      p('m', 'm (kg)', 0.1, 100, 0.1, 2, 'kg', 'm'),
      p('alpha', 'α (°)', 0, 90, 1, 30, '°', 'alpha'),
      p('mu', 'μ (ishq.)', 0, 1, 0.01, 0.2, '', 'mu'),
    ],
  },
  collision_3d: {
    formula: '\\\\vec{p} = m\\\\vec{v},\\\\quad m_1\\\\vec{v}_1 + m_2\\\\vec{v}_2 = m_1\\\\vec{v}_1\' + m_2\\\\vec{v}_2\'',
    variables: [
      v('p', "Impul", "kg·m/s", ''),
      v('m', 'Massa', 'kg', ''),
      v('v', 'Tezlik', 'm/s', ''),
      v('v1\'', "Birinchi keyingi tezlik", 'm/s', ''),
      v('v2\'', "Ikkinchi keyingi tezlik", 'm/s', ''),
    ],
    applies: "Jism impulsi va yopiq sistemada impulsning saqlanish qonuni. To’qnashuv, tortish va boshqa o’zgaruvchan zaxiralarda.",
    boundaries: "Tashqi impuls yo’q; massalar o’zgarmaydi. Elastik to’qnashuvda energiya ham saqlanadi, ney_elastikda emas. Uch o’lchovda vektorlar vektorski qo’shiladi.",
    params: [
      p('m1', 'm₁ (kg)', 0.1, 20, 0.1, 4, 'kg', 'm1'),
      p('m2', 'm₂ (kg)', 0.1, 20, 0.1, 4, 'kg', 'm2'),
      p('v1', 'v₁ (m/s)', -20, 20, 0.1, 6, 'm/s', 'v1'),
    ],
  },
  gravity_well: {
    formula: 'F = G\\\\frac{m_1 m_2}{r^2},\\\\quad a = \\\\frac{GM}{r^2}',
    variables: [
      v('F', 'Tortishish kuchi', 'N', ''),
      v('G', "Gravitatsiyay qonuni", 'N·m²/kg²', ''),
      v('M', "Markaz massasi", 'kg', ''),
      v('m', "Test jismi massasi", 'kg', ''),
      v('r', "Masofa", 'm', ''),
      v('a', "Ta’sirlanuvchi tezlanish", 'm/s²', ''),
    ],
    applies: "Gravitatsion tortishish kuchi va markaz atrofida harakatning ta’sir tezlanishi. Yuqroshisma orbita energiyasi \(E = -GMm/(2r)\).",
    boundaries: "Nuqtaviy massalar yoki sfer simmetrik jismlar; relativistik effektlar hisobga olinmagan. \(r \\to 0\) da kuch cheksiz.",
    params: [
      p('R_km', 'R (km)', 1000, 100000, 100, 6400, 'km', 'R_km'),
      p('h_km', 'h (km)', 0, 200000, 100, 1200, 'km', 'h_km'),
      p('g0', 'g₀ (m/s²)', 0.1, 30, 0.01, 9.81, 'm/s²', 'g0'),
    ],
  },
  spring_hooke: {
    formula: 'F = -k\\\\Delta x,\\\\quad T = 2\\\\pi\\\\sqrt{\\\\frac{m}{k}}',
    variables: [
      v('F', 'Prujina kuchi', 'N', ''),
      v('k', "Qattiqlik", 'N/m', ''),
      v('Δx', 'Deformatsiya', 'm', ''),
      v('m', 'Massa', 'kg', ''),
      v('T', "Tebranish davri", 's', ''),
    ],
    applies: "Elastik prujina kuchi deformatsiyaga proporsional; massali prujinali tebranish davri. Ikkinchi formula yengil prujina uchun.",
    boundaries: "Elastik soha, massasiz prujina, \(g\) ta’sirli vertikal o’rnida barqarorlik varianti qo’shimcha. Ruboff chegarasida kuch deformatsiyadan mustaqil bo’ladi.",
    params: [
      p('k', 'k (N/m)', 1, 10000, 10, 200, 'N/m', 'k'),
      p('m', 'm (kg)', 0.01, 100, 0.01, 1, 'kg', 'm'),
    ],
  },
  elevator_weight: {
    formula: 'W_{e} = m(g + a)',
    variables: [
      v('We', "Tayyor vazn (weighing scale)", 'N', ''),
      v('m', 'Massa', 'kg', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('a', "Lift tezlanishi", 'm/s²', ''),
    ],
    applies: "Ko’tarilmoqchi yoki pasayayotgan lift ichida vazn o’lchagichning ko’rsatkichi. Yuqoq harakatda \(a>0\), pastga \(a<0\).",
    boundaries: "Lift Vertikal harakat qiladi; geliefkriniy kuch yoki gorizontal aylanma hisobga olinmagan. Erkin fallda \(a=-g\) bo’lib \(W_e=0\) (vaznsizlik).",
    params: [
      p('m', 'm (kg)', 0.1, 200, 0.1, 2, 'kg', 'm'),
      p('a', 'a (m/s²)', -20, 20, 0.1, 0, 'm/s²', 'a'),
    ],
  },
  projectile_3d: {
    formula: 'x = v_{0x}t,\\\\quad y = y_0 + v_{0y}t - \\\\frac{1}{2}gt^2',
    variables: [
      v('x', "Gorizontal pozitsiya", 'm', ''),
      v('y', "Vertikal pozitsiya", 'm', ''),
      v('v0x', 'Boshlang’ichi gorizontal tezlik', 'm/s', ''),
      v('v0y', 'Boshlang’ichi vertikal tezlik', 'm/s', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('t', 'Vaqt', 's', ''),
    ],
    applies: "Tashqi gvaytaris ta’sirga ega, gorizontal tezlik o’zgarmaydigan jismning traektoriyasi. \(y_0=0\) bo’lsa, oddiy paraboloid.",
    boundaries: "Havo qarshiligi va zaryad ta’siri hisobga olinmagan; \(g\) doimiy. Juda kichik jismlar/ yuqori tezlikda relativistik va qator effektlari.",
    params: [
      p('v0', 'v₀ (m/s)', 0, 100, 0.1, 30, 'm/s', 'v0'),
      p('deg', 'α (°)', 0, 90, 1, 45, '°', 'deg'),
      p('g', 'g (m/s²)', 0, 25, 0.01, 9.81, 'm/s²', 'g'),
    ],
  },
  energy_track: {
    formula: 'E = \\\\frac{1}{2}mv^2 + mgh',
    variables: [
      v('E', "Mexanik energiya", 'J', ''),
      v('m', 'Massa', 'kg', ''),
      v('v', 'Tezlik', 'm/s', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('h', "Balandlik", 'm', ''),
    ],
    applies: "Mexanik energiyaning kinetik + potensial yig’indisi yopiq sistemada saqlanadi (agrash/issiqlik bo’lmasa).",
    boundaries: "Agrash va issiqlik almashishi bo’lsa, mexanik energiya kamayadi; \(m\) o’zgarmaydi. \(h\) nishonadan o’lchanadi.",
    params: [
      p('m', 'm (kg)', 0.1, 100, 0.1, 2, 'kg', 'm'),
      p('h', 'h (m)', 0, 100, 0.1, 1, 'm', 'h'),
      p('v', 'v (m/s)', 0, 100, 0.1, 5, 'm/s', 'v'),
    ],
  },
  lever_balance: {
    formula: 'M_1 d_1 = M_2 d_2',
    variables: [
      v('M1', 'Birinchi kuch yoki massа', 'kg N', ''),
      v('d1', "Birinchi og’zak masofasi", 'm', ''),
      v('M2', "Ikkinchi kuch yoki massа", 'kg N', ''),
      v('d2', "Ikkinchi og’zak masofasi", 'm', ''),
    ],
    applies: "Muzokada muvozanat sharti: og’zak atrofida barcha momentlar summasi nol. Torq \(M = Fd\\\\sin\\\\alpha\).",
    boundaries: "Muzoka silliq, kuchlar vertikal, lever qattiq va yengil. Elastik deformatsiya, massaning o’z torqi va tashqi kuchlar hisobga olinmagan.",
    params: [
      p('M1', 'M₁ (kg)', 0.1, 1000, 0.1, 2, 'kg', 'M1'),
      p('d1', 'd₁ (m)', 0.01, 10, 0.01, 1, 'm', 'd1'),
      p('M2', 'M₂ (kg)', 0.1, 1000, 0.1, 2, 'kg', 'M2'),
    ],
  },
  hydraulic_press: {
    formula: 'F_2 = F_1 \\\\frac{A_2}{A_1},\\\\quad p = \\\\frac{F}{A}',
    variables: [
      v('F1', 'Kirish kuchi', 'N', ''),
      v('F2', 'Chiqish kuchi', 'N', ''),
      v('A1', 'Kirish maydoni', 'm²', ''),
      v('A2', 'Chiqish maydoni', 'm²', ''),
      v('p', 'Bosim', 'Pa', ''),
    ],
    applies: "Paskal qonuni bo yicha bosim suyuqlikda bir xil; gidravlik press kuchni maydon nisbati bilan oshiradi.",
    boundaries: "Suyuqlik ishqoriy va zichlik o’zgarmas; bosim yo’qolishi, issiqlik va dinamik oqim hisobga olinmagan. Maydonlar tekis.",
    params: [
      p('F1', 'F₁ (N)', 1, 10000, 1, 100, 'N', 'F1'),
      p('A2', 'A₂ (m²)', 0.001, 10, 0.001, 0.01, 'm²', 'A2'),
    ],
  },
  communicating_vessels: {
    formula: 'p = p_0 + \\\\rho g h',
    variables: [
      v('p', "Nuqta bosimi", 'Pa', ''),
      v('p0', "Bog’liq bosim", 'Pa', ''),
      v('rho', "Suyulik zichligi", 'kg/m³', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('h', "Suyulik sirtidan chuqurlik", 'm', ''),
    ],
    applies: "Tutash idishlarda suyuqlik sirtiga teng bosim; chuqurlikda gidrostatik bosim o’sadi.",
    boundaries: "Suyuqlik tinch, zichlik bir xil; oqim va issiqlik almashishi hisobga olinmagan. Idishlar tutash bo’lishi kerak.",
    params: [
      p('rho', 'ρ (kg/m³)', 100, 20000, 10, 1000, 'kg/m³', 'rho'),
      p('h', 'h (m)', 0, 100, 0.01, 1, 'm', 'h'),
    ],
  },
  buoyancy_tank: {
    formula: 'F_b = \\\\rho V g',
    variables: [
      v('Fb', "Arximed kuchi", 'N', ''),
      v('rho', "Suyulik zichligi", 'kg/m³', ''),
      v('V', "Chuqur kirgan hajm", 'm³', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
    ],
    applies: "Suyulik ichida qayta qayta suvingan jismga ta’sir qiluvchi yuqoriga Arximed kuchi.",
    boundaries: "Suyuqlik zichligi bir xil; jism suyuqlikni o’zgartirmaydi. Qisman qisturoyda faqat quchurlangan hajm. Suv absorbtsiyasi hisobga olinmagan.",
    params: [
      p('rho', 'ρ (kg/m³)', 100, 20000, 10, 1000, 'kg/m³', 'rho'),
      p('V', 'V (m³)', 0.0001, 10, 0.0001, 0.002, 'm³', 'V'),
    ],
  },
  bernoulli_pipe: {
    formula: 'p + \\\\frac{1}{2}\\\\rho v^2 + \\\\rho g h = const',
    variables: [
      v('p', 'Bosim', 'Pa', ''),
      v('rho', "Zichlik", 'kg/m³', ''),
      v('v', "Tezlik", 'm/s', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
      v('h', "Balandlik", 'm', ''),
    ],
    applies: "Tayyor, siyrak ideal suyuqlikning yukori oqimida Bernulli tenglamasi; bosim, tezlik va balandlik o’rtasidagi bog’liqlik.",
    boundaries: "Siyrak, siyrak oqim, issiqlik almashishi yo’q; real suyuqlikda viskozlik va sotish bo’lsa, qo’shimcha hadlar. Jarayon adiabatik/dekompresiya sharoitida.",
    params: [
      p('rho', 'ρ (kg/m³)', 100, 20000, 10, 1000, 'kg/m³', 'rho'),
      p('v', 'v (m/s)', 0, 100, 0.1, 5, 'm/s', 'v'),
    ],
  },
  spring_oscillator: {
    formula: 'T = 2\\\\pi\\\\sqrt{\\\\frac{m}{k}},\\\\quad E = \\\\frac{1}{2}kA^2',
    variables: [
      v('T', "Tebranish davri", 's', ''),
      v('m', 'Massa', 'kg', ''),
      v('k', "Qattiqlik", 'N/m', ''),
      v('A', "Amplituda", 'm', ''),
      v('E', "Mexanik energiya", 'J', ''),
    ],
    applies: "Massali prujinali mayatnik garmonik tebranish; davri massaga va qattiqlikka bog’liq. Energiya kinetik+potensial.",
    boundaries: "Sillik, garmonik, massasiz prujina; katta amplitudada non-garmonik effektlar. \(g\) vertikal o’rnida barqarorlik qo’shimcha.",
    params: [
      p('m', 'm (kg)', 0.01, 100, 0.01, 1, 'kg', 'm'),
      p('k', 'k (N/m)', 1, 10000, 10, 200, 'N/m', 'k'),
      p('A', 'A (m)', 0.01, 2, 0.01, 0.2, 'm', 'A'),
    ],
  },
  pendulum_3d: {
    formula: 'T = 2\\\\pi\\\\sqrt{\\\\frac{L}{g}}',
    variables: [
      v('T', "Tebranish davri", 's', ''),
      v('L', "Mayatnik uzunligi", 'm', ''),
      v('g', "Gravitatsiya tezligi", 'm/s²', ''),
    ],
    applies: "Kichik burchak mayatnikning garmonik davri. \(L\) o’zakdan og’iz ag’zadagi uzunlik.",
    boundaries: "Kichik burchak 근사; katta burchakda aniq Teng-Moyler integrali. Mayatnik massasi davrivga ta’sir qilmaydi; zanjir yengil.",
    params: [
      p('L', 'L (m)', 0.1, 20, 0.01, 2, 'm', 'L'),
      p('g', 'g (m/s²)', 0, 25, 0.01, 9.81, 'm/s²', 'g'),
    ],
  },
  wave_mesh_3d: {
    formula: 'v = \\\\lambda f,\\\\quad T = \\\\frac{1}{f}',
    variables: [
      v('v', "To’lqin tezligi", 'm/s', ''),
      v('lambda', "Tomon uzunligi", 'm', ''),
      v('f', "Chastota", 'Hz', ''),
      v('T', "Davri", 's', ''),
    ],
    applies: "To’lqin tezligi tomon uzunligi va chastotaga proporsional; davri chastotaning teskari. Mexanik to’lqinlarda mezonn sharoiti.",
    boundaries: "To’lqin to’lqinsiz (linear) interpolasiyasi, kichik amplituda; o’qish/interferensiya qo’shimcha hadlar. \(f>0\), \(\\\\lambda>0\).",
    params: [
      p('lambda', 'λ (m)', 0.01, 100, 0.01, 1, 'm', 'lambda'),
      p('f', 'f (Hz)', 0.1, 1000, 0.1, 2, 'Hz', 'f'),
    ],
  },
  gas_piston_3d: {
    formula: 'pV = nRT',
    variables: [
      v('p', 'Bosim', 'Pa', ''),
      v('V', 'Hajm', 'm³', ''),
      v('n', 'Mole soni', 'mol', ''),
      v('R', "Universal gaz qonuni", 'J/(mol·K)', ''),
      v('T', "Harorat", 'K', ''),
    ],
    applies: "Ideal gaz holati; piston hajmni o’zgartirganda bosim/ harorat munosabati. Izojarayonlarda qo’shimcha shartlar.",
    boundaries: "Ideal gaz, molekulalar hajmi va ta’siri hisobga olinmagan; real gazlik yuqori bosimda. \(T\) Kelvin.",
    params: [
      p('T', "T (K)", 100, 2000, 1, 300, 'K', 'T'),
      p('V', 'V (m³)', 0.001, 100, 0.001, 0.0224, 'm³', 'V'),
    ],
  },
  isoprocess_3d: {
    formula: '\\\\frac{p_1}{T_1} = \\\\frac{p_2}{T_2}',
    variables: [
      v('p1', "Boshlang’ichi bosim", 'Pa', ''),
      v('T1', "Boshlang’ichi harorat", 'K', ''),
      v('p2', "Keyingi bosim", 'Pa', ''),
      v('T2', "Keyingi harorat", 'K', ''),
    ],
    applies: "Hajm o’zgarmaydigan izovoltemik jarayonda bosim absolyut haroratga proporsional.",
    boundaries: "Hajm o’zgarmaydi; real gazlik/reaksiya hisobga olinmagan; Kelvin sharti.",
    params: [
      p('T1', "T₁ (K)", 100, 2000, 1, 300, 'K', 'T1'),
      p('T2', "T₂ (K)", 100, 2000, 1, 400, 'K', 'T2'),
    ],
  },
  heat_engine_3d: {
    formula: '\\\\eta = \\\\frac{W}{Q_1} = 1 - \\\\frac{Q_2}{Q_1}',
    variables: [
      v('eta', "Ish samaradorligi", '', ''),
      v('W', "Ish", 'J', ''),
      v('Q1', "Issiqlik qabul qilinadi", 'J', ''),
      v('Q2', "Issiqlik chiqariladi", 'J', ''),
    ],
    applies: "Issiqlik dvigatelleri samaradorligi birinchi termodinamik qonun va ikkinchi qonun bilan bog’liq.",
    boundaries: "Ideal dvigatel, karno sikl uchun \( \\eta_{Carnot} = 1 - T_2/T_1 \). Real dvigatelda yo’qolishlar; \(Q_1,Q_2>0\).",
    params: [
      p('Q1', 'Q₁ (J)', 1, 1000000, 1, 1000, 'J', 'Q1'),
      p('Q2', 'Q₂ (J)', 0, 1000000, 1, 400, 'J', 'Q2'),
    ],
  },
  coulomb_field_3d: {
    formula: 'F = k\\\\frac{|q_1 q_2|}{r^2},\\\\quad E = k\\\\frac{|q|}{r^2}',
    variables: [
      v('F', 'Kuch', 'N', ''),
      v('k', "Elektr konstitutiy", 'N·m²/C²', ''),
      v('q', 'Zaryad', 'C', ''),
      v('Q', "Manzilga zaryad", 'C', ''),
      v('r', "Masofa", 'm', ''),
      v('E', "Maydon kuchlanganligi", 'N/C', ''),
    ],
    applies: "Kulon kuchi va nuqtaviy zaryad atrofidagi elektr maydondagi kuchlanganlik. Maydon vektori zaryaddan uchib chuqur.",
    boundaries: "Nuqtaviy zaryad, vaqtincho maydon; dielektrik qobigi va relativistik effektlar hisobga olinmagan. \(r \\to 0\) da kulon kuchi cheksiz.",
    params: [
      p('q', 'q (C)', -1e-6, 1e-6, 1e-9, 1e-6, 'C', 'q'),
      p('r', 'r (m)', 0.001, 1e9, 0.001, 0.1, 'm', 'r'),
    ],
  },
  capacitor_3d: {
    formula: 'C = Q\\\\Delta V,\\\\quad U = \\\\frac{1}{2}C V^2',
    variables: [
      v('C', "Sig’im", 'F', ''),
      v('Q', 'Zaryad', 'C', ''),
      v('V', 'Kuchlanish', 'V', ''),
      v('U', "Energiya", 'J', ''),
    ],
    applies: "Kondensatorda zaryad, sig’im va kuchlanish munosabati; saqlangan energiya. Parallel/ketma-ket ulanishda C qo’shiladi.",
    boundaries: "Ideal kondensatorday; dielektrik qobigi va saqlanish sig’imi hisobga olinmagan. \(V\) chegarasini buzmaslik kerak.",
    params: [
      p('Q', 'Q (C)', 0, 0.01, 0.0001, 0.001, 'C', 'Q'),
      p('V', 'V (V)', 0, 1000, 1, 12, 'V', 'V'),
    ],
  },
  circuit_3d: {
    formula: 'U = IR,\\\\quad P = I^2R',
    variables: [
      v('U', 'Kuchlanish', 'V', ''),
      v('I', 'Tok', 'A', ''),
      v('R', 'Qarshilik', 'Ω', ''),
      v('P', 'Kuchlanish (quvvat)', 'W', ''),
    ],
    applies: "Om qonuni va elektr zanjirdagi issiqlik quvvati. Doimiy tok zanjirlarida.",
    boundaries: "Doimiy tok, ideal o’tkazgichlar; o’zgaruvchan tokda reaktiv qarshilik/karshin kuchlanish kerak. Izolyatsiya buzilishi hisobga olinmagan.",
    params: [
      p('U', 'U (V)', 0, 1000, 0.1, 12, 'V', 'U'),
      p('R', 'R (Ω)', 0.01, 100000, 0.1, 10, 'Ω', 'R'),
    ],
  },
  media_conduction: {
    formula: 'I = nAve\\\\mu',
    variables: [
      v('I', 'Tok', 'A', ''),
      v('n', "Zaryad dyuzasi", 'm⁻³', ''),
      v('A', "Ko’rsatkich maydoni", 'm²', ''),
      v('v', "O’rtacha tezlik", 'm/s', ''),
      v('e', "Zaryad qiymati", 'C', ''),
      v('mu', "Harakat uchastkasi", '', ''),
    ],
    applies: "Metallda, yarimo’tkazgichda, vakuumda va suyuqlikda tok o’tkazish mexanizmlari; umumiy tok formulasi.",
    boundaries: "O’rtacha tezlik modeli, tok dyuzasi bir xil; real jismada relativistik/tanosil effektlar. Vakuumda zaryadlar elektronlar.",
    params: [
      p('n', 'n (m⁻³)', 1e20, 1e30, 1e20, 8.5e28, 'm⁻³', 'n'),
      p('A', 'A (m²)', 1e-8, 1, 1e-8, 1e-6, 'm²', 'A'),
    ],
  },
  magnet_ampere_3d: {
    formula: 'F = I L B \\\\sin\\\\alpha',
    variables: [
      v('F', 'Kuch', 'N', ''),
      v('I', 'Tok', 'A', ''),
      v('L', "Chiziq uzunligi", 'm', ''),
      v('B', "Maydon siqilishi", 'T', ''),
      v('alpha', "Burchak", '°', ''),
    ],
    applies: "Magnit maydonda tokli chiziq kuchi. Amper kuchi va magnit maydon ta’rifiga asos.",
    boundaries: "Doimiy maydon, tok va chiziq; maydon bir xil. Superkonduktivlik/karshilash hisobga olinmagan. \(B\) norma vectori.",
    params: [
      p('I', 'I (A)', 0, 1000, 0.1, 10, 'A', 'I'),
      p('B', 'B (T)', 0, 10, 0.01, 1, 'T', 'B'),
    ],
  },
  lorentz_helix_3d: {
    formula: 'F = qvB \\\\sin\\\\alpha',
    variables: [
      v('F', 'Lorens kuchi', 'N', ''),
      v('q', 'Zaryad', 'C', ''),
      v('v', 'Tezlik', 'm/s', ''),
      v('B', "Maydon siqilishi", 'T', ''),
      v('alpha', "Burchak", '°', ''),
    ],
    applies: "Zaryadli jismning magnit maydonda harakati va Lorents kuchi. Heliks traektoriya \(v_\\\\perp \\perp B\) bo’lganda.",
    boundaries: "Zaryad nuqtaviy, maydon bir xil; elektr maydon ta’siri hisobga olinmagan. Relativistik tezlikda aniqlik kamayadi.",
    params: [
      p('q', 'q (C)', -1e-6, 1e-6, 1e-9, 1e-6, 'C', 'q'),
      p('B', 'B (T)', 0, 10, 0.01, 1, 'T', 'B'),
    ],
  },
  generator_transformer_3d: {
    formula: '\\\\varepsilon = -N \\\\frac{d\\\\Phi}{dt},\\\\quad \\\\frac{V_2}{V_1} = \\\\frac{N_2}{N_1}',
    variables: [
      v('epsilon', "Induksiya kuchlanishi", 'V', ''),
      v('N', "Turn soni", '', ''),
      v('Phi', "Magnit oqimi", 'Wb', ''),
      v('V1', 'Birinchi kuchlanish', 'V', ''),
      v('V2', "Ikkinchi kuchlanish", 'V', ''),
    ],
    applies: "Elektromagnit induksiya qonuni va transformator kuchlanish nisbati. Magnit oqimi o’zgarganda emf yuzaga keladi.",
    boundaries: "Ideal transformator, to’liq magnit almashinuv; real dvigatelda yo’qolishlar. \(N\) turn soni, \(Phi\) o’rtacha oqim.",
    params: [
      p('N1', 'N₁', 1, 10000, 1, 100, '', 'N1'),
      p('N2', 'N₂', 1, 10000, 1, 100, '', 'N2'),
    ],
  },
  em_wave_3d: {
    formula: 'c = \\\\lambda f,\\\\quad E = h\\\\nu',
    variables: [
      v('c', "Yorug’lik tezligi", 'm/s', ''),
      v('lambda', "Tomon uzunligi", 'm', ''),
      v('f', "Chastota", 'Hz', ''),
      v('E', 'Foton energiyasi', 'J', ''),
      v('h', "Plank kontenti", 'J·s', ''),
    ],
    applies: "Elektromagnit to’lqinlar tezligi, tomon va chastota munosabati; foton energiyasi. Bo’sh fazada \(c\) doimiy.",
    boundaries: "To’lqin modeli, o’tkazma ichida \(c\) o’zgargan bo’lishi mumkin; klassik/ kategoriya effektlar. \(f>0\), \(\\\\lambda>0\).",
    params: [
      p('lambda', 'λ (m)', 1e-12, 10, 1e-12, 5e-7, 'm', 'lambda'),
      p('f', 'f (Hz)', 1e12, 1e20, 1e12, 5e14, 'Hz', 'f'),
    ],
  },
  prism_refraction_3d: {
    formula: 'n_1\\\\sin\\\\theta_1 = n_2\\\\sin\\\\theta_2',
    variables: [
      v('n1', "Birinchi sindirish", '', ''),
      v('theta1', "Birinchi burchak", '°', ''),
      v('n2', "Ikkinchi sindirish", '', ''),
      v('theta2', "Ikkinchi burchak", '°', ''),
    ],
    applies: "Yorug’likning sinishi va to’la ichki qaytish sharti. Sirt tekis, normal bo’yicha burchaklar.",
    boundaries: "Sirt tekis, to’lqin maydoni katta; so’rilish, dispersiya va nokonial shoklik hisobga olinmagan. To’la qaytishda burchak chegarasi.",
    params: [
      p('n1', 'n₁', 1, 4, 0.01, 1.5, '', 'n1'),
      p('n2', 'n₂', 1, 4, 0.01, 1.33, '', 'n2'),
    ],
  },
  wave_optics_3d: {
    formula: 'y = A\\\\sin(kx - \\\\omega t)',
    variables: [
      v('y', "To’lqin kesimi", 'm', ''),
      v('A', "Amplituda", 'm', ''),
      v('k', "To’lqin soni", 'rad/m', ''),
      v('omega', "Burchak chastotasi", 'rad/s', ''),
      v('x', "O’q chiziqi", 'm', ''),
      v('t', "Vaqt", 's', ''),
    ],
    applies: "To’lqinning fazoviy ifodasi; interferensiya, difraksiya, qutblanish tahlili. Linear to’lqin modeli.",
    boundaries: "Kichik amplituda, tekis muhit; nonlinear to’lqinlar/ dispersion qo’shimcha hadlar. \(k=2\\\\pi/\\\\lambda\), \(\\\\omega=2\\\\pi f\).",
    params: [
      p('A', 'A (m)', 0.001, 1, 0.001, 0.1, 'm', 'A'),
      p('k', 'k (rad/m)', 0.1, 1000, 0.1, 10, 'rad/m', 'k'),
    ],
  },
  lens_interference_3d: {
    formula: '\\\\frac{1}{f} = \\\\frac{1}{d_o} + \\\\frac{1}{d_i}',
    variables: [
      v('f', 'Fokus masofasi', 'm', ''),
      v('do', "Jism uzoqligi", 'm', ''),
      v('di', "Tasvir uzoqligi", 'm', ''),
    ],
    applies: "Qobiq linza uchun o’tish formulasi; fokus masofasi jism/tasvir masofalari bilan bog’liq.",
    boundaries: "Tachqir linza, parakaksiya/sochilish hisobga olinmagan; keng maydonli linzada aniq emas. \(d_o\) va \(d_i\) belgisi konvensiyaga qarab.",
    params: [
      p('f', 'f (m)', 0.05, 5, 0.01, 0.2, 'm', 'f'),
      p('do', 'd₀ (m)', 0.05, 100, 0.01, 1, 'm', 'do'),
    ],
  },
  nuclear_units_3d: {
    formula: 'E = mc^2,\\\\quad 1 \\\\text{ eV} = 1.602\\\\times10^{-19} \\\\text{ J}',
    variables: [
      v('E', 'Energiya', 'J', ''),
      v('m', 'Massa', 'kg', ''),
      v('c', "Shed vaqt tezligi", 'm/s', ''),
      v('eV', "Elektron-volt", 'J', ''),
    ],
    applies: "Massa-energiya bog’lanishi va yadro birliklarining energiya o’lchamlari. eV-J konvertatsiyasi.",
    boundaries: "Relativistik nazariya; massaviy kuchlar/saktlashtirish hisobga olinmagan. \(c\) vakuumda doimiy.",
    params: [
      p('m', 'm (kg)', 1e-30, 1000, 1e-12, 1e-3, 'kg', 'm'),
    ],
  },
  bohr_photoelectric_3d: {
    formula: 'E = h\\\\nu,\\\\quad K_{max} = h\\\\nu - \\\\phi',
    variables: [
      v('E', 'Foton energiyasi', 'J', ''),
      v('h', "Plank kontenti", 'J·s', ''),
      v('nu', "Chastota", 'Hz', ''),
      v('Kmax', "Maksimal kinetik energiya", 'J', ''),
      v('phi', "Ish funksiyasi", 'J', ''),
    ],
    applies: "Fotonlar va fotoeffekt: zaryadni uchib ketish uchun kerakli minimal energiya. Xossalar chastotaga bog’liq, intensivlikka emas.",
    boundaries: "Nuqtaviy foton modeli, klassik elektron makani hisobga olinmagan; \(h\\\\nu \\ge \\\\phi\) sharti. Metalsning ish funksiyasi bir xil.",
    params: [
      p('nu', 'ν (Hz)', 1e12, 1e20, 1e12, 5e14, 'Hz', 'nu'),
    ],
  },
  units: {
    formula: 'N = kg\\\\cdot m/s^2',
    variables: [
      v('N', "Kuch birliki", 'N', ''),
      v('kg', 'Massa', 'kg', ''),
      v('m', 'Uzunlik', 'm', ''),
      v('s', "Vaqt", 's', ''),
    ],
    applies: "SI birliklari va fizik kattaliklarning o’lchov birliglari; kuchning Newton birlikka ajratilishi.",
    boundaries: "SI standartlari, aniqlik ka’qtlari hisobga olinmagan. Kattalik o’lchamlari muvozanatli bo’lishi kerak.",
    params: [
      p('m', 'm (kg)', 0.001, 1000, 0.001, 1, 'kg', 'm'),
      p('a', 'a (m/s²)', 0, 100, 0.1, 9.81, 'm/s²', 'a'),
    ],
  },
};

function normalizeTheory(topic, raw, source) {
  return {
    topicId: topic.id,
    title: topic.title,
    chapterTitle: topic.chapterTitle,
    formula: raw.formula,
    variables: raw.variables || [],
    applies: raw.applies || '',
    boundaries: raw.boundaries || '',
    params: (raw.params || []).slice(0, 4),
    source,
  };
}

export function getLessonTheory(topic) {
  if (!topic) {
    return normalizeTheory(
      { id: 0, title: 'Fizika mavzusi' },
      {
        formula: '\\\\vec{F} = m\\\\vec{a}',
        variables: [v('F', 'Kuch', 'N', ''), v('m', 'Massa', 'kg', ''), v('a', 'Tezlanish', 'm/s²', '')],
        applies: 'Kuch, massa va tezlanish o\'rtasidagi bog\'liqlik.',
        boundaries: 'Nyuton mexanikasi sohasi, massanın o\'zgarmasligi.',
        params: [p('m', 'm (kg)', 0.1, 100, 0.1, 1, 'kg', 'm'), p('a', 'a (m/s²)', 0, 20, 0.1, 2, 'm/s²', 'a')],
      },
      'fallback'
    );
  }

  const override = THEORY_OVERRIDES[topic.id];
  if (override) return normalizeTheory(topic, override, 'manual');

  const auto = SCENE_THEORY[topic.sceneKey] || SCENE_THEORY.inclined_plane_forces;
  return normalizeTheory(topic, auto, 'auto');
}

export function getIntroParams(topic, theory, previewSimParams = {}) {
  const candidates = (theory?.params || []).slice(0, 2);
  return candidates.map((param) => {
    const simKey = param.simKey || param.key;
    const fallback = previewSimParams?.[simKey];
    const value =
      typeof fallback === 'number' && Number.isFinite(fallback)
        ? Math.min(param.max, Math.max(param.min, fallback))
        : param.defaultValue;
    return { ...param, value };
  });
}

export function lessonTheorySummary(topic) {
  const theory = getLessonTheory(topic);
  return {
    topicId: topic.id,
    formula: theory.formula,
    variablesCount: theory.variables.length,
    hasApplies: Boolean(theory.applies),
    hasBoundaries: Boolean(theory.boundaries),
  };
}