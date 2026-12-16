import {
  astrophysicalClass,
  astrophysicalClassLabel,
  BLACK_HOLE_MASS_EARTH,
  bodyRadiusInfo,
  EARTH_MASSES_PER_SOLAR_MASS,
  redGiantEnvelopeRadiusAU,
  schwarzschildRadiusAU,
  schwarzschildRadiusKm,
  stellarRadiusAU,
} from './astrophysics.js';

const GRAVITATIONAL_CONSTANT = 2.959122082855911e-4;
const SOFTENING_AU = 1e-6;
const FIXED_STEP_DAYS = 1 / 48;
const HIGH_SPEED_FIXED_STEP_DAYS = 1 / 24;
const HIGH_SPEED_TIME_SCALE = 365;
const TRAIL_CAPACITY = 1024;
const TRAIL_SAMPLE_DAYS = 0.5;
const MIN_GRAVITY_MULTIPLIER = 0;
const MAX_GRAVITY_MULTIPLIER = 2.5;
const MIN_BODY_MASS_MULTIPLIER = 0.01;
const MAX_BODY_MASS_MULTIPLIER = 500;
const MIN_BODY_MASS_EARTH = 0.0001;
const ADAPTIVE_SUBSTEP_DISTANCE_AU = 0.08;
const ADAPTIVE_SUBSTEP_COUNT = 8;
const EARTH_RADIUS_AU = 6371 / 149597870.7;
const SOLAR_RADIUS_AU = 695700 / 149597870.7;
const BLACK_HOLE_COLLISION_INFLATION = 200;

const PLANETS = [
  { id: 'mercury', name: 'Merkuriy', massEarth: 0.0553, orbitAU: 0.387, eccentricity: 0.2056, inclinationDegrees: 7.0, periodDays: 87.97, radius: 0.045, collisionRadiusAU: 1.63e-5, color: 0xb8a995 },
  { id: 'venus', name: 'Venera', massEarth: 0.815, orbitAU: 0.723, eccentricity: 0.0068, inclinationDegrees: 3.4, periodDays: 224.7, radius: 0.065, collisionRadiusAU: 4.05e-5, color: 0xe9b66f },
  { id: 'earth', name: 'Yer', massEarth: 1, orbitAU: 1, eccentricity: 0.0167, inclinationDegrees: 0, periodDays: 365.256, radius: 0.075, collisionRadiusAU: EARTH_RADIUS_AU, color: 0x4ca6ff },
  { id: 'mars', name: 'Mars', massEarth: 0.107, orbitAU: 1.524, eccentricity: 0.0934, inclinationDegrees: 1.85, periodDays: 686.98, radius: 0.057, collisionRadiusAU: 2.27e-5, color: 0xd96d50 },
  { id: 'jupiter', name: 'Yupiter', massEarth: 317.8, orbitAU: 5.203, eccentricity: 0.0489, inclinationDegrees: 1.3, periodDays: 4332.6, radius: 0.2, collisionRadiusAU: 4.67e-4, color: 0xe4b879 },
  { id: 'saturn', name: 'Saturn', massEarth: 95.16, orbitAU: 9.537, eccentricity: 0.0565, inclinationDegrees: 2.48, periodDays: 10759, radius: 0.17, collisionRadiusAU: 3.89e-4, color: 0xd8c18d },
  { id: 'uranus', name: 'Uran', massEarth: 14.54, orbitAU: 19.191, eccentricity: 0.0457, inclinationDegrees: 0.77, periodDays: 30688.5, radius: 0.12, collisionRadiusAU: 1.70e-4, color: 0x83d8df },
  { id: 'neptune', name: 'Neptun', massEarth: 17.15, orbitAU: 30.07, eccentricity: 0.0113, inclinationDegrees: 1.77, periodDays: 60182, radius: 0.12, collisionRadiusAU: 1.65e-4, color: 0x5478ec },
];

function createBody(data) {
  const massEarth = data.massEarth ?? data.mass * EARTH_MASSES_PER_SOLAR_MASS;
  const classification = astrophysicalClass({
    massEarth,
    isStar: data.isStar,
    isBlackHole: data.isBlackHole,
  });
  const defaultCollisionRadiusAU =
    classification === 'star'
      ? stellarRadiusAU(massEarth)
      : classification === 'red-giant'
        ? redGiantEnvelopeRadiusAU(massEarth)
        : classification === 'black-hole'
                  ? schwarzschildRadiusAU(massEarth) * BLACK_HOLE_COLLISION_INFLATION
                  : EARTH_RADIUS_AU * Math.cbrt(massEarth);
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ax: 0,
    ay: 0,
    az: 0,
    previousAx: 0,
    previousAy: 0,
    previousAz: 0,
    trail: new Float64Array(TRAIL_CAPACITY * 3),
    trailHead: 0,
    trailCount: 0,
    nextTrailDay: 0,
    trailSampleIntervalDays: 0,
    ...data,
    isBlackHole: data.isBlackHole ?? (massEarth >= BLACK_HOLE_MASS_EARTH && !data.isStar),
    collisionRadiusAU: data.collisionRadiusAU ?? defaultCollisionRadiusAU,
    baseMass: data.baseMass ?? data.mass,
    baseMassEarth: data.baseMassEarth ?? massEarth,
    massMultiplier: data.massMultiplier ?? 1,
    baseCollisionRadiusAU: data.baseCollisionRadiusAU ??
      data.collisionRadiusAU ?? defaultCollisionRadiusAU,
  };
}

function astrophysicalType(body) {
  return astrophysicalClass(body);
}

function collisionRadiusForMass(body, massEarth) {
  const classification = astrophysicalType({ ...body, massEarth });
  if (classification === 'black-hole') {
    const scaledBodyRadius =
      body.baseCollisionRadiusAU * Math.cbrt(massEarth / Math.max(body.baseMassEarth, 1e-100));
    return Math.max(
      scaledBodyRadius,
      schwarzschildRadiusAU(massEarth) * BLACK_HOLE_COLLISION_INFLATION
    );
  }
  if (classification === 'red-giant') return redGiantEnvelopeRadiusAU(massEarth);
  if (classification === 'star') return stellarRadiusAU(massEarth);
  return body.baseCollisionRadiusAU * Math.cbrt(massEarth / Math.max(body.baseMassEarth, 1e-100));
}

