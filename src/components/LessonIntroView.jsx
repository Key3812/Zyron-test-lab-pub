import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Info, Pause, Play, RotateCcw } from 'lucide-react';
import { ThreeStage } from './three/ThreeStage.jsx';
import { MathText, PureTex, SymbolTex } from './MathText.jsx';
import { generateDeterministicProblem } from '../data/innovaTemplates.js';
import { getIntroParams, getLessonTheory } from '../data/lessonTheoryData.js';

export function LessonIntroView({ topicMeta, ecoMode = false, onBack, onStartPractice }) {
  const stageRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const previewProblem = useMemo(() => {
    const base = generateDeterministicProblem(topicMeta.id, 'orta');
    return {
      ...base,
      sceneVariant: topicMeta.id === 26 ? 0 : topicMeta.id % 7,
    };
  }, [topicMeta.id]);

  const theory = useMemo(() => getLessonTheory(topicMeta), [topicMeta]);
  const introParams = useMemo(
    () => getIntroParams(topicMeta, theory, previewProblem.simParams || {}),
    [topicMeta, theory, previewProblem.simParams]
  );

  const [sliderValues, setSliderValues] = useState(() =>
    Object.fromEntries(introParams.map((p) => [p.key, p.value]))
  );

  const liveSimParams = useMemo(() => {
    const merged = { ...(previewProblem.simParams || {}) };
    for (const param of introParams) {
      merged[param.simKey || param.key] = Number(sliderValues[param.key] ?? param.value);
    }
    return merged;
  }, [introParams, previewProblem.simParams, sliderValues]);

  const sliderTopicRef = useRef(topicMeta.id);
  useEffect(() => {
    if (sliderTopicRef.current === topicMeta.id) return;
    sliderTopicRef.current = topicMeta.id;
    setSliderValues(Object.fromEntries(introParams.map((p) => [p.key, p.value])));
  }, [topicMeta.id, introParams]);

  const handleTogglePlay = () => {
    const next = stageRef.current?.togglePlay?.();
    if (typeof next === 'boolean') setIsPlaying(next);
    else setIsPlaying((v) => !v);
  };

  const handleResetView = () => {
    stageRef.current?.replay?.();
    setIsPlaying(true);
  };

  return (
    <div className="relative h-[calc(100vh-3.75rem)] min-h-[640px] w-full overflow-hidden bg-[#0B0817]">
      <ThreeStage
        ref={stageRef}
        problem={previewProblem}
        liveSimParams={liveSimParams}
        answerState="idle"
        ecoMode={ecoMode}
        onTelemetry={() => {}}
        className="absolute inset-0 w-full h-full"
      />

      {/* Top gradient for readability */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0B0817]/85 to-transparent z-10" />

      {/* Header */}
      <div className="absolute top-4 left-3 right-3 z-20 flex items-start justify-between gap-3 pointer-events-none">
        <div className="glass-panel rounded-2xl px-4 py-3 max-w-[min(680px,calc(100vw-2rem))]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200">
              Nazariy kirish
            </span>
            <span className="text-slate-400">
              {topicMeta.chapterTitle} • {topicMeta.id}-mavzu • {topicMeta.page}-bet
            </span>
            {theory.source === 'auto' && (
              <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-400">
                avtomatik
              </span>
            )}
          </div>
          <h1 className="mt-1.5 text-lg sm:text-2xl font-bold leading-tight text-crisp">
            {topicMeta.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="interactive-press glass-pill h-10 w-10 rounded-full flex items-center justify-center text-slate-200 hover:text-amber-200 hover:border-amber-400/45"
          aria-label="Orqaga"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* 3D overlay controls */}
      <div className="absolute top-36 left-3 z-20 hidden md:flex flex-col gap-2 pointer-events-none">
        {introParams.map((param) => (
          <div key={param.key} className="glass-panel rounded-xl px-3.5 py-2 text-xs font-mono text-crisp">
            <span className="text-slate-400 mr-2">{param.label}:</span>
            <span className="text-amber-300 font-bold">
              {sliderValues[param.key] ?? param.value} {param.unit}
            </span>
          </div>
        ))}
        <div className="glass-pill rounded-xl px-3.5 py-2 text-[11px] leading-relaxed text-sky-200 max-w-[240px]">
          <span className="text-slate-400">Kamera:</span> drag yerda aylantirish. Rasmdagi parametrlar
          scenaga jonli ta'sir qiladi.
        </div>
      </div>

      <div className="absolute top-4 right-16 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="interactive-press glass-pill h-10 w-10 rounded-full flex items-center justify-center text-amber-100 hover:border-amber-400/50"
          aria-label={isPlaying ? 'Pauza' : 'Davom ettirish'}
          title={isPlaying ? 'Pauza' : 'Davom ettirish'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={handleResetView}
          className="interactive-press glass-pill h-10 w-10 rounded-full flex items-center justify-center text-slate-200 hover:text-amber-200"
          aria-label="Simulyatsiyani qayta boshlash"
          title="Qayta boshlash"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom hint */}
      <div className="absolute bottom-4 left-3 right-3 sm:left-6 z-20 flex items-end justify-between pointer-events-none">
        <div className="glass-pill rounded-xl px-3.5 py-2 text-[11px] text-slate-300">
          <Info className="inline w-3.5 h-3.5 mr-1.5 -mt-0.5 text-amber-300" />
          Bu bosqich faqat tushunish uchun. Testda 10 savol beriladi.
        </div>
        <div className="sm:hidden items-center gap-2 glass-pill rounded-xl px-3.5 py-2 text-[11px] font-mono text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          3D tayyor
        </div>
      </div>

      {/* Formula / theory column */}
      <aside className="absolute bottom-16 right-3 left-3 sm:left-auto sm:right-5 sm:top-24 sm:bottom-5 sm:w-[430px] z-20 flex max-h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-2xl glass-panel">
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 animate-card-enter">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
                Asosiy formula
              </div>
              <div className="mt-2 rounded-xl bg-black/55 border border-white/10 p-3 overflow-x-auto">
                <PureTex tex={theory.formula} displayMode className="text-base sm:text-lg text-crisp" />
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-200">
              {topicMeta.id}
            </span>
          </div>

          {/* Variables */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              O'zgaruvchilar va birliklar
            </div>
            <div className="grid gap-2">
              {theory.variables.map((item, idx) => (
                <div
                  key={`${item.symbol}-${idx}`}
                  className="rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2 flex items-start gap-3"
                >
                  <div className="min-w-[72px] shrink-0 rounded-lg bg-black/45 px-2 py-1 text-center">
                    <SymbolTex symbol={item.symbol} className="text-xs font-bold text-amber-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-crisp">{item.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.unit ? (
                        <span className="font-mono text-amber-200/90">{item.unit}</span>
                      ) : (
                        <span className="text-slate-500">unitsiz</span>
                      )}
                      {item.note ? <span className="ml-2 text-slate-500">{item.note}</span> : null}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Applicability */}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                <Info className="w-3.5 h-3.5" /> Qachon qo'llaniladi
              </div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-200">
                <MathText text={theory.applies} />
              </div>
            </div>
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Info className="w-3.5 h-3.5" /> Chegravlar
              </div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-200">
                <MathText text={theory.boundaries} />
              </div>
            </div>
          </div>

          {/* Quick parameter hints */}
          {introParams.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-black/35 p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Sinab ko'ring
              </div>
              {introParams.map((param) => (
                <div key={param.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300">{param.label}</span>
                    <span className="font-mono font-bold text-amber-300">
                      {sliderValues[param.key] ?? param.value} {param.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    value={sliderValues[param.key] ?? param.value}
                    onChange={(e) =>
                      setSliderValues((prev) => ({
                        ...prev,
                        [param.key]: Number(e.target.value),
                      }))
                    }
                    className="innova-slider w-full"
                    style={{
                      '--slider-progress': `${
                        ((Number(sliderValues[param.key] ?? param.value) - param.min) /
                          Math.max(1e-9, param.max - param.min)) *
                        100
                      }%`,
                    }}
                    aria-label={param.label}
                  />
                </div>
              ))}
            </div>
          )}

          </div>
        <div className="flex-none border-t border-white/10 bg-black/40 p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onBack}
              className="interactive-press glass-pill px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 hover:border-white/30 inline-flex items-center justify-center gap-1.5 sm:flex-none"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Orqaga</span>
            </button>
            <button
              type="button"
              onClick={onStartPractice}
              className="interactive-press copper-cta px-4 py-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 flex-1"
            >
              <span>Masalalarga o'tish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}