import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ThreeStageEngine } from './ThreeStageEngine.js';
import { PhysicsCanvasEngine } from '../physicsRenderer.js';

function isWebGLSupported() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

function estimatePinWidth(label) {
  return Math.min(280, Math.max(72, String(label ?? '').length * 6.4 + 24));
}

/**
 * Projected 3D labels can collide when two bodies are close (e.g. two carts in a
 * collision scene). This pass keeps every label inside the stage and pushes
 * overlapping labels downward, so digits/units never stack on top of each other.
 */
function layoutPins(pins, width, height) {
  if (!width || !height || pins.length === 0) return pins;
  const items = pins.map((pin) => ({
    ...pin,
    w: estimatePinWidth(pin.label),
    h: 30,
    x: Number.isFinite(pin.x) ? pin.x : width / 2,
    y: Number.isFinite(pin.y) ? pin.y : height / 2,
  }));

  for (const item of items) {
    item.x = Math.max(item.w / 2 + 6, Math.min(width - item.w / 2 - 6, item.x));
    item.y = Math.max(item.h + 6, Math.min(height - 6, item.y));
  }

  const sorted = [...items].sort((a, b) => a.y - b.y);
  for (let pass = 0; pass < 8; pass += 1) {
    let moved = false;
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        const a = sorted[i];
        const b = sorted[j];
        const aTop = a.y - a.h;
        const bTop = b.y - b.h;
        const overlapX = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
        const overlapY = Math.min(a.y, b.y) - Math.max(aTop, bTop);
        if (overlapX > 2 && overlapY > 2) {
          const shift = overlapY + 8;
          if (b.y >= a.y) b.y = Math.min(height - 6, b.y + shift);
          else a.y = Math.min(height - 6, a.y + shift);
          moved = true;
        }
      }
    }
    if (!moved) break;
  }

  return sorted.map(({ x, y, ...rest }) => ({ ...rest, x, y }));
}

/**
 * To'liq ekranli (100%) 3D fizika sahnasi.
 * Kuchsiz qurilmalarda Eco (Tejamkor) rejim va WebGL yo'q bo'lsa 2D Canvas zaxirasiga o'tadi.
 */
export const ThreeStage = React.forwardRef(function ThreeStage(
  { problem, liveSimParams, answerState, ecoMode = false, showPins = true, onTelemetry, className = 'w-full h-full' },
  ref
) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [pins, setPins] = useState([]);
  const [useFallback2D] = useState(() => !isWebGLSupported());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (useFallback2D) {
      const fallback = new PhysicsCanvasEngine(canvas, undefined, onTelemetry);
      engineRef.current = fallback;
      return () => {
        fallback.destroy();
        engineRef.current = null;
      };
    }

    const engine = new ThreeStageEngine(canvas, {
      ecoMode,
      onTelemetry,
      onPins: setPins,
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useFallback2D]);

  useEffect(() => {
    if (engineRef.current?.setEcoMode) {
      engineRef.current.setEcoMode(ecoMode);
    }
  }, [ecoMode]);

  useEffect(() => {
    if (engineRef.current && problem) {
      engineRef.current.setProblem(problem, true);
    }
  }, [problem]);

  useEffect(() => {
    if (engineRef.current && liveSimParams) {
      engineRef.current.updateLiveParams(liveSimParams);
    }
  }, [liveSimParams]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setAnswerState(answerState);
    }
  }, [answerState]);

  useImperativeHandle(ref, () => ({
    togglePlay: () => engineRef.current?.togglePlay?.(),
    replay: () => engineRef.current?.replay?.(),
    setSpeed: (s) => engineRef.current?.setSpeed?.(s),
    setShowVectors: (v) => engineRef.current?.setShowVectors?.(v),
    setZoomPercent: (z) => engineRef.current?.setZoomPercent?.(z),
  }));

  const hasPositionClass = /(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className);

  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const update = () => setStageSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visiblePins = useMemo(
    () => layoutPins(pins.filter((pin) => pin.visible), stageSize.w, stageSize.h),
    [pins, stageSize],
  );

  return (
    <div ref={stageRef} className={`${hasPositionClass ? '' : 'relative '}overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        aria-label="3D interaktiv fizika laboratoriyasi sahnasi"
      />

      {/* Projected 3D Pin Labels */}
      {showPins && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {visiblePins.map((pin) => (
            <div
              key={pin.id}
              style={{ transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)` }}
              className="absolute top-0 left-0 flex flex-col items-center"
            >
              <span
                className={`glass-pill px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                  pin.accent === 'sky' ? 'text-sky-200 border-sky-400/35' : 'text-amber-100 border-amber-400/35'
                }`}
              >
                {pin.label}
              </span>
              <span className="w-px h-5 bg-gradient-to-b from-white/70 to-transparent" />
              <span className="w-1.5 h-1.5 rounded-full bg-white shadow" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
