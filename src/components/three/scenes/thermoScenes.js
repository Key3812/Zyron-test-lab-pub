import * as THREE from 'three';
import { createBrassWeight, createStudioFloor, getGlowTexture } from '../threeHelpers.js';

export function buildScene(sceneKey, problem, camera, controls) {
  controls.target.set(0, 0, 0);
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  if (sceneKey === 'isoprocess_3d') {
    if (variant === 5) return buildHeatEngineScene(camera, variant);
    if (variant === 6) return buildGasPistonScene(camera, variant);
    return buildIsoprocessScene(camera, variant);
  }
  if (sceneKey === 'heat_engine_3d') {
    if (variant === 2 || variant === 4) return buildIsoprocessScene(camera, 4);
    if (variant === 3 || variant === 6) return buildGasPistonScene(camera, variant);
    return buildHeatEngineScene(camera, variant);
  }

  // gas_piston_3d (7 rich thermal variations!)
  if (variant === 3 || variant === 4) return buildIsoprocessScene(camera, variant);
  if (variant === 5) return buildHeatEngineScene(camera, variant);
  if (variant === 6) return buildCrystalLatticeScene(camera);
  return buildGasPistonScene(camera, variant);
}

function buildGasPistonScene(camera, variant = 0) {
  const group = new THREE.Group();
  camera.position.set(1.3, 1.0, 5.2);
  group.add(createStudioFloor(-1.9));

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.2,
    roughness: 0.08,
    side: THREE.DoubleSide,
  });

  // Variant 2: Dual-chamber thermal diffusion (hot orange vs cool cyan separated by opening gate)
  if (variant === 2) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 1.8), glassMat);
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.2, 1.78),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85 })
    );
    divider.position.y = 0.5;
    group.add(box, divider);

    const count = 42;
    const spheres = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x334155, metalness: 0.35 }),
      count
    );
    group.add(spheres);
    group.add(new THREE.PointLight(0xff8c42, 18, 7.5, 1.3));

    const pts = Array.from({ length: count }, (_, i) => {
      const hot = i < count / 2;
      return {
        x: hot ? -1.5 + Math.random() * 1.2 : 0.3 + Math.random() * 1.2,
        y: -0.9 + Math.random() * 1.8,
        z: (Math.random() - 0.5) * 1.4,
        vx: (i % 2 === 0 ? 1 : -1) * (hot ? 2.2 : 0.9),
        vy: (i % 3 === 0 ? 1 : -1) * (hot ? 1.9 : 0.8),
        vz: (i % 4 === 0 ? 1 : -1) * 1.1,
        hot,
      };
    });
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();

    return {
      group,
      baseDistance: 5.2,
      update({ dt }) {
        for (let i = 0; i < count; i += 1) {
          const m = pts[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          m.z += m.vz * dt;
          if (m.x < -1.75 || m.x > 1.75) m.vx *= -1;
          if (m.y < -0.95 || m.y > 0.95) m.vy *= -1;
          if (m.z < -0.75 || m.z > 0.75) m.vz *= -1;
          if (Math.abs(m.x) < 0.08 && m.y > -0.1) m.vx *= -1;
          dummy.position.set(m.x, m.y, m.z);
          dummy.updateMatrix();
          spheres.setMatrixAt(i, dummy.matrix);
          c.setHex(m.hot ? 0xf59e0b : 0x38bdf8);
          spheres.setColorAt(i, c);
        }
        spheres.instanceMatrix.needsUpdate = true;
        if (spheres.instanceColor) spheres.instanceColor.needsUpdate = true;
      },
    };
  }

  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 2.85, 32, 1, true), glassMat);
  cylinder.position.y = -0.05;

  const baseCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.48, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.22 })
  );
  baseCap.position.y = -1.52;

  const isRapid = variant === 1;
  const heaterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.075, 12, 36),
    new THREE.MeshStandardMaterial({
      color: isRapid ? 0xef4444 : 0xf97316,
      emissive: isRapid ? 0xdc2626 : 0xea580c,
      emissiveIntensity: isRapid ? 1.5 : 1.1,
      roughness: 0.25,
    })
  );
  heaterRing.rotation.x = Math.PI / 2;
  heaterRing.position.y = -1.36;
  const heaterLight = new THREE.PointLight(isRapid ? 0xff453a : 0xff7838, 22, 7.5, 1.3);
  heaterLight.position.set(0, -1.1, 0);

  const pistonGroup = new THREE.Group();
  const pistonDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.26, 1.26, 0.2, 32),
    new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.18 })
  );
  const pistonRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
  );
  pistonRod.position.y = 0.7;
  const load = createBrassWeight(isRapid ? 0.42 : 0.32, isRapid ? 0.54 : 0.42);
  load.position.y = 0.34;
  pistonGroup.add(pistonDisc, pistonRod, load);

  group.add(cylinder, baseCap, heaterRing, heaterLight, pistonGroup);

  const count = 40;
  const molecules = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({
      color: isRapid ? 0xfb7185 : 0xfbbf24,
      emissive: isRapid ? 0xbe123c : 0xb45309,
      emissiveIntensity: 0.85,
      metalness: 0.35,
    }),
    count
  );
  group.add(molecules);

  const speedMult = isRapid ? 1.55 : 1.0;
  const state = Array.from({ length: count }, (_, i) => ({
    x: (Math.random() - 0.5) * 1.7,
    y: -1.15 + Math.random() * 1.6,
    z: (Math.random() - 0.5) * 1.7,
    vx: (i % 2 === 0 ? 1 : -1) * (1.2 + Math.random()) * speedMult,
    vy: (i % 3 === 0 ? 1 : -1) * (1.2 + Math.random()) * speedMult,
    vz: (i % 4 === 0 ? 1 : -1) * (1.0 + Math.random()) * speedMult,
  }));
  const dummy = new THREE.Object3D();

  return {
    group,
    baseDistance: 5.2,
    update({ dt, time }) {
      const topY = (isRapid ? 0.48 : 0.68) + Math.sin(time * (isRapid ? 2.4 : 1.6)) * 0.4;
      pistonGroup.position.y = topY;

      const compression = 1 + (1.1 - topY) * 0.45;
      heaterLight.intensity = 16 + compression * 6;

      for (let i = 0; i < count; i += 1) {
        const m = state[i];
        m.x += m.vx * compression * dt;
        m.y += m.vy * compression * dt;
        m.z += m.vz * compression * dt;
        if (Math.hypot(m.x, m.z) > 1.08) {
          m.vx *= -1;
          m.vz *= -1;
        }
        if (m.y < -1.22) {
          m.y = -1.22;
          m.vy = Math.abs(m.vy);
        }
        if (m.y > topY - 0.2) {
          m.y = topY - 0.2;
          m.vy = -Math.abs(m.vy);
        }
        dummy.position.set(m.x, m.y, m.z);
        dummy.updateMatrix();
        molecules.setMatrixAt(i, dummy.matrix);
      }
      molecules.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildCrystalLatticeScene(camera) {
  const group = new THREE.Group();
  camera.position.set(1.6, 1.35, 5.1);
  group.add(createStudioFloor(-1.85));

  const atoms = [];
  const atomMat = new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.88, roughness: 0.18 });
  for (let ix = -1; ix <= 1; ix += 1) {
    for (let iy = -1; iy <= 1; iy += 1) {
      for (let iz = -1; iz <= 1; iz += 1) {
        const atom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), atomMat);
        const base = new THREE.Vector3(ix * 0.95, iy * 0.95, iz * 0.95);
        atom.position.copy(base);
        group.add(atom);
        atoms.push({ mesh: atom, base, phase: ix * 1.7 + iy * 2.3 + iz * 1.1 });
      }
    }
  }
  group.add(new THREE.PointLight(0xffcb80, 20, 8, 1.3));

  return {
    group,
    baseDistance: 5.1,
    update({ time }) {
      const amp = 0.065 + (Math.sin(time * 0.9) * 0.5 + 0.5) * 0.055;
      atoms.forEach(({ mesh, base, phase }) => {
        mesh.position.set(
          base.x + Math.sin(time * 9.0 + phase) * amp,
          base.y + Math.cos(time * 8.2 + phase) * amp,
          base.z + Math.sin(time * 7.5 - phase) * amp
        );
      });
    },
  };
}

