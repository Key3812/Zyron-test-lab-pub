import * as THREE from 'three';
import {
  createBrassWeight,
  createFloorReflectionStreak,
  createRulerBar,
  createSpringGeometry,
  createStudioFloor,
  createVector3D,
  getGlowTexture,
} from '../threeHelpers.js';

export function buildScene(sceneKey, problem, camera, controls) {
  controls.target.set(0, 0, 0);
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  switch (sceneKey) {
    case 'pendulum_3d':
      if (variant === 6) return buildSpringOscillatorScene(problem, camera, 2);
      return buildPendulumScene(problem, camera, variant);
    case 'spring_oscillator':
      if (variant === 4) return buildPendulumScene(problem, camera, 4);
      if (variant === 5) return buildWaveMeshScene(problem, camera, 1);
      return buildSpringOscillatorScene(problem, camera, variant);
    case 'wave_mesh_3d':
      if (variant === 5) return buildPendulumScene(problem, camera, 4);
      return buildWaveMeshScene(problem, camera, variant);
    case 'hydraulic_press':
      if (variant === 4) return buildCommunicatingVesselsScene(problem, camera, 1);
      if (variant === 5) return buildBuoyancyTankScene(problem, camera, 2);
      return buildHydraulicPressScene(problem, camera, variant);
    case 'communicating_vessels':
      if (variant === 3) return buildBernoulliPipeScene(problem, camera, 1);
      if (variant === 5) return buildHydraulicPressScene(problem, camera, 1);
      return buildCommunicatingVesselsScene(problem, camera, variant);
    case 'bernoulli_pipe':
      if (variant === 4) return buildCommunicatingVesselsScene(problem, camera, 2);
      if (variant === 6) return buildWaveMeshScene(problem, camera, 2);
      return buildBernoulliPipeScene(problem, camera, variant);
    default:
      if (variant === 3) return buildHydraulicPressScene(problem, camera, 2);
      if (variant === 5) return buildCommunicatingVesselsScene(problem, camera, 0);
      return buildBuoyancyTankScene(problem, camera, variant);
  }
}

