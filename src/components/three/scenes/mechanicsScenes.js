import * as THREE from 'three';
import {
  createAtmosphereMesh,
  createBrassWeight,
  createFadingOrbitRing,
  createFloorReflectionStreak,
  createLabCart,
  createNasaPlanet,
  createNebulaBackdrop,
  createRulerBar,
  createSatelliteModel,
  createSpringGeometry,
  createStarfield,
  createStudioFloor,
  createVector3D,
  getGlowTexture,
  getPlanetTextures,
} from '../threeHelpers.js';

export function buildScene(sceneKey, problem, camera, controls) {
  controls.target.set(0, 0, 0);
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  switch (sceneKey) {
    case 'gravity_well':
      if (problem?.topicId === 19 || problem?.simParams?.scenario || problem?.simType === 'dynamics') {
        return buildEverydayGravityScene(problem, camera);
      }
      return buildOrbitalScene(sceneKey, problem, camera);
    case 'orbital_3d':
      return buildOrbitalScene(sceneKey, problem, camera);
    case 'projectile_3d':
      return buildProjectileScene(problem, camera);
    case 'rectilinear_motion':
    case 'two_body_pursuit':
      if (variant === 3) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 0 }, camera);
      if (variant === 4) return buildEnergyTrackScene(problem, camera);
      if (variant === 5) return buildCircularScene(problem, camera);
      if (variant === 6) return buildCollisionScene(problem, camera);
      return buildKinematicsTrackScene(variant % 2 === 1 ? 'two_body_pursuit' : sceneKey, problem, camera);
    case 'collision_3d':
      if (variant === 2) return buildKinematicsTrackScene('two_body_pursuit', problem, camera);
      if (variant === 4) return buildEnergyTrackScene(problem, camera);
      if (variant === 5) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 6 }, camera);
      if (variant === 6) return buildLeverScene(problem, camera);
      return buildCollisionScene(problem, camera);
    case 'circular_transmission':
      if (variant === 2) return buildOrbitalScene('orbital_3d', problem, camera);
      if (variant === 4) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 4 }, camera);
      if (variant === 5) return buildEnergyTrackScene(problem, camera);
      if (variant === 6) return buildLeverScene(problem, camera);
      return buildCircularScene(problem, camera);
    case 'spring_hooke':
      if (variant === 2) return buildEnergyTrackScene(problem, camera);
      if (variant === 4) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 4 }, camera);
      if (variant === 5) return buildCollisionScene(problem, camera);
      if (variant === 6) return buildLeverScene(problem, camera);
      return buildSpringHookeScene(problem, camera);
    case 'elevator_weight':
      if (variant === 2) return buildSpringHookeScene(problem, camera);
      if (variant === 4) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 4 }, camera);
      if (variant === 5) return buildProjectileScene({ ...problem, topicId: 23, simParams: { deg: 90 } }, camera);
      if (variant === 6) return buildLeverScene(problem, camera);
      return buildElevatorScene(problem, camera);
    case 'lever_balance':
      if (variant === 2) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 15, sceneVariant: 1 }, camera);
      if (variant === 4) return buildCircularScene(problem, camera);
      if (variant === 5) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 16, sceneVariant: 4 }, camera);
      if (variant === 6) return buildSpringHookeScene(problem, camera);
      return buildLeverScene(problem, camera);
    case 'energy_track':
      if (variant === 2) return buildProjectileScene(problem, camera);
      if (variant === 4) return buildSpringHookeScene(problem, camera);
      if (variant === 5) return buildCollisionScene(problem, camera);
      if (variant === 6) return buildMotionForcesScene('inclined_plane_forces', { ...problem, topicId: 27, sceneVariant: 2 }, camera);
      return buildEnergyTrackScene(problem, camera);
    default:
      return buildMotionForcesScene(sceneKey, problem, camera);
  }
}

