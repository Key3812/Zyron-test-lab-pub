/**
 * Ochiq laboratoriya uchun fizik aссетlar va progresiv bloklash ma'lumoti.
 *
 * Har bir asset `innovaCatalog.js`dagi mavzu ID lariga bog'lanadi. Student rejimida
 * faqat topshirilgan (completed) mavzularning assetlari ko'rinadi; oqgatda qulqxish
 * va qaysi paragraf topshirilishi kerakligi ko'rsatiladi. Teacher rejimida hammasi 100%.
 *
 * `topics` faqat ochish uchun ishlatiladi; fizik xususiyatlar (`mass`, `size`, `type`)
 * alohida. ConstructorScene shu xususiyatlar bo'yicha protsedural geometriya quradi.
 */

import { findTopicMeta } from './innovaCatalog.js';

export const CONSTRUCTOR_ASSETS = [
  {
    id: 'cart',
    name: 'Aravacha / g\'uvoy',
    nameUz: 'Aravacha (g\'uvoyli yuk mashinasi)',
    type: 'cart',
    category: 'jism',
    mass: 2,
    size: [1.6, 0.55, 1.1],
    color: 0xfb923c,
    muRolling: 0.02,
    description: 'To\'rt aylanadigan g\'uvoyli aravacha. Past yutish qarshiligi bilan siljadi.',
    topics: [14, 15, 16, 17, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 34, 35, 39, 40, 41, 69, 70],
  },
  {
    id: 'box',
    name: 'Kub / brus',
    nameUz: 'Kub yoki induksiyali brus',
    type: 'box',
    category: 'jism',
    mass: 2,
    size: [1, 1, 1],
    color: 0x818cf8,
    description: 'Xomashyoki kub. Massasi 2 kg, o\'lchamlari 1×1×1 m.',
    topics: [14, 15, 16, 17, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 34, 35, 39, 40, 41, 69, 70],
  },
  {
    id: 'sphere',
    name: 'Shar / sfera',
    nameUz: 'Yo\'g\'on sharik',
    type: 'sphere',
    category: 'jism',
    mass: 1,
    size: [0.7, 0.7, 0.7],
    radius: 0.35,
    color: 0xf59e0b,
    description: 'Yassi sharik. Massasi 1 kg, radiusi 0.35 m.',
    topics: [18, 19, 22, 26, 47, 51, 57, 78, 83, 106, 136, 142],
  },
  {
    id: 'ramp',
    name: 'Naklonidora / rampi',
    nameUz: 'Silliq shoxob',
    type: 'ramp',
    category: 'mukammal',
    mass: 0,
    size: [4, 1.6, 1.2],
    color: 0x64748b,
    static: true,
    description: 'Protsedural triangular ramp. Bosim va agrash ta\'sirini kuzatish uchun.',
    topics: [14, 16, 27, 28, 29, 34, 40],
  },
  {
    id: 'spring',
    name: 'Prizvana',
    nameUz: 'Prujina',
    type: 'spring',
    category: 'mexanizm',
    mass: 0.5,
    size: [0.45, 1.5, 0.45],
    color: 0xc084fc,
    restLength: 1.5,
    springK: 180,
    springD: 6,
    description: 'Elastik prujina. U o\'zakga bog\'langan holda tebranadi.',
    topics: [20, 37, 49, 50, 53, 54, 69],
  },
  {
    id: 'ropeBlock',
    name: 'Tirish bloki / mayatnik',
    nameUz: 'Blok va zanjir',
    type: 'rope',
    category: 'mexanizm',
    mass: 2,
    size: [1, 1, 1],
    color: 0x38bdf8,
    restLength: 3,
    anchorOffset: [0, 3, 0],
    description: 'Blok uchaganda zanjir bilan bog\'langan mayatnik kabi harakat qiladi.',
    topics: [32, 33, 41, 51, 52],
  },
  {
    id: 'engine',
    name: 'Reaktiv dvigatel',
    nameUz: 'Reaktiv dvigatel',
    type: 'engine',
    category: 'driving',
    mass: 1,
    size: [1, 1, 1],
    color: 0xfb7185,
    thrust: 18,
    thrustDir: [0, 0, -1],
    description: 'Reaktiv kuch (thrust) ta\'minlaydigan dvigatel. Simulyatsiya davomida ta\'sir qiladi.',
    topics: [26, 75, 76, 115, 120],
  },
  {
    id: 'fieldSource',
    name: 'Elektromagnit manba',
    nameUz: 'Elektr/magnit manbai',
    type: 'fieldSource',
    category: 'field',
    mass: 1,
    size: [0.8, 0.8, 0.8],
    color: 0xa855f7,
    static: true,
    fieldStrength: 35,
    description: 'Zaryadli jismlarga ta\'sir qiluvchi maydon manbai. Zaryad (`charge`) bor jismlar faqat ta\'sirlashadi.',
    topics: [77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 104, 105, 106, 108, 109, 110, 111],
  },
  {
    id: 'launcher',
    name: 'Otilish murabbiyi',
    nameUz: 'Messenger / cannon',
    type: 'launcher',
    category: 'driving',
    mass: 2,
    size: [1.2, 1, 1],
    color: 0xfbbf24,
    initialVelocity: [0, 0, -8],
    description: 'Muayyan boshlang\'ich tezlik bilan siljishni boshlovchi qurilma.',
    topics: [23, 24, 25],
  },
  {
    id: 'pendulum',
    name: 'Mayatnik',
    nameUz: 'Mayatnik',
    type: 'rope',
    category: 'mexanizm',
    mass: 1,
    size: [0.3, 0.3, 0.3],
    color: 0x34d399,
    restLength: 2.5,
    anchorOffset: [0, 2.5, 0],
    description: 'Zanjir bilan bog\'langan vazn. Tik holatdan tebranishi kerak.',
    topics: [51, 52],
  },
  {
    id: 'hydraulic',
    name: 'Gidravlik stsena',
    nameUz: 'Gidravlik press',
    type: 'hydraulic',
    category: 'mukammal',
    mass: 0,
    size: [3, 1.6, 1.2],
    color: 0x0ea5e9,
    static: true,
    description: 'Paskal qonunini ko\'rsatuvchi statik gidravlik yozuv. Simulyatsiyada harakat qilmaydi.',
    topics: [42, 46],
  },
];

