import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createSpringGeometry,
  createStudioFloor,
  createVector3D,
  disposeObject3D,
  getStudioEnvMap,
} from '../three/threeHelpers.js';
import {
  addBodyToWorld,
  createConstructorWorld,
  getConstructorTelemetry,
  removeBodyFromWorld,
  resetWorld,
  setWorldSettings,
  stepConstructorWorld,
  updateBodyInWorld,
} from '../../engine/constructorEngine.js';

/**
 * Procedual 3D sahna: grid poli, yorug'lik, object'lar, tanlash ramki,
 * vektor strelkalari va eskiz -> 3D joylash (screen -> world ground plane).
 *
 * Hech bir .glb yuklanmaydi: barcha geometriyalar protseduraly.
 */

function createRampGeometry(length, height, width) {
  const shape = new THREE.Shape();
  shape.moveTo(-length / 2, 0);
  shape.lineTo(length / 2, 0);
  shape.lineTo(length / 2, height);
  shape.lineTo(-length / 2, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.translate(0, 0, -width / 2);
  return geo;
}

function createSpringMesh(size) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    metalness: 0.75,
    roughness: 0.25,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.35,
  });
  const coilGeo = createSpringGeometry(11, 0.16, Math.max(0.4, size.y), 80);
  coilGeo.rotateX(Math.PI);
  coilGeo.translate(0, -size.y / 2, 0);
  const coil = new THREE.Mesh(coilGeo, material);
  group.add(coil);

  const massGeo = new THREE.CylinderGeometry(size.x * 0.42, size.x * 0.42, size.y * 0.28, 20);
  const massMat = new THREE.MeshStandardMaterial({
    color: 0xe9d5ff,
    metalness: 0.6,
    roughness: 0.3,
  });
  const mass = new THREE.Mesh(massGeo, massMat);
  mass.position.y = size.y / 2 - size.y * 0.12;
  group.add(mass);

  return { group, material, mesh: coil };
}

function createRopeMesh(body) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.45,
    roughness: 0.45,
  });
  const geo = new THREE.BoxGeometry(body.size.x, body.size.y, body.size.z);
  const mesh = new THREE.Mesh(geo, material);
  group.add(mesh);

  const ropeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const rope = new THREE.Line(
    ropeGeo,
    new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9 })
  );
  group.add(rope);

  return { group, material, mesh, rope, ropeGeo };
}

function createEngineMesh(size) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    metalness: 0.7,
    roughness: 0.3,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), bodyMat);
  group.add(body);

  const nozzleGeo = new THREE.CylinderGeometry(size.x * 0.32, size.x * 0.42, size.z * 0.8, 18);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzle = new THREE.Mesh(
    nozzleGeo,
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.25 })
  );
  nozzle.position.z = -size.z / 2 - size.z * 0.25;
  group.add(nozzle);

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(size.x * 0.32, size.z * 1.1, 16), flameMat);
  flame.position.z = -size.z - size.z * 0.7;
  group.add(flame);

  return { group, material: bodyMat, mesh: body, flame };
}

function createFieldSourceMesh(size) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0xa855f7,
    emissiveIntensity: 0.85,
    metalness: 0.3,
    roughness: 0.2,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(Math.max(size.x, size.y, size.z) * 0.42, 28, 20), mat);
  group.add(sphere);
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(Math.max(size.x, size.y, size.z) * 0.6, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xe9d5ff })
  );
  torus.rotation.x = Math.PI / 2;
  group.add(torus);
  return { group, material: mat, mesh: sphere };
}

function createLauncherMesh(size) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.65,
    roughness: 0.35,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), mat);
  group.add(body);
  const barrelGeo = new THREE.CylinderGeometry(size.x * 0.22, size.x * 0.3, size.z * 2.2, 16);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(
    barrelGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.3 })
  );
  barrel.position.z = -size.z * 1.1;
  group.add(barrel);
  return { group, material: mat, mesh: body };
}

function createHydraulicMesh(size) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.75,
    roughness: 0.25,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y * 0.4, size.z), mat);
  base.position.y = size.y * 0.2;
  group.add(base);
  const pistonGeo = new THREE.CylinderGeometry(size.x * 0.22, size.x * 0.22, size.y * 0.9, 18);
  const pistonMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.2,
  });
  const piston = new THREE.Mesh(pistonGeo, pistonMat);
  piston.position.set(0, size.y * 0.65, 0);
  group.add(piston);
  return { group, material: mat, mesh: base };
}

