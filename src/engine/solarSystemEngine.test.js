import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SolarSystemEngine,
  SOLAR_SYSTEM_FIXED_STEP_DAYS,
} from './solarSystemEngine.js';
import {
  redGiantEnvelopeRadiusKm,
  schwarzschildRadiusKm,
  stellarRadiusAU,
  stellarRadiusKm,
} from './astrophysics.js';

test('starts with the Sun and eight planets and reports Earth orbital telemetry', () => {
  const engine = new SolarSystemEngine();
  const telemetry = engine.getTelemetry('earth');

  assert.equal(telemetry.bodies.length, 9);
  assert.equal(telemetry.time, 0);
  assert.ok(telemetry.selectedBody.orbitalPeriodDays > 300);
  assert.ok(telemetry.selectedBody.orbitalPeriodDays < 400);

  engine.loadPreset('earth-satellites');
  engine.step(1);
  assert.equal(engine.bodies.length, 4);
});

test('initializes the eight planets at specified Keplerian perihelia and inclinations', () => {
  const engine = new SolarSystemEngine();
  const sun = engine.bodies.find((body) => body.id === 'sun');

  for (const body of engine.bodies.filter((entry) => entry.orbitAU)) {
    const dx = body.x - sun.x;
    const dy = body.y - sun.y;
    const dz = body.z - sun.z;
    const vx = body.vx - sun.vx;
    const vy = body.vy - sun.vy;
    const vz = body.vz - sun.vz;
    const distance = Math.hypot(dx, dy, dz);
    const speed = Math.hypot(vx, vy, vz);
    const angularY = dz * vx - dx * vz;
    const angularZ = dx * vy - dy * vx;
    const perihelion = body.orbitAU * (1 - body.eccentricity);
    const inclinationDegrees =
      (Math.acos(-angularY / Math.hypot(angularY, angularZ)) * 180) / Math.PI;
    const expectedSpeed = Math.sqrt(
      (2.959122082855911e-4 / body.orbitAU) *
        ((1 + body.eccentricity) / (1 - body.eccentricity))
    );

    assert.ok(Math.abs(distance - perihelion) < 1e-12, `${body.id} perihelion`);
    assert.ok(Math.abs(speed - expectedSpeed) < 1e-12, `${body.id} vis-viva speed`);
    assert.ok(
      Math.abs(inclinationDegrees - body.inclinationDegrees) < 1e-8,
      `${body.id} inclination`
    );
    assert.ok(
      Math.abs(engine.getTelemetry(body.id).selectedBody.eccentricity - body.eccentricity) < 1e-5,
      `${body.id} reported eccentricity`
    );
  }
  assert.ok(engine.bodies.find((body) => body.id === 'mercury').y !== 0);
  assert.equal(sun.radius, 0.38);
});

test('conserves total energy and momentum over one Earth year', () => {
  const engine = new SolarSystemEngine();
  const initial = engine.getTelemetry();

  engine.step(365.25);

  const after = engine.getTelemetry();
  const relativeEnergyDrift = Math.abs(after.totalEnergy - initial.totalEnergy) / Math.abs(initial.totalEnergy);
  assert.ok(relativeEnergyDrift < 1e-6);
  assert.ok(after.totalMomentum.magnitude < 1e-8);
  assert.ok(after.bodies.every((body) => [body.xAU, body.yAU, body.zAU].every(Number.isFinite)));
});

test('pausing stops frame advancement and reset restores the initial state', () => {
  const engine = new SolarSystemEngine();
  const initialEarth = engine.getTelemetry('earth').bodies.find((body) => body.id === 'earth');

  engine.setPlaying(false);
  engine.advanceFrame(0.05);
  assert.equal(engine.timeDays, 0);

  engine.step(1);
  engine.reset();
  const resetEarth = engine.getTelemetry('earth').bodies.find((body) => body.id === 'earth');

  assert.equal(engine.timeDays, 0);
  assert.equal(engine.isPlaying, true);
  assert.equal(resetEarth.xAU, initialEarth.xAU);
  assert.equal(resetEarth.zAU, initialEarth.zAU);
});

