/**
 * Protsedural eskiz tanlov (shape recognizer) — toza JS, React ga bog'liq emas.
 *
 * Интерфейс для партнёра:
 *   import { registerShapeRecognizer } from './shapeRecognizer.js';
 *   registerShapeRecognizer('star', (g) => ({ assetId: 'box', params: { scale: g.width / 100 } }));
 *
 * `pattern` — izohli kalit ('rectangle', 'circle', 'ramp', ...), `factoryFn` qabul qiladi:
 *   {
 *     points, bbox, width, height, area, perimeter, closed, sides, simplified,
 *     angleDeg, fill, radiusDeviation, aspect
 *   }
 * va qaytaradi: `{ assetId, params }` (yoki null).
 *
 * Built-in shakllar `builtinShapes.js` da ro'yxatdan o'tgan. `recognizeStroke()` eng
 * katta score'ga ega tanlovni qaytaradi; aniq emas bo'lsa null.
 */

const recognizers = new Map();

export function registerShapeRecognizer(pattern, factoryFn) {
  if (!pattern || typeof factoryFn !== 'function') {
    throw new TypeError('registerShapeRecognizer(pattern, factoryFn): pattern va factoryFn talab etiladi');
  }
  const key = String(pattern).toLowerCase();
  recognizers.set(key, factoryFn);
  return () => recognizers.delete(key);
}

export function unregisterShapeRecognizer(pattern) {
  return recognizers.delete(String(pattern).toLowerCase());
}

export function clearShapeRecognizers() {
  recognizers.clear();
}

export function getShapeRecognizers() {
  return [...recognizers.keys()];
}

function toPoint(point) {
  if (Array.isArray(point)) return { x: Number(point[0]) || 0, y: Number(point[1]) || 0 };
  if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
    return { x: Number(point.x), y: Number(point.y) };
  }
  return null;
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function rdp(points, epsilon) {
  if (points.length < 3) return points.slice();
  let maxD = -1;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i += 1) {
    const d = pointLineDistance(points[i], first, last);
    if (d > maxD) {
      maxD = d;
      index = i;
    }
  }
  if (maxD > epsilon) {
    const left = rdp(points.slice(0, index + 1), epsilon);
    const right = rdp(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function pointLineDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const x = a.x + t * dx;
  const y = a.y + t * dy;
  return Math.hypot(p.x - x, p.y - y);
}

export function analyzeStroke(points) {
  const clean = points.map(toPoint).filter(Boolean);
  if (clean.length < 2) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of clean) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const diag = Math.hypot(width, height);

  const closedStroke =
    dist(clean[0], clean[clean.length - 1]) < Math.max(6, diag * 0.08);
  const segmentCount = closedStroke ? clean.length : clean.length - 1;

  let area = 0;
  let perimeter = 0;
  if (closedStroke) {
    for (let i = 0; i < clean.length; i += 1) {
      const a = clean[i];
      const b = clean[(i + 1) % clean.length];
      area += a.x * b.y - b.x * a.y;
      perimeter += dist(a, b);
    }
  } else {
    for (let i = 0; i < clean.length - 1; i += 1) {
      const a = clean[i];
      const b = clean[i + 1];
      perimeter += dist(a, b);
    }
  }
  area = Math.abs(area) / 2;

  const closed = dist(clean[0], clean[clean.length - 1]) < Math.max(6, diag * 0.08);

  const epsilon = Math.max(3, diag * 0.025);
  let simplified = rdp(clean, epsilon);
  if (closed && simplified.length > 1 && dist(simplified[0], simplified[simplified.length - 1]) < Math.max(6, diag * 0.08)) {
    simplified = simplified.slice(0, -1);
  }
  const sides = simplified.length;

  const center = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const radii = clean.map((p) => Math.hypot(p.x - center.x, p.y - center.y));
  const radiusMean = radii.reduce((a, b) => a + b, 0) / radii.length;
  const radiusVariance =
    radii.reduce((sum, r) => sum + (r - radiusMean) ** 2, 0) / radii.length;
  const radiusDeviation = radiusMean > 0 ? Math.sqrt(radiusVariance) / radiusMean : 0;
  const aspect = width > 0 ? height / width : 1;
  const fill = bboxArea(width, height) > 0 ? area / (width * height) : 0;

  return {
    points: clean,
    bbox: { minX, minY, maxX, maxY, width, height },
    width,
    height,
    diag,
    area,
    perimeter,
    closed,
    sides,
    simplified,
    center,
    radiusMean,
    radiusDeviation,
    aspect,
    fill,
  };
}

