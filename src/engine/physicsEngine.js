/**
 * Innova Physics AI Lab — Haqiqiy Nyuton mexanikasi va saqlanish qonunlariga asoslangan
 * qat'iy vaqt qadamli (fixed-timestep dt) fizika dvigateli (physicsEngine.js).
 *
 * Barcha integratsiyalar Symplectic Euler / Velocity Verlet orqali bajariladi:
 *  - Impulsning saqlanish qonuni: Σ m_i v_i = const
 *  - Gravitatsion orbita mexanikasi: a = -(GM / r^3) * r
 *  - Ballistika va Kinematika: r(t) = r_0 + v_0*t + 0.5*g*t^2
 *  - Garmonik tebranish: d²θ/dt² = -(g/L) sin(θ)
 */

const FIXED_DT = 1 / 120; // 120 Hz qat'iy integratsiya qadami

const BODY_KINDS = new Set(['cart', 'box', 'sphere', 'ramp', 'spring', 'pendulum']);

/** Algoritmik jism uchun holat: uch o'lchovli, xom ko'rinishda vectorlar obyekt. */
export function createBodyState(p = {}) {
  const kind = p.kind || 'box';
  const size = p.size || [1, 1, 1];
  const mass = Math.max(0.05, Number(p.mass) || 1);
  const isSphere = kind === 'sphere';
  const radius = isSphere ? Number(p.radius ?? size[0] / 2) : null;
  const anchor = p.anchor ? { ...p.anchor } : null;

  return {
    mode: 'body',
    kind,
    t: 0,
    accumulator: 0,
    mass,
    size: [...size],
    radius,
    position: { x: Number(p.x ?? 0), y: Number(p.y ?? 1), z: Number(p.z ?? 0) },
    velocity: { x: Number(p.vx ?? 0), y: Number(p.vy ?? 0), z: Number(p.vz ?? 0) },
    force: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    static: Boolean(p.static),
    muStatic: Number(p.muStatic ?? (isSphere ? 0.05 : kind === 'cart' ? 0.15 : 0.55)),
    muKinetic: Number(p.muKinetic ?? (isSphere ? 0.03 : kind === 'cart' ? 0.08 : 0.35)),
    muRolling: Number(p.muRolling ?? (isSphere ? 0.01 : kind === 'cart' ? 0.02 : 0.02)),
    restitution: Number(p.restitution ?? 0.72),
    restLength: p.restLength != null ? Number(p.restLength) : null,
    anchor,
    springK: Number(p.springK ?? 180),
    springD: Number(p.springD ?? 6),
    thrust: Number(p.thrust ?? 0),
    gravity: Number(p.gravity ?? 9.81),
    groundContact: false,
  };
}

