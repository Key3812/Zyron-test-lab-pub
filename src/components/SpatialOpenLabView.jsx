import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Circle,
  FlaskConical,
  KeyRound,
  Link2,
  Lock,
  LockOpen,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  ScanLine,
  Settings2,
  Sparkles,
  Triangle,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import AssetIcon from './AssetIcon.jsx';
import { ConstructorScene } from './three/ConstructorScene.jsx';
import { SketchBoardOverlay } from './SketchBoardOverlay.jsx';
import { ObjectInspectorPanel } from './ObjectInspectorPanel.jsx';
import { WorldSettingsBar } from './WorldSettingsBar.jsx';
import {
  addBodyToWorld,
  captureDesign,
  createConstructorWorld,
  removeBodyFromWorld,
  resetBodyInWorld,
  resetWorld,
  setWorldSettings,
  updateBodyInWorld,
} from '../engine/constructorEngine.js';
import {
  CONSTRUCTOR_ASSETS,
  SKETCH_ASSET_BY_TYPE,
  getAssetById,
  getDefaultSpawnPosition,
  getUnlockedAssets,
} from '../data/constructorAssets.js';
import { findTopicMeta } from '../data/innovaCatalog.js';
import {
  getAvailableLabAssets,
  getAssetMeta,
  getLockedPopover,
  TOTAL_TOPICS,
} from '../data/labAccess.js';

const DEFAULT_SETTINGS = { gravity: 9.81, airResistance: 0, friction: 0.25 };

function colorCss(color) {
  return `#${Number(color).toString(16).padStart(6, '0')}`;
}

function yForAsset(asset) {
  if (asset.static) return 0;
  if (asset.type === 'sphere') {
    if (asset.radius != null) return asset.radius;
    const half = asset.size?.[0] / 2;
    return half != null ? half : 0.35;
  }
  const halfY = asset.size?.[1] / 2;
  return halfY != null ? halfY : 0.5;
}

function makeSpawnAsset(asset, point) {
  const y = yForAsset(asset);
  const base = point || { x: -2.4, y: 0, z: -1.2 };
  return {
    ...asset,
    position: [base.x, y, base.z],
    rotation: [0, 0, 0],
    velocity: [0, 0, 0],
    force: [0, 0, 0],
    static: Boolean(asset.static),
  };
}

