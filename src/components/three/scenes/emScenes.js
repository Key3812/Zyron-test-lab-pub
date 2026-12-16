import * as THREE from 'three';
import { createStudioFloor, createVector3D, getGlowTexture } from '../threeHelpers.js';

export function buildScene(sceneKey, problem, camera, controls) {
  controls.target.set(0, 0, 0);
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  switch (sceneKey) {
    case 'coulomb_field_3d':
      if (variant === 4) return buildCapacitorScene(problem, camera);
      if (variant === 5) return buildCapacitorScene({ ...problem, topicId: 81 }, camera);
      return buildCoulombScene(camera, variant);
    case 'capacitor_3d':
      if (variant === 3 || variant === 6) return buildCoulombScene(camera, variant);
      if (variant === 4) return buildCircuitScene('circuit_3d', camera, 1, problem);
      return buildCapacitorScene(variant === 1 || variant === 5 ? { ...problem, topicId: 81 } : problem, camera);
    case 'circuit_3d':
    case 'media_conduction':
      if (variant === 5) return buildLorentzHelixScene(camera);
      if (variant === 6) return buildGeneratorScene(problem, camera, 1);
      return buildCircuitScene(sceneKey, camera, variant, problem);
    case 'lorentz_helix_3d':
      if (variant === 2 || variant === 5) return buildMagnetAmpereScene(camera);
      if (variant === 4) return buildEmWaveScene(camera);
      return buildLorentzHelixScene(camera);
    case 'em_wave_3d':
      if (variant === 2 || variant === 5) return buildCircuitScene('circuit_3d', camera, variant, problem);
      if (variant === 3 || variant === 6) return buildGeneratorScene(problem, camera, variant);
      return buildEmWaveScene(camera);
    case 'generator_transformer_3d':
      if (variant === 2 || variant === 5) return buildMagnetAmpereScene(camera);
      if (variant === 4) return buildEmWaveScene(camera);
      return buildGeneratorScene(problem, camera, variant);
    default:
      if (variant === 3 || variant === 6) return buildLorentzHelixScene(camera);
      return buildMagnetAmpereScene(camera);
  }
}

function buildCoulombScene(camera, variant = 0) {
  const isRepel = variant === 1 || variant === 2;
  const group = new THREE.Group();
  camera.position.set(0, 1.05, 5.3);
  group.add(createStudioFloor(-1.7));

  const standMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3, roughness: 0.1 });
  [-1.55, 1.55].forEach((x) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 1.35, 18), standMat);
    ped.position.set(x, -1.0, 0);
    group.add(ped);
  });

  const q1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.85, metalness: 0.55, roughness: 0.2 })
  );
  q1.position.x = -1.55;
  q1.add(new THREE.PointLight(0xf59e0b, 20, 6.5, 1.3));

  const q2Color = isRepel ? 0xf59e0b : 0x38bdf8;
  const q2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 22),
    new THREE.MeshStandardMaterial({ color: q2Color, emissive: isRepel ? 0xb45309 : 0x0284c7, emissiveIntensity: 0.85, metalness: 0.55, roughness: 0.2 })
  );
  q2.position.x = 1.55;
  q2.add(new THREE.PointLight(q2Color, 20, 6.5, 1.3));

  // Curved field lines connecting opposite dipole OR flaring outward for same-sign repulsion
  const fieldMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.52 });
  if (!isRepel) {
    [-0.95, 0.95, 0.5].forEach((arch, idx) => {
      const zCurve = idx === 2 ? 0.95 : 0;
      const pts = [];
      for (let i = 0; i <= 24; i += 1) {
        const u = i / 24;
        const x = -1.55 + u * 3.1;
        const s = Math.sin(u * Math.PI);
        pts.push(new THREE.Vector3(x, s * (idx === 2 ? 0.25 : arch), s * zCurve));
      }
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.018, 6, false), fieldMat));
    });
  }

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.022, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65 })
  );
  ring1.position.x = -1.55;
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.022, 10, 48),
    new THREE.MeshBasicMaterial({ color: q2Color, transparent: true, opacity: 0.65 })
  );
  ring2.position.x = 1.55;

  const f1 = createVector3D(new THREE.Vector3(isRepel ? -1 : 1, 0, 0), 0.85, isRepel ? 0xef4444 : 0x10b981, 0.026);
  f1.group.position.set(isRepel ? -2.05 : -1.1, 0, 0);
  const f2 = createVector3D(new THREE.Vector3(isRepel ? 1 : -1, 0, 0), 0.85, isRepel ? 0xef4444 : 0x10b981, 0.026);
  f2.group.position.set(isRepel ? 2.05 : 1.1, 0, 0);

  group.add(q1, q2, ring1, ring2, f1.group, f2.group);

  return {
    group,
    baseDistance: 5.3,
    update({ time }) {
      const s = 1 + Math.sin(time * 2.5) * 0.14;
      ring1.scale.set(s, s, 1);
      ring2.scale.set(s, s, 1);
      ring1.rotation.y = time * 0.9;
      ring2.rotation.y = -time * 0.9;
    },
  };
}

function buildCapacitorScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(1.55, 0.95, 4.9);
  group.add(createStudioFloor(-1.7));

  const copperMat = new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.88, roughness: 0.18 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.84, roughness: 0.2 });

  const leftPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 1.9), copperMat);
  leftPlate.position.x = -1.05;
  const rightPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 1.9), steelMat);
  rightPlate.position.x = 1.05;
  group.add(leftPlate, rightPlate);

  if (problem?.topicId === 81) {
    const dielectric = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.05, 1.75),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.3, roughness: 0.08 })
    );
    group.add(dielectric);
  }

  for (let y = -0.65; y <= 0.66; y += 0.65) {
    for (let z = -0.45; z <= 0.46; z += 0.45) {
      const arrow = createVector3D(new THREE.Vector3(1, 0, 0), 1.75, 0xf59e0b, 0.02);
      arrow.group.position.set(-0.9, y, z);
      group.add(arrow.group);
    }
  }

  const plateGlow = new THREE.PointLight(0xffcb80, 18, 7.5, 1.3);
  plateGlow.position.set(0, 1.4, 2.0);
  group.add(plateGlow);

  return { group, baseDistance: 4.9, update() {} };
}

function buildCircuitScene(sceneKey, camera, variant = 0, problem = null) {
  const group = new THREE.Group();
  camera.position.set(0, 2.0, 5.1);
  group.add(createStudioFloor(-1.25));

  const w = 2.15;
  const d = 1.25;
  const pts = [
    new THREE.Vector3(-w, 0, -d),
    new THREE.Vector3(w, 0, -d),
    new THREE.Vector3(w, 0, d),
    new THREE.Vector3(-w, 0, d),
    new THREE.Vector3(-w, 0, -d),
  ];
  const loopCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.04);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(loopCurve, 84, 0.055, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.2 })
    )
  );

  // Parallel bridge branch for Variant 2 & 4
  if (variant === 2 || variant === 4) {
    const bridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, d * 2, 10),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88 })
    );
    bridge.rotation.x = Math.PI / 2;
    group.add(bridge);
  }

  // Two banded ceramic resistors on back rail
  const resistorMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.25 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8 });
  [-0.9, 0.9].forEach((rx) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.78, 18), resistorMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(rx, 0, -d);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 18), bandMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(rx, 0, -d);
    group.add(r, band);
  });

  // Glowing incandescent lamp(s) on front branch
  const bulbPositions = variant === 1 || variant === 3 ? [-0.8, 0.8] : [0];
  const bulbLights = [];
  bulbPositions.forEach((bx) => {
    const bulbGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 24, 18),
      new THREE.MeshPhysicalMaterial({ color: 0xfff3c4, emissive: 0xf59e0b, emissiveIntensity: 0.8, transparent: true, opacity: 0.75 })
    );
    bulbGlass.position.set(bx, 0.36, d);
    const bl = new THREE.PointLight(0xffb74d, 18, 6.5, 1.3);
    bl.position.set(bx, 0.5, d);
    const bulbSocket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 0.22, 18),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.9, roughness: 0.2 })
    );
    bulbSocket.position.set(bx, 0.04, d);
    group.add(bulbGlass, bl, bulbSocket);
    bulbLights.push(bl);
  });

  if (sceneKey === 'media_conduction' || variant === 4) {
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.95, 1.25),
      new THREE.MeshPhysicalMaterial({ color: 0x10b981, transparent: true, opacity: 0.26, roughness: 0.1 })
    );
    tank.position.set(0, 0, d);
    group.add(tank);
  }

  const count = 18;
  const carriers = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 }),
    count
  );
  group.add(carriers);
  const dummy = new THREE.Object3D();

  let liveU = Number(problem?.simParams?.U) || 12;
  let liveR1 = Number(problem?.simParams?.R1) || 4;
  let liveR2 = Number(problem?.simParams?.R2) || 4;
  let carrierPhase = 0;

  return {
    group,
    baseDistance: 5.1,
    update({ dt, time, phys }) {
      const uVal = phys?.U ?? liveU;
      const r1Val = Math.max(0.5, phys?.R1 ?? liveR1);
      const r2Val = Math.max(0.5, phys?.R2 ?? liveR2);
      const req = (variant === 2 || variant === 4) ? (r1Val * r2Val) / (r1Val + r2Val) : r1Val + r2Val;
      const current = uVal / Math.max(0.5, req);
      const intensityBase = Math.max(4, Math.min(48, current * 8.5));
      const driftRate = Math.max(0.06, Math.min(0.85, current * 0.14));
      carrierPhase = (carrierPhase + dt * driftRate) % 1;

      bulbLights.forEach((bl) => {
        bl.intensity = intensityBase + Math.sin(time * 6.0) * (intensityBase * 0.14);
      });
      for (let i = 0; i < count; i += 1) {
        const u = (carrierPhase + i / count) % 1;
        dummy.position.copy(loopCurve.getPointAt(u));
        dummy.updateMatrix();
        carriers.setMatrixAt(i, dummy.matrix);
      }
      carriers.instanceMatrix.needsUpdate = true;
    },
    onParamsChange(nextProb) {
      const sp = nextProb?.simParams || {};
      liveU = Number(sp.U) || liveU;
      liveR1 = Number(sp.R1) || liveR1;
      liveR2 = Number(sp.R2) || liveR2;
      return true;
    },
  };
}