test('rejects invalid time steps and time scales', () => {
  const engine = new SolarSystemEngine();

  assert.throws(() => engine.step(-1), RangeError);
  assert.throws(() => engine.step(Number.NaN), RangeError);
  assert.throws(() => engine.setTimeScale(0), RangeError);
});

test('high time scales use larger stable steps and adapt trail sampling', () => {
  const engine = new SolarSystemEngine();
  engine.setTimeScale(365);
  assert.equal(engine.getTrailSampleIntervalDays(), 9.125);
  assert.equal(engine.nextTrailDay, 9.125);
  assert.equal(engine.step(1 / 24), 1);
  assert.equal(engine.timeDays, 1 / 24);

  engine.setTimeScale(1825);
  assert.equal(engine.getTrailSampleIntervalDays(), 45.625);
  assert.equal(engine.nextTrailDay, 45.625);
  for (const bodyId of ['mercury', 'venus', 'earth', 'mars']) {
    const body = engine.bodies.find((entry) => entry.id === bodyId);
    const orbitalPeriodDays = engine.getTelemetry(bodyId).selectedBody.orbitalPeriodDays;
    assert.ok(body.trailSampleIntervalDays >= 0.5);
    assert.ok(body.trailSampleIntervalDays <= orbitalPeriodDays / 36);
  }
  const earth = engine.bodies.find((body) => body.id === 'earth');
  engine.step(45.7);
  assert.ok(earth.trailCount > 2);
  engine.step(45);
  const mercury = engine.bodies.find((body) => body.id === 'mercury');
  assert.ok(mercury.trailCount >= 32);

  const frameEngine = new SolarSystemEngine();
  frameEngine.setTimeScale(1825);
  frameEngine.advanceFrame(0.05);
  assert.ok(Math.abs(frameEngine.timeDays - 91.25) < 1e-10);
});

test('gravity and body-mass controls update the force and energy model', () => {
  const engine = new SolarSystemEngine();
  const earth = engine.bodies.find((body) => body.id === 'earth');
  const sun = engine.bodies.find((body) => body.id === 'sun');
  const originalMass = earth.mass;

  engine.setGravityMultiplier(0);
  const zeroGravity = engine.getTelemetry('earth');
  assert.equal(zeroGravity.totalPotentialEnergy, 0);
  assert.ok(engine.bodies.every((body) => body.ax === 0 && body.ay === 0 && body.az === 0));

  engine.setGravityMultiplier(1);
  const originalSunAcceleration = [sun.ax, sun.ay, sun.az];
  engine.setBodyMassMultiplier('earth', 2);
  assert.equal(earth.mass, originalMass * 2);
  assert.equal(engine.getTelemetry('earth').selectedBody.massEarth, 2);
  assert.notDeepEqual([sun.ax, sun.ay, sun.az], originalSunAcceleration);
  assert.throws(() => engine.setGravityMultiplier(2.51), RangeError);
  assert.throws(() => engine.setBodyMassMultiplier('earth', 0), RangeError);
});

test('absolute Earth and solar mass setters preserve position and velocity', () => {
  const engine = new SolarSystemEngine();
  const earth = engine.bodies.find((body) => body.id === 'earth');
  const sun = engine.bodies.find((body) => body.id === 'sun');
  const initialState = [earth.x, earth.y, earth.z, earth.vx, earth.vy, earth.vz];
  const initialSunAcceleration = [sun.ax, sun.ay, sun.az];

  engine.setBodyMassEarth('earth', 1000);
  assert.equal(earth.massEarth, 1000);
  assert.deepEqual([earth.x, earth.y, earth.z, earth.vx, earth.vy, earth.vz], initialState);
  assert.notDeepEqual([sun.ax, sun.ay, sun.az], initialSunAcceleration);

  engine.setBodyMassSolar('sun', 1.5);
  assert.equal(sun.mass, 1.5);
  assert.equal(sun.massEarth, 1.5 * 332946);
  assert.throws(() => engine.setBodyMassEarth('earth', 0.000099), RangeError);
  assert.throws(() => engine.setBodyMassSolar('sun', Number.NaN), RangeError);
});

