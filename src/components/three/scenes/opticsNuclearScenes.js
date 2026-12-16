import * as THREE from 'three';
import { createRulerBar, createStudioFloor, getGlowTexture } from '../threeHelpers.js';

export function buildScene(sceneKey, problem, camera, controls) {
  controls.target.set(0, 0, 0);
  const variant = problem?.sceneVariant ?? ((problem?.topicId || 0) % 7);

  switch (sceneKey) {
    case 'prism_refraction_3d':
      if (variant === 2) return buildLensScene('lens_interference_3d', camera, 0);
      if (variant === 5) return buildLensScene('wave_optics_3d', camera, 1);
      return buildPrismScene(camera, variant);
    case 'lens_interference_3d':
    case 'wave_optics_3d':
      if (variant === 4) return buildPrismScene(camera, 4);
      if (variant === 6) return buildPrismScene(camera, 1);
      return buildLensScene(sceneKey, camera, variant);
    case 'bohr_photoelectric_3d':
      if (variant === 4 || variant === 6) return buildNuclearScene(camera, variant);
      return buildBohrScene(camera, variant);
    default:
      if (variant === 3) return buildBohrScene(camera, 2);
      return buildNuclearScene(camera, variant);
  }
}

function buildPrismScene(camera, variant = 0) {
  const group = new THREE.Group();
  camera.position.set(0, 0.95, 5.1);
  group.add(createStudioFloor(-1.7));

  const makeRay = (pts, colorHex, r = 0.025) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 8, false),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.95 })
    );

  // Variant 1: Flat Mirror Reflection Law (theta_in = theta_out)
  if (variant === 1) {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.14, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.08 })
    );
    mirror.position.y = -0.8;
    group.add(mirror);
    group.add(
      makeRay([new THREE.Vector3(-2.4, 1.2, 0), new THREE.Vector3(0, -0.73, 0)], 0xf59e0b, 0.03),
      makeRay([new THREE.Vector3(0, -0.73, 0), new THREE.Vector3(2.4, 1.2, 0)], 0x38bdf8, 0.03),
      makeRay([new THREE.Vector3(0, -0.73, 0), new THREE.Vector3(0, 1.4, 0)], 0x94a3b8, 0.012)
    );
    group.add(new THREE.PointLight(0xffffff, 18, 7.5, 1.3));
    return { group, baseDistance: 5.1, update() {} };
  }

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.8, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.2 })
  );
  pedestal.position.y = -0.92;
  group.add(pedestal);

  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 1.45, 3),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.05 })
  );
  prism.rotation.y = Math.PI / 6;
  group.add(prism);

  group.add(makeRay([new THREE.Vector3(-3.0, -0.35, 0), new THREE.Vector3(-0.48, 0.1, 0)], 0xf8fafc, 0.032));

  // Dispersion physics (Snell's law): shorter wavelengths (blue) refract MORE than red!
  const spectrum = variant === 4 ? [0x38bdf8, 0x22c55e, 0xfacc15] : [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8];
  spectrum.forEach((col, i) => {
    const outY = -0.22 - i * 0.22;
    group.add(
      makeRay(
        [new THREE.Vector3(-0.48, 0.1, 0), new THREE.Vector3(0.48, -0.02 - i * 0.045, 0), new THREE.Vector3(3.0, outY, 0)],
        col,
        0.022
      )
    );
  });

  const prismLight = new THREE.PointLight(0xffffff, 20, 7.5, 1.3);
  prismLight.position.set(0, 1.3, 1.6);
  group.add(prismLight);

  return {
    group,
    baseDistance: 5.1,
    update({ time }) {
      prism.rotation.y = Math.PI / 6 + Math.sin(time * 0.85) * 0.14;
    },
  };
}

function buildLensScene(sceneKey, camera, variant = 0) {
  const isDiverging = variant === 3;
  const group = new THREE.Group();
  camera.position.set(0, 0.9, 5.4);
  group.add(createStudioFloor(-1.7));

  const bench = createRulerBar(6.0, 14, 0x94a3b8);
  bench.position.y = -1.45;
  group.add(bench);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.055, 12, 42),
    new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.88, roughness: 0.18 })
  );
  rim.rotation.y = Math.PI / 2;

  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 28, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, roughness: 0.06 })
  );
  lens.scale.set(isDiverging ? 0.12 : 0.24, 1, 1);
  group.add(rim, lens);

  const makeRay = (pts, col = 0xf59e0b) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.024, 8, false),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85 })
    );

  const focalX = isDiverging ? -1.45 : 1.75;
  const focusDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  focusDot.position.set(focalX, 0, 0);
  group.add(focusDot);

  if (isDiverging) {
    group.add(
      makeRay([new THREE.Vector3(-2.6, 0.66, 0), new THREE.Vector3(0, 0.66, 0), new THREE.Vector3(2.6, 1.38, 0)]),
      makeRay([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.6, 0, 0)], 0xf8fafc),
      makeRay([new THREE.Vector3(-2.6, -0.66, 0), new THREE.Vector3(0, -0.66, 0), new THREE.Vector3(2.6, -1.38, 0)], 0x38bdf8)
    );
  } else {
    group.add(
      makeRay([new THREE.Vector3(-2.6, 0.68, 0), new THREE.Vector3(0, 0.68, 0), new THREE.Vector3(focalX, 0, 0), new THREE.Vector3(2.8, -0.41, 0)]),
      makeRay([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.8, 0, 0)], 0xf8fafc),
      makeRay([new THREE.Vector3(-2.6, -0.68, 0), new THREE.Vector3(0, -0.68, 0), new THREE.Vector3(focalX, 0, 0), new THREE.Vector3(2.8, 0.41, 0)], 0x38bdf8)
    );
  }

  if (sceneKey === 'wave_optics_3d' || variant === 1) {
    for (let r = 0.45; r <= 1.6; r += 0.38) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.025, 10, 48),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, transparent: true, opacity: 0.7 })
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = 2.35;
      group.add(ring);
    }
  }

  group.add(new THREE.PointLight(0xffdfb8, 18, 8, 1.3));
  return { group, baseDistance: 5.4, update() {} };
}