function buildOrbitalScene(sceneKey, problem, camera) {
  const group = new THREE.Group();
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  const p = problem?.simParams || {};
  const pname = (p.planetName || '').toLowerCase();
  const planetKind =
    pname.includes('neptun') ? 'neptune'
    : pname.includes('venera') || pname.includes('venus') ? 'venus'
    : pname.includes('oy') || pname.includes('moon') ? 'moon'
    : pname.includes('yupiter') || pname.includes('jupiter') ? 'jupiter'
    : pname.includes('yer') || pname.includes('earth') ? 'earth'
    : pname.includes('mars') ? 'mars'
    : variant === 0 ? 'mars'
    : variant === 1 ? 'jupiter'
    : variant === 2 ? 'earth'
    : variant === 3 ? 'venus'
    : variant === 4 ? 'neptune'
    : variant === 5 ? 'moon'
    : 'earth';

  const PLANET_META = {
    earth: { label: 'Yer', atmo: 0x38bdf8, ring: 0x38bdf8 },
    mars: { label: 'Mars', atmo: 0xff9b54, ring: 0xfba94c },
    neptune: { label: 'Neptun', atmo: 0x60a5fa, ring: 0x60a5fa },
    moon: { label: 'Oy', atmo: 0x94a3b8, ring: 0xcbd5e1 },
    venus: { label: 'Venera', atmo: 0xfbbf24, ring: 0xf59e0b },
    jupiter: { label: 'Yupiter', atmo: 0xf59e0b, ring: 0xfbbf24 },
  };
  const meta = PLANET_META[planetKind] || PLANET_META.mars;
  const planetName = meta.label;
  const isBlueOrb = planetKind === 'earth' || planetKind === 'neptune';

  group.add(createStarfield(640, 38));
  group.add(createNebulaBackdrop());

  // Variant 2: Close-up Flyby on Detailed Satellite above illuminated NASA Planet horizon arc
  if (variant === 2) {
    camera.position.set(0.6, 0.65, 3.4);
    const horizon = createNasaPlanet(planetKind, 5.2);
    horizon.position.set(-0.4, -6.1, -1.2);
    group.add(horizon);

    const heroSat = createSatelliteModel();
    heroSat.scale.setScalar(2.4);
    heroSat.add(new THREE.PointLight(0xffb74d, 26, 9, 1.3));
    group.add(heroSat);

    const flyVec = createVector3D(new THREE.Vector3(1, 0.12, 0), 1.15, 0xf59e0b, 0.028);
    flyVec.group.position.set(0.55, 0, 0);
    group.add(flyVec.group);

    return {
      group,
      baseDistance: 3.4,
      update({ dt, time, showVectors }) {
        horizon.rotation.z += dt * 0.035;
        heroSat.rotation.y = Math.sin(time * 0.6) * 0.25 + 0.35;
        heroSat.position.y = Math.sin(time * 1.4) * 0.14;
        flyVec.group.visible = showVectors;
        flyVec.group.position.y = heroSat.position.y;
      },
      getPins() {
        return [
          { id: 'sat', label: "Sun'iy yo'ldosh", position: new THREE.Vector3(0, 0.8, 0), accent: 'amber' },
          { id: 'planet', label: planetName, position: new THREE.Vector3(-0.3, -1.1, -0.5), accent: isBlueOrb ? 'cyan' : 'amber' },
        ];
      },
    };
  }

  // Variant 5: Radial Altitude Tower g(h) = g0 / (1 + h/R)^2 showing 3 satellite shells
  if (variant === 5) {
    camera.position.set(1.2, 0.4, 5.8);
    const planet = createNasaPlanet(planetKind, 1.35);
    planet.position.set(-1.7, 0, 0);
    const atmo = createAtmosphereMesh(1.35, meta.atmo);
    atmo.position.set(-1.7, 0, 0);
    group.add(planet, atmo);

    const ruler = createRulerBar(4.2, 12, 0xfbbf24);
    ruler.position.set(1.05, 0, 0);
    group.add(ruler);

    const probes = [0.2, 1.4, 2.75].map((px, idx) => {
      const s = createSatelliteModel();
      s.scale.setScalar(0.75);
      s.position.set(px, 0.45, 0);
      group.add(s);
      const gv = createVector3D(new THREE.Vector3(-1, 0, 0), 1.15 / (idx + 1), 0x38bdf8, 0.024);
      gv.group.position.set(px - 0.15, 0.45, 0);
      group.add(gv.group);
      return { s, gv, speed: 2.2 / (idx + 1) };
    });

    return {
      group,
      baseDistance: 5.8,
      update({ dt, time, showVectors }) {
        planet.rotation.y += dt * 0.15;
        probes.forEach(({ s, gv, speed }, idx) => {
          s.position.y = 0.4 + Math.sin(time * speed + idx) * 0.18;
          gv.group.visible = showVectors;
          gv.group.position.y = s.position.y;
        });
      },
    };
  }

  // Camera perspectives differ per remaining variant:
  // v=1: Top-down Gravity Funnel / Kepler; v=6: Steep Overhead Kepler Focal Ellipse
  if (variant === 1) camera.position.set(0.2, 3.6, 5.1);
  else if (variant === 6) camera.position.set(0, 4.9, 3.8);
  else camera.position.set(0.15, 0.85, 6.25);

  const planetRadius = variant === 1 ? 1.28 : variant === 6 ? 1.15 : 1.68;
  let currentHKm = p.h_km ?? 1200;
  let rKm = Math.max(1000, p.R_km || 6400);
  const computeOrbitR = (hVal, rVal) => {
    const base = Math.min(3.35, Math.max(2.05, planetRadius * (1 + Math.min(1.35, Math.max(0.22, hVal / rVal)))));
    return variant === 6 ? Math.max(2.15, base * 0.92) : variant === 1 ? Math.max(2.2, base * 0.96) : base;
  };
  const initialOrbitR = computeOrbitR(currentHKm, rKm);
  let orbitR = initialOrbitR;

  const planet = createNasaPlanet(planetKind, planetRadius);
  planet.rotation.y = -0.7 + variant * 0.45;
  group.add(planet);

  group.add(createAtmosphereMesh(planetRadius, meta.atmo));

  // Variant 1: Dramatic 3D Spacetime Curvature Gravity Funnel
  if (sceneKey === 'gravity_well' || variant === 1) {
    const funnelPts = [];
    for (let i = 0; i <= 24; i += 1) {
      const r = planetRadius + 0.15 + (i / 24) * 2.9;
      const y = -0.25 - 1.75 / Math.sqrt(Math.max(0.25, r - planetRadius + 0.1));
      funnelPts.push(new THREE.Vector2(r, y));
    }
    group.add(
      new THREE.Mesh(
        new THREE.LatheGeometry(funnelPts, 44),
        new THREE.MeshBasicMaterial({ color: meta.atmo, wireframe: true, transparent: true, opacity: 0.34 })
      )
    );
  }

  const orbitTilt = variant === 6 ? 0.12 : variant === 1 ? 0.25 : 0.22;
  const orbitRing = createFadingOrbitRing(initialOrbitR, meta.ring);
  orbitRing.rotation.x = Math.PI / 2 - orbitTilt;
  if (variant === 6) {
    orbitRing.scale.set(1.38, 0.78, 1); // Overhead Kepler ellipse with focus offset
    orbitRing.position.x = 0.65;
  }
  group.add(orbitRing);

  // Variant 3: 2nd Cosmic Escape hyperbolic trajectory arc shooting into deep space
  let escapeCurve = null;
  if (variant === 3) {
    const escPts = [];
    for (let i = 0; i <= 32; i += 1) {
      const u = i / 32;
      escPts.push(new THREE.Vector3(-0.3 + u * 4.4, -1.3 + Math.pow(u, 0.72) * 3.1, 1.5 - u * 2.1));
    }
    escapeCurve = new THREE.CatmullRomCurve3(escPts);
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(escapeCurve, 40, 0.025, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
      )
    );
    orbitRing.visible = false;
  }

  // Variant 4: Twin Comparative Satellites (inner fast gold vs outer slow cyan: v1 > v2)
  let outerSat = null;
  const outerOrbitR = 3.25;
  if (variant === 4) {
    const outerRing = createFadingOrbitRing(outerOrbitR, 0x38bdf8);
    outerRing.rotation.x = Math.PI / 2 - orbitTilt;
    group.add(outerRing);
    outerSat = createSatelliteModel();
    outerSat.scale.setScalar(0.76);
    group.add(outerSat);
  }

  const sat = createSatelliteModel();
  sat.scale.setScalar(0.84);
  sat.add(new THREE.PointLight(0xffa94d, 22, 9.5, 1.3));
  group.add(sat);

  const velVec = createVector3D(new THREE.Vector3(0, 0, 1), 0.9, 0xf59e0b, 0.022);
  const gVec = createVector3D(new THREE.Vector3(-1, 0, 0), 0.75, 0x38bdf8, 0.02);
  group.add(velVec.group, gVec.group);

  const satAnchor = new THREE.Vector3();
  const planetPinPos = new THREE.Vector3(-0.95, 1.05, 0.9);

  return {
    group,
    baseDistance: variant === 1 ? 6.0 : variant === 6 ? 6.2 : 6.25,
    update({ dt, time, phys, answerState, showVectors }) {
      planet.rotation.y += dt * 0.1;
      orbitRing.visible = showVectors && variant !== 3;
      velVec.group.visible = showVectors;
      gVec.group.visible = showVectors;

      if (variant === 3 && escapeCurve) {
        const u = (time * 0.28) % 1;
        escapeCurve.getPointAt(u, satAnchor);
        sat.position.copy(satAnchor);
        const tangent = escapeCurve.getTangentAt(u).normalize();
        sat.lookAt(satAnchor.clone().add(tangent));
        velVec.group.position.copy(satAnchor);
        velVec.setDirection(tangent);
        velVec.setLength(0.7 + u * 0.85);
        gVec.group.position.copy(satAnchor);
        gVec.setDirection(satAnchor.clone().negate().normalize());
        gVec.setLength(Math.max(0.25, 0.95 * (1 - u * 0.7)));
        return;
      }

      if (variant === 4 && outerSat) {
        const aOuter = -time * 0.42;
        const ox = Math.cos(aOuter) * outerOrbitR;
        const ozRaw = Math.sin(aOuter) * outerOrbitR;
        outerSat.position.set(ox, ozRaw * Math.sin(orbitTilt), ozRaw * Math.cos(orbitTilt));
        outerSat.lookAt(
          outerSat.position.x - Math.sin(aOuter),
          outerSat.position.y,
          outerSat.position.z + Math.cos(aOuter)
        );
      }

      if (phys && phys.mode === 'orbital') {
        const r0 = phys.R_km + currentHKm;
        const scale = orbitR / Math.max(1, r0);
        const exX = variant === 6 ? 1.38 : 1;
        const exZ = variant === 6 ? 0.78 : 1;
        const offX = variant === 6 ? 0.65 : 0;
        const x = phys.x * scale * exX + offX;
        const rawZ = -phys.y * scale * exZ;
        const y = rawZ * Math.sin(orbitTilt);
        const z = rawZ * Math.cos(orbitTilt);
        satAnchor.set(x, y, z);
        sat.position.copy(satAnchor);

        const vDir = new THREE.Vector3(
          phys.vx * exX,
          -phys.vy * exZ * Math.sin(orbitTilt),
          -phys.vy * exZ * Math.cos(orbitTilt)
        ).normalize();
        sat.lookAt(satAnchor.clone().add(vDir));

        orbitRing.material.uniforms.uSatAngle.value = Math.atan2(rawZ / exZ, (x - offX) / exX);
        orbitRing.material.uniforms.uColor.value.setHex(
          answerState === 'correct' ? 0x10b981 : answerState === 'wrong' ? 0xef4444 : meta.ring
        );

        velVec.group.position.copy(satAnchor);
        velVec.setDirection(vDir);
        velVec.setLength(Math.max(0.45, Math.min(1.45, 0.85 * (phys.speed / Math.max(0.1, phys.vCircular)))));

        const gDir = satAnchor.clone().negate().normalize();
        const rRatio = r0 / Math.max(1, phys.r);
        gVec.group.position.copy(satAnchor);
        gVec.setDirection(gDir);
        gVec.setLength(Math.max(0.4, Math.min(1.3, 0.72 * rRatio * rRatio)));
      }
    },
    onParamsChange(nextProb) {
      const np = nextProb?.simParams || {};
      const nextPname = (np.planetName || '').toLowerCase();
      if (nextPname && !nextPname.includes(planetName.toLowerCase()) && !nextPname.includes(planetKind)) {
        return false; // Let engine rebuild if planet body switched
      }
      currentHKm = np.h_km ?? currentHKm;
      rKm = Math.max(1000, np.R_km || rKm);
      orbitR = computeOrbitR(currentHKm, rKm);
      const ratio = orbitR / Math.max(0.1, initialOrbitR);
      if (variant === 6) orbitRing.scale.set(1.38 * ratio, 0.78 * ratio, 1);
      else orbitRing.scale.set(ratio, ratio, 1);
      return true;
    },
    getPins() {
      return [{ id: 'planet', label: planetName, position: planetPinPos, accent: isBlueOrb ? 'cyan' : 'amber' }];
    },
  };
}

