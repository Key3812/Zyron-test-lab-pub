/**
 * Qat'iy (built-in) shakl tanlovlarini ro'yxatga olish.
 *
 * Yangi shakl qo'shish uchun `registerShapeRecognizer('myShape', (geo) => ...)`
 * chaqirasiz. Bu fayl faqat uchta asosiy shaklni uchratadi; labda bir marta
 * `registerBuiltinShapes()` chaqiriladi.
 */

import { makeBox, makeCircle, makeRamp, registerShapeRecognizer } from './shapeRecognizer.js';

export function registerBuiltinShapes() {
  registerShapeRecognizer('rectangle', (geo) => {
    if (geo.closed && geo.sides >= 4 && geo.sides <= 6 && geo.fill > 0.68) return makeBox(geo);
    return null;
  });
  registerShapeRecognizer('circle', (geo) => {
    if (
      geo.radiusDeviation < 0.22 &&
      Math.max(geo.width, geo.height) / Math.max(1e-6, Math.min(geo.width, geo.height)) < 1.5 &&
      (geo.sides >= 5 || geo.radiusDeviation > 0.05)
    ) {
      return makeCircle(geo);
    }
    return null;
  });
  registerShapeRecognizer('ramp', (geo) => {
    const lineLike =
      (!geo.closed || geo.area / (geo.width * geo.height) < 0.05) &&
      (geo.width > geo.height * 1.8 || geo.height > geo.width * 1.8 || (!geo.closed && geo.fill < 0.04 && Math.max(geo.width, geo.height) > 80));
    if (lineLike || (geo.closed && geo.sides >= 3 && geo.sides <= 5 && geo.fill > 0.38)) {
      return makeRamp(geo);
    }
    return null;
  });
}