function buildBohrScene(camera, variant = 0) {
  const isPhotoelectric = variant === 2;
  if (isPhotoelectric) {
    const group = new THREE.Group();
    camera.position.set(0, 0.9, 5.1);
    group.add(createStudioFloor(-1.7));

    const cathode = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.0, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 })
    );
    cathode.position.x = -1.65;
    const anode = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.0, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xd99052, metalness: 0.9, roughness: 0.18 })
    );
    anode.position.x = 1.65;

    const uvRay = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 1.7, 0.4), new THREE.Vector3(-1.55, 0.1, 0)]), 12, 0.025, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 1.0 })
    );

    const electrons = Array.from({ length: 6 }, (_, i) => {
      const e = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 })
      );
      group.add(e);
      return { mesh: e, phase: i / 6, y: -0.5 + (i % 3) * 0.5 };
    });
    group.add(cathode, anode, uvRay, new THREE.PointLight(0x38bdf8, 18, 7.5, 1.3));

    return {
      group,
      baseDistance: 5.1,
      update({ time }) {
        electrons.forEach((el) => {
          const u = (time * 0.65 + el.phase) % 1;
          el.mesh.position.set(-1.5 + u * 3.05, el.y, 0);
        });
      },
    };
  }

  const group = new THREE.Group();
  camera.position.set(0, 1.15, 5.2);

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 26, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.95, metalness: 0.6 })
  );
  const nucHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xf59e0b, blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  nucHalo.scale.set(1.4, 1.4, 1);
  nucleus.add(nucHalo);
  nucleus.add(new THREE.PointLight(0xf59e0b, 22, 8, 1.3));
  group.add(nucleus);

  const shells = variant === 1 ? [0.95, 1.55, 2.25] : [1.05, 1.68, 2.28];
  const electrons = [];

  shells.forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.018, 10, 72),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2 - 0.35 + idx * 0.35;
    ring.rotation.y = idx * 0.48;
    group.add(ring);

    const e = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshStandardMaterial({
        color: idx === 1 ? 0x10b981 : 0x38bdf8,
        emissive: idx === 1 ? 0x10b981 : 0x38bdf8,
        emissiveIntensity: 0.9,
      })
    );
    ring.add(e);
    electrons.push({ mesh: e, r, speed: 2.3 - idx * 0.5 });
  });

  return {
    group,
    baseDistance: 5.2,
    update({ time }) {
      electrons.forEach((el, i) => {
        const a = time * el.speed + i * 2.1;
        el.mesh.position.set(Math.cos(a) * el.r, Math.sin(a) * el.r, 0);
      });
    },
  };
}

function buildNuclearScene(camera, variant = 0) {
  const isFission = variant === 4 || variant === 5;
  const group = new THREE.Group();
  camera.position.set(0, 0.85, 4.9);

  const makeCluster = (nCount, radScale) => {
    const c = new THREE.Group();
    for (let i = 0; i < nCount; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = radScale * Math.cbrt((i % 3) + 1) * 0.88;
      const isProton = i % 2 === 0;
      const nucleon = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 18, 14),
        new THREE.MeshStandardMaterial({
          color: isProton ? 0xef4444 : 0x38bdf8,
          emissive: isProton ? 0x991b1b : 0x0369a1,
          emissiveIntensity: 0.65,
          metalness: 0.55,
          roughness: 0.22,
        })
      );
      nucleon.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
      c.add(nucleon);
    }
    return c;
  };

  if (isFission) {
    const leftDaughter = makeCluster(11, 0.34);
    const rightDaughter = makeCluster(11, 0.34);
    group.add(leftDaughter, rightDaughter, new THREE.PointLight(0xffa94d, 22, 8, 1.3));
    return {
      group,
      baseDistance: 4.9,
      update({ dt, time }) {
        const split = ((time * 0.45) % 1) * 1.45;
        leftDaughter.position.x = -0.35 - split;
        rightDaughter.position.x = 0.35 + split;
        leftDaughter.rotation.y += dt * 0.8;
        rightDaughter.rotation.y -= dt * 0.8;
      },
    };
  }

  const cluster = makeCluster(22, 0.44);
  cluster.add(new THREE.PointLight(0xffa94d, 22, 8, 1.3));
  group.add(cluster);

  const emitted = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.95 })
  );
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getGlowTexture(), color: 0xfbbf24, blending: THREE.AdditiveBlending, opacity: 0.9 })
  );
  halo.scale.set(0.8, 0.8, 1);
  emitted.add(halo);
  group.add(emitted);

  return {
    group,
    baseDistance: 4.9,
    update({ dt, time }) {
      cluster.rotation.y += dt * 0.75;
      cluster.rotation.x += dt * 0.35;
      const u = (time * 0.55) % 1;
      emitted.position.set(u * 2.9, u * 1.0, u * 0.55);
    },
  };
}