test('expanded stellar collision radii immediately absorb engulfed planets', () => {
  const engine = new SolarSystemEngine();
  const sun = engine.bodies.find((body) => body.id === 'sun');
  const mercury = engine.bodies.find((body) => body.id === 'mercury');
  const initialSolarRadius = sun.collisionRadiusAU;
  mercury.x = sun.x + 0.0055;
  mercury.y = sun.y;
  mercury.z = sun.z;

  const expandedMassEarth = 1.4 * 332946;
    const expectedMomentumX = expandedMassEarth * sun.vx + mercury.massEarth * mercury.vx;
    engine.setBodyMassEarth('sun', expandedMassEarth);

    const mergedVolumeRadius = Math.cbrt(
      (initialSolarRadius * Math.cbrt(1.4)) ** 3 + mercury.collisionRadiusAU ** 3
    );
    const expectedSolarRadius = Math.max(
      mergedVolumeRadius,
      stellarRadiusAU(sun.massEarth)
    );
    assert.ok(Math.abs(sun.collisionRadiusAU - expectedSolarRadius) < 1e-12);
    assert.ok(!engine.bodies.some((body) => body.id === 'mercury'));
    assert.ok(Math.abs(sun.massEarth - expandedMassEarth - mercury.massEarth) < 1e-6);
    assert.ok(Math.abs(sun.vx * sun.massEarth - expectedMomentumX) < 1e-10);
    assert.equal(engine.getTelemetry().collisionEvents.at(-1).eventType, 'stellar-absorption');
});

test('mass telemetry classifies ignition and black-hole thresholds', () => {
  const engine = new SolarSystemEngine();
  engine.setBodyMassEarth('earth', 26600);
  assert.equal(engine.getTelemetry('earth').selectedBody.astrophysicalClass, 'star');
  engine.setBodyMassEarth('earth', 1_000_000);
  assert.equal(engine.getTelemetry('earth').selectedBody.astrophysicalClass, 'black-hole');
});

test('velocity controls set circular and escape speeds relative to the reference body', () => {
  const engine = new SolarSystemEngine();
  const earth = engine.bodies.find((body) => body.id === 'earth');
  const sun = engine.bodies.find((body) => body.id === 'sun');

  engine.setCircularOrbitVelocity('earth');
  const circularSpeed = Math.hypot(earth.vx - sun.vx, earth.vy - sun.vy, earth.vz - sun.vz);
  const radialVelocity = (earth.x - sun.x) * (earth.vx - sun.vx) +
    (earth.y - sun.y) * (earth.vy - sun.vy) +
    (earth.z - sun.z) * (earth.vz - sun.vz);
  assert.ok(Math.abs(radialVelocity) < 1e-12);

  engine.setEscapeVelocity('earth');
  const escapeSpeed = Math.hypot(earth.vx - sun.vx, earth.vy - sun.vy, earth.vz - sun.vz);
  assert.ok(Math.abs(escapeSpeed / circularSpeed - Math.SQRT2) < 1e-12);

  engine.applyVelocityMultiplier('earth', 0.5);
  const reducedSpeed = Math.hypot(earth.vx - sun.vx, earth.vy - sun.vy, earth.vz - sun.vz);
  assert.ok(Math.abs(reducedSpeed / escapeSpeed - 0.5) < 1e-12);
});

test('presets load their expected bodies and custom bodies receive trail storage', () => {
  const engine = new SolarSystemEngine();
  const expectedCounts = {
      'solar-system': 9,
      'binary-star': 3,
      'binary-stable': 3,
      'elliptical-comet': 2,
      'passing-star': 10,
      'gravity-assist': 4,
      'three-body-chaos': 3,
      'earth-satellites': 4,
      'comets-asteroids': 34,
    };

  for (const [presetId, bodyCount] of Object.entries(expectedCounts)) {
    engine.loadPreset(presetId);
    assert.equal(engine.bodies.length, bodyCount);
    assert.equal(engine.presetId, presetId);
  }

  engine.loadPreset('solar-system');
  const body = engine.addBody({
    id: 'test-comet',
    name: 'Test kometa',
    massEarth: 1e-9,
    xAU: 2,
    yAU: 0,
    zAU: 1,
    vxAUPerDay: -0.01,
    vyAUPerDay: 0,
    vzAUPerDay: 0.02,
  });
  assert.equal(body.trail.length, 1024 * 3);
  assert.deepEqual([body.x, body.y, body.z], [2, 0, 1]);
  assert.throws(() => engine.addBody({
    id: 'test-comet',
    name: 'Duplicate',
    massEarth: 1,
    xAU: 0,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
  }), RangeError);

  engine.loadPreset('comets-asteroids');
  const halley = engine.bodies.find((entry) => entry.id === 'halley');
  const beltAsteroids = engine.bodies.filter((entry) => entry.id.startsWith('asteroid-'));
  const sun = engine.bodies.find((entry) => entry.id === 'sun');
  const halleyDistance = Math.hypot(halley.x - sun.x, halley.y - sun.y, halley.z - sun.z);
  assert.ok(Math.abs(halleyDistance - 17.8 * (1 - 0.967)) < 1e-12);
  assert.ok(Math.abs(engine.getTelemetry('halley').selectedBody.eccentricity - 0.967) < 1e-5);
  assert.equal(halley.hideLabel, false);
  assert.equal(beltAsteroids.length, 24);
  assert.ok(beltAsteroids.every((body) => body.hideLabel));
});