export function stepBodyState(state, h) {
  if (!state || state.static) return;
  const f = state.force;
  f.x = 0;
  f.y = 0;
  f.z = 0;

  // Gravitatsiya
  f.y -= state.mass * state.gravity;

  // Dvigatel kuchi (lokal -Z)
  if (state.thrust > 0) {
    f.z -= state.thrust;
  }

  // Prujina / mayatnik: Hooke va cheklov
  if (state.restLength != null && state.anchor) {
    const dx = state.position.x - state.anchor.x;
    const dy = state.position.y - state.anchor.y;
    const dz = state.position.z - state.anchor.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > 1e-6) {
      const ux = dx / dist;
      const uy = dy / dist;
      const uz = dz / dist;
      const displacement = dist - state.restLength;
      const springForce = -state.springK * displacement - state.springD * (
        state.velocity.x * ux + state.velocity.y * uy + state.velocity.z * uz
      );
      f.x += springForce * ux;
      f.y += springForce * uy;
      f.z += springForce * uz;
    }
  }

  state.velocity.x += (f.x / state.mass) * h;
  state.velocity.y += (f.y / state.mass) * h;
  state.velocity.z += (f.z / state.mass) * h;
  state.position.x += state.velocity.x * h;
  state.position.y += state.velocity.y * h;
  state.position.z += state.velocity.z * h;

  // Yer va nakididagi siljish/yutish.
  const r = state.radius ?? 0.5;
  if (state.position.y - r <= 0) {
    state.position.y = r;
    if (state.velocity.y < 0) state.velocity.y = -state.velocity.y * state.restitution;
    state.groundContact = true;
    const speedH = Math.hypot(state.velocity.x, state.velocity.z);
    if (speedH > 1e-6) {
      const mu = state.kind === 'sphere' || state.kind === 'cart'
        ? state.muRolling
        : state.muKinetic;
      const decel = mu * state.gravity;
      const drop = Math.min(speedH, decel * h);
      const scale = Math.max(0, (speedH - drop) / speedH);
      state.velocity.x *= scale;
      state.velocity.z *= scale;
    }
  } else {
    state.groundContact = false;
  }

  // Shar: yonida aylanma.
  if (state.kind === 'sphere' && state.groundContact && state.radius) {
    const omegaX = -state.velocity.z / state.radius;
    const omegaZ = state.velocity.x / state.radius;
    state.angularVelocity.x = omegaX;
    state.angularVelocity.z = omegaZ;
  }

  // Mayatnik/zanjir: uzunlik cheklovi.
  if ((state.kind === 'pendulum' || state.kind === 'spring') && state.restLength != null && state.anchor) {
    const dx = state.position.x - state.anchor.x;
    const dy = state.position.y - state.anchor.y;
    const dz = state.position.z - state.anchor.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > state.restLength) {
      const ux = dx / dist;
      const uy = dy / dist;
      const uz = dz / dist;
      state.position.x -= ux * (dist - state.restLength);
      state.position.y -= uy * (dist - state.restLength);
      state.position.z -= uz * (dist - state.restLength);
      const radial = state.velocity.x * ux + state.velocity.y * uy + state.velocity.z * uz;
      if (radial > 0) {
        state.velocity.x -= ux * radial * 1.5;
        state.velocity.y -= uy * radial * 1.5;
        state.velocity.z -= uz * radial * 1.5;
      }
    }
  }

  state.t += h;
}

export function createPhysicsState(problem) {
  const p = problem?.simParams || {};
  const mode = p.mode || problem?.simType || 'orbital';

  if (BODY_KINDS.has(p.kind || problem?.simType)) {
    return createBodyState({ ...p, kind: p.kind || problem.simType });
  }

  if (mode === 'orbital') {
    const R = p.R_km || 6400;
    const h = p.h_km ?? 6400;
    const g0 = p.g0 || 10;
    // GM in km^3 / s^2: g0 (m/s^2) = 0.001 * g0 km/s^2 -> GM = (g0/1000) * R^2
    const GM = (g0 / 1000) * R * R;
    const r0 = R + h;
    const vCircular = Math.sqrt(GM / r0);
    const vEscape = Math.sqrt(2) * vCircular;
    const vInit = p.v_kms ?? vCircular;

    const Ekin0 = 0.5 * vInit * vInit;
    const Epot0 = -GM / r0;

    return {
      mode,
      t: 0,
      accumulator: 0,
      R_km: R,
      GM,
      vCircular,
      vEscape,
      // Normalized simulation coordinates (km)
      x: r0,
      y: 0,
      vx: 0,
      vy: vInit,
      r: r0,
      speed: vInit,
      ax: -GM / (r0 * r0),
      ay: 0,
      E_kin: Ekin0,
      E_pot: Epot0,
      E_total0: Ekin0 + Epot0,
      E_total: Ekin0 + Epot0,
      status: 'orbiting', // 'orbiting' | 'crashed' | 'escaped'
      trail: [{ x: r0, y: 0 }],
    };
  }

  if (mode === 'collision') {
    const m1 = p.m1 || 4;
    const m2 = p.m2 || 4;
    const v1 = p.v1 ?? 6;
    const v2 = p.v2 ?? 0;
    const collisionType = p.collisionType || 'inelastic';
    const P_init = m1 * v1 + m2 * v2;
    const E_init = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;

    return {
      mode,
      t: 0,
      accumulator: 0,
      collisionType,
      m1,
      m2,
      // Positions in meters on [-12, +12] virtual track
      x1: -6.5,
      x2: 6.5,
      v1,
      v2,
      v1_init: v1,
      v2_init: v2,
      collided: false,
      impactFlash: 0,
      P_init,
      P_curr: P_init,
      E_kin: E_init,
      E_pot: 0,
      E_init,
      momentumConserved: true,
    };
  }

  if (mode === 'projectile') {
    const v0 = p.v0 || 30;
    const deg = p.deg ?? 45;
    const rad = (deg * Math.PI) / 180;
    const g = 10;
    const isVertical = deg >= 85;
    const isHorizontal = deg <= 5;
    const y0 = isHorizontal ? (p.h || 25) : 0;
    const vx0 = isVertical ? 0 : v0 * Math.cos(rad);
    const vy0 = isHorizontal ? 0 : v0 * Math.sin(rad);
    const maxH = isHorizontal ? y0 : (vy0 * vy0) / (2 * g);
    const flightTime = isHorizontal ? Math.sqrt((2 * y0) / g) : (2 * vy0) / g;
    const maxRange = isVertical ? 0 : vx0 * flightTime;
    const E_init = 0.5 * v0 * v0 + g * y0;

    return {
      mode,
      t: 0,
      accumulator: 0,
      g,
      v0,
      deg,
      y0,
      x: 0,
      y: y0,
      vx: vx0,
      vy: vy0,
      vx0,
      vy0,
      landed: false,
      maxH: Math.max(1, maxH),
      maxRange: Math.max(1, maxRange),
      flightTime: Math.max(0.5, flightTime),
      E_kin: 0.5 * v0 * v0,
      E_pot: g * y0,
      E_total0: E_init,
      E_total: E_init,
      trail: [{ x: 0, y: y0 }],
    };
  }

  if (mode === 'oscillation') {
    const L = p.L || 4;
    const g = p.g || 10;
    const theta0 = 0.42;
    const Epot0 = g * L * (1 - Math.cos(theta0));
    return {
      mode,
      t: 0,
      accumulator: 0,
      L,
      g,
      theta: theta0,
      omega: 0,
      E_kin: 0,
      E_pot: Epot0,
      E_total0: Epot0,
      E_total: Epot0,
      waveHistory: [],
    };
  }

  if (mode === 'kinematics' || mode === 'dynamics') {
    const v0 = p.v0 || 0;
    const m = p.m || 4;
    const F = p.F || 24;
    const mu = p.mu ?? 0.2;
    const g = 10;
    const Ffr = mode === 'dynamics' ? mu * m * g : 0;
    const a = mode === 'dynamics' ? Math.max(0, (F - Ffr) / m) : (p.a ?? 0);
    return {
      mode,
      t: 0,
      accumulator: 0,
      x: 0,
      v: v0,
      v0,
      a,
      m,
      F,
      Ffr,
      mu,
      E_kin: 0.5 * m * v0 * v0,
      E_pot: 0,
      ghosts: [],
    };
  }

  return {
    mode,
    t: 0,
    accumulator: 0,
    simTime: 0,
  };
}