/**
 * 19-mavzu (Og'irlik kuchi): faqat Yer orbitasi emas, real hayotiy misollar va sayyoralararo taqqoslashlar.
 */
function buildEverydayGravityScene(problem, camera) {
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);
  const p = problem?.simParams || {};
  const scenario = p.scenario || ['apple', 'crane', 'parachute', 'moon_drop', 'mars_rover', 'neptune_probe', 'lift_drop'][variant % 7];
  const mass0 = Math.max(0.5, Number(p.m) || 10);
  const grav0 = Math.max(1.2, Number(p.g) || 9.8);

  const group = new THREE.Group();
  let liveMass = mass0;
  let liveG = grav0;

  if (scenario === 'neptune_probe' || scenario === 'jupiter_probe') {
    const bodyKind = scenario === 'neptune_probe' ? 'neptune' : 'jupiter';
    const bodyLabel = scenario === 'neptune_probe' ? 'Neptun (g ≈ 11.15 m/s²)' : 'Yupiter (g ≈ 24.8 m/s²)';
    camera.position.set(0.4, 0.75, 4.4);
    group.add(createStarfield(480, 32));
    const horizon = createNasaPlanet(bodyKind, 4.8);
    horizon.position.set(0, -5.6, -0.4);
    group.add(horizon);

    const probe = createSatelliteModel();
    probe.scale.setScalar(1.5);
    probe.position.set(0, 0.65, 0);
    group.add(probe);

    const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 1.3, 0xf59e0b, 0.032);
    group.add(mgVec.group);

    return {
      group,
      baseDistance: 4.4,
      update({ dt, time, phys, showVectors }) {
        horizon.rotation.z += dt * 0.03;
        const gEff = phys?.g ?? liveG;
        const mEff = phys?.m ?? liveMass;
        const bobY = 0.55 + Math.sin(time * (1.2 + gEff * 0.04)) * 0.22;
        probe.position.y = bobY;
        mgVec.group.visible = showVectors;
        mgVec.group.position.set(0, bobY - 0.15, 0);
        mgVec.setLength(Math.max(0.5, Math.min(1.9, (mEff * gEff) / 140 + 0.55)));
      },
      onParamsChange(nextProb) {
        liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
        liveG = Math.max(1.2, Number(nextProb?.simParams?.g) || liveG);
        return true;
      },
      getPins() {
        return [{ id: 'body', label: bodyLabel, position: new THREE.Vector3(0, -0.85, 0.2), accent: 'cyan' }];
      },
    };
  }

  if (scenario === 'mars_rover') {
    camera.position.set(0.5, 0.9, 4.8);
    group.add(createStudioFloor(-1.55));
    const marsOrb = createNasaPlanet('mars', 0.95);
    marsOrb.position.set(-1.95, 1.15, -1.6);
    group.add(marsOrb, new THREE.PointLight(0xff9b54, 18, 9, 1.3));

    const terrain = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 0.26, 36),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9, metalness: 0.06 })
    );
    terrain.position.y = -1.4;
    group.add(terrain);

    const rover = createLabCart(0xf59e0b);
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
    );
    antenna.position.set(-0.25, 0.55, 0);
    rover.add(antenna);
    rover.position.y = -0.92;
    group.add(rover);

    const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 0.9, 0xf59e0b, 0.028);
    const nVec = createVector3D(new THREE.Vector3(0, 1, 0), 0.9, 0x38bdf8, 0.028);
    group.add(mgVec.group, nVec.group);

    return {
      group,
      baseDistance: 4.8,
      update({ dt, time, phys, showVectors }) {
        marsOrb.rotation.y += dt * 0.14;
        const rx = Math.sin(time * 0.75) * 1.15;
        rover.position.x = rx;
        const mEff = phys?.m ?? liveMass;
        const gEff = phys?.g ?? liveG;
        const len = Math.max(0.45, Math.min(1.45, (mEff * gEff) / 80 + 0.35));
        mgVec.group.visible = showVectors;
        nVec.group.visible = showVectors;
        mgVec.group.position.set(rx, -0.78, 0);
        nVec.group.position.set(rx, -0.62, 0);
        mgVec.setLength(len);
        nVec.setLength(len);
      },
      onParamsChange(nextProb) {
        liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
        liveG = Math.max(1.2, Number(nextProb?.simParams?.g) || liveG);
        return true;
      },
      getPins() {
        return [{ id: 'mars', label: 'Mars yuzasi (g = 3.7 m/s²)', position: new THREE.Vector3(0, -1.1, 0.8), accent: 'amber' }];
      },
    };
  }

  if (scenario === 'moon_drop') {
    camera.position.set(0, 0.65, 5.2);
    group.add(createStudioFloor(-1.75));
    const earthPad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 28), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
    earthPad.position.set(-1.35, -1.67, 0);
    const moonPad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 28), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
    moonPad.position.set(1.35, -1.67, 0);
    group.add(earthPad, moonPad);

    const earthOrb = createNasaPlanet('earth', 0.48);
    earthOrb.position.set(-1.35, 1.95, -0.4);
    const moonOrb = createNasaPlanet('moon', 0.36);
    moonOrb.position.set(1.35, 1.95, -0.4);
    group.add(earthOrb, moonOrb);

    const matGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
    const ballEarth = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), matGold);
    const ballMoon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), matSilver);
    group.add(ballEarth, ballMoon);

    const vecEarth = createVector3D(new THREE.Vector3(0, -1, 0), 1.15, 0xf59e0b, 0.025);
    const vecMoon = createVector3D(new THREE.Vector3(0, -1, 0), 0.38, 0x38bdf8, 0.022);
    group.add(vecEarth.group, vecMoon.group);

    return {
      group,
      baseDistance: 5.2,
      update({ dt, time, phys, showVectors }) {
        earthOrb.rotation.y += dt * 0.25;
        moonOrb.rotation.y += dt * 0.15;
        const cycle = 2.4;
        const tc = time % cycle;
        const tDrop = Math.min(tc, 1.85);
        const dropH = 2.6;
        const yE = Math.max(-1.35, 1.25 - Math.min(dropH, 0.5 * 3.8 * tDrop * tDrop));
        const yM = Math.max(-1.35, 1.25 - Math.min(dropH, 0.5 * (3.8 * 0.165) * tDrop * tDrop));
        ballEarth.position.set(-1.35, yE, 0);
        ballMoon.position.set(1.35, yM, 0);
        const scaleM = Math.max(0.6, Math.min(1.6, ((phys?.m ?? liveMass) / 10) * 0.9));
        ballEarth.scale.setScalar(scaleM);
        ballMoon.scale.setScalar(scaleM);
        vecEarth.group.visible = showVectors;
        vecMoon.group.visible = showVectors;
        vecEarth.group.position.set(-1.35, yE, 0);
        vecMoon.group.position.set(1.35, yM, 0);
      },
      onParamsChange(nextProb) {
        liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
        return true;
      },
      getPins() {
        return [
          { id: 'earth', label: 'Yer: g = 9.8 m/s²', position: new THREE.Vector3(-1.35, 1.55, 0.2), accent: 'cyan' },
          { id: 'moon', label: 'Oy: g = 1.62 m/s²', position: new THREE.Vector3(1.35, 1.55, 0.2), accent: 'amber' },
        ];
      },
    };
  }

  if (scenario === 'crane') {
    camera.position.set(0.6, 1.1, 5.2);
    group.add(createStudioFloor(-1.75));
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.28 });
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.24), steelMat);
    mast.position.set(-1.45, 0.05, 0);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.2), steelMat);
    jib.position.set(0.1, 1.82, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.1), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
    base.position.set(-1.45, -1.63, 0);
    group.add(mast, jib, base);

    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    const cargo = createBrassWeight(0.45, 0.62);
    const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 1.05, 0xf59e0b, 0.028);
    const tVec = createVector3D(new THREE.Vector3(0, 1, 0), 1.05, 0x38bdf8, 0.028);
    group.add(cable, cargo, mgVec.group, tVec.group);
    group.add(new THREE.PointLight(0xffdfb8, 18, 9, 1.3));

    return {
      group,
      baseDistance: 5.2,
      update({ time, phys, showVectors }) {
        const mEff = phys?.m ?? liveMass;
        const gEff = phys?.g ?? liveG;
        const yCargo = -0.35 + Math.sin(time * 1.1) * 0.65;
        cargo.position.set(0.75, yCargo, 0);
        cargo.scale.setScalar(Math.max(0.7, Math.min(1.45, 0.8 + Math.log10(Math.max(1, mEff)) * 0.22)));
        const len = Math.max(0.25, 1.76 - yCargo);
        cable.scale.y = len;
        cable.position.set(0.75, yCargo + len * 0.5, 0);
        const fLen = Math.max(0.45, Math.min(1.6, (mEff * gEff) / 140 + 0.55));
        mgVec.group.visible = showVectors;
        tVec.group.visible = showVectors;
        mgVec.group.position.set(0.75, yCargo - 0.15, 0);
        tVec.group.position.set(0.75, yCargo + 0.28, 0);
        mgVec.setLength(fLen);
        tVec.setLength(fLen);
      },
      onParamsChange(nextProb) {
        liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
        liveG = Math.max(1.2, Number(nextProb?.simParams?.g) || liveG);
        return true;
      },
      getPins() {
        return [{ id: 'cargo', label: "Yuk og'irligi F = m·g", position: new THREE.Vector3(0.75, 0.35, 0), accent: 'amber' }];
      },
    };
  }

  if (scenario === 'parachute') {
    camera.position.set(0.3, 0.65, 5.0);
    group.add(createStudioFloor(-1.75));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.12, 32), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 }));
    pad.position.y = -1.69;
    group.add(pad);

    const chute = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, roughness: 0.45 })
    );
    dome.position.y = 0.72;
    const capsule = createBrassWeight(0.22, 0.36);
    capsule.position.y = -0.35;
    chute.add(dome, capsule);
    [-0.7, 0.7].forEach((sx) => {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.15, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
      line.position.set(sx * 0.5, 0.25, 0);
      line.rotation.z = sx > 0 ? 0.34 : -0.34;
      chute.add(line);
    });
    group.add(chute);

    const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 0.95, 0xf59e0b, 0.025);
    const dragVec = createVector3D(new THREE.Vector3(0, 1, 0), 0.85, 0x38bdf8, 0.025);
    group.add(mgVec.group, dragVec.group);

    return {
      group,
      baseDistance: 5.0,
      update({ time, phys, showVectors }) {
        const u = (time * 0.36) % 1;
        const cy = 1.35 - u * 2.45;
        chute.position.set(Math.sin(time * 1.4) * 0.18, cy, 0);
        chute.rotation.z = Math.cos(time * 1.4) * 0.07;
        const mEff = phys?.m ?? liveMass;
        const len = Math.max(0.45, Math.min(1.5, 0.65 + mEff * 0.015));
        mgVec.group.visible = showVectors;
        dragVec.group.visible = showVectors;
        mgVec.group.position.set(chute.position.x, cy - 0.5, 0);
        dragVec.group.position.set(chute.position.x, cy + 0.95, 0);
        mgVec.setLength(len);
        dragVec.setLength(len * 0.92);
      },
      onParamsChange(nextProb) {
        liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
        return true;
      },
      getPins() {
        return [{ id: 'chute', label: 'Barqaror tushish (mg ≈ Fq)', position: new THREE.Vector3(0, 0.85, 0), accent: 'cyan' }];
      },
    };
  }

  // Default / 'apple' & 'lift_drop': Real-life falling apple from branch onto turf OR ruler drop
  const isApple = scenario !== 'lift_drop';
  camera.position.set(0.35, 0.75, 4.9);
  group.add(createStudioFloor(-1.65));

  if (isApple) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 3.2, 14), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    trunk.position.set(-1.35, -0.05, -0.35);
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.85, 10), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
    branch.rotation.z = -Math.PI / 2.25;
    branch.position.set(-0.48, 1.35, 0);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 }));
    canopy.position.set(-1.15, 1.85, -0.35);
    const turf = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.45, 0.1, 32), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 }));
    turf.position.set(0.25, -1.6, 0);
    group.add(trunk, branch, canopy, turf);
  } else {
    const ruler = createRulerBar(3.4, 12, 0x38bdf8);
    ruler.rotation.z = Math.PI / 2;
    ruler.position.set(-0.9, 0.05, 0);
    group.add(ruler);
  }

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(isApple ? 0.24 : 0.26, 28, 20),
    new THREE.MeshStandardMaterial({
      color: isApple ? 0xdc2626 : 0xf59e0b,
      roughness: isApple ? 0.25 : 0.16,
      metalness: isApple ? 0.08 : 0.9,
    })
  );
  if (isApple) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.08), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
    leaf.position.set(0.08, 0.26, 0);
    leaf.rotation.z = 0.45;
    sphere.add(leaf);
  }
  const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 0.95, 0xf59e0b, 0.025);
  group.add(sphere, mgVec.group);
  group.add(new THREE.PointLight(0xffdfb8, 18, 9, 1.3));

  return {
    group,
    baseDistance: 4.9,
    update({ time, phys, showVectors }) {
      const mEff = phys?.m ?? liveMass;
      const gEff = phys?.g ?? liveG;
      const period = 2.1;
      const t = time % period;
      const startY = 1.18;
      const floorLimit = -1.32;
      const drop = t < 0.35 ? 0 : 0.5 * (gEff * 0.48) * Math.pow(t - 0.35, 2);
      const yPos = Math.max(floorLimit, startY - drop);
      const xPos = isApple ? 0.28 : 0;
      sphere.position.set(xPos, yPos, 0);
      sphere.scale.setScalar(Math.max(0.75, Math.min(1.5, 0.85 + Math.log10(Math.max(1, mEff)) * 0.2)));
      mgVec.group.visible = showVectors;
      mgVec.group.position.set(xPos, yPos - 0.12, 0);
      mgVec.setLength(Math.max(0.45, Math.min(1.55, (mEff * gEff) / 110 + 0.5)));
    },
    onParamsChange(nextProb) {
      liveMass = Math.max(0.5, Number(nextProb?.simParams?.m) || liveMass);
      liveG = Math.max(1.2, Number(nextProb?.simParams?.g) || liveG);
      return true;
    },
    getPins() {
      return [
        { id: 'apple', label: isApple ? "Erkin tushish (F = m·g)" : "Balandlikdan tushish", position: new THREE.Vector3(isApple ? 0.28 : 0, 1.48, 0), accent: 'amber' },
      ];
    },
  };
}

function buildProjectileScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.85, 6.2);
  const baseY = -1.55;
  group.add(createStudioFloor(baseY - 0.06));

  const p = problem?.simParams || {};
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);
  const variantAngles = [37, 62, 0, 90, 30, 50, 45];
  const deg = p.deg ?? (problem?.topicId === 23 ? 90 : problem?.topicId === 24 ? 0 : variantAngles[variant]);
  const rad = (deg * Math.PI) / 180;
  const isVertical = deg >= 85;
  const isHorizontal = deg <= 5;
  const startX = isVertical ? 0 : -2.95;
  const spanX = isVertical ? 0 : 5.85;
  // Physical trajectory scale respecting exact height-to-range ratio (with clean framing bounds)
  const rawAspect = isVertical ? 3.2 : isHorizontal ? 0.55 : Math.min(0.68, Math.max(0.22, 0.25 * Math.tan(rad)));
  const peakH = isVertical ? 3.1 : isHorizontal ? 2.8 : spanX * rawAspect;

  // Variant 4: Dual complementary angles (30° vs 60°) landing at the SAME range S!
  let secondArcBall = null;
  const peakH2 = spanX * Math.min(0.65, 0.25 * Math.tan((60 * Math.PI) / 180));
  if (variant === 4 && !isVertical && !isHorizontal) {
    const pts2 = [];
    for (let i = 0; i <= 50; i += 1) {
      const u = i / 50;
      pts2.push(new THREE.Vector3(startX + spanX * u, baseY + peakH2 * 4 * u * (1 - u), 0));
    }
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 54, 0.014, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
      )
    );
    secondArcBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.8, metalness: 0.85 })
    );
    group.add(secondArcBall);
  }

  // Variant 5: Luminous landing target ring on studio floor
  if (variant === 5 && !isVertical) {
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.42, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.set(startX + spanX, baseY + 0.01, 0);
    group.add(targetRing);
  }

  // Curved white angle arc for oblique launches
  if (!isVertical && !isHorizontal) {
    const anglePts = [];
    for (let i = 0; i <= 18; i += 1) {
      const a = (i / 18) * rad;
      anglePts.push(new THREE.Vector3(startX + Math.cos(a) * 0.62, baseY + Math.sin(a) * 0.62, 0));
    }
    group.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(anglePts),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.78 })
      )
    );
  } else if (isHorizontal) {
    const cliff = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, peakH, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.25 })
    );
    cliff.position.set(startX - 0.22, baseY + peakH * 0.5, 0);
    group.add(cliff);
  }

  // Dashed horizontal ground reference
  const dashPts = [];
  for (let i = 0; i < 28; i += 1) {
    const x1 = startX + (i / 28) * (spanX + 0.35);
    dashPts.push(new THREE.Vector3(x1, baseY, 0), new THREE.Vector3(x1 + 0.1, baseY, 0));
  }
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(dashPts),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 })
    )
  );

  // Smooth glowing ice-blue full trajectory arc obeying exact kinematics y(u)
  const getArcPoint = (u) => {
    if (isVertical) {
      return { x: 0, y: baseY + peakH * 4 * u * (1 - u) };
    }
    if (isHorizontal) {
      return { x: startX + spanX * u, y: baseY + peakH * (1 - u * u) };
    }
    return { x: startX + spanX * u, y: baseY + peakH * 4 * u * (1 - u) };
  };

  const curvePts = [];
  for (let i = 0; i <= 60; i += 1) {
    const pt = getArcPoint(i / 60);
    curvePts.push(new THREE.Vector3(pt.x, pt.y, 0));
  }
  const arcCurve = new THREE.CatmullRomCurve3(curvePts);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(arcCurve, 72, 0.016, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    )
  );

  // Cool blue floor reflection streak under ascending arc + warm orange flare at origin
  const blueStreak = createFloorReflectionStreak(0x60a5fa, 1.35, 3.0);
  blueStreak.position.set(startX + 1.05, baseY - 0.055, 0.25);
  group.add(blueStreak);

  const launchGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xffb74d, blending: THREE.AdditiveBlending, opacity: 0.95 })
  );
  launchGlow.position.set(startX, baseY + 0.05, 0);
  launchGlow.scale.set(1.15, 1.15, 1);
  group.add(launchGlow);

  // Gleaming golden projectile sphere + vertical studio floor reflection directly underneath
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 36, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.65, metalness: 0.9, roughness: 0.12 })
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xffb74d, blending: THREE.AdditiveBlending, opacity: 0.92 })
  );
  halo.scale.set(1.15, 1.15, 1);
  ball.add(halo);
  ball.add(new THREE.PointLight(0xf59e0b, 30, 8, 1.3));
  group.add(ball);

  const ballFloorStreak = createFloorReflectionStreak(0xf59e0b, 1.15, 3.2);
  ballFloorStreak.position.y = baseY - 0.052;
  group.add(ballFloorStreak);

  // 3-strand glowing orange motion-blur wake curves behind flying ball
  const wakeStrands = [-0.035, 0, 0.035].map((yOff, idx) => {
    const arr = new Float32Array(20 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: idx === 1 ? 0xfbbf24 : 0xf97316, transparent: true, opacity: idx === 1 ? 0.92 : 0.62 })
    );
    group.add(line);
    return { arr, geo, yOff };
  });

  const vxVec = createVector3D(new THREE.Vector3(1, 0, 0), 0.72, 0x38bdf8, 0.022);
  const vyVec = createVector3D(new THREE.Vector3(0, 1, 0), 0.62, 0xf59e0b, 0.022);
  group.add(vxVec.group, vyVec.group);

  const originPin = new THREE.Vector3(startX + 0.65, baseY + 0.35, 0);

  return {
    group,
    baseDistance: 6.2,
    update({ phys, showVectors }) {
      vxVec.group.visible = showVectors && !isVertical;
      vyVec.group.visible = showVectors;
      if (phys && phys.mode === 'projectile') {
        const u = isVertical
          ? Math.min(1, phys.t / Math.max(0.4, phys.flightTime))
          : Math.min(1, phys.x / Math.max(1, phys.maxRange));
        const pos = getArcPoint(u);
        ball.position.set(pos.x, pos.y, 0);
        if (secondArcBall) {
          secondArcBall.position.set(startX + spanX * u, baseY + peakH2 * 4 * u * (1 - u), 0);
        }
        ballFloorStreak.position.x = pos.x;
        ballFloorStreak.material.opacity = 0.35 + (1 - Math.abs(u - 0.5)) * 0.3;

        wakeStrands.forEach(({ arr, geo, yOff }) => {
          for (let i = 0; i < 20; i += 1) {
            const wu = Math.max(0, u - (i / 19) * 0.16);
            const wp = getArcPoint(wu);
            arr[i * 3] = wp.x;
            arr[i * 3 + 1] = wp.y + yOff;
            arr[i * 3 + 2] = 0;
          }
          geo.attributes.position.needsUpdate = true;
        });

        vxVec.group.position.copy(ball.position);
        vxVec.setLength(Math.max(0.3, Math.min(0.95, (phys.vx0 / Math.max(1, phys.v0)) * 0.95)));
        vyVec.group.position.copy(ball.position);
        vyVec.setDirection(new THREE.Vector3(0, phys.vy >= 0 ? 1 : -1, 0));
        vyVec.setLength(Math.max(0.08, Math.min(0.95, Math.abs(phys.vy) * 0.03)));
      }
    },
    getPins() {
      return [{ id: 'angle', label: `α = ${deg}°`, position: originPin, accent: 'sky' }];
    },
  };
}