function buildPendulumScene(problem, camera, variant = 0) {
  const group = new THREE.Group();
  const isConical = variant === 3;
  const isTwin = variant === 4;
  const isDamped = variant === 5;
  const paramL = Number(problem?.simParams?.L);
  const rodLen = Number.isFinite(paramL) && paramL > 0
    ? Math.min(3.55, Math.max(1.45, 1.35 + Math.sqrt(paramL) * 0.78))
    : variant === 1 ? 2.15 : variant === 2 ? 3.35 : 3.05;

  camera.position.set(isConical ? 1.1 : 0, isConical ? 0.95 : 0.5, 5.6);
  const floorY = -1.98;
  group.add(createStudioFloor(floorY));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.9, roughness: 0.16 });
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 0.14, 36), brassMat);
  mount.position.y = 2.08;
  const clevis = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 24), brassMat);
  clevis.position.y = 1.98;
  group.add(mount, clevis);

  // Dashed white equilibrium line straight to floor
  const eqPts = [];
  for (let i = 0; i < 18; i += 1) {
    const y1 = 1.95 - (i / 18) * 3.85;
    eqPts.push(new THREE.Vector3(0, y1, 0), new THREE.Vector3(0, y1 - 0.11, 0));
  }
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(eqPts),
      new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.5 })
    )
  );

  // Circular path for conical pendulum OR cyan planar swing arc
  if (isConical) {
    const rCircle = rodLen * Math.sin(0.45);
    const circleRing = new THREE.Mesh(
      new THREE.TorusGeometry(rCircle, 0.016, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    circleRing.rotation.x = Math.PI / 2;
    circleRing.position.y = 1.98 - rodLen * Math.cos(0.45);
    group.add(circleRing);
  } else {
    const arcPts = [];
    for (let i = 0; i <= 48; i += 1) {
      const th = -0.52 + (1.04 * i) / 48;
      arcPts.push(new THREE.Vector3(rodLen * Math.sin(th), 1.98 - rodLen * Math.cos(th), 0));
    }
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts), 48, 0.015, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
      )
    );
  }

  const ghostPivot = new THREE.Group();
  ghostPivot.position.set(isTwin ? -0.95 : 0, 1.98, isTwin ? 0.15 : -0.06);
  const ghostRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, rodLen, 10),
    new THREE.MeshStandardMaterial({
      color: isTwin ? 0x38bdf8 : 0x334155,
      metalness: 0.78,
      roughness: 0.3,
      transparent: !isTwin,
      opacity: isTwin ? 1 : 0.45,
    })
  );
  ghostRod.position.y = -rodLen / 2;
  const ghostBob = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 16),
    new THREE.MeshStandardMaterial({
      color: isTwin ? 0x38bdf8 : 0x1e293b,
      emissive: isTwin ? 0x0369a1 : 0x000000,
      metalness: 0.85,
      roughness: 0.2,
      transparent: !isTwin,
      opacity: isTwin ? 1 : 0.65,
    })
  );
  ghostBob.position.y = -rodLen;
  ghostPivot.add(ghostRod, ghostBob);
  if (!isConical) group.add(ghostPivot);

  const pivot = new THREE.Group();
  pivot.position.set(isTwin ? 0.95 : 0, 1.98, 0);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, rodLen, 14), brassMat);
  rod.position.y = -rodLen / 2;
  pivot.add(rod);

  const bob = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 36, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x5c2604, emissiveIntensity: 0.45, metalness: 0.9, roughness: 0.14 })
  );
  bob.position.y = -rodLen;
  const bobGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf59e0b, blending: THREE.AdditiveBlending, opacity: 0.7 })
  );
  bobGlow.scale.set(1.25, 1.25, 1);
  bob.add(bobGlow);
  bob.add(new THREE.PointLight(0xf59e0b, 30, 8, 1.3));
  pivot.add(bob);
  group.add(pivot);

  const goldStreak = createFloorReflectionStreak(0xf59e0b, 1.1, 3.0);
  goldStreak.position.y = floorY + 0.008;
  const blueStreak = createFloorReflectionStreak(0x60a5fa, 1.0, 2.7);
  blueStreak.position.y = floorY + 0.008;
  group.add(goldStreak, blueStreak);

  const speedFactor = variant === 1 ? 2.65 : variant === 2 ? 1.65 : 2.1;

  return {
    group,
    baseDistance: 5.6,
    update({ phys, time }) {
      if (isConical) {
        const phi = time * 2.2;
        pivot.rotation.order = 'YXZ';
        pivot.rotation.y = phi;
        pivot.rotation.z = 0.45;
        goldStreak.position.set(Math.sin(0.45) * rodLen * Math.cos(phi), floorY + 0.008, -Math.sin(0.45) * rodLen * Math.sin(phi));
        blueStreak.visible = false;
        return;
      }

      const damp = isDamped ? Math.exp(-((time % 7) * 0.35)) : 1;
      const th = phys && phys.mode === 'oscillation'
        ? phys.theta * damp
        : 0.46 * damp * Math.sin(time * speedFactor);
      pivot.rotation.z = th;
      ghostPivot.rotation.z = isTwin ? 0.46 * Math.cos(time * speedFactor) : -th;
      goldStreak.position.x = (isTwin ? 0.95 : 0) + Math.sin(th) * rodLen;
      blueStreak.position.x = (isTwin ? -0.95 : 0) + Math.sin(ghostPivot.rotation.z) * rodLen;
    },
  };
}

