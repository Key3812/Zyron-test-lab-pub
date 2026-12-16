import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Axis3d,
  Circle,
  Download,
  Eraser,
  FlaskConical,
  Grid3x3,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  Move,
  PanelLeft,
  Pause,
  Pencil,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import { INNOVA_TOC } from '../data/innovaCatalog.js';
import { ThreeStage } from './three/ThreeStage.jsx';
import { PureTex } from './MathText.jsx';

const CONCEPT_CARDS = {
  orbital: [
    { title: 'Orbital tezlik', desc: "Yo'ldoshning doiraviy orbitadagi tezligi.", tex: 'v = \\sqrt{\\frac{GM}{r}}' },
    { title: 'Gravitatsiya kuchi', desc: 'Markazga intilma tortishish kuchi.', tex: 'F_g = \\frac{GMm}{r^2}' },
    { title: 'Balandlik', desc: 'Sayyora sirtidan balandlik.', tex: 'h = r - R' },
  ],
  collision: [
    { title: 'Jism impulsi', desc: 'Massa va tezlik ko‘paytmasi.', tex: '\\vec{p} = m\\vec{v}' },
    { title: 'Impuls saqlanishi', desc: 'Yopiq sistemada umumiy impuls.', tex: 'm_1\\vec{v}_1 + m_2\\vec{v}_2 = (m_1+m_2)\\vec{v}' },
  ],
  projectile: [
    { title: 'Uchish vaqti', desc: 'Havoda bo‘lish to‘liq vaqti.', tex: 't = \\frac{2 v_0 \\sin\\alpha}{g}' },
    { title: 'Eng katta balandlik', desc: 'Maksimal ko‘tarilish balandligi.', tex: 'H_{\\max} = \\frac{(v_0 \\sin\\alpha)^2}{2g}' },
  ],
};

const CHALK_COLORS = [
  { id: 'white', hex: '#F8FAFC', label: 'Oq' },
  { id: 'purple', hex: '#A855F7', label: 'Binafsha' },
  { id: 'sky', hex: '#38BDF8', label: 'Moviy' },
  { id: 'emerald', hex: '#10B981', label: 'Yashil' },
  { id: 'rose', hex: '#EF4444', label: 'Qizil' },
];

