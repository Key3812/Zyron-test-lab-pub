export const EARTH_MASSES_PER_SOLAR_MASS = 332946;
export const EARTH_RADIUS_KM = 6371;
export const SOLAR_RADIUS_KM = 695700;
export const JUPITER_RADIUS_KM = 69911;
export const AU_KM = 149597870.7;

// 2GM/c^2 for one solar mass, in kilometres.
export const SCHWARZSCHILD_KM_PER_SOLAR_MASS = 2.9532502;

export const STELLAR_IGNITION_MASS_EARTH = 26600;
export const RED_GIANT_MIN_MASS_EARTH = 500000;
export const RED_GIANT_MAX_MASS_EARTH = 999999;
export const BLACK_HOLE_MASS_EARTH = 1_000_000;

export const RED_GIANT_MIN_ENVELOPE_RADIUS_SUN = 3;
// Red-giant envelopes grow from 3 to 1000 solar radii across the red-giant
// mass range, so supergiants (10–1000 R_sun) stay representable without a
// separate class. The physical radius stays exact; only the visual mapping
// compresses it.
export const RED_GIANT_MAX_ENVELOPE_RADIUS_SUN = 1000;

export const GAS_GIANT_MAX_RADIUS_JUPITERS = 1.3;

export const PHYSICAL_RADIUS_KM = {
  sun: SOLAR_RADIUS_KM,
  mercury: 2439.7,
  venus: 6051.8,
  earth: EARTH_RADIUS_KM,
  mars: 3389.5,
  jupiter: JUPITER_RADIUS_KM,
  saturn: 58232,
  uranus: 25362,
  neptune: 24622,
};

export const ASTRO_CLASS_LABELS = {
  planet: 'Sayyora',
  star: 'Yulduz',
  'red-giant': 'Qizil gigant',
  'black-hole': 'Qora tuynuk',
};

const asBody = (body) => (typeof body === 'number' ? { massEarth: body } : body);

export function astrophysicalClass(body) {
  const { massEarth, isStar, isBlackHole } = asBody(body);
  if (isBlackHole) return 'black-hole';
  if (massEarth >= BLACK_HOLE_MASS_EARTH && !isStar) return 'black-hole';
  if (massEarth >= RED_GIANT_MIN_MASS_EARTH) return 'red-giant';
  if (massEarth >= STELLAR_IGNITION_MASS_EARTH) return 'star';
  return 'planet';
}

export function astrophysicalClassLabel(body) {
  return ASTRO_CLASS_LABELS[astrophysicalClass(body)] ?? 'Sayyora';
}

export function isGasGiantBody(body) {
  const { id, radiusKm, baseRadiusKm } = asBody(body);
  if (id === 'jupiter' || id === 'saturn') return true;
  const referenceKm = radiusKm ?? baseRadiusKm ?? 0;
  return referenceKm >= 0.85 * JUPITER_RADIUS_KM;
}

export function stellarRadiusKm(massEarth) {
  const massSolar = Math.max(0, massEarth) / EARTH_MASSES_PER_SOLAR_MASS;
  return SOLAR_RADIUS_KM * Math.pow(massSolar, 0.8);
}

export function redGiantEnvelopeRadiusKm(massEarth) {
  const span = RED_GIANT_MAX_MASS_EARTH - RED_GIANT_MIN_MASS_EARTH;
  const progress = span > 0
    ? Math.min(1, Math.max(0, (massEarth - RED_GIANT_MIN_MASS_EARTH) / span))
    : 0;
  const envelopeSuns =
    RED_GIANT_MIN_ENVELOPE_RADIUS_SUN +
    (RED_GIANT_MAX_ENVELOPE_RADIUS_SUN - RED_GIANT_MIN_ENVELOPE_RADIUS_SUN) * progress;
  return SOLAR_RADIUS_KM * envelopeSuns;
}

export function redGiantEnvelopeRadiusSuns(massEarth) {
  return redGiantEnvelopeRadiusKm(massEarth) / SOLAR_RADIUS_KM;
}

export function schwarzschildRadiusKm(massEarth) {
  return SCHWARZSCHILD_KM_PER_SOLAR_MASS * (massEarth / EARTH_MASSES_PER_SOLAR_MASS);
}

export function schwarzschildRadiusAU(massEarth) {
  return schwarzschildRadiusKm(massEarth) / AU_KM;
}

export function stellarRadiusAU(massEarth) {
  return stellarRadiusKm(massEarth) / AU_KM;
}

export function redGiantEnvelopeRadiusAU(massEarth) {
  return redGiantEnvelopeRadiusKm(massEarth) / AU_KM;
}

export function planetRadiusKm(body, { capGasGiants = false } = {}) {
  const target = asBody(body);
  const baseMass = Math.max(target.baseMassEarth ?? target.massEarth ?? 0, 1e-100);
  const baseRadiusKm = target.radiusKm ?? PHYSICAL_RADIUS_KM[target.id] ?? EARTH_RADIUS_KM * Math.cbrt(baseMass);
  let radiusKm = baseRadiusKm * Math.cbrt(target.massEarth / baseMass);
  if (capGasGiants && isGasGiantBody(target) && radiusKm > GAS_GIANT_MAX_RADIUS_JUPITERS * JUPITER_RADIUS_KM) {
    radiusKm = GAS_GIANT_MAX_RADIUS_JUPITERS * JUPITER_RADIUS_KM;
  }
  return radiusKm;
}

export function bodyRadiusKm(body) {
  const classification = astrophysicalClass(body);
  if (classification === 'black-hole') return schwarzschildRadiusKm(body.massEarth);
  if (classification === 'red-giant') return redGiantEnvelopeRadiusKm(body.massEarth);
  if (classification === 'star') return stellarRadiusKm(body.massEarth);
  return planetRadiusKm(body, { capGasGiants: true });
}

export function bodyRadiusInfo(body) {
  const classification = astrophysicalClass(body);
  const radiusKm = bodyRadiusKm(body);
  return {
    class: classification,
    radiusKm,
    radiusEarthRadii: radiusKm / EARTH_RADIUS_KM,
    radiusSolarRadii: radiusKm / SOLAR_RADIUS_KM,
    schwarzschildKm: classification === 'black-hole' ? schwarzschildRadiusKm(body.massEarth) : 0,
  };
}