function buildSpringOscillatorScene(problem, camera, variant = 0) {
  const isHorizontal = variant % 2 === 1;
  const group = new THREE.Group();
  camera.position.set(0.25, 0.5, 5.2);
  group.add(createStudioFloor(-2.0));

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.18 });
  const spring = new THREE.Mesh(
    createSpringGeometry(12, 0.27, 1.85, 120),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.18 })
  );
  const mass = createBrassWeight(0.42, 0.62);
  mass.add(new THREE.PointLight(0xf59e0b, 18, 6.5, 1.3));

  if (isHorizontal) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 1.0), steelMat);
    wall.position.set(-2.4, -0.55, 0);
    spring.rotation.z = Math.PI / 2;
    spring.position.set(-2.3, -0.65, 0);
    const bench = createRulerBar(5.2, 12, 0x94a3b8);
    bench.position.set(0, -1.1, 0);
    group.add(wall, bench, spring, mass);

    return {
      group,
      baseDistance: 5.2,
      update({ time }) {
        const s = 1 + Math.sin(time * 3.1) * 0.35;
        spring.scale.y = s;
        mass.position.set(-2.3 + 1.85 * s + 0.34, -0.75, 0);
      },
    };
  }

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 4.0, 14), steelMat);
  pillar.position.set(-1.35, 0, -0.15);
  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 12), steelMat);
  crossArm.rotation.z = Math.PI / 2;
  crossArm.position.set(-0.55, 1.85, -0.05);
  group.add(pillar, crossArm);

  spring.position.set(0.15, 1.82, 0);
  group.add(spring, mass);

  return {
    group,
    baseDistance: 5.2,
    update({ time }) {
      const s = 1 + Math.sin(time * 2.9) * 0.26;
      spring.scale.y = s;
      mass.position.set(0.15, 1.82 - 1.85 * s - 0.34, 0);
    },
  };
}

function buildWaveMeshScene(problem, camera, variant = 0) {
  const group = new THREE.Group();
  camera.position.set(1.8, 2.35, 5.3);
  group.add(createStudioFloor(-1.6));

  const isSound = problem?.topicId === 56 || variant === 2;
  const isInterference = variant === 3;
  const isStanding = variant === 1;
  const cols = 20;
  const rows = 12;
  const total = cols * rows;

  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, metalness: 0.55, roughness: 0.25 }),
    total
  );
  group.add(mesh);

  if (isSound) {
    const speakerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 0.45, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.85, roughness: 0.22, side: THREE.DoubleSide })
    );
    speakerCone.rotation.z = -Math.PI / 2;
    speakerCone.position.set(-4.1, 0, 0);
    group.add(speakerCone);
  }

  const waveLight = new THREE.PointLight(0x38bdf8, 20, 10, 1.3);
  waveLight.position.set(0, 2.2, 1.2);
  group.add(waveLight);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  return {
    group,
    baseDistance: 5.3,
    update({ time }) {
      let idx = 0;
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          const x = (c - cols / 2) * 0.34;
          const z = (r - rows / 2) * 0.34;
          let phase;
          if (isInterference) {
            const d1 = Math.hypot(x + 1.0, z + 0.9);
            const d2 = Math.hypot(x + 1.0, z - 0.9);
            phase = (Math.sin(d1 * 3.0 - time * 4.0) + Math.sin(d2 * 3.0 - time * 4.0)) * 0.28;
          } else if (isStanding) {
            phase = Math.sin(x * 2.0) * Math.cos(time * 4.0) * 0.45;
          } else if (isSound) {
            phase = Math.sin(x * 2.2 - time * 4.5) * Math.exp(-Math.abs(z) * 0.15) * 0.45;
          } else {
            phase = Math.sin(Math.hypot(x + 1.2, z) * 2.4 - time * 3.8) * 0.42;
          }
          dummy.position.set(x, phase, z);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);
          color.setHSL(0.55 - phase * 0.35, 0.9, 0.58);
          mesh.setColorAt(idx, color);
          idx += 1;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

function buildBuoyancyTankScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(1.2, 1.0, 5.2);
  group.add(createStudioFloor(-1.85));

  const tankFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.2 });
  const corners = [
    [-1.55, -0.25, -1.05],
    [1.55, -0.25, -1.05],
    [-1.55, -0.25, 1.05],
    [1.55, -0.25, 1.05],
  ];
  corners.forEach(([x, y, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 10), tankFrameMat);
    post.position.set(x, y, z);
    group.add(post);
  });

  const tankGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 2.8, 2.1),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.05 })
  );
  tankGlass.position.y = -0.25;
  group.add(tankGlass);

  const water = new THREE.Mesh(
    new THREE.BoxGeometry(2.98, 1.95, 1.98),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.38, roughness: 0.12 })
  );
  water.position.y = -0.64;
  group.add(water);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.84, 0.84),
    new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.86, roughness: 0.2 })
  );
  cube.add(new THREE.PointLight(0x38bdf8, 18, 6.5, 1.3));
  group.add(cube);

  const faVec = createVector3D(new THREE.Vector3(0, 1, 0), 1.05, 0x10b981, 0.03);
  const mgVec = createVector3D(new THREE.Vector3(0, -1, 0), 0.85, 0xef4444, 0.028);
  group.add(faVec.group, mgVec.group);

  return {
    group,
    baseDistance: 5.2,
    update({ time, showVectors }) {
      const y = 0.02 + Math.sin(time * 2.1) * 0.15;
      cube.position.y = y;
      cube.rotation.z = Math.sin(time * 1.4) * 0.03;
      faVec.group.visible = showVectors;
      mgVec.group.visible = showVectors;
      // Archimedes' principle: deeper submersion increases upward F_A while mg stays constant
      const waterSurfaceY = 0.335;
      const submergedFrac = Math.max(0.25, Math.min(1, (waterSurfaceY - (y - 0.42)) / 0.84));
      faVec.group.position.set(0, y + 0.44, 0);
      faVec.setLength(0.45 + submergedFrac * 0.85);
      mgVec.group.position.set(0, y - 0.44, 0);
    },
  };
}

function buildHydraulicPressScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.95, 5.4);
  group.add(createStudioFloor(-1.85));

  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.2, roughness: 0.08 });
  const fluidMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.45, transparent: true, opacity: 0.72, roughness: 0.15 });

  const baseTank = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.55, 1.1), glassMat);
  baseTank.position.y = -1.45;
  const baseFluid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.46, 1.0), fluidMat);
  baseFluid.position.y = -1.45;

  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 2.0, 24), glassMat);
  colL.position.set(-1.35, -0.2, 0);
  const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 2.0, 28), glassMat);
  colR.position.set(1.05, -0.2, 0);

  const fluidL = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.0, 24), fluidMat);
  const fluidR = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.0, 28), fluidMat);

  const pistonL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.86, roughness: 0.18 })
  );
  const pistonR = new THREE.Group();
  const discR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.2, 28),
    new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.8, roughness: 0.2 })
  );
  const load = createBrassWeight(0.42, 0.56);
  load.position.y = 0.38;
  pistonR.add(discR, load);

  const f1Arrow = createVector3D(new THREE.Vector3(0, -1, 0), 0.6, 0xf59e0b, 0.024);
  const f2Arrow = createVector3D(new THREE.Vector3(0, 1, 0), 1.15, 0x10b981, 0.034);
  group.add(baseTank, baseFluid, colL, colR, fluidL, fluidR, pistonL, pistonR, f1Arrow.group, f2Arrow.group);

  const waterLight = new THREE.PointLight(0x38bdf8, 18, 7.5, 1.3);
  waterLight.position.set(0, 0.6, 2.0);
  group.add(waterLight);

  return {
    group,
    baseDistance: 5.4,
    update({ time, showVectors }) {
      // Pascal's law & volume conservation: S1 * dh1 = S2 * dh2 (r1=0.35, r2=0.84 => ratio=5.76)
      const s = Math.sin(time * 2.0);
      const baseFluidTop = -1.22;
      const hL = 1.28 - s * 0.46;
      const hR = 1.28 + s * 0.08;

      fluidL.scale.y = hL;
      fluidL.position.set(-1.35, baseFluidTop + hL * 0.5, 0);
      fluidR.scale.y = hR;
      fluidR.position.set(1.05, baseFluidTop + hR * 0.5, 0);

      const yL = baseFluidTop + hL + 0.1;
      const yR = baseFluidTop + hR + 0.1;
      pistonL.position.set(-1.35, yL, 0);
      pistonR.position.set(1.05, yR, 0);
      f1Arrow.group.visible = showVectors;
      f2Arrow.group.visible = showVectors;
      f1Arrow.group.position.set(-1.35, yL + 0.85, 0);
      f2Arrow.group.position.set(1.05, yR + 0.78, 0);
    },
  };
}

function buildCommunicatingVesselsScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.8, 5.4);
  group.add(createStudioFloor(-1.85));

  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, roughness: 0.08 });
  const fluidMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.45, transparent: true, opacity: 0.72, roughness: 0.12 });

  const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.6, 16), glassMat);
  manifold.rotation.z = Math.PI / 2;
  manifold.position.y = -1.42;
  const manifoldFluid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.5, 16), fluidMat);
  manifoldFluid.rotation.z = Math.PI / 2;
  manifoldFluid.position.y = -1.42;
  group.add(manifold, manifoldFluid);

  const specs = [
    { x: -1.45, rTop: 0.24, rBot: 0.24 },
    { x: 0, rTop: 0.52, rBot: 0.28 },
    { x: 1.45, rTop: 0.32, rBot: 0.44 },
  ];

  const fluidMeshes = [];
  specs.forEach(({ x, rTop, rBot }) => {
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 2.5, 24), glassMat);
    vessel.position.set(x, -0.25, 0);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry((rTop + rBot) * 0.48, rBot * 0.92, 1.55, 24), fluidMat);
    liq.position.set(x, -0.72, 0);
    group.add(vessel, liq);
    fluidMeshes.push(liq);
  });

  // Glowing horizontal equal-pressure meniscus laser line
  group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.1, 0.06, 0.48), new THREE.Vector3(2.1, 0.06, 0.48)]),
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
    )
  );

  group.add(new THREE.PointLight(0x38bdf8, 18, 7.5, 1.3));
  return {
    group,
    baseDistance: 5.4,
    update({ time }) {
      // Hydrostatic equilibrium: all connected columns stay strictly level together
      const gentlePulse = Math.sin(time * 1.4) * 0.015;
      fluidMeshes.forEach((m) => {
        m.position.y = -0.72 + gentlePulse;
      });
    },
  };
}

function buildBernoulliPipeScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(0, 0.75, 5.5);
  group.add(createStudioFloor(-1.85));

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    side: THREE.DoubleSide,
  });

  // Smooth Lathe Venturi profile rotated along X axis
  const pts = [];
  for (let i = 0; i <= 32; i += 1) {
    const u = i / 32;
    const x = -2.6 + u * 5.2;
    const throatFactor = Math.exp(-x * x * 1.4);
    const r = 0.86 - 0.48 * throatFactor;
    pts.push(new THREE.Vector2(r, x));
  }
  const venturi = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), glassMat);
  venturi.rotation.z = -Math.PI / 2;
  group.add(venturi);

  const getRadiusAtX = (x) => 0.86 - 0.48 * Math.exp(-x * x * 1.4);

  // Two vertical glass piezometer tubes seated cleanly on top wall of Venturi pipe
  const makeStandpipe = (xPos, colHeight) => {
    const wallY = getRadiusAtX(xPos) - 0.04;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 18), glassMat);
    tube.position.set(xPos, wallY + 0.8, 0);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, colHeight, 16),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.55, transparent: true, opacity: 0.82 })
    );
    col.position.set(xPos, wallY + colHeight * 0.5, 0);
    group.add(tube, col);
  };
  makeStandpipe(-1.7, 1.28);
  makeStandpipe(0, 0.44);

  const count = 32;
  const dots = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.85 }),
    count
  );
  group.add(dots);
  group.add(new THREE.PointLight(0x38bdf8, 18, 7.5, 1.3));
  const dummy = new THREE.Object3D();
  const particleX = Array.from({ length: count }, (_, i) => -2.55 + (i / count) * 5.1);

  return {
    group,
    baseDistance: 5.5,
    update({ dt, time }) {
      // Real continuity law S1*v1 = S2*v2: particles accelerate cleanly inside the narrow throat!
      for (let i = 0; i < count; i += 1) {
        const r = getRadiusAtX(particleX[i]);
        const speed = 1.05 * Math.pow(0.86 / r, 2);
        particleX[i] += speed * dt;
        if (particleX[i] > 2.55) particleX[i] = -2.55;

        const rMax = r * 0.72;
        const angle = i * 1.9 + time * 1.6;
        dummy.position.set(particleX[i], Math.sin(angle) * rMax, Math.cos(angle) * rMax);
        const stretch = Math.min(1.8, Math.pow(0.86 / r, 1.2));
        dummy.scale.set(stretch, 1, 1);
        dummy.updateMatrix();
        dots.setMatrixAt(i, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    },
  };
}