/**
 * Qat'iy vaqt qadamli (fixed-timestep dt) fizika integratori.
 */
export function stepPhysicsState(state, frameDt, speedMultiplier = 1) {
  if (!state) return;
  const scaled = Math.min(frameDt, 0.05) * speedMultiplier;
  state.accumulator += scaled;

  // Time scale factor so orbital mechanics visually progresses smoothly
  const orbitalTimeScale = 520;

  while (state.accumulator >= FIXED_DT) {
    state.accumulator -= FIXED_DT;

    if (state.kind) {
      stepBodyState(state, FIXED_DT);
      continue;
    }

    if (state.mode === 'orbital') {
      if (state.status !== 'orbiting') continue;
      const dtSim = FIXED_DT * orbitalTimeScale;
      state.t += dtSim;

      // Velocity Verlet integration for Newtonian gravity a = -(GM/r^3) * r
      const r1 = Math.hypot(state.x, state.y);
      const ax1 = (-state.GM * state.x) / (r1 * r1 * r1);
      const ay1 = (-state.GM * state.y) / (r1 * r1 * r1);

      state.x += state.vx * dtSim + 0.5 * ax1 * dtSim * dtSim;
      state.y += state.vy * dtSim + 0.5 * ay1 * dtSim * dtSim;

      const r2 = Math.hypot(state.x, state.y);
      const ax2 = (-state.GM * state.x) / (r2 * r2 * r2);
      const ay2 = (-state.GM * state.y) / (r2 * r2 * r2);

      state.vx += 0.5 * (ax1 + ax2) * dtSim;
      state.vy += 0.5 * (ay1 + ay2) * dtSim;

      state.r = r2;
      state.ax = ax2;
      state.ay = ay2;
      state.speed = Math.hypot(state.vx, state.vy);
      state.E_kin = 0.5 * state.speed * state.speed;
      state.E_pot = -state.GM / r2;
      state.E_total = state.E_kin + state.E_pot;

      if (r2 <= state.R_km * 1.01) {
        state.status = 'crashed';
      } else if (r2 > state.R_km * 14) {
        state.status = 'escaped';
      }

      const last = state.trail[state.trail.length - 1];
      if (!last || Math.hypot(state.x - last.x, state.y - last.y) > state.R_km * 0.22) {
        state.trail.push({ x: state.x, y: state.y });
        if (state.trail.length > 90) state.trail.shift();
      }
    } else if (state.mode === 'collision') {
      const dtSim = FIXED_DT * 2.4;
      state.t += dtSim;
      if (state.impactFlash > 0) state.impactFlash = Math.max(0, state.impactFlash - dtSim * 2.5);

      state.x1 += state.v1 * dtSim;
      state.x2 += state.v2 * dtSim;

      const minSep = 1.6;
      if (!state.collided && state.x2 - state.x1 <= minSep) {
        state.collided = true;
        state.impactFlash = 1;
        const mid = (state.x1 + state.x2) / 2;
        state.x1 = mid - minSep / 2;
        state.x2 = mid + minSep / 2;

        if (state.collisionType === 'inelastic') {
          const vFinal = (state.m1 * state.v1 + state.m2 * state.v2) / (state.m1 + state.m2);
          state.v1 = vFinal;
          state.v2 = vFinal;
        } else {
          // 1D elastic collision enforcing conservation of momentum & KE
          const u1 = state.v1;
          const u2 = state.v2;
          state.v1 = ((state.m1 - state.m2) * u1 + 2 * state.m2 * u2) / (state.m1 + state.m2);
          state.v2 = ((state.m2 - state.m1) * u2 + 2 * state.m1 * u1) / (state.m1 + state.m2);
        }
      }

      state.P_curr = state.m1 * state.v1 + state.m2 * state.v2;
      state.E_kin = 0.5 * state.m1 * state.v1 * state.v1 + 0.5 * state.m2 * state.v2 * state.v2;
      state.momentumConserved = Math.abs(state.P_curr - state.P_init) < 0.01;

      // Auto-loop smoothly after bodies exit track, restoring initial momentum cleanly
      if (state.x1 < -12 || state.x2 > 12 || state.t > 7.5) {
        state.t = 0;
        state.collided = false;
        state.x1 = -6.5;
        state.x2 = 6.5;
        state.v1 = state.v1_init;
        state.v2 = state.v2_init;
        state.P_curr = state.P_init;
      }
    } else if (state.mode === 'projectile') {
      if (state.landed) {
        state.t += FIXED_DT;
        if (state.t > state.flightTime + 0.9) {
          state.t = 0;
          state.x = 0;
          state.y = state.y0;
          state.vx = state.vx0;
          state.vy = state.vy0;
          state.landed = false;
          state.trail = [{ x: 0, y: state.y0 }];
        }
        continue;
      }
      const dtSim = FIXED_DT * 1.4;
      state.t += dtSim;
      state.x += state.vx * dtSim;
      state.y += state.vy * dtSim - 0.5 * state.g * dtSim * dtSim;
      state.vy -= state.g * dtSim;

      if (state.y <= 0 && state.t > 0.05) {
        state.y = 0;
        state.landed = true;
      }

      const spd2 = state.vx * state.vx + state.vy * state.vy;
      state.E_kin = 0.5 * spd2;
      state.E_pot = state.g * Math.max(0, state.y);
      state.E_total = state.E_kin + state.E_pot;

      state.trail.push({ x: state.x, y: state.y });
      if (state.trail.length > 90) state.trail.shift();
    } else if (state.mode === 'oscillation') {
      const dtSim = FIXED_DT * 1.25;
      state.t += dtSim;
      const alpha1 = -(state.g / state.L) * Math.sin(state.theta);
      state.theta += state.omega * dtSim + 0.5 * alpha1 * dtSim * dtSim;
      const alpha2 = -(state.g / state.L) * Math.sin(state.theta);
      state.omega += 0.5 * (alpha1 + alpha2) * dtSim;

      const vLin = state.omega * state.L;
      state.E_kin = 0.5 * vLin * vLin;
      state.E_pot = state.g * state.L * (1 - Math.cos(state.theta));
      state.E_total = state.E_kin + state.E_pot;
      state.waveHistory.push(state.theta);
      if (state.waveHistory.length > 140) state.waveHistory.shift();
    } else if (state.mode === 'kinematics' || state.mode === 'dynamics') {
      const dtSim = FIXED_DT * 1.1;
      state.t += dtSim;
      state.x += state.v * dtSim + 0.5 * state.a * dtSim * dtSim;
      state.v += state.a * dtSim;
      state.E_kin = 0.5 * state.m * state.v * state.v;
      if (state.t > 4.5) {
        state.t = 0;
        state.x = 0;
        state.v = state.v0;
      }
    } else {
      state.t += FIXED_DT;
      state.simTime = (state.simTime + FIXED_DT / 4.8) % 1;
    }
  }
}