function buildIsoprocessScene(camera, variant = 3) {
  const group = new THREE.Group();
  camera.position.set(1.4, 1.35, 5.2);
  group.add(createStudioFloor(-1.75));

  const axMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 });
  const xAx = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.4, 10), axMat);
  xAx.rotation.z = Math.PI / 2;
  xAx.position.set(0.2, -1.35, 0);
  const yAx = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 10), axMat);
  yAx.position.set(-1.95, 0.35, 0);
  group.add(xAx, yAx);

  let mainCurve;
  if (variant === 4) {
    // Closed thermodynamic cycle loop (Isobaric + Isochoric work area)
    const loopPts = [
      new THREE.Vector3(-1.3, 1.2, 0),
      new THREE.Vector3(1.4, 1.2, 0),
      new THREE.Vector3(1.4, -0.6, 0),
      new THREE.Vector3(-1.3, -0.6, 0),
      new THREE.Vector3(-1.3, 1.2, 0),
    ];
    mainCurve = new THREE.CatmullRomCurve3(loopPts, false, 'catmullrom', 0.06);
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(mainCurve, 64, 0.05, 10, false),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.55 })
      )
    );
  } else {
    const makeIsoCurve = (k, colorHex) => {
      const pts = [];
      for (let i = 0; i <= 40; i += 1) {
        const v = 0.52 + (i / 40) * 3.3;
        const p = k / v;
        pts.push(new THREE.Vector3(-1.95 + v, -1.35 + p * 0.72, 0));
      }
      const c = new THREE.CatmullRomCurve3(pts);
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(c, 44, 0.045, 10, false),
          new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45 })
        )
      );
      return c;
    };
    makeIsoCurve(1.8, 0x38bdf8);
    mainCurve = makeIsoCurve(2.9, 0xf59e0b);
  }

  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.9, metalness: 0.6 })
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf59e0b, blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  halo.scale.set(0.95, 0.95, 1);
  dot.add(halo);
  dot.add(new THREE.PointLight(0xf59e0b, 20, 6.5, 1.3));
  group.add(dot);

  return {
    group,
    baseDistance: 5.2,
    update({ time }) {
      const u = variant === 4 ? (time * 0.22) % 1 : Math.sin(time * 1.45) * 0.5 + 0.5;
      dot.position.copy(mainCurve.getPointAt(u));
    },
  };
}

