import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RotateCcw, Trash2, Move3d, Weight } from 'lucide-react';

function NumField({ label, value, onChange, step = 'any', min, max, suffix }) {
  return (
    <label className="block min-w-0">
      <span className="block text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
      <span className="mt-0.5 flex items-center gap-1 rounded-lg border border-white/10 bg-black/45 px-2 py-1 focus-within:border-amber-400/60">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={Number.isFinite(value) ? Number(value.toFixed(6)) : 0}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full min-w-0 bg-transparent text-xs font-mono text-crisp focus:outline-none"
        />
        {suffix ? <span className="w-8 shrink-0 text-[10px] text-slate-500">{suffix}</span> : null}
      </span>
    </label>
  );
}

function Vector3Field({ label, value, onChange, color = 'text-amber-200', suffix = '' }) {
  const set = (axis, v) => {
    const next = [value[0] ?? 0, value[1] ?? 0, value[2] ?? 0];
    next[axis] = v;
    onChange(next);
  };
  return (
    <div className="rounded-xl border border-white/10 bg-black/35 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-300">{label}</span>
        <span className={`font-mono text-[11px] ${color}`}>
          |v| = {Math.hypot(value[0] ?? 0, value[1] ?? 0, value[2] ?? 0).toFixed(2)}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <NumField label="X" value={value[0]} onChange={(v) => set(0, v)} suffix={suffix} />
        <NumField label="Y" value={value[1]} onChange={(v) => set(1, v)} suffix={suffix} />
        <NumField label="Z" value={value[2]} onChange={(v) => set(2, v)} suffix={suffix} />
      </div>
      <div className="flex flex-wrap gap-1">
        {[
          ['+X', 0, 1],
          ['−X', 0, -1],
          ['+Y', 1, 1],
          ['−Y', 1, -1],
          ['+Z', 2, 1],
          ['−Z', 2, -1],
        ].map(([label, axis, sign]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              const next = [0, 0, 0];
              next[axis] = sign;
              onChange(next);
            }}
            className="rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-1 text-[10px] font-mono text-slate-300 hover:border-amber-400/40"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ObjectInspectorPanel({ asset, body, gravity = 9.81, onChange, onDelete, onReset, onFocus }) {
  const euler = useMemo(() => {
    if (!body) return new THREE.Euler();
    return new THREE.Euler().setFromQuaternion(body.quaternion, 'YXZ');
  }, [body?.quaternion]);

  if (!asset || !body) {
    return (
      <div className="glass-panel rounded-2xl p-5 text-center text-sm text-slate-300">
        <Move3d className="w-6 h-6 mx-auto mb-2 text-slate-500" />
        Ob'ektni tanlang
      </div>
    );
  }

  const mass = Number(body.mass) || 0;
  const weight = mass * gravity;

  return (
    <div className="glass-panel rounded-2xl p-4 space-y-3 max-h-[calc(100vh-12rem)] overflow-y-auto">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">Inspektor</div>
          <h2 className="text-base font-bold text-crisp truncate">{asset.name}</h2>
          <div className="text-[11px] text-slate-400 truncate">{asset.description}</div>
        </div>
        <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-mono text-slate-300">
          {body.static ? 'STATIC' : 'DYNAMIC'}
        </span>
      </div>

      <section className="space-y-2 border-t border-white/10 pt-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
          <Move3d className="w-3.5 h-3.5 text-amber-400" /> Transform (X/Y/Z)
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <NumField label="X" value={body.position.x} onChange={(v) => onChange({ position: [v, body.position.y, body.position.z] })} />
          <NumField label="Y" value={body.position.y} onChange={(v) => onChange({ position: [body.position.x, v, body.position.z] })} />
          <NumField label="Z" value={body.position.z} onChange={(v) => onChange({ position: [body.position.x, body.position.y, v] })} />
        </div>
        <div className="rounded-lg border border-amber-400/20 bg-amber-500/10 px-2 py-1.5 text-[10px] leading-relaxed text-amber-100">
          TransformControls chiziqlari bo\'yicha sudrab ham o\'zgartiriladi; kamera aylanishi to\'xtatiladi.
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <NumField label="RX" value={euler.x} onChange={(v) => onChange({ rotation: [v, euler.y, euler.z] })} step="0.01" />
          <NumField label="RY" value={euler.y} onChange={(v) => onChange({ rotation: [euler.x, v, euler.z] })} step="0.01" />
          <NumField label="RZ" value={euler.z} onChange={(v) => onChange({ rotation: [euler.x, euler.y, v] })} step="0.01" />
        </div>
      </section>

      <section className="space-y-2 border-t border-white/10 pt-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
          <Weight className="w-3.5 h-3.5 text-amber-400" /> Massa / vazn
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <NumField label="Massa m" value={body.mass} onChange={(v) => onChange({ mass: v })} min={0.05} step="0.1" suffix="kg" />
          <div className="rounded-lg border border-white/10 bg-black/35 px-2 py-1.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Vazn W = mg</div>
            <div className="font-mono text-xs text-amber-200">{weight.toFixed(2)} N</div>
          </div>
        </div>
        <label className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 cursor-pointer">
          <span className="text-xs text-slate-200">
            Statik (o'zak / devor)
            <span className="block text-[10px] text-slate-400">Dinamik bo'lsa, fizika ta'sir qiladi</span>
          </span>
          <input
            type="checkbox"
            checked={Boolean(body.static)}
            onChange={(e) => onChange({ static: e.target.checked })}
            className="h-4 w-4 accent-amber-400"
          />
        </label>
      </section>

      <section className="space-y-2 border-t border-white/10 pt-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Boshlang'ich tezlik va kuch
        </div>
        <Vector3Field
          label="v₀ (m/s)"
          value={body.velocity}
          onChange={(v) => onChange({ velocity: v })}
        />
        <Vector3Field
          label="F (N)"
          value={body.force}
          onChange={(v) => onChange({ force: v })}
        />
        {body.type === 'engine' && (
          <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-100">
            Dvigatel: thrust {body.thrust} N, yo'nalish lokal −Z. Doimiy kuch qo'shiladi.
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onReset?.()}
          className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Ob'ektni qayta
        </button>
        <button
          type="button"
          onClick={() => onFocus?.()}
          className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-amber-200 hover:border-amber-400/40 inline-flex items-center gap-1"
        >
          <Move3d className="w-3.5 h-3.5" />
          Kamerani qidirish
        </button>
        <button
          type="button"
          onClick={() => onDelete?.()}
          className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-rose-200 hover:border-rose-400/40 inline-flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          O'chirish
        </button>
      </div>
    </div>
  );
}