function makeMaterial(color, selected) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.45,
    roughness: 0.4,
    emissive: selected ? 0x7c3aed : 0x000000,
    emissiveIntensity: selected ? 0.55 : 0,
  });
}

export class ConstructorSceneEngine {
  constructor(canvas, { world, onSelect, onSpawn, ecoMode = false, onTelemetry } = {}) {
    this.canvas = canvas;
    this.onSelect = onSelect || (() => {});
    this.onSpawn = onSpawn || (() => {});
    this.onTelemetry = onTelemetry || (() => {});
    this.world = world;
    this.ecoMode = ecoMode;
    this.speed = 1;
    this.bodyMeshes = new Map();
    this.ropeLines = new Map();
    this.selectedId = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPoint = null;
    this.lastTelemetry = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070b);
    this.scene.fog = new THREE.Fog(0x05070b, 14, 34);

    this.width = canvas.clientWidth || window.innerWidth;
    this.height = canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, this.width / Math.max(1, this.height), 0.1, 120);
    this.camera.position.set(5.6, 3.8, 7.6);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !ecoMode,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ecoMode ? 1 : 1.5));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.scene.environment = getStudioEnvMap(this.renderer);

    this.ambient = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9);
    this.key = new THREE.DirectionalLight(0xffe4c4, 2.4);
    this.key.position.set(5, 5.5, 4.5);
    this.rim = new THREE.DirectionalLight(0x38bdf8, 1.15);
    this.rim.position.set(-5, 2.5, -4);
    this.scene.add(this.ambient, this.key, this.rim);

    this.floor = createStudioFloor(0);
    this.scene.add(this.floor);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 18;
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();


    const vel = createVector3D(new THREE.Vector3(1, 0, 0), 0.8, 0x38bdf8, 0.03);
    vel.group.visible = false;
    this.velocityArrow = vel;
    this.scene.add(vel.group);

    const force = createVector3D(new THREE.Vector3(1, 0, 0), 0.8, 0xfbbf24, 0.035);
    force.group.visible = false;
    this.forceArrow = force;
    this.scene.add(force.group);

    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.lastFrame = 0;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);

    this.onPointerDown = (e) => {
      this.downPoint = { x: e.clientX, y: e.clientY };
    };
    this.onPointerUp = (e) => {
      if (!this.downPoint) return;
      const moved = Math.hypot(e.clientX - this.downPoint.x, e.clientY - this.downPoint.y);
      this.downPoint = null;
      if (moved < 6) this.pick(e);
    };
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);

    this.reconcileWorld();
    this.startLoop();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.width = rect.width;
    this.height = rect.height;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height, false);
  }

  setSpeed(speed) {
    this.speed = Math.max(0.1, Number(speed) || 1);
  }

  setSelected(id) {
    this.selectedId = id;
    if (this.selectionHelper) this.selectionHelper.visible = Boolean(id);
    const body = this.world?.bodies.find((b) => b.id === id);
    if (body) {
      const bounds = this.bodyBounds(body);
      const helper = new THREE.Box3Helper(bounds, 0xfbbf24);
      if (this.selectionHelper) this.scene.remove(this.selectionHelper);
      this.selectionHelper = helper;
      this.scene.add(helper);
    } else if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper = null;
    }
  }

  bodyBounds(body) {
    if (body.type === 'sphere' && body.radius != null) {
      const r = body.radius;
      return new THREE.Box3(
        body.position.clone().addScalar(-r),
        body.position.clone().addScalar(r)
      );
    }
    return new THREE.Box3(
      body.position.clone().sub(body.halfExtents),
      body.position.clone().add(body.halfExtents)
    );
  }

  reconcileWorld() {
    if (!this.world) return;
    const ids = new Set(this.world.bodies.map((b) => b.id));

    for (const [id, entry] of this.bodyMeshes) {
      if (!ids.has(id)) {
        this.scene.remove(entry.group);
        disposeObject3D(entry.group);
        this.bodyMeshes.delete(id);
        this.ropeLines.delete(id);
      }
    }

    for (const body of this.world.bodies) {
      let entry = this.bodyMeshes.get(body.id);
      if (!entry) {
        entry = this.createBodyEntry(body);
        this.bodyMeshes.set(body.id, entry);
        this.scene.add(entry.group);
      }
      this.applyBodyTransform(entry, body);
      if (entry.rope) this.updateRope(entry, body);
      if (entry.flame && body.type === 'engine') {
        entry.flame.visible = this.world?.playing;
      }
    }

    // Pick list: faqat mavjud juda kichik gruplar.
    this.pickables = [...this.bodyMeshes.values()].map((entry) => entry.group);
  }

  createBodyEntry(body) {
    const selected = body.id === this.selectedId;
    let material = makeMaterial(body.color ?? 0x818cf8, selected);
    let group = new THREE.Group();
    let mesh = null;
    let rope = null;
    let ropeGeo = null;
    let flame = null;

    switch (body.type) {
      case 'sphere': {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(body.radius ?? body.size.x / 2, 32, 24),
          material
        );
        group.add(mesh);
        break;
      }
      case 'ramp': {
        mesh = new THREE.Mesh(
          createRampGeometry(body.size.x, body.size.y, body.size.z),
          material
        );
        group.add(mesh);
        break;
      }
      case 'spring': {
        const spring = createSpringMesh(body.size);
        group = spring.group;
        mesh = spring.mesh;
        material = spring.material;
        break;
      }
      case 'rope':
      case 'pendulum': {
        const ropeEntry = createRopeMesh(body);
        group = ropeEntry.group;
        mesh = ropeEntry.mesh;
        material = ropeEntry.material;
        rope = ropeEntry.rope;
        ropeGeo = ropeEntry.ropeGeo;
        break;
      }
      case 'engine': {
        const engine = createEngineMesh(body.size);
        group = engine.group;
        mesh = engine.mesh;
        material = engine.material;
        flame = engine.flame;
        break;
      }
      case 'fieldSource': {
        const source = createFieldSourceMesh(body.size);
        group = source.group;
        mesh = source.mesh;
        material = source.material;
        break;
      }
      case 'launcher': {
        const launcher = createLauncherMesh(body.size);
        group = launcher.group;
        mesh = launcher.mesh;
        material = launcher.material;
        break;
      }
      case 'hydraulic': {
        const hydraulic = createHydraulicMesh(body.size);
        group = hydraulic.group;
        mesh = hydraulic.mesh;
        material = hydraulic.material;
        break;
      }
      default: {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(body.size.x, body.size.y, body.size.z), material);
        group.add(mesh);
      }
    }

    group.traverse((obj) => {
      if (obj.isMesh || obj.isLine) obj.userData.bodyId = body.id;
    });

    return { group, mesh, material, rope, ropeGeo, flame };
  }

  applyBodyTransform(entry, body) {
    entry.group.position.copy(body.position);
    entry.group.quaternion.copy(body.quaternion);
    if (entry.mesh) {
      entry.mesh.material.emissive.setHex(body.id === this.selectedId ? 0x7c3aed : 0x000000);
      entry.mesh.material.emissiveIntensity = body.id === this.selectedId ? 0.55 : 0;
    }
  }

  updateRope(entry, body) {
    if (!entry.rope || !entry.ropeGeo) return;
    const positions = entry.ropeGeo.attributes.position;
    if (!positions) return;
    // Line bu group ichida; lokal koordinatalar: o'zak - body.position
    const a = (body.anchor || body.position.clone()).clone().sub(body.position);
    positions.setXYZ(0, a.x, a.y, a.z);
    positions.setXYZ(1, 0, 0, 0);
    positions.needsUpdate = true;
    entry.ropeGeo.computeBoundingSphere();
  }

  pick(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables || [], true);
    if (!hits.length) {
      this.onSelect(null);
      return;
    }
    let obj = hits[0].object;
    while (obj && !obj.userData?.bodyId) obj = obj.parent;
    this.onSelect(obj?.userData?.bodyId || null);
  }

  spawnFromScreen(shape, clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const point = new THREE.Vector3();
    const hit = this.raycaster.ray.intersectPlane(plane, point);
    const spawn = hit || point.clone().add(this.camera.position.clone().multiplyScalar(4));
    this.onSpawn(shape, spawn);
    return spawn;
  }

  focusBody(id) {
    const body = this.world?.bodies.find((b) => b.id === id);
    if (!body) return;
    this.controls.target.copy(body.position).add(new THREE.Vector3(0, (body.radius ?? body.halfExtents.y) * 0.5, 0));
    const dir = new THREE.Vector3(0.6, 0.55, 0.8).normalize();
    const dist = 5.5;
    this.camera.position.copy(this.controls.target).addScaledVector(dir, dist);
    this.controls.update();
  }

  startLoop() {
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.05) : 0.016;
      this.lastFrame = now;

      if (this.world?.playing) {
        stepConstructorWorld(this.world, dt, this.speed);
        this.reconcileWorld();
      }

      for (const [id, entry] of this.bodyMeshes) {
        const body = this.world?.bodies.find((b) => b.id === id);
        if (!body) continue;
        this.applyBodyTransform(entry, body);
        if (entry.rope) this.updateRope(entry, body);
      }

      this.updateSelectionAndVectors();
      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      if (now - this.lastTelemetry > 110 && this.world) {
        this.lastTelemetry = now;
        const tel = getConstructorTelemetry(this.world);
        if (tel) this.onTelemetry?.(tel);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  updateSelectionAndVectors() {
    const body = this.world?.bodies.find((b) => b.id === this.selectedId);
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper = null;
    }
    if (body) {
      this.selectionHelper = new THREE.Box3Helper(this.bodyBounds(body), 0xfbbf24);
      this.scene.add(this.selectionHelper);
    }

    const show = Boolean(body);
    this.velocityArrow.group.visible = show;
    this.forceArrow.group.visible = show;
    if (!body) return;

    const origin = body.position.clone().add(new THREE.Vector3(0, body.radius ?? body.halfExtents.y, 0));
    const vel = body.velocity.clone();
    if (vel.lengthSq() > 0.002) {
      this.velocityArrow.group.position.copy(origin);
      this.velocityArrow.setDirection(vel);
      this.velocityArrow.setLength(Math.min(3.5, 0.35 + vel.length() * 0.55));
    } else {
      this.velocityArrow.group.visible = false;
    }

    const force = body.force.clone();
    if (body.type === 'engine' && body.thrust > 0) {
      const thrustDir = new THREE.Vector3(0, 0, -1).applyQuaternion(body.quaternion).normalize();
      force.addScaledVector(thrustDir, body.thrust);
    }
    if (force.lengthSq() > 0.5) {
      this.forceArrow.group.position.copy(origin);
      this.forceArrow.setDirection(force);
      this.forceArrow.setLength(Math.min(3.5, 0.4 + force.length() * 0.35));
    } else {
      this.forceArrow.group.visible = false;
    }
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    if (this.selectionHelper) this.scene.remove(this.selectionHelper);
    disposeObject3D(this.scene);
    this.renderer.dispose();
  }
}