function buildHeatEngineScene(camera, variant = 5) {
  const group = new THREE.Group();
  camera.position.set(0, 0.9, 5.4);
  group.add(createStudioFloor(-1.85));

  const heater = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.48, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.85, metalness: 0.65, roughness: 0.25 })
  );
  heater.position.y = 1.48;
  const heaterLight = new THREE.PointLight(0xff5733, 20, 7, 1.3);
  heaterLight.position.set(0, 1.1, 0.7);

  const cooler = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.48, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.7, metalness: 0.7, roughness: 0.22 })
  );
  cooler.position.y = -1.38;
  const coolerLight = new THREE.PointLight(0x38bdf8, 18, 7, 1.3);
  coolerLight.position.set(0, -1.0, 0.7);

  const turbine = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.06, 12, 42),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.88, roughness: 0.2 })
  );
  group.add(housing);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.44, 24),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 })
  );
  hub.rotation.x = Math.PI / 2;
  turbine.add(hub);
  for (let i = 0; i < 8; i += 1) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.13, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.88, roughness: 0.18 })
    );
    blade.rotation.z = (i * Math.PI) / 4;
    turbine.add(blade);
  }
  group.add(heater, heaterLight, cooler, coolerLight, turbine);

  const rpm = variant === 0 ? 1.8 : 2.8;
  return {
    group,
    baseDistance: 5.4,
    update({ dt }) {
      turbine.rotation.z -= dt * rpm;
    },
  };
}
