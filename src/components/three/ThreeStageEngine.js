import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createPhysicsState, getEngineTelemetry, stepPhysicsState } from '../../engine/physicsEngine.js';
import { disposeObject3D, getStudioEnvMap, projectToScreen } from './threeHelpers.js';

const SCENE_LOADERS = {
  mechanics: () => import('./scenes/mechanicsScenes.js'),
  fluids: () => import('./scenes/fluidWaveScenes.js'),
  thermo: () => import('./scenes/thermoScenes.js'),
  em: () => import('./scenes/emScenes.js'),
  optics: () => import('./scenes/opticsNuclearScenes.js'),
};

/**
 * Kuchsiz o'quv qurilmalari uchun optimallashtirilgan yengil Three.js dvigateli.
 * Bitta WebGLRenderer, DPR <= 1.5, avtomatik FPS pasaytirgich, document.hidden pauzasi va
 * bo'limlar bo'yicha lazy-loading.
 */
export class ThreeStageEngine {
  constructor(canvas, { onTelemetry, onPins, ecoMode = false } = {}) {
    this.canvas = canvas;
    this.onTelemetry = onTelemetry || (() => {});
    this.onPins = onPins || (() => {});
    this.ecoMode = ecoMode;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070b);

    this.width = canvas.clientWidth || window.innerWidth;
    this.height = canvas.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(46, this.width / Math.max(1, this.height), 0.1, 120);
    this.camera.position.set(0, 1.4, 7.2);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !ecoMode,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.applyPixelRatio();
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.scene.environment = getStudioEnvMap(this.renderer);

    // Cinematic 3-point studio lighting calibrated for Three r187 physical units
    this.ambientLight = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.85);
    this.keyLight = new THREE.DirectionalLight(0xffe4c4, 2.65);
    this.keyLight.position.set(5.2, 5.4, 5.2);
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    this.rimLight.position.set(-5.5, 2.8, -4.0);
    this.studioSpot = new THREE.PointLight(0xfff0db, 16, 18, 1.25);
    this.studioSpot.position.set(0.4, 3.8, 3.6);
    this.scene.add(this.ambientLight, this.keyLight, this.rimLight, this.studioSpot);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 16;

    this.activeGroup = null;
    this.activeController = null;
    this.problem = null;
    this.phys = null;
    this.answerState = 'idle';
    this.isPlaying = true;
    this.speed = 1;
    this.showVectors = true;
    this.showOrbitPath = true;
    this.time = 0;
    this.lastFrame = 0;
    this.lastTelemetryPush = 0;
    this.slowFrames = 0;
    this.rafId = null;
    this.loadToken = 0;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);

    this.handleVisibility = () => {
      this.lastFrame = 0;
    };
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.startLoop();
  }

  applyPixelRatio() {
    const maxDpr = this.ecoMode ? 1 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  setEcoMode(eco) {
    this.ecoMode = eco;
    this.applyPixelRatio();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.width = rect.width;
    this.height = rect.height;
    this.camera.aspect = rect.width / rect.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(rect.width, rect.height, false);
  }

  async setProblem(problem, autoPlay = true) {
    if (!problem) return;
    this.problem = problem;
    this.phys = createPhysicsState(problem);
    this.answerState = 'idle';
    this.isPlaying = autoPlay;
    this.time = 0;

    const token = ++this.loadToken;
    const groupName = problem.sceneGroup || 'mechanics';
    const loader = SCENE_LOADERS[groupName] || SCENE_LOADERS.mechanics;
    const mod = await loader();
    if (token !== this.loadToken) return;
    this.activeModule = mod;

    if (this.activeGroup) {
      this.scene.remove(this.activeGroup);
      disposeObject3D(this.activeGroup);
      this.activeGroup = null;
      this.activeController = null;
    }

    const built = mod.buildScene(problem.sceneKey || 'orbital_3d', problem, this.camera, this.controls);
    this.activeGroup = built.group;
    this.activeController = built;
    this.scene.add(this.activeGroup);
    this.controls.update();
    this.pushTelemetryNow();
  }

  updateLiveParams(nextParams) {
    if (!this.problem) return;
    this.problem = {
      ...this.problem,
      simParams: { ...this.problem.simParams, ...nextParams },
    };
    this.phys = createPhysicsState(this.problem);
    let handled = false;
    if (this.activeController?.onParamsChange) {
      handled = this.activeController.onParamsChange(this.problem, this.phys) !== false;
    }
    if (!handled && this.activeModule) {
      const prevPos = this.camera.position.clone();
      const prevTarget = this.controls.target.clone();
      if (this.activeGroup) {
        this.scene.remove(this.activeGroup);
        disposeObject3D(this.activeGroup);
      }
      const built = this.activeModule.buildScene(
        this.problem.sceneKey || 'orbital_3d',
        this.problem,
        this.camera,
        this.controls
      );
      this.activeGroup = built.group;
      this.activeController = built;
      this.scene.add(this.activeGroup);
      this.camera.position.copy(prevPos);
      this.controls.target.copy(prevTarget);
      this.controls.update();
    }
    this.pushTelemetryNow();
  }

  setAnswerState(state) {
    this.answerState = state;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setShowVectors(show) {
    this.showVectors = show;
    this.showOrbitPath = show;
  }

  setZoomPercent(pct) {
    const clamped = Math.max(50, Math.min(180, pct));
    const baseDist = this.activeController?.baseDistance || 7.2;
    const targetDist = baseDist * (100 / clamped);
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    this.camera.position.copy(this.controls.target).addScaledVector(dir, targetDist);
    this.controls.update();
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    return this.isPlaying;
  }

  replay() {
    if (!this.problem) return;
    this.phys = createPhysicsState(this.problem);
    this.time = 0;
    this.isPlaying = true;
    this.pushTelemetryNow();
  }

  pushTelemetryNow() {
    const tel = getEngineTelemetry(this.phys);
    if (tel) this.onTelemetry(tel);
  }

  startLoop() {
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.05) : 0.016;
      this.lastFrame = now;

      // Adaptive performance guard for weak classroom devices
      if (!this.ecoMode && dt > 0.036) {
        this.slowFrames += 1;
        if (this.slowFrames > 45) {
          this.setEcoMode(true);
        }
      } else {
        this.slowFrames = Math.max(0, this.slowFrames - 1);
      }

      if (this.isPlaying && this.phys) {
        this.time += dt * this.speed;
        stepPhysicsState(this.phys, dt, this.speed);
        if (this.phys.mode === 'collision' && this.phys.t === 0 && !this.phys.collided) {
          const p = this.problem?.simParams || {};
          this.phys.v1 = p.v1 ?? 6;
          this.phys.v2 = p.v2 ?? 0;
        }
      }

      if (this.activeController?.update) {
        this.activeController.update({
          dt: this.isPlaying ? dt * this.speed : 0,
          time: this.time,
          phys: this.phys,
          problem: this.problem,
          answerState: this.answerState,
          showVectors: this.showVectors,
        });
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      // Update projected 3D labels
      if (this.activeController?.getPins) {
        const pins3d = this.activeController.getPins(this.problem, this.phys);
        const projected = pins3d.map((pin) => {
          const screen = projectToScreen(pin.position, this.camera, this.width, this.height);
          return { ...pin, ...screen };
        });
        this.onPins(projected);
      } else {
        this.onPins([]);
      }

      if (now - this.lastTelemetryPush > 110) {
        this.lastTelemetryPush = now;
        this.pushTelemetryNow();
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    if (this.activeGroup) disposeObject3D(this.activeGroup);
    this.renderer.dispose();
  }
}
