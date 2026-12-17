/**
 * Ochiq laboratoriya uchun bitta structured asset metadata konfiguratsiyasi.
 *
 * Bu fayl UI/locking mantig'ini bir joyda ushlab turadi:
 *  - nomi, tavsifi, qaysi eksperimentga xizmat qilishi
 *  - unlock qilish uchun talab qilinadigan mavzular va ular soni
 *  - SVG icon kaliti
 *
 * Fizik xususiyatlar (mass, size, type) constructorAssets.js'da; UI/access bu yerda.
 */

import { CONSTRUCTOR_ASSETS } from './constructorAssets.js';
import { findTopicMeta } from './innovaCatalog.js';

const ASSET_META = {
  cart: {
    icon: 'cart',
    shortUz: 'G\'uvoyli aravacha',
    whatUz: 'To\'rt g\'uvoyli yuk mashinasi. Yukni silkitishda qayerdan ishlab chiqarish kerakligini ko\'rsatadi.',
    experimentUz: 'Aravachani rampi yoki yerga qo\'ying, g\'uvoylar aylanishini va yutish qarshiligini kuzating.',
    requiredTopicIds: [14, 15, 16],
    requiredCount: 2,
  },
  box: {
    icon: 'box',
    shortUz: 'Kub / brus',
    whatUz: 'Tekis o\'lchamligi bo\'lgan kub. Shinelling va siljishni o\'rganish uchun asosiy jism.',
    experimentUz: 'Kubni rampi yoki yerga qo\'ying, static/kinetic koefitsiyentlar va siljishni taqqoslang.',
    requiredTopicIds: [14, 15, 16],
    requiredCount: 2,
  },
  sphere: {
    icon: 'sphere',
    shortUz: 'Shar / sfera',
    whatUz: 'Yassi sharik. Aylanma (rolling) va moment banachasi I = 2/5 mR² ni ko\'rsatadi.',
    experimentUz: 'Sharni rampi tashkil etib qo\'ying, aylanma tezlikni va yutish qarshiligini o\'lchang.',
    requiredTopicIds: [18, 19, 22],
    requiredCount: 2,
  },
  ramp: {
    icon: 'ramp',
    shortUz: 'Naklonidora / rampi',
    whatUz: 'Burchakli yo\'l nakti. Bosim, agrash va tezlik o\'zgarishini kuzatish uchun.',
    experimentUz: 'Jismni rampi qo\'ying, burchakni o\'zgartirib tashkil etish va siljishni qiyoslang.',
    requiredTopicIds: [14, 16, 27],
    requiredCount: 2,
  },
  spring: {
    icon: 'spring',
    shortUz: 'Prujina',
    whatUz: 'Elastik prujina. Hooke qonuni F = -kx va mexanik energiya almashinuvini ko\'rsatadi.',
    experimentUz: 'Prujinani o\'zakka bog\'lab, siljishni o\'zgartirib tebranish periodini o\'lchang.',
    requiredTopicIds: [20, 37, 49],
    requiredCount: 2,
  },
  ropeBlock: {
    icon: 'rope',
    shortUz: 'Blok + zanjir',
    whatUz: 'Zanjir bilan bog\'langan blok. Zanjir cheklov qonuni va taroziniy ta\'sirni ko\'rsatadi.',
    experimentUz: 'Blokni zanjir bilan bog\'lab, og\'irlik va zanjir uzunligiga qarab harakatni kuzating.',
    requiredTopicIds: [32, 33, 41],
    requiredCount: 2,
  },
  engine: {
    icon: 'engine',
    shortUz: 'Reaktiv dvigatel',
    whatUz: 'Ta\'min kuch (thrust) beruvchi dvigatel. Newtonning uchin qonuni va impulssni ko\'rsatadi.',
    experimentUz: 'Dvigateli yo\'naltirib, tezlik o\'zgarishi va impuls saqlanishini kuzating.',
    requiredTopicIds: [26, 75, 76],
    requiredCount: 2,
  },
  fieldSource: {
    icon: 'field',
    shortUz: 'Elektr/magnit manba',
    whatUz: 'Zaryadli jismlarga ta\'sir qiluvchi maydon manbai. Kuchlar maydonlari va zaryadni ko\'rsatadi.',
    experimentUz: 'Zaryadli jismni manba yaqiniga qo\'ying, maydon kuchi va teskari yo\'nalishni kuzating.',
    requiredTopicIds: [77, 78, 79],
    requiredCount: 2,
  },
  launcher: {
    icon: 'launcher',
    shortUz: 'Otilish murabbiyi',
    whatUz: 'Muayyan boshlang\'ich tezlik bilan jismni yuboradigan qurilma. Ballistika va kinematika.',
    experimentUz: 'Otilish boshlang\'ich tezligi va burchagini o\'zgartirib, traektoriyani kuzating.',
    requiredTopicIds: [23, 24, 25],
    requiredCount: 3,
  },
  pendulum: {
    icon: 'pendulum',
    shortUz: 'Mayatnik',
    whatUz: 'Zanjir bilan bog\'langan vazn. Gravitatsiya va mexanik tebranish (period).',
    experimentUz: 'Mayatnikni boshlang\'ich burchak bilan qoldirib, tebranish davri va amplitudani o\'lchang.',
    requiredTopicIds: [51, 52],
    requiredCount: 2,
  },
  hydraulic: {
    icon: 'hydraulic',
    shortUz: 'Gidravlik stsena',
    whatUz: 'Paskal qonunini ko\'rsatuvchi statik gidravlik yozuv. Simulyatsiyada harakat qilmaydi.',
    experimentUz: 'Kichik va katta piston o\'lchamlarini taqqoslab, kuchning o\'zgarishini ko\'ring.',
    requiredTopicIds: [42, 46],
    requiredCount: 2,
  },
};

