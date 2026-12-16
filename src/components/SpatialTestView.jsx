import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchAiTutorInsight, isGeminiConfigured } from '../services/aiGenerator.js';
import { ThreeStage } from './three/ThreeStage.jsx';
import { ConfettiBurst } from './ConfettiBurst.jsx';
import { MathText, PureTex } from './MathText.jsx';
import { QuizSummaryCard } from './QuizSummaryCard.jsx';

export function SpatialTestView({
  topicMeta,
  problems,
  quizIndex,
  quizResults,
  quizFinished,
  selectedLetter,
  selectedLetters = {},
  isGenerating,
  ecoMode,
  onSelectOption,
  onPrevQuestion,
  onNextQuestion,
  onRestart,
  onRetryMissed,
  onBackToTopics,
  onNextTopic,
  onOpenLab,
  stageControlsRef,
}) {
  const localStageRef = useRef(null);
  const stageRef = stageControlsRef || localStageRef;

  const [pendingLetter, setPendingLetter] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showVectors, setShowVectors] = useState(true);
  const [showExtraHud, setShowExtraHud] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [aiNote, setAiNote] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const prevIndexRef = useRef(quizIndex);
  const slideDir = quizIndex >= prevIndexRef.current ? 'next' : 'prev';

  useEffect(() => {
    prevIndexRef.current = quizIndex;
  }, [quizIndex]);

  const problem = problems[quizIndex] || null;
  const isAnswered = Boolean(selectedLetter);
  const isCorrect = isAnswered && selectedLetter === problem?.correctLetter;
  const answerState = !isAnswered ? 'idle' : isCorrect ? 'correct' : 'wrong';

  useEffect(() => {
    setPendingLetter(null);
    setAiNote('');
    setAiLoading(false);
  }, [quizIndex, problem?.questionHtml]);

  useEffect(() => {
    if (isCorrect) setConfettiKey((k) => k + 1);
  }, [isCorrect]);

  const handleConfirmAnswer = () => {
    if (!pendingLetter || isAnswered) return;
    onSelectOption(pendingLetter);
  };

  const handleAskAi = async () => {
    if (!problem || aiLoading) return;
    setAiLoading(true);
    try {
      const note = await fetchAiTutorInsight(problem, selectedLetter);
      setAiNote(note);
    } catch {
      setAiNote("AI ustoz bilan bog'lanishda xatolik yuz berdi.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleTogglePlay = () => {
    const next = stageRef.current?.togglePlay?.();
    if (typeof next === 'boolean') setIsPlaying(next);
  };

  return (
    <div className="relative h-[calc(100vh-3.75rem)] min-h-[620px] w-full overflow-hidden bg-[#0B0817]">
      {/* Full-bleed 3D Stage */}
      <ThreeStage
        ref={stageRef}
        problem={problem}
        answerState={answerState}
        ecoMode={ecoMode}
        onTelemetry={setTelemetry}
        className="absolute inset-0 w-full h-full"
      />

      <ConfettiBurst triggerKey={confettiKey} />

      {quizFinished ? (
        <div className="absolute inset-0 z-30 overflow-y-auto bg-[#0B0817]/85 backdrop-blur-md p-4 sm:p-6">
          <div className="min-h-full flex items-center justify-center py-2">
            <QuizSummaryCard
              results={quizResults}
              problems={problems}
              selectedLetters={selectedLetters}
              topicMeta={topicMeta}
              onRestart={onRestart}
              onRetryMissed={onRetryMissed}
              onBackToTopics={onBackToTopics}
              onNextTopic={onNextTopic}
              onOpenLab={onOpenLab}
            />
          </div>
        </div>
      ) : (
        <>
          {/* Top-right Floating Circular Pause/Play Button (matching Screenshot #1) */}
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pauza' : 'Davom ettirish'}
            className="interactive-press absolute top-5 right-6 z-20 w-11 h-11 rounded-full glass-panel border border-amber-400/25 hover:border-amber-400/60 flex items-center justify-center text-amber-100 shadow-lg"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          {/* Left Floating HUD Column: Back Button + Top Question Card + Bottom Options Card */}
          <aside className="absolute z-20 left-3 right-3 sm:right-auto sm:left-6 top-4 bottom-20 sm:w-[348px] flex flex-col justify-between gap-2.5 pointer-events-none">
            {/* Top-left Question Glass Card + Back to Mavzular button */}
            <div className="space-y-2 pointer-events-auto">
              {onBackToTopics && (
                <button
                  type="button"
                  onClick={onBackToTopics}
                  className="interactive-press glass-pill px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-200 hover:text-amber-200 hover:border-amber-400/45 inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Mavzularga qaytish</span>
                </button>
              )}
              <div
                key={`q-${quizIndex}`}
                className={`space-y-2.5 ${
                  slideDir === 'next' ? 'animate-window-next' : 'animate-window-prev'
                }`}
              >
                <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 border border-white/10 shadow-[0_0_28px_rgba(168,85,247,0.08)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-medium border border-amber-400/40 bg-amber-500/10 text-amber-200">
                    Savol {quizIndex + 1} / {problems.length || 10}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {problem?.topicId}-mavzu • {problem?.bookPage || 67}-bet
                  </span>
                </div>

                {/* Slim 10-question dot progress */}
                <div className="grid grid-cols-10 gap-1">
                  {(problems.length ? problems : Array.from({ length: 10 })).map((_, i) => {
                    const res = quizResults[i];
                    let cls = 'bg-white/10';
                    if (res) cls = res.isCorrect ? 'bg-emerald-400' : 'bg-rose-400';
                    else if (i === quizIndex) cls = 'bg-amber-400';
                    return <span key={i} className={`h-1 rounded-full ${cls}`} />;
                  })}
                </div>

                {isGenerating && !problem ? (
                  <div className="py-5 flex items-center justify-center gap-2 text-sm text-slate-300">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>Masalalar tayyorlanmoqda...</span>
                  </div>
                ) : (
                  <div className="text-sm sm:text-[15px] leading-relaxed font-medium text-crisp">
                    <MathText text={problem?.questionHtml || ''} />
                  </div>
                )}
              </div>

              {/* Optional Subtle Formula Pill right beneath question card */}
              {problem?.solutionSteps?.[0]?.tex && (
                <div className="hidden xl:inline-flex items-center gap-2 glass-panel rounded-xl px-3.5 py-2 border border-white/10 pointer-events-none">
                  <span className="text-[10px] uppercase tracking-wider text-amber-300/80">Formula:</span>
                  <PureTex tex={problem.solutionSteps[0].tex} displayMode={false} className="text-xs text-crisp" />
                </div>
              )}
              </div>
            </div>

            {/* Bottom-left Options + Verify Card */}
            <div
              key={`opt-${quizIndex}`}
              className={`glass-panel rounded-2xl p-3.5 sm:p-4 space-y-2.5 border border-white/10 overflow-y-auto max-h-[52vh] pointer-events-auto ${
                slideDir === 'next' ? 'animate-window-next' : 'animate-window-prev'
              }`}
            >
              <div className="space-y-1.5" role="group" aria-label="Javob variantlari">
                {(problem?.options || []).map((opt, idx) => {
                  const chosen = isAnswered ? selectedLetter === opt.letter : pendingLetter === opt.letter;
                  const isRightOpt = opt.letter === problem.correctLetter;

                  let rowCls = 'border-white/10 bg-white/[0.025] hover:border-amber-400/45 hover:bg-white/[0.05]';
                  let radioCls = 'border-white/25 bg-transparent';
                  if (!isAnswered && chosen) {
                    rowCls = 'border-amber-400/80 bg-amber-500/15';
                    radioCls = 'border-amber-400 bg-amber-400/30 ring-2 ring-amber-400/40';
                  } else if (isAnswered && isRightOpt) {
                    rowCls = 'border-emerald-400/80 bg-emerald-500/15';
                    radioCls = 'border-emerald-400 bg-emerald-400/30';
                  } else if (isAnswered && chosen && !isRightOpt) {
                    rowCls = 'border-rose-400/80 bg-rose-500/15 animate-wrong-shake';
                    radioCls = 'border-rose-400 bg-rose-400/30';
                  } else if (isAnswered) {
                    rowCls = 'border-white/5 bg-white/[0.01] opacity-50';
                  }

                  return (
                    <button
                      key={`${quizIndex}-${opt.letter}`}
                      type="button"
                      disabled={isAnswered || isGenerating}
                      onClick={() => setPendingLetter(opt.letter)}
                      style={{ '--sibling-index': idx + 1 }}
                      className={`stagger-option interactive-press w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${rowCls}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-3.5 h-3.5 rounded-full border shrink-0 transition-all ${radioCls}`} />
                        <span className="text-xs sm:text-[13px] font-medium text-crisp truncate">
                          <span className="font-mono text-amber-300/90 mr-1.5">{opt.letter}.</span>
                          {opt.label}
                        </span>
                      </span>

                      {isAnswered && isRightOpt && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      {isAnswered && chosen && !isRightOpt && <X className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {!isAnswered ? (
                <button
                  type="button"
                  disabled={!pendingLetter || isGenerating}
                  onClick={handleConfirmAnswer}
                  className="interactive-press copper-cta w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-45"
                >
                  Javobni tekshirish
                </button>
              ) : (
                <div className="space-y-2.5 animate-card-enter pt-1">
                  <div
                    className={`rounded-xl p-2.5 text-xs font-medium border ${
                      isCorrect
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {isCorrect
                      ? `Barakalla! To‘g‘ri javob (${problem.correctLetter}).`
                      : `Noto‘g‘ri. To‘g‘ri javob: ${problem.correctLetter}.`}
                  </div>

                  <div className="space-y-1.5 border-t border-white/10 pt-2">
                    {(problem?.solutionSteps || []).map((st, idx) => (
                      <div key={idx} className="rounded-lg bg-black/50 border border-white/10 p-2">
                        <div className="text-[11px] font-semibold text-amber-300 mb-0.5">{st.title}</div>
                        <PureTex tex={st.tex} displayMode={true} className="text-xs text-crisp overflow-x-auto" />
                      </div>
                    ))}
                  </div>

                  {isGeminiConfigured() && (
                    <button
                      type="button"
                      onClick={handleAskAi}
                      disabled={aiLoading}
                      className="interactive-press w-full py-2 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-200 flex items-center justify-center gap-1.5"
                    >
                      {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>{aiNote ? 'AI izoh yangilash' : 'AI Ustoz izohi'}</span>
                    </button>
                  )}

                  {aiNote && (
                    <div className="rounded-xl border border-sky-400/30 bg-sky-950/40 p-2.5 text-xs text-sky-100 leading-relaxed">
                      <MathText text={aiNote} />
                    </div>
                  )}

                  {quizIndex + 1 >= problems.length && problems.length > 0 && (
                    <button
                      type="button"
                      onClick={onNextQuestion}
                      className="interactive-press copper-cta w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>Testni yakunlash va natijani ko‘rish</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>

          {/* Bottom-center Clean Prev / Next Pills (matching Screenshot #1) */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              disabled={quizIndex === 0}
              onClick={onPrevQuestion}
              className="interactive-press glass-pill px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-slate-200 hover:border-white/30 flex items-center gap-1.5 disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Oldingi</span>
            </button>

            <button
              type="button"
              onClick={onNextQuestion}
              className="interactive-press copper-cta px-6 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5"
            >
              <span>{quizIndex + 1 >= problems.length ? 'Yakunlash' : 'Keyingi savol'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bottom-right Compact Scene Controls Pill (Orbit/Vectors + Replay + Expand Telemetry) */}
          <div className="hidden sm:flex flex-col items-end gap-2 absolute bottom-5 right-6 z-20 pointer-events-auto">
            {showExtraHud && (
              <div className="glass-panel rounded-xl px-3 py-2 text-[11px] font-mono text-slate-200 space-y-1.5 border border-white/10 animate-card-enter">
                {telemetry?.t && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-400">Vaqt:</span>
                    <span className="text-amber-200">{telemetry.t}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <span className="text-slate-400 mr-1">Tezlik:</span>
                  {[0.5, 1, 2].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSpeed(s);
                        stageRef.current?.setSpeed?.(s);
                      }}
                      className={`px-1.5 py-0.5 rounded ${
                        speed === s ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40' : 'text-slate-400 hover:text-crisp'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="glass-panel rounded-2xl px-3 py-2 border border-white/10 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = !showVectors;
                  setShowVectors(next);
                  stageRef.current?.setShowVectors?.(next);
                }}
                title="Orbita / Vektorlarni ko‘rsatish"
                className={`p-1 rounded-lg transition-colors ${
                  showVectors ? 'text-amber-300' : 'text-slate-400 hover:text-crisp'
                }`}
              >
                <Orbit className="w-4 h-4" />
              </button>

              <span className="w-px h-4 bg-white/15" />

              <button
                type="button"
                onClick={() => {
                  stageRef.current?.replay?.();
                  setIsPlaying(true);
                }}
                title="Qayta boshlash"
                className="p-1 rounded-lg text-slate-200 hover:text-amber-300 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <span className="w-px h-4 bg-white/15" />

              <button
                type="button"
                onClick={() => setShowExtraHud((v) => !v)}
                title="Tezlik va vaqt"
                className={`p-1 rounded-lg transition-colors ${
                  showExtraHud ? 'text-amber-300' : 'text-slate-400 hover:text-crisp'
                }`}
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