function createInitialBodies() {
  const bodies = [
    createBody({
      id: 'sun',
      name: 'Quyosh',
      mass: 1,
      massEarth: EARTH_MASSES_PER_SOLAR_MASS,
      radius: 0.38,
      collisionRadiusAU: SOLAR_RADIUS_AU,
      color: 0xffc857,
      isStar: true,
    }),
    ...PLANETS.map((planet) =>
      createBody({
        ...planet,
        mass: planet.massEarth / EARTH_MASSES_PER_SOLAR_MASS,
        isStar: false,
      })
    ),
  ];

  for (let i = 1; i < bodies.length; i += 1) {
    const body = bodies[i];
    const angle = i * 2.399963229728653;
    const inclination = (body.inclinationDegrees * Math.PI) / 180;
    const perihelionAU = body.orbitAU * (1 - body.eccentricity);
    const perihelionSpeed = Math.sqrt(
      (GRAVITATIONAL_CONSTANT * bodies[0].mass / body.orbitAU) *
        ((1 + body.eccentricity) / (1 - body.eccentricity))
    );
    body.x = perihelionAU * Math.cos(angle);
    body.y = perihelionAU * Math.sin(angle) * Math.sin(inclination);
    body.z = perihelionAU * Math.sin(angle) * Math.cos(inclination);
    body.vx = -perihelionSpeed * Math.sin(angle);
    body.vy = perihelionSpeed * Math.cos(angle) * Math.sin(inclination);
    body.vz = perihelionSpeed * Math.cos(angle) * Math.cos(inclination);
  }

  return bodies;
}

function createCometsAsteroidsBodies() {
  const bodies = createInitialBodies();
  const perihelionAU = 17.8 * (1 - 0.967);
  const perihelionSpeed = Math.sqrt(
    (GRAVITATIONAL_CONSTANT / 17.8) * ((1 + 0.967) / (1 - 0.967))
  );
  const inclination = (162 * Math.PI) / 180;
  bodies.push(createNamedBody({
    id: 'halley',
    name: 'Galley kometasi',
    massEarth: 1e-10,
    xAU: perihelionAU,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0,
    vyAUPerDay: perihelionSpeed * Math.sin(inclination),
    vzAUPerDay: perihelionSpeed * Math.cos(inclination),
    radius: 0.055,
    collisionRadiusAU: 1e-8,
    color: 0x9fe7e5,
  }));

  for (let index = 0; index < 24; index += 1) {
    const angle = (index / 24) * Math.PI * 2;
    const orbitAU = 2.2 + ((index * 17) % 11) * 0.1;
    const speed = Math.sqrt(GRAVITATIONAL_CONSTANT / orbitAU);
    bodies.push(createNamedBody({
      id: `asteroid-${index + 1}`,
      name: `Asteroid ${index + 1}`,
      massEarth: 1e-12,
      xAU: orbitAU * Math.cos(angle),
      yAU: 0,
      zAU: orbitAU * Math.sin(angle),
      vxAUPerDay: -speed * Math.sin(angle),
      vyAUPerDay: 0,
      vzAUPerDay: speed * Math.cos(angle),
      radius: 0.012,
      collisionRadiusAU: 1e-9,
      color: 0xa9977e,
      hideLabel: true,
    }));
  }

  return bodies;
}

function calculateAccelerations(bodies, gravityMultiplier = 1) {
  for (const body of bodies) {
    body.ax = 0;
    body.ay = 0;
    body.az = 0;
  }

  for (let i = 0; i < bodies.length; i += 1) {
    const first = bodies[i];
    for (let j = i + 1; j < bodies.length; j += 1) {
      const second = bodies[j];
      const dx = second.x - first.x;
      const dy = second.y - first.y;
      const dz = second.z - first.z;
      const distanceSquared = dx * dx + dy * dy + dz * dz + SOFTENING_AU * SOFTENING_AU;
      const inverseDistanceCubed = 1 / (distanceSquared * Math.sqrt(distanceSquared));
      const scale = GRAVITATIONAL_CONSTANT * gravityMultiplier * inverseDistanceCubed;

      const firstScale = scale * second.mass;
      first.ax += dx * firstScale;
      first.ay += dy * firstScale;
      first.az += dz * firstScale;

      const secondScale = -scale * first.mass;
      second.ax += dx * secondScale;
      second.ay += dy * secondScale;
      second.az += dz * secondScale;
    }
  }
}

function validateRange(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${label} must be between ${min} and ${max}.`);
  }
}

function createNamedBody({
  id,
  name,
  massEarth,
  xAU,
  yAU,
  zAU,
  vxAUPerDay,
  vyAUPerDay,
  vzAUPerDay,
  radius,
  collisionRadiusAU,
  color,
  isStar = false,
  isBlackHole,
  hideLabel = false,
}) {
  if (!id || typeof id !== 'string') throw new TypeError('Body id must be a non-empty string.');
  if (!name || typeof name !== 'string') throw new TypeError('Body name must be a non-empty string.');
  if (!Number.isFinite(massEarth) || massEarth <= 0) throw new RangeError('Body mass must be a positive finite number.');
  const coordinates = [xAU, yAU, zAU, vxAUPerDay, vyAUPerDay, vzAUPerDay];
  if (!coordinates.every(Number.isFinite)) {
    throw new TypeError('Body coordinates and velocities must be finite numbers.');
  }
  if (
    collisionRadiusAU !== undefined &&
    (!Number.isFinite(collisionRadiusAU) || collisionRadiusAU <= 0)
  ) {
    throw new RangeError('Body collision radius must be a positive finite number of AU.');
  }

  const mass = massEarth / EARTH_MASSES_PER_SOLAR_MASS;
  return createBody({
    id,
    name,
    mass,
    baseMass: mass,
    massEarth,
    radius: radius ?? (isStar ? 0.28 : 0.045),
    collisionRadiusAU,
    color: color ?? (isStar ? 0xffc857 : 0x9ca3af),
    isStar,
    isBlackHole: isBlackHole ?? (massEarth >= BLACK_HOLE_MASS_EARTH && !isStar),
    hideLabel,
    x: xAU,
    y: yAU,
    z: zAU,
    vx: vxAUPerDay,
    vy: vyAUPerDay,
    vz: vzAUPerDay,
  });
}

function createBinaryStarBodies() {
  const starMass = EARTH_MASSES_PER_SOLAR_MASS / 2;
  const separation = 0.1;
  const starSpeed = Math.sqrt((GRAVITATIONAL_CONSTANT * 0.5) / (2 * separation));
  const earthRadius = 1.2;
  return [
    createNamedBody({
      id: 'binary-a',
      name: 'Yulduz A',
      massEarth: starMass,
      xAU: -separation / 2,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: -starSpeed,
      radius: 0.3,
      color: 0xffc857,
      isStar: true,
    }),
    createNamedBody({
      id: 'binary-b',
      name: 'Yulduz B',
      massEarth: starMass,
      xAU: separation / 2,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: starSpeed,
      radius: 0.3,
      color: 0xff8c5a,
      isStar: true,
    }),
    createNamedBody({
      id: 'binary-earth',
      name: 'Sayyora',
      massEarth: 1,
      xAU: earthRadius,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: Math.sqrt((GRAVITATIONAL_CONSTANT * 1) / earthRadius),
      radius: 0.07,
      color: 0x4ca6ff,
    }),
  ];
}

function createGravityAssistBodies() {
  const earthSpeed = Math.sqrt(GRAVITATIONAL_CONSTANT);
  const jupiterMass = 317.8 / EARTH_MASSES_PER_SOLAR_MASS;
  const jupiterSpeed = Math.sqrt((GRAVITATIONAL_CONSTANT * (1 + jupiterMass)) / 5.203);
  return [
    createNamedBody({
      id: 'sun',
      name: 'Quyosh',
      massEarth: EARTH_MASSES_PER_SOLAR_MASS,
      xAU: 0,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: 0,
      radius: 0.42,
      color: 0xffc857,
      isStar: true,
    }),
    createNamedBody({
      id: 'earth',
      name: 'Yer',
      massEarth: 1,
      xAU: 1,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: earthSpeed,
      radius: 0.075,
      color: 0x4ca6ff,
    }),
    createNamedBody({
      id: 'jupiter',
      name: 'Yupiter',
      massEarth: 317.8,
      xAU: 5.203,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: jupiterSpeed,
      radius: 0.2,
      color: 0xe4b879,
    }),
    createNamedBody({
      id: 'comet',
      name: 'Kometa',
      massEarth: 1e-10,
      xAU: 5.9,
      yAU: 0,
      zAU: -0.07,
      vxAUPerDay: -0.005,
      vyAUPerDay: 0,
      vzAUPerDay: jupiterSpeed + 0.006,
      radius: 0.045,
      color: 0x9fe7e5,
    }),
  ];
}

function createThreeBodyBodies() {
  const mass = 0.001;
  const lengthScale = 0.5;
  const speedScale = Math.sqrt((GRAVITATIONAL_CONSTANT * mass) / lengthScale);
  const positions = [
    [-0.97000436, 0.24308753],
    [0.97000436, -0.24308753],
    [0, 0],
  ];
  const velocities = [
    [0.466203685, 0.43236573],
    [0.466203685, 0.43236573],
    [-0.93240737, -0.86473146],
  ];
  const names = ['Jism A', 'Jism B', 'Jism C'];
  const colors = [0x4ca6ff, 0xffa45b, 0xd781ff];

  return positions.map(([x, z], index) => {
    const [vx, vz] = velocities[index];
    return createNamedBody({
      id: `chaos-${index + 1}`,
      name: names[index],
      massEarth: mass * EARTH_MASSES_PER_SOLAR_MASS,
      xAU: x * lengthScale,
      yAU: 0,
      zAU: z * lengthScale,
      vxAUPerDay: vx * speedScale * (index === 2 ? 1.015 : 1),
      vyAUPerDay: 0,
      vzAUPerDay: vz * speedScale * (index === 2 ? 1.015 : 1),
      radius: 0.12,
      color: colors[index],
    });
  });
}

function createEarthSatelliteBodies() {
  const earthMass = 1 / EARTH_MASSES_PER_SOLAR_MASS;
  const earthRadiusAU = 6371 / 149597870.7;
  const leoRadiusAU = (6371 + 400) / 149597870.7;
  const geoRadiusAU = 42164 / 149597870.7;
  const circularSpeed = (radius) => Math.sqrt((GRAVITATIONAL_CONSTANT * earthMass) / radius);

  return [
    createNamedBody({
      id: 'earth',
      name: 'Yer',
      massEarth: 1,
      xAU: 0,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: 0,
      radius: 0.18,
      color: 0x4ca6ff,
    }),
    createNamedBody({
      id: 'leo',
      name: 'LEO yo‘ldoshi',
      massEarth: 1e-10,
      xAU: leoRadiusAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: circularSpeed(leoRadiusAU),
      radius: 0.055,
      color: 0x75e0bd,
    }),
    createNamedBody({
      id: 'geo',
      name: 'GEO yo‘ldoshi',
      massEarth: 1e-10,
      xAU: geoRadiusAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: circularSpeed(geoRadiusAU),
      radius: 0.055,
      color: 0xf3d36a,
    }),
    createNamedBody({
      id: 'escape-test',
      name: 'Qochish sinovi',
      massEarth: 1e-10,
      xAU: 0,
      yAU: 0,
      zAU: leoRadiusAU,
      vxAUPerDay: -circularSpeed(leoRadiusAU) * Math.SQRT2,
      vyAUPerDay: 0,
      vzAUPerDay: 0,
      radius: 0.055,
      color: 0xf47d7d,
    }),
  ];
}

function createBinaryStarPlanetBodies() {
  const starAMassSolar = 0.6;
  const starBMassSolar = 0.4;
  const separationAU = 0.5;
  const totalMassSolar = starAMassSolar + starBMassSolar;
  const starAAU = (starBMassSolar / totalMassSolar) * separationAU;
  const starBAU = (starAMassSolar / totalMassSolar) * separationAU;
  const meanMotion = Math.sqrt(
    (GRAVITATIONAL_CONSTANT * totalMassSolar) / (separationAU ** 3)
  );
  const starASpeed = meanMotion * starAAU;
  const starBSpeed = meanMotion * starBAU;
  const planetAU = 2.5;
  const planetSpeed = Math.sqrt(
    (GRAVITATIONAL_CONSTANT * totalMassSolar) / planetAU
  );

  return [
    createNamedBody({
      id: 'binary-a',
      name: 'Yulduz A',
      massEarth: starAMassSolar * EARTH_MASSES_PER_SOLAR_MASS,
      xAU: -starAAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: -starASpeed,
      vzAUPerDay: 0,
      radius: 0.3,
      color: 0xffc857,
      isStar: true,
    }),
    createNamedBody({
      id: 'binary-b',
      name: 'Yulduz B',
      massEarth: starBMassSolar * EARTH_MASSES_PER_SOLAR_MASS,
      xAU: starBAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: starBSpeed,
      vzAUPerDay: 0,
      radius: 0.3,
      color: 0xff8c5a,
      isStar: true,
    }),
    createNamedBody({
      id: 'binary-planet',
      name: 'Sayyora',
      massEarth: 1,
      xAU: planetAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: planetSpeed,
      vzAUPerDay: 0,
      radius: 0.07,
      color: 0x4ca6ff,
    }),
  ];
}

function createEllipticalCometBodies() {
  const perihelionAU = 0.8;
  const aphelionAU = 20;
  const semiMajorAU = (perihelionAU + aphelionAU) / 2;
  const perihelionSpeed = Math.sqrt(
    GRAVITATIONAL_CONSTANT * (2 / perihelionAU - 1 / semiMajorAU)
  );

  return [
    createNamedBody({
      id: 'sun',
      name: 'Quyosh',
      massEarth: EARTH_MASSES_PER_SOLAR_MASS,
      xAU: 0,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: 0,
      radius: 0.42,
      color: 0xffc857,
      isStar: true,
    }),
    createNamedBody({
      id: 'comet',
      name: 'Elliptik kometa',
      massEarth: 1e-10,
      xAU: perihelionAU,
      yAU: 0,
      zAU: 0,
      vxAUPerDay: 0,
      vyAUPerDay: perihelionSpeed,
      vzAUPerDay: 0,
      radius: 0.045,
      collisionRadiusAU: 1e-8,
      color: 0x9fe7e5,
    }),
  ];
}

function createPassingStarBodies() {
  const bodies = createInitialBodies();
  const starMassSolar = 1;
  const totalMassSolar = 1 + starMassSolar;
  const perihelionAU = 5;
  const velocityAtInfinity = 0.02;
  const specificEnergy = (velocityAtInfinity * velocityAtInfinity) / 2;
  const semiMajorAU =
    -(GRAVITATIONAL_CONSTANT * totalMassSolar) / (2 * specificEnergy);
  const eccentricity = 1 - perihelionAU / semiMajorAU;
  const semiLatusRectumAU = semiMajorAU * (1 - eccentricity ** 2);
    const trueAnomaly = (-60 * Math.PI) / 180;
    const radiusAU =
      semiLatusRectumAU / (1 + eccentricity * Math.cos(trueAnomaly));
  const perihelionSpeed = Math.sqrt(
    GRAVITATIONAL_CONSTANT *
      totalMassSolar *
      (2 / perihelionAU - 1 / semiMajorAU)
  );
  const angularMomentum = perihelionAU * perihelionSpeed;
  const radialVelocity =
    (GRAVITATIONAL_CONSTANT * totalMassSolar / angularMomentum) *
    eccentricity *
    Math.sin(trueAnomaly);
  const tangentialVelocity = angularMomentum / radiusAU;
  const xAU = radiusAU * Math.cos(trueAnomaly);
  const yAU = radiusAU * Math.sin(trueAnomaly);
  const vx =
    radialVelocity * Math.cos(trueAnomaly) -
    tangentialVelocity * Math.sin(trueAnomaly);
  const vy =
    radialVelocity * Math.sin(trueAnomaly) +
    tangentialVelocity * Math.cos(trueAnomaly);

  bodies.push(
    createNamedBody({
      id: 'passing-star',
      name: 'Sarson yulduz',
      massEarth: starMassSolar * EARTH_MASSES_PER_SOLAR_MASS,
      xAU,
      yAU,
      zAU: 0,
      vxAUPerDay: vx,
      vyAUPerDay: vy,
      vzAUPerDay: 0,
      radius: 0.3,
      color: 0xffb347,
      isStar: true,
    })
  );

  return bodies;
}

function centerBodiesOnBarycenter(bodies) {
  let totalMass = 0;
  let positionX = 0;
  let positionY = 0;
  let positionZ = 0;
  let momentumX = 0;
  let momentumY = 0;
  let momentumZ = 0;

  for (const body of bodies) {
    totalMass += body.mass;
    positionX += body.mass * body.x;
    positionY += body.mass * body.y;
    positionZ += body.mass * body.z;
    momentumX += body.mass * body.vx;
    momentumY += body.mass * body.vy;
    momentumZ += body.mass * body.vz;
  }

  if (totalMass === 0) return;
  const centerX = positionX / totalMass;
  const centerY = positionY / totalMass;
  const centerZ = positionZ / totalMass;
  const centerVelocityX = momentumX / totalMass;
  const centerVelocityY = momentumY / totalMass;
  const centerVelocityZ = momentumZ / totalMass;
  const shiftX = Math.abs(centerX) > 1e-12 ? centerX : 0;
  const shiftY = Math.abs(centerY) > 1e-12 ? centerY : 0;
  const shiftZ = Math.abs(centerZ) > 1e-12 ? centerZ : 0;
  const velocityShiftX = Math.abs(centerVelocityX) > 1e-12 ? centerVelocityX : 0;
  const velocityShiftY = Math.abs(centerVelocityY) > 1e-12 ? centerVelocityY : 0;
  const velocityShiftZ = Math.abs(centerVelocityZ) > 1e-12 ? centerVelocityZ : 0;

  for (const body of bodies) {
    body.x -= shiftX;
    body.y -= shiftY;
    body.z -= shiftZ;
    body.vx -= velocityShiftX;
    body.vy -= velocityShiftY;
    body.vz -= velocityShiftZ;
  }
}

function pushTrailPoint(body) {
  const offset = body.trailHead * 3;
  body.trail[offset] = body.x;
  body.trail[offset + 1] = body.y;
  body.trail[offset + 2] = body.z;
  body.trailHead = (body.trailHead + 1) % TRAIL_CAPACITY;
  body.trailCount = Math.min(TRAIL_CAPACITY, body.trailCount + 1);
}

function orbitalTelemetry(body, sun, gravityMultiplier = 1) {
  const dx = body.x - sun.x;
  const dy = body.y - sun.y;
  const dz = body.z - sun.z;
  const vx = body.vx - sun.vx;
  const vy = body.vy - sun.vy;
  const vz = body.vz - sun.vz;
  const radius = Math.hypot(dx, dy, dz);
  const speedSquared = vx * vx + vy * vy + vz * vz;
  const mu = GRAVITATIONAL_CONSTANT * gravityMultiplier * sun.mass;
  const specificEnergy = 0.5 * speedSquared - mu / Math.max(radius, SOFTENING_AU);
  if (mu <= 0) {
    return {
      semiMajorAxisAU: Infinity,
      eccentricity: Infinity,
      orbitalPeriodDays: Infinity,
    };
  }
  const hx = dy * vz - dz * vy;
  const hy = dz * vx - dx * vz;
  const hz = dx * vy - dy * vx;
  const angularMomentumSquared = hx * hx + hy * hy + hz * hz;
  const eccentricitySquared = 1 + (2 * specificEnergy * angularMomentumSquared) / (mu * mu);
  const semiMajorAxisAU = specificEnergy < 0 ? -mu / (2 * specificEnergy) : Infinity;

  return {
    semiMajorAxisAU,
    eccentricity: Math.sqrt(Math.max(0, eccentricitySquared)),
    orbitalPeriodDays:
      Number.isFinite(semiMajorAxisAU) && semiMajorAxisAU > 0
        ? 2 * Math.PI * Math.sqrt((semiMajorAxisAU ** 3) / mu)
        : Infinity,
  };
}

export class SolarSystemEngine {
  constructor({ timeScale = 10 } = {}) {
    this.timeScale = timeScale;
    this.isPlaying = true;
    this.gravityMultiplier = 1;
    this.collisionsEnabled = true;
    this.collisionEvents = [];
    this.nextCollisionEventId = 1;
    this.presetId = 'solar-system';
    this.bodyRevision = 0;
    this.reset();
  }

  reset() {
    return this.loadPreset(this.presetId || 'solar-system');
  }

  loadPreset(presetId = 'solar-system') {
    const presets = {
      'solar-system': createInitialBodies,
            'binary-star': createBinaryStarBodies,
            'binary-stable': createBinaryStarPlanetBodies,
            'elliptical-comet': createEllipticalCometBodies,
            'passing-star': createPassingStarBodies,
            'gravity-assist': createGravityAssistBodies,
            'three-body-chaos': createThreeBodyBodies,
            'earth-satellites': createEarthSatelliteBodies,
            'comets-asteroids': createCometsAsteroidsBodies,
    };
    const createBodies = presets[presetId];
    if (!createBodies) throw new RangeError(`Unknown solar-system preset: ${presetId}`);

    this.presetId = presetId;
    this.gravityMultiplier = 1;
    this.bodies = createBodies();
    centerBodiesOnBarycenter(this.bodies);
    this.bodyRevision += 1;
    this.timeDays = 0;
    this.accumulatorDays = 0;
    this.collisionEvents = [];
    this.nextTrailDay = this.getTrailSampleIntervalDays();
    this.isPlaying = true;
    calculateAccelerations(this.bodies, this.gravityMultiplier);
    this.rescheduleTrailSampling();
    for (const body of this.bodies) pushTrailPoint(body);
    return this.getTelemetry();
  }

  setGravityMultiplier(multiplier) {
    validateRange(multiplier, MIN_GRAVITY_MULTIPLIER, MAX_GRAVITY_MULTIPLIER, 'Gravity multiplier');
    this.gravityMultiplier = multiplier;
    calculateAccelerations(this.bodies, this.gravityMultiplier);
    this.rescheduleTrailSampling();
    return this.getTelemetry();
  }

  setBodyMassMultiplier(bodyId, multiplier) {
    validateRange(multiplier, MIN_BODY_MASS_MULTIPLIER, MAX_BODY_MASS_MULTIPLIER, 'Body mass multiplier');
    const body = this.bodies.find((entry) => entry.id === bodyId);
    if (!body) throw new RangeError(`Unknown body id: ${bodyId}`);

    body.massMultiplier = multiplier;
        body.mass = body.baseMass * multiplier;
        body.massEarth = body.mass * EARTH_MASSES_PER_SOLAR_MASS;
        body.isBlackHole =
          astrophysicalClass({ massEarth: body.massEarth, isStar: body.isStar }) === 'black-hole';
        body.collisionRadiusAU = collisionRadiusForMass(body, body.massEarth);
        this.bodyRevision += 1;
        calculateAccelerations(this.bodies, this.gravityMultiplier);
        if (this.collisionsEnabled) this.resolveCollisions();
        this.rescheduleTrailSampling();
        return this.getTelemetry(bodyId);
      }

      setBodyMassEarth(bodyId, massEarth) {
        if (!Number.isFinite(massEarth) || massEarth < MIN_BODY_MASS_EARTH) {
          throw new RangeError(`Body mass must be at least ${MIN_BODY_MASS_EARTH} Earth masses.`);
        }
        const body = this.bodies.find((entry) => entry.id === bodyId);
        if (!body) throw new RangeError(`Unknown body id: ${bodyId}`);

        body.massEarth = massEarth;
        body.mass = massEarth / EARTH_MASSES_PER_SOLAR_MASS;
        body.isBlackHole =
          astrophysicalClass({ massEarth, isStar: body.isStar }) === 'black-hole';
        body.massMultiplier = body.mass / body.baseMass;
        body.collisionRadiusAU = collisionRadiusForMass(body, massEarth);
        this.bodyRevision += 1;
        calculateAccelerations(this.bodies, this.gravityMultiplier);
        if (this.collisionsEnabled) this.resolveCollisions();
        this.rescheduleTrailSampling();
        return this.getTelemetry(bodyId);
      }

  setBodyMassSolar(bodyId, massSolar) {
    if (!Number.isFinite(massSolar) || massSolar <= 0) {
      throw new RangeError('Body mass must be a positive finite number of solar masses.');
    }
    return this.setBodyMassEarth(bodyId, massSolar * EARTH_MASSES_PER_SOLAR_MASS);
  }

  applyVelocityMultiplier(bodyId, factor) {
    if (!Number.isFinite(factor) || factor < 0) {
      throw new RangeError('Velocity multiplier must be a non-negative finite number.');
    }
    const body = this.bodies.find((entry) => entry.id === bodyId);
    if (!body) throw new RangeError(`Unknown body id: ${bodyId}`);
    const central = this.getReferenceBody(body);
    const relativeVx = body.vx - (central?.vx || 0);
    const relativeVy = body.vy - (central?.vy || 0);
    const relativeVz = body.vz - (central?.vz || 0);
    body.vx = (central?.vx || 0) + relativeVx * factor;
    body.vy = (central?.vy || 0) + relativeVy * factor;
    body.vz = (central?.vz || 0) + relativeVz * factor;
    calculateAccelerations(this.bodies, this.gravityMultiplier);
    this.rescheduleTrailSampling();
    return this.getTelemetry(bodyId);
  }

  setCircularOrbitVelocity(bodyId) {
    return this.setOrbitVelocity(bodyId, 1);
  }

  setEscapeVelocity(bodyId) {
    return this.setOrbitVelocity(bodyId, Math.SQRT2);
  }

  setOrbitVelocity(bodyId, speedMultiplier) {
    const body = this.bodies.find((entry) => entry.id === bodyId);
    if (!body) throw new RangeError(`Unknown body id: ${bodyId}`);
    const central = this.getReferenceBody(body);
    if (!central) throw new RangeError(`No reference body is available for ${bodyId}.`);

    const dx = body.x - central.x;
    const dz = body.z - central.z;
    const radius = Math.hypot(dx, body.y - central.y, dz);
    if (radius <= SOFTENING_AU) throw new RangeError('Cannot set an orbit for bodies at the same position.');

    const mu = GRAVITATIONAL_CONSTANT * this.gravityMultiplier * (central.mass + body.mass);
    const speed = this.gravityMultiplier === 0 ? 0 : Math.sqrt((mu / radius) * speedMultiplier ** 2);
    const currentAngularY = dx * (body.vz - central.vz) - dz * (body.vx - central.vx);
    const direction = currentAngularY < 0 ? -1 : 1;
    const tangentX = direction * -dz / radius;
    const tangentZ = direction * dx / radius;
    body.vx = central.vx + tangentX * speed;
    body.vy = central.vy;
    body.vz = central.vz + tangentZ * speed;
    calculateAccelerations(this.bodies, this.gravityMultiplier);
    this.rescheduleTrailSampling();
    return this.getTelemetry(bodyId);
  }

  addBody({
    id,
    name,
    massEarth,
    xAU,
    yAU,
    zAU,
    vxAUPerDay,
    vyAUPerDay,
    vzAUPerDay,
    radius,
    collisionRadiusAU,
    color,
    isStar = false,
  }) {
    if (this.bodies.some((body) => body.id === id)) {
      throw new RangeError(`A body with id "${id}" already exists.`);
    }
    const body = createNamedBody({
      id,
      name,
      massEarth,
      xAU,
      yAU,
      zAU,
      vxAUPerDay,
      vyAUPerDay,
      vzAUPerDay,
      radius,
      collisionRadiusAU,
      color,
      isStar,
    });
    pushTrailPoint(body);
    this.bodies.push(body);
    this.bodyRevision += 1;
    calculateAccelerations(this.bodies, this.gravityMultiplier);
    this.rescheduleTrailSampling();
    return body;
  }

  previewTrajectory({
    massEarth = 1e-10,
    xAU,
    yAU = 0,
    zAU,
    vxAUPerDay,
    vyAUPerDay = 0,
    vzAUPerDay,
    collisionRadiusAU,
  }, stepCount = 120) {
    if (!Number.isInteger(stepCount) || stepCount < 1 || stepCount > 120) {
      throw new RangeError('Trajectory preview must use between 1 and 120 steps.');
    }
    const candidate = createNamedBody({
      id: 'preview-body',
      name: 'Preview',
      massEarth,
      xAU,
      yAU,
      zAU,
      vxAUPerDay,
      vyAUPerDay,
      vzAUPerDay,
      collisionRadiusAU,
    });
    const bodies = this.bodies.map((body) => ({
      mass: body.mass,
      massEarth: body.massEarth,
      collisionRadiusAU: body.collisionRadiusAU,
      x: body.x,
      y: body.y,
      z: body.z,
      vx: body.vx,
      vy: body.vy,
      vz: body.vz,
      ax: body.ax,
      ay: body.ay,
      az: body.az,
    }));
    const previewBody = {
      mass: candidate.mass,
      massEarth: candidate.massEarth,
      collisionRadiusAU: candidate.collisionRadiusAU,
      x: candidate.x,
      y: candidate.y,
      z: candidate.z,
      vx: candidate.vx,
      vy: candidate.vy,
      vz: candidate.vz,
      ax: 0,
      ay: 0,
      az: 0,
    };
    bodies.push(previewBody);
    calculateAccelerations(bodies, this.gravityMultiplier);

    const central = this.bodies.find((body) => body.isStar) || this.bodies[0];
    const initialDistance = Math.hypot(
      candidate.x - central.x,
      candidate.y - central.y,
      candidate.z - central.z
    );
    const initialSpeed = Math.hypot(
      candidate.vx - central.vx,
      candidate.vy - central.vy,
      candidate.vz - central.vz
    );
    let initiallyColliding = false;
    for (let index = 0; index < bodies.length - 1; index += 1) {
      const massiveBody = bodies[index];
      if (massiveBody.massEarth < 10) continue;
      if (
        Math.hypot(
          previewBody.x - massiveBody.x,
          previewBody.y - massiveBody.y,
          previewBody.z - massiveBody.z
        ) <= previewBody.collisionRadiusAU + massiveBody.collisionRadiusAU
      ) {
        initiallyColliding = true;
        break;
      }
    }
    const specificEnergy =
      0.5 * initialSpeed ** 2 -
      (GRAVITATIONAL_CONSTANT * this.gravityMultiplier * (central.mass + candidate.mass)) /
        Math.max(SOFTENING_AU, initialDistance);
    const points = [{ x: candidate.x, y: candidate.y, z: candidate.z }];
    let outcome = initiallyColliding ? 'collision' : specificEnergy < 0 ? 'bound' : 'escape';
    const dt = FIXED_STEP_DAYS;

    for (let step = 0; !initiallyColliding && step < stepCount; step += 1) {
      for (const body of bodies) {
        body.previousAx = body.ax;
        body.previousAy = body.ay;
        body.previousAz = body.az;
        body.x += body.vx * dt + 0.5 * body.ax * dt * dt;
        body.y += body.vy * dt + 0.5 * body.ay * dt * dt;
        body.z += body.vz * dt + 0.5 * body.az * dt * dt;
      }
      calculateAccelerations(bodies, this.gravityMultiplier);
      for (const body of bodies) {
        body.vx += 0.5 * (body.previousAx + body.ax) * dt;
        body.vy += 0.5 * (body.previousAy + body.ay) * dt;
        body.vz += 0.5 * (body.previousAz + body.az) * dt;
      }

      for (let index = 0; index < bodies.length - 1; index += 1) {
        const massiveBody = bodies[index];
        if (massiveBody.massEarth < 10) continue;
        if (
          Math.hypot(
            previewBody.x - massiveBody.x,
            previewBody.y - massiveBody.y,
            previewBody.z - massiveBody.z
          ) <= previewBody.collisionRadiusAU + massiveBody.collisionRadiusAU
        ) {
          outcome = 'collision';
          break;
        }
      }
      points.push({ x: previewBody.x, y: previewBody.y, z: previewBody.z });
      if (outcome === 'collision') break;
    }

    return { points, outcome, specificEnergy };
  }

  getReferenceBody(body) {
    if (this.presetId === 'earth-satellites' && body.id === 'earth') return null;
    const otherStar = this.bodies.find((entry) => entry.isStar && entry !== body);
    if (body.isStar && otherStar) return otherStar;
    if (this.bodies[0] !== body) return this.bodies.find((entry) => entry.isStar) || this.bodies[0];
    return this.bodies.find((entry) => entry !== body && entry.isStar) ||
      this.bodies.find((entry) => entry !== body);
  }

  setPlaying(isPlaying) {
    this.isPlaying = Boolean(isPlaying);
  }

  setCollisionsEnabled(enabled) {
    this.collisionsEnabled = Boolean(enabled);
  }

  setTimeScale(daysPerSecond) {
    if (!Number.isFinite(daysPerSecond) || daysPerSecond <= 0) {
      throw new RangeError('Time scale must be a positive finite number.');
    }
    this.timeScale = daysPerSecond;
    const trailInterval = this.getTrailSampleIntervalDays();
    this.nextTrailDay = (Math.floor(this.timeDays / trailInterval) + 1) * trailInterval;
    this.rescheduleTrailSampling();
  }

  getTrailSampleIntervalDays(body) {
    if (body) {
      const multipleStars = this.bodies.some((entry) => entry !== body && entry.isStar);
      const central = body.isStar && !multipleStars ? null : this.getReferenceBody(body);
      const orbitalPeriodDays = central && central !== body
        ? orbitalTelemetry(body, central, this.gravityMultiplier).orbitalPeriodDays
        : Infinity;
      const timeWarpInterval = this.timeScale / 25;
      return Number.isFinite(orbitalPeriodDays) && orbitalPeriodDays > 0
        ? Math.max(TRAIL_SAMPLE_DAYS, Math.min(orbitalPeriodDays / 36, timeWarpInterval))
        : Math.max(TRAIL_SAMPLE_DAYS, Math.min(4, timeWarpInterval));
    }
    return Math.max(TRAIL_SAMPLE_DAYS, this.timeScale / 40);
  }

  rescheduleTrailSampling() {
    for (const body of this.bodies) {
      const interval = this.getTrailSampleIntervalDays(body);
      body.trailSampleIntervalDays = interval;
      body.nextTrailDay = (Math.floor(this.timeDays / interval) + 1) * interval;
    }
  }

  advanceFrame(realSeconds) {
    if (!this.isPlaying || !Number.isFinite(realSeconds) || realSeconds <= 0) return 0;
    const frameSeconds = Math.min(realSeconds, 0.05);
    return this.step(frameSeconds * this.timeScale);
  }

  step(deltaDays) {
    if (!Number.isFinite(deltaDays) || deltaDays < 0) {
      throw new RangeError('Step duration must be a non-negative finite number of days.');
    }

    this.accumulatorDays += deltaDays;
    const fixedStepDays = this.timeScale >= HIGH_SPEED_TIME_SCALE
      ? HIGH_SPEED_FIXED_STEP_DAYS
      : FIXED_STEP_DAYS;
    const stepTolerance = Number.EPSILON * Math.max(this.accumulatorDays, fixedStepDays) * 128;
    let steps = 0;
    while (this.accumulatorDays + stepTolerance >= fixedStepDays) {
      this.integrateFixedStep(fixedStepDays);
      this.accumulatorDays = Math.max(0, this.accumulatorDays - fixedStepDays);
      steps += 1;
    }
    return steps;
  }

  integrateFixedStep(dt) {
    const substepCount = this.hasCloseApproachWithinStep(dt) ? ADAPTIVE_SUBSTEP_COUNT : 1;
    const substepDays = dt / substepCount;
    for (let substep = 0; substep < substepCount; substep += 1) {
      this.integrateVelocityVerletStep(substepDays);
      this.resolveCollisions();
    }
  }

  resolveCollisions() {
    if (!this.collisionsEnabled || this.bodies.length < 2) return;
    let mergedAny = false;

    for (let firstIndex = 0; firstIndex < this.bodies.length; firstIndex += 1) {
      let first = this.bodies[firstIndex];
      for (let secondIndex = firstIndex + 1; secondIndex < this.bodies.length;) {
        const second = this.bodies[secondIndex];
        const distance = Math.hypot(
          second.x - first.x,
          second.y - first.y,
          second.z - first.z
        );
        if (distance > first.collisionRadiusAU + second.collisionRadiusAU) {
          secondIndex += 1;
          continue;
        }

        const firstIsBlackHole = astrophysicalType(first) === 'black-hole';
        const secondIsBlackHole = astrophysicalType(second) === 'black-hole';
        const survivor = firstIsBlackHole
          ? secondIsBlackHole && second.mass > first.mass
            ? second
            : first
          : secondIsBlackHole
            ? second
            : first.mass >= second.mass
              ? first
              : second;
        const consumed = survivor === first ? second : first;
        const consumedType = astrophysicalType(consumed);
        const survivorType = astrophysicalType(survivor);
        const eventType = firstIsBlackHole && secondIsBlackHole
          ? 'black-hole-merger'
          : firstIsBlackHole || secondIsBlackHole
            ? 'black-hole-absorption'
            : survivorType === 'red-giant' && consumedType !== 'star'
                          ? 'red-giant-absorption'
                          : survivorType === 'star' && consumedType === 'planet'
                          ? 'stellar-absorption'
                          : 'collision';
        const firstBodyId = first.id;
        const secondBodyId = second.id;
        const collidedBodyNames = [first.name, second.name];
        const totalMass = first.mass + second.mass;
        const collisionPosition = {
          x: (first.mass * first.x + second.mass * second.x) / totalMass,
          y: (first.mass * first.y + second.mass * second.y) / totalMass,
          z: (first.mass * first.z + second.mass * second.z) / totalMass,
        };
        const collisionVelocity = {
          x: (first.mass * first.vx + second.mass * second.vx) / totalMass,
          y: (first.mass * first.vy + second.mass * second.vy) / totalMass,
          z: (first.mass * first.vz + second.mass * second.vz) / totalMass,
        };

        survivor.x = collisionPosition.x;
        survivor.y = collisionPosition.y;
        survivor.z = collisionPosition.z;
        survivor.vx = collisionVelocity.x;
        survivor.vy = collisionVelocity.y;
        survivor.vz = collisionVelocity.z;
        survivor.mass = totalMass;
        survivor.massEarth = totalMass * EARTH_MASSES_PER_SOLAR_MASS;
        survivor.isBlackHole =
                  astrophysicalClass({
                    massEarth: survivor.massEarth,
                    isStar: survivor.isStar,
                  }) === 'black-hole';
        survivor.baseMass = totalMass;
        survivor.baseMassEarth = survivor.massEarth;
        survivor.massMultiplier = 1;
        survivor.radius = Math.cbrt(first.radius ** 3 + second.radius ** 3);
        survivor.baseCollisionRadiusAU = Math.cbrt(
          first.collisionRadiusAU ** 3 + second.collisionRadiusAU ** 3
        );
        survivor.collisionRadiusAU = collisionRadiusForMass(survivor, survivor.massEarth);
        this.bodies.splice(secondIndex, 1);
        if (survivor === second) {
          this.bodies[firstIndex] = survivor;
          first = survivor;
        }

        this.collisionEvents.push({
          id: this.nextCollisionEventId,
          timeDays: this.timeDays,
          firstBodyId,
          secondBodyId,
          bodyNames: collidedBodyNames,
          survivorBodyId: survivor.id,
          eventType,
          absorbedClass: consumedType,
          x: collisionPosition.x,
          y: collisionPosition.y,
          z: collisionPosition.z,
          massEarth: survivor.massEarth,
        });
        this.nextCollisionEventId += 1;
        this.collisionEvents = this.collisionEvents.slice(-16);
        this.bodyRevision += 1;
        pushTrailPoint(survivor);
        mergedAny = true;
      }
    }

    if (mergedAny) {
      calculateAccelerations(this.bodies, this.gravityMultiplier);
      this.rescheduleTrailSampling();
    }
  }

  hasCloseApproachWithinStep(dt) {
    const thresholdSquared = ADAPTIVE_SUBSTEP_DISTANCE_AU ** 2;
    for (let i = 0; i < this.bodies.length; i += 1) {
      const first = this.bodies[i];
      for (let j = i + 1; j < this.bodies.length; j += 1) {
        const second = this.bodies[j];
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const dz = second.z - first.z;
        const dvx = second.vx - first.vx;
        const dvy = second.vy - first.vy;
        const dvz = second.vz - first.vz;
        const relativeSpeedSquared = dvx * dvx + dvy * dvy + dvz * dvz;
        const closestTime = relativeSpeedSquared > 0
          ? Math.max(0, Math.min(dt, -(dx * dvx + dy * dvy + dz * dvz) / relativeSpeedSquared))
          : 0;
        const closestX = dx + dvx * closestTime;
        const closestY = dy + dvy * closestTime;
        const closestZ = dz + dvz * closestTime;
        if (closestX * closestX + closestY * closestY + closestZ * closestZ < thresholdSquared) {
          return true;
        }
      }
    }
    return false;
  }

  integrateVelocityVerletStep(dt) {
    for (const body of this.bodies) {
      body.previousAx = body.ax;
      body.previousAy = body.ay;
      body.previousAz = body.az;

      body.x += body.vx * dt + 0.5 * body.ax * dt * dt;
      body.y += body.vy * dt + 0.5 * body.ay * dt * dt;
      body.z += body.vz * dt + 0.5 * body.az * dt * dt;
    }

    calculateAccelerations(this.bodies, this.gravityMultiplier);

    for (const body of this.bodies) {
      body.vx += 0.5 * (body.previousAx + body.ax) * dt;
      body.vy += 0.5 * (body.previousAy + body.ay) * dt;
      body.vz += 0.5 * (body.previousAz + body.az) * dt;
    }

    this.timeDays += dt;
    if (this.timeDays >= this.nextTrailDay) {
      const trailInterval = this.getTrailSampleIntervalDays();
      this.nextTrailDay = (Math.floor(this.timeDays / trailInterval) + 1) * trailInterval;
    }
    for (const body of this.bodies) {
      if (this.timeDays < body.nextTrailDay) continue;
      pushTrailPoint(body);
      body.trailSampleIntervalDays = this.getTrailSampleIntervalDays(body);
      body.nextTrailDay =
        (Math.floor(this.timeDays / body.trailSampleIntervalDays) + 1) *
        body.trailSampleIntervalDays;
    }
  }

  getTelemetry(selectedBodyId = 'earth') {
    let totalKineticEnergy = 0;
    let totalPotentialEnergy = 0;
    let momentumX = 0;
    let momentumY = 0;
    let momentumZ = 0;
    let angularX = 0;
    let angularY = 0;
    let angularZ = 0;

    for (const body of this.bodies) {
      const speedSquared = body.vx * body.vx + body.vy * body.vy + body.vz * body.vz;
      totalKineticEnergy += 0.5 * body.mass * speedSquared;
      momentumX += body.mass * body.vx;
      momentumY += body.mass * body.vy;
      momentumZ += body.mass * body.vz;
      angularX += body.mass * (body.y * body.vz - body.z * body.vy);
      angularY += body.mass * (body.z * body.vx - body.x * body.vz);
      angularZ += body.mass * (body.x * body.vy - body.y * body.vx);
    }

    for (let i = 0; i < this.bodies.length; i += 1) {
      const first = this.bodies[i];
      for (let j = i + 1; j < this.bodies.length; j += 1) {
        const second = this.bodies[j];
        const distance = Math.sqrt(
          (second.x - first.x) ** 2 +
            (second.y - first.y) ** 2 +
            (second.z - first.z) ** 2 +
            SOFTENING_AU * SOFTENING_AU
        );
        totalPotentialEnergy -=
          (GRAVITATIONAL_CONSTANT * this.gravityMultiplier * first.mass * second.mass) / distance;
      }
    }

    const sun = this.bodies.find((entry) => entry.isStar) || this.bodies[0];
    const body = this.bodies.find((entry) => entry.id === selectedBodyId) || sun;
    const central = this.getReferenceBody(body) || sun;
    const dx = body.x - central.x;
    const dy = body.y - central.y;
    const dz = body.z - central.z;
    const relativeVx = body.vx - central.vx;
    const relativeVy = body.vy - central.vy;
    const relativeVz = body.vz - central.vz;
    const relativeSpeed = Math.hypot(relativeVx, relativeVy, relativeVz);
    const orbitalEnergy =
      body === central
        ? 0
        : body.mass * (
            0.5 * relativeSpeed ** 2 -
            (GRAVITATIONAL_CONSTANT * this.gravityMultiplier * (central.mass + body.mass)) /
              Math.max(SOFTENING_AU, Math.hypot(dx, dy, dz))
          );
    const bodyTelemetry = body === sun
      ? { semiMajorAxisAU: 0, eccentricity: 0, orbitalPeriodDays: Infinity }
      : orbitalTelemetry(body, sun, this.gravityMultiplier);

    return {
      time: this.timeDays,
      timeDays: this.timeDays,
      selectedBody: {
        id: body.id,
        name: body.name,
        massEarth: body.massEarth,
        astrophysicalClass: astrophysicalType(body),
                classLabel: astrophysicalClassLabel(body),
                radiusKm: bodyRadiusInfo(body).radiusKm,
                schwarzschildRadiusKm: body.isBlackHole ? schwarzschildRadiusKm(body.massEarth) : 0,
                isStar: body.isStar,
        isBlackHole: body.isBlackHole,
        speedKmPerSecond: relativeSpeed * 1731.4568368,
        accelerationMetersPerSecondSquared: Math.hypot(body.ax, body.ay, body.az) * 20.039,
        kineticEnergy: 0.5 * body.mass * (body.vx ** 2 + body.vy ** 2 + body.vz ** 2),
        potentialEnergy: body === sun
          ? totalPotentialEnergy
          : -(GRAVITATIONAL_CONSTANT * this.gravityMultiplier * sun.mass * body.mass) /
            Math.max(SOFTENING_AU, Math.hypot(body.x - sun.x, body.y - sun.y, body.z - sun.z)),
        orbitalEnergy,
        ...bodyTelemetry,
      },
      bodies: this.bodies.map((entry) => ({
        id: entry.id,
        name: entry.name,
        mass: entry.mass,
        massEarth: entry.massEarth,
        radius: entry.radius,
        collisionRadiusAU: entry.collisionRadiusAU,
        isStar: entry.isStar,
                color: entry.color,
                astrophysicalClass: astrophysicalClass(entry),
                radiusKm: bodyRadiusInfo(entry).radiusKm,
        xAU: entry.x,
        yAU: entry.y,
        zAU: entry.z,
        vxAUPerDay: entry.vx,
        vyAUPerDay: entry.vy,
        vzAUPerDay: entry.vz,
        axAUPerDaySquared: entry.ax,
        ayAUPerDaySquared: entry.ay,
        azAUPerDaySquared: entry.az,
      })),
      totalKineticEnergy,
      totalPotentialEnergy,
      totalEnergy: totalKineticEnergy + totalPotentialEnergy,
      totalMomentum: {
        x: momentumX,
        y: momentumY,
        z: momentumZ,
        magnitude: Math.hypot(momentumX, momentumY, momentumZ),
      },
      angularMomentum: {
        x: angularX,
        y: angularY,
        z: angularZ,
        magnitude: Math.hypot(angularX, angularY, angularZ),
      },
      collisionsEnabled: this.collisionsEnabled,
      collisionEvents: this.collisionEvents.map((event) => ({ ...event })),
    };
  }
}

export const SOLAR_SYSTEM_FIXED_STEP_DAYS = FIXED_STEP_DAYS;
export const SOLAR_SYSTEM_TRAIL_CAPACITY = TRAIL_CAPACITY;
