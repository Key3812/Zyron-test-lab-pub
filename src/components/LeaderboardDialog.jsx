import React, { useEffect, useRef } from 'react';
import { RefreshCw, Trophy, X } from 'lucide-react';
import { isSupabaseConfigured } from '../services/supabaseClient.js';

export function LeaderboardDialog({
  isOpen,
  entries,
  currentUserId,
  onRefresh,
  isRefreshing,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const sorted = [...entries].sort(
    (a, b) => (b.total_score || 0) - (a.total_score || 0) || (b.correct_count || 0) - (a.correct_count || 0)
  );

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={onClose}
      onClose={onClose}
      aria-labelledby="leaderboard-dialog-title"
      className="m-auto w-[94vw] max-w-2xl rounded-2xl border border-slate-700 bg-navy text-crisp p-6 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h1 id="leaderboard-dialog-title" className="text-xl font-bold text-crisp flex items-center gap-2">
            <Trophy className="w-5 h-5 text-gold" aria-hidden="true" />
            Global Reyting Jadvali
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {isSupabaseConfigured
              ? 'Supabase bazasidan real vaqtda sinxronlangan natijalar'
              : 'Mahalliy qurilma natijalari (Supabase ulanganda global bo‘ladi)'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Reytingni yangilash"
            className="interactive-press min-w-[38px] min-h-[38px] rounded-xl border border-slate-700 bg-matte hover:border-gold/60 text-slate-300 hover:text-crisp flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-gold' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="interactive-press min-w-[38px] min-h-[38px] rounded-xl border border-slate-700 bg-matte hover:border-gold/60 text-slate-300 hover:text-crisp flex items-center justify-center"
            aria-label="Reyting oynasini yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-matte max-h-[55vh]">
        <table className="w-full text-left border-collapse text-sm">
          <caption className="sr-only">ZYRON AI Lab global reytingi</caption>
          <thead className="sticky top-0 bg-matte z-10">
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <th scope="col" className="py-3 px-3.5">#</th>
              <th scope="col" className="py-3 px-3.5">O‘quvchi</th>
              <th scope="col" className="py-3 px-3.5">Guruh</th>
              <th scope="col" className="py-3 px-3.5 text-right">Yechilgan</th>
              <th scope="col" className="py-3 px-3.5 text-right">To‘g‘ri</th>
              <th scope="col" className="py-3 px-3.5 text-right text-gold">Ball</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-slate-400">
                  Hozircha natijalar yo‘q. Birinchi masalani yechib ko‘ring!
                </td>
              </tr>
            ) : (
              sorted.map((entry, idx) => {
                const isMe = entry.id === currentUserId;
                return (
                  <tr
                    key={entry.id || idx}
                    className={isMe ? 'bg-gold/10 font-semibold' : 'hover:bg-slate-800/30 transition-colors'}
                  >
                    <td className="py-3 px-3.5 font-mono text-slate-300">
                      {idx === 0 ? '🥇 1' : idx === 1 ? '🥈 2' : idx === 2 ? '🥉 3' : idx + 1}
                    </td>
                    <td className={`py-3 px-3.5 ${isMe ? 'text-amber-200' : 'text-crisp'}`}>
                      <div className="flex items-center gap-2">
                        {entry.avatar_url ? (
                          <img src={entry.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-slate-800 text-[11px] font-bold flex items-center justify-center text-gold">
                            {(entry.full_name || 'O')[0]?.toUpperCase()}
                          </span>
                        )}
                        <span className="truncate max-w-[160px]">{entry.full_name || "O'quvchi"}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-slate-300">{entry.group_name || 'Fizika'}</td>
                    <td className="py-3 px-3.5 text-right font-mono text-slate-300">{entry.solved_count || 0}</td>
                    <td className="py-3 px-3.5 text-right font-mono text-emerald-300">{entry.correct_count || 0}</td>
                    <td className="py-3 px-3.5 text-right font-mono font-bold text-gold">{entry.total_score || 0}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="interactive-press px-5 min-h-[40px] rounded-xl bg-gold hover:bg-amber-400 text-matte font-bold text-sm"
        >
          Yopish
        </button>
      </div>
    </dialog>
  );
}