test('new presets use stable binaries, eccentric comets and unbound passing stars', () => {
  const engine = new SolarSystemEngine();

  engine.loadPreset('binary-stable');
  assert.equal(engine.bodies.length, 3);
  assert.equal(engine.bodies.filter((body) => body.isStar).length, 2);
  const binaryPlanet = engine.bodies.find((body) => body.id === 'binary-planet');
  assert.ok(binaryPlanet);
  for (let index = 0; index < 500; index += 1) {
    engine.step(SOLAR_SYSTEM_FIXED_STEP_DAYS);
  }
  assert.ok(engine.bodies.some((body) => body.id === 'binary-planet'));

  engine.loadPreset('elliptical-comet');
  assert.equal(engine.bodies.length, 2);
  const comet = engine.bodies.find((body) => body.id === 'comet');
  assert.ok(comet);
  const cometTelemetry = engine.getTelemetry('comet');
  assert.ok(cometTelemetry.selectedBody.eccentricity > 0.9);
  assert.ok(cometTelemetry.selectedBody.semiMajorAxisAU > 9);

  engine.loadPreset('passing-star');
  assert.equal(engine.bodies.length, 10);
  const star = engine.bodies.find((body) => body.id === 'passing-star');
  const sun = engine.bodies.find((body) => body.id === 'sun');
  assert.ok(star && sun);
  assert.ok(engine.getTelemetry('passing-star').selectedBody.orbitalEnergy > 0);
  let minDistanceAU = Infinity;
  for (let index = 0; index < 20000; index += 1) {
    engine.step(SOLAR_SYSTEM_FIXED_STEP_DAYS);
    minDistanceAU = Math.min(
      minDistanceAU,
      Math.hypot(star.x - sun.x, star.y - sun.y, star.z - sun.z)
    );
  }
  assert.ok(minDistanceAU < 6);
});

test('inelastic collisions merge mass and conserve linear momentum', () => {
  const engine = new SolarSystemEngine();
  engine.setGravityMultiplier(0);
  engine.addBody({
    id: 'collision-small',
    name: 'Kichik jism',
    massEarth: 100,
    xAU: 60,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0.01,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    radius: 0.08,
    collisionRadiusAU: 0.01,
  });

  engine.addBody({
    id: 'collision-large',
    name: 'Katta jism',
    massEarth: 200,
    xAU: 60.015,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: -0.02,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    radius: 0.1,
    collisionRadiusAU: 0.01,
  });
  const beforeMomentum = (100 * 0.01) + (200 * -0.02);
  engine.step(SOLAR_SYSTEM_FIXED_STEP_DAYS);

  const merged = engine.bodies.find((body) => body.id === 'collision-large');
  const event = engine.getTelemetry().collisionEvents.at(-1);
  assert.ok(Math.abs(merged.massEarth - 300) < 1e-10);
  assert.ok(Math.abs(merged.vx * 300 - beforeMomentum) < 1e-10);
  assert.equal(engine.bodies.some((body) => body.id === 'collision-small'), false);
  assert.equal(event.bodyNames.includes('Kichik jism'), true);

  engine.reset();
  engine.setGravityMultiplier(0);
  engine.setCollisionsEnabled(false);
  engine.addBody({
    id: 'disabled-collision-a',
    name: 'Jism A',
    massEarth: 1,
    xAU: 60,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.01,
  });
  engine.addBody({
    id: 'disabled-collision-b',
    name: 'Jism B',
    massEarth: 1,
    xAU: 60.01,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.01,
  });
  engine.step(SOLAR_SYSTEM_FIXED_STEP_DAYS);
  assert.equal(engine.getTelemetry().collisionsEnabled, false);
  assert.ok(engine.bodies.some((body) => body.id === 'disabled-collision-a'));
  assert.ok(engine.bodies.some((body) => body.id === 'disabled-collision-b'));
});

