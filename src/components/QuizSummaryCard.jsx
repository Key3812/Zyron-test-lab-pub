import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  FlaskConical,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { findTopicMeta } from '../data/innovaCatalog.js';
import { fetchAiTutorInsight, isGeminiConfigured } from '../services/aiGenerator.js';
import { MathText, PureTex } from './MathText.jsx';

export function QuizSummaryCard({
  results,
  problems = [],
  selectedLetters = {},
  topicMeta,
  onRestart,
  onRetryMissed,
  onBackToTopics,
  onNextTopic,
  onOpenLab,
}) {
  const [inspectIdx, setInspectIdx] = useState(null);
  const [aiTip, setAiTip] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const total = problems.length || results.length || 10;
  const answered = results.filter(Boolean).length;
  const correct = results.filter((r) => r?.isCorrect).length;
  const unsolvedCount = Math.max(0, total - correct);
  const points = results.reduce((sum, r) => sum + (r?.pointsEarned || 0), 0);
  const pct = total ? Math.round((correct / total) * 100) : 0;

  const weakSpotReport = useMemo(() => {
    const missed = [];
    const skipped = [];
    const seenKeys = new Set();
    for (let i = 0; i < Math.max(results.length, problems.length); i += 1) {
      const r = results[i];
      const prob = problems[i];
      if (!prob || r?.isCorrect) continue;
      const step0 = prob.solutionSteps?.[0];
      const formulaKey = step0?.tex || step0?.title || `q-${i}`;
      const unique = !seenKeys.has(formulaKey);
      if (!r) {
        skipped.push({ idx: i, prob, step0, unique });
      } else {
        missed.push({ idx: i, prob, step0, unique });
      }
      seenKeys.add(formulaKey);
    }
    const sourceItems = missed.length > 0 ? missed : skipped;
    const uniqueFormulas = sourceItems.filter((item) => item.unique).slice(0, 3);
    let advice = '';
    if (missed.length === 0 && skipped.length === 0) {
      advice = "Barcha masalalar xatosiz yechildi! Ochiq Labda parametrlarni o'zgartirib, hodisani chuqurroq sinab ko'ring yoki keyingi mavzuga o'ting.";
    } else if (missed.length === 0 && skipped.length > 0) {
      advice = `Javob berilgan savollarning barchasi to‘g‘ri! ${skipped.length} ta savol belgilanmasdan qolgan — quyidagi formulalarni yoki raqamlarni bosib ko‘rib chiqishingiz mumkin.`;
    } else if (pct >= 70) {
      advice = `Asosiy tushuncha yaxshi o‘zlashtirilgan, faqat ${missed.length} ta masalada formula yoki hisobda chalg‘ish bo‘ldi. Yuqoridagi qizil raqamlar ustiga bosib qisqa yechimni ko‘zdan kechiring.`;
    } else {
      advice = `Ushbu mavzudagi ${missed.length} ta masalada asosiy formulalarni qo‘llashda xatolik uchradi. Avval Ochiq Labda kattaliklar bog‘lanishini jonli tekshirib, so‘ng testni qayta ishlang.`;
    }
    return { missed, skipped, uniqueFormulas, advice };
  }, [problems, results, pct]);

  const handleAiCoach = async () => {
    const firstTarget = weakSpotReport.missed[0] || (problems[0] ? { idx: 0, prob: problems[0] } : null);
    if (!firstTarget || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await fetchAiTutorInsight(firstTarget.prob, selectedLetters[firstTarget.idx]);
      setAiTip(res);
    } catch {
      setAiTip("AI Ustoz bilan bog'lanishda xatolik yuz berdi.");
    } finally {
      setAiLoading(false);
    }
  };

  const nextMeta = topicMeta?.id ? findTopicMeta(topicMeta.id + 1) : null;
  const rankLabel =
    pct >= 80
      ? 'Oltin Daraja • Mavzu o‘zlashtirildi!'
      : pct >= 50
        ? 'Kumush Daraja • Yaxshi natija!'
        : 'Mashq Darajasi • Qayta urinib ko‘ring!';

  const inspectedProblem = inspectIdx !== null ? problems[inspectIdx] : null;
  const inspectedResult = inspectIdx !== null ? results[inspectIdx] : null;
  const inspectedChoice = inspectIdx !== null ? selectedLetters[inspectIdx] : null;

  return (
    <section className="animate-card-enter glass-panel rounded-3xl border border-amber-400/40 bg-[#100B1E]/95 p-5 sm:p-7 max-w-2xl w-full mx-auto text-center space-y-4 shadow-2xl">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center mx-auto">
        <Award className="w-8 h-8 text-amber-400" aria-hidden="true" />
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
          {total} talik test sessiyasi yakunlandi
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-crisp mt-1">
          {topicMeta?.id}-mavzu: {rankLabel}
        </h2>
        <p className="text-sm text-slate-400 mt-1">{topicMeta?.title}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-white/10 bg-black/45 p-3">
          <div className="text-[11px] text-slate-400">Ishlandi</div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-slate-100 mt-1">
            {answered}/{total}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/45 p-3">
          <div className="text-[11px] text-slate-400">To‘g‘ri javob</div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-emerald-400 mt-1">
            {correct}/{total}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/45 p-3">
          <div className="text-[11px] text-slate-400">Aniqlik</div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-sky-400 mt-1">{pct}%</div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/45 p-3">
          <div className="text-[11px] text-slate-400">Jami ball</div>
          <div className="text-xl sm:text-2xl font-mono font-bold text-amber-300 mt-1">+{points}</div>
        </div>
      </div>

      {/* Interactive 1..10 question review strip */}
      <div className="space-y-2">
        <div className="text-[11px] text-slate-400">
          Savol tahlilini ko‘rish uchun raqam ustiga bosing:
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {Array.from({ length: total }).map((_, i) => {
            const r = results[i];
            const isSelected = inspectIdx === i;
            const ok = Boolean(r?.isCorrect);
            return (
              <button
                key={i}
                type="button"
                onClick={() => setInspectIdx(isSelected ? null : i)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                  isSelected ? 'ring-2 ring-amber-400/70 ' : ''
                }${
                  r
                    ? ok
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                {ok ? <CheckCircle2 className="w-3 h-3" /> : <Flame className="w-3 h-3 opacity-60" />}
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-variant: Zaif joylar va Tezkor Tavsiya paneli */}
      <div className="text-left rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/[0.08] via-black/45 to-sky-500/[0.06] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            {weakSpotReport.missed.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            ) : (
              <Lightbulb className="w-4 h-4 text-emerald-400" />
            )}
            <span>Zaif joylaring va Tezkor Tavsiya</span>
          </div>
          {weakSpotReport.missed.length > 0 && isGeminiConfigured() && !aiTip && (
            <button
              type="button"
              onClick={handleAiCoach}
              disabled={aiLoading}
              className="interactive-press px-2.5 py-1 rounded-lg border border-sky-400/40 bg-sky-500/15 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 inline-flex items-center gap-1"
            >
              {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              <span>AI Ustoz tavsiyasi</span>
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          {weakSpotReport.advice}
        </p>

        {weakSpotReport.uniqueFormulas.length > 0 && (
          <div className="space-y-1.5 pt-0.5">
            <div className="text-[11px] font-semibold text-slate-400">
              Takrorlash kerak bo‘lgan asosiy formulalar:
            </div>
            <div className="grid gap-2">
              {weakSpotReport.uniqueFormulas.map(({ idx, step0 }) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInspectIdx(idx)}
                  className="text-left rounded-xl border border-rose-500/25 bg-black/50 hover:border-amber-400/50 px-3 py-2 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                >
                  <div className="text-[11px] text-rose-300 font-semibold">
                    {idx + 1}-savol • {step0?.title || 'Asosiy qoida'}
                  </div>
                  {step0?.tex && (
                    <div className="overflow-x-auto max-w-full">
                      <PureTex tex={step0.tex} displayMode={false} className="text-xs text-amber-200" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {aiTip && (
          <div className="rounded-xl border border-sky-400/30 bg-sky-950/30 p-3 text-xs text-sky-100 leading-relaxed space-y-1">
            <div className="font-semibold text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Ustoz izohi:</span>
            </div>
            <MathText text={typeof aiTip === 'string' ? aiTip : aiTip.hint || aiTip.errorTip || aiTip.summary || aiTip.text || ''} />
          </div>
        )}
      </div>

      {inspectedProblem && (
        <div className="text-left rounded-2xl border border-white/10 bg-black/55 p-4 space-y-2.5 animate-card-enter">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-300 font-semibold">{inspectIdx + 1}-savol tahlili</span>
            <span className={inspectedResult?.isCorrect ? 'text-emerald-400' : 'text-rose-400'}>
              Siz: {inspectedChoice || '—'} • To‘g‘ri: {inspectedProblem.correctLetter}
            </span>
          </div>
          <div className="text-xs sm:text-sm text-crisp leading-relaxed">
            <MathText text={inspectedProblem.questionHtml || ''} />
          </div>
          {inspectedProblem.solutionSteps?.[0]?.tex && (
            <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2 overflow-x-auto">
              <PureTex tex={inspectedProblem.solutionSteps[0].tex} displayMode={false} className="text-xs text-amber-200" />
            </div>
          )}
        </div>
      )}

      {/* Next Actions */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        {onBackToTopics && (
          <button
            type="button"
            onClick={onBackToTopics}
            className="interactive-press glass-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Boshiga qaytish</span>
          </button>
        )}

        {onRetryMissed && unsolvedCount > 0 && (
          <button
            type="button"
            onClick={onRetryMissed}
            className="interactive-press glass-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-200 border-rose-400/35 hover:border-rose-400/60 inline-flex items-center gap-1.5"
          >
            <Flame className="w-4 h-4 text-rose-400" />
            <span>Qolib ketgan / Xatolarni ishlash ({unsolvedCount})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRestart}
          className="interactive-press glass-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-amber-200 hover:border-amber-400/50 inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Qayta ishlash</span>
        </button>

        {onOpenLab && (
          <button
            type="button"
            onClick={onOpenLab}
            className="interactive-press glass-pill px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-sky-200 hover:border-sky-400/50 inline-flex items-center gap-1.5"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Ochiq Lab</span>
          </button>
        )}

        {nextMeta && onNextTopic && (
          <button
            type="button"
            onClick={() => onNextTopic(nextMeta.id)}
            className="interactive-press copper-cta px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
          >
            <span>{nextMeta.id}-mavzuga o‘tish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </section>
  );
}