export function TeacherBoardView({
  topicMeta,
  problem,
  ecoMode,
  onSelectTopic,
  onBackToTopics,
  onSwitchToStudent,
  onOpenTeacherLab,
}) {
  const boardRef = useRef(null);
  const wrapperRef = useRef(null);
  const boardPanelRef = useRef(null);
  const stageRef = useRef(null);

  const [tool, setTool] = useState('pen'); // 'pen' | 'line' | 'dashed' | 'arrow' | 'rect' | 'circle' | 'axes' | 'eraser'
  const [color, setColor] = useState('#F8FAFC');
  const [lineWidth, setLineWidth] = useState(2.5);
  const [showGrid, setShowGrid] = useState(true);
  const [expandedBoard, setExpandedBoard] = useState(false);
  const [boardOpen, setBoardOpen] = useState(true);
  const [isFloating, setIsFloating] = useState(false);
  const [floatBox, setFloatBox] = useState({ x: 24, y: 120, w: 460, h: 480 });
  const [isPlaying, setIsPlaying] = useState(true);

  const [strokes, setStrokes] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [draft, setDraft] = useState(null);
  const [pinnedFormula, setPinnedFormula] = useState('');
  const [savedToast, setSavedToast] = useState(false);
  const [boardSize, setBoardSize] = useState({ w: 420, h: 420 });

  // Dynamic parameter inputs matching active topic physics mode
  const [paramA, setParamA] = useState(problem?.simParams?.R_km || problem?.simParams?.v0 || problem?.simParams?.m || 3390);
  const [paramB, setParamB] = useState(problem?.simParams?.h_km || problem?.simParams?.deg || problem?.simParams?.F || 400);
  const [paramC, setParamC] = useState(problem?.simParams?.mu ?? problem?.simParams?.g0 ?? 3.71);

  useEffect(() => {
    const sp = problem?.simParams || {};
    if (problem?.simType === 'orbital') {
      setParamA(sp.R_km || 3390);
      setParamB(sp.h_km || 400);
      setParamC(sp.g0 || 3.71);
    } else if (problem?.simType === 'projectile') {
      setParamA(sp.v0 || 30);
      setParamB(sp.deg || 37);
      setParamC(10);
    } else if (problem?.simType === 'circuit') {
      setParamA(sp.U || 24);
      setParamB(sp.R1 || 4);
      setParamC(sp.R2 || 6);
    } else if (problem?.simType === 'oscillation') {
      setParamA(sp.L || 4);
      setParamB(sp.g || 9.8);
      setParamC(sp.m || 2);
    } else {
      setParamA(sp.m || 5);
      setParamB(sp.F || 25);
      setParamC(sp.mu ?? 0.2);
    }
    setPinnedFormula('');
  }, [problem]);

  const paramLabels = useMemo(() => {
    if (problem?.simType === 'orbital') return ['R (km)', 'h (km)', 'g₀ (m/s²)'];
    if (problem?.simType === 'projectile') return ['v₀ (m/s)', 'α (°)', 'g (m/s²)'];
    if (problem?.simType === 'circuit') return ['U (V)', 'R₁ (Ω)', 'R₂ (Ω)'];
    if (problem?.simType === 'oscillation') return ['L (m)', 'g (m/s²)', 'm (kg)'];
    return ['m (kg)', 'F (N)', 'μ (ishq.)'];
  }, [problem?.simType]);

  const liveSimParams = useMemo(() => {
    const sp = { ...(problem?.simParams || {}) };
    if (problem?.simType === 'orbital') {
      return { ...sp, R_km: Number(paramA) || 3390, h_km: Number(paramB) || 400, g0: Number(paramC) || 3.71 };
    }
    if (problem?.simType === 'projectile') {
      return { ...sp, v0: Number(paramA) || 30, deg: Number(paramB) || 37 };
    }
    if (problem?.simType === 'circuit') {
      return { ...sp, U: Number(paramA) || 24, R1: Number(paramB) || 4, R2: Number(paramC) || 6 };
    }
    if (problem?.simType === 'oscillation') {
      return { ...sp, L: Number(paramA) || 4, g: Number(paramB) || 9.8, m: Number(paramC) || 2 };
    }
    return { ...sp, m: Number(paramA) || 5, F: Number(paramB) || 25, mu: Number(paramC) || 0.2 };
  }, [problem, paramA, paramB, paramC]);

  const cards = useMemo(() => {
    const key = problem?.simType;
    if (CONCEPT_CARDS[key]) return CONCEPT_CARDS[key];
    return (problem?.solutionSteps || []).map((st) => ({
      title: st.title,
      desc: topicMeta?.title || 'Fizik qonuniyat',
      tex: st.tex,
    }));
  }, [problem, topicMeta]);

  // Sync canvas buffer 1:1 with actual CSS box size so circles are true circles (never ovals!)
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, Math.round(entry.contentRect.width));
        const h = Math.max(120, Math.round(entry.contentRect.height));
        setBoardSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    });
    // Ensure float resize/toggle re-observes whenever boardPanel mounts or shifts mode
    ro.observe(wrapper);
    return () => ro.disconnect();
  }, [boardOpen, isFloating]);

  const startBoxDrag = (e, mode) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const panelRect = boardPanelRef.current?.getBoundingClientRect();
    const startBox = isFloating
      ? floatBox
      : panelRect
        ? {
            x: Math.max(12, Math.round(panelRect.left)),
            y: Math.max(68, Math.round(panelRect.top)),
            w: Math.max(320, Math.round(panelRect.width)),
            h: Math.max(340, Math.round(panelRect.height)),
          }
        : floatBox;

    if (!isFloating) {
      setFloatBox(startBox);
      setIsFloating(true);
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const prevSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (mode === 'move') {
        const nextX = Math.max(8, Math.min(vw - Math.min(startBox.w, vw - 16) - 8, startBox.x + dx));
        const nextY = Math.max(64, Math.min(vh - 96, startBox.y + dy));
        setFloatBox((prev) => ({ ...prev, x: Math.round(nextX), y: Math.round(nextY) }));
      } else {
        const maxW = Math.max(320, vw - startBox.x - 12);
        const maxH = Math.max(320, vh - startBox.y - 12);
        const nextW = Math.max(300, Math.min(maxW, startBox.w + dx));
        const nextH = Math.max(320, Math.min(maxH, startBox.h + dy));
        setFloatBox((prev) => ({ ...prev, w: Math.round(nextW), h: Math.round(nextH) }));
      }
    };

    const onUp = () => {
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Render crisp high-DPI whiteboard strokes & grid
  useEffect(() => {
    const canvas = boardRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(boardSize.w * dpr);
    canvas.height = Math.round(boardSize.h * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, boardSize.w, boardSize.h);

    if (showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 24; x < boardSize.w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, boardSize.h);
        ctx.stroke();
      }
      for (let y = 24; y < boardSize.h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(boardSize.w, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const renderStroke = (s) => {
      ctx.save();
      ctx.strokeStyle = s.tool === 'eraser' ? '#0C0F16' : s.color || '#F8FAFC';
      ctx.lineWidth = s.tool === 'eraser' ? 18 : s.width || 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.tool === 'dashed') ctx.setLineDash([7, 6]);

      if (s.tool === 'pen' || s.tool === 'eraser') {
        if (s.points.length < 2) {
          ctx.restore();
          return;
        }
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i += 1) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      } else if (s.tool === 'line' || s.tool === 'dashed' || s.tool === 'arrow') {
        const a = s.start;
        const b = s.end;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (s.tool === 'arrow') {
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - 11 * Math.cos(ang - 0.45), b.y - 11 * Math.sin(ang - 0.45));
          ctx.lineTo(b.x - 11 * Math.cos(ang + 0.45), b.y - 11 * Math.sin(ang + 0.45));
          ctx.closePath();
          ctx.fillStyle = s.color || '#A855F7';
          ctx.fill();
        }
      } else if (s.tool === 'rect') {
        ctx.strokeRect(s.start.x, s.start.y, s.end.x - s.start.x, s.end.y - s.start.y);
      } else if (s.tool === 'circle') {
        // True Euclidean pixel radius on 1:1 DPR-matched canvas -> always a geometric circle!
        const r = Math.hypot(s.end.x - s.start.x, s.end.y - s.start.y);
        ctx.beginPath();
        ctx.arc(s.start.x, s.start.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.tool === 'axes') {
        const a = s.start;
        const b = s.end;
        ctx.beginPath();
        ctx.moveTo(a.x, b.y);
        ctx.lineTo(a.x, a.y);
        ctx.moveTo(a.x, b.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    strokes.forEach(renderStroke);
    if (draft) renderStroke(draft);
  }, [strokes, draft, boardSize, showGrid]);

  const getPt = (e) => {
    const rect = boardRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const onPointerDown = (e) => {
    const pt = getPt(e);
    if (tool === 'pen' || tool === 'eraser') {
      setDraft({ tool, color, width: lineWidth, points: [pt] });
    } else {
      setDraft({ tool, color, width: lineWidth, start: pt, end: pt });
    }
  };

  const onPointerMove = (e) => {
    if (!draft) return;
    const pt = getPt(e);
    if (draft.tool === 'pen' || draft.tool === 'eraser') {
      setDraft((d) => ({ ...d, points: [...d.points, pt] }));
    } else {
      setDraft((d) => ({ ...d, end: pt }));
    }
  };

  const onPointerUp = () => {
    if (!draft) return;
    setStrokes((prev) => [...prev, draft]);
    setRedoStack([]);
    setDraft(null);
  };

  const handleDownloadBoard = () => {
    const canvas = boardRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `doska-mavzu-${topicMeta?.id || 26}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-[calc(100vh-3.75rem)] lg:h-[calc(100vh-3.75rem)] lg:overflow-hidden bg-[#0B0817] p-4 sm:p-6 flex flex-col gap-4 max-w-[1680px] mx-auto">
      {/* Top Subbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-400">
          {onBackToTopics && (
            <button
              type="button"
              onClick={onBackToTopics}
              className="interactive-press glass-pill px-3 py-1.5 rounded-full text-xs font-semibold text-slate-200 hover:text-amber-200 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Mavzular</span>
            </button>
          )}
          <span className="text-amber-300 font-semibold">O‘qituvchi doskasi</span>

          {onSelectTopic && (
            <select
              aria-label="Mavzuni tanlash"
              value={topicMeta?.id || 26}
              onChange={(e) => onSelectTopic(Number(e.target.value))}
              className="glass-pill px-3 py-1.5 rounded-xl text-xs text-crisp bg-[#0B0F17] border border-white/15 focus:border-amber-400/60 max-w-[260px]"
            >
              {INNOVA_TOC.map((ch) => (
                <optgroup key={ch.id} label={ch.title}>
                  {ch.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id}. {t.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBoardOpen((o) => !o)}
            className={`interactive-press px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 ${
              boardOpen
                ? 'glass-pill text-slate-200 hover:border-white/30'
                : 'copper-cta font-bold'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{boardOpen ? 'Doskani yopish' : 'Doskani ochish'}</span>
          </button>

          {boardOpen && isFloating && (
            <button
              type="button"
              onClick={() => setIsFloating(false)}
              className="interactive-press glass-pill px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-amber-200 hover:border-amber-400/50 inline-flex items-center gap-1.5"
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span>Joyiga qaytarish</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSwitchToStudent}
            className="interactive-press copper-cta px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Testni boshlash</span>
          </button>

          {onOpenTeacherLab && (
            <button
              type="button"
              onClick={onOpenTeacherLab}
              className="interactive-press glass-pill px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-amber-200 hover:border-amber-400/50 inline-flex items-center gap-1.5"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Ochiq Lab (o'qituvchi)</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadBoard}
            className="interactive-press glass-pill px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PNG yuklash</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSavedToast(true);
              setTimeout(() => setSavedToast(false), 2000);
            }}
            className="interactive-press glass-pill px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savedToast ? 'Saqlandi ✓' : 'Saqlash'}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Teacher Workbench */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left or Floating: Interactive High-DPI Doska (draggable, resizable, closable) */}
        {boardOpen && (
          <section
            ref={boardPanelRef}
            style={
              isFloating
                ? {
                    position: 'fixed',
                    left: `${floatBox.x}px`,
                    top: `${floatBox.y}px`,
                    width: `${floatBox.w}px`,
                    height: `${floatBox.h}px`,
                    zIndex: 40,
                  }
                : undefined
            }
            className={`${
              isFloating
                ? 'shadow-[0_24px_70px_rgba(0,0,0,0.85)] border-amber-400/35'
                : expandedBoard
                  ? 'lg:col-span-7'
                  : 'lg:col-span-4'
            } min-h-0 glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 relative`}
          >
            <div
              onPointerDown={(e) => startBoxDrag(e, 'move')}
              title="Sudrab yurgizish (Suzuvchi doska)"
              className="flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
            >
              <div className="flex items-center gap-2">
                <GripHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
                <h2 className="text-base font-bold text-crisp">Doska</h2>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setShowGrid((g) => !g)}
                  title="Katak setkani yoqish/o'chirish"
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1 ${
                    showGrid ? 'border-amber-400/40 bg-amber-500/15 text-amber-200' : 'border-white/10 text-slate-400'
                  }`}
                >
                  <Grid3x3 className="w-3 h-3" />
                  <span>Katak</span>
                </button>
              </div>

              <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
                {/* Chalk color swatches */}
                {CHALK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.label}
                    onClick={() => setColor(c.hex)}
                    style={{ backgroundColor: c.hex }}
                    className={`w-4 h-4 rounded-full border transition-transform ${
                      color === c.hex ? 'border-white scale-125 ring-2 ring-amber-400/50' : 'border-white/25 opacity-75'
                    }`}
                  />
                ))}

                <button
                  type="button"
                  onClick={() => {
                    if (!isFloating && boardPanelRef.current) {
                      const r = boardPanelRef.current.getBoundingClientRect();
                      setFloatBox({
                        x: Math.max(12, Math.round(r.left)),
                        y: Math.max(68, Math.round(r.top)),
                        w: Math.max(340, Math.round(r.width)),
                        h: Math.max(360, Math.round(r.height)),
                      });
                    }
                    setIsFloating((f) => !f);
                  }}
                  title={isFloating ? 'Joyiga mahkamlash' : 'Suzuvchi rejimga o‘tkazish'}
                  className={`ml-1 p-1.5 rounded-lg transition-colors ${
                    isFloating ? 'bg-amber-500/20 text-amber-300' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {isFloating ? <PanelLeft className="w-4 h-4" /> : <Move className="w-4 h-4" />}
                </button>

                {!isFloating && (
                  <button
                    type="button"
                    onClick={() => setExpandedBoard((e) => !e)}
                    title={expandedBoard ? 'Kichiklashtirish' : 'Doskani kengaytirish'}
                    className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                  >
                    {expandedBoard ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setBoardOpen(false)}
                  title="Doskani o‘chirib qo‘yish"
                  aria-label="Doskani o‘chirib qo‘yish"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

          <div
            ref={wrapperRef}
            className="relative flex-1 min-h-[320px] rounded-xl border border-white/10 bg-[#0C0F16] overflow-hidden"
          >
            <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 opacity-65 space-y-1">
              <PureTex
                tex={pinnedFormula || cards[0]?.tex || 'v = \\sqrt{GM/r}'}
                displayMode={false}
                className="text-xs text-slate-300"
              />
            </div>
            <canvas
              ref={boardRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
              className="absolute inset-0 block w-full h-full touch-none cursor-crosshair"
            />
          </div>

          {/* Drawing Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 p-1.5 rounded-xl bg-black/50 border border-white/10">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'pen', icon: Pencil, label: 'Qalam' },
                { id: 'line', icon: Minus, label: 'Chiziq' },
                { id: 'dashed', icon: MoreHorizontal, label: 'Punktir' },
                { id: 'arrow', icon: ArrowUpRight, label: 'Vektor' },
                { id: 'rect', icon: Square, label: "To'rtburchak" },
                { id: 'circle', icon: Circle, label: 'Aylana' },
                { id: 'axes', icon: Axis3d, label: "Koordinata o'qlari" },
                { id: 'eraser', icon: Eraser, label: "O'chirgich" },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => setTool(t.id)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      tool === t.id ? 'copper-cta' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              {[2, 4, 7].map((w) => (
                <button
                  key={w}
                  type="button"
                  title={`Chiziq qalinligi ${w}px`}
                  onClick={() => setLineWidth(w)}
                  className={`w-6 h-8 rounded-lg flex items-center justify-center ${
                    lineWidth === w ? 'bg-white/15 text-amber-300' : 'text-slate-400 hover:bg-white/10'
                  }`}
                >
                  <span style={{ width: w + 2, height: w + 2 }} className="rounded-full bg-current" />
                </button>
              ))}

              <span className="w-px h-5 bg-white/15 mx-0.5" />

              <button
                type="button"
                title="Ortga qaytarish"
                onClick={() => {
                  setStrokes((s) => {
                    if (!s.length) return s;
                    setRedoStack((r) => [...r, s[s.length - 1]]);
                    return s.slice(0, -1);
                  });
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10"
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="Oldinga qaytarish"
                onClick={() => {
                  setRedoStack((r) => {
                    if (!r.length) return r;
                    setStrokes((s) => [...s, r[r.length - 1]]);
                    return r.slice(0, -1);
                  });
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10"
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="Doskani tozalash"
                onClick={() => {
                  setRedoStack([]);
                  setStrokes([]);
                }}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Corner Resize Handle (drag to resize cleanly; auto-switches to floating if docked) */}
          <button
            type="button"
            aria-label="Doska hajmini o‘zgartirish"
            title="Hajmini o‘zgartirish uchun torting"
            onPointerDown={(e) => startBoxDrag(e, 'resize')}
            className="hidden sm:flex absolute right-1.5 bottom-1.5 w-6 h-6 items-center justify-center rounded-md text-slate-400 hover:text-amber-300 hover:bg-white/10 cursor-nwse-resize z-20"
          >
            <ArrowDownRight className="w-3.5 h-3.5" />
          </button>
        </section>
        )}

        {/* Center: Editable Parameter Pills + 3D Viewport */}
        <section
          className={`${
            !boardOpen || isFloating
              ? expandedBoard
                ? 'lg:col-span-12'
                : 'lg:col-span-9'
              : 'lg:col-span-5'
          } min-h-0 flex flex-col gap-3`}
        >
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: paramLabels[0], val: paramA, set: setParamA },
              { label: paramLabels[1], val: paramB, set: setParamB },
              { label: paramLabels[2], val: paramC, set: setParamC },
            ].map((item, idx) => (
              <div key={idx} className="glass-panel rounded-xl px-3.5 py-2.5">
                <label className="block text-[11px] text-slate-400">{item.label}</label>
                <input
                  type="number"
                  step="any"
                  value={item.val}
                  onChange={(e) => item.set(e.target.value)}
                  className="w-full bg-transparent text-sm font-mono font-bold text-crisp focus:outline-none mt-0.5"
                />
              </div>
            ))}
          </div>

          <div className="relative flex-1 min-h-[360px] glass-panel rounded-2xl overflow-hidden">
            <ThreeStage
              ref={stageRef}
              problem={problem}
              liveSimParams={liveSimParams}
              answerState="idle"
              ecoMode={ecoMode}
              className="absolute inset-0 w-full h-full"
            />

            <div className="absolute bottom-3 right-3 z-20 glass-panel rounded-xl px-2.5 py-1.5 border border-white/10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = stageRef.current?.togglePlay?.();
                  if (typeof next === 'boolean') setIsPlaying(next);
                }}
                title={isPlaying ? 'Pauza' : 'Davom ettirish'}
                className="p-1 text-amber-200 hover:text-amber-300"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stageRef.current?.replay?.();
                  setIsPlaying(true);
                }}
                title="Qayta boshlash"
                className="p-1 text-slate-200 hover:text-amber-300"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Right: Formula & Concept Breakdown Cards (click to pin onto Doska) */}
        {!expandedBoard && (
          <aside className="lg:col-span-3 min-h-0 lg:overflow-y-auto glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-crisp truncate">{topicMeta?.title || "Sun'iy yo'ldosh"}</h2>
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <p className="text-[11px] text-slate-400">Formulani Doskaga qo‘yish uchun ustiga bosing:</p>

            <div className="space-y-3">
              {cards.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPinnedFormula(c.tex)}
                  className="w-full text-left rounded-xl border border-white/10 hover:border-amber-400/45 bg-black/45 p-3.5 space-y-2 transition-colors"
                >
                  <div className="text-sm font-bold text-amber-300">{c.title}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{c.desc}</p>
                  <div className="pt-1 overflow-x-auto">
                    <PureTex tex={c.tex} displayMode={true} className="text-sm text-crisp" />
                  </div>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
