import React from 'react';
import { Cloud, Gauge, Wind } from 'lucide-react';

const PRESETS = [
  { id: 'earth', label: 'Yer', g: 9.81 },
  { id: 'moon', label: 'Luna', g: 1.62 },
  { id: 'zero', label: 'Neveysosiy', g: 0 },
];

export function WorldSettingsBar({ settings, onChange, onReset }) {
  const { gravity = 9.81, airResistance = 0, friction = 0.25 } = settings || {};
  const activePreset = PRESETS.find((p) => Math.abs(p.g - gravity) < 0.02)?.id || 'custom';

  return (
    <div className="glass-panel rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Gauge className="w-4 h-4 text-amber-300 shrink-0" />
          <h2 className="text-sm font-bold text-crisp">Dunyo sharoiti</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] text-slate-400 hover:text-crisp"
        >
          Standart
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange({ gravity: p.g })}
            className={`px-2 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
              activePreset === p.id
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25'
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange({ gravity: 9.81 })}
          className={`px-2 py-2 rounded-lg border text-[11px] font-semibold ${
            activePreset === 'custom' && gravity > 25
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
              : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25'
          }`}
          title="Custom"
        >
          Custom
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-black/35 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="gravity-range" className="text-[11px] text-slate-300">
            Gravitatsiya g
          </label>
          <span className="font-mono text-xs font-bold text-amber-300">{gravity.toFixed(2)} m/s²</span>
        </div>
        <input
          id="gravity-range"
          type="range"
          min={0}
          max={25}
          step={0.01}
          value={Math.min(25, Math.max(0, gravity))}
          onChange={(e) => onChange({ gravity: Number(e.target.value) })}
          className="innova-slider w-full"
          style={{
            '--slider-progress': `${(gravity / 25) * 100}%`,
          }}
        />
        <div className="flex justify-between text-[10px] text-slate-500 font-mono">
          <span>0</span>
          <span>25</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2">
          <span className="flex items-center gap-2 text-xs text-slate-200">
            <Wind className="w-3.5 h-3.5 text-sky-300" />
            Havo qarshiligi
          </span>
          <input
            type="checkbox"
            checked={airResistance > 0}
            onChange={(e) => onChange({ airResistance: e.target.checked ? 0.25 : 0 })}
            className="h-4 w-4 accent-sky-400"
          />
        </div>
        {airResistance > 0 && (
          <div className="flex items-center gap-2 px-1">
            <span className="text-[10px] text-slate-400 w-24">Qiymat</span>
            <input
              type="range"
              min={0}
              max={2}
              step={0.01}
              value={airResistance}
              onChange={(e) => onChange({ airResistance: Number(e.target.value) })}
              className="innova-slider flex-1"
              style={{ '--slider-progress': `${(airResistance / 2) * 100}%` }}
            />
            <span className="w-10 text-right font-mono text-[11px] text-slate-300">{airResistance.toFixed(2)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2">
          <span className="flex items-center gap-2 text-xs text-slate-200">
            <Cloud className="w-3.5 h-3.5 text-slate-400" />
            Agrash / ishqoriy
          </span>
          <input
            type="checkbox"
            checked={friction > 0}
            onChange={(e) => onChange({ friction: e.target.checked ? 0.25 : 0 })}
            className="h-4 w-4 accent-amber-400"
          />
        </div>
        {friction > 0 && (
          <div className="flex items-center gap-2 px-1">
            <span className="text-[10px] text-slate-400 w-24">Qiymat</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={friction}
              onChange={(e) => onChange({ friction: Number(e.target.value) })}
              className="innova-slider flex-1"
              style={{ '--slider-progress': `${friction * 100}%` }}
            />
            <span className="w-10 text-right font-mono text-[11px] text-slate-300">{friction.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="rounded-lg bg-black/35 px-2.5 py-2 text-[11px] text-slate-400">
        Neveysosiy rejimda gvaytaris kuchi nolga teng; massa va impuls saqlanishi mumkin.
      </div>
    </div>
  );
}