export function SpatialOpenLabView({
  lab,
  isLoading,
  ecoMode = false,
  completedTopics = [],
  isTeacher = false,
  developerUnlock = false,
  onToggleDeveloperUnlock,
  labAccess,
  onNextLab,
  onLabSolved,
  onGoToTopic,
}) {
  const sceneRef = useRef(null);
  const [world, setWorld] = useState(null);
  const [worldVersion, setWorldVersion] = useState(0);
  const [assets, setAssets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [playState, setPlayState] = useState('idle'); // idle | running | paused
  const [sketchOpen, setSketchOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [hint, setHint] = useState('');
  const [telemetry, setTelemetry] = useState(null);
  const [speed, setSpeed] = useState(1);
  // Dev/tester rejimi: o'qituvchi profiliga o'tmagan holda barcha assetlarni ochadi.
  // App darajasida developerUnlock berilgan bo'lsa u ustun bo'ladi (nav bar toggle).
  const [internalDevUnlock, setInternalDevUnlock] = useState(false);
  const devUnlockAll = Boolean(developerUnlock || internalDevUnlock);
  const toggleDevUnlock = () => {
    if (typeof onToggleDeveloperUnlock === 'function') onToggleDeveloperUnlock();
    else setInternalDevUnlock((v) => !v);
  };
  const effectiveTeacher = isTeacher || devUnlockAll;

  const topicId = lab?.topicId || 26;
  const topicMeta = useMemo(() => findTopicMeta(topicId), [topicId]);
  const availableAssets = useMemo(
    () => getAvailableLabAssets(completedTopics, effectiveTeacher),
    [completedTopics, effectiveTeacher]
  );
  const [lockedAsset, setLockedAsset] = useState(null);
  const lockedPopover = lockedAsset ? getLockedPopover(lockedAsset, completedTopics, effectiveTeacher) : null;
  const selectedAsset = assets.find((a) => a.id === selectedId) || null;
  const selectedBody = world?.bodies.find((b) => b.id === selectedId) || null;

  // Yangi mavzu/progressdan keyin yangi konstruktsiya.
  useEffect(() => {
    const unlocked = getUnlockedAssets(completedTopics, effectiveTeacher);
    const initial = unlocked.slice(0, 4).map((item, idx) => {
      const p = getDefaultSpawnPosition(idx);
      return makeSpawnAsset(item.asset, { x: p.x, y: 0, z: p.z });
    });
    const nextWorld = createConstructorWorld({
      assets: initial,
      gravity: settings.gravity,
      airResistance: settings.airResistance,
      friction: settings.friction,
    });
    setWorld(nextWorld);
    setAssets(initial);
    setSelectedId(null);
    setPlayState('idle');
    setTelemetry(null);
    setWorldVersion((v) => v + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicId, completedTopics, effectiveTeacher]);

  // Dunyo sozlamalari.
  useEffect(() => {
    if (!world) return;
    setWorldSettings(world, settings);
    setWorldVersion((v) => v + 1);
  }, [settings]);

  const pauseSimulation = () => {
    if (!world) return;
    world.playing = false;
    setPlayState('paused');
  };

  const handleInteractivePause = () => {
    if (playState === 'running') setPlayState('paused');
  };

  const handleInteractiveResume = () => {
    if (playState !== 'running') setPlayState('running');
  };

  const startSimulation = () => {
    if (!world || playState === 'running') return;
    captureDesign(world);
    world.playing = true;
    world.started = true;
    setPlayState('running');
    setHint('');
  };

  const resetSimulation = () => {
    if (!world) return;
    resetWorld(world);
    world.playing = false;
    setPlayState('idle');
    setWorldVersion((v) => v + 1);
    setHint('Konstruktsiya yig\'ilgan holatga qaytarildi (simulyatsiya to\'xtagan).');
  };

  const addAsset = (asset) => {
    if (!world) return;
    const body = addBodyToWorld(world, asset);
    setAssets((prev) => [...prev, asset]);
    if (world.playing) {
      world.playing = false;
      setPlayState('paused');
    }
    captureDesign(world);
    setWorldVersion((v) => v + 1);
    setSelectedId(body.id);
    setHint(`«${asset.name}» qo\'shildi.`);
  };

  const updateAsset = (id, patch) => {
    if (!world) return;
    const asset = assets.find((a) => a.id === id);
    if (!asset) return;
    const nextAsset = { ...asset, ...patch };
    setAssets((prev) => prev.map((a) => (a.id === id ? nextAsset : a)));
    updateBodyInWorld(world, id, patch);
    if (playState === 'running') {
      world.playing = false;
      setPlayState('paused');
    }
    captureDesign(world);
    setWorldVersion((v) => v + 1);
  };

  const deleteAsset = (id) => {
    if (!world) return;
    removeBodyFromWorld(world, id);
    setAssets((prev) => prev.filter((a) => a.id !== id));
    if (selectedId === id) setSelectedId(null);
    setWorldVersion((v) => v + 1);
    setHint('Ob\'ekt olib tashlandi.');
  };

  const resetSelectedObject = () => {
    if (!world || !selectedId) return;
    resetBodyInWorld(world, selectedId);
    if (playState === 'running') {
      world.playing = false;
      setPlayState('paused');
    }
    captureDesign(world);
    setWorldVersion((v) => v + 1);
    setHint('Tanlangan ob\'ektning boshlang\'ich holati tiklandi.');
  };

  const findSpawnPoint = () => {
    if (!world) return { x: -2.4, y: 0, z: -1.2 };
    const occupied = world.bodies.map((b) => b.position);
    for (let i = 0; i < 300; i += 1) {
      const p = getDefaultSpawnPosition(i);
      if (!occupied.some((o) => Math.hypot(o.x - p.x, o.z - p.z) > 1.35)) {
        return p;
      }
    }
    return getDefaultSpawnPosition(0);
  };

  const handleSpawn = (shape, point) => {
    const assetId = SKETCH_ASSET_BY_TYPE[shape.assetId] || shape.assetId;
    const base = getAssetById(assetId);
    if (!base) return;
    const unlock = getAssetUnlockState(base, completedTopics, effectiveTeacher);
    if (!unlock.unlocked) {
      setHint(unlock.locked?.hint || 'Bu asset yopiq. O\'qituvchi rejimi barchasini ochadi.');
      return;
    }

    let size = [...(base.size || [1, 1, 1])];
    let radius = base.radius;

    if (shape.params?.size) size = [...shape.params.size];
    if (shape.params?.radius) {
      radius = Number(shape.params.radius);
      size = [radius * 2, radius * 2, radius * 2];
    }
    if (assetId === 'ramp') {
      const length = Number(shape.params?.length) || 3;
      const angle = ((Number(shape.params?.angleDeg) || 30) * Math.PI) / 180;
      const height = Math.max(0.2, length * Math.tan(angle));
      size = [length, height, Number(shape.params?.width) || 1];
    }

    const y =
      assetId === 'ramp' || assetId === 'hydraulic'
        ? 0
        : yForAsset({ ...base, size, radius });

    const asset = {
      ...base,
      size,
      radius,
      position: point
        ? [point.x, y, point.z]
        : (() => {
            const p = findSpawnPoint();
            return [p.x, y, p.z];
          })(),
      rotation: [0, 0, 0],
      velocity: [0, 0, 0],
      force: [0, 0, 0],
      static: Boolean(base.static),
    };
    addAsset(asset);
  };

  const handleSelect = (id) => {
    setSelectedId(id);
    if (id) setHint('');
  };

  const handleSettingsChange = (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (world) {
      setWorldSettings(world, next);
      setWorldVersion((v) => v + 1);
    }
  };

  const handleSpeedChange = (value) => {
    setSpeed(value);
    sceneRef.current?.setSpeed?.(value);
  };

  const unlockedCount = availableAssets.filter((a) => a.unlocked).length;
  const busy = isLoading || !lab || !world;

  if (busy) {
    return (
      <div className="h-[calc(100vh-3.75rem)] min-h-[640px] w-full flex flex-col items-center justify-center gap-3 bg-[#0B0817] text-slate-300">
        <div className="w-8 h-8 border-2 border-amber-400/40 border-t-amber-300 rounded-full animate-spin" />
        <div className="text-sm">
          {isLoading ? 'Laboratoriya tayyorlanmoqda...' : 'Laboratoriya yuklanmoqda...'}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-3.75rem)] min-h-[680px] w-full overflow-hidden bg-[#0B0817]">
      <div className="absolute inset-0">
        <ConstructorScene
          ref={sceneRef}
          world={world}
          worldVersion={worldVersion}
          selectedId={selectedId}
          onSelect={handleSelect}
          onSpawn={handleSpawn}
          ecoMode={ecoMode}
          onTelemetry={setTelemetry}
          onPause={handleInteractivePause}
          onResume={handleInteractiveResume}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0B0817]/90 to-transparent z-10" />

      {/* Header */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-start justify-between gap-3 pointer-events-none">
        <div className="glass-panel rounded-2xl px-4 py-2.5 flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
            <FlaskConical className="w-4 h-4 text-amber-300" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-crisp leading-tight">
                Ochiq laboratoriya — fizik konstructor
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300">
                {topicId}-mavzu
              </span>
              {effectiveTeacher ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-semibold text-emerald-200">
                  {isTeacher ? "o'qituvchi • 100%" : 'dev • unlock all • 100%'}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-[10px] font-semibold text-sky-200">
                  xomashyo: {completedTopics.length}/{TOTAL_TOPICS} mavzu
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-[min(70vw,620px)]">
              {topicMeta?.title || 'Fizika mavzusi'} • protseduraly Three.js primitivlari, .glb yuklanmaydi
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setPaletteOpen((v) => !v)}
            className={`interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 ${
              paletteOpen ? 'text-slate-200 hover:border-white/30' : 'border-amber-400/60 bg-amber-500/15 text-amber-100'
            }`}
            title={paletteOpen ? 'Asset panelini yopish' : 'Asset panelini ochish'}
          >
            <Box className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{paletteOpen ? 'Yopish' : 'Assets'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSketchOpen((v) => !v)}
            className={`interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 ${
              sketchOpen ? 'border-amber-400/60 bg-amber-500/15 text-amber-100' : 'text-slate-200 hover:border-white/30'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            Eskiz
          </button>
          <button
            type="button"
            onClick={toggleDevUnlock}
            aria-pressed={devUnlockAll} disabled={isTeacher}
            className={`interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 ${
              devUnlockAll
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                : 'text-slate-200 hover:border-white/30'
            }`}
            title={
              devUnlockAll
                ? 'Dev/tester: barcha assetlar ochilgan. Bosishda yopadi.'
                : 'Dev/tester: barcha assetlar va mavzularni bitta bosish bilan ochish'
            }
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{devUnlockAll ? 'Dev: Ochiq' : 'Dev: Unlock All'}</span>
            <span className="sm:hidden">Dev</span>
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Qayta</span>
          </button>
        </div>
      </div>

      {/* Asset palette */}
      <aside
        className={`${
          paletteOpen
            ? 'absolute left-3 top-20 bottom-20 w-[250px] z-10 flex flex-col glass-panel rounded-2xl p-3'
            : 'hidden'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="text-xs font-bold text-crisp flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-amber-300" /> Assets
          </h2>
          <span className="text-[10px] font-mono text-slate-400">
            {effectiveTeacher ? '100%' : `${unlockedCount}/${CONSTRUCTOR_ASSETS.length}`}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 mt-2 pr-1">
          {availableAssets.map(({ asset, unlocked, locked, completed, total }) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => {
                if (!unlocked) {
                  setLockedAsset(asset);
                  return;
                }
                const p = findSpawnPoint();
                addAsset(makeSpawnAsset(asset, { x: p.x, y: 0, z: p.z }));
              }}
              title={unlocked ? asset.description : locked?.hint}
              className={`w-full text-left rounded-xl border px-2.5 py-2 flex items-center gap-2 transition-colors ${
                unlocked
                  ? 'border-white/10 bg-white/[0.025] hover:border-amber-400/45 hover:bg-white/[0.05]'
                  : 'border-white/5 bg-black/25 opacity-60 grayscale'
              }`}
            >
              <span className="relative w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border border-white/10" style={{ color: colorCss(asset.color), backgroundColor: `${colorCss(asset.color)}22` }}>
                <AssetIcon name={asset.icon || asset.type} className="w-4 h-4" />
                {!unlocked && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/55">
                    <Lock className="h-3.5 w-3.5 text-rose-200" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold text-crisp truncate">{asset.name}</span>
                <span className="block text-[10px] text-slate-400 truncate">
                  {unlocked ? `${asset.mass ?? 0} kg` : `${completed}/${total} topshiriq`}
                </span>
              </span>
              {unlocked ? (
                <LockOpen className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-rose-300/80 shrink-0" />
              )}
            </button>
          ))}
        </div>

        <div className="mt-2 rounded-lg bg-black/35 px-2.5 py-2 text-[10px] leading-relaxed text-slate-400">
          {effectiveTeacher
            ? 'O\'qituvchi/dev rejimida barcha assetlar ochilgan. O\'zingiz qurib, test qiling.'
            : 'Faqat topshirilgan mavzularning assetlari ochilgan. Yopiq assetning qaysi paragraf kerakligi ko\'rsatiladi.'}
        </div>
      </aside>

      {!paletteOpen && (
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="interactive-press glass-pill absolute left-3 top-1/2 z-20 flex -translate-y-1/2 items-center gap-2 rounded-xl px-3 py-2.5 text-[11px] font-semibold text-slate-200 hover:border-amber-400/50"
          title="Asset panelini ochish"
        >
          <Box className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden lg:inline">Assets</span>
        </button>
      )}

      {/* Inspector / world */}
      <aside className="absolute right-3 top-20 bottom-20 w-[370px] z-10 hidden lg:flex flex-col glass-panel rounded-2xl p-3">
        {selectedAsset && selectedBody ? (
          <div className="flex flex-col min-h-0 flex-1">
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <h2 className="text-xs font-bold text-crisp">Ob\'ekt inspectori</h2>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-[11px] text-slate-400 hover:text-crisp"
              >
                Yopish
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <ObjectInspectorPanel
                asset={selectedAsset}
                body={selectedBody}
                gravity={settings.gravity}
                onChange={(patch) => updateAsset(selectedId, patch)}
                onDelete={() => deleteAsset(selectedId)}
                onReset={resetSelectedObject}
                onFocus={() => sceneRef.current?.focusBody?.(selectedId)}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-100">
              <div className="flex items-center gap-1.5 font-bold text-amber-200 mb-1">
                <Wand2 className="w-3.5 h-3.5" /> Qanday quriladi?
              </div>
              Chap paneldagi assetni bosang yoki eskizda shakl chizing. Ob\'ektga bosib massa, tezlik, kuch, statik/dinamik holatni o\'zgartiring.
            </div>

            <WorldSettingsBar
              settings={settings}
              onChange={handleSettingsChange}
              onReset={() => setSettings(DEFAULT_SETTINGS)}
            />

            <div className="rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] leading-relaxed text-slate-400">
              <div className="font-bold text-slate-200 mb-1">Simulyatsiya</div>
              Start — qurilma ishga tushadi. Pause — to\'xtatish. Reset — yig\'mish holatiga qaytarish,
              lekin qo\'shilgan ob\'ektlar saqlanadi. Tahrirda simulyatsiya avtomatik to\'xtaydi.
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] leading-relaxed text-slate-400">
              <div className="font-bold text-slate-200 mb-1">Vektorlar va Transform</div>
              Tanlangan ob\'ekt uchun ko\'chk strelka — tezlik (moviy), sariq strelka — kuch/thrust. Ob\'ektni bosib tanlab, TransformControls bilan X/Y/Z o\'tirish cho\'tkichlari bilan sudrab o\'zgartirish mumkin; kamera drag bilan aylanadi.
            </div>
          </div>
        )}
      </aside>

      {/* Bottom dock */}
      <div className="absolute bottom-3 left-3 right-3 z-20">
        <div className="glass-panel rounded-2xl px-3 py-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startSimulation}
            disabled={playState === 'running'}
            className="interactive-press copper-cta px-3 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" />
            Start
          </button>
          <button
            type="button"
            onClick={pauseSimulation}
            disabled={playState !== 'running'}
            className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1 disabled:opacity-40"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            className="interactive-press glass-pill px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-200 hover:border-white/30 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <span className="w-px h-6 bg-white/10 mx-1" />

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            Tezlik
            <select
              value={speed}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="bg-black/50 border border-white/10 rounded-lg px-1.5 py-1 text-[11px] font-mono text-crisp focus:outline-none"
            >
              {[0.25, 0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>

          <span className="hidden sm:inline text-[11px] text-slate-400">
            {playState === 'running' ? '● ishlamoqda' : playState === 'paused' ? '‖ pauza' : '○ tayyor'}
          </span>

          <div className="ml-auto flex items-center gap-3 font-mono text-[11px] text-slate-300">
            <span>
              <span className="text-slate-400">t:</span> {telemetry?.t ?? '0.00'}s
            </span>
            <span>
              <span className="text-slate-400">E:</span> {telemetry?.E_total ?? '0.0'} J
            </span>
            <span className="hidden lg:inline text-slate-400">
              {assets.length} ob\'ekt
            </span>
          </div>
        </div>
      </div>

      {/* Hint toast */}
      {hint && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 animate-card-enter">
          <div className="glass-panel rounded-xl px-3.5 py-2 text-xs text-amber-100 border border-amber-400/35 max-w-[min(90vw,560px)] text-center">
            {hint}
          </div>
        </div>
      )}

      {/* Locked asset popover */}
      {lockedPopover && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#0B0817] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300/90">Yopiq asset</div>
                <h2 className="mt-0.5 text-sm font-bold text-crisp">{lockedPopover.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setLockedAsset(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-crisp"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-300">
              <p>
                <span className="font-bold text-amber-200">Nima? </span>
                {lockedPopover.whatUz}
              </p>
              <p>
                <span className="font-bold text-amber-200">Eksperiment: </span>
                {lockedPopover.experimentUz}
              </p>
              <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-amber-100">
                <span className="font-bold">Unlock talabi: </span>
                {lockedPopover.requirementText}
              </div>
              <p className="text-slate-400">
                Navbatdagi mavzu: <span className="text-crisp">{lockedPopover.topicTitle}</span>
                {lockedPopover.page ? ` • bet ${lockedPopover.page}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onGoToTopic?.(lockedPopover.topicId);
                setLockedAsset(null);
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-[11px] font-bold text-black hover:bg-amber-300"
            >
              Mavzuga o'tish
            </button>
          </div>
        </div>
      )}

      <SketchBoardOverlay
        open={sketchOpen}
        onClose={() => setSketchOpen(false)}
        sceneRef={sceneRef}
        onSpawn={handleSpawn}
      />
    </div>
  );
}