function buildLorentzHelixScene(camera) {
  const group = new THREE.Group();
  camera.position.set(1.2, 1.3, 5.4);
  group.add(createStudioFloor(-1.7));

  for (let y = -0.75; y <= 0.8; y += 0.75) {
    const vec = createVector3D(new THREE.Vector3(1, 0, 0), 4.6, 0x38bdf8, 0.018);
    vec.group.position.set(-2.3, y, -0.45);
    group.add(vec.group);
  }

  const pts = [];
  for (let i = 0; i <= 120; i += 1) {
    const u = i / 120;
    const x = -2.2 + u * 4.4;
    const a = u * Math.PI * 8;
    pts.push(new THREE.Vector3(x, Math.sin(a) * 0.82, Math.cos(a) * 0.82));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 120, 0.028, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.7 })
    )
  );

  const particle = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.9 })
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf59e0b, blending: THREE.AdditiveBlending, opacity: 0.9 })
  );
  halo.scale.set(0.95, 0.95, 1);
  particle.add(halo);
  particle.add(new THREE.PointLight(0xf59e0b, 20, 6.5, 1.3));
  const fLorentz = createVector3D(new THREE.Vector3(0, -1, 0), 0.65, 0x10b981, 0.024);
  group.add(particle, fLorentz.group);

  const pVec = new THREE.Vector3();
  const inward = new THREE.Vector3();

  return {
    group,
    baseDistance: 5.4,
    update({ time, showVectors }) {
      curve.getPointAt((time * 0.25) % 1, pVec);
      particle.position.copy(pVec);
      inward.set(0, -pVec.y, -pVec.z).normalize();
      fLorentz.group.visible = showVectors;
      fLorentz.group.position.copy(pVec);
      fLorentz.setDirection(inward);
    },
  };
}

