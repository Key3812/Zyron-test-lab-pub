/**
 * Innova Physics AI Lab — Haqiqiy physicsEngine.js bilan integratsiyalangan
 * 60fps HTML5 Canvas Simulyatsiya Rendereri.
 * Obyekt yorliqlari hech qachon ustma-ust tushmasligi uchun ajratilgan koordinatalarda chiziladi.
 */

import {
  createPhysicsState,
  getEngineTelemetry,
  stepPhysicsState,
} from '../engine/physicsEngine.js';

export class PhysicsCanvasEngine {
  constructor(canvas, onPhaseUpdate, onTelemetryUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onPhaseUpdate = onPhaseUpdate || (() => {});
    this.onTelemetryUpdate = onTelemetryUpdate || (() => {});
    this.problem = null;
    this.phys = null;
    this.answerState = 'idle'; // 'idle' | 'correct' | 'wrong'
    this.isPlaying = true;
    this.speed = 1;
    this.showVectors = true;
    this.rafId = null;
    this.lastTime = 0;
    this.globalTime = 0;
    this.lastTelemetryPush = 0;
    this.sparks = [];

    this.stars = Array.from({ length: 56 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.5,
      a: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    }));

    this.molecules = Array.from({ length: 18 }, (_, i) => ({
      x: 0.12 + ((i * 0.37) % 0.76),
      y: 0.15 + ((i * 0.53) % 0.7),
      vx: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 5) * 0.08),
      vy: (i % 3 === 0 ? 1 : -1) * (0.24 + (i % 4) * 0.09),
    }));

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();
    this.startLoop();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setProblem(problem, autoPlay = true) {
    this.problem = problem;
    this.phys = createPhysicsState(problem);
    this.answerState = 'idle';
    this.sparks = [];
    this.isPlaying = autoPlay;
    this.pushTelemetryNow();
  }

  updateLiveParams(nextSimParams, autoPlay = true) {
    if (!this.problem) return;
    this.problem = {
      ...this.problem,
      simParams: { ...this.problem.simParams, ...nextSimParams },
    };
    this.phys = createPhysicsState(this.problem);
    this.sparks = [];
    this.isPlaying = autoPlay;
    this.pushTelemetryNow();
  }

  setAnswerState(state) {
    this.answerState = state;
    if (state === 'correct') {
      this.spawnSparks(this.width * 0.5, this.height * 0.5, '#10B981', 22);
    } else if (state === 'wrong') {
      this.spawnSparks(this.width * 0.5, this.height * 0.5, '#EF4444', 14);
    }
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setShowVectors(show) {
    this.showVectors = show;
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    return this.isPlaying;
  }

  replay() {
    if (!this.problem) return;
    this.phys = createPhysicsState(this.problem);
    this.sparks = [];
    this.isPlaying = true;
    this.pushTelemetryNow();
  }

  pushTelemetryNow() {
    const tel = getEngineTelemetry(this.phys);
    if (tel) this.onTelemetryUpdate(tel);
  }

  spawnSparks(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 45 + Math.random() * 110;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        color,
        r: 1.5 + Math.random() * 2.5,
      });
    }
  }

  startLoop() {
    const tick = (now) => {
      const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, 0.05) : 0.016;
      this.lastTime = now;
      this.update(dt, now);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
  }

  update(dt, now) {
    this.globalTime += dt;

    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.life -= dt * 1.45;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    if (!this.isPlaying || !this.problem || !this.phys) return;

    const prevCollided = this.phys.collided;
    stepPhysicsState(this.phys, dt, this.speed);

    // Trigger sparks on collision impact
    if (this.phys.mode === 'collision' && !prevCollided && this.phys.collided) {
      const midX = this.width * 0.5 + ((this.phys.x1 + this.phys.x2) / 24) * (this.width * 0.42);
      this.spawnSparks(midX, this.height * 0.58, '#A855F7', 18);
    }

    // Reset collision velocities smoothly on loop
    if (this.phys.mode === 'collision' && this.phys.t === 0 && !this.phys.collided) {
      const p = this.problem.simParams;
      this.phys.v1 = p.v1 ?? 6;
      this.phys.v2 = p.v2 ?? 0;
    }

    if (this.phys.mode === 'thermo') {
      for (const m of this.molecules) {
        m.x += m.vx * dt * this.speed * 0.9;
        m.y += m.vy * dt * this.speed * 0.9;
        if (m.x < 0.06 || m.x > 0.94) {
          m.vx *= -1;
          m.x = Math.max(0.06, Math.min(0.94, m.x));
        }
        if (m.y < 0.08 || m.y > 0.92) {
          m.vy *= -1;
          m.y = Math.max(0.08, Math.min(0.92, m.y));
        }
      }
    }

    if (now - this.lastTelemetryPush > 90) {
      this.lastTelemetryPush = now;
      this.pushTelemetryNow();
    }
  }

  draw() {
    const { ctx, width: w, height: h } = this;
    if (!w || !h) return;

    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(1, '#0B0817');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    this.drawGrid(w, h);

    if (!this.problem || !this.phys) {
      this.drawEmptyState(w, h);
      return;
    }

    const mode = this.phys.mode;
    switch (mode) {
      case 'orbital':
        this.drawOrbitalSimulation(w, h);
        break;
      case 'collision':
        this.drawCollisionSimulation(w, h);
        break;
      case 'projectile':
        this.drawProjectileSimulation(w, h);
        break;
      case 'kinematics':
        this.drawKinematicsSimulation(w, h);
        break;
      case 'dynamics':
        this.drawDynamicsSimulation(w, h);
        break;
      case 'statika':
        this.drawStatikaSimulation(w, h);
        break;
      case 'fluid':
        this.drawFluidSimulation(w, h);
        break;
      case 'oscillation':
        this.drawOscillationSimulation(w, h);
        break;
      case 'thermo':
        this.drawThermoSimulation(w, h);
        break;
      case 'electro':
        this.drawElectroSimulation(w, h);
        break;
      case 'circuit':
        this.drawCircuitSimulation(w, h);
        break;
      case 'magnetism':
        this.drawMagnetismSimulation(w, h);
        break;
      case 'optics':
        this.drawOpticsSimulation(w, h);
        break;
      case 'nuclear':
        this.drawNuclearSimulation(w, h);
        break;
      case 'units':
        this.drawUnitsSimulation(w, h);
        break;
      default:
        this.drawOrbitalSimulation(w, h);
    }

    this.drawSparks();
    this.drawConservationHud(w);
    this.drawStatusOverlay(w);
  }

  drawSparks() {
    const { ctx } = this;
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawGrid(w, h) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEmptyState(w, h) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Simulyatsiya tayyor — parametrlarni tanlab "Ishga tushirish" bosing', w / 2, h / 2);
    ctx.restore();
  }

  drawConservationHud() {
    const tel = getEngineTelemetry(this.phys);
    if (!tel?.conservation) return;
    const { ctx } = this;
    const isOk = tel.conservation.includes('✓');
    const color = isOk ? '#10B981' : '#EF4444';

    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    const tw = ctx.measureText(tel.conservation).width;
    ctx.fillStyle = 'rgba(5, 8, 17, 0.85)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(12, 12, tw + 18, 24, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isOk ? '#6EE7B7' : '#FCA5A5';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tel.conservation, 21, 24);
    ctx.restore();
  }

  drawArrow(x1, y1, x2, y2, color, label, labelOffset = { x: 0, y: -10 }) {
    if (!this.showVectors) return;
    const { ctx } = this;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 6) return;

    const angle = Math.atan2(dy, dx);
    const head = Math.min(11, Math.max(7, len * 0.22));

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 5;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    if (label) {
      ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
      const padX = 6;
      const metrics = ctx.measureText(label);
      const bx = x2 + labelOffset.x - metrics.width / 2 - padX;
      const by = y2 + labelOffset.y - 10;
      const bw = metrics.width + padX * 2;
      const bh = 20;

      ctx.fillStyle = 'rgba(5, 8, 17, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x2 + labelOffset.x, y2 + labelOffset.y);
    }
    ctx.restore();
  }

  drawBadge(x, y, text, color = '#A855F7') {
    const { ctx } = this;
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    const tw = ctx.measureText(text).width;
    const bw = tw + 14;
    const bh = 22;
    ctx.fillStyle = 'rgba(11, 17, 32, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawStatusOverlay(w) {
    if (this.answerState === 'idle') return;
    const { ctx } = this;
    const isCorrect = this.answerState === 'correct';
    const text = isCorrect
      ? this.problem.simType === 'orbital'
        ? 'ORBITA BARQAROR ✓'
        : 'QONUN TASDIQLANDI ✓'
      : this.problem.simType === 'orbital'
        ? "ORBITADAN OG'ISH ✕"
        : 'XATO HISOB ✕';

    const color = isCorrect ? '#10B981' : '#EF4444';
    ctx.save();
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const bw = tw + 22;
    const bh = 26;
    const bx = w - bw - 12;
    const by = 12;

    ctx.fillStyle = isCorrect ? 'rgba(16, 185, 129, 0.18)' : 'rgba(239, 68, 68, 0.18)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isCorrect ? '#6EE7B7' : '#FCA5A5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + bw / 2, by + bh / 2);
    ctx.restore();
  }

  drawOrbitalSimulation(w, h) {
    const { ctx, phys } = this;
    const p = this.problem.simParams;
    const cx = w * 0.5;
    const cy = h * 0.53;
    const maxRadius = Math.min(w, h) * 0.39;

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = s.a * (0.65 + 0.35 * Math.sin(this.globalTime * 2.2 + s.phase));
      ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const r0 = phys.R_km + (p.h_km || 6400);
    const scalePx = maxRadius / Math.max(r0 * 1.28, phys.R_km * 2.2);
    const planetR = Math.max(24, Math.min(48, phys.R_km * scalePx));
    const refOrbitR = r0 * scalePx;

    // Reference circular orbit ring
    ctx.save();
    ctx.strokeStyle =
      this.answerState === 'correct'
        ? 'rgba(16, 185, 129, 0.6)'
        : 'rgba(168, 85, 247, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, refOrbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Planet atmosphere & sphere
    const atmo = ctx.createRadialGradient(cx, cy, planetR * 0.8, cx, cy, planetR * 1.38);
    atmo.addColorStop(0, 'rgba(56, 189, 248, 0.3)');
    atmo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(cx, cy, planetR * 1.38, 0, Math.PI * 2);
    ctx.fill();

    const planetGrad = ctx.createRadialGradient(cx - planetR * 0.3, cy - planetR * 0.3, planetR * 0.1, cx, cy, planetR);
    planetGrad.addColorStop(0, '#38BDF8');
    planetGrad.addColorStop(0.55, '#1D4ED8');
    planetGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = planetGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, planetR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.planetName || 'Yer', cx, cy + 4);

    // Draw true integrated trajectory trail from Velocity Verlet
    for (let i = 1; i < phys.trail.length; i += 1) {
      const pt1 = phys.trail[i - 1];
      const pt2 = phys.trail[i];
      const alpha = (i / phys.trail.length) * 0.72;
      ctx.strokeStyle =
        phys.status === 'crashed'
          ? `rgba(239, 68, 68, ${alpha})`
          : phys.status === 'escaped'
            ? `rgba(56, 189, 248, ${alpha})`
            : `rgba(168, 85, 247, ${alpha})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + pt1.x * scalePx, cy - pt1.y * scalePx);
      ctx.lineTo(cx + pt2.x * scalePx, cy - pt2.y * scalePx);
      ctx.stroke();
    }

    const sx = cx + phys.x * scalePx;
    const sy = cy - phys.y * scalePx;

    // Gravity acceleration vector toward planet center
    const distPx = Math.max(1, Math.hypot(sx - cx, sy - cy));
    const ux = (cx - sx) / distPx;
    const uy = (cy - sy) / distPx;
    this.drawArrow(sx, sy, sx + ux * 46, sy + uy * 46, '#38BDF8', `g`, { x: ux * 14, y: uy * 14 + 10 });

    // Velocity vector along true integrated velocity (vx, -vy)
    const spd = Math.max(0.1, phys.speed);
    const vxDir = phys.vx / spd;
    const vyDir = -phys.vy / spd;
    const vLen = Math.min(70, Math.max(30, phys.speed * 7.5));
    const isVUnknown = ['v', 'v1', 'v2'].includes(p.unknownField) && this.answerState === 'idle';
    const vLbl = isVUnknown ? 'v = ?' : `v=${phys.speed.toFixed(1)} km/s`;
    this.drawArrow(sx, sy, sx + vxDir * vLen, sy + vyDir * vLen, '#A855F7', vLbl, { x: vxDir * 16, y: vyDir * 16 - 14 });

    // Satellite icon
    const satAngle = Math.atan2(vyDir, vxDir);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(satAngle);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-3, -15, 6, 9);
    ctx.fillRect(-3, 6, 6, 9);
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-5, -5, 10, 10, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawBadge(cx, h - 22, `R = ${phys.R_km} km • v_orb = ${phys.vCircular.toFixed(2)} km/s • v₂ = ${phys.vEscape.toFixed(2)} km/s`, '#38BDF8');
  }

  drawCollisionSimulation(w, h) {
    const { ctx, phys } = this;
    const trackY = h * 0.6;
    const pad = 42;
    const mapX = (xm) => w * 0.5 + (xm / 11.5) * (w * 0.42);

    const phaseLabel = !phys.collided
      ? "To'qnashuvdan oldin"
      : phys.impactFlash > 0.2
        ? 'Zarba momenti!'
        : "To'qnashuvdan keyin";
    this.onPhaseUpdate(phaseLabel);

    // Track rail
    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pad * 0.5, trackY + 24);
    ctx.lineTo(w - pad * 0.5, trackY + 24);
    ctx.stroke();
    ctx.restore();

    const r1 = Math.max(20, Math.min(34, 18 + Math.sqrt(phys.m1) * 3));
    const r2 = Math.max(18, Math.min(32, 16 + Math.sqrt(phys.m2) * 3));
    const x1 = Math.max(pad, Math.min(w - pad, mapX(phys.x1)));
    const x2 = Math.max(pad, Math.min(w - pad, mapX(phys.x2)));

    if (phys.impactFlash > 0.05) {
      const midX = (x1 + x2) / 2;
      ctx.save();
      ctx.strokeStyle = `rgba(168, 85, 247, ${phys.impactFlash})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, trackY, 14 + (1 - phys.impactFlash) * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw two bodies cleanly
    this.drawBodyBlock(x1, trackY, r1, '#38BDF8', `m₁=${phys.m1}kg`);
    this.drawBodyBlock(x2, trackY, r2, '#A855F7', `m₂=${phys.m2}kg`);

    // CRITICAL FIX: Separate Ship (m1) labels ABOVE vs Capsule (m2) labels BELOW track so they NEVER overlap!
    const p1Val = (phys.m1 * phys.v1).toFixed(1);
    const p2Val = (phys.m2 * phys.v2).toFixed(1);
    const showAfter = this.answerState !== 'idle' || !phys.collided;

    // Kema / m1 vector ABOVE
    if (Math.abs(phys.v1) > 0.05) {
      const len1 = Math.sign(phys.v1) * Math.max(36, Math.min(90, Math.abs(phys.v1) * 7));
      const lbl1 = showAfter ? `p₁=${p1Val}` : "p₁'=?";
      this.drawArrow(x1, trackY - r1 - 24, x1 + len1, trackY - r1 - 24, '#38BDF8', lbl1, { x: 0, y: -14 });
    }

    // Kapsula / m2 vector BELOW track so zero collision with m1 label!
    if (Math.abs(phys.v2) > 0.05) {
      const len2 = Math.sign(phys.v2) * Math.max(36, Math.min(90, Math.abs(phys.v2) * 7));
      const lbl2 = showAfter ? `p₂=${p2Val}` : "p₂'=?";
      this.drawArrow(x2, trackY + r2 + 34, x2 + len2, trackY + r2 + 34, '#A855F7', lbl2, { x: 0, y: 16 });
    }

    this.drawBadge(
      w * 0.5,
      h - 22,
      `P_bosh = ${phys.P_init.toFixed(1)} | P_joriy = ${phys.P_curr.toFixed(1)} kg·m/s`,
      '#38BDF8'
    );
  }

  drawProjectileSimulation(w, h) {
    const { ctx, phys } = this;
    const groundY = h * 0.8;
    const startX = 48;
    const spanX = w - 96;
    const maxR = Math.max(10, phys.maxRange || 80);
    const maxH = Math.max(5, phys.maxH || 25);
    const scaleX = spanX / maxR;
    const scaleY = Math.min((h * 0.56) / maxH, scaleX * 1.4);

    // Ground
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(24, groundY);
    ctx.lineTo(w - 24, groundY);
    ctx.stroke();

    // True trajectory trail
    for (let i = 1; i < phys.trail.length; i += 1) {
      const a = phys.trail[i - 1];
      const b = phys.trail[i];
      ctx.strokeStyle = `rgba(56, 189, 248, ${(i / phys.trail.length) * 0.8})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(startX + a.x * scaleX, groundY - a.y * scaleY);
      ctx.lineTo(startX + b.x * scaleX, groundY - b.y * scaleY);
      ctx.stroke();
    }

    const bx = startX + phys.x * scaleX;
    const by = groundY - Math.max(0, phys.y) * scaleY;

    this.drawArrow(bx, by, bx + 44, by, '#38BDF8', `vₓ=${phys.vx.toFixed(1)}`, { x: 10, y: -14 });
    if (Math.abs(phys.vy) > 0.6) {
      const vyArrow = Math.max(-52, Math.min(52, phys.vy * 1.6));
      this.drawArrow(bx, by, bx, by - vyArrow, '#A855F7', `vᵧ=${phys.vy.toFixed(1)}`, { x: 24, y: 0 });
    }

    ctx.save();
    ctx.fillStyle = '#A855F7';
    ctx.shadowColor = '#A855F7';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawBadge(w * 0.5, groundY + 24, `α = ${phys.deg}° • v₀ = ${phys.v0} m/s • S_max = ${phys.maxRange.toFixed(1)} m`, '#38BDF8');
  }

  drawBodyBlock(x, y, r, color, label) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x - r, y - r, r * 2, r * 1.45, 8);
    ctx.fill();
    ctx.stroke();

    const wheelRot = (this.phys?.t || this.globalTime) * 6;
    for (const wx of [x - r * 0.5, x + r * 0.5]) {
      const wy = y + r * 0.45 + 5;
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(wx, wy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(wheelRot) * 4, wy + Math.sin(wheelRot) * 4);
      ctx.stroke();
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - r * 0.28);
    ctx.restore();
  }

  drawKinematicsSimulation(w, h) {
    const { ctx, phys } = this;
    const p = this.problem.simParams;
    const y = h * 0.62;
    const startX = 54;
    const endX = w - 64;
    const maxS = Math.max(10, phys.v0 * 4.5 + 0.5 * phys.a * 4.5 * 4.5);
    const progress = Math.min(1, phys.x / maxS);
    const x = startX + (endX - startX) * progress;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(startX - 15, y + 18);
    ctx.lineTo(endX + 20, y + 18);
    ctx.stroke();

    this.drawBodyBlock(x, y, 22, '#A855F7', p.label || 'm');
    this.drawArrow(x, y - 36, x + 64, y - 36, '#38BDF8', `v=${phys.v.toFixed(1)} m/s`, { x: 0, y: -12 });
    this.drawBadge(w / 2, h - 24, `x = ${phys.x.toFixed(1)} m • a = ${phys.a} m/s²`, '#A855F7');
  }

  drawDynamicsSimulation(w, h) {
    const { ctx, phys } = this;
    const y = h * 0.6;
    const maxS = Math.max(10, 0.5 * Math.max(1, phys.a) * 4.5 * 4.5);
    const x = 76 + (w - 170) * Math.min(1, phys.x / maxS);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(30, y + 20);
    ctx.lineTo(w - 30, y + 20);
    ctx.stroke();

    this.drawBodyBlock(x, y, 24, '#38BDF8', `${phys.m} kg`);
    this.drawArrow(x + 26, y - 8, x + 94, y - 8, '#A855F7', `F=${phys.F}N`, { x: 0, y: -12 });
    this.drawArrow(x - 26, y + 8, x - 74, y + 8, '#EF4444', `F_ishq=${phys.Ffr.toFixed(1)}`, { x: 0, y: 16 });
    this.drawArrow(x, y - 26, x, y - 68, '#10B981', 'N', { x: 14, y: 0 });
    this.drawBadge(w / 2, h - 24, `a = ${phys.a.toFixed(2)} m/s² • μ = ${phys.mu}`, '#38BDF8');
  }

  drawStatikaSimulation(w, h) {
    const { ctx } = this;
    const p = this.problem.simParams;
    const cx = w * 0.5;
    const cy = h * 0.55;
    const tilt = this.answerState === 'correct' ? 0 : Math.sin(this.globalTime * 2) * 0.08;

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 18, cy + 38);
    ctx.lineTo(cx + 18, cy + 38);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-115, 0);
    ctx.lineTo(115, 0);
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(-95, 10, 34, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#0B0817';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${p.m1}kg`, -78, 28);

    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.roundRect(70, 10, 34, 28, 5);
    ctx.fill();
    ctx.fillStyle = '#0B0817';
    ctx.fillText(this.answerState === 'idle' ? '? kg' : `${p.m2}kg`, 87, 28);
    ctx.restore();

    this.drawBadge(cx, h - 24, `l₁ = ${p.l1} cm • l₂ = ${p.l2} cm`, '#A855F7');
  }

  drawFluidSimulation(w, h) {
    const { ctx } = this;
    const p = this.problem.simParams;
    const tankW = 200;
    const tankH = 175;
    const tx = (w - tankW) / 2;
    const ty = (h - tankH) / 2 - 6;

    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    const waterTop = ty + 38;
    ctx.moveTo(tx, waterTop);
    for (let x = 0; x <= tankW; x += 8) {
      const wave = Math.sin(x * 0.06 + this.globalTime * 3.5) * 3;
      ctx.lineTo(tx + x, waterTop + wave);
    }
    ctx.lineTo(tx + tankW, ty + tankH);
    ctx.lineTo(tx, ty + tankH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx, ty + tankH);
    ctx.lineTo(tx + tankW, ty + tankH);
    ctx.lineTo(tx + tankW, ty);
    ctx.stroke();

    const bob = Math.sin(this.globalTime * 2.5) * 6;
    const bx = w / 2;
    const by = ty + 108 + bob;
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.roundRect(bx - 24, by - 24, 48, 48, 8);
    ctx.fill();
    ctx.restore();

    this.drawArrow(bx, by - 26, bx, by - 80, '#10B981', this.answerState === 'idle' ? 'F_A = ?' : `F_A=${p.FA}N`, { x: 42, y: 0 });
    this.drawArrow(bx, by + 26, bx, by + 64, '#EF4444', 'mg', { x: 24, y: 0 });
    this.drawBadge(w / 2, h - 22, `V = ${p.V_litr} litr | ρ = ${p.rhoLiquid} kg/m³`, '#38BDF8');
  }

  drawOscillationSimulation(w, h) {
    const { ctx, phys } = this;
    const ox = w * 0.5;
    const oy = 46;
    const len = Math.min(h * 0.45, 145);
    const bx = ox + len * Math.sin(phys.theta);
    const by = oy + len * Math.cos(phys.theta);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox - 54, oy);
    ctx.lineTo(ox + 54, oy);
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox, oy + len + 18);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = '#A855F7';
    ctx.shadowColor = '#A855F7';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(bx, by, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Live Velocity-Verlet waveform history
    const waveY = h - 54;
    if (phys.waveHistory.length > 2) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      phys.waveHistory.forEach((th, idx) => {
        const wx = 34 + ((w - 68) * idx) / 140;
        const wy = waveY - th * 34;
        if (idx === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      });
      ctx.stroke();
      ctx.restore();
    }

    const period = 2 * Math.PI * Math.sqrt(phys.L / phys.g);
    this.drawBadge(ox, h - 20, `l = ${phys.L} m • T = ${period.toFixed(2)} s`, '#38BDF8');
  }

  drawThermoSimulation(w, h) {
    const { ctx } = this;
    const p = this.problem.simParams;
    const boxW = 190;
    const boxH = 150;
    const bx = (w - boxW) / 2;
    const by = (h - boxH) / 2 - 8;
    const pistonOffset = Math.sin(this.globalTime * 2.2) * 10;

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, boxW, boxH);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 2, by + 12 + pistonOffset, boxW - 4, 8);

    for (let i = 0; i < this.molecules.length; i += 1) {
      const m = this.molecules[i];
      const mx = bx + 12 + m.x * (boxW - 24);
      const my = by + 26 + pistonOffset + m.y * (boxH - 36 - pistonOffset);
      ctx.fillStyle = i % 2 === 0 ? '#A855F7' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawBadge(w / 2, by + boxH + 26, `ν = ${p.nu} mol, ΔT = ${p.dT} K`, '#A855F7');
  }

  drawElectroSimulation(w, h) {
    const { ctx } = this;
    const p = this.problem.simParams;
    const cy = h * 0.5;
    const x1 = w * 0.32;
    const x2 = w * 0.68;

    const pulse = (this.globalTime * 0.8) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 * (1 - pulse)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x1, cy, 18 + pulse * 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x2, cy, 18 + pulse * 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    for (const [cx, lbl, col] of [
      [x1, `+${p.q1} μC`, '#A855F7'],
      [x2, `+${p.q2} μC`, '#38BDF8'],
    ]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B0817';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, cx, cy);
    }

    this.drawArrow(x1 - 24, cy, x1 - 74, cy, '#EF4444', 'F₁₂', { x: 0, y: -14 });
    this.drawArrow(x2 + 24, cy, x2 + 74, cy, '#EF4444', 'F₂₁', { x: 0, y: -14 });
    this.drawBadge(w / 2, h - 26, `r = ${p.rCm} cm | ${this.answerState === 'idle' ? 'F = ?' : `F = ${p.F} N`}`, '#38BDF8');
  }

  drawCircuitSimulation(w, h) {
    const { ctx, phys } = this;
    const p = this.problem.simParams;
    const cx = w / 2;
    const cy = h / 2;
    const rw = 216;
    const rh = 122;

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(cx - rw / 2, cy - rh / 2, rw, rh);

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#A855F7';
    ctx.fillRect(cx - 72, cy - rh / 2 - 12, 52, 24);
    ctx.strokeRect(cx - 72, cy - rh / 2 - 12, 52, 24);
    ctx.fillRect(cx + 20, cy - rh / 2 - 12, 52, 24);
    ctx.strokeRect(cx + 20, cy - rh / 2 - 12, 52, 24);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`R₁=${p.R1}Ω`, cx - 46, cy - rh / 2 + 4);
    ctx.fillText(`R₂=${p.R2}Ω`, cx + 46, cy - rh / 2 + 4);

    const perim = (rw + rh) * 2;
    const simT = phys.simTime || (this.globalTime * 0.25) % 1;
    for (let k = 0; k < 6; k += 1) {
      const d = ((simT + k / 6) * perim) % perim;
      let px = cx - rw / 2;
      let py = cy - rh / 2;
      if (d < rw) px += d;
      else if (d < rw + rh) {
        px += rw;
        py += d - rw;
      } else if (d < rw * 2 + rh) {
        px += rw - (d - rw - rh);
        py += rh;
      } else {
        py += rh - (d - rw * 2 - rh);
      }
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const req = p.connection === 'parallel' ? (p.R1 * p.R2) / (p.R1 + p.R2) : p.R1 + p.R2;
    const I = p.U / req;
    this.drawBadge(cx, cy + 4, `U = ${p.U} V | I = ${I.toFixed(2)} A`, '#38BDF8');
  }

  drawMagnetismSimulation(w, h) {
    const { ctx } = this;
    const p = this.problem.simParams;
    const cy = h * 0.5;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 56; x < w - 40; x += 48) {
      for (let y = 48; y < h - 52; y += 44) {
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 5);
        ctx.lineTo(x + 5, y + 5);
        ctx.moveTo(x + 5, y - 5);
        ctx.lineTo(x - 5, y + 5);
        ctx.stroke();
      }
    }
    ctx.restore();

    const wireY = cy + Math.sin(this.globalTime * 2.4) * 8;
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(56, wireY);
    ctx.lineTo(w - 56, wireY);
    ctx.stroke();

    for (let k = 0; k < 5; k += 1) {
      const ex = 64 + (((this.globalTime * 0.6 + k / 5) % 1) * (w - 128));
      ctx.fillStyle = '#0B0817';
      ctx.beginPath();
      ctx.arc(ex, wireY, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    this.drawArrow(w / 2, wireY - 6, w / 2, wireY - 66, '#10B981', this.answerState === 'idle' ? 'F_A = ?' : `F_A=${p.F}N`, { x: 40, y: 0 });
    this.drawBadge(w / 2, h - 24, `B = ${p.B} T | I = ${p.I} A | l = ${p.lCm} cm`, '#38BDF8');
  }

  drawOpticsSimulation(w, h) {
    const { ctx, phys } = this;
    const p = this.problem.simParams;
    const simT = phys.simTime || (this.globalTime * 0.25) % 1;

    if (p.subMode === 'photoelectric') {
      const plateX = w * 0.28;
      const anodeX = w * 0.78;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(plateX - 6, h * 0.25, 12, h * 0.5);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(anodeX - 4, h * 0.25, 8, h * 0.5);

      for (let k = 0; k < 3; k += 1) {
        const prog = (simT * 1.8 + k * 0.33) % 1;
        const px = 28 + prog * (plateX - 34);
        const py = h * 0.32 + k * 28 + prog * 36;
        ctx.fillStyle = '#A855F7';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();

        const ex = plateX + 10 + prog * (anodeX - plateX - 18);
        const ey = h * 0.4 + k * 26;
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawBadge(w / 2, h - 24, `hν = ${p.hnu} eV | A = ${p.A} eV`, '#A855F7');
      return;
    }

    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = '#475569';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(w - 24, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 10, 74, 0, 0, Math.PI * 2);
    ctx.stroke();

    const objX = cx - 84;
    const imgX = cx + 114;
    const rayProg = Math.min(1, (simT * 1.6) % 1.15);
    ctx.save();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(objX, cy - 44);
    if (rayProg < 0.5) {
      const t = rayProg / 0.5;
      ctx.lineTo(objX + (cx - objX) * t, cy - 44);
    } else {
      const t = (rayProg - 0.5) / 0.5;
      ctx.lineTo(cx, cy - 44);
      ctx.lineTo(cx + (imgX - cx) * t, cy - 44 + (54 + 44) * t);
    }
    ctx.stroke();
    ctx.restore();

    this.drawArrow(objX, cy, objX, cy - 44, '#A855F7', `d=${p.d}cm`, { x: 0, y: -12 });
    this.drawArrow(imgX, cy, imgX, cy + 54, '#10B981', this.answerState === 'idle' ? 'f=?' : `f=${p.f}cm`, { x: 0, y: 16 });
  }

  drawNuclearSimulation(w, h) {
    const { ctx, phys } = this;
    const p = this.problem.simParams;
    const cols = 6;
    const rows = 4;
    const simT = phys.simTime || (this.globalTime * 0.25) % 1;
    const decayedFrac = 1 - Math.pow(0.5, simT * (p.k || 3));
    const total = cols * rows;
    const decayedCount = Math.floor(decayedFrac * total);

    const startX = w * 0.22;
    const startY = h * 0.26;
    const gapX = (w * 0.56) / (cols - 1);
    const gapY = (h * 0.44) / (rows - 1);

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const idx = r * cols + c;
        const isDecayed = idx < decayedCount;
        const nx = startX + c * gapX;
        const ny = startY + r * gapY;

        ctx.fillStyle = isDecayed ? '#334155' : '#A855F7';
        ctx.beginPath();
        ctx.arc(nx, ny, isDecayed ? 6 : 8.5, 0, Math.PI * 2);
        ctx.fill();

        if (!isDecayed) {
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(nx, ny, 12 + Math.sin(this.globalTime * 4 + idx) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    this.drawBadge(w / 2, h - 26, `T₁/₂ = ${p.T} | t = ${p.t} | n = ${p.k}`, '#38BDF8');
  }

  drawUnitsSimulation(w, h) {
    const { ctx } = this;
    const cx = w / 2;
    const cy = h / 2;
    const baseUnits = ['kg', 'm', 's', 'A'];

    ctx.save();
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    baseUnits.forEach((u, i) => {
      const a = this.globalTime * 0.9 + (i * Math.PI) / 2;
      const ux = cx + 78 * Math.cos(a);
      const uy = cy + 78 * Math.sin(a);
      this.drawBadge(ux, uy, u, '#38BDF8');
    });

    this.drawBadge(
      cx,
      cy,
      this.answerState === 'idle' ? 'BXS / SI Tahlili' : this.problem.simParams.answer,
      '#A855F7'
    );
  }
}