function normalizeAsset(asset) {
  const meta = ASSET_META[asset.id] || {};
  const requiredTopicIds = meta.requiredTopicIds || asset.topics.slice(0, 3);
  const requiredCount = meta.requiredCount || Math.min(2, requiredTopicIds.length);
  return {
    ...asset,
    icon: meta.icon || asset.type,
    shortUz: meta.shortUz || asset.nameUz || asset.name,
    whatUz: meta.whatUz || asset.description,
    experimentUz: meta.experimentUz || asset.description,
    requiredTopicIds,
    requiredCount,
  };
}

export const LAB_ASSETS = CONSTRUCTOR_ASSETS.map(normalizeAsset);
export const LAB_ASSET_BY_ID = new Map(LAB_ASSETS.map((asset) => [asset.id, asset]));

export function getAssetMeta(id) {
  return LAB_ASSET_BY_ID.get(Number(id) || id) || null;
}

function topicTitle(topicId) {
  const meta = findTopicMeta(Number(topicId));
  return meta?.title || `${topicId}-mavzu`;
}

/**
 * @param {object|string} asset asset obyekti yoki id
 * @param {number[]} completedTopics topshirilgan mavzu ID lar
 * @param {boolean} isTeacher o'qituvchi/dev rejimi
 */
export function getAssetUnlockState(asset, completedTopics = [], isTeacher = false) {
  const a = typeof asset === 'string' ? getAssetMeta(asset) : asset;
  if (!a) return { unlocked: false, locked: null, progress: 0, total: 0, completed: 0 };

  if (isTeacher) {
    return { unlocked: true, locked: null, progress: 1, total: a.requiredCount, completed: a.requiredCount };
  }

  const doneSet = new Set(completedTopics.map(Number));
  const completed = a.requiredTopicIds.filter((id) => doneSet.has(Number(id))).length;
  const unlocked = completed >= a.requiredCount;
  const pending = a.requiredTopicIds.find((id) => !doneSet.has(Number(id)));

  return {
    unlocked,
    locked: unlocked
      ? null
      : {
          topicId: pending,
          title: topicTitle(pending),
          page: findTopicMeta(Number(pending))?.page || null,
          requiredCount: a.requiredCount,
          requiredTopicIds: a.requiredTopicIds,
          completed,
        },
    progress: a.requiredCount ? completed / a.requiredCount : 0,
    total: a.requiredCount,
    completed,
  };
}

export function getLockedPopover(asset, completedTopics = [], isTeacher = false) {
  const a = typeof asset === 'string' ? getAssetMeta(asset) : asset;
  if (!a) return null;
  const state = getAssetUnlockState(a, completedTopics, isTeacher);
  if (state.unlocked) return null;

  const next = state.locked?.topicId || a.requiredTopicIds[0];
  const pendingAll = a.requiredTopicIds.filter((id) => !new Set(completedTopics.map(Number)).has(Number(id)));

  return {
    title: a.nameUz || a.name,
    shortUz: a.shortUz,
    whatUz: a.whatUz,
    experimentUz: a.experimentUz,
    completed: state.completed,
    required: a.requiredCount,
    requiredTopicIds: a.requiredTopicIds,
    pendingTopicIds: pendingAll,
    topicId: next,
    topicTitle: topicTitle(next),
    page: findTopicMeta(Number(next))?.page || null,
    requirementText: `${a.requiredTopicIds.join(', ')} — ${a.requiredCount} tadan ${state.completed} tasi tugatilgan`,
  };
}

export function getAvailableLabAssets(completedTopics = [], isTeacher = false) {
  return LAB_ASSETS.map((asset) => ({ asset, ...getAssetUnlockState(asset, completedTopics, isTeacher) }));
}

export function getUnlockedLabAssets(completedTopics = [], isTeacher = false) {
  return getAvailableLabAssets(completedTopics, isTeacher).filter((item) => item.unlocked);
}