export const CONSTRUCTOR_CATEGORIES = [
  { id: 'jism', label: 'Jismlar' },
  { id: 'mexanizm', label: 'Mexanizm' },
  { id: 'driving', label: 'Harakat / dvigatel' },
  { id: 'field', label: 'Maydon' },
  { id: 'mukammal', label: 'Mukammal / statik' },
];

export const FOUNDATION_TOPIC_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

/** Mavzu ID lariga oid assetlar (tezkor qidiruv uchun). */
const TOPIC_TO_ASSETS = new Map();
for (const asset of CONSTRUCTOR_ASSETS) {
  for (const topicId of asset.topics) {
    if (!TOPIC_TO_ASSETS.has(topicId)) TOPIC_TO_ASSETS.set(topicId, []);
    TOPIC_TO_ASSETS.get(topicId).push(asset.id);
  }
}

export function getAssetsForTopic(topicId) {
  return TOPIC_TO_ASSETS.get(Number(topicId)) || [];
}

function lockInfoFor(asset, completedTopics) {
  const completed = new Set(completedTopics.map(Number));
  const pending = asset.topics.filter((id) => !completed.has(Number(id)));
  if (pending.length === 0) return null;
  const next = pending[0];
  const meta = findTopicMeta(next);
  return {
    topicId: next,
    title: meta?.title || `${next}-mavzu`,
    page: meta?.page || null,
    hint: `Yopiq: «${meta?.title || `${next}-mavzu`}» (${next}-sinus) topshirilgach ochiladi.`,
  };
}

export function getAssetUnlockState(asset, completedTopics = [], isTeacher = false) {
  if (isTeacher) {
    return { unlocked: true, locked: null, progress: 1, total: asset.topics.length };
  }
  const completed = new Set(completedTopics.map(Number));
  const done = asset.topics.filter((id) => completed.has(Number(id))).length;
  const locked = lockInfoFor(asset, completedTopics);
  return {
    unlocked: !locked,
    locked,
    progress: asset.topics.length ? done / asset.topics.length : 0,
    total: asset.topics.length,
  };
}

export function getAvailableAssets(completedTopics = [], isTeacher = false) {
  return CONSTRUCTOR_ASSETS.map((asset) => ({ asset, ...getAssetUnlockState(asset, completedTopics, isTeacher) }));
}

export function getUnlockedAssets(completedTopics = [], isTeacher = false) {
  return getAvailableAssets(completedTopics, isTeacher).filter((item) => item.unlocked);
}

export function getLockedHint(asset, completedTopics = [], isTeacher = false) {
  const state = getAssetUnlockState(asset, completedTopics, isTeacher);
  if (state.unlocked) return null;
  return state.locked?.hint || 'Bu asset yopiq. Tezkorroq: o\'qituvchi rejimi.';
}

export function getAssetById(id) {
  return CONSTRUCTOR_ASSETS.find((asset) => asset.id === id) || null;
}

export function getDefaultSpawnPosition(index = 0) {
  return { x: -3.4 + (index % 5) * 1.65, y: 0, z: -1.4 + Math.floor(index / 5) * 1.8 };
}

/** Eskiz shakli -> asset ID. Yangi shakl qo'shsangiz, shu yerga qo'shing. */
export const SKETCH_ASSET_BY_TYPE = {
  box: 'box',
  sphere: 'sphere',
  ramp: 'ramp',
};