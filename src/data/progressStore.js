/**
 * Kichik lokal progress do'kimi.
 * Topshiriq (test) tugagach mavzu ID를 shu yerga yoziladi.
 * Open Lab "student" rejimida faqat shu mavzularning assetlari ochiladi.
 *
 * Bu fayl backendga bog'lanmagan: teacher rejimi va Demo uchun toza lokal holat.
 */

const COMPLETED_KEY = 'innova_lab_completed_topics_v1';

function readList() {
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.map((n) => Number(n)).filter((n) => Number.isFinite(n)))];
  } catch {
    return [];
  }
}

export function getCompletedTopics() {
  if (typeof localStorage === 'undefined') return [];
  return readList();
}

export function markTopicComplete(topicId) {
  if (typeof localStorage === 'undefined') return getCompletedTopics();
  const id = Number(topicId);
  if (!Number.isFinite(id)) return getCompletedTopics();
  const next = Array.from(new Set([...readList(), id]));
  localStorage.setItem(COMPLETED_KEY, JSON.stringify(next));
  return next;
}

export function clearCompletedTopics() {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(COMPLETED_KEY);
}

/** Profilda ham kompleks ro'yxat bo'lsa, uni lokal do'kinovchi bilan birlashtiradi. */
export function mergeCompletedTopics(profile) {
  const local = getCompletedTopics();
  const remote = Array.isArray(profile?.completed_topics)
    ? profile.completed_topics.map((n) => Number(n)).filter((n) => Number.isFinite(n))
    : [];
  return Array.from(new Set([...local, ...remote])).sort((a, b) => a - b);
}