import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, SlidersHorizontal, XCircle } from 'lucide-react';
import { ThreeStage } from './three/ThreeStage.jsx';
import { BottomControlDock } from './BottomControlDock.jsx';
import { ConfettiBurst } from './ConfettiBurst.jsx';
import { MathText, PureTex } from './MathText.jsx';

export function SpatialOpenLabView({
  lab,
  isLoading,
  ecoMode,
  onNextLab,
  onLabSolved,
}) {
  const stageRef = useRef(null);
  const [sliderValues, setSliderValues] = useState({});
  const [userAnswer, setUserAnswer] = useState('');
  const [checkState, setCheckState] = useState('idle');
  const [showHint, setShowHint] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [telemetry, setTelemetry] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [showVectors, setShowVectors] = useState(true);

  useEffect(() => {
    if (!lab) return;
    const defaults = {};
    for (const s of lab.sliders || []) {
      defaults[s.key] = s.defaultValue;
    }
    setSliderValues(defaults);
    setUserAnswer('');
    setCheckState('idle');
    setShowHint(false);
  }, [lab]);

  const liveSimParams = useMemo(() => {
    if (!lab) return null;
    const merged = { ...(lab.simParams || {}), ...sliderValues };
    if (lab.simType === 'collision' && merged.m1 && merged.m2) {
      const vFinal = (merged.m1 * merged.v1 + merged.m2 * merged.v2) / (merged.m1 + merged.m2);
      merged.p1 = merged.m1 * merged.v1;
      merged.p2 = merged.m2 * merged.v2;
      merged.v1After = Math.round(vFinal * 100) / 100;
      merged.v2After = Math.round(vFinal * 100) / 100;
    }
    if (lab.simType === 'projectile' && merged.v0 && merged.deg) {
      const rad = (merged.deg * Math.PI) / 180;
      merged.vx = Math.round(merged.v0 * Math.cos(rad) * 10) / 10;
      merged.vy = Math.round(merged.v0 * Math.sin(rad) * 10) / 10;
    }
    return merged;
  }, [lab, sliderValues]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!lab || checkState === 'correct') return;
    const parsed = Number(String(userAnswer).replace(',', '.').trim());
    if (!Number.isFinite(parsed)) return;

    const ok = Math.abs(parsed - lab.targetValue) <= (lab.tolerance ?? 0.2);
    setCheckState(ok ? 'correct' : 'wrong');
    if (ok) {
      setConfettiKey((k) => k + 1);
      onLabSolved?.(25);
    }
  };

  return (
    <div className="relative h-[calc(100vh-3.75rem)] min-h-[640px] w-full overflow-hidden bg-[#0B0817]">
      <ThreeStage
        ref={stageRef}
        problem={lab}
        liveSimParams={liveSimParams}
        answerState={checkState}
        ecoMode={ecoMode}
        onTelemetry={setTelemetry}
        className="absolute inset-0 w-full h-full"
      />

      <ConfettiBurst triggerKey={confettiKey} />

      {/* Top-Left Floating Parameter Pills (matches Screenshot #3: v0=50 m/s, alpha=37) */}
      <div className="hidden md:flex flex-col gap-2 absolute top-5 left-6 z-10 pointer-events-none">
        {(lab?.sliders || []).slice(0, 3).map((s) => (
          <div key={s.key} className="glass-panel rounded-xl px-3.5 py-2 text-xs font-mono text-crisp">
            <span className="text-slate-400 mr-2">{s.label}:</span>
            <span className="text-amber-300 font-bold">
              {sliderValues[s.key] ?? s.defaultValue} {s.unit}
            </span>
          </div>
        ))}
        {telemetry && (
          <div className="glass-pill rounded-xl px-3.5 py-2 text-[11px] font-mono text-sky-200 flex flex-wrap gap-3">
            {Object.entries(telemetry)
              .filter(([k]) => k !== 'conservation')
              .slice(0, 3)
              .map(([k, v]) => (
                <span key={k}>
                  <span className="text-slate-400">{k}:</span> {v}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* Right Floating Open Lab Panel (matches Screenshot #3) */}
      <aside className="absolute z-20 right-3 left-3 sm:left-auto sm:right-6 top-4 bottom-20 sm:w-[420px] flex flex-col pointer-events-none">
        <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4 overflow-y-auto max-h-full pointer-events-auto animate-card-enter">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold border border-amber-400/40 bg-amber-500/10 text-amber-200">
                Ochiq savol
              </span>
              <span className="text-xs font-mono text-slate-400">{lab?.topicId}-mavzu</span>
            </div>

            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showHint ? 'Yopish' : 'Maslahat'}</span>
            </button>
          </div>

          <div className="text-sm leading-relaxed font-medium text-crisp">
            <MathText text={lab?.questionHtml || 'Laboratoriya yuklanmoqda...'} />
          </div>

          {showHint && lab?.labHint && (
            <div className="rounded-xl border border-sky-400/35 bg-sky-950/40 p-2.5 text-xs text-sky-100">
              <MathText text={lab.labHint} />
            </div>
          )}

          {/* Formula */}
          {lab?.formulaTex && (
            <div className="rounded-xl bg-black/45 border border-white/10 p-2.5 overflow-x-auto">
              <PureTex tex={lab.formulaTex} displayMode={true} className="text-xs text-crisp" />
            </div>
          )}

          {/* Sliders */}
          {(lab?.sliders || []).length > 0 && (
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                Parametrlar
              </div>
              {lab.sliders.map((s) => {
                const val = sliderValues[s.key] ?? s.defaultValue;
                const pct = ((val - s.min) / Math.max(1e-6, s.max - s.min)) * 100;
                return (
                  <div key={s.key} className="space-y-0.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">{s.label}</span>
                      <span className="font-mono font-bold text-amber-300">
                        {val} {s.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={val}
                      onChange={(e) =>
                        setSliderValues((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))
                      }
                      style={{ '--slider-progress': `${pct}%` }}
                      className="innova-slider w-full"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Answer input + Submit */}
          <form onSubmit={handleSubmit} className="space-y-2.5 pt-1">
            <label htmlFor="spatial-lab-input" className="block text-xs font-semibold text-slate-200">
              {lab?.targetLabel || 'Javob'} ({lab?.unit})
            </label>
            <input
              id="spatial-lab-input"
              type="text"
              inputMode="decimal"
              required
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={checkState === 'correct'}
              placeholder="Yechimingizni yozing..."
              className="w-full h-11 px-3.5 rounded-xl bg-black/55 border border-white/15 text-sm font-mono text-crisp placeholder:text-slate-500 focus:border-amber-400"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="submit"
                disabled={checkState === 'correct' || isLoading}
                className="interactive-press copper-cta py-2.5 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50"
              >
                Javobni yuborish
              </button>

              <button
                type="button"
                onClick={onNextLab}
                disabled={isLoading}
                className="interactive-press glass-pill hover:border-amber-400/50 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-amber-200 flex items-center justify-center gap-1"
              >
                <span>Keyingisi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {checkState === 'correct' && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>To‘g‘ri! ({lab?.targetValue} {lab?.unit}) +25 ball</span>
            </div>
          )}

          {checkState === 'wrong' && (
            <div className="animate-wrong-shake rounded-xl border border-rose-400/40 bg-rose-500/15 p-2.5 text-xs text-rose-200 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Mos kelmadi. Slayderlar bilan tekshirib qayta kiriting.</span>
            </div>
          )}

          {checkState !== 'idle' && lab?.solutionSteps && (
            <div className="space-y-2 border-t border-white/10 pt-2">
              {lab.solutionSteps.map((st, idx) => (
                <div key={idx} className="rounded-lg bg-black/45 border border-white/10 p-2.5">
                  <div className="text-[11px] font-semibold text-amber-300 mb-1">{st.title}</div>
                  <PureTex tex={st.tex} displayMode={true} className="text-xs text-crisp overflow-x-auto" />
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Bottom Dock */}
      <div className="absolute bottom-3 left-3 right-3 z-20 pointer-events-none">
        <BottomControlDock
          isPlaying={isPlaying}
          onTogglePlay={() => {
            const next = stageRef.current?.togglePlay?.();
            if (typeof next === 'boolean') setIsPlaying(next);
          }}
          onReplay={() => {
            stageRef.current?.replay?.();
            setIsPlaying(true);
          }}
          telemetry={telemetry}
          speed={speed}
          onChangeSpeed={(s) => {
            setSpeed(s);
            stageRef.current?.setSpeed?.(s);
          }}
          zoomPercent={zoomPercent}
          onChangeZoom={(z) => {
            setZoomPercent(z);
            stageRef.current?.setZoomPercent?.(z);
          }}
          showVectors={showVectors}
          onToggleVectors={() => {
            const next = !showVectors;
            setShowVectors(next);
            stageRef.current?.setShowVectors?.(next);
          }}
        />
      </div>
    </div>
  );
}