test('black holes absorb more massive stars and two black holes merge into the heavier one', () => {
  const engine = new SolarSystemEngine();
  engine.addBody({
    id: 'test-black-hole',
    name: 'Qora tuynuk',
    massEarth: 1_000_000,
    xAU: 100,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0.01,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.1,
  });
  engine.addBody({
    id: 'test-heavy-star',
        name: 'Yulduz',
        massEarth: 1.4 * 332946,
    xAU: 100.15,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: -0.02,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.1,
    isStar: true,
  });

  const expectedAbsorptionMomentum =
      1_000_000 * 0.01 + (1.4 * 332946) * -0.02;
  engine.resolveCollisions();
  const absorbedBlackHole = engine.bodies.find((body) => body.id === 'test-black-hole');
  const absorptionEvent = engine.getTelemetry().collisionEvents.at(-1);
  assert.ok(!engine.bodies.some((body) => body.id === 'test-heavy-star'));
  assert.ok(Math.abs(absorbedBlackHole.massEarth - (1_000_000 + 1.4 * 332946)) < 1e-6);
  assert.ok(absorbedBlackHole.collisionRadiusAU > 0.1);
  assert.ok(
    Math.abs(absorbedBlackHole.vx * absorbedBlackHole.massEarth - expectedAbsorptionMomentum) <
      1e-8
  );
  assert.equal(absorptionEvent.eventType, 'black-hole-absorption');
  assert.equal(absorptionEvent.absorbedClass, 'star');

  const binaryEngine = new SolarSystemEngine();
  const expectedBinaryMomentum = 1_200_000 * 0.01 + 1_500_000 * -0.02;
  binaryEngine.addBody({
    id: 'black-hole-light',
    name: 'Qora tuynuk A',
    massEarth: 1_200_000,
    xAU: 100,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0.01,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.1,
  });
  binaryEngine.addBody({
    id: 'black-hole-heavy',
    name: 'Qora tuynuk B',
    massEarth: 1_500_000,
    xAU: 100.15,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: -0.02,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
    collisionRadiusAU: 0.1,
  });

  binaryEngine.resolveCollisions();
  assert.ok(!binaryEngine.bodies.some((body) => body.id === 'black-hole-light'));
  assert.equal(
    binaryEngine.getTelemetry().collisionEvents.at(-1).survivorBodyId,
    'black-hole-heavy'
  );
  assert.equal(
    binaryEngine.bodies.find((body) => body.id === 'black-hole-heavy').massEarth,
    2_700_000
  );
  const mergedBlackHole = binaryEngine.bodies.find((body) => body.id === 'black-hole-heavy');
  assert.ok(
    Math.abs(mergedBlackHole.vx * mergedBlackHole.massEarth - expectedBinaryMomentum) < 1e-8
  );
});

test('trajectory preview is bounded, color-classified, and does not mutate live bodies', () => {
  const engine = new SolarSystemEngine();
  const stateBefore = engine.bodies.map((body) => [body.x, body.y, body.z, body.vx, body.vy, body.vz]);
  const preview = engine.previewTrajectory({
    xAU: 1.2,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0,
    vyAUPerDay: 0,
    vzAUPerDay: 0.01,
  });
  assert.equal(preview.points.length, 121);
  assert.equal(preview.outcome, 'bound');
  assert.deepEqual(
    engine.bodies.map((body) => [body.x, body.y, body.z, body.vx, body.vy, body.vz]),
    stateBefore
  );
  assert.equal(engine.previewTrajectory({
    xAU: 60,
    yAU: 0,
    zAU: 0,
    vxAUPerDay: 0.2,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
  }).outcome, 'escape');
  const sun = engine.bodies.find((body) => body.id === 'sun');
  assert.equal(engine.previewTrajectory({
    xAU: sun.x,
    yAU: sun.y,
    zAU: sun.z,
    vxAUPerDay: 0,
    vyAUPerDay: 0,
    vzAUPerDay: 0,
  }).outcome, 'collision');
  assert.throws(() => engine.previewTrajectory({
    xAU: 1,
    zAU: 0,
    vxAUPerDay: 0,
    vzAUPerDay: 0,
  }, 121), RangeError);
});

