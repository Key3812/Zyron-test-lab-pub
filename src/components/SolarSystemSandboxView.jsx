import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Orbit, Pause, Play, RotateCcw, Scale, Sparkles, Zap } from 'lucide-react';
import {
  SolarSystemEngine,
  SOLAR_SYSTEM_TRAIL_CAPACITY,
} from '../engine/solarSystemEngine.js';
import {
  BLACK_HOLE_MASS_EARTH,
  EARTH_MASSES_PER_SOLAR_MASS,
    EARTH_RADIUS_KM,
    PHYSICAL_RADIUS_KM,
    SOLAR_RADIUS_KM,
    STELLAR_IGNITION_MASS_EARTH,
  astrophysicalClass,
  astrophysicalClassLabel,
  bodyRadiusKm,
} from '../engine/astrophysics.js';

const DISPLAY_DISTANCE_SCALE = 2.6;
const VISUAL_RADIUS_EARTH = 0.07;
const VISUAL_RADIUS_EXPONENT = 0.376;
const ENERGY_HISTORY_LIMIT = 200;

function recordEnergySample(engine, focusBodyId, history) {
  const telemetry = engine.getTelemetry(focusBodyId);
  history.push({
    kinetic: telemetry.totalKineticEnergy,
    potential: telemetry.totalPotentialEnergy,
    total: telemetry.totalEnergy,
  });
  if (history.length > ENERGY_HISTORY_LIMIT) history.shift();
}

const LABEL_BADGE_HEIGHT = 20;
const LABEL_CONNECTOR_HEIGHT = 14;
const HABITABLE_ZONE_INNER_AU = 0.75;
const HABITABLE_ZONE_OUTER_AU = 1.5;
const CLOSE_APPROACH_DISTANCE_AU = 1e-6;
const TIME_SCALES = [
  { value: 1, label: '1 kun/s' },
  { value: 10, label: '10 kun/s' },
  { value: 50, label: '50 kun/s' },
  { value: 365, label: '1 yil/s (365 kun/s)' },
  { value: 1825, label: '5 yil/s (1825 kun/s)' },
];
const MASS_SLIDER_STEPS = 1000;
const MASS_SLIDER_MIN_EARTH = 0.01;
// 1e12 Earth masses is about 3 million M_sun: stellar-mass holes,
// intermediate-mass holes and the largest supermassive black holes.
const MASS_SLIDER_MAX_EARTH = 1_000_000_000_000;
const MIN_EDITABLE_MASS_EARTH = 0.0001;
const MAX_MANUAL_MASS_EARTH = 1_000_000_000_000;
const MAX_MANUAL_MASS_SOLAR = MAX_MANUAL_MASS_EARTH / EARTH_MASSES_PER_SOLAR_MASS;
const MIN_BLACK_HOLE_PIXEL_RADIUS = 7;
const AUTO_ZOOM_MAX_FOCUS_FRACTION = 0.45;
const AUTO_ZOOM_MAX_ORBIT_FRACTION = 0.9;
const AUTO_ZOOM_LERP_SPEED = 1.8;
const AUTO_ZOOM_USER_COOLDOWN_MS = 2000;
const AUTO_ZOOM_MAX_DISTANCE = 800;
const CHALLENGE_POINTS = 25;
const MASS_UNITS = [
  { id: 'earth', label: 'M⊕ (Yer)', symbol: 'M⊕', earthMasses: 1 },
  { id: 'jupiter', label: 'M♃ (Yupiter)', symbol: 'M♃', earthMasses: 317.8 },
  { id: 'solar', label: 'M☉ (Quyosh)', symbol: 'M☉', earthMasses: 332946 },
];
const MASS_PRESETS = [
  { label: '1 Yer', massEarth: 1 },
  { label: '1 Yupiter', massEarth: 317.8 },
  { label: '1 Quyosh', massEarth: 332946 },
  { label: '2 Quyosh', massEarth: 665892 },
  { label: 'Qora tuynuk', massEarth: BLACK_HOLE_MASS_EARTH },
  { label: 'SMBH', massEarth: 100_000_000_000 },
];
const BACKGROUND = '#0B0817';
const GRAVITY_GRID_STRENGTH = {
  'solar-system': 0.7,
  'binary-star': 2,
  'gravity-assist': 0.7,
  'three-body-chaos': 900,
  'earth-satellites': 250000,
};
const BODY_ROTATION_RATES = {
  sun: 0.22,
  mercury: 0.26,
  venus: -0.027,
  earth: 6.28,
  mars: 6.08,
  jupiter: 0.63,
  saturn: 0.58,
  uranus: -0.37,
  neptune: 0.39,
};
const PRESETS = [
  { id: 'solar-system', label: 'Quyosh tizimi' },
  { id: 'binary-star', label: 'Ikkilik yulduz' },
  { id: 'gravity-assist', label: 'Gravitatsion manyovr' },
  { id: 'three-body-chaos', label: 'Uch jism xaosi' },
  { id: 'earth-satellites', label: 'Yer yo‘ldoshlari' },
    { id: 'comets-asteroids', label: 'Galley kometasi va asteroidlar' },
    { id: 'binary-stable', label: 'Qo‘sh yulduz' },
    { id: 'elliptical-comet', label: 'Elliptik kometa' },
    { id: 'passing-star', label: 'Sarson yulduz' },
  ];
  const PRESET_FOCUS = {
    'solar-system': 'earth',
    'binary-star': 'binary-earth',
    'binary-stable': 'binary-planet',
    'gravity-assist': 'earth',
    'three-body-chaos': 'chaos-1',
    'earth-satellites': 'earth',
    'comets-asteroids': 'halley',
    'elliptical-comet': 'comet',
    'passing-star': 'earth',
  };
const SPAWN_TYPES = {
  asteroid: { name: 'Asteroid', massEarth: 1e-10, color: 0xb9a58d, radius: 0.045, isStar: false },
  comet: { name: 'Kometa', massEarth: 1e-9, color: 0x9fe7e5, radius: 0.05, isStar: false },
  star: { name: 'Yulduz', massEarth: 10000, color: 0xffc857, radius: 0.22, isStar: true },
};

function scaleDistance(radiusAU) {
  return Math.log1p(Math.max(0, radiusAU)) * DISPLAY_DISTANCE_SCALE;
}

function displayScaleFactor(xAU, yAU, zAU) {
  const radiusAU = Math.hypot(xAU, yAU, zAU);
  return radiusAU > 1e-9
    ? scaleDistance(radiusAU) / radiusAU
    : 0;
}

function setDisplayPosition(target, xAU, yAU, zAU) {
  const scale = displayScaleFactor(xAU, yAU, zAU);
  target.set(xAU * scale, yAU * scale, zAU * scale);
}

function writeDisplayPosition(target, offset, xAU, yAU, zAU) {
  const scale = displayScaleFactor(xAU, yAU, zAU);
  target[offset] = xAU * scale;
  target[offset + 1] = yAU * scale;
  target[offset + 2] = zAU * scale;
}

function unscalePosition(x, y, z) {
  const displayRadius = Math.hypot(x, y, z);
  if (displayRadius <= 1e-9) return { x: 0, y: 0, z: 0 };
  const worldScale = Math.expm1(displayRadius / DISPLAY_DISTANCE_SCALE) / displayRadius;
  return { x: x * worldScale, y: y * worldScale, z: z * worldScale };
}

function massEarthToSliderValue(massEarth) {
  const clampedMass = Math.min(
    MASS_SLIDER_MAX_EARTH,
    Math.max(MASS_SLIDER_MIN_EARTH, massEarth)
  );
  return Math.round(
    (MASS_SLIDER_STEPS * Math.log(clampedMass / MASS_SLIDER_MIN_EARTH)) /
      Math.log(MASS_SLIDER_MAX_EARTH / MASS_SLIDER_MIN_EARTH)
  );
}

function sliderValueToMassEarth(value) {
  return MASS_SLIDER_MIN_EARTH * Math.pow(
    MASS_SLIDER_MAX_EARTH / MASS_SLIDER_MIN_EARTH,
    value / MASS_SLIDER_STEPS
  );
}

function formatMassInput(massEarth, unit) {
  return String(Number((massEarth / unit.earthMasses).toPrecision(7)));
}

function formatNumber(value, digits = 3) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('uz-UZ', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
}

function formatElapsedTime(days) {
  const dayLabel = `${formatNumber(days, 1)} kun`;
  return days > 365 ? `${dayLabel} (${formatNumber(days / 365, 1)} yil)` : dayLabel;
}

function visualBodyRadius(body) {
  const bodyClass = astrophysicalClass(body);
  if (bodyClass === 'black-hole') {
    const massSolar = Math.max(body.massEarth, 1) / EARTH_MASSES_PER_SOLAR_MASS;
    // cbrt compression keeps stellar-mass and supermassive holes on screen,
    // but the radius still grows without an upper cap.
    return Math.max(0.1, 0.2 * Math.cbrt(massSolar));
  }
  if (bodyClass === 'star' || bodyClass === 'red-giant') {
    const earthRadii = bodyRadiusKm(body) / EARTH_RADIUS_KM;
    return VISUAL_RADIUS_EARTH * Math.pow(Math.max(earthRadii, 1), VISUAL_RADIUS_EXPONENT);
  }
  const physicalKm = PHYSICAL_RADIUS_KM[body.id] ?? body.radiusKm;
  const earthRadii = physicalKm
    ? physicalKm / EARTH_RADIUS_KM
    : Math.max(body.radius, 1e-6);
  const scaled =
    VISUAL_RADIUS_EARTH * Math.pow(Math.max(earthRadii, 1e-6), VISUAL_RADIUS_EXPONENT);
  return Math.min(0.28, Math.max(0.025, scaled));
}

const TRUE_SCALE_EARTH_RADIUS = 0.006;

function trueScaleRadius(body) {
  return (bodyRadiusKm(body) / EARTH_RADIUS_KM) * TRUE_SCALE_EARTH_RADIUS;
}

function displayRadiusFor(body, trueScale) {
  return trueScale ? trueScaleRadius(body) : visualBodyRadius(body);
}

function mixHexColor(first, second, progress) {
  const amount = Math.max(0, Math.min(1, progress));
  const channels = [16, 8, 0].map((shift) => {
    const start = (first >> shift) & 0xff;
    const end = (second >> shift) & 0xff;
    return Math.round(start + (end - start) * amount);
  });
  return (channels[0] << 16) | (channels[1] << 8) | channels[2];
}

function stellarColor(massEarth) {
  const solarMassEarth = 332946;
  if (massEarth < solarMassEarth) {
    const progress =
      Math.log(Math.max(massEarth, STELLAR_IGNITION_MASS_EARTH) / STELLAR_IGNITION_MASS_EARTH) /
      Math.log(solarMassEarth / STELLAR_IGNITION_MASS_EARTH);
    return mixHexColor(0xff5a36, 0xffd166, progress);
  }
  const progress = Math.log(massEarth / solarMassEarth) / Math.log(3);
  return mixHexColor(0xffd166, 0xb9d8ff, progress);
}

function orbitalCenter(engine, body) {
  if (engine.presetId === 'earth-satellites') {
    return engine.bodies.find((entry) => entry.id === 'earth') || body;
  }
  if (body?.isStar) return engine.getReferenceBody(body) || body;
  return engine.bodies.find((entry) => entry.isStar) || engine.getReferenceBody(body) || engine.bodies[0];
}

function latestSweptAreaAU2(engine, bodyId) {
  const body = engine.bodies.find((entry) => entry.id === bodyId);
  if (!body) return 0;
  const center = orbitalCenter(engine, body);
  if (!center || center === body) return 0;
  const count = Math.min(body.trailCount, center.trailCount);
  if (count < 2) return 0;
  const currentBodyIndex = (body.trailHead - 1 + SOLAR_SYSTEM_TRAIL_CAPACITY) % SOLAR_SYSTEM_TRAIL_CAPACITY;
  const previousBodyIndex = (currentBodyIndex - 1 + SOLAR_SYSTEM_TRAIL_CAPACITY) % SOLAR_SYSTEM_TRAIL_CAPACITY;
  const currentCenterIndex = (center.trailHead - 1 + SOLAR_SYSTEM_TRAIL_CAPACITY) % SOLAR_SYSTEM_TRAIL_CAPACITY;
  const previousCenterIndex = (currentCenterIndex - 1 + SOLAR_SYSTEM_TRAIL_CAPACITY) % SOLAR_SYSTEM_TRAIL_CAPACITY;
  const currentBodyOffset = currentBodyIndex * 3;
  const previousBodyOffset = previousBodyIndex * 3;
  const currentCenterOffset = currentCenterIndex * 3;
  const previousCenterOffset = previousCenterIndex * 3;
  const firstX = body.trail[previousBodyOffset] - center.trail[previousCenterOffset];
  const firstY = body.trail[previousBodyOffset + 1] - center.trail[previousCenterOffset + 1];
  const firstZ = body.trail[previousBodyOffset + 2] - center.trail[previousCenterOffset + 2];
  const secondX = body.trail[currentBodyOffset] - center.trail[currentCenterOffset];
  const secondY = body.trail[currentBodyOffset + 1] - center.trail[currentCenterOffset + 1];
  const secondZ = body.trail[currentBodyOffset + 2] - center.trail[currentCenterOffset + 2];
  return 0.5 * Math.hypot(
    firstY * secondZ - firstZ * secondY,
    firstZ * secondX - firstX * secondZ,
    firstX * secondY - firstY * secondX
  );
}

function loadCompletedChallenges(storageKey) {
  try {
    const stored = window.localStorage.getItem(storageKey);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch (error) {
    console.error('Amaliy vazifalar holatini yuklab bo‘lmadi.', error);
    return [];
  }
}

function formatScientific(value) {
  if (!Number.isFinite(value)) return '—';
  return value.toExponential(3);
}

function ChallengeRow({ title, condition, completed, onStart, buttonLabel }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-2">
      <div className="min-w-0">
        <div className={completed ? 'font-semibold text-emerald-200' : 'font-semibold text-slate-200'}>
          {title}
        </div>
        <div className="mt-0.5 text-slate-500">{condition}</div>
      </div>
      <button
        type="button"
        disabled={completed}
        onClick={onStart}
        className="shrink-0 rounded-md border border-white/10 px-2 py-1 text-[9px] font-semibold text-amber-100 disabled:border-emerald-400/20 disabled:text-emerald-300"
      >
        {completed ? 'Bajarildi' : buttonLabel}
      </button>
    </div>
  );
}

function createSaturnRingGeometry(innerRadius, outerRadius) {
  const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 128, 1);
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;
  const radialSpan = Math.max(outerRadius - innerRadius, 1e-8);
  for (let index = 0; index < uvs.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const radius = Math.hypot(x, y);
    uvs.setXY(index, (radius - innerRadius) / radialSpan, 0.5);
  }
  uvs.needsUpdate = true;
  return geometry;
}

function createCanvas2D(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext('2d') };
}

function hashRandom(x, y, seed) {
  let value = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise2(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x - x0;
  const y1 = y - y0;
  const ux = x1 * x1 * (3 - 2 * x1);
  const uy = y1 * y1 * (3 - 2 * y1);
  const a = hashRandom(x0, y0, seed);
  const b = hashRandom(x0 + 1, y0, seed);
  const c = hashRandom(x0, y0 + 1, seed);
  const d = hashRandom(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uy;
}

function fbm2(x, y, seed, octaves = 4) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let normalization = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    value += smoothNoise2(x * frequency, y * frequency, seed + octave * 101) * amplitude;
    normalization += amplitude;
    amplitude *= 0.5;
    frequency *= 2.03;
  }
  return value / normalization;
}

function mixRgb(first, second, progress) {
  const amount = Math.max(0, Math.min(1, progress));
  return [
    Math.round(first[0] + (second[0] - first[0]) * amount),
    Math.round(first[1] + (second[1] - first[1]) * amount),
    Math.round(first[2] + (second[2] - first[2]) * amount),
  ];
}

function clamp255(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function drawCraters(context, width, height, count, mercury) {
  for (let index = 0; index < count; index += 1) {
    const x = hashRandom(index, 1, 7) * width;
    const y = hashRandom(index, 2, 11) * height;
    const radius = (mercury ? 3 : 4) + hashRandom(index, 3, mercury ? 17 : 19) * (mercury ? 15 : 17);
    const gradient = context.createRadialGradient(
      x - radius * 0.25,
      y - radius * 0.25,
      radius * 0.08,
      x,
      y,
      radius
    );
    gradient.addColorStop(0, 'rgba(18, 16, 20, 0.62)');
    gradient.addColorStop(0.62, 'rgba(18, 16, 20, 0.24)');
    gradient.addColorStop(0.9, 'rgba(255, 240, 220, 0.3)');
    gradient.addColorStop(1, 'rgba(255, 240, 220, 0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    if (mercury && radius > 9) {
      context.strokeStyle = 'rgba(255, 244, 225, 0.18)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(
        x + (hashRandom(index, 4, 23) - 0.5) * radius * 5,
        y - radius * 2.2
      );
      context.stroke();
    }
  }
}