export const ConstructorScene = React.forwardRef(function ConstructorScene(
  { world, worldVersion = 0, selectedId, onSelect, onSpawn, ecoMode = false, onTelemetry },
  ref
) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const engine = new ConstructorSceneEngine(canvas, {
      world,
      onSelect,
      onSpawn,
      ecoMode,
      onTelemetry,
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // world qiymati bo'sh sinfda qoladi; yangi world almasa versiya bilan sync qilinadi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setSelected?.(selectedId || null);
  }, [selectedId]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.world = world;
    engine.reconcileWorld();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldVersion]);

  useImperativeHandle(
    ref,
    () => ({
      spawnFromScreen: (shape, x, y) => engineRef.current?.spawnFromScreen(shape, x, y),
      focusBody: (id) => engineRef.current?.focusBody?.(id),
      setSpeed: (speed) => engineRef.current?.setSpeed?.(speed),
      resetWorld: () => {
        if (engineRef.current?.world) resetWorld(engineRef.current.world);
      },
      setSettings: (settings) => {
        if (!engineRef.current?.world) return;
        setWorldSettings(engineRef.current.world, settings);
      },
      addBody: (asset) => {
        if (!engineRef.current?.world) return null;
        const body = addBodyToWorld(engineRef.current.world, asset);
        engineRef.current.reconcileWorld();
        return body;
      },
      removeBody: (id) => {
        if (!engineRef.current?.world) return;
        removeBodyFromWorld(engineRef.current.world, id);
        engineRef.current.reconcileWorld();
      },
      updateBody: (id, patch) => {
        if (!engineRef.current?.world) return;
        updateBodyInWorld(engineRef.current.world, id, patch);
        engineRef.current.reconcileWorld();
      },
    }),
    []
  );

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full touch-none cursor-crosshair"
      aria-label="Ochiq laboratoriya 3D fizika sahnasi"
    />
  );
});