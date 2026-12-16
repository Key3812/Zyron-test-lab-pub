import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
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

  return (
    <div className={`${hasPositionClass ? '' : 'relative '}overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        aria-label="3D interaktiv fizika laboratoriyasi sahnasi"
      />

      {/* Projected 3D Pin Labels */}
      {showPins && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {pins
            .filter((pin) => pin.visible)
            .map((pin) => (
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