function createSaturnRingTexture() {
  const width = 1024;
  const height = 16;
  const { canvas, context } = createCanvas2D(width, height);
  const image = context.createImageData(width, height);
  for (let x = 0; x < width; x += 1) {
    const u = x / (width - 1);
    let alpha = 0.92;
    let shade = 0.86 + 0.14 * Math.sin(u * 74 + 0.8) + 0.08 * Math.sin(u * 197 + 2.1);
    if (u > 0.61 && u < 0.675) alpha *= 0.12;
    if (u > 0.3 && u < 0.335) alpha *= 0.42;
    if (u > 0.79 && u < 0.815) alpha *= 0.55;
    if (u < 0.08) alpha *= 0.55;
    if (u > 0.94) alpha *= 0.72;
    shade += (hashRandom(x, 1, 31) - 0.5) * 0.12;
    const red = clamp255((214 + 34 * Math.sin(u * 41)) * shade);
    const green = clamp255((190 + 24 * Math.sin(u * 53 + 1.2)) * shade);
    const blue = clamp255((154 + 18 * Math.sin(u * 37 + 2.4)) * shade);
    for (let y = 0; y < height; y += 1) {
      const offset = (y * width + x) * 4;
      image.data[offset] = red;
      image.data[offset + 1] = green;
      image.data[offset + 2] = blue;
      image.data[offset + 3] = Math.round(255 * alpha);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createProceduralSurface(body) {
  const width = 512;
    const height = width / 2;
  const { canvas, context } = createCanvas2D(width, height);
  const image = context.createImageData(width, height);
  const data = image.data;
  const bodyClass = astrophysicalClass(body);
    const isStar = bodyClass === 'star' || bodyClass === 'red-giant';
    const isRedGiant = bodyClass === 'red-giant';
    const isGasGiant = body.id === 'jupiter' || body.id === 'saturn';
  const isEarth = body.id === 'earth';
  const isMars = body.id === 'mars';
  const isMercury = body.id === 'mercury';
  const isVenus = body.id === 'venus';
  const isUranus = body.id === 'uranus';
  const isNeptune = body.id === 'neptune';

  for (let y = 0; y < height; y += 1) {
    const latitude = (y / height) * 2 - 1;
    for (let x = 0; x < width; x += 1) {
      let color;

      if (isStar) {
              const granulation = fbm2(
                x * (isRedGiant ? 0.014 : 0.026),
                y * (isRedGiant ? 0.04 : 0.072),
                isRedGiant ? 29 : 17,
                5
              );
              const fine = fbm2(x * 0.22, y * 0.44, 43, 3);
              const spots = fbm2(x * 0.011, y * 0.028, 91, 3);
              const mix = Math.max(0, Math.min(1, granulation * 1.12 + fine * 0.32));
              color = mixRgb(
                isRedGiant ? [255, 76, 28] : [255, 108, 24],
                isRedGiant ? [255, 214, 150] : [255, 238, 168],
                mix
              );
              if (isRedGiant) {
                const shell = fbm2(x * 0.006, y * 0.014, 211, 4);
                color = mixRgb(color, [255, 246, 220], clamp01((shell - 0.55) * 1.8));
              }
              if (spots > 0.68) color = mixRgb(color, [116, 44, 22], (spots - 0.68) * 2.6);
              const hotspot = fine > 0.7 ? 1.08 : 1;
              color = [color[0] * hotspot, color[1] * hotspot, color[2] * hotspot];
            } else if (isEarth) {
        const continents =
          fbm2(x * 0.011, y * 0.023, 13, 5) +
          0.16 * fbm2(x * 0.032, y * 0.058, 29, 3);
        const iceEdge = 0.79 + 0.06 * fbm2(x * 0.018, y * 0.045, 47, 2);
        const elevation = continents - 0.55;
        if (Math.abs(latitude) > iceEdge) {
          color = mixRgb([214, 232, 240], [255, 255, 255], clamp01((Math.abs(latitude) - iceEdge) * 5));
        } else if (elevation > 0) {
          const land = clamp01(elevation * 2.4);
          const desert = fbm2(x * 0.02 + 11, y * 0.04 + 5, 71, 3);
          if (desert > 0.575 && Math.abs(latitude) > 0.22 && Math.abs(latitude) < 0.82) {
            color = mixRgb([188, 158, 104], [232, 204, 148], clamp01((desert - 0.575) * 3));
          } else if (land > 0.74) {
            color = mixRgb([74, 112, 74], [126, 106, 80], clamp01((land - 0.74) * 3));
          } else {
            color = mixRgb([42, 120, 82], [102, 164, 96], land);
          }
        } else {
          const depth = clamp01(-elevation * 2.6);
          color = mixRgb([42, 162, 184], [10, 48, 118], depth);
        }
        if (Math.abs(latitude) > 0.9) color = [246, 250, 252];
      } else if (isMars) {
        const terrain = fbm2(x * 0.019, y * 0.043, 31, 5);
        const dust = fbm2(x * 0.055, y * 0.095, 53, 3);
        color = mixRgb([142, 62, 42], [228, 138, 90], clamp01(terrain * 1.18 + dust * 0.22));
        const dark = fbm2(x * 0.011, y * 0.028, 77, 4);
        if (dark > 0.615) color = mixRgb(color, [78, 46, 40], (dark - 0.615) * 2.2);
        if (Math.abs(latitude) > 0.885) {
          color = mixRgb(color, [238, 242, 240], clamp01((Math.abs(latitude) - 0.885) * 9));
        }
      } else if (isVenus) {
        const swirl = fbm2(x * 0.011 + Math.sin(y * 0.032) * 20, y * 0.052, 61, 5);
        color = mixRgb([208, 142, 70], [255, 228, 172], clamp01(swirl * 1.22));
        const haze = fbm2(x * 0.038, y * 0.018, 83, 3);
        color = mixRgb(color, [255, 246, 214], clamp01((haze - 0.55) * 1.7));
      } else if (isGasGiant) {
        const warp = fbm2(x * 0.008, y * 0.017, body.id === 'jupiter' ? 101 : 131, 4);
        const bands = Math.sin((latitude * 25 + warp * 24) * Math.PI);
        const paletteIndex = bands > 0.52 ? 2 : bands > -0.18 ? 1 : 0;
        const base = body.id === 'jupiter'
          ? [[214, 188, 156], [198, 154, 108], [146, 100, 72]][paletteIndex]
          : [[232, 214, 176], [214, 188, 142], [184, 152, 108]][paletteIndex];
        color = mixRgb(base, [248, 236, 212], 0.22 + 0.18 * (1 - Math.abs(bands)));
        if (body.id === 'jupiter') {
          const dx = (x / width - 0.66) * width;
          const dy = (y / height - 0.64) * height;
          const spot = (dx * dx) / (58 * 58) + (dy * dy) / (24 * 24);
          if (spot < 1) color = mixRgb(color, [204, 88, 70], (1 - spot) * 0.82);
        } else {
          const dx = (x / width - 0.34) * width;
          const dy = (y / height - 0.42) * height;
          const storm = (dx * dx) / (34 * 34) + (dy * dy) / (12 * 12);
          if (storm < 1) color = mixRgb(color, [246, 244, 228], (1 - storm) * 0.5);
        }
      } else if (isUranus) {
        const t = clamp01(
          0.5 + latitude * 0.5 + (fbm2(x * 0.018, y * 0.038, 151, 3) - 0.5) * 0.14
        );
        color = mixRgb([158, 242, 234], [64, 188, 196], t);
      } else if (isNeptune) {
        const t = clamp01(
          0.5 + latitude * 0.5 + (fbm2(x * 0.018, y * 0.038, 173, 3) - 0.5) * 0.12
        );
        color = mixRgb([96, 196, 224], [26, 70, 188], t);
        const dx = (x / width - 0.4) * width;
        const dy = (y / height - 0.42) * height;
        const spot = (dx * dx) / (92 * 92) + (dy * dy) / (36 * 36);
        if (spot < 1) color = mixRgb(color, [18, 38, 116], (1 - spot) * 0.55);
      } else {
        const terrain = fbm2(x * 0.019, y * 0.039, 191, 4);
        color = mixRgb([118, 110, 100], [192, 180, 162], terrain);
      }

      const variation = 0.94 + fbm2(x * 0.075, y * 0.15, 211, 2) * 0.12;
      const offset = (y * width + x) * 4;
      data[offset] = clamp255(color[0] * variation);
      data[offset + 1] = clamp255(color[1] * variation);
      data[offset + 2] = clamp255(color[2] * variation);
      data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  if (isMercury) drawCraters(context, width, height, 170, true);
  if (isMars) drawCraters(context, width, height, 80, false);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpContext = bumpCanvas.getContext('2d');
  const bumpImage = bumpContext.createImageData(width, height);
  for (let index = 0; index < image.data.length; index += 4) {
    const luminance = image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114;
    bumpImage.data[index] = luminance;
    bumpImage.data[index + 1] = luminance;
    bumpImage.data[index + 2] = luminance;
    bumpImage.data[index + 3] = 255;
  }
  bumpContext.putImageData(bumpImage, 0, 0);

  const diffuse = new THREE.CanvasTexture(canvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.wrapS = THREE.RepeatWrapping;
  diffuse.wrapT = THREE.ClampToEdgeWrapping;
  diffuse.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  bump.anisotropy = 8;
  return { diffuse, bump };
}

function isWebGLSupported() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export function SolarSystemSandboxView({
  onBackToTopics,
  ecoMode = false,
  profileId = 'guest',
  onChallengeComplete,
}) {
  const engine = useMemo(() => new SolarSystemEngine(), []);
  const challengeStorageKey = `inova.solar-challenges.v2:${profileId || 'guest'}`;
  const canvas3DRef = useRef(null);
  const canvas2DRef = useRef(null);
  const labelOverlayRef = useRef(null);
  const renderControlsRef = useRef(null);
  const [webGLSupported, setWebGLSupported] = useState(isWebGLSupported);
  const useWebGL = webGLSupported && !ecoMode;
  const [isPlaying, setIsPlaying] = useState(true);
  const [timeScale, setTimeScale] = useState(engine.timeScale);
  const [showTrajectories, setShowTrajectories] = useState(true);
  const [showVectors, setShowVectors] = useState(false);
  const [showGravityGrid, setShowGravityGrid] = useState(false);
  const [showNames, setShowNames] = useState(true);
  const [showHabitableZone, setShowHabitableZone] = useState(false);
  const [showKeplerSectors, setShowKeplerSectors] = useState(false);
  const [sweptAreaAU2, setSweptAreaAU2] = useState(0);
  const [collisionsEnabled, setCollisionsEnabled] = useState(true);
  const [collisionNotice, setCollisionNotice] = useState('');
  const [collisionNoticeType, setCollisionNoticeType] = useState('collision');
  const [completedChallenges, setCompletedChallenges] = useState(
    () => new Set(loadCompletedChallenges(challengeStorageKey))
  );
  const [challengeArmed, setChallengeArmed] = useState({});
  const [challengeBaselines, setChallengeBaselines] = useState({});
  const [challengeStatus, setChallengeStatus] = useState('');
  const [focusBodyId, setFocusBodyId] = useState('earth');
  const [presetId, setPresetId] = useState('solar-system');
  const [isRealistic, setIsRealistic] = useState(true);
  const [isTrueScale, setIsTrueScale] = useState(false);
  const [gravityMultiplier, setGravityMultiplier] = useState(1);
  const [spawnMode, setSpawnMode] = useState(false);
  const [spawnType, setSpawnType] = useState('asteroid');
  const [spawnDrag, setSpawnDrag] = useState(null);
  const [bodyRevision, setBodyRevision] = useState(engine.bodyRevision);
  const [telemetry, setTelemetry] = useState(() => engine.getTelemetry('earth'));
  const [massUnitId, setMassUnitId] = useState('earth');
  const [massInputValue, setMassInputValue] = useState('1');
  const [massInputError, setMassInputError] = useState('');
  const [massInputDirty, setMassInputDirty] = useState(false);
  const lastSyncedMassFocusRef = useRef(focusBodyId);
  const selectedEngineBody = engine.bodies.find((body) => body.id === focusBodyId) || engine.bodies[0];
  const massUnit = MASS_UNITS.find((unit) => unit.id === massUnitId) || MASS_UNITS[0];
  const spawnCounterRef = useRef(0);
  const spawnStartRef = useRef(null);
  const lastCollisionNoticeIdRef = useRef(0);
  const interactionRef = useRef({});
    const energyChartRef = useRef(null);
    const energyHistoryRef = useRef([]);
    const visualOptionsRef = useRef({});
  visualOptionsRef.current = {
    showTrajectories,
    showVectors,
    focusBodyId,
    showGravityGrid,
    showNames,
    showHabitableZone,
    showKeplerSectors,
    collisionsEnabled,
        spawnPreview: spawnDrag?.preview || null,
        presetId,
        realistic: isRealistic,
        trueScale: isTrueScale,
      };
  interactionRef.current = { spawnMode, spawnType };

  useEffect(() => {
    engine.setPlaying(isPlaying);
  }, [engine, isPlaying]);

  useEffect(() => {
    engine.setTimeScale(timeScale);
  }, [engine, timeScale]);

  useEffect(() => {
    engine.setCollisionsEnabled(collisionsEnabled);
  }, [engine, collisionsEnabled]);

  useEffect(() => {
      const timer = window.setInterval(() => {
        setTelemetry(engine.getTelemetry(focusBodyId));
        if (showKeplerSectors) {
          setSweptAreaAU2(latestSweptAreaAU2(engine, focusBodyId));
        }
      }, 250);
      return () => window.clearInterval(timer);
    }, [engine, focusBodyId, showKeplerSectors]);

    useEffect(() => {
      const canvas = energyChartRef.current;
      if (!canvas) return undefined;
      const context = canvas.getContext('2d');
      if (!context) return undefined;

      const draw = () => {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;

        if (
          canvas.width !== Math.round(width * pixelRatio) ||
          canvas.height !== Math.round(height * pixelRatio)
        ) {
          canvas.width = Math.round(width * pixelRatio);
          canvas.height = Math.round(height * pixelRatio);
        }

        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        context.clearRect(0, 0, width, height);

        const data = energyHistoryRef.current;
        if (data.length < 2) {
          context.fillStyle = 'rgba(148, 163, 184, 0.55)';
          context.font = '10px "Segoe UI", sans-serif';
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText("historiya yig'ilmoqda", width / 2, height / 2);
          return;
        }

        const values = data.flatMap((entry) => [
          entry.kinetic,
          entry.potential,
          entry.total,
        ]);
        let min = Math.min(...values);
        let max = Math.max(...values);
        if (!Number.isFinite(min) || !Number.isFinite(max) || max - min < 1e-30) {
          min = -1;
          max = 1;
        }
        const padding = (max - min) * 0.08;
        min -= padding;
        max += padding;

        const xAt = (index) => (index / (data.length - 1)) * width;
        const yAt = (value) => height - ((value - min) / (max - min)) * height;

        context.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        context.lineWidth = 1;
        for (let line = 0; line <= 3; line += 1) {
          const y = (height / 3) * line;
          context.beginPath();
          context.moveTo(0, y);
          context.lineTo(width, y);
          context.stroke();
        }

        const zeroY = yAt(0);
        if (zeroY > 0 && zeroY < height) {
          context.strokeStyle = 'rgba(226, 232, 240, 0.22)';
          context.beginPath();
          context.moveTo(0, zeroY);
          context.lineTo(width, zeroY);
          context.stroke();
        }

        const drawSeries = (key, color) => {
          context.strokeStyle = color;
          context.lineWidth = 1.5;
          context.beginPath();
          data.forEach((entry, index) => {
            const x = xAt(index);
            const y = yAt(entry[key]);
            if (index === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          });
          context.stroke();
        };

        drawSeries('potential', 'rgba(251, 191, 36, 0.9)');
        drawSeries('kinetic', 'rgba(56, 189, 248, 0.9)');
        drawSeries('total', 'rgba(226, 232, 240, 0.95)');
      };

      draw();
      const timer = window.setInterval(draw, 100);
      return () => window.clearInterval(timer);
    }, []);

  useEffect(() => {
    setCompletedChallenges(new Set(loadCompletedChallenges(challengeStorageKey)));
  }, [challengeStorageKey]);

  useEffect(() => {
    const latestCollision = telemetry.collisionEvents?.[telemetry.collisionEvents.length - 1];
    if (!latestCollision || latestCollision.id <= lastCollisionNoticeIdRef.current) return;
    lastCollisionNoticeIdRef.current = latestCollision.id;
    const survivor = engine.bodies.find((body) => body.id === latestCollision.survivorBodyId);
    if (latestCollision.eventType === 'black-hole-absorption') {
      setCollisionNoticeType('black-hole');
      setCollisionNotice(
        latestCollision.absorbedClass === 'star'
          ? 'Qora tuynuk yulduzni yutib yubordi!'
          : 'Qora tuynuk sayyorani yutib yubordi!'
      );
    } else if (latestCollision.eventType === 'black-hole-merger') {
      setCollisionNoticeType('black-hole');
      setCollisionNotice('Qora tuynuklar birlashdi!');
    } else if (latestCollision.eventType === 'stellar-absorption') {
      setCollisionNoticeType('star');
      setCollisionNotice(
        survivor?.name === 'Quyosh'
          ? 'Quyosh yaqin sayyoralarni yutib yubordi!'
          : `${survivor?.name || 'Yulduz'} yaqin sayyoralarni yutib yubordi!`
      );
    } else {
      setCollisionNoticeType('collision');
      setCollisionNotice(`Jismlar to‘qnashdi va birlashdi: ${latestCollision.bodyNames.join(' + ')}`);
    }
    if (!engine.bodies.some((body) => body.id === focusBodyId)) {
      setFocusBodyId(latestCollision.survivorBodyId);
      setTelemetry(engine.getTelemetry(latestCollision.survivorBodyId));
    }
  }, [engine, focusBodyId, telemetry]);

  useEffect(() => {
    if (!collisionNotice) return undefined;
    const timer = window.setTimeout(() => setCollisionNotice(''), 3600);
    return () => window.clearTimeout(timer);
  }, [collisionNotice]);

  useEffect(() => {
    if (completedChallenges.has('circular') || !challengeArmed.circular) return;
    if (telemetry.selectedBody.eccentricity >= 0.05) return;
    const next = new Set(completedChallenges).add('circular');
    setCompletedChallenges(next);
    setChallengeArmed((current) => ({ ...current, circular: false }));
    setChallengeStatus('Doiraviy orbita vazifasi bajarildi: +25 ball.');
    try {
      window.localStorage.setItem(challengeStorageKey, JSON.stringify([...next]));
    } catch (error) {
      console.error('Amaliy vazifalar holatini saqlab bo‘lmadi.', error);
    }
    onChallengeComplete?.({ scoreDelta: CHALLENGE_POINTS, solvedDelta: 1, correctDelta: 1 });
  }, [challengeArmed.circular, challengeStorageKey, completedChallenges, onChallengeComplete, telemetry]);

  useEffect(() => {
    if (completedChallenges.has('escape') || !challengeArmed.escape) return;
    if (gravityMultiplier === 0) return;
    if (telemetry.selectedBody.orbitalEnergy < -1e-12) return;
    const next = new Set(completedChallenges).add('escape');
    setCompletedChallenges(next);
    setChallengeArmed((current) => ({ ...current, escape: false }));
    setChallengeStatus('Ikkinchi kosmik tezlik vazifasi bajarildi: +25 ball.');
    try {
      window.localStorage.setItem(challengeStorageKey, JSON.stringify([...next]));
    } catch (error) {
      console.error('Amaliy vazifalar holatini saqlab bo‘lmadi.', error);
    }
    onChallengeComplete?.({ scoreDelta: CHALLENGE_POINTS, solvedDelta: 1, correctDelta: 1 });
  }, [challengeArmed.escape, challengeStorageKey, completedChallenges, gravityMultiplier, onChallengeComplete, telemetry]);

  useEffect(() => {
    if (completedChallenges.has('gravity-assist')) return;
    const baseline = challengeBaselines.gravityAssist;
    if (!baseline || telemetry.selectedBody.id !== baseline.bodyId) return;
    if (telemetry.selectedBody.speedKmPerSecond < baseline.speedKmPerSecond * 1.2) return;
    const next = new Set(completedChallenges).add('gravity-assist');
    setCompletedChallenges(next);
    setChallengeBaselines((current) => ({ ...current, gravityAssist: null }));
    setChallengeStatus('Gravitatsion manyovr vazifasi bajarildi: +25 ball.');
    try {
      window.localStorage.setItem(challengeStorageKey, JSON.stringify([...next]));
    } catch (error) {
      console.error('Amaliy vazifalar holatini saqlab bo‘lmadi.', error);
    }
    onChallengeComplete?.({ scoreDelta: CHALLENGE_POINTS, solvedDelta: 1, correctDelta: 1 });
  }, [challengeBaselines.gravityAssist, challengeStorageKey, completedChallenges, onChallengeComplete, telemetry]);

  useEffect(() => {
    if (completedChallenges.has('newton') || !challengeArmed.newton) return;
    if (gravityMultiplier !== 0) return;
    const next = new Set(completedChallenges).add('newton');
    setCompletedChallenges(next);
    setChallengeArmed((current) => ({ ...current, newton: false }));
    setChallengeStatus('Nyutonning 1-qonuni vazifasi bajarildi: +25 ball.');
    try {
      window.localStorage.setItem(challengeStorageKey, JSON.stringify([...next]));
    } catch (error) {
      console.error('Amaliy vazifalar holatini saqlab bo‘lmadi.', error);
    }
    onChallengeComplete?.({ scoreDelta: CHALLENGE_POINTS, solvedDelta: 1, correctDelta: 1 });
  }, [challengeArmed.newton, challengeStorageKey, completedChallenges, gravityMultiplier, onChallengeComplete]);

  useEffect(() => {
    if (massInputDirty && lastSyncedMassFocusRef.current === focusBodyId) return;
    lastSyncedMassFocusRef.current = focusBodyId;
    setMassInputValue(formatMassInput(selectedEngineBody.massEarth, massUnit));
    setMassInputError('');
    setMassInputDirty(false);
  }, [bodyRevision, focusBodyId, massUnitId, massInputDirty]);

  const refreshTelemetry = (bodyId = focusBodyId) => {
    setTelemetry(engine.getTelemetry(bodyId));
  };

  const handlePresetChange = (nextPresetId) => {
    engine.loadPreset(nextPresetId);
    energyHistoryRef.current = [];
    setPresetId(nextPresetId);
    setMassInputDirty(false);
    setMassInputError('');
    const preferredFocus = PRESET_FOCUS[nextPresetId];
    setFocusBodyId(preferredFocus);
    setGravityMultiplier(1);
    setIsPlaying(true);
    setChallengeArmed({});
    setChallengeBaselines({});
    setChallengeStatus('');
    setBodyRevision(engine.bodyRevision);
    setTelemetry(engine.getTelemetry(preferredFocus));
  };

  const handleFocusChange = (bodyId) => {
    setFocusBodyId(bodyId);
    refreshTelemetry(bodyId);
  };

  const resetSimulation = () => {
    engine.reset();
    energyHistoryRef.current = [];
    setMassInputDirty(false);
    setMassInputError('');
    const resetFocus = PRESET_FOCUS[presetId];
    setIsPlaying(true);
    setGravityMultiplier(1);
    setSpawnMode(false);
    setSpawnDrag(null);
    setChallengeArmed({});
    setChallengeBaselines({});
    setChallengeStatus('');
    setFocusBodyId(resetFocus);
    setBodyRevision(engine.bodyRevision);
    setTelemetry(engine.getTelemetry(resetFocus));
  };

  const resetCameraToSun = () => {
    const centralBody = engine.bodies.find((body) => body.isStar) || engine.bodies[0];
    handleFocusChange(centralBody.id);
    const renderControls = renderControlsRef.current;
    if (!renderControls) return;

    const target = new THREE.Vector3();
    setDisplayPosition(target, centralBody.x, centralBody.y, centralBody.z);
    renderControls.controls.target.copy(target);
    renderControls.camera.position.set(target.x, target.y + 7, target.z + 9);
    renderControls.controls.update();
  };

  const handleSpawnBody = (position, velocity) => {
    const type = SPAWN_TYPES[spawnType];
    spawnCounterRef.current += 1;
    const id = `custom-${spawnCounterRef.current}`;
    const body = engine.addBody({
      id,
      name: `${type.name} ${spawnCounterRef.current}`,
      massEarth: type.massEarth,
      xAU: position.x,
      yAU: 0,
      zAU: position.z,
      vxAUPerDay: velocity.x,
      vyAUPerDay: 0,
      vzAUPerDay: velocity.z,
      radius: type.radius,
      color: type.color,
      isStar: type.isStar,
    });
    setBodyRevision(engine.bodyRevision);
    setFocusBodyId(body.id);
    setTelemetry(engine.getTelemetry(body.id));
    setSpawnDrag(null);
    setSpawnMode(false);
  };

  const createSpawnPreview = (position, velocity) => {
    const type = SPAWN_TYPES[spawnType];
    return engine.previewTrajectory({
      massEarth: type.massEarth,
      xAU: position.x,
      yAU: 0,
      zAU: position.z,
      vxAUPerDay: velocity.x,
      vyAUPerDay: 0,
      vzAUPerDay: velocity.z,
    }, 120);
  };

  const startChallenge = (challengeId) => {
    if (completedChallenges.has(challengeId)) return;
    if (challengeId === 'newton') {
      engine.setGravityMultiplier(0);
      setGravityMultiplier(0);
      setChallengeArmed((current) => ({ ...current, newton: true }));
      setChallengeStatus('Gravitatsiya nolga tushirildi; Nyutonning 1-qonuni tekshirildi.');
      refreshTelemetry();
      return;
    }
    const body = engine.bodies.find((entry) => entry.id === focusBodyId);
    if (
      !body ||
      body.isStar ||
      (engine.presetId === 'earth-satellites' && body.id === 'earth')
    ) {
      setChallengeStatus('Vazifani bajarish uchun sayyorani tanlang.');
      return;
    }

    if (challengeId === 'circular') {
      engine.setCircularOrbitVelocity(body.id);
      setChallengeArmed((current) => ({ ...current, circular: true }));
      setChallengeStatus('Eksentrisitet 0.05 dan kichik bo‘lsa, vazifa tasdiqlanadi.');
      refreshTelemetry(body.id);
      return;
    }
    if (challengeId === 'escape') {
      engine.setEscapeVelocity(body.id);
      setChallengeArmed((current) => ({ ...current, escape: true }));
      setChallengeStatus('Orbital energiya nol yoki musbat bo‘lsa, vazifa tasdiqlanadi.');
      refreshTelemetry(body.id);
      return;
    }
    if (challengeId === 'gravity-assist') {
      setIsPlaying(false);
      engine.setPlaying(false);
      setChallengeBaselines((current) => ({
        ...current,
        gravityAssist: {
          bodyId: body.id,
          speedKmPerSecond: telemetry.selectedBody.speedKmPerSecond,
        },
      }));
      setChallengeStatus('Tanlangan jismga ikki marta +10% Tezlik bering.');
      return;
    }
  };

  useEffect(() => {
    if (!useWebGL) return undefined;
    const canvas = canvas3DRef.current;
    if (!canvas) return undefined;

    let renderer;
    let controls;
    let frameId = 0;
    let resizeObserver;

    try {
      renderer = new THREE.WebGLRenderer({
              canvas,
              antialias: true,
                      alpha: false,
                      powerPreference: 'high-performance',
            });
      renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFShadowMap;
          } catch {
            setWebGLSupported(false);
            return undefined;
          }

          const scene = new THREE.Scene();
    scene.background = new THREE.Color(BACKGROUND);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
    camera.position.set(0, 7, 9);

    const ambient = new THREE.HemisphereLight(0xc9d8ff, 0x111522, 0.32);
    const sunlight = new THREE.PointLight(0xffe6a3, 900, 0, 2);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    scene.add(ambient, sunlight);

    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = visualOptionsRef.current.trueScale ? 0.35 : 3;
    controls.maxDistance = AUTO_ZOOM_MAX_DISTANCE;
    controls.target.set(0, 0, 0);
    const userInteraction = { lastAt: -Infinity };
    controls.addEventListener('start', () => {
      userInteraction.lastAt = performance.now();
    });
    controls.addEventListener('end', () => {
      userInteraction.lastAt = performance.now();
    });

    const sphereGeometry = new THREE.SphereGeometry(1, 24, 18);
    const meshById = new Map();
    const trailById = new Map();
    const arrowsById = new Map();
    const labelById = new Map();
    const pickMeshById = new Map();
    const surfaceMapsById = new Map();
        const visualSignatureById = new Map();
        const materialsById = new Map();
        const texturesById = new Map();
        const loadingTextures = new Set();
        const ringTextureState = { texture: null, loaded: false, loading: false };
        const renderedSignatureById = new Map();
        const atmosphereById = new Map();
        const glowById = new Map();
        const saturnRingsById = new Map();
        const habitableZonesById = new Map();
        const blackHoleDisksById = new Map();
        const photonRingsById = new Map();
        let lastGraphicsMode = null;
    const arrowDirection = new THREE.Vector3();
    const focusPosition = new THREE.Vector3();
    const focusDelta = new THREE.Vector3();
    const labelPosition = new THREE.Vector3();
    const labelEdgePosition = new THREE.Vector3();
    const referencePosition = new THREE.Vector3();
    const bodyColor = new THREE.Color();
    const backgroundColor = new THREE.Color(BACKGROUND);
    const trailBaseColorById = new Map();
    const shockwaves = [];
    const processedCollisionEventIds = new Set();
    const activeApproachPairs = new Set();
    const approachPairsThisFrame = new Set();
    const pickGeometry = new THREE.SphereGeometry(1, 12, 8);
    const pickMaterial = new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });

    const starfieldResources = [];
    const starLayers = [
      { count: 520, size: 0.025, opacity: 0.42 },
      { count: 220, size: 0.045, opacity: 0.58 },
      { count: 72, size: 0.075, opacity: 0.78 },
    ];
    const starColor = new THREE.Color();
    const starPalette = [0xc6dcff, 0xffffff, 0xffe3b0, 0xb8caff];
    for (let layerIndex = 0; layerIndex < starLayers.length; layerIndex += 1) {
      const layer = starLayers[layerIndex];
      const positions = new Float32Array(layer.count * 3);
      const colors = new Float32Array(layer.count * 3);
      for (let index = 0; index < layer.count; index += 1) {
        const seed = index + layerIndex * 673 + 1;
        const angle = seed * 2.399963229728653;
        const vertical = (((seed * 37) % 200) / 100) - 1;
        const horizontalRadius = Math.sqrt(1 - vertical * vertical);
        const radius = 34 + ((seed * 53) % 120) / 10;
        const offset = index * 3;
        positions[offset] = Math.cos(angle) * horizontalRadius * radius;
        positions[offset + 1] = vertical * radius;
        positions[offset + 2] = Math.sin(angle) * horizontalRadius * radius;
        starColor.set(starPalette[seed % starPalette.length]);
        colors[offset] = starColor.r;
        colors[offset + 1] = starColor.g;
        colors[offset + 2] = starColor.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const material = new THREE.PointsMaterial({
        size: layer.size,
        vertexColors: true,
        transparent: true,
        opacity: layer.opacity,
        sizeAttenuation: true,
        depthWrite: false,
      });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      scene.add(points);
      starfieldResources.push({ geometry, material });
    }
    const shockwaveGeometry = new THREE.RingGeometry(0.94, 1, 48);
    shockwaveGeometry.rotateX(Math.PI / 2);

    const gridPositions = [];
    const gridLines = 48;
    const gridSegments = 56;
    const gridExtent = 27;
    const addGridVertex = (x, z) => {
      gridPositions.push(x, 0, z);
    };
    for (let line = 0; line <= gridLines; line += 1) {
      const fixed = -gridExtent + (2 * gridExtent * line) / gridLines;
      for (let segment = 0; segment < gridSegments; segment += 1) {
        const from = -gridExtent + (2 * gridExtent * segment) / gridSegments;
        const to = -gridExtent + (2 * gridExtent * (segment + 1)) / gridSegments;
        addGridVertex(from, fixed);
        addGridVertex(to, fixed);
        addGridVertex(fixed, from);
        addGridVertex(fixed, to);
      }
    }
    let gridBodyData = new Float64Array(engine.bodies.length * 4);
    const gravityGridGeometry = new THREE.BufferGeometry();
    const gravityGridPositions = new Float32Array(gridPositions);
    const gravityGridPositionAttribute = new THREE.BufferAttribute(gravityGridPositions, 3);
    gravityGridPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    gravityGridGeometry.setAttribute('position', gravityGridPositionAttribute);
    const gravityGridMaterial = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    const gravityGrid = new THREE.LineSegments(gravityGridGeometry, gravityGridMaterial);
    gravityGrid.visible = false;
    gravityGrid.frustumCulled = false;
    scene.add(gravityGrid);

    const sectorsPerColor = 24;
    const createSectorMesh = (color) => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(sectorsPerColor * 9);
      const attribute = new THREE.BufferAttribute(positions, 3);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position', attribute);
      geometry.setDrawRange(0, 0);
      const material = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { geometry, positions, mesh, material };
    };
    const keplerSectorMeshes = [
      createSectorMesh(0x22c55e),
      createSectorMesh(0x38bdf8),
    ];
    const previewGeometry = new THREE.BufferGeometry();
    const previewPositions = new Float32Array(120 * 3);
    const previewDistances = new Float32Array(120);
    const previewPositionAttribute = new THREE.BufferAttribute(previewPositions, 3);
    previewPositionAttribute.setUsage(THREE.DynamicDrawUsage);
    const previewDistanceAttribute = new THREE.BufferAttribute(previewDistances, 1);
    previewDistanceAttribute.setUsage(THREE.DynamicDrawUsage);
    previewGeometry.setAttribute('position', previewPositionAttribute);
    previewGeometry.setAttribute('lineDistance', previewDistanceAttribute);
    previewGeometry.setDrawRange(0, 0);
    const previewMaterial = new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 0.18,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const previewLine = new THREE.Line(previewGeometry, previewMaterial);
    previewLine.frustumCulled = false;
    previewLine.visible = false;
    scene.add(previewLine);

    const createLabel = (body) => {
      const label = document.createElement('div');
      label.style.position = 'absolute';
      label.style.display = 'none';
      label.style.flexDirection = 'column';
      label.style.alignItems = 'center';
      label.style.transform = 'translateX(-50%)';
      label.style.whiteSpace = 'nowrap';
      label.style.pointerEvents = 'none';
      label.style.zIndex = '1';

      const badge = document.createElement('span');
      badge.textContent = body.name;
      badge.style.padding = '2px 7px';
      badge.style.borderRadius = '999px';
      badge.style.background = 'rgba(18, 13, 31, 0.84)';
      badge.style.border = '1px solid rgba(148, 163, 184, 0.35)';
      badge.style.color = '#f8fafc';
      badge.style.font = '600 11px/14px Segoe UI, sans-serif';

      const leader = document.createElement('span');
      leader.style.display = 'flex';
      leader.style.flexDirection = 'column';
      leader.style.alignItems = 'center';
      leader.style.height = `${LABEL_CONNECTOR_HEIGHT}px`;

      const line = document.createElement('span');
      line.style.width = '1px';
      line.style.height = '10px';
      line.style.background = 'rgba(148, 163, 184, 0.7)';

      const dot = document.createElement('span');
      dot.style.width = '3px';
      dot.style.height = '3px';
      dot.style.borderRadius = '50%';
      dot.style.background = '#cbd5e1';

      leader.append(line, dot);
      label.append(badge, leader);
      labelOverlayRef.current?.appendChild(label);
      return label;
    };

    const createReferenceLabel = (text) => {
      const label = document.createElement('span');
      label.textContent = text;
      label.style.position = 'absolute';
      label.style.display = 'none';
      label.style.transform = 'translate(-50%, -50%)';
      label.style.padding = '2px 5px';
      label.style.borderRadius = '6px';
      label.style.background = 'rgba(11, 8, 23, 0.72)';
      label.style.color = 'rgba(203, 213, 225, 0.78)';
      label.style.font = '10px/14px Segoe UI, sans-serif';
      label.style.pointerEvents = 'none';
      labelOverlayRef.current?.appendChild(label);
      return label;
    };

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const glowContext = glowCanvas.getContext('2d');
    const glowGradient = glowContext.createRadialGradient(64, 64, 7, 64, 64, 64);
    glowGradient.addColorStop(0, 'rgba(255, 246, 198, 0.88)');
    glowGradient.addColorStop(0.18, 'rgba(255, 190, 90, 0.55)');
    glowGradient.addColorStop(0.55, 'rgba(255, 139, 38, 0.15)');
    glowGradient.addColorStop(1, 'rgba(255, 120, 25, 0)');
    glowContext.fillStyle = glowGradient;
    glowContext.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    glowTexture.colorSpace = THREE.SRGBColorSpace;
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffc56e,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const referenceRingResources = [];
    const referenceLabels = [];
    let activeBodyPairKeys = [];
    let previousBodyRevision = -1;
    for (const distanceAU of [1, 5, 10, 30]) {
      const radius = scaleDistance(distanceAU);
      const points = [];
      for (let index = 0; index < 160; index += 1) {
        const angle = (index / 160) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * radius, -0.035, Math.sin(angle) * radius));
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: distanceAU === 1 ? 0.16 : 0.1,
        depthWrite: false,
      });
      const ring = new THREE.LineLoop(geometry, material);
      ring.frustumCulled = false;
      scene.add(ring);
      referenceRingResources.push({ geometry, material });
      referenceLabels.push({
        position: new THREE.Vector3(radius, -0.035, 0),
        label: createReferenceLabel(`${distanceAU} AU`),
      });
    }

    const bodyVisualSignature = (body) =>
          `${body.name}|${body.color}|${body.radius}|${body.isStar}|${body.id}|${astrophysicalClass(body)}|${body.isBlackHole ? 'bh' : ''}`;

        const updateBodyMaterial = (body, mesh, bodyClass, realistic) => {
      const pair = materialsById.get(body.id);
      if (!pair) return;
      const material = realistic ? pair.realistic : pair.simple;
      if (mesh.material !== material) mesh.material = material;
      if (realistic) {
        const texture = texturesById.get(body.id);
        const hasTexture = texture instanceof THREE.Texture;
        const surface = surfaceMapsById.get(body.id);
        if (bodyClass === 'black-hole') {
          material.map = null;
          material.bumpMap = null;
          material.color.setHex(0x000000);
          material.emissive.setHex(0x000000);
          material.emissiveIntensity = 0;
        } else {
          material.map = hasTexture ? texture : surface.diffuse;
                    material.bumpMap = surface.bump;
          material.color.setHex(0xffffff);
          material.emissive.setHex(
                      bodyClass === 'star' || bodyClass === 'red-giant'
                        ? stellarColor(body.massEarth)
                        : 0x000000
                    );
                    material.emissiveIntensity =
                      bodyClass === 'star' || bodyClass === 'red-giant' ? 1.15 : 0;
                    material.roughness = bodyClass === 'star' || bodyClass === 'red-giant' ? 0.72 : 0.92;
          material.metalness = 0;
        }
      } else {
        material.color.setHex(bodyClass === 'black-hole' ? 0x000000 : body.color);
      }
      material.needsUpdate = true;
    };

    const ensureBodyTexture = (body) => {
          if (!visualOptionsRef.current.realistic) return null;
          if (texturesById.has(body.id)) return texturesById.get(body.id);
          let surface = surfaceMapsById.get(body.id);
          if (!surface) {
            surface = createProceduralSurface(body);
            surfaceMapsById.set(body.id, surface);
          }
          texturesById.set(body.id, surface.diffuse);
          return surface.diffuse;
        };

        const ensureSaturnRingTexture = () => {
          if (!visualOptionsRef.current.realistic) return null;
          if (ringTextureState.texture) return ringTextureState.texture;
          const texture = createSaturnRingTexture();
          ringTextureState.texture = texture;
          ringTextureState.loaded = true;
          return texture;
        };

        const primeTextures = () => {
          if (!visualOptionsRef.current.realistic) return;
          for (const body of engine.bodies) ensureBodyTexture(body);
          const rings = saturnRingsById.get('saturn');
          const ringTexture = ensureSaturnRingTexture();
          if (rings && ringTexture) {
            rings.realisticMaterial.map = ringTexture;
            rings.realisticMaterial.needsUpdate = true;
          }
        };

        const unloadTextures = () => {
              for (const texture of texturesById.values()) {
                if (texture instanceof THREE.Texture) texture.dispose();
              }
              texturesById.clear();
              surfaceMapsById.clear();
          if (ringTextureState.texture) ringTextureState.texture.dispose();
          ringTextureState.texture = null;
          ringTextureState.loaded = false;
          for (const mesh of meshById.values()) {
            const pair = materialsById.get(mesh.userData.bodyId);
            if (!pair) continue;
            pair.realistic.map = null;
            pair.realistic.bumpMap = null;
            pair.realistic.needsUpdate = true;
          }
          const rings = saturnRingsById.get('saturn');
          if (rings) {
            rings.realisticMaterial.map = null;
            rings.realisticMaterial.needsUpdate = true;
          }
        };

    const addBodyVisuals = (body) => {
          const maps = createProceduralSurface(body);
          const bodyClass = astrophysicalClass(body);
          const visualRadius = visualBodyRadius(body);
          surfaceMapsById.set(body.id, maps);
                    visualSignatureById.set(body.id, bodyVisualSignature(body));
                    bodyColor.set(body.color);
          trailBaseColorById.set(body.id, bodyColor.clone());
          const realisticMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: null,
            bumpMap: null,
            bumpScale: body.isStar ? 0 : 0.025,
            emissive: 0x000000,
            emissiveIntensity: 0,
            roughness: body.isStar ? 0.72 : 0.92,
            metalness: 0,
          });
          const simpleMaterial = new THREE.MeshBasicMaterial({ color: body.color });
          materialsById.set(body.id, { realistic: realisticMaterial, simple: simpleMaterial });
          const mesh = new THREE.Mesh(sphereGeometry, realisticMaterial);
          mesh.userData.bodyId = body.id;
          mesh.scale.setScalar(visualRadius);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          scene.add(mesh);
          meshById.set(body.id, mesh);
          if (!body.hideLabel) labelById.set(body.id, createLabel(body));
                    if (visualOptionsRef.current.realistic) ensureBodyTexture(body);

          const pickMesh = new THREE.Mesh(pickGeometry, pickMaterial);
          pickMesh.scale.setScalar(Math.max(visualRadius * 2.4, 0.11));
          pickMesh.userData.bodyId = body.id;
          scene.add(pickMesh);
          pickMeshById.set(body.id, pickMesh);

          if (body.id === 'earth') {
            const atmosphereMaterial = new THREE.MeshBasicMaterial({
              color: 0x55aaff,
              side: THREE.BackSide,
              transparent: true,
              opacity: 0.2,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            });
            const atmosphere = new THREE.Mesh(sphereGeometry, atmosphereMaterial);
            atmosphere.scale.setScalar(visualRadius * 1.12);
            scene.add(atmosphere);
            atmosphereById.set(body.id, atmosphere);
          }

          if (body.id === 'saturn') {
            const ringGeometry = createSaturnRingGeometry(
              body.radius * 1.32,
              body.radius * 2.42
            );
            const realisticRingMaterial = new THREE.MeshStandardMaterial({
              map: null,
              color: 0xffffff,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.96,
              roughness: 1,
              metalness: 0,
              depthWrite: false,
            });
            const simpleRingMaterial = new THREE.MeshBasicMaterial({
              color: 0xd8c18d,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.72,
              depthWrite: false,
            });
            const ringMesh = new THREE.Mesh(ringGeometry, realisticRingMaterial);
            ringMesh.rotation.x = Math.PI / 2;
            const ring = new THREE.Group();
            ring.add(ringMesh);
            ring.rotation.z = THREE.MathUtils.degToRad(26.7);
            scene.add(ring);
            saturnRingsById.set(body.id, {
              group: ring,
              mesh: ringMesh,
              realisticMaterial: realisticRingMaterial,
              simpleMaterial: simpleRingMaterial,
              geometry: ringGeometry,
            });
            if (visualOptionsRef.current.realistic) {
              const ringTexture = ensureSaturnRingTexture();
              if (ringTexture) {
                              realisticRingMaterial.map = ringTexture;
                              realisticRingMaterial.needsUpdate = true;
                            }
            }
          }

      {
        const glow = new THREE.Sprite(glowMaterial);
        glow.scale.setScalar(visualRadius * 3.2);
        glow.visible = bodyClass === 'star';
        scene.add(glow);
        glowById.set(body.id, glow);
      }

      {
        const zoneGeometry = new THREE.RingGeometry(1, 2, 96);
        const zoneMaterial = new THREE.MeshBasicMaterial({
          color: 0x22c55e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.1,
          depthWrite: false,
        });
        const zone = new THREE.Mesh(zoneGeometry, zoneMaterial);
        zone.rotation.x = Math.PI / 2;
        zone.position.y = -0.06;
        zone.visible = false;
        zone.userData.mass = Number.NaN;
        scene.add(zone);
        habitableZonesById.set(body.id, zone);
      }

      {
        const diskGeometry = new THREE.RingGeometry(1.35, 3.2, 96);
        const diskMaterial = new THREE.MeshBasicMaterial({
          color: 0xff9f43,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        });
        const disk = new THREE.Mesh(diskGeometry, diskMaterial);
        disk.rotation.x = Math.PI / 2;
        disk.rotation.z = 0.22;

        const innerGeometry = new THREE.RingGeometry(1.35, 2.15, 96);
        const innerMaterial = new THREE.MeshBasicMaterial({
          color: 0xffe2b0,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const innerDisk = new THREE.Mesh(innerGeometry, innerMaterial);
        innerDisk.rotation.x = Math.PI / 2;
        innerDisk.rotation.z = 0.22;

        const diskGroup = new THREE.Group();
        diskGroup.add(disk, innerDisk);
        diskGroup.visible = bodyClass === 'black-hole';
        scene.add(diskGroup);
        blackHoleDisksById.set(body.id, {
          group: diskGroup,
          disk,
          innerDisk,
          diskGeometry,
          diskMaterial,
          innerGeometry,
          innerMaterial,
        });

        const photonGeometry = new THREE.RingGeometry(1.08, 1.19, 80);
        const photonMaterial = new THREE.MeshBasicMaterial({
          color: 0xffe6a3,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        });
        const photonRing = new THREE.Mesh(photonGeometry, photonMaterial);
        photonRing.rotation.x = Math.PI / 2;
        photonRing.visible = bodyClass === 'black-hole';
        scene.add(photonRing);
        photonRingsById.set(body.id, photonRing);
      }

      const trailPositions = new Float32Array(SOLAR_SYSTEM_TRAIL_CAPACITY * 3);
      const trailColors = new Float32Array(SOLAR_SYSTEM_TRAIL_CAPACITY * 3);
      const trailGeometry = new THREE.BufferGeometry();
      trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeometry.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
      trailGeometry.setDrawRange(0, 0);
      const trailMaterial = new THREE.LineBasicMaterial({
        color: 0xffffff,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const trail = new THREE.Line(trailGeometry, trailMaterial);
      trail.frustumCulled = false;
      scene.add(trail);
      trailById.set(body.id, trail);

      const velocityArrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(),
        0.1,
        0x38bdf8,
        0.12,
        0.07
      );
      const accelerationArrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(),
        0.1,
        0xfbbf24,
        0.12,
        0.07
      );
      const forceArrow = new THREE.ArrowHelper(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(),
        0.1,
        0xf472b6,
        0.12,
        0.07
      );
      velocityArrow.visible = false;
      accelerationArrow.visible = false;
      forceArrow.visible = false;
      scene.add(velocityArrow, accelerationArrow, forceArrow);
      arrowsById.set(body.id, {
        velocity: velocityArrow,
        acceleration: accelerationArrow,
        force: forceArrow,
      });
    };
    const disposeBodyVisuals = (bodyId) => {
      const mesh = meshById.get(bodyId);
      if (mesh) {
              scene.remove(mesh);
              const pair = materialsById.get(bodyId);
              if (pair) {
                pair.realistic.dispose();
                pair.simple.dispose();
                materialsById.delete(bodyId);
              }
              const texture = texturesById.get(bodyId);
              if (texture instanceof THREE.Texture) {
                texture.dispose();
                texturesById.delete(bodyId);
              }
              loadingTextures.delete(bodyId);
              meshById.delete(bodyId);
            }
      const trail = trailById.get(bodyId);
      if (trail) {
        scene.remove(trail);
        trail.geometry.dispose();
        trail.material.dispose();
        trailById.delete(bodyId);
      }
      const arrows = arrowsById.get(bodyId);
      if (arrows) {
        scene.remove(arrows.velocity, arrows.acceleration, arrows.force);
        arrows.velocity.dispose();
        arrows.acceleration.dispose();
        arrows.force.dispose();
        arrowsById.delete(bodyId);
      }
      const label = labelById.get(bodyId);
      if (label) {
        label.remove();
        labelById.delete(bodyId);
      }
      const pickMesh = pickMeshById.get(bodyId);
      if (pickMesh) {
        scene.remove(pickMesh);
        pickMeshById.delete(bodyId);
      }
      const atmosphere = atmosphereById.get(bodyId);
      if (atmosphere) {
        scene.remove(atmosphere);
        atmosphere.material.dispose();
        atmosphereById.delete(bodyId);
      }
      const glow = glowById.get(bodyId);
      if (glow) {
        scene.remove(glow);
        glowById.delete(bodyId);
      }
      const rings = saturnRingsById.get(bodyId);
            if (rings) {
              scene.remove(rings.group);
              rings.geometry.dispose();
              rings.realisticMaterial.dispose();
              rings.simpleMaterial.dispose();
              saturnRingsById.delete(bodyId);
            }
      const zone = habitableZonesById.get(bodyId);
      if (zone) {
        scene.remove(zone);
        zone.geometry.dispose();
        zone.material.dispose();
        habitableZonesById.delete(bodyId);
      }
      const disks = blackHoleDisksById.get(bodyId);
      if (disks) {
        scene.remove(disks.group);
        disks.diskGeometry.dispose();
        disks.diskMaterial.dispose();
        disks.innerGeometry.dispose();
        disks.innerMaterial.dispose();
        blackHoleDisksById.delete(bodyId);
      }
      const photonRing = photonRingsById.get(bodyId);
      if (photonRing) {
        scene.remove(photonRing);
        photonRing.geometry.dispose();
        photonRing.material.dispose();
        photonRingsById.delete(bodyId);
      }
      const surfaceMaps = surfaceMapsById.get(bodyId);
      if (surfaceMaps) {
        surfaceMaps.diffuse.dispose();
        surfaceMaps.bump.dispose();
        surfaceMapsById.delete(bodyId);
      }
      visualSignatureById.delete(bodyId);
            trailBaseColorById.delete(bodyId);
            renderedSignatureById.delete(bodyId);
    };
    let visualBodyRevision = -1;

    const syncBodyVisuals = () => {
      if (visualBodyRevision === engine.bodyRevision) return;
      for (const bodyId of meshById.keys()) {
        const body = engine.bodies.find((entry) => entry.id === bodyId);
        if (!body || visualSignatureById.get(bodyId) !== bodyVisualSignature(body)) {
          disposeBodyVisuals(bodyId);
        }
      }
      for (const body of engine.bodies) {
        if (!meshById.has(body.id)) addBodyVisuals(body);
      }
      if (previousBodyRevision !== engine.bodyRevision) {
        activeBodyPairKeys = engine.bodies.map((_, firstIndex) =>
          engine.bodies.map((__, secondIndex) => `${firstIndex}:${secondIndex}`)
        );
        activeApproachPairs.clear();
        previousBodyRevision = engine.bodyRevision;
      }
      visualBodyRevision = engine.bodyRevision;
    };
    syncBodyVisuals();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    renderControlsRef.current = { camera, controls, meshById, pickMeshById };
    let previousFrame = 0;

    const renderFrame = (now) => {
      const frameSeconds = previousFrame ? (now - previousFrame) / 1000 : 0;
      previousFrame = now;
      const advancedSteps = engine.advanceFrame(frameSeconds);
      if (advancedSteps > 0) {
        recordEnergySample(
          engine,
          visualOptionsRef.current.focusBodyId,
          energyHistoryRef.current
        );
      }
      const {
              showTrajectories: drawTrajectories,
              showVectors: drawVectors,
              focusBodyId: selectedId,
              showGravityGrid: drawGravityGrid,
              showNames: drawNames,
              showHabitableZone: drawZone,
              showKeplerSectors: drawSectors,
              spawnPreview,
              presetId: activePresetId,
              realistic: drawRealistic,
              trueScale: drawTrueScale,
            } = visualOptionsRef.current;
            syncBodyVisuals();
            if (drawRealistic !== lastGraphicsMode) {
              lastGraphicsMode = drawRealistic;
              renderer.shadowMap.enabled = drawRealistic;
              sunlight.castShadow = drawRealistic;
              const pixelRatio = drawRealistic
                ? Math.min(window.devicePixelRatio || 1, 1.5)
                : 1;
              if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
              if (drawRealistic) primeTextures();
              else unloadTextures();
            }
            controls.minDistance = drawTrueScale ? 0.35 : 3;
      gravityGrid.visible = drawGravityGrid;
      let primaryStar = null;
      for (const body of engine.bodies) {
        if (
          astrophysicalClass(body) === 'star' &&
          (!primaryStar || body.mass > primaryStar.mass)
        ) {
          primaryStar = body;
        }
      }
      const lightAnchor = activePresetId === 'earth-satellites'
        ? engine.bodies.find((entry) => entry.id === 'earth')
        : primaryStar;
      sunlight.visible = Boolean(lightAnchor);

      for (const body of engine.bodies) {
              const mesh = meshById.get(body.id);
              const visualRadius = displayRadiusFor(body, drawTrueScale);
              const bodyClass = astrophysicalClass(body);
              setDisplayPosition(mesh.position, body.x, body.y, body.z);
              const cameraDistance = camera.position.distanceTo(mesh.position);
              const fovTangent = Math.tan((camera.fov * Math.PI) / 360);
              const minPixelWorldRadius =
                (MIN_BLACK_HOLE_PIXEL_RADIUS * 2 * cameraDistance * fovTangent) /
                Math.max(1, canvas.clientHeight);
              const renderedRadius = bodyClass === 'black-hole'
                ? Math.max(visualRadius, minPixelWorldRadius)
                : visualRadius;
              const materialPair = materialsById.get(body.id);
              const desiredMaterial = materialPair
                ? drawRealistic
                  ? materialPair.realistic
                  : materialPair.simple
                : mesh.material;
              if (mesh.material !== desiredMaterial) mesh.material = desiredMaterial;
              mesh.scale.setScalar(renderedRadius);
              const renderSignature = `${bodyClass}:${drawRealistic ? 'realistic' : 'simple'}:${body.massEarth}`;
              if (renderedSignatureById.get(body.id) !== renderSignature) {
                updateBodyMaterial(body, mesh, bodyClass, drawRealistic);
                renderedSignatureById.set(body.id, renderSignature);
              }
              const rotationRate = BODY_ROTATION_RATES[body.id] ?? (body.isStar ? 0.2 : 0.6);
              mesh.rotation.y = (engine.timeDays * rotationRate) % (Math.PI * 2);

              const pickMesh = pickMeshById.get(body.id);
              pickMesh.position.copy(mesh.position);
              pickMesh.scale.setScalar(Math.max(renderedRadius * 2.4, 0.11));
              const atmosphere = atmosphereById.get(body.id);
              if (atmosphere) {
                atmosphere.position.copy(mesh.position);
                atmosphere.scale.setScalar(visualRadius * 1.12);
                atmosphere.visible = drawRealistic;
              }
              const rings = saturnRingsById.get(body.id);
                            if (rings) {
                              rings.group.position.copy(mesh.position);
                              rings.group.scale.setScalar(visualRadius / Math.max(body.radius, 1e-8));
                const desiredRingMaterial = drawRealistic
                  ? rings.realisticMaterial
                  : rings.simpleMaterial;
                if (rings.mesh.material !== desiredRingMaterial) {
                  rings.mesh.material = desiredRingMaterial;
                }
              }
              const glow = glowById.get(body.id);
                            if (glow) {
                              glow.position.copy(mesh.position);
                              glow.scale.setScalar(visualRadius * (bodyClass === 'red-giant' ? 4.4 : 3.2));
                              glow.visible =
                                (bodyClass === 'star' || bodyClass === 'red-giant') && drawRealistic;
                            }
        const disks = blackHoleDisksById.get(body.id);
        if (disks) {
          disks.group.position.copy(mesh.position);
          disks.group.scale.setScalar(renderedRadius);
          disks.group.visible = bodyClass === 'black-hole';
        }
        const photonRing = photonRingsById.get(body.id);
        if (photonRing) {
          photonRing.position.copy(mesh.position);
          photonRing.scale.setScalar(visualRadius);
          photonRing.visible = bodyClass === 'black-hole';
        }
        const zone = habitableZonesById.get(body.id);
        if (zone) {
          zone.position.x = mesh.position.x;
          zone.position.z = mesh.position.z;
          zone.visible = drawZone && bodyClass === 'star';
          if (bodyClass === 'star' && zone.userData.mass !== body.mass) {
            zone.geometry.dispose();
            zone.geometry = new THREE.RingGeometry(
              scaleDistance(HABITABLE_ZONE_INNER_AU * body.mass ** 2),
              scaleDistance(HABITABLE_ZONE_OUTER_AU * body.mass ** 2),
              96
            );
            zone.userData.mass = body.mass;
          }
        }
        if (body === lightAnchor) {
          if (activePresetId === 'earth-satellites') {
            sunlight.position.set(30, 15, 25);
          } else {
            sunlight.position.copy(mesh.position);
          }
        }

        const trail = trailById.get(body.id);
        const trailArray = trail.geometry.attributes.position.array;
        const trailColors = trail.geometry.attributes.color.array;
        const baseColor = trailBaseColorById.get(body.id);
        const oldestIndex = (body.trailHead - body.trailCount + SOLAR_SYSTEM_TRAIL_CAPACITY) %
          SOLAR_SYSTEM_TRAIL_CAPACITY;
        for (let i = 0; i < body.trailCount; i += 1) {
          const sourceIndex = (oldestIndex + i) % SOLAR_SYSTEM_TRAIL_CAPACITY;
          const sourceOffset = sourceIndex * 3;
          const targetOffset = i * 3;
          writeDisplayPosition(
            trailArray,
            targetOffset,
            body.trail[sourceOffset],
            body.trail[sourceOffset + 1],
            body.trail[sourceOffset + 2]
          );
          const fade = 0.08 + 0.92 * (i / Math.max(1, body.trailCount - 1));
          trailColors[targetOffset] = backgroundColor.r + (baseColor.r - backgroundColor.r) * fade;
          trailColors[targetOffset + 1] = backgroundColor.g + (baseColor.g - backgroundColor.g) * fade;
          trailColors[targetOffset + 2] = backgroundColor.b + (baseColor.b - backgroundColor.b) * fade;
        }
        trail.geometry.attributes.position.needsUpdate = true;
        trail.geometry.attributes.color.needsUpdate = true;
        trail.geometry.setDrawRange(0, body.trailCount);
        trail.visible = drawTrajectories && body.trailCount > 1;

        const arrows = arrowsById.get(body.id);
        arrows.velocity.visible = drawVectors;
        arrows.acceleration.visible = drawVectors;
        arrows.force.visible = drawVectors;
        if (drawVectors) {
          arrows.velocity.position.copy(mesh.position);
          arrowDirection.set(body.vx, body.vy, body.vz);
          const speed = arrowDirection.length();
          if (speed > 0) arrowDirection.normalize();
          arrows.velocity.setDirection(arrowDirection);
          arrows.velocity.setLength(Math.min(1.15, Math.max(0.12, speed * 7)), 0.12, 0.07);

          arrows.acceleration.position.set(mesh.position.x + 0.055, mesh.position.y, mesh.position.z);
          arrowDirection.set(body.ax, body.ay, body.az);
          const acceleration = arrowDirection.length();
          if (acceleration > 0) arrowDirection.normalize();
          arrows.acceleration.setDirection(arrowDirection);
          arrows.acceleration.setLength(Math.min(0.85, Math.max(0.1, Math.sqrt(acceleration) * 18)), 0.1, 0.06);

          arrows.force.position.set(mesh.position.x - 0.055, mesh.position.y, mesh.position.z);
          arrows.force.setDirection(arrowDirection);
          const forceMagnitude = acceleration * body.mass;
          arrows.force.setLength(Math.min(0.85, Math.max(0.1, Math.sqrt(forceMagnitude) * 10000)), 0.1, 0.06);
        }
      }

      const selectedForSectors = engine.bodies.find((body) => body.id === selectedId);
      const sectorCenter = selectedForSectors ? orbitalCenter(engine, selectedForSectors) : null;
      const sectorTrailCount = selectedForSectors && sectorCenter
        ? Math.min(selectedForSectors.trailCount, sectorCenter.trailCount)
        : 0;
      const firstSector = Math.max(1, sectorTrailCount - 7);
      let drawnSectorCounts = [0, 0];
      if (drawSectors && sectorTrailCount > 1 && selectedForSectors !== sectorCenter) {
        const bodyOldest = (
          selectedForSectors.trailHead - sectorTrailCount + SOLAR_SYSTEM_TRAIL_CAPACITY
        ) % SOLAR_SYSTEM_TRAIL_CAPACITY;
        const centerOldest = (
          sectorCenter.trailHead - sectorTrailCount + SOLAR_SYSTEM_TRAIL_CAPACITY
        ) % SOLAR_SYSTEM_TRAIL_CAPACITY;
        for (let sectorIndex = firstSector; sectorIndex < sectorTrailCount; sectorIndex += 1) {
          const colorIndex = (sectorIndex - firstSector) % 2;
          const sector = keplerSectorMeshes[colorIndex];
          const vertexOffset = drawnSectorCounts[colorIndex] * 9;
          const previousBodyOffset =
            ((bodyOldest + sectorIndex - 1) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          const currentBodyOffset =
            ((bodyOldest + sectorIndex) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          const previousCenterOffset =
            ((centerOldest + sectorIndex - 1) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          writeDisplayPosition(
            sector.positions,
            vertexOffset,
            sectorCenter.trail[previousCenterOffset],
            sectorCenter.trail[previousCenterOffset + 1],
            sectorCenter.trail[previousCenterOffset + 2]
          );
          writeDisplayPosition(
            sector.positions,
            vertexOffset + 3,
            selectedForSectors.trail[previousBodyOffset],
            selectedForSectors.trail[previousBodyOffset + 1],
            selectedForSectors.trail[previousBodyOffset + 2]
          );
          writeDisplayPosition(
            sector.positions,
            vertexOffset + 6,
            selectedForSectors.trail[currentBodyOffset],
            selectedForSectors.trail[currentBodyOffset + 1],
            selectedForSectors.trail[currentBodyOffset + 2]
          );
          drawnSectorCounts[colorIndex] += 1;
        }
      }
      for (let colorIndex = 0; colorIndex < keplerSectorMeshes.length; colorIndex += 1) {
        const sector = keplerSectorMeshes[colorIndex];
        sector.geometry.attributes.position.needsUpdate = true;
        sector.geometry.setDrawRange(0, drawnSectorCounts[colorIndex] * 3);
        sector.mesh.visible = drawSectors && drawnSectorCounts[colorIndex] > 0;
      }

      if (spawnPreview?.points?.length > 1) {
        let distance = 0;
        let previousX = 0;
        let previousY = 0;
        let previousZ = 0;
        for (let index = 0; index < spawnPreview.points.length; index += 1) {
          const point = spawnPreview.points[index];
          const offset = index * 3;
          writeDisplayPosition(previewPositions, offset, point.x, point.y, point.z);
          const x = previewPositions[offset];
          const y = previewPositions[offset + 1];
          const z = previewPositions[offset + 2];
          if (index > 0) distance += Math.hypot(x - previousX, y - previousY, z - previousZ);
          previewDistances[index] = distance;
          previousX = x;
          previousY = y;
          previousZ = z;
        }
        previewPositionAttribute.needsUpdate = true;
        previewDistanceAttribute.needsUpdate = true;
        previewGeometry.setDrawRange(0, spawnPreview.points.length);
        previewMaterial.color.set(
          spawnPreview.outcome === 'collision'
            ? 0xfbbf24
            : spawnPreview.outcome === 'escape'
              ? 0xfb7185
              : 0x34d399
        );
        previewLine.visible = true;
      } else {
        previewLine.visible = false;
        previewGeometry.setDrawRange(0, 0);
      }

      if (drawGravityGrid) {
        const bodyCount = engine.bodies.length;
        if (gridBodyData.length < bodyCount * 4) {
          gridBodyData = new Float64Array(bodyCount * 4);
        }
        const gravityScale = GRAVITY_GRID_STRENGTH[activePresetId] ?? 0.7;
        for (let index = 0; index < bodyCount; index += 1) {
          const body = engine.bodies[index];
          const offset = index * 4;
          const bodyScale = displayScaleFactor(body.x, body.y, body.z);
          gridBodyData[offset] = body.x * bodyScale;
          gridBodyData[offset + 1] = body.z * bodyScale;
          gridBodyData[offset + 2] = body.mass;
          gridBodyData[offset + 3] = body.massEarth;
        }

        const positions = gravityGridPositionAttribute.array;
        const gravityScaleFactor = gravityScale * engine.gravityMultiplier * 0.7;
        for (let offset = 0; offset < positions.length; offset += 3) {
          const x = positions[offset];
          const z = positions[offset + 2];
          let potential = 0;
          let blackHolePotential = 0;
          if (gravityScaleFactor > 0) {
            for (let index = 0; index < bodyCount; index += 1) {
              const bodyOffset = index * 4;
              const dx = x - gridBodyData[bodyOffset];
              const dz = z - gridBodyData[bodyOffset + 1];
              if (gridBodyData[bodyOffset + 3] >= BLACK_HOLE_MASS_EARTH) {
                const distance = Math.sqrt(dx * dx + dz * dz + 0.0025);
                const solarMass = gridBodyData[bodyOffset + 2];
                blackHolePotential +=
                  Math.min(gravityScaleFactor, 0.7) *
                  1.5 *
                  Math.log1p((solarMass * 0.6) / distance);
              } else {
                potential +=
                  (gridBodyData[bodyOffset + 2] * gravityScaleFactor) /
                  Math.sqrt(dx * dx + dz * dz + 0.16);
              }
            }
          }
          const edgeFalloff = Math.max(
            0,
            1 - (x * x + z * z) / (gridExtent * gridExtent * 2)
          );
          positions[offset + 1] =
            -(Math.min(2.4, potential) + Math.min(7.5, blackHolePotential)) *
            edgeFalloff;
        }
        gravityGridPositionAttribute.needsUpdate = true;
      }

      const focusedBody = engine.bodies.find((body) => body.id === selectedId);
      if (focusedBody) {
        setDisplayPosition(focusPosition, focusedBody.x, focusedBody.y, focusedBody.z);
        focusDelta.subVectors(focusPosition, controls.target).multiplyScalar(0.08);
        camera.position.add(focusDelta);
        controls.target.add(focusDelta);
      }

      if (!drawTrueScale && now - userInteraction.lastAt > AUTO_ZOOM_USER_COOLDOWN_MS) {
        const focusBody = engine.bodies.find((body) => body.id === selectedId);
        if (focusBody) {
          const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
          const distance = camera.position.distanceTo(controls.target);
          const halfHeight = distance * tanHalfFov;
          let neededDistance = 0;
          const focusVisual = displayRadiusFor(focusBody, drawTrueScale);
          if (focusVisual > halfHeight * AUTO_ZOOM_MAX_FOCUS_FRACTION) {
            neededDistance = Math.max(
              neededDistance,
              focusVisual / (AUTO_ZOOM_MAX_FOCUS_FRACTION * tanHalfFov)
            );
          }
          if (focusBody.isStar || focusBody.isBlackHole) {
            let maxOrbitDisplay = 0;
            for (const body of engine.bodies) {
              if (body === focusBody) continue;
              const orbitAU = Math.hypot(
                body.x - focusBody.x,
                body.y - focusBody.y,
                body.z - focusBody.z
              );
              maxOrbitDisplay = Math.max(maxOrbitDisplay, scaleDistance(orbitAU));
            }
            if (maxOrbitDisplay > halfHeight * AUTO_ZOOM_MAX_ORBIT_FRACTION) {
              neededDistance = Math.max(
                neededDistance,
                maxOrbitDisplay / (AUTO_ZOOM_MAX_ORBIT_FRACTION * tanHalfFov)
              );
            }
          }
          if (neededDistance > distance + 1e-4) {
            const targetDistance = Math.min(neededDistance, AUTO_ZOOM_MAX_DISTANCE);
            const smoothing = 1 - Math.exp(-Math.min(frameSeconds, 0.1) * AUTO_ZOOM_LERP_SPEED);
            const nextDistance = distance + (targetDistance - distance) * smoothing;
            const direction = camera.position.clone().sub(controls.target).normalize();
            camera.position.copy(controls.target).addScaledVector(direction, nextDistance);
          }
        }
      }

      controls.update();
      for (const event of engine.collisionEvents) {
        if (processedCollisionEventIds.has(event.id)) continue;
        processedCollisionEventIds.add(event.id);
        const waveMaterial = new THREE.MeshBasicMaterial({
          color: event.eventType?.startsWith('black-hole') ? 0xfff1a8 : 0xfbbf24,
          transparent: true,
          opacity: event.eventType?.startsWith('black-hole') ? 1 : 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const waveMesh = new THREE.Mesh(shockwaveGeometry, waveMaterial);
        setDisplayPosition(waveMesh.position, event.x, event.y, event.z);
        waveMesh.scale.setScalar(event.eventType?.startsWith('black-hole') ? 0.06 : 0.035);
        scene.add(waveMesh);
        shockwaves.push({ mesh: waveMesh, material: waveMaterial, startedAt: now });
      }
      approachPairsThisFrame.clear();
      for (let firstIndex = 0; firstIndex < engine.bodies.length; firstIndex += 1) {
        const firstBody = engine.bodies[firstIndex];
        for (let secondIndex = firstIndex + 1; secondIndex < engine.bodies.length; secondIndex += 1) {
          const secondBody = engine.bodies[secondIndex];
          const distanceAU = Math.hypot(
            secondBody.x - firstBody.x,
            secondBody.y - firstBody.y,
            secondBody.z - firstBody.z
          );
          if (distanceAU >= CLOSE_APPROACH_DISTANCE_AU) continue;

          const pairKey = activeBodyPairKeys[firstIndex][secondIndex];
          approachPairsThisFrame.add(pairKey);
          if (activeApproachPairs.has(pairKey)) continue;
          activeApproachPairs.add(pairKey);

          const waveMaterial = new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.72,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const waveMesh = new THREE.Mesh(shockwaveGeometry, waveMaterial);
          const firstPosition = meshById.get(firstBody.id).position;
          const secondPosition = meshById.get(secondBody.id).position;
          waveMesh.position.set(
            (firstPosition.x + secondPosition.x) * 0.5,
            (firstPosition.y + secondPosition.y) * 0.5,
            (firstPosition.z + secondPosition.z) * 0.5
          );
          waveMesh.scale.setScalar(0.04);
          scene.add(waveMesh);
          shockwaves.push({ mesh: waveMesh, material: waveMaterial, startedAt: now });
        }
      }
      for (const pairKey of activeApproachPairs) {
        if (!approachPairsThisFrame.has(pairKey)) activeApproachPairs.delete(pairKey);
      }

      for (let index = shockwaves.length - 1; index >= 0; index -= 1) {
        const shockwave = shockwaves[index];
        const progress = (now - shockwave.startedAt) / 850;
        if (progress >= 1) {
          scene.remove(shockwave.mesh);
          shockwave.material.dispose();
          shockwaves.splice(index, 1);
          continue;
        }
        shockwave.mesh.scale.setScalar(0.04 + progress * 0.7);
        shockwave.material.opacity = 0.72 * (1 - progress);
      }

      const overlayWidth = canvas.clientWidth;
      const overlayHeight = canvas.clientHeight;
      for (const body of engine.bodies) {
        const label = labelById.get(body.id);
        if (!label || body.hideLabel || !drawNames) {
          if (label) label.style.display = 'none';
          continue;
        }

        const mesh = meshById.get(body.id);
        labelPosition.copy(mesh.position).project(camera);
        if (
          labelPosition.z > 1 ||
          labelPosition.z < -1 ||
          labelPosition.x < -1 ||
          labelPosition.x > 1 ||
          labelPosition.y < -1 ||
          labelPosition.y > 1
        ) {
          label.style.display = 'none';
          continue;
        }

        labelEdgePosition.copy(mesh.position).addScaledVector(
                  camera.up,
                  displayRadiusFor(body, visualOptionsRef.current.trueScale)
                ).project(camera);
        const visualRadius = Math.abs(labelEdgePosition.y - labelPosition.y) * overlayHeight * 0.5;
        const centerX = (labelPosition.x + 1) * overlayWidth * 0.5;
        const centerY = (1 - labelPosition.y) * overlayHeight * 0.5;
        label.style.left = `${centerX}px`;
        label.style.top = `${centerY - visualRadius - LABEL_BADGE_HEIGHT - LABEL_CONNECTOR_HEIGHT}px`;
        label.style.display = 'flex';
      }
      for (const reference of referenceLabels) {
        referencePosition.copy(reference.position).project(camera);
        const label = reference.label;
        if (referencePosition.z > 1 || Math.abs(referencePosition.x) > 1 || Math.abs(referencePosition.y) > 1) {
          label.style.display = 'none';
          continue;
        }
        label.style.left = `${(referencePosition.x + 1) * overlayWidth * 0.5}px`;
        label.style.top = `${(1 - referencePosition.y) * overlayHeight * 0.5}px`;
        label.style.display = 'block';
      }
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(renderFrame);
    };

    frameId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      controls.dispose();
      renderControlsRef.current = null;
      for (const bodyId of meshById.keys()) disposeBodyVisuals(bodyId);
      for (const reference of referenceLabels) reference.label.remove();
      for (const resource of referenceRingResources) {
        resource.geometry.dispose();
        resource.material.dispose();
      }
      for (const resource of starfieldResources) {
        resource.geometry.dispose();
        resource.material.dispose();
      }
      for (const wave of shockwaves) {
        scene.remove(wave.mesh);
        wave.material.dispose();
      }
      glowTexture.dispose();
      glowMaterial.dispose();
      shockwaveGeometry.dispose();
      for (const sector of keplerSectorMeshes) {
        scene.remove(sector.mesh);
        sector.geometry.dispose();
        sector.material.dispose();
      }
      scene.remove(previewLine);
      previewGeometry.dispose();
      previewMaterial.dispose();
      pickGeometry.dispose();
      pickMaterial.dispose();
      gravityGridGeometry.dispose();
      gravityGridMaterial.dispose();
      sphereGeometry.dispose();
      renderer.dispose();
    };
  }, [engine, useWebGL]);

  useEffect(() => {
    const canvas = canvas2DRef.current;
    if (useWebGL || !canvas) return undefined;
    const context = canvas.getContext('2d');
    if (!context) return undefined;

    let frameId = 0;
    let previousFrame = 0;
    let width = 0;
    let height = 0;
    const closePairs = new Set();
    const closePairsThisFrame = new Set();
    const shockRings = [];
    const processedCollisionEventIds = new Set();
    let pairRevision = engine.bodyRevision;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    const drawArrow = (x, y, vx, vy, color, length) => {
      const magnitude = Math.hypot(vx, vy);
      if (!magnitude) return;
      const endX = x + (vx / magnitude) * length;
      const endY = y + (vy / magnitude) * length;
      const angle = Math.atan2(endY - y, endX - x);
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(endX, endY);
      context.stroke();
      context.beginPath();
      context.moveTo(endX, endY);
      context.lineTo(endX - 7 * Math.cos(angle - 0.45), endY - 7 * Math.sin(angle - 0.45));
      context.lineTo(endX - 7 * Math.cos(angle + 0.45), endY - 7 * Math.sin(angle + 0.45));
      context.closePath();
      context.fill();
    };

    const renderFrame = (now) => {
      const frameSeconds = previousFrame ? (now - previousFrame) / 1000 : 0;
      previousFrame = now;
      const advancedSteps = engine.advanceFrame(frameSeconds);
      if (advancedSteps > 0) {
        recordEnergySample(
          engine,
          visualOptionsRef.current.focusBodyId,
          energyHistoryRef.current
        );
      }
      const {
        showTrajectories: drawTrajectories,
        showVectors: drawVectors,
        focusBodyId: selectedId,
        showGravityGrid: drawGravityGrid,
        showNames: drawNames,
        showHabitableZone: drawZone,
        showKeplerSectors: drawSectors,
        spawnPreview,
      } = visualOptionsRef.current;
      context.clearRect(0, 0, width, height);
      context.fillStyle = BACKGROUND;
      context.fillRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2;
      const scale = Math.min(width, height) / (2 * scaleDistance(35));
      for (const event of engine.collisionEvents) {
        if (processedCollisionEventIds.has(event.id)) continue;
        processedCollisionEventIds.add(event.id);
        shockRings.push({ x: event.x, y: event.y, z: event.z, startedAt: now });
      }
      if (pairRevision !== engine.bodyRevision) {
        closePairs.clear();
        pairRevision = engine.bodyRevision;
      }
      closePairsThisFrame.clear();
      for (let firstIndex = 0; firstIndex < engine.bodies.length; firstIndex += 1) {
        const firstBody = engine.bodies[firstIndex];
        for (let secondIndex = firstIndex + 1; secondIndex < engine.bodies.length; secondIndex += 1) {
          const secondBody = engine.bodies[secondIndex];
          if (
            Math.hypot(
              secondBody.x - firstBody.x,
              secondBody.y - firstBody.y,
              secondBody.z - firstBody.z
            ) >= CLOSE_APPROACH_DISTANCE_AU
          ) {
            continue;
          }
          const pairKey = `${firstIndex}:${secondIndex}`;
          closePairsThisFrame.add(pairKey);
          if (closePairs.has(pairKey)) continue;
          closePairs.add(pairKey);
          shockRings.push({
            x: (firstBody.x + secondBody.x) * 0.5,
            y: (firstBody.y + secondBody.y) * 0.5,
            z: (firstBody.z + secondBody.z) * 0.5,
            startedAt: now,
          });
        }
      }
      for (const pairKey of closePairs) {
        if (!closePairsThisFrame.has(pairKey)) closePairs.delete(pairKey);
      }

      context.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      context.fillStyle = 'rgba(203, 213, 225, 0.58)';
      context.lineWidth = 1;
      context.font = '10px Segoe UI, sans-serif';
      context.textAlign = 'left';
      context.textBaseline = 'middle';
      for (const distanceAU of [1, 5, 10, 30]) {
        const radius = scaleDistance(distanceAU) * scale;
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, Math.PI * 2);
        context.stroke();
        context.fillText(`${distanceAU} AU`, centerX + radius + 4, centerY);
      }

      const selectedForSectors = engine.bodies.find((body) => body.id === selectedId);
      const sectorCenter = selectedForSectors ? orbitalCenter(engine, selectedForSectors) : null;
      const sectorTrailCount = selectedForSectors && sectorCenter
        ? Math.min(selectedForSectors.trailCount, sectorCenter.trailCount)
        : 0;
      if (drawSectors && selectedForSectors !== sectorCenter && sectorTrailCount > 1) {
        const bodyOldest = (
          selectedForSectors.trailHead - sectorTrailCount + SOLAR_SYSTEM_TRAIL_CAPACITY
        ) % SOLAR_SYSTEM_TRAIL_CAPACITY;
        const centerOldest = (
          sectorCenter.trailHead - sectorTrailCount + SOLAR_SYSTEM_TRAIL_CAPACITY
        ) % SOLAR_SYSTEM_TRAIL_CAPACITY;
        const firstSector = Math.max(1, sectorTrailCount - 7);
        for (let sectorIndex = firstSector; sectorIndex < sectorTrailCount; sectorIndex += 1) {
          const previousBodyOffset =
            ((bodyOldest + sectorIndex - 1) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          const currentBodyOffset =
            ((bodyOldest + sectorIndex) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          const previousCenterOffset =
            ((centerOldest + sectorIndex - 1) % SOLAR_SYSTEM_TRAIL_CAPACITY) * 3;
          const centerScale = displayScaleFactor(
            sectorCenter.trail[previousCenterOffset],
            sectorCenter.trail[previousCenterOffset + 1],
            sectorCenter.trail[previousCenterOffset + 2]
          );
          const bodyPreviousScale = displayScaleFactor(
            selectedForSectors.trail[previousBodyOffset],
            selectedForSectors.trail[previousBodyOffset + 1],
            selectedForSectors.trail[previousBodyOffset + 2]
          );
          const bodyCurrentScale = displayScaleFactor(
            selectedForSectors.trail[currentBodyOffset],
            selectedForSectors.trail[currentBodyOffset + 1],
            selectedForSectors.trail[currentBodyOffset + 2]
          );
          const originX = centerX + sectorCenter.trail[previousCenterOffset] * centerScale * scale;
          const originY = centerY - sectorCenter.trail[previousCenterOffset + 2] * centerScale * scale;
          const previousX = centerX + selectedForSectors.trail[previousBodyOffset] * bodyPreviousScale * scale;
          const previousY = centerY - selectedForSectors.trail[previousBodyOffset + 2] * bodyPreviousScale * scale;
          const currentX = centerX + selectedForSectors.trail[currentBodyOffset] * bodyCurrentScale * scale;
          const currentY = centerY - selectedForSectors.trail[currentBodyOffset + 2] * bodyCurrentScale * scale;
          context.beginPath();
          context.moveTo(originX, originY);
          context.lineTo(previousX, previousY);
          context.lineTo(currentX, currentY);
          context.closePath();
          context.fillStyle = sectorIndex % 2 === 0
            ? 'rgba(34, 197, 94, 0.14)'
            : 'rgba(56, 189, 248, 0.14)';
          context.fill();
        }
      }

      const centralStar = engine.bodies.find((body) => astrophysicalClass(body) === 'star');
      if (drawZone && centralStar) {
        const luminosityScale = centralStar.mass ** 2;
        const innerRadius = scaleDistance(HABITABLE_ZONE_INNER_AU * luminosityScale) * scale;
        const outerRadius = scaleDistance(HABITABLE_ZONE_OUTER_AU * luminosityScale) * scale;
        const starScale = displayScaleFactor(centralStar.x, centralStar.y, centralStar.z);
        const starX = centerX + centralStar.x * starScale * scale;
        const starY = centerY - centralStar.z * starScale * scale;
        context.beginPath();
        context.arc(starX, starY, outerRadius, 0, Math.PI * 2);
        context.arc(starX, starY, innerRadius, 0, Math.PI * 2, true);
        context.fillStyle = 'rgba(34, 197, 94, 0.12)';
        context.fill('evenodd');
        context.strokeStyle = 'rgba(74, 222, 128, 0.32)';
        context.beginPath();
        context.arc(starX, starY, innerRadius, 0, Math.PI * 2);
        context.arc(starX, starY, outerRadius, 0, Math.PI * 2);
        context.stroke();
      }

      if (drawGravityGrid) {
        context.strokeStyle = 'rgba(56, 189, 248, 0.13)';
        context.lineWidth = 1;
        for (let ring = 1; ring <= 12; ring += 1) {
          context.beginPath();
          context.ellipse(centerX, centerY, ring * scaleDistance(1.7) * scale, ring * scaleDistance(1.7) * scale, 0, 0, Math.PI * 2);
          context.stroke();
        }
      }

      if (spawnPreview?.points?.length > 1) {
        context.save();
        context.beginPath();
        for (let index = 0; index < spawnPreview.points.length; index += 1) {
          const point = spawnPreview.points[index];
          const pointScale = displayScaleFactor(point.x, point.y, point.z);
          const pointX = centerX + point.x * pointScale * scale;
          const pointY = centerY - point.z * pointScale * scale;
          if (index === 0) context.moveTo(pointX, pointY);
          else context.lineTo(pointX, pointY);
        }
        context.setLineDash([6, 5]);
        context.lineWidth = 2;
        context.strokeStyle = spawnPreview.outcome === 'collision'
          ? '#fbbf24'
          : spawnPreview.outcome === 'escape'
            ? '#fb7185'
            : '#34d399';
        context.stroke();
        context.restore();
      }

      for (const body of engine.bodies) {
        const oldestIndex = (body.trailHead - body.trailCount + SOLAR_SYSTEM_TRAIL_CAPACITY) %
          SOLAR_SYSTEM_TRAIL_CAPACITY;
        if (drawTrajectories && body.trailCount > 1) {
          context.beginPath();
          for (let i = 0; i < body.trailCount; i += 1) {
            const pointIndex = (oldestIndex + i) % SOLAR_SYSTEM_TRAIL_CAPACITY;
            const offset = pointIndex * 3;
            const pointScale = displayScaleFactor(
              body.trail[offset],
              body.trail[offset + 1],
              body.trail[offset + 2]
            );
            const pointX = centerX + body.trail[offset] * pointScale * scale;
            const pointY = centerY - body.trail[offset + 2] * pointScale * scale;
            if (i === 0) context.moveTo(pointX, pointY);
            else context.lineTo(pointX, pointY);
          }
          context.strokeStyle = `#${body.color.toString(16).padStart(6, '0')}88`;
          context.lineWidth = 1;
          context.stroke();
        }

        const bodyScale = displayScaleFactor(body.x, body.y, body.z);
        const x = centerX + body.x * bodyScale * scale;
        const y = centerY - body.z * bodyScale * scale;
        const bodyClass = astrophysicalClass(body);
        const bodyVisualSize = displayRadiusFor(body, visualOptionsRef.current.trueScale);
        const radius = Math.max(bodyClass === 'star' || bodyClass === 'black-hole' ? 7 : 3.5, bodyVisualSize * scale * 0.08);

        if (bodyClass === 'star') {
          const glowRadius = radius * 4;
          const glow = context.createRadialGradient(x, y, 0, x, y, glowRadius);
          const color = stellarColor(body.massEarth);
          const red = (color >> 16) & 0xff;
          const green = (color >> 8) & 0xff;
          const blue = color & 0xff;
          glow.addColorStop(0, `rgba(${red}, ${green}, ${blue}, 0.36)`);
          glow.addColorStop(0.35, `rgba(${red}, ${green}, ${blue}, 0.13)`);
          glow.addColorStop(1, 'rgba(255, 140, 45, 0)');
          context.fillStyle = glow;
          context.beginPath();
          context.arc(x, y, glowRadius, 0, Math.PI * 2);
          context.fill();
        }

        if (body.id === 'saturn') {
          context.save();
          context.translate(x, y);
          context.rotate(-0.42);
          context.scale(1.8, 0.58);
          context.beginPath();
          context.ellipse(0, 0, radius * 1.8, radius * 1.8, 0, 0, Math.PI * 2);
          context.strokeStyle = 'rgba(225, 203, 157, 0.72)';
          context.lineWidth = 2;
          context.stroke();
          context.restore();
        }

        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = bodyClass === 'black-hole'
          ? '#000000'
          : bodyClass === 'star'
            ? `#${stellarColor(body.massEarth).toString(16).padStart(6, '0')}`
            : `#${body.color.toString(16).padStart(6, '0')}`;
        context.fill();

        if (bodyClass === 'black-hole') {
          context.beginPath();
          context.ellipse(x, y, radius * 2.25, radius * 0.72, -0.25, 0, Math.PI * 2);
          context.strokeStyle = 'rgba(255, 164, 64, 0.95)';
          context.lineWidth = Math.max(2, radius * 0.22);
          context.stroke();
          context.beginPath();
          context.arc(x, y, radius * 1.2, 0, Math.PI * 2);
          context.strokeStyle = 'rgba(255, 236, 180, 0.95)';
          context.lineWidth = Math.max(1.5, radius * 0.12);
          context.stroke();
        }

        if (body.id === 'earth') {
          context.beginPath();
          context.arc(x, y, radius + 2, 0, Math.PI * 2);
          context.strokeStyle = 'rgba(96, 165, 250, 0.45)';
          context.lineWidth = 2;
          context.stroke();
        }

        if (body.id === selectedId) {
          context.strokeStyle = '#ffffff';
          context.lineWidth = 1.5;
          context.beginPath();
          context.arc(x, y, radius + 4, 0, Math.PI * 2);
          context.stroke();
        }

          if (drawNames && !body.hideLabel) {
            context.font = '11px Segoe UI, sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'bottom';
            context.lineWidth = 3;
            context.strokeStyle = 'rgba(5, 7, 11, 0.9)';
            context.strokeText(body.name, x, y - radius - 4);
            context.fillStyle = '#f8fafc';
            context.fillText(body.name, x, y - radius - 4);
          }

        if (drawVectors) {
          drawArrow(x, y, body.vx, -body.vz, '#38bdf8', 26);
          drawArrow(x + 4, y - 3, body.ax, -body.az, '#fbbf24', 20);
          drawArrow(x - 4, y + 3, body.ax, -body.az, '#f472b6', Math.min(22, Math.max(12, Math.sqrt(
            body.mass * Math.hypot(body.ax, body.ay, body.az)
          ) * 180000)));
        }
      }

      for (let index = shockRings.length - 1; index >= 0; index -= 1) {
        const shock = shockRings[index];
        const progress = (now - shock.startedAt) / 850;
        if (progress >= 1) {
          shockRings.splice(index, 1);
          continue;
        }
        context.beginPath();
        const shockScale = displayScaleFactor(shock.x, shock.y, shock.z);
        context.arc(
          centerX + shock.x * shockScale * scale,
          centerY - shock.z * shockScale * scale,
          3 + progress * 34,
          0,
          Math.PI * 2
        );
        context.strokeStyle = `rgba(125, 211, 252, ${0.72 * (1 - progress)})`;
        context.lineWidth = 2;
        context.stroke();
      }

      frameId = window.requestAnimationFrame(renderFrame);
    };

    frameId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
    };
  }, [engine, useWebGL]);

  useEffect(() => {
    const canvas = useWebGL ? canvas3DRef.current : canvas2DRef.current;
    if (!canvas) return undefined;

    const raycaster = useWebGL ? new THREE.Raycaster() : null;
    const pointer = useWebGL ? new THREE.Vector2() : null;
    const orbitalPlane = useWebGL
      ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
      : null;
    const planeHit = useWebGL ? new THREE.Vector3() : null;
    let activePointerId = null;

    const onCanvasClick = (event) => {
      if (interactionRef.current.spawnMode) return;
      const rect = canvas.getBoundingClientRect();
      let selectedId = null;

      if (useWebGL) {
        const renderControls = renderControlsRef.current;
        if (!renderControls) return;
        pointer.set(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(pointer, renderControls.camera);
        const hits = raycaster.intersectObjects([...renderControls.pickMeshById.values()], false);
        selectedId = hits[0]?.object.userData.bodyId || null;
      } else {
        const scale = Math.min(rect.width, rect.height) / (2 * scaleDistance(35));
        const pointerX = event.clientX - rect.left;
        const pointerY = event.clientY - rect.top;
        let closestDistance = Infinity;
        for (const body of engine.bodies) {
          const bodyScale = displayScaleFactor(body.x, body.y, body.z);
          const x = rect.width / 2 + body.x * bodyScale * scale;
          const y = rect.height / 2 - body.z * bodyScale * scale;
          const hitRadius = Math.max(body.isStar ? 11 : 9, body.radius * scale * 0.08) + 8;
          const distance = Math.hypot(pointerX - x, pointerY - y);
          if (distance <= hitRadius && distance < closestDistance) {
            closestDistance = distance;
            selectedId = body.id;
          }
        }
      }

      if (selectedId) {
        setFocusBodyId(selectedId);
        setTelemetry(engine.getTelemetry(selectedId));
      }
    };

    const screenToPosition = (event) => {
      const rect = canvas.getBoundingClientRect();
      if (useWebGL) {
        const controls = renderControlsRef.current;
        if (!controls) return null;
        pointer.set(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(pointer, controls.camera);
        const hit = raycaster.ray.intersectPlane(orbitalPlane, planeHit);
        if (!hit) return null;
        const position = unscalePosition(hit.x, hit.y, hit.z);
        return { x: position.x, z: position.z };
      }

      const scale = Math.min(rect.width, rect.height) / (2 * scaleDistance(35));
      const displayX = (event.clientX - rect.left - rect.width / 2) / scale;
      const displayZ = -(event.clientY - rect.top - rect.height / 2) / scale;
      const position = unscalePosition(displayX, 0, displayZ);
      return { x: position.x, z: position.z };
    };

    const onPointerDown = (event) => {
      if (!interactionRef.current.spawnMode || event.button !== 0) return;
      const position = screenToPosition(event);
      if (!position) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      activePointerId = event.pointerId;
      spawnStartRef.current = {
        ...position,
        screenX: event.clientX - canvas.getBoundingClientRect().left,
        screenY: event.clientY - canvas.getBoundingClientRect().top,
      };
      if (useWebGL && renderControlsRef.current) renderControlsRef.current.controls.enabled = false;
      canvas.setPointerCapture?.(event.pointerId);
      setSpawnDrag({
        startX: spawnStartRef.current.screenX,
        startY: spawnStartRef.current.screenY,
        endX: spawnStartRef.current.screenX,
        endY: spawnStartRef.current.screenY,
      });
    };

    const onPointerMove = (event) => {
      if (activePointerId !== event.pointerId || !spawnStartRef.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const rect = canvas.getBoundingClientRect();
      const end = screenToPosition(event);
      if (!end) return;
      const velocity = {
        x: (end.x - spawnStartRef.current.x) * 0.12,
        z: (end.z - spawnStartRef.current.z) * 0.12,
      };
      const preview = createSpawnPreview(spawnStartRef.current, velocity);
      setSpawnDrag((current) =>
        current
          ? {
              ...current,
              endX: event.clientX - rect.left,
              endY: event.clientY - rect.top,
              preview,
            }
          : current
      );
    };

    const finishPointer = (event) => {
      if (activePointerId !== event.pointerId || !spawnStartRef.current) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const start = spawnStartRef.current;
      const end = screenToPosition(event);
      const dragDistance = Math.hypot(
        event.clientX - canvas.getBoundingClientRect().left - start.screenX,
        event.clientY - canvas.getBoundingClientRect().top - start.screenY
      );
      if (end && dragDistance >= 6) {
        handleSpawnBody(
          { x: start.x, z: start.z },
          {
            x: (end.x - start.x) * 0.12,
            z: (end.z - start.z) * 0.12,
          }
        );
      } else {
        setSpawnDrag(null);
      }
      spawnStartRef.current = null;
      activePointerId = null;
      if (useWebGL && renderControlsRef.current) renderControlsRef.current.controls.enabled = true;
    };

    const cancelPointer = (event) => {
      if (activePointerId !== event.pointerId) return;
      spawnStartRef.current = null;
      activePointerId = null;
      setSpawnDrag(null);
      if (useWebGL && renderControlsRef.current) renderControlsRef.current.controls.enabled = true;
    };

    canvas.addEventListener('pointerdown', onPointerDown, true);
    canvas.addEventListener('pointermove', onPointerMove, true);
    canvas.addEventListener('pointerup', finishPointer, true);
    canvas.addEventListener('pointercancel', cancelPointer, true);
    canvas.addEventListener('click', onCanvasClick);
    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown, true);
      canvas.removeEventListener('pointermove', onPointerMove, true);
      canvas.removeEventListener('pointerup', finishPointer, true);
      canvas.removeEventListener('pointercancel', cancelPointer, true);
      canvas.removeEventListener('click', onCanvasClick);
      if (useWebGL && renderControlsRef.current) renderControlsRef.current.controls.enabled = true;
    };
  }, [engine, useWebGL, spawnType]);

  const selectedBody = telemetry.selectedBody;
  const hudVisualRadius = displayRadiusFor(selectedEngineBody, isTrueScale);
  const hudRadiusSolar = selectedBody.radiusKm / SOLAR_RADIUS_KM;
  const isStarOrGiant =
    selectedBody.astrophysicalClass === 'star' || selectedBody.astrophysicalClass === 'red-giant';
  const setPlaying = () => {
    setIsPlaying((current) => !current);
  };

  const updateBodyMass = (massEarth, updateInput = true) => {
    if (!Number.isFinite(massEarth) || massEarth < MIN_EDITABLE_MASS_EARTH) {
      setMassInputError('Massa kamida 0.0001 M⊕ bo‘lishi kerak.');
      return false;
    }
    engine.setBodyMassEarth(focusBodyId, massEarth);
    setMassInputError('');
    if (updateInput) {
      setMassInputValue(formatMassInput(massEarth, massUnit));
      setMassInputDirty(false);
    }
    refreshTelemetry(focusBodyId);
    return true;
  };

  const handleMassInputChange = (value) => {
    setMassInputValue(value);
    setMassInputError('');
    setMassInputDirty(true);
    if (!value.trim()) return;

    const numericValue = Number(value);
    const massEarth = numericValue * massUnit.earthMasses;
    if (
      !Number.isFinite(numericValue) ||
      numericValue <= 0 ||
      !Number.isFinite(massEarth) ||
      massEarth < MIN_EDITABLE_MASS_EARTH
    ) {
      return;
    }

    const boundedMassEarth = Math.min(massEarth, MAX_MANUAL_MASS_EARTH);
    engine.setBodyMassEarth(focusBodyId, boundedMassEarth);
    if (boundedMassEarth < massEarth) {
      setMassInputValue(formatMassInput(boundedMassEarth, massUnit));
      setMassInputError(`Massa ${formatNumber(MAX_MANUAL_MASS_SOLAR, 0)} M☉ bilan cheklangan.`);
    }
    refreshTelemetry(focusBodyId);
  };

  const commitMassInput = () => {
    if (!massInputDirty) return;
    const numericValue = Number(massInputValue);
    const massEarth = numericValue * massUnit.earthMasses;
    const unchangedSubMinimumMass =
      selectedEngineBody.massEarth < MIN_EDITABLE_MASS_EARTH &&
      Math.abs(massEarth - selectedEngineBody.massEarth) <= selectedEngineBody.massEarth * 1e-6;
    if (unchangedSubMinimumMass) {
      setMassInputError('');
      setMassInputDirty(false);
      return;
    }
    if (
      !Number.isFinite(numericValue) ||
      numericValue <= 0 ||
      !Number.isFinite(massEarth) ||
      massEarth < MIN_EDITABLE_MASS_EARTH
    ) {
      setMassInputError('Massa kamida 0.0001 M⊕ va chekli son bo‘lishi kerak.');
      setMassInputDirty(false);
      return;
    }

    const boundedMassEarth = Math.min(massEarth, MAX_MANUAL_MASS_EARTH);
    engine.setBodyMassEarth(focusBodyId, boundedMassEarth);
    setMassInputValue(formatMassInput(boundedMassEarth, massUnit));
    setMassInputError(
      boundedMassEarth < massEarth
        ? `Massa ${formatNumber(MAX_MANUAL_MASS_SOLAR, 0)} M☉ bilan cheklangan.`
        : ''
    );
    setMassInputDirty(false);
    refreshTelemetry(focusBodyId);
  };

  const applyVelocityChange = (factor) => {
    engine.applyVelocityMultiplier(focusBodyId, factor);
    refreshTelemetry(focusBodyId);
  };

  const setOrbitVelocity = (kind) => {
    if (kind === 'circular') engine.setCircularOrbitVelocity(focusBodyId);
    else engine.setEscapeVelocity(focusBodyId);
    refreshTelemetry(focusBodyId);
  };

  return (
    <main className="min-h-[calc(100vh-3.75rem)] bg-matte p-3 sm:p-5">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-3">
        <header className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            {onBackToTopics && (
              <button
                type="button"
                onClick={onBackToTopics}
                className="glass-pill rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:text-amber-200"
              >
                Mavzular
              </button>
            )}
            <div>
              <h1 className="text-lg font-bold text-crisp sm:text-xl">Quyosh tizimi laboratoriyasi</h1>
              <p className="text-[11px] text-slate-400">
                Nyuton gravitatsiyasi • {engine.bodies.length} ta jism • tajriba rejimi
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="glass-pill flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-300">
                <span>Tajriba ssenariysi</span>
                <select
                  aria-label="Tajriba ssenariysi"
                  value={presetId}
                  onChange={(event) => handlePresetChange(event.target.value)}
                  className="max-w-[150px] bg-transparent font-semibold text-amber-200 outline-none"
                >
                  {PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id} className="bg-[#120E21]">
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="glass-pill flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-300">
                <span>Vaqt tezligi</span>
                <select
                  aria-label="Vaqt tezligini tanlash"
                  value={timeScale}
                  onChange={(event) => setTimeScale(Number(event.target.value))}
                  className="bg-transparent font-mono font-bold text-amber-200 outline-none"
                >
                  {TIME_SCALES.map((scale) => (
                    <option key={scale.value} value={scale.value} className="bg-[#120E21]">
                      {scale.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="glass-pill flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-300">
                <span>Gravitatsiya kuchi</span>
                <input
                  aria-label="Gravitatsiya kuchi"
                  type="range"
                  min="0"
                  max="2.5"
                  step="0.05"
                  value={gravityMultiplier}
                  onChange={(event) => {
                    const multiplier = Number(event.target.value);
                    engine.setGravityMultiplier(multiplier);
                    setGravityMultiplier(multiplier);
                    refreshTelemetry();
                  }}
                  className="w-20 accent-purple-400"
                />
                <span className="min-w-[34px] font-mono text-purple-200">{gravityMultiplier.toFixed(2)}x</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTrajectories((visible) => !visible)}
                aria-pressed={showTrajectories}
                className={`glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                  showTrajectories ? 'text-amber-200' : 'text-slate-400'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" />
                Trayektoriya
              </button>
              <button
                type="button"
                onClick={() => setShowVectors((visible) => !visible)}
                aria-pressed={showVectors}
                className={`glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                  showVectors ? 'text-purple-200' : 'text-slate-400'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                Vektorlar
              </button>
              <button
                type="button"
                onClick={() => setShowGravityGrid((visible) => !visible)}
                aria-pressed={showGravityGrid}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  showGravityGrid ? 'text-purple-200' : 'text-slate-400'
                }`}
              >
                Gravitatsiya to‘ri
              </button>
              <button
                type="button"
                onClick={() => setShowNames((visible) => !visible)}
                aria-pressed={showNames}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  showNames ? 'text-amber-200' : 'text-slate-400'
                }`}
              >
                Nomlar
              </button>
              <button
                type="button"
                onClick={() => setShowHabitableZone((visible) => !visible)}
                aria-pressed={showHabitableZone}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  showHabitableZone ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                Hayot zonasi
              </button>
              <button
                type="button"
                onClick={() => setShowKeplerSectors((visible) => !visible)}
                aria-pressed={showKeplerSectors}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  showKeplerSectors ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                Kepler sektorlari
              </button>
              <button
                type="button"
                onClick={() => setCollisionsEnabled((enabled) => !enabled)}
                aria-pressed={collisionsEnabled}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  collisionsEnabled ? 'text-rose-200' : 'text-slate-400'
                }`}
              >
                To‘qnashuvlar
              </button>
              <button
                type="button"
                onClick={() => setSpawnMode((enabled) => !enabled)}
                aria-pressed={spawnMode}
                className={`glass-pill rounded-xl px-3 py-2 text-xs font-semibold ${
                  spawnMode ? 'border border-amber-400/50 text-amber-200' : 'text-slate-400'
                }`}
              >
                Jism uchirish
                              </button>
                              <div className="glass-pill flex items-center gap-1 rounded-xl p-1">
                                <span className="pl-2 text-[10px] font-semibold text-slate-400">Grafika</span>
                                <button
                                  type="button"
                                  onClick={() => setIsRealistic(true)}
                                  aria-pressed={isRealistic}
                                  className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                                    isRealistic
                                      ? 'bg-amber-400/15 text-amber-100'
                                      : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  Realistik
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setIsRealistic(false)}
                                  aria-pressed={!isRealistic}
                                  className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors ${
                                    isRealistic
                                      ? 'text-slate-400 hover:text-slate-200'
                                      : 'bg-emerald-400/15 text-emerald-100'
                                  }`}
                                >
                                  Soddalashtirilgan
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsTrueScale((value) => !value)}
                                aria-pressed={isTrueScale}
                                className={`glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                                  isTrueScale
                                    ? 'border border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-100'
                                    : 'text-slate-400'
                                }`}
                              >
                                <Scale className="h-3.5 w-3.5" />
                                Haqiqiy o‘lcham
                              </button>
                              <button
                                type="button"
                                onClick={setPlaying}
                className="copper-cta inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pauza' : 'Davom ettirish'}
              </button>
              <button
                type="button"
                onClick={resetSimulation}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Qayta boshlash
              </button>
            </div>
          </div>
        </header>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_330px]">
          <section className="relative min-h-[420px] overflow-hidden rounded-2xl border border-white/10 bg-[#100B1E] xl:min-h-[calc(100vh-150px)]">
            <canvas
              ref={canvas3DRef}
              aria-label="Quyosh tizimining 3D gravitatsion simulyatsiyasi"
              className="absolute inset-0 h-full w-full touch-none"
              style={{ display: useWebGL ? 'block' : 'none' }}
            />
            <canvas
              ref={canvas2DRef}
              aria-label="Quyosh tizimining 2D gravitatsion simulyatsiyasi"
              className="absolute inset-0 h-full w-full"
              style={{ display: useWebGL ? 'none' : 'block' }}
            />
            <div
              ref={labelOverlayRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ display: useWebGL ? 'block' : 'none' }}
            />
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#100B1E]/85 p-1.5 shadow-lg shadow-black/30 backdrop-blur-md">
              <button
                type="button"
                onClick={setPlaying}
                aria-label={isPlaying ? 'Pauza' : 'Davom ettirish'}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-100 hover:bg-white/10"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pauza' : 'Davom ettirish'}
              </button>
              <label className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[10px] text-slate-300">
                <span>Vaqt</span>
                <select
                  aria-label="HUD vaqt tezligi"
                  value={timeScale}
                  onChange={(event) => setTimeScale(Number(event.target.value))}
                  className="bg-transparent font-mono font-semibold text-amber-200 outline-none"
                >
                  {TIME_SCALES.map((scale) => (
                    <option key={scale.value} value={scale.value} className="bg-[#120E21]">
                      {scale.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={resetSimulation}
                aria-label="Simulyatsiyani qayta boshlash"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-100 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Qayta
              </button>
              <button
                type="button"
                onClick={resetCameraToSun}
                aria-label="Kamerani Quyoshga qaytarish"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-100 hover:bg-white/10"
              >
                <Camera className="h-3.5 w-3.5" />
                Quyosh
              </button>
            </div>
            {spawnDrag && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox={`0 0 ${canvas3DRef.current?.clientWidth || canvas2DRef.current?.clientWidth || 1} ${canvas3DRef.current?.clientHeight || canvas2DRef.current?.clientHeight || 1}`}
                preserveAspectRatio="none"
              >
                <line
                  x1={spawnDrag.startX}
                  y1={spawnDrag.startY}
                  x2={spawnDrag.endX}
                  y2={spawnDrag.endY}
                  stroke="#C084FC"
                  strokeWidth="3"
                  strokeDasharray="8 5"
                  markerEnd="url(#launch-arrow)"
                />
                <defs>
                  <marker id="launch-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L7,3 z" fill="#C084FC" />
                  </marker>
                </defs>
              </svg>
            )}
            {collisionNotice && (
              <div
                role="status"
                className={`pointer-events-none absolute bottom-12 left-1/2 z-20 -translate-x-1/2 rounded-xl border bg-[#100B1E]/90 px-4 py-2 text-xs font-semibold backdrop-blur-md ${
                  collisionNoticeType === 'black-hole'
                    ? 'animate-pulse border-amber-100/80 text-white shadow-[0_0_28px_rgba(251,191,36,0.8)]'
                    : collisionNoticeType === 'star'
                      ? 'border-orange-300/60 text-orange-100 shadow-[0_0_18px_rgba(251,146,60,0.45)]'
                      : 'border-amber-300/25 text-amber-100 shadow-lg'
                }`}
              >
                {collisionNotice}
              </div>
            )}
            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 text-[10px]">
              <span className="glass-pill rounded-lg px-2.5 py-1 text-slate-300">
                              Orbitalar soddalashtirilgan; masofalar va o‘lchamlar shartli masshtabda
                            </span>
                            <span
                              className={`glass-pill rounded-lg px-2.5 py-1 ${
                                isRealistic ? 'text-amber-100' : 'text-emerald-200'
                              }`}
                            >
                              {isRealistic ? 'Realistik teksturalar' : 'Soddalashtirilgan'} ·{' '}
                              {isTrueScale ? 'haqiqiy o‘lcham' : 'onlooker masshtab'}
                            </span>
              {showVectors && (
                <span className="glass-pill rounded-lg px-2.5 py-1 text-slate-300">
                  Moviy: tezlik • sariq: tezlanish • pushti: kuch
                </span>
              )}
              {!useWebGL && (
                <span className="glass-pill rounded-lg px-2.5 py-1 text-purple-200">
                  2D Canvas rejimi
                </span>
              )}
              {spawnMode && (
                <span className="glass-pill rounded-lg px-2.5 py-1 text-purple-200">
                  Jism uchirish: torting va qo‘yib yuboring
                </span>
              )}
            </div>
            {useWebGL && (
              <div className="pointer-events-none absolute right-3 top-3 glass-pill rounded-lg px-2.5 py-1 text-[10px] text-slate-300">
                Sichqoncha bilan aylantiring, g‘ildirak bilan yaqinlashtiring
              </div>
            )}
          </section>

          <aside className="flex flex-col gap-3">
            <section className="glass-panel rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-crisp">Tizim telemetriyasi</h2>
                <span className="font-mono text-xs text-amber-200">{formatElapsedTime(telemetry.timeDays)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-black/40 p-2.5">
                  <div className="text-slate-400">Kinetik energiya</div>
                  <div className="mt-1 font-mono text-purple-200">{formatScientific(telemetry.totalKineticEnergy)}</div>
                </div>
                <div className="rounded-xl bg-black/40 p-2.5">
                  <div className="text-slate-400">Potensial energiya</div>
                  <div className="mt-1 font-mono text-amber-200">{formatScientific(telemetry.totalPotentialEnergy)}</div>
                </div>
                <div className="rounded-xl bg-black/40 p-2.5">
                  <div className="text-slate-400">To‘liq energiya</div>
                  <div className="mt-1 font-mono text-crisp">{formatScientific(telemetry.totalEnergy)}</div>
                </div>
                <div className="rounded-xl bg-black/40 p-2.5">
                  <div className="text-slate-400">Impuls</div>
                  <div className="mt-1 font-mono text-crisp">{formatScientific(telemetry.totalMomentum.magnitude)}</div>
                </div>
                <div className="col-span-2 rounded-xl bg-black/40 p-2.5">
                  <div className="text-slate-400">Burchak impulsi</div>
                  <div className="mt-1 font-mono text-crisp">{formatScientific(telemetry.angularMomentum.magnitude)}</div>
                </div>
              </div>
                            <div className="mt-2">
                              <div className="mb-1 flex items-center justify-between gap-2 text-[9px] text-slate-500">
                                <span>Energiya · oxirgi 200 oakim</span>
                                <span className="flex items-center gap-2 font-mono">
                                  <span className="text-purple-300">K</span>
                                  <span className="text-amber-300">U</span>
                                  <span className="text-slate-200">E</span>
                                </span>
                              </div>
                              <canvas ref={energyChartRef} className="h-16 w-full rounded-lg bg-black/30" />
                            </div>
                            <p className="mt-2 text-[9px] leading-relaxed text-slate-500">
                              Energiya: M☉·AU²/kun² • impuls: M☉·AU/kun
                            </p>
            </section>

            <section className="glass-panel rounded-2xl p-4">
              <label htmlFor="solar-focus" className="mb-2 block text-xs font-semibold text-slate-300">
                Tanlangan jism
              </label>
              <select
                id="solar-focus"
                value={focusBodyId}
                onChange={(event) => handleFocusChange(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#120E21] px-3 py-2 text-sm text-crisp"
              >
                {engine.bodies.filter((body) => !body.hideLabel).map((body) => (
                  <option key={body.id} value={body.id}>
                    {body.name}
                  </option>
                ))}
              </select>
              <div className="mt-3 rounded-xl bg-black/35 p-3">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <label htmlFor="solar-mass-slider" className="font-semibold text-slate-300">
                    Massa
                  </label>
                  <span className="font-mono text-amber-200">
                    {formatMassInput(selectedEngineBody.massEarth, massUnit)} {massUnit.symbol}
                  </span>
                </div>
                <input
                  aria-label="Massa"
                  type="range"
                  id="solar-mass-slider"
                  min="0"
                  max={MASS_SLIDER_STEPS}
                  step="1"
                  value={massEarthToSliderValue(selectedEngineBody.massEarth)}
                  onChange={(event) =>
                    updateBodyMass(sliderValueToMassEarth(Number(event.target.value)))
                  }
                  className="mt-2 w-full accent-amber-400"
                />
                <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <input
                    aria-label="Massa qiymati"
                    type="number"
                    min={Math.min(MIN_EDITABLE_MASS_EARTH, selectedEngineBody.massEarth) / massUnit.earthMasses}
                    max={MAX_MANUAL_MASS_EARTH / massUnit.earthMasses}
                    step="any"
                    value={massInputValue}
                    onChange={(event) => handleMassInputChange(event.target.value)}
                    onBlur={commitMassInput}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                    }}
                    className="min-w-0 rounded-lg border border-white/10 bg-[#120E21] px-2 py-1.5 text-xs text-crisp outline-none focus:border-amber-400/50"
                  />
                  <select
                    aria-label="Massa birligi"
                    value={massUnitId}
                    onChange={(event) => {
                      setMassUnitId(event.target.value);
                      setMassInputValue(
                        formatMassInput(
                          selectedEngineBody.massEarth,
                          MASS_UNITS.find((unit) => unit.id === event.target.value) || MASS_UNITS[0]
                        )
                      );
                      setMassInputError('');
                      setMassInputDirty(false);
                    }}
                    className="max-w-[142px] rounded-lg border border-white/10 bg-[#120E21] px-2 py-1.5 text-[10px] text-crisp"
                  >
                    {MASS_UNITS.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                </div>
                {massInputError && (
                  <p role="alert" className="mt-1.5 text-[10px] text-rose-300">
                    {massInputError}
                  </p>
                )}
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1">
                  {MASS_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => updateBodyMass(preset.massEarth)}
                      className="glass-pill rounded-lg px-1 py-1.5 text-[9px] text-amber-100"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => applyVelocityChange(0.9)} className="glass-pill rounded-lg px-2 py-1.5 text-[10px] text-slate-200">
                    -10% Tezlik
                  </button>
                  <button type="button" onClick={() => applyVelocityChange(1.1)} className="glass-pill rounded-lg px-2 py-1.5 text-[10px] text-slate-200">
                    +10% Tezlik
                  </button>
                  <button type="button" onClick={() => setOrbitVelocity('circular')} className="glass-pill rounded-lg px-2 py-1.5 text-[10px] text-slate-200">
                    Doiraviy orbita (v₁)
                  </button>
                  <button type="button" onClick={() => setOrbitVelocity('escape')} className="glass-pill rounded-lg px-2 py-1.5 text-[10px] text-slate-200">
                    2-kosmik tezlik (v₂)
                  </button>
                </div>
              </div>
              {spawnMode && (
                <label className="mt-3 block text-[11px] font-semibold text-slate-300">
                  Uchiriladigan jism turi
                  <select
                    value={spawnType}
                    onChange={(event) => setSpawnType(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E21] px-3 py-2 text-xs text-crisp"
                  >
                    <option value="asteroid">Asteroid</option>
                    <option value="comet">Kometa</option>
                    <option value="star">Yulduz</option>
                  </select>
                  <span className="mt-1 block font-normal text-slate-500">
                    Sahna tekisligida torting: yo‘nalish va masofa boshlang‘ich tezlikni belgilaydi.
                  </span>
                </label>
              )}
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                <span className="text-slate-400">Massa (Yer = 1)</span>
                <span className="text-right font-mono text-crisp">{formatNumber(selectedBody.massEarth, 2)}</span>
                <span className="text-slate-400">Astrofizik toifa</span>
                                <span className="text-right font-semibold text-amber-100">
                                  {astrophysicalClassLabel(selectedBody)}
                                </span>
                                <span className="text-slate-400">Radius (fizik)</span>
                                <span className="text-right font-mono text-crisp">
                                  {formatNumber(selectedBody.radiusKm, 0)} km
                                  <span className="ml-1 text-slate-500">
                                    ({formatNumber(
                                      selectedBody.radiusKm / EARTH_RADIUS_KM,
                                      selectedBody.radiusKm / EARTH_RADIUS_KM < 1 ? 3 : 1
                                    )} R⊕)
                                  </span>
                                </span>
                                {isStarOrGiant && (
                                  <>
                                    <span className="text-slate-400">Radius (R☉)</span>
                                    <span className="text-right font-mono text-crisp">
                                      {formatNumber(hudRadiusSolar, 4)} R☉
                                    </span>
                                  </>
                                )}
                                {selectedBody.astrophysicalClass === 'black-hole' && (
                                  <>
                                    <span className="text-slate-400">Shvarcshild radiusi (R_s)</span>
                                    <span className="text-right font-mono text-crisp">
                                      {formatNumber(selectedBody.schwarzschildRadiusKm, 2)} km
                                      <span className="ml-1 text-slate-500">
                                        ({formatNumber(hudRadiusSolar, 6)} R☉)
                                      </span>
                                    </span>
                                  </>
                                )}
                                <span className="text-slate-400">Visual scale</span>
                                <span className="text-right font-mono text-crisp">
                                  {formatNumber(hudVisualRadius, 3)}
                                  <span className="ml-1 text-slate-500">
                                    scene units{isTrueScale ? ' · true scale' : ''}
                                  </span>
                                </span>
                                <span className="text-slate-400">Tezlik</span>
                <span className="text-right font-mono text-crisp">{formatNumber(selectedBody.speedKmPerSecond, 2)} km/s</span>
                <span className="text-slate-400">Tezlanish</span>
                <span className="text-right font-mono text-crisp">
                  {formatNumber(selectedBody.accelerationMetersPerSecondSquared, 4)} m/s²
                </span>
                <span className="text-slate-400">Katta yarim o‘q</span>
                <span className="text-right font-mono text-crisp">{formatNumber(selectedBody.semiMajorAxisAU, 3)} AU</span>
                <span className="text-slate-400">Eksentrisitet</span>
                <span className="text-right font-mono text-crisp">{formatNumber(selectedBody.eccentricity, 5)}</span>
                <span className="text-slate-400">Orbita davri</span>
                <span className="text-right font-mono text-crisp">{formatNumber(selectedBody.orbitalPeriodDays, 1)} kun</span>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                Visual scale — ekran ko‘rinishini belgilaydi, fizik radius o‘zgarmaydi.
                Qora tuynukda minimal krushi {MIN_BLACK_HOLE_PIXEL_RADIUS} px.
              </p>
              {showKeplerSectors && (
                <div className="mt-3 rounded-lg border border-emerald-400/15 bg-emerald-500/5 px-3 py-2 text-[10px] text-slate-300">
                  So‘nggi teng vaqt oralig‘idagi yuz: <strong className="font-mono text-emerald-200">
                    {formatScientific(sweptAreaAU2)} AU²
                  </strong>
                </div>
              )}
            </section>

            <details className="glass-panel rounded-2xl p-4">
              <summary className="cursor-pointer list-none text-xs font-bold text-crisp">
                Amaliy vazifalar <span className="ml-1 text-[10px] font-normal text-slate-400">(har biri +25 ball)</span>
              </summary>
              <div className="mt-3 space-y-2.5 text-[10px]">
                <ChallengeRow
                  title="Doiraviy orbita"
                  condition="Eksentrisitet e < 0.05"
                  completed={completedChallenges.has('circular')}
                  onStart={() => startChallenge('circular')}
                  buttonLabel="v₁ o‘rnatish"
                />
                <ChallengeRow
                  title="Ikkinchi kosmik tezlik"
                  condition="Orbital energiya E ≥ 0"
                  completed={completedChallenges.has('escape')}
                  onStart={() => startChallenge('escape')}
                  buttonLabel="v₂ o‘rnatish"
                />
                <ChallengeRow
                  title="Gravitatsion manyovr"
                  condition="Tezlikni kamida 20% oshiring"
                  completed={completedChallenges.has('gravity-assist')}
                  onStart={() => startChallenge('gravity-assist')}
                  buttonLabel="Boshlash"
                />
                <ChallengeRow
                  title="Nyutonning 1-qonuni"
                  condition="Gravitatsiya kuchi G = 0"
                  completed={completedChallenges.has('newton')}
                  onStart={() => startChallenge('newton')}
                  buttonLabel="G = 0"
                />
                {challengeStatus && (
                  <p role="status" className="rounded-lg bg-black/30 px-2.5 py-2 text-emerald-200">
                    {challengeStatus}
                  </p>
                )}
              </div>
            </details>

            <section className="glass-panel rounded-2xl p-4">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <h2 className="text-xs font-bold text-crisp">Jismlar</h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {engine.bodies.filter((body) => !body.hideLabel).map((body) => (
                  <button
                    key={body.id}
                    type="button"
                    onClick={() => setFocusBodyId(body.id)}
                    className={`rounded-lg border px-2 py-1 text-[10px] ${
                      focusBodyId === body.id
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                        : 'border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {body.name}
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
