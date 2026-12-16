import React from 'react';
import { ArrowRight, Check, FlaskConical, Sparkles, Zap } from 'lucide-react';

export function WelcomePage({ onStart, onSignIn }) {
  return (
    <section
      aria-labelledby="welcome-title"
      className="relative isolate min-h-[calc(100dvh-60px)] overflow-hidden bg-[#0B0817]"
    >
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_48%,rgba(147,51,234,0.14),transparent_42%),radial-gradient(ellipse_at_14%_12%,rgba(217,70,239,0.08),transparent_35%)]" />
      <div className="mx-auto grid min-h-[calc(100dvh-60px)] max-w-[1440px] items-center gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[1fr_0.95fr] lg:gap-12 lg:px-14 lg:py-12">
        <div className="flex flex-col py-4 sm:py-8">
          <div className="mb-8 flex items-center gap-2.5">
            <img src="/zyron-mark.png" alt="" className="h-10 w-10 object-contain" />
            <div>
              <img src="/zyron-wordmark.png" alt="ZYRON" className="h-5 w-[82px] object-contain" />
              <p className="text-[11px] font-medium tracking-[0.16em] text-slate-500">AI LAB</p>
            </div>
          </div>

          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-amber-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            FIZIKANI YANGICHA KASHF QILING
          </div>

          <h1 id="welcome-title" className="max-w-xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
            Fizikani shunchaki o‘qimang.
            <span className="mt-1 block bg-gradient-to-r from-amber-200 via-amber-400 to-orange-300 bg-clip-text text-transparent">
              Uni sinab ko‘ring.
            </span>
          </h1>
          <p id="welcome-description" className="mt-5 max-w-lg text-sm leading-6 text-slate-400 sm:text-base sm:leading-7">
            3D tajribalar, aqlli testlar va interaktiv laboratoriya bilan murakkab mavzularni oson tushuning.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              Mavzularni 3D simulyatsiyada o‘rganing
            </li>
            <li className="flex items-center gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              O‘z bilim darajangizni testlarda sinang
            </li>
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStart}
              className="interactive-press copper-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
            >
              Bepul sinab ko‘rish
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-12 rounded-xl px-4 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Profil bilan kirish
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Bepul sinab ko‘ring · Ro‘yxatdan o‘tish shart emas
          </p>
        </div>

        <section
          aria-label="Fizika laboratoriyasi tasviri"
          className="welcome-visual relative min-h-[330px] overflow-hidden rounded-[28px] border border-white/[0.08] sm:min-h-[430px] lg:min-h-[560px]"
        >
          <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-3 py-1.5 text-[11px] font-medium text-emerald-200 sm:left-7 sm:top-7">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_2px_rgba(110,231,183,0.5)]" />
            LABORATORIYA TAYYOR
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative flex h-72 w-72 items-center justify-center">
              <div className="absolute h-56 w-56 rounded-full border border-sky-300/15" />
              <div className="absolute h-72 w-40 rotate-45 rounded-[50%] border border-sky-300/20" />
              <div className="absolute h-72 w-40 -rotate-45 rounded-[50%] border border-amber-300/20" />
              <div className="absolute left-5 top-16 h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_18px_4px_rgba(252,211,77,0.35)]" />
              <div className="absolute bottom-12 right-9 h-2 w-2 rounded-full bg-sky-300 shadow-[0_0_16px_4px_rgba(125,211,252,0.35)]" />
              <div className="relative flex h-28 w-28 flex-col items-center justify-center rounded-[30px] border border-purple-200/20 bg-gradient-to-br from-purple-300/20 via-[#100b1e] to-fuchsia-400/20 shadow-[0_0_70px_8px_rgba(168,85,247,0.16)]">
                <img src="/zyron-mark.png" alt="" className="mb-0.5 h-11 w-11 object-contain" />
                <span className="text-[10px] font-semibold tracking-[0.16em] text-white">ZYRON</span>
                <span className="text-[8px] font-medium tracking-[0.18em] text-purple-100/70">PHYSICS LAB</span>
              </div>

              <div className="glass-pill absolute -left-7 top-8 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-200">
                <Zap className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                F = ma
              </div>
              <div className="glass-pill absolute -right-7 bottom-8 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-200">
                <FlaskConical className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                3D tajriba
              </div>
            </div>
          </div>

          <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/[0.08] bg-slate-950/55 p-4 backdrop-blur-xl sm:inset-x-7 sm:bottom-7">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500">BIRINCHI QADAM</p>
            <p className="mt-1.5 text-sm font-medium text-slate-200">
              Mavzuni tanlang va o‘z laboratoriyangizni boshlang.
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}