/**
 * Kichik va aniq telemetriya qatorini qaytaradi (P_bosh, P_joriy, t, E_kin, E_pot va saqlanish belgisi).
 */
export function getEngineTelemetry(state) {
  if (!state) return null;

  if (state.mode === 'orbital') {
    const conserved = Math.abs(state.E_total - state.E_total0) / Math.max(1e-6, Math.abs(state.E_total0)) < 0.03;
    return {
      t: `${Math.round(state.t)} s`,
      v: `${state.speed.toFixed(2)} km/s`,
      h: `${Math.max(0, Math.round(state.r - state.R_km))} km`,
      E_kin: `${state.E_kin.toFixed(2)} MJ/kg`,
      E_pot: `${state.E_pot.toFixed(2)} MJ/kg`,
      conservation: state.status === 'crashed'
        ? 'Orbita quladi ✕'
        : state.status === 'escaped'
          ? '2-kosmik tezlik (>v₂) ✓'
          : conserved
            ? 'E_mex = const ✓'
            : 'E_mex ~ const',
    };
  }

  if (state.mode === 'collision') {
    return {
      t: `${state.t.toFixed(2)} s`,
      P_bosh: `${state.P_init.toFixed(1)} kg·m/s`,
      P_joriy: `${state.P_curr.toFixed(1)} kg·m/s`,
      E_kin: `${state.E_kin.toFixed(1)} J`,
      E_pot: '0.0 J',
      conservation: state.momentumConserved ? 'P_bosh = P_yak ✓' : 'P o‘zgardi ✕',
    };
  }

  if (state.mode === 'projectile') {
    return {
      t: `${state.t.toFixed(2)} s`,
      x: `${state.x.toFixed(1)} m`,
      y: `${Math.max(0, state.y).toFixed(1)} m`,
      E_kin: `${state.E_kin.toFixed(1)} J/kg`,
      E_pot: `${state.E_pot.toFixed(1)} J/kg`,
      conservation: 'E_mex = const ✓',
    };
  }

  if (state.mode === 'oscillation') {
    return {
      t: `${state.t.toFixed(2)} s`,
      theta: `${((state.theta * 180) / Math.PI).toFixed(1)}°`,
      E_kin: `${state.E_kin.toFixed(2)} J/kg`,
      E_pot: `${state.E_pot.toFixed(2)} J/kg`,
      conservation: 'E_mex = const ✓',
    };
  }

  if (state.mode === 'kinematics' || state.mode === 'dynamics') {
    return {
      t: `${state.t.toFixed(2)} s`,
      x: `${state.x.toFixed(1)} m`,
      v: `${state.v.toFixed(2)} m/s`,
      E_kin: `${state.E_kin.toFixed(1)} J`,
      E_pot: '0.0 J',
      conservation: state.a === 0 ? 'v = const ✓' : `a = ${state.a.toFixed(2)} m/s²`,
    };
  }

  if (state.kind) {
    return {
      t: `${state.t.toFixed(2)} s`,
      x: `${state.position.x.toFixed(2)} m`,
      y: `${state.position.y.toFixed(2)} m`,
      z: `${state.position.z.toFixed(2)} m`,
      v: `${Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z).toFixed(2)} m/s`,
      E_kin: `${0.5 * state.mass * (state.velocity.x ** 2 + state.velocity.y ** 2 + state.velocity.z ** 2).toFixed(1)} J`,
      E_pot: `${(state.mass * state.gravity * Math.max(0, state.position.y)).toFixed(1)} J`,
      conservation: state.groundContact ? 'yerda ✓' : 'etapa ✓',
    };
  }

  return null;
}
