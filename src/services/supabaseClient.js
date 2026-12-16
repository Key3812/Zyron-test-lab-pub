import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env?.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project') &&
    !supabaseAnonKey.includes('your_supabase')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const LOCAL_PROFILES_KEY = 'innova_lab_leaderboard_v2';
const LOCAL_USER_KEY = 'innova_lab_local_user_v2';

export function getLocalUser() {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalUser(user) {
  if (!user) {
    localStorage.removeItem(LOCAL_USER_KEY);
    return;
  }
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
}

export function getLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveLocalLeaderboardEntry(profile) {
  const board = getLocalLeaderboard();
  const idx = board.findIndex((p) => p.id === profile.id);
  const next = [...board];
  if (idx >= 0) next[idx] = { ...next[idx], ...profile };
  else next.push(profile);
  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(next));
  return next;
}

/**
 * Supabase `profiles` jadvalidan profilni oladi yoki yaratadi.
 */
export async function fetchOrCreateProfile(authUser, extra = {}) {
  if (!supabase || !authUser) return null;

  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existing) return existing;

  const meta = authUser.user_metadata || {};
  const newProfile = {
    id: authUser.id,
    email: authUser.email,
    full_name: extra.full_name || meta.full_name || meta.name || authUser.email?.split('@')[0] || "O'quvchi",
    group_name: extra.group_name || meta.group_name || 'Fizika',
    avatar_url: meta.avatar_url || meta.picture || null,
    total_score: 0,
    solved_count: 0,
    correct_count: 0,
  };

  const { data: inserted } = await supabase
    .from('profiles')
    .upsert(newProfile)
    .select()
    .single();

  return inserted || newProfile;
}

export async function updateProfileScore(profileId, { scoreDelta, solvedDelta, correctDelta }) {
  if (!supabase || !profileId) return null;

  const { data: current } = await supabase
    .from('profiles')
    .select('total_score, solved_count, correct_count')
    .eq('id', profileId)
    .single();

  if (!current) return null;

  const { data: updated } = await supabase
    .from('profiles')
    .update({
      total_score: (current.total_score || 0) + scoreDelta,
      solved_count: (current.solved_count || 0) + solvedDelta,
      correct_count: (current.correct_count || 0) + correctDelta,
      updated_at: new Date().toISOString(),
    })
    .eq('id', profileId)
    .select()
    .single();

  return updated;
}

export async function fetchGlobalLeaderboard() {
  if (!supabase) {
    return getLocalLeaderboard().sort((a, b) => b.total_score - a.total_score);
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, group_name, avatar_url, total_score, solved_count, correct_count')
    .order('total_score', { ascending: false })
    .limit(50);

  if (error || !data) return [];
  return data;
}