function buildKinematicsTrackScene(sceneKey, problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0.15, 1.35, 5.2);
  group.add(createStudioFloor(-1.25));

  const bench = createRulerBar(6.2, 16, 0x38bdf8);
  bench.position.y = -0.62;
  group.add(bench);

  const isPursuit = sceneKey === 'two_body_pursuit';
  const cart1 = createLabCart(0xf59e0b);
  cart1.position.set(-2.0, -0.59, isPursuit ? 0.34 : 0);
  const c1Light = new THREE.PointLight(0xf59e0b, 14, 5.5, 1.3);
  c1Light.position.set(0, 0.7, 0.4);
  cart1.add(c1Light);
  group.add(cart1);

  const v1Arrow = createVector3D(new THREE.Vector3(1, 0, 0), 0.95, 0xf59e0b, 0.028);
  group.add(v1Arrow.group);

  let cart2 = null;
  let v2Arrow = null;
  if (isPursuit) {
    cart2 = createLabCart(0x38bdf8);
    cart2.position.set(-0.2, -0.59, -0.34);
    const c2Light = new THREE.PointLight(0x38bdf8, 12, 5.5, 1.3);
    c2Light.position.set(0, 0.7, 0.4);
    cart2.add(c2Light);
    v2Arrow = createVector3D(new THREE.Vector3(1, 0, 0), 0.75, 0x38bdf8, 0.026);
    group.add(cart2, v2Arrow.group);
  }

  // Start & finish laser gates
  const gateMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 });
  [-2.5, 2.5].forEach((gx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 12), gateMat);
    post.position.set(gx, -0.05, -0.65);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 10),
      new THREE.MeshBasicMaterial({ color: gx < 0 ? 0x10b981 : 0xf59e0b })
    );
    beacon.position.set(gx, 0.54, -0.65);
    group.add(post, beacon);
  });

  return {
    group,
    baseDistance: 5.2,
    update({ time, showVectors }) {
      const cycle = (time * 0.28) % 1;
      const isAccel = sceneKey === 'two_body_pursuit';
      const x1 = -2.05 + 4.1 * (isAccel ? cycle * cycle : cycle);
      cart1.position.x = x1;
      v1Arrow.group.visible = showVectors;
      v1Arrow.group.position.set(x1 + 0.58, -0.22, isPursuit ? 0.34 : 0);
      v1Arrow.setLength(isAccel ? 0.4 + cycle * 0.95 : 0.85);

      if (cart2 && v2Arrow) {
        const x2 = -1.2 + 3.2 * cycle;
        cart2.position.x = x2;
        v2Arrow.group.visible = showVectors;
        v2Arrow.group.position.set(x2 + 0.58, -0.22, -0.34);
      }
    },
  };
}

function buildCollisionScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 1.25, 5.5);
  group.add(createStudioFloor(-1.2));

  const rail = createRulerBar(6.8, 18, 0x94a3b8);
  rail.position.y = -0.62;
  group.add(rail);

  const p = problem?.simParams || {};
  const m1 = p.m1 || 4;
  const m2 = p.m2 || 2;

  const cart1 = createLabCart(0x38bdf8);
  const payload1 = createBrassWeight(0.22 * Math.cbrt(m1 / 3), 0.32 * Math.cbrt(m1 / 3));
  payload1.position.y = 0.52;
  cart1.add(payload1);

  const cart2 = createLabCart(0xf59e0b);
  cart2.rotation.y = Math.PI;
  const payload2 = createBrassWeight(0.22 * Math.cbrt(m2 / 3), 0.32 * Math.cbrt(m2 / 3));
  payload2.position.y = 0.5;
  cart2.add(payload2);

  const v1Vec = createVector3D(new THREE.Vector3(1, 0, 0), 0.8, 0x38bdf8, 0.022);
  const v2Vec = createVector3D(new THREE.Vector3(-1, 0, 0), 0.6, 0xf59e0b, 0.022);

  const impactFlash = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xfbbf24, blending: THREE.AdditiveBlending, opacity: 0 })
  );
  impactFlash.scale.set(1.5, 1.5, 1);
  const impactLight = new THREE.PointLight(0xffb74d, 0, 6.5, 1.3);
  impactFlash.add(impactLight);
  group.add(cart1, cart2, v1Vec.group, v2Vec.group, impactFlash);

  const p1Pin = new THREE.Vector3();
  const p2Pin = new THREE.Vector3();

  return {
    group,
    baseDistance: 5.5,
    update({ phys, showVectors }) {
      if (!phys || phys.mode !== 'collision') return;
      // Scale factor 0.78 keeps exact bumper contact when |x2 - x1| = 1.6 (cart body = 1.18)
      const sx1 = phys.x1 * 0.78 * 0.52;
      const sx2 = phys.x2 * 0.78 * 0.52;
      // Clamp minimum separation so bodies never clip through each other
      const sep = sx2 - sx1;
      const adjX1 = sep < 1.24 ? (sx1 + sx2) * 0.5 - 0.62 : sx1;
      const adjX2 = sep < 1.24 ? (sx1 + sx2) * 0.5 + 0.62 : sx2;

      cart1.position.set(adjX1, -0.58, 0);
      cart2.position.set(adjX2, -0.58, 0);
      p1Pin.set(adjX1, 0.55, 0);
      p2Pin.set(adjX2, 0.55, 0);

      v1Vec.group.visible = showVectors && Math.abs(phys.v1) > 0.15;
      v1Vec.group.position.set(adjX1, 0.05, 0);
      v1Vec.setDirection(new THREE.Vector3(phys.v1 >= 0 ? 1 : -1, 0, 0));
      v1Vec.setLength(Math.max(0.32, Math.min(1.0, Math.abs(phys.v1) * 0.12)));

      v2Vec.group.visible = showVectors && Math.abs(phys.v2) > 0.15;
      v2Vec.group.position.set(adjX2, 0.05, 0);
      v2Vec.setDirection(new THREE.Vector3(phys.v2 >= 0 ? 1 : -1, 0, 0));
      v2Vec.setLength(Math.max(0.32, Math.min(1.0, Math.abs(phys.v2) * 0.12)));

      const hitGlow = phys.impactFlash || 0;
      impactFlash.position.set((adjX1 + adjX2) * 0.5, -0.24, 0);
      impactFlash.material.opacity = hitGlow * 0.95;
      impactLight.intensity = hitGlow * 28;
    },
    getPins(prob, phys) {
      const m1 = phys?.m1 || prob?.simParams?.m1 || 4;
      const m2 = phys?.m2 || prob?.simParams?.m2 || 2;
      return [
        { id: 'c1', label: `m₁ = ${m1} kg`, position: p1Pin, accent: 'sky' },
        { id: 'c2', label: `m₂ = ${m2} kg`, position: p2Pin, accent: 'amber' },
      ];
    },
  };
}

function buildCircularScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.95, 5.4);
  group.add(createStudioFloor(-1.7));

  const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.0), standMat);
  basePlate.position.set(0.05, -1.6, 0);
  group.add(basePlate);

  const buildPulley = (radius, colorHex, xPos) => {
    const wheel = new THREE.Group();
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.08, 16, 48),
      new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.86, roughness: 0.18 })
    );
    const web = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 })
    );
    web.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.26, 20),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 })
    );
    hub.rotation.x = Math.PI / 2;
    wheel.add(rim, web, hub);

    for (let i = 0; i < 4; i += 1) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 1.82, 0.065, 0.13),
        new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.85, roughness: 0.2 })
      );
      spoke.rotation.z = (i * Math.PI) / 4;
      wheel.add(spoke);
    }

    const tracer = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    tracer.position.set(radius, 0, 0.09);
    wheel.add(tracer);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.18), standMat);
    post.position.set(xPos, -0.82, -0.2);
    group.add(post);

    wheel.position.set(xPos, 0, 0);
    return wheel;
  };

  const r1 = 1.12;
  const r2 = 0.66;
  const x1 = -1.25;
  const x2 = 1.35;
  const wheel1 = buildPulley(r1, 0x38bdf8, x1);
  const wheel2 = buildPulley(r2, 0xd99052, x2);
  group.add(wheel1, wheel2);

  // Exact exterior common tangent points connecting both pulleys without gaps
  const distC = x2 - x1;
  const sinA = (r1 - r2) / distC;
  const cosA = Math.sqrt(Math.max(0, 1 - sinA * sinA));
  const makeBelt = (p1, p2) => {
    const curve = new THREE.LineCurve3(p1, p2);
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.032, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x78350f, metalness: 0.55, roughness: 0.35 })
    );
  };
  group.add(
    makeBelt(
      new THREE.Vector3(x1 + r1 * sinA, r1 * cosA, 0),
      new THREE.Vector3(x2 + r2 * sinA, r2 * cosA, 0)
    ),
    makeBelt(
      new THREE.Vector3(x1 + r1 * sinA, -r1 * cosA, 0),
      new THREE.Vector3(x2 + r2 * sinA, -r2 * cosA, 0)
    )
  );

  const keyLight = new THREE.PointLight(0xffe0b2, 18, 8, 1.3);
  keyLight.position.set(0.2, 1.6, 2.2);
  group.add(keyLight);

  return {
    group,
    baseDistance: 5.4,
    update({ dt }) {
      const w1 = 1.6;
      wheel1.rotation.z -= dt * w1;
      wheel2.rotation.z -= dt * (w1 * (r1 / r2));
    },
    getPins(prob) {
      const p = prob?.simParams || {};
      return [
        { id: 'w1', label: `R₁ = ${p.r1 || 20} cm`, position: new THREE.Vector3(-1.25, 1.38, 0), accent: 'sky' },
        { id: 'w2', label: `R₂ = ${p.r2 || 12} cm`, position: new THREE.Vector3(1.35, 0.94, 0), accent: 'amber' },
      ];
    },
  };
}

function buildSpringHookeScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0.2, 0.45, 5.2);
  group.add(createStudioFloor(-2.0));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.18 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.18 });

  // Lab tripod stand + crossbar
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 4.0, 14), steelMat);
  pillar.position.set(-1.35, 0.0, -0.2);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.14, 24), brassMat);
  foot.position.set(-1.35, -1.94, -0.2);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 12), steelMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-0.55, 1.85, -0.1);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), brassMat);
  collar.position.set(0.15, 1.85, 0);
  group.add(pillar, foot, arm, collar);

  // Vertical millimeter ruler beside spring
  const scale = createRulerBar(2.9, 14, 0xfbbf24);
  scale.rotation.z = Math.PI / 2;
  scale.position.set(-0.68, 0.35, 0);
  group.add(scale);

  const spring = new THREE.Mesh(
    createSpringGeometry(12, 0.25, 1.85, 120),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.86, roughness: 0.18 })
  );
  spring.position.set(0.15, 1.8, 0);
  group.add(spring);

  const weight = createBrassWeight(0.38, 0.56);
  const glow = new THREE.PointLight(0xf59e0b, 16, 6.5, 1.3);
  glow.position.set(0.5, 0.1, 1.2);
  weight.add(glow);
  group.add(weight);

  const forceArrow = createVector3D(new THREE.Vector3(0, 1, 0), 0.9, 0x10b981, 0.026);
  group.add(forceArrow.group);

  return {
    group,
    baseDistance: 5.2,
    update({ time, showVectors }) {
      const stretch = 1 + Math.sin(time * 2.4) * 0.22;
      spring.scale.y = stretch;
      const wy = 1.8 - 1.85 * stretch - 0.32;
      weight.position.set(0.15, wy, 0);
      forceArrow.group.visible = showVectors;
      forceArrow.group.position.set(0.75, wy, 0);
      forceArrow.setLength(0.55 + (stretch - 0.78) * 1.4);
    },
  };
}

function buildElevatorScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0.4, 0.7, 5.8);
  group.add(createStudioFloor(-2.0));

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.25 });
  [
    [-1.1, -1.9, -0.7],
    [1.1, -1.9, -0.7],
    [-1.1, -1.9, 0.7],
    [1.1, -1.9, 0.7],
  ].forEach(([x, y, z]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.1, 12), frameMat);
    col.position.set(x, y + 2.05, z);
    group.add(col);
  });

  const pulleyWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.055, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.18 })
  );
  pulleyWheel.position.set(0, 2.2, 0);
  group.add(pulleyWheel);

  const cabin = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 1.55, 1.15),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0.1 })
  );
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.12, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.24 })
  );
  floorDeck.position.y = -0.74;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.1, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.22 })
  );
  roof.position.y = 0.74;

  const cargo = createBrassWeight(0.34, 0.48);
  cargo.position.y = -0.44;
  const cabinLight = new THREE.PointLight(0xfbbf24, 15, 5, 1.3);
  cabinLight.position.set(0, 0.35, 0.4);
  cabin.add(glass, floorDeck, roof, cargo, cabinLight);
  group.add(cabin);

  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 })
  );
  group.add(cable);

  return {
    group,
    baseDistance: 5.8,
    update({ time }) {
      const cy = Math.sin(time * 1.5) * 0.88;
      cabin.position.y = cy;
      pulleyWheel.rotation.z = -cy * 2.2;
      const topY = cy + 0.78;
      const len = Math.max(0.2, 2.2 - topY);
      cable.scale.y = len;
      cable.position.set(0, topY + len * 0.5, 0);
    },
  };
}

function buildLeverScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.85, 5.4);
  group.add(createStudioFloor(-1.7));

  const fulcrum = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 0.95, 4),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.22 })
  );
  fulcrum.rotation.y = Math.PI / 4;
  fulcrum.position.y = -1.22;
  group.add(fulcrum);

  const beamGroup = new THREE.Group();
  beamGroup.position.y = -0.75;
  const beam = createRulerBar(5.0, 12, 0xfbbf24);
  beam.scale.set(1, 2.2, 2.0);
  // Torque equilibrium: m1 * l1 = m2 * l2 => (2.0 * 1.05 = 1.0 * 2.10)
  const w1 = createBrassWeight(0.36, 0.54);
  w1.position.set(-1.05, 0.33, 0);
  const w2 = createBrassWeight(0.28, 0.42);
  w2.position.set(2.1, 0.27, 0);
  beamGroup.add(beam, w1, w2);
  group.add(beamGroup);

  const warmGlow = new THREE.PointLight(0xffcb80, 18, 8, 1.3);
  warmGlow.position.set(0, 1.6, 2.0);
  group.add(warmGlow);

  return {
    group,
    baseDistance: 5.4,
    update({ time, answerState }) {
      beamGroup.rotation.z = answerState === 'correct' ? 0 : Math.sin(time * 1.9) * Math.exp(-(time % 4) * 0.4) * 0.08;
    },
  };
}

function buildEnergyTrackScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 1.15, 5.8);
  group.add(createStudioFloor(-1.75));

  const railOffsets = [-0.16, 0.16];
  const makeCurve = (zOff) => {
    const pts = [];
    for (let i = 0; i <= 50; i += 1) {
      const x = -2.85 + (5.7 * i) / 50;
      const y = 0.25 * x * x - 1.2;
      pts.push(new THREE.Vector3(x, y, zOff));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  const centerCurve = makeCurve(0);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.18 });
  railOffsets.forEach((zOff) => {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(makeCurve(zOff), 56, 0.04, 10, false), railMat));
  });

  // Support pillars
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
  [-2.4, -1.2, 0, 1.2, 2.4].forEach((px) => {
    const py = 0.25 * px * px - 1.2;
    const h = py - -1.75;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 10), pillarMat);
    p.position.set(px, -1.75 + h * 0.5, 0);
    group.add(p);
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 32, 22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.75, metalness: 0.88, roughness: 0.14 })
  );
  const ballHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf59e0b, blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  ballHalo.scale.set(1.0, 1.0, 1);
  ball.add(ballHalo);
  ball.add(new THREE.PointLight(0xf59e0b, 22, 6.5, 1.3));
  group.add(ball);

  return {
    group,
    baseDistance: 5.8,
    update({ time }) {
      const u = Math.sin(time * 1.75) * 0.5 + 0.5;
      ball.position.copy(centerCurve.getPointAt(u)).add(new THREE.Vector3(0, 0.24, 0));
    },
  };
}

