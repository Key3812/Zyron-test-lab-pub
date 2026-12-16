import React, { useEffect, useRef, useState } from 'react';
import { LogIn, UserPlus, AlertCircle, Chrome } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';

const isGoogleAuthEnabled = import.meta.env?.VITE_ENABLE_GOOGLE_AUTH === 'true';

export function AuthDialog({ isOpen, userProfile, onLocalAuth, onClose }) {
  const dialogRef = useRef(null);
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(userProfile?.full_name || '');
  const [groupName, setGroupName] = useState(userProfile?.group_name || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleCancel = (e) => {
    if (!userProfile) {
      e.preventDefault();
      return;
    }
    onClose();
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg("Google orqali kirish uchun .env faylida VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY sozlanishi kerak. Quyida Demo rejimda kirishingiz mumkin.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) setErrorMsg(error.message);
    } catch (err) {
      setErrorMsg(String(err?.message || 'Google auth xatoligi'));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    // Local demo fallback if Supabase keys are not set yet
    if (!isSupabaseConfigured || !supabase) {
      const cleanName = (fullName || email.split('@')[0] || "O'quvchi").trim();
      const cleanGroup = (groupName || '10-A').trim();
      if (cleanName.length < 2) {
        setErrorMsg("Iltimos, kamida 2 ta harfdan iborat ism kiriting.");
        return;
      }
      onLocalAuth({
        id: `local-${cleanName.toLowerCase()}::${cleanGroup.toLowerCase()}`,
        email: email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '')}@innova.local`,
        full_name: cleanName,
        group_name: cleanGroup,
        avatar_url: null,
        total_score: userProfile?.total_score || 0,
        solved_count: userProfile?.solved_count || 0,
        correct_count: userProfile?.correct_count || 0,
      });
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          onClose();
        }
      } else {
        const cleanName = fullName.trim();
        const cleanGroup = groupName.trim() || 'Fizika';
        if (cleanName.length < 2) {
          setErrorMsg("Iltimos, ism va familiyangizni to'liq kiriting.");
          setLoading(false);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: cleanName,
              group_name: cleanGroup,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else if (data?.session) {
          onClose();
        } else {
          setInfoMsg("Ro'yxatdan o'tish muvaffaqiyatli! Emailingizdagi tasdiqlash havolasini bosing.");
        }
      }
    } catch (err) {
      setErrorMsg(String(err?.message || "Kirishda xatolik yuz berdi"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby={userProfile ? 'any' : 'none'}
      onCancel={handleCancel}
      onClose={() => userProfile && onClose()}
      aria-labelledby="auth-dialog-title"
      className="m-auto w-[94vw] max-w-md rounded-2xl border border-slate-700 bg-navy text-crisp p-6 shadow-2xl"
    >
      <div className="mb-4">
        <h1 id="auth-dialog-title" className="text-xl font-bold text-crisp">
          {isSupabaseConfigured ? 'ZYRON AI Lab — Kirish' : 'O‘quvchi profili'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          {isSupabaseConfigured
            ? 'Natijalaringiz va global reytingingiz saqlanishi uchun tizimga kiring.'
            : 'Natijalaringiz reyting jadvalida saqlanishi uchun ismingiz va guruhingizni kiriting.'}
        </p>
      </div>

      {isSupabaseConfigured && isGoogleAuthEnabled && (
        <>
          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="interactive-press w-full min-h-[46px] px-4 rounded-xl border border-slate-700 bg-matte hover:border-gold/70 hover:bg-slate-900 text-sm font-semibold text-crisp flex items-center justify-center gap-2.5 mb-4 disabled:opacity-60"
          >
            <Chrome className="w-4 h-4 text-gold" aria-hidden="true" />
            <span>Google orqali kirish</span>
          </button>

          <div className="relative flex items-center justify-center my-3">
            <span className="w-full border-t border-slate-800" />
            <span className="px-3 text-[11px] uppercase tracking-wider text-slate-400 bg-navy shrink-0">
              yoki Email orqali
            </span>
            <span className="w-full border-t border-slate-800" />
          </div>
        </>
      )}

      {isSupabaseConfigured && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-matte border border-slate-800 mb-4" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'login'}
            onClick={() => {
              setAuthTab('login');
              setErrorMsg('');
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'login' ? 'bg-gold text-matte' : 'text-slate-300 hover:text-crisp'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            Kirish
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'signup'}
            onClick={() => {
              setAuthTab('signup');
              setErrorMsg('');
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'signup' ? 'bg-gold text-matte' : 'text-slate-300 hover:text-crisp'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            Ro‘yxatdan o‘tish
          </button>
        </div>
      )}

      <form onSubmit={handleEmailSubmit} className="space-y-3.5">
        {(authTab === 'signup' || !isSupabaseConfigured) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-fullname" className="text-xs font-medium text-slate-200">
                Ism va familiya <span className="text-gold">*</span>
              </label>
              <input
                id="auth-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required={authTab === 'signup' || !isSupabaseConfigured}
                minLength={2}
                placeholder="Azizbek Karimov"
                className="w-full min-h-[42px] px-3 rounded-xl bg-matte border border-slate-700 text-sm text-crisp placeholder:text-slate-500 focus:border-gold"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="auth-group" className="text-xs font-medium text-slate-200">
                Guruh / Sinf <span className="text-gold">*</span>
              </label>
              <input
                id="auth-group"
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                required={authTab === 'signup' || !isSupabaseConfigured}
                placeholder="10-A / Fizika"
                className="w-full min-h-[42px] px-3 rounded-xl bg-matte border border-slate-700 text-sm text-crisp placeholder:text-slate-500 focus:border-gold"
              />
            </div>
          </div>
        )}

        {isSupabaseConfigured && (
          <div className="flex flex-col gap-1">
            <label htmlFor="auth-email" className="text-xs font-medium text-slate-200">
              Email manzil <span className="text-gold">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="oquvchi@example.com"
              className="w-full min-h-[42px] px-3 rounded-xl bg-matte border border-slate-700 text-sm text-crisp placeholder:text-slate-500 focus:border-gold"
            />
          </div>
        )}

        {isSupabaseConfigured && (
          <div className="flex flex-col gap-1">
            <label htmlFor="auth-password" className="text-xs font-medium text-slate-200">
              Parol <span className="text-gold">*</span>
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
              placeholder="Kamida 6 ta belgi"
              className="w-full min-h-[42px] px-3 rounded-xl bg-matte border border-slate-700 text-sm text-crisp placeholder:text-slate-500 focus:border-gold"
            />
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        <div className="pt-1 flex items-center justify-end gap-2.5">
          {userProfile && (
            <button
              type="button"
              onClick={onClose}
              className="interactive-press px-4 min-h-[42px] rounded-xl border border-slate-700 bg-matte hover:border-slate-500 text-sm font-medium text-slate-300"
            >
              Bekor qilish
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="interactive-press flex-1 sm:flex-none px-5 min-h-[42px] rounded-xl bg-gold hover:bg-amber-400 text-matte font-bold text-sm disabled:opacity-60"
          >
            {loading
              ? 'Tekshirilmoqda...'
              : !isSupabaseConfigured
                ? 'Laboratoriyaga kirish'
                : authTab === 'login'
                  ? 'Email orqali kirish'
                  : "Ro'yxatdan o'tish"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
