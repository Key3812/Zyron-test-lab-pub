import React from 'react';
import { Minus, Orbit, Pause, Play, Plus, RotateCcw, Sliders } from 'lucide-react';

export function BottomControlDock({
  isPlaying,
  onTogglePlay,
  onReplay,
  telemetry,
  speed,
  onChangeSpeed,
  zoomPercent,
  onChangeZoom,
  showVectors,
  onToggleVectors,
}) {
  return (
    <div className="pointer-events-auto glass-panel rounded-2xl px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 pr-2 border-r border-white/10">
          <Sliders className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          Nazorat paneli
        </span>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pauza' : 'Boshlash'}
          className="interactive-press w-9 h-9 rounded-full copper-cta flex items-center justify-center"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>

        {/* Time & Conservation HUD */}
        {telemetry?.t && (
          <div className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-xs font-mono text-slate-200">
            <span className="text-slate-400 mr-1.5">Vaqt:</span>
            <span className="text-amber-200 font-semibold">{telemetry.t}</span>
          </div>
        )}

        {telemetry?.conservation && (
          <div className="hidden md:block px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-[11px] font-mono text-emerald-300">
            {telemetry.conservation}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Speed */}
        <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-xl bg-black/45 border border-white/10">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 px-1.5">Tezlik</span>
          {[0.5, 1, 2].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-0.5 rounded-md text-xs font-mono font-semibold transition-colors ${
                speed === s ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40' : 'text-slate-400 hover:text-crisp'
              }`}
            >
              {s.toFixed(1)}×
            </button>
          ))}
        </div>

        {/* Zoom */}
        <div className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-black/45 border border-white/10">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(60, zoomPercent - 20))}
            aria-label="Kichiklashtirish"
            className="w-6 h-6 rounded-md hover:bg-white/10 flex items-center justify-center text-slate-300"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono text-slate-200 min-w-[42px] text-center">{zoomPercent}%</span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(160, zoomPercent + 20))}
            aria-label="Kattalashtirish"
            className="w-6 h-6 rounded-md hover:bg-white/10 flex items-center justify-center text-slate-300"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Vector / Orbit Path Toggle */}
        <button
          type="button"
          onClick={onToggleVectors}
          className={`interactive-press px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            showVectors
              ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
              : 'border-white/10 bg-black/40 text-slate-400'
          }`}
        >
          <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Vektorlar</span>
        </button>

        <button
          type="button"
          onClick={onReplay}
          className="interactive-press px-3 py-1.5 rounded-xl glass-pill hover:border-amber-400/45 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Qayta boshlash</span>
        </button>
      </div>
    </div>
  );
}
