/**
 * Ochiq laboratoriya uchun yagona huquq/locked qoidasi.
 *
 * - Teacher (yoki developer/tester "Unlock All" o'chirilgan bo'lmagan holat): barcha
 *   mavzu va assetlar ochilgan.
 * - Student: faqat topshirilgan (completed) mavzularning assetlari ochiladi; progresiv.
 *
 * Bu fayl faqat ma'lumot hisoblaydi — React holati bermaydi, shu saytda ishlatiladi.
 */

import { INNOVA_TOC } from './innovaCatalog.js';
import {
  LAB_ASSETS,
  getAssetMeta,
  getAssetUnlockState,
  getLockedPopover,
  getAvailableLabAssets,
  getUnlockedLabAssets,
} from './labAssets.js';

export { getAssetMeta, getAssetUnlockState, getLockedPopover, getAvailableLabAssets, getUnlockedLabAssets };

export const ALL_TOPIC_IDS = INNOVA_TOC.flatMap((chapter) => chapter.topics.map((topic) => topic.id));

export const TOTAL_TOPICS = ALL_TOPIC_IDS.length;

export const TOTAL_ASSETS = LAB_ASSETS.length;

export const DEV_UNLOCK_STORAGE_KEY = 'innova_lab_dev_unlock_v1';

/** Barcha mavzu/assetlar ochilganmi (teacher yoki developer toggle). */
export function hasFullLabAccess({ isTeacher = false, developerUnlock = false } = {}) {
  return Boolean(isTeacher || developerUnlock);
}

/**
 * Bitta mavzu ochilganmi? Student uchun faqat topshirilgan mavzu;
 * teacher/dev uchun hamma mavzu.
 */
export function getTopicAccess(
  topicId,
  { completedTopics = [], isTeacher = false, developerUnlock = false } = {}
) {
  if (isTeacher) {
    return { unlocked: true, reason: 'teacher', progress: 1, total: TOTAL_TOPICS };
  }
  if (developerUnlock) {
    return { unlocked: true, reason: 'developer', progress: 1, total: TOTAL_TOPICS };
  }

  const id = Number(topicId);
  const done = completedTopics.map(Number).includes(id);
  return {
    unlocked: done,
    reason: done ? 'completed' : 'progress',
    progress: 0,
    total: TOTAL_TOPICS,
  };
}

/** UI uchun qisqa statistika: ochilgan mavzu/asset soni. */
export function getLabAccessSummary({
  completedTopics = [],
  isTeacher = false,
  developerUnlock = false,
} = {}) {
  const full = hasFullLabAccess({ isTeacher, developerUnlock });
  const completedSet = new Set(completedTopics.map(Number));

  return {
    full,
    unlockedTopics: full ? TOTAL_TOPICS : Math.min(completedSet.size, TOTAL_TOPICS),
    totalTopics: TOTAL_TOPICS,
    unlockedAssets: full
      ? TOTAL_ASSETS
      : LAB_ASSETS.filter((asset) => getAssetUnlockState(asset, completedTopics, isTeacher).unlocked).length,
    totalAssets: TOTAL_ASSETS,
  };
}