function buildMotionForcesScene(sceneKey, problem, camera) {
  const topicId = problem?.topicId || 16;
  const variant = problem?.sceneVariant ?? (topicId % 7);

  // Density two-pan brass balance (Topic 15 or Variant 1)
  if (topicId === 15 || variant === 1) {
    const group = new THREE.Group();
    camera.position.set(0, 0.95, 4.9);
    group.add(createStudioFloor(-1.55));

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.9, roughness: 0.18 });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.1, 20), brassMat);
    pillar.position.y = -0.5;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 28), brassMat);
    base.position.y = -1.5;
    group.add(pillar, base);

    const beamGroup = new THREE.Group();
    beamGroup.position.y = 0.55;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.14), brassMat);
    beamGroup.add(beam);

    const makePan = (x, childMesh) => {
      const pan = new THREE.Group();
      pan.position.set(x, -0.75, 0);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 8), brassMat);
      rod.position.y = 0.37;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.07, 24), brassMat);
      pan.add(rod, plate, childMesh);
      return pan;
    };

    const goldCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.16 })
    );
    goldCube.position.y = 0.25;
    const acrylicCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.68),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0.15 })
    );
    acrylicCube.position.y = 0.38;

    const leftPan = makePan(-1.45, goldCube);
    const rightPan = makePan(1.45, acrylicCube);
    beamGroup.add(leftPan, rightPan);
    group.add(beamGroup);

    const light = new THREE.PointLight(0xffdfb8, 20, 8, 1.3);
    light.position.set(0.4, 2.0, 2.4);
    group.add(light);

    return {
      group,
      baseDistance: 4.9,
      update({ time }) {
        const tilt = 0.08 * Math.exp(-time * 0.6) * Math.sin(time * 2.4);
        beamGroup.rotation.z = tilt;
        leftPan.rotation.z = -tilt;
        rightPan.rotation.z = -tilt;
      },
    };
  }

  // Variant 4: Vertical Atwood Pulley Machine (two unequal hanging brass weights over overhead pulley!)
  if (variant === 4) {
    const group = new THREE.Group();
    camera.position.set(0, 0.55, 5.1);
    group.add(createStudioFloor(-1.9));

    const pulley = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.065, 14, 36),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.18 })
    );
    pulley.position.y = 1.6;
    const mount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 })
    );
    mount.position.y = 1.95;
    group.add(pulley, mount);

    const mHeavy = createBrassWeight(0.4, 0.58);
    const mLight = createBrassWeight(0.28, 0.4);
    const cordL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    const cordR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    const tArrow = createVector3D(new THREE.Vector3(0, 1, 0), 0.72, 0x38bdf8, 0.024);
    group.add(mHeavy, mLight, cordL, cordR, tArrow.group);
    group.add(new THREE.PointLight(0xffcb80, 18, 8, 1.3));

    return {
      group,
      baseDistance: 5.1,
      update({ time, showVectors }) {
        const s = Math.sin(time * 1.45);
        const yL = -0.35 - s * 0.72;
        const yR = -0.35 + s * 0.72;
        mHeavy.position.set(-0.52, yL, 0);
        mLight.position.set(0.52, yR, 0);
        pulley.rotation.z = s * 1.35;

        const lenL = Math.max(0.2, 1.6 - yL);
        cordL.scale.y = lenL;
        cordL.position.set(-0.52, yL + lenL * 0.5, 0);
        const lenR = Math.max(0.2, 1.6 - yR);
        cordR.scale.y = lenR;
        cordR.position.set(0.52, yR + lenR * 0.5, 0);

        tArrow.group.visible = showVectors;
        tArrow.group.position.set(-0.52, yL + 0.38, 0);
      },
    };
  }

  // Variants 0, 2, 3, 5, 6: Track / Inclined Ramp / Table Pulley / Coupled Train
  const isInclined = variant === 2 || variant === 5 || [27, 28, 29, 34, 40].includes(topicId);
  const uphill = variant === 5;
  const hasPulley = variant === 3 && !isInclined;
  const coupledTrain = variant === 6 && !isInclined;

  const group = new THREE.Group();
  camera.position.set(0.25, 1.15, 5.1);
  group.add(createStudioFloor(-1.35));

  const trackGroup = new THREE.Group();
  trackGroup.position.set(0, isInclined ? -0.25 : -0.68, 0);
  if (isInclined) trackGroup.rotation.z = uphill ? 0.22 : -0.24;

  const rail = createRulerBar(5.8, 14, 0x94a3b8);
  rail.scale.set(1, 1.8, 4.8);
  trackGroup.add(rail);

  let mover;
  if (isInclined) {
    mover = createBrassWeight(0.42, 0.54);
    mover.position.y = 0.32;
  } else {
    mover = createLabCart(0xf59e0b);
    const payload = createBrassWeight(0.24, 0.34);
    payload.position.y = 0.54;
    mover.add(payload);
    mover.position.y = 0.06;
  }
  const moverLight = new THREE.PointLight(0xffb74d, 16, 6, 1.3);
  moverLight.position.set(0, 0.8, 0.9);
  mover.add(moverLight);
  trackGroup.add(mover);

  // Coupled second trailer cart for Variant 6
  let trailer = null;
  if (coupledTrain) {
    trailer = createLabCart(0x38bdf8);
    trailer.position.y = 0.06;
    trackGroup.add(trailer);
  }

  // Table-edge pulley + hanging weight for Variant 3
  let edgeWeight = null;
  if (hasPulley) {
    const edgeWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.04, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.9 })
    );
    edgeWheel.position.set(2.95, 0.14, 0);
    trackGroup.add(edgeWheel);
    edgeWeight = createBrassWeight(0.22, 0.34);
    trackGroup.add(edgeWeight);
  }

  const fVec = createVector3D(new THREE.Vector3(1, 0, 0), 1.15, 0xf59e0b, 0.032);
  const fFriction = createVector3D(new THREE.Vector3(-1, 0, 0), 0.65, 0xef4444, 0.025);
  const nVec = createVector3D(new THREE.Vector3(0, 1, 0), 0.88, 0x38bdf8, 0.025);
  trackGroup.add(fVec.group, fFriction.group, nVec.group);

  const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 0.92, 0xa855f7, 0.025);
  group.add(trackGroup, mgVec.group);

  const benchLight = new THREE.PointLight(0xffe0b2, 18, 9, 1.3);
  benchLight.position.set(-0.5, 2.2, 2.6);
  group.add(benchLight);

  const worldPos = new THREE.Vector3();

  return {
    group,
    baseDistance: 5.1,
    update({ time, phys, showVectors }) {
      const mVal = phys?.m ?? problem?.simParams?.m ?? 4;
      const fVal = phys?.F ?? problem?.simParams?.F ?? 20;
      const muVal = phys?.mu ?? problem?.simParams?.mu ?? 0;
      const fFrVal = phys?.Ffr ?? (muVal * mVal * 9.8);
      const aVal = phys?.a ?? (Math.max(0, fVal - fFrVal) / Math.max(0.2, mVal));

      fVec.group.visible = showVectors;
      fFriction.group.visible = showVectors && (isInclined || muVal > 0.01);
      nVec.group.visible = showVectors;
      mgVec.group.visible = showVectors;

      fVec.setLength(Math.max(0.35, Math.min(1.9, 0.42 + fVal * 0.032)));
      fFriction.setLength(Math.max(0.25, Math.min(1.45, 0.25 + fFrVal * 0.045)));
      const weightLen = Math.max(0.42, Math.min(1.55, 0.45 + mVal * 0.065));
      nVec.setLength(weightLen);
      mgVec.setLength(weightLen);

      const cycleDur = phys && phys.mode === 'dynamics'
        ? Math.max(1.35, Math.min(6.5, 4.4 / Math.sqrt(Math.max(0.3, Math.abs(aVal) * 0.38))))
        : 3.1;
      const t = (time % cycleDur) / cycleDur;
      const progress = topicId === 14 && variant === 0 ? t : t * t;
      const x = -1.75 + 3.5 * progress;
      mover.position.x = x;
      if (trailer) trailer.position.x = x - 1.38;
      if (edgeWeight) edgeWeight.position.set(3.15, 0.0 - progress * 0.58, 0);

      const forceY = isInclined ? 0.36 : 0.34;
      fVec.group.position.set(x + 0.62, forceY, 0);
      fFriction.group.position.set(x - 0.44, 0.2, 0);
      nVec.group.position.set(x, 0.62, 0);

      mover.getWorldPosition(worldPos);
      mgVec.group.position.set(worldPos.x, worldPos.y, worldPos.z);
    },
  };
}