test('presets use a barycentric frame and zero gravity reports unbound orbits safely', () => {
  const engine = new SolarSystemEngine();

  for (const presetId of [
    'solar-system',
    'binary-star',
    'gravity-assist',
    'three-body-chaos',
    'earth-satellites',
  ]) {
    engine.loadPreset(presetId);
    const totalMass = engine.bodies.reduce((sum, body) => sum + body.mass, 0);
    const center = engine.bodies.reduce(
      (sum, body) => ({
        x: sum.x + body.mass * body.x,
        y: sum.y + body.mass * body.y,
        z: sum.z + body.mass * body.z,
        momentumX: sum.momentumX + body.mass * body.vx,
        momentumY: sum.momentumY + body.mass * body.vy,
        momentumZ: sum.momentumZ + body.mass * body.vz,
      }),
      { x: 0, y: 0, z: 0, momentumX: 0, momentumY: 0, momentumZ: 0 }
    );

    assert.ok(Math.abs(center.x / totalMass) < 1e-12, `${presetId} x center`);
    assert.ok(Math.abs(center.y / totalMass) < 1e-12, `${presetId} y center`);
    assert.ok(Math.abs(center.z / totalMass) < 1e-12, `${presetId} z center`);
    assert.ok(Math.hypot(center.momentumX, center.momentumY, center.momentumZ) < 1e-12, `${presetId} momentum`);
    if (presetId === 'earth-satellites') {
      const earth = engine.bodies.find((body) => body.id === 'earth');
      assert.deepEqual([earth.x, earth.y, earth.z], [0, 0, 0]);
    }
  }

  engine.loadPreset('solar-system');
  engine.setGravityMultiplier(0);
  const earth = engine.getTelemetry('earth').selectedBody;
  assert.equal(earth.semiMajorAxisAU, Infinity);
  assert.equal(earth.eccentricity, Infinity);
  assert.equal(earth.orbitalPeriodDays, Infinity);
});