function bboxArea(w, h) {
  return Math.max(1, w * h);
}

export function makeRamp(geo) {
  const angleDeg = (Math.atan2(geo.height, geo.width) * 180) / Math.PI;
  return {
    assetId: 'ramp',
    params: {
      angleDeg: Math.max(8, Math.min(75, angleDeg || 30)),
      length: Math.max(1.2, geo.width / 120),
      width: Math.max(0.6, geo.height / 160),
    },
    pattern: 'ramp',
    confidence: geo.closed ? 0.72 : 0.62,
  };
}

export function makeCircle(geo) {
  const radius = Math.min(geo.width, geo.height) * 0.42;
  return {
    assetId: 'sphere',
    params: { radius: Math.max(0.18, radius) },
    pattern: 'circle',
    confidence: Math.max(0, 1 - geo.radiusDeviation * 3) * 0.9,
  };
}

export function makeBox(geo) {
  const w = geo.width / 120;
  const h = geo.height / 120;
  const scale = Math.max(0.4, Math.min(3, Math.min(w, h) * 1.6));
  return {
    assetId: 'box',
    params: {
      size: [Math.max(0.6, w * scale), Math.max(0.6, h * scale), Math.max(0.6, w * scale)],
    },
    pattern: 'rectangle',
    confidence: 0.82,
  };
}

export function recognizeStroke(points) {
  const geo = analyzeStroke(points);
  if (!geo) return null;

  // Foydalanuvchi/qo'shimcha tanlovlar birinchi bo'lib sinadiladi.
  let best = null;
  for (const factory of recognizers.values()) {
    try {
      const result = factory(geo);
      if (result && (best === null || (result.confidence || 0) > (best.confidence || 0))) best = result;
    } catch {
      // Bitta shakl tanlovi xato bo'lsa, boshqasini sinab ko'rishga umid bor.
    }
  }
  if (best) return best;

  // Ochqo chiziq / diagonaliy chiziq -> ramp
  const sparseLine =
    !geo.closed &&
    geo.fill < 0.06 &&
    Math.max(geo.width, geo.height) > 80;
  if (sparseLine) return makeRamp(geo);

  // Aylana / oval
  const circleLike =
    geo.closed &&
    geo.radiusDeviation < 0.18 &&
    Math.max(geo.width, geo.height) / Math.max(1e-6, Math.min(geo.width, geo.height)) < 1.45 &&
    geo.area > 0.45 * Math.PI * geo.radiusMean * geo.radiusMean &&
    (geo.sides >= 5 || geo.radiusDeviation > 0.03);
  if (circleLike) return makeCircle(geo);

  // Yopiq to'rtburchak
  if (geo.closed && geo.sides >= 4 && geo.sides <= 6 && geo.fill > 0.68) {
    return makeBox(geo);
  }

  // Uchburchak / yopiq shakl -> ramp
  if (geo.closed && geo.sides >= 3 && geo.sides <= 5 && geo.fill > 0.42) {
    return makeRamp(geo);
  }

  // Ochqo chiziq / uchburchak konturi
  if (geo.sides >= 3 && geo.sides <= 5 && geo.fill > 0.32) {
    return makeRamp(geo);
  }

  // Eng sodda qoida: uzun ochqo chiziq -> ramp
  if (geo.width > geo.height * 1.8 || geo.height > geo.width * 1.8) {
    return makeRamp(geo);
  }

  return null;
}