import React, { useEffect, useRef, useState } from 'react';
import { Eraser, MousePointer2, X } from 'lucide-react';
import { recognizeStroke } from '../engine/shapeRecognizer.js';
import { registerBuiltinShapes } from '../engine/builtinShapes.js';

/**
 * 2D eskiz do'kasi. Canvas'ga chizilgan kontur `recognizeStroke` orqali
 * tanlanadi va 3D sahnaga (ekran koordinatasi -> yer tebigi y=0) joylashtiriladi.
 *
 * Props:
 *   open        — ko'rinadimi
 *   onClose     — yopish
 *   sceneRef    — ConstructorScene ref (spawnFromScreen)
 *   onSpawn     — sceneRef mavjud bo'lmasa fallback callback
 */

function drawGrid(ctx, w, h) {
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  const step = 40;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

export function SketchBoardOverlay({ open, onClose, sceneRef, onSpawn }) {
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const draftRef = useRef(null);
  const [message, setMessage] = useState('');
  const [size, setSize] = useState({ w: 800, h: 500 });

  useEffect(() => {
    registerBuiltinShapes();
  }, []);

  useEffect(() => {
    if (!open) return;
    strokesRef.current = [];
    draftRef.current = null;
    setMessage('');
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      redraw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    drawGrid(ctx, size.w, size.h);

    const all = [...strokesRef.current];
    if (draftRef.current) all.push(draftRef.current);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pts of all) {
      if (pts.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    if (open) redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, open]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const p = getPoint(e);
    if (!p) return;
    draftRef.current = [p];
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const draft = draftRef.current;
    if (!draft) return;
    const p = getPoint(e);
    if (!p) return;
    const last = draft[draft.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 1.5) return;
    draft.push(p);
    redraw();
  };

  const onPointerUp = () => {
    const draft = draftRef.current;
    draftRef.current = null;
    if (!draft || draft.length < 2) {
      redraw();
      return;
    }
    strokesRef.current.push(draft);
    const result = recognizeStroke(draft);
    if (result) {
      setMessage(`«${result.pattern}» aniqlandi — 3D ga qo'shildi.`);
      // Canvas'dagi joyni 3D yer tebigiga o'tkazish.
      const canvas = canvasRef.current;
      const rect = canvas?.getBoundingClientRect();
      const x = rect ? rect.left + draft[draft.length - 1].x : window.innerWidth / 2;
      const y = rect ? rect.top + draft[draft.length - 1].y : window.innerHeight / 2;
      if (sceneRef?.current?.spawnFromScreen) {
        sceneRef.current.spawnFromScreen(result, x, y);
      } else {
        onSpawn?.(result, null);
      }
      // Rahda faqat shu shakl bo'yi tozalanadiyuni tezish uchun hammasini tozalaymiz.
      strokesRef.current = [];
    } else {
      setMessage('Shakl aniqlanmadi. Yopiq to\'rtburchak, aylana yoki chiziq/uchburchak chizing.');
    }
    redraw();
  };

  const clear = () => {
    strokesRef.current = [];
    draftRef.current = null;
    setMessage('Eskiz tozalandi.');
    redraw();
  };

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#070B12]/95 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <MousePointer2 className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-crisp">Eskiz do'kasi — Sketch-to-3D</div>
            <div className="text-[11px] text-slate-400 truncate">
              Yopiq to'rtburchak → kub · aylana → sharik · chiziq/uchburchak → rampi
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={clear}
            className="interactive-press glass-pill px-3 py-1.5 rounded-xl text-[11px] font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1"
          >
            <Eraser className="w-3.5 h-3.5" />
            Tozalash
          </button>
          <button
            type="button"
            onClick={onClose}
            className="interactive-press glass-pill p-2 rounded-xl text-slate-200 hover:text-rose-200 hover:border-rose-400/40"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative p-3">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="w-full h-full rounded-xl touch-none cursor-crosshair border border-white/15 bg-[#0B1018]"
          style={{ width: '100%', height: '100%' }}
        />
        <div className="pointer-events-none absolute left-5 bottom-5 rounded-lg bg-black/60 border border-white/10 px-3 py-2 text-[11px] text-slate-300">
          {message || 'Chizing — qo‘shilgan shakl 3D sahna qurilma bo‘lib qo‘shiladi.'}
        </div>
      </div>
    </div>
  );
}