test('close encounters divide each fixed step into eight Verlet microsteps', () => {
  const engine = new SolarSystemEngine();
  const sun = engine.bodies.find((body) => body.id === 'sun');
  const mercury = engine.bodies.find((body) => body.id === 'mercury');
  mercury.x = sun.x + 0.07;
  mercury.y = sun.y;
  mercury.z = sun.z;
  const durations = [];
  const integrate = engine.integrateVelocityVerletStep.bind(engine);
  engine.integrateVelocityVerletStep = (dt) => {
    durations.push(dt);
    integrate(dt);
  };

  assert.equal(engine.step(SOLAR_SYSTEM_FIXED_STEP_DAYS), 1);
  assert.equal(durations.length, 8);
    assert.ok(durations.every((dt) => Math.abs(dt - SOLAR_SYSTEM_FIXED_STEP_DAYS / 8) < 1e-15));
  });

  test('astrophysical classes and physical radii follow the shared formulas', () => {
    const engine = new SolarSystemEngine();
    // Supergiant envelopes reach ~4.6 AU, so collisions would merge the test
    // body with the Sun before the radius/class assertions run.
    engine.setCollisionsEnabled(false);
    const classOf = (massEarth) => {
      engine.setBodyMassEarth('earth', massEarth);
      return engine.getTelemetry('earth').selectedBody.astrophysicalClass;
    };

    assert.equal(classOf(26_599), 'planet');
    assert.equal(classOf(26_600), 'star');
    assert.equal(classOf(499_999), 'star');
    assert.equal(classOf(500_000), 'red-giant');
    assert.equal(classOf(999_999), 'red-giant');
    assert.equal(classOf(1_000_000), 'black-hole');

    engine.setBodyMassEarth('earth', 1.4 * 332946);
    let body = engine.getTelemetry('earth').selectedBody;
    assert.equal(body.astrophysicalClass, 'star');
    assert.ok(Math.abs(body.radiusKm - stellarRadiusKm(1.4 * 332946)) < 1e-6);

    engine.setBodyMassEarth('earth', 500_000);
    body = engine.getTelemetry('earth').selectedBody;
    assert.equal(body.astrophysicalClass, 'red-giant');
    assert.ok(Math.abs(body.radiusKm - redGiantEnvelopeRadiusKm(500_000)) < 1e-6);
    assert.ok(Math.abs(body.radiusKm - 3 * 695700) < 1);

    engine.setBodyMassEarth('earth', 999_999);
    body = engine.getTelemetry('earth').selectedBody;
    assert.ok(Math.abs(body.radiusKm - redGiantEnvelopeRadiusKm(999_999)) < 1e-6);
    assert.ok(Math.abs(body.radiusKm - 1000 * 695700) < 1);

    engine.setBodyMassEarth('earth', 500_000 + ((10 - 3) / 997) * 499_999);
    body = engine.getTelemetry('earth').selectedBody;
    assert.ok(Math.abs(body.radiusKm - 10 * 695700) < 1);

    engine.setBodyMassEarth('earth', 1_000_000);
    body = engine.getTelemetry('earth').selectedBody;
    assert.equal(body.astrophysicalClass, 'black-hole');
    assert.ok(Math.abs(body.radiusKm - schwarzschildRadiusKm(1_000_000)) < 1e-9);
    assert.ok(Math.abs(body.schwarzschildRadiusKm - 2.9532502 * (1_000_000 / 332946)) < 1e-6);
  });

  test('gas giant radii are capped at 1.3 Jupiter radii', () => {
    const engine = new SolarSystemEngine();
    engine.setBodyMassEarth('jupiter', 10 * 317.8);
    const body = engine.getTelemetry('jupiter').selectedBody;
    assert.ok(Math.abs(body.radiusKm - 1.3 * 69911) < 1);
  });

  test('mergers update the survivor astrophysical class and physical radius', () => {
    const engine = new SolarSystemEngine();
    engine.loadPreset('solar-system');
    const sun = engine.bodies.find((body) => body.id === 'sun');
    const mercury = engine.bodies.find((body) => body.id === 'mercury');
    mercury.x = sun.x + 0.0055;
    mercury.y = sun.y;
    mercury.z = sun.z;
    engine.setBodyMassEarth('sun', 1.4 * 332946);

    const afterStar = engine.getTelemetry('sun').selectedBody;
    assert.equal(afterStar.astrophysicalClass, 'star');
    assert.ok(
      Math.abs(
        afterStar.radiusKm -
          stellarRadiusKm(1.4 * 332946 + mercury.massEarth)
      ) < 1e-6
    );
    assert.equal(engine.bodies.some((body) => body.id === 'mercury'), false);

    engine.loadPreset('solar-system');
    const star = engine.bodies.find((body) => body.id === 'sun');
    const blackHole = engine.addBody({
      id: 'bh',
      name: 'Qora tuynuk',
      massEarth: 9 * 332946,
      xAU: star.x + 0.002,
      yAU: star.y,
      zAU: star.z,
      vxAUPerDay: 0,
      vyAUPerDay: 0,
      vzAUPerDay: 0,
      radius: 0.2,
      color: 0x9aa7b4,
    });
    star.x = blackHole.x - 0.001;
    star.y = blackHole.y;
    star.z = blackHole.z;
    star.vx = 0;
        star.vy = 0;
        star.vz = 0;
        engine.step(1);

    const totalMass = 10 * 332946;
    const merged = engine
      .getTelemetry()
      .bodies.find((body) => Math.abs(body.massEarth - totalMass) < 1);
    assert.ok(merged, 'merged body exists');
    assert.equal(merged.astrophysicalClass, 'black-hole');
    assert.ok(Math.abs(merged.radiusKm - schwarzschildRadiusKm(totalMass)) < 1e-6);
  });