function buildEmWaveScene(camera) {
  const group = new THREE.Group();
  camera.position.set(1.5, 1.35, 5.3);
  group.add(createStudioFloor(-1.7));

  const n = 28;
  const eBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.065, 1, 0.065),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.7 }),
    n
  );
  const bBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.065, 0.065, 1),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.7 }),
    n
  );
  group.add(eBars, bBars);
  group.add(new THREE.PointLight(0xffdfb8, 18, 8, 1.3));

  const dummy = new THREE.Object3D();

  return {
    group,
    baseDistance: 5.3,
    update({ time }) {
      for (let i = 0; i < n; i += 1) {
        const x = -2.6 + (i / (n - 1)) * 5.2;
        const amp = Math.sin(x * 2.1 - time * 4.2);
        dummy.position.set(x, amp * 0.56, 0);
        dummy.scale.set(1, Math.max(0.06, Math.abs(amp) * 1.12), 1);
        dummy.updateMatrix();
        eBars.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 0, amp * 0.56);
        dummy.scale.set(1, 1, Math.max(0.06, Math.abs(amp) * 1.12));
        dummy.updateMatrix();
        bBars.setMatrixAt(i, dummy.matrix);
      }
      eBars.instanceMatrix.needsUpdate = true;
      bBars.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildGeneratorScene(problem, camera) {
  const group = new THREE.Group();
  camera.position.set(1.2, 1.1, 5.1);
  group.add(createStudioFloor(-1.7));

  const poleN = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.95, 1.45),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.7, roughness: 0.25 })
  );
  poleN.position.x = -1.85;
  const poleS = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.95, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.25 })
  );
  poleS.position.x = 1.85;
  group.add(poleN, poleS);

  const rotor = new THREE.Group();
  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.065, 12, 4),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x78350f, metalness: 0.9, roughness: 0.18 })
  );
  coil.rotation.z = Math.PI / 4;
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 })
  );
  rotor.add(coil, axle);
  rotor.add(new THREE.PointLight(0xffcb80, 18, 6.5, 1.3));
  group.add(rotor);

  return {
    group,
    baseDistance: 5.1,
    update({ dt }) {
      rotor.rotation.y += dt * 2.5;
    },
  };
}

function buildMagnetAmpereScene(camera) {
  const group = new THREE.Group();
  camera.position.set(0, 1.15, 5.2);
  group.add(createStudioFloor(-1.7));

  const poleN = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.36, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.72, roughness: 0.24 })
  );
  poleN.position.y = 1.15;
  const poleS = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.36, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.24 })
  );
  poleS.position.y = -1.15;

  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 3.4, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, metalness: 0.88, roughness: 0.16 })
  );
  wire.rotation.z = Math.PI / 2;
  wire.add(new THREE.PointLight(0xf59e0b, 18, 6.5, 1.3));

  const force = createVector3D(new THREE.Vector3(0, 0, 1), 1.15, 0x10b981, 0.03);
  group.add(poleN, poleS, wire, force.group);

  return {
    group,
    baseDistance: 5.2,
    update({ time, showVectors }) {
      const z = Math.sin(time * 2.2) * 0.45;
      wire.position.z = z;
      force.group.visible = showVectors;
      force.group.position.set(0, 0, z);
    },
  };
}
