/**
 * Ochiq laboratoriya uchun yengil Newton fizika dvigateli.
 *
 * Qo'llanilgan model:
 *   - Simplectic Euler integratsiyasi (fixed dt = 1/120, accumulator).
 *   - Vertikal gvaytaris, doimiy kuchlar, linian drag, Coulomb bo'yi agrash.
 *   - Sphere-sphere, sphere-AABB, AABB-AABB va statik rampi (sirpan ma'noda) to'qnashuvlari.
 *   - Prujina (mass-spring), zanjir/mayatnik (distance constraint), dvigatel thrust,
 *     elektr/magnit manba (charge bilan ta'sir).
 *
 * Bu yaxlitlangan sandbox uchun yaroqli; full rigid-body physics emas.
 * Barcha holatlar THREE.Vector3/Quaternion ishlatadi.
 */

import * as THREE from 'three';

const FIXED_DT = 1 / 120;
const RESTITUTION = 0.72;
const POSITION_CORRECTION = 0.82;

const tmpVec = () => new THREE.Vector3();

function cloneVector(v) {
  return v ? v.clone() : new THREE.Vector3();
}

function makeBody(asset) {
  const size = new THREE.Vector3(...(asset.size || [1, 1, 1]));
  const type = asset.type || 'box';
  const isSphere = type === 'sphere';
  const radius = isSphere ? asset.radius ?? size.x / 2 : null;

  const body = {
    id: asset.id || `body-${Math.random().toString(36).slice(2, 9)}`,
    type,
    name: asset.name || type,
    mass: Math.max(0.05, Number(asset.mass) || 1),
    size,
    halfExtents: new THREE.Vector3(size.x / 2, size.y / 2, size.z / 2),
    radius,
    position: new THREE.Vector3(...(asset.position || [0, 1, 0])),
    quaternion: new THREE.Quaternion().setFromEuler(
      new THREE.Euler(...(asset.rotation || [0, 0, 0]))
    ),
    velocity: new THREE.Vector3(...(asset.velocity || [0, 0, 0])),
    force: new THREE.Vector3(...(asset.force || [0, 0, 0])),
    static: Boolean(asset.static),
    color: asset.color ?? 0x818cf8,
    charge: Number(asset.charge) || 0,
    restLength: asset.restLength ?? null,
    anchor: null,
    springK: Number(asset.springK) || 160,
    springD: Number(asset.springD) || 5,
    thrust: Number(asset.thrust) || 0,
    thrustDir: new THREE.Vector3(...(asset.thrustDir || [0, 0, -1])).normalize(),
    initialVelocity: new THREE.Vector3(...(asset.initialVelocity || [0, 0, 0])),
    fieldStrength: Number(asset.fieldStrength) || 0,
    muStatic: Number(asset.muStatic ?? (type === 'sphere' ? 0.05 : type === 'cart' ? 0.15 : 0.55)),
    muKinetic: Number(asset.muKinetic ?? (type === 'sphere' ? 0.03 : type === 'cart' ? 0.08 : 0.35)),
    muRolling: Number(asset.muRolling ?? (type === 'sphere' ? 0.01 : type === 'cart' ? 0.02 : 0.02)),
    restitution: Number(asset.restitution ?? 0.72),
    angularVelocity: new THREE.Vector3(),
  };

  if (asset.type === 'spring' || asset.type === 'rope' || asset.type === 'pendulum') {
    const rest = asset.restLength ?? 1.5;
    body.restLength = rest;
    const anchorOffset = new THREE.Vector3(...(asset.anchorOffset || [0, rest, 0]));
    body.anchor = new THREE.Vector3(...(asset.position || [0, 1, 0])).add(anchorOffset);
  }

  if (type === 'launcher') body.velocity.copy(body.initialVelocity);

  body.initial = {
    position: body.position.clone(),
    quaternion: body.quaternion.clone(),
    velocity: body.velocity.clone(),
    force: body.force.clone(),
    static: body.static,
    anchor: body.anchor ? body.anchor.clone() : null,
    restLength: body.restLength,
    angularVelocity: body.angularVelocity.clone(),
    muStatic: body.muStatic,
    muKinetic: body.muKinetic,
    muRolling: body.muRolling,
    restitution: body.restitution,
  };

  return body;
}

export function createConstructorWorld({ assets = [], gravity = 9.81, airResistance = 0, friction = 0.25 } = {}) {
  const world = {
    bodies: assets.map(makeBody),
    gravity,
    airResistance,
    friction,
    time: 0,
    accumulator: 0,
    playing: false,
    started: false,
    design: null,
    telemetry: null,
  };
  world.design = world.bodies.map((b) => ({
    id: b.id,
    position: b.position.clone(),
    quaternion: b.quaternion.clone(),
    velocity: b.velocity.clone(),
    force: b.force.clone(),
    static: b.static,
    anchor: b.anchor ? b.anchor.clone() : null,
    restLength: b.restLength,
  }));
  return world;
}

export function addBodyToWorld(world, asset) {
  if (!world) return null;
  const body = makeBody(asset);
  world.bodies.push(body);
  return body;
}

export function removeBodyFromWorld(world, id) {
  if (!world) return;
  world.bodies = world.bodies.filter((b) => b.id !== id);
}

export function updateBodyInWorld(world, id, patch = {}) {
  const body = world?.bodies.find((b) => b.id === id);
  if (!body) return null;

  if (patch.position) body.position.set(...patch.position);
  if (patch.rotation) body.quaternion.setFromEuler(new THREE.Euler(...patch.rotation));
  if (patch.velocity) body.velocity.set(...patch.velocity);
  if (patch.force) body.force.set(...patch.force);
  if (typeof patch.static === 'boolean') body.static = patch.static;
  if (typeof patch.mass === 'number') body.mass = Math.max(0.05, patch.mass);
  if (Array.isArray(patch.size)) {
    body.size.set(...patch.size);
    body.halfExtents.set(body.size.x / 2, body.size.y / 2, body.size.z / 2);
    if (body.type === 'sphere') {
      body.radius = patch.radius ?? body.size.x / 2;
    }
  }
  if (typeof patch.radius === 'number') body.radius = patch.radius;
  if (typeof patch.restLength === 'number') body.restLength = patch.restLength;
  if (Array.isArray(patch.anchorOffset) && (body.type === 'spring' || body.type === 'rope' || body.type === 'pendulum')) {
    body.anchor = body.position.clone().add(new THREE.Vector3(...patch.anchorOffset));
  }
  if (typeof patch.thrust === 'number') body.thrust = patch.thrust;
  if (Array.isArray(patch.thrustDir)) body.thrustDir.set(...patch.thrustDir).normalize();
  return body;
}

export function resetBodyInWorld(world, id) {
  if (!world) return null;
  const body = world.bodies.find((b) => b.id === id);
  if (!body?.initial) return body;
  const snap = body.initial;
  body.position.copy(snap.position || body.position);
  body.quaternion.copy(snap.quaternion || body.quaternion);
  body.velocity.copy(snap.velocity || body.velocity);
  body.force.copy(snap.force || body.force);
  body.static = Boolean(snap.static);
  if (snap.anchor) body.anchor = snap.anchor.clone();
  else body.anchor = null;
  if (typeof snap.restLength === 'number') body.restLength = snap.restLength;
  if (snap.angularVelocity) body.angularVelocity.copy(snap.angularVelocity);
  if (typeof snap.muStatic === 'number') body.muStatic = snap.muStatic;
  if (typeof snap.muKinetic === 'number') body.muKinetic = snap.muKinetic;
  if (typeof snap.muRolling === 'number') body.muRolling = snap.muRolling;
  if (typeof snap.restitution === 'number') body.restitution = snap.restitution;
  if (body.type === 'launcher') body.velocity.copy(body.initialVelocity);
  return body;
}

export function captureDesign(world) {
  if (!world) return;
  world.design = world.bodies.map((b) => ({
    id: b.id,
    position: b.position.clone(),
    quaternion: b.quaternion.clone(),
    velocity: b.velocity.clone(),
    force: b.force.clone(),
    static: b.static,
    anchor: b.anchor ? b.anchor.clone() : null,
    restLength: b.restLength,
    angularVelocity: b.angularVelocity.clone(),
    muStatic: b.muStatic,
    muKinetic: b.muKinetic,
    muRolling: b.muRolling,
    restitution: b.restitution,
  }));
}

export function resetWorld(world) {
  if (!world) return;
  const source = Array.isArray(world.design) && world.design.length ? world.design : null;
  for (const body of world.bodies) {
    const snap = source?.find((s) => s.id === body.id) || body.initial;
    if (!snap) continue;
    body.position.copy(snap.position || body.position);
    body.quaternion.copy(snap.quaternion || body.quaternion);
    body.velocity.copy(snap.velocity || body.velocity);
    body.force.copy(snap.force || body.force);
    body.static = Boolean(snap.static);
    if (snap.anchor) body.anchor = snap.anchor.clone();
    else body.anchor = null;
    if (typeof snap.restLength === 'number') body.restLength = snap.restLength;
    if (snap.angularVelocity) body.angularVelocity.copy(snap.angularVelocity);
    if (typeof snap.muStatic === 'number') body.muStatic = snap.muStatic;
    if (typeof snap.muKinetic === 'number') body.muKinetic = snap.muKinetic;
    if (typeof snap.muRolling === 'number') body.muRolling = snap.muRolling;
    if (typeof snap.restitution === 'number') body.restitution = snap.restitution;
    if (body.type === 'launcher') body.velocity.copy(body.initialVelocity);
  }
  world.time = 0;
  world.accumulator = 0;
  world.playing = false;
  world.started = false;
}

export function setWorldSettings(world, { gravity, airResistance, friction } = {}) {
  if (!world) return;
  if (Number.isFinite(gravity)) world.gravity = gravity;
  if (Number.isFinite(airResistance)) world.airResistance = airResistance;
  if (Number.isFinite(friction)) world.friction = friction;
}

function bodyBounds(body) {
  if (body.type === 'sphere' && body.radius != null) {
    return {
      min: body.position.clone().addScalar(-body.radius),
      max: body.position.clone().addScalar(body.radius),
    };
  }
  return {
    min: body.position.clone().sub(body.halfExtents),
    max: body.position.clone().add(body.halfExtents),
  };
}

function overlaps(a, b) {
  const ba = bodyBounds(a);
  const bb = bodyBounds(b);
  return (
    ba.min.x <= bb.max.x && bb.min.x <= ba.max.x &&
    ba.min.y <= bb.max.y && bb.min.y <= ba.max.y &&
    ba.min.z <= bb.max.z && bb.min.z <= ba.max.z
  );
}

function resolveManifold(a, b, normal, penetration) {
  if (penetration <= 0) return;
  const invA = a.static ? 0 : 1 / a.mass;
  const invB = b.static ? 0 : 1 / b.mass;
  const invSum = invA + invB;
  if (invSum === 0) return;

  const corr = (penetration / invSum) * POSITION_CORRECTION;
  a.position.addScaledVector(normal, -corr * invA);
  b.position.addScaledVector(normal, corr * invB);

  const rv = b.velocity.clone().sub(a.velocity).dot(normal);
  if (rv < 0) {
    const j = (-(1 + RESTITUTION) * rv) / invSum;
    a.velocity.addScaledVector(normal, -j * invA);
    b.velocity.addScaledVector(normal, j * invB);
  }
}

function resolveSphereSphere(a, b) {
  const delta = b.position.clone().sub(a.position);
  const dist = delta.length();
  const minDist = (a.radius ?? 0.5) + (b.radius ?? 0.5);
  if (dist >= minDist || dist === 0) return;
  const normal = dist > 1e-6 ? delta.normalize() : new THREE.Vector3(1, 0, 0);
  resolveManifold(a, b, normal, minDist - dist);
}

function resolveSphereBox(sphere, box) {
  const bounds = bodyBounds(box);
  const closest = tmpVec().clamp(bounds.min, bounds.max);
  const delta = sphere.position.clone().sub(closest);
  const dist = delta.length();
  const radius = sphere.radius ?? 0.5;
  if (dist >= radius) return;

  let normal;
  let penetration;
  if (dist > 1e-6) {
    normal = delta.normalize();
    penetration = radius - dist;
  } else {
    // Markaz korpuskada: eng yaqin yerga qarab normal aniqlash.
    const dx = Math.min(sphere.position.x - bounds.min.x, bounds.max.x - sphere.position.x);
    const dy = Math.min(sphere.position.y - bounds.min.y, bounds.max.y - sphere.position.y);
    const dz = Math.min(sphere.position.z - bounds.min.z, bounds.max.z - sphere.position.z);
    const min = Math.min(dx, dy, dz);
    normal = new THREE.Vector3(
      min === dx ? Math.sign(sphere.position.x - (dx < 0 ? bounds.min.x : bounds.max.x)) : 0,
      min === dy ? Math.sign(sphere.position.y - (dy < 0 ? bounds.min.y : bounds.max.y)) : 0,
      min === dz ? Math.sign(sphere.position.z - (dz < 0 ? bounds.min.z : bounds.max.z)) : 0
    ).normalize();
    penetration = radius;
  }
  resolveManifold(sphere, box, normal, penetration);
}

function resolveBoxBox(a, b) {
  const ba = bodyBounds(a);
  const bb = bodyBounds(b);
  const overlapX = Math.min(ba.max.x, bb.max.x) - Math.max(ba.min.x, bb.min.x);
  const overlapY = Math.min(ba.max.y, bb.max.y) - Math.max(ba.min.y, bb.min.y);
  const overlapZ = Math.min(ba.max.z, bb.max.z) - Math.max(ba.min.z, bb.min.z);
  if (overlapX <= 0 || overlapY <= 0 || overlapZ <= 0) return;

  let normal;
  let penetration;
  if (overlapX <= overlapY && overlapX <= overlapZ) {
    normal = new THREE.Vector3(a.position.x < b.position.x ? -1 : 1, 0, 0);
    penetration = overlapX;
  } else if (overlapY <= overlapZ) {
    normal = new THREE.Vector3(0, a.position.y < b.position.y ? -1 : 1, 0);
    penetration = overlapY;
  } else {
    normal = new THREE.Vector3(0, 0, a.position.z < b.position.z ? -1 : 1);
    penetration = overlapZ;
  }
  resolveManifold(a, b, normal, penetration);
}

function applyGroundFriction(body, h, world) {
  if (body.static) return;
  const speedH = Math.hypot(body.velocity.x, body.velocity.z);
  if (speedH <= 1e-6) return;

  // G'uvoy va sharda yutish (rolling) qarshiligi; blokda kinetik siljish.
  const mu = body.type === 'cart' || body.type === 'sphere'
    ? body.muRolling ?? 0.02
    : body.muKinetic ?? world.friction;
  const decel = mu * world.gravity;
  const drop = Math.min(speedH, decel * h);
  const scale = Math.max(0, (speedH - drop) / speedH);
  body.velocity.x *= scale;
  body.velocity.z *= scale;
}

function resolveRampCollision(body, ramp, h, world) {
  if (body.static || ramp.static === false) return;
  const length = ramp.size.x;
  const height = ramp.size.y;
  if (length <= 0 || height <= 0) return;

  const local = body.position.clone().sub(ramp.position).applyQuaternion(ramp.quaternion.clone().invert());
  const halfL = length / 2;
  if (local.x < -halfL || local.x > halfL) return;
  if (local.y < -0.5) return;

  const surfaceY = (height / length) * (local.x + halfL);
  const bottomY = local.y - (body.radius ?? body.halfExtents.y);
  const penetration = surfaceY - bottomY;
  if (penetration <= 0.0005) return;

  // Normal lokal (X,Y): (-H, L), keyin worldga aylantiriladi.
  const localNormal = new THREE.Vector3(-height, length, 0).normalize();
  const normal = localNormal.clone().applyQuaternion(ramp.quaternion);
  resolveManifold(body, ramp, normal.clone().negate(), penetration + (body.radius ?? body.halfExtents.y) * 0.35);

  // Sirt bo'yicha agrash.
  const tangent = new THREE.Vector3(length, height, 0).normalize().applyQuaternion(ramp.quaternion);
  const vT = body.velocity.clone().projectOnPlane(tangent);
  const speedT = vT.length();
  if (speedT > 1e-6) {
    const reduction = Math.min(speedT, (world.friction * body.mass * world.gravity * h * 0.6) / body.mass);
    const scale = Math.max(0, 1 - reduction / speedT);
    body.velocity.addScaledVector(tangent, -body.velocity.dot(tangent) * (1 - scale));
  }
}

function resolveBodyRamp(body, ramp, h, world) {
  if (body.static || ramp.static === false) return;
  const length = ramp.size.x;
  const height = ramp.size.y;
  if (length <= 0 || height <= 0) return;

  const local = body.position.clone().sub(ramp.position).applyQuaternion(ramp.quaternion.clone().invert());
  const halfL = length / 2;
  if (local.x < -halfL || local.x > halfL) return;

  const surfaceY = (height / length) * (local.x + halfL);
  const r = body.radius ?? body.halfExtents.y;
  const penetration = surfaceY - (local.y - r);
  if (penetration <= 0.0005) return;

  const localNormal = new THREE.Vector3(-height, length, 0).normalize();
  const normal = localNormal.clone().applyQuaternion(ramp.quaternion);
  resolveManifold(body, ramp, normal, penetration);

  const tangent = new THREE.Vector3(length, height, 0).normalize().applyQuaternion(ramp.quaternion);
  const vT = body.velocity.dot(tangent);
  if (Math.abs(vT) < 1e-6) return;
  const mu = body.type === 'sphere' || body.type === 'cart'
    ? body.muRolling ?? 0.02
    : body.muKinetic ?? world.friction;
  const maxSlide = mu * body.mass * world.gravity * h;
  const reduction = Math.min(Math.abs(vT), maxSlide / body.mass);
  const scale = Math.max(0, 1 - reduction / Math.abs(vT));
  body.velocity.addScaledVector(tangent, -vT * (1 - scale));
}

function integrateBody(body, h, world) {
  if (body.static) return;

  const force = body.force.clone();

  // Gravitatsiya
  force.y -= body.mass * world.gravity;

  // Dvigatel thrust (lokal -Z asosida)
  if (body.type === 'engine' && body.thrust > 0) {
    const localDir = new THREE.Vector3(0, 0, -1).applyQuaternion(body.quaternion).normalize();
    force.addScaledVector(localDir, body.thrust);
  }

  // Linian drag
  if (world.airResistance > 0) {
    const speed = body.velocity.length();
    force.addScaledVector(body.velocity, -world.airResistance * body.mass * speed);
  }

  // Prizvana mass-spring
  if ((body.type === 'spring' || body.restLength != null) && body.anchor) {
    const delta = body.position.clone().sub(body.anchor);
    const dist = delta.length();
    if (dist > 1e-6) {
      const dir = delta.normalize();
      const displacement = dist - body.restLength;
      const springForce = -body.springK * displacement - body.springD * body.velocity.dot(dir);
      force.addScaledVector(dir, springForce);
    }
  }

  // Elektr/magnit manba (charge bor jismlar)
  if (body.charge !== 0) {
    for (const source of world.bodies) {
      if (source === body || source.type !== 'fieldSource') continue;
      const delta = body.position.clone().sub(source.position);
      const dist = Math.max(0.35, delta.length());
      const dir = dist > 1e-6 ? delta.normalize() : new THREE.Vector3(0, 1, 0);
      const magnitude = (body.charge * (source.fieldStrength || 20) * 12) / dist;
      force.addScaledVector(dir, magnitude);
    }
  }

  body.velocity.addScaledVector(force, h / body.mass);
  body.position.addScaledVector(body.velocity, h);

  // Yengil linian drag (kechiktirish)
  body.velocity.multiplyScalar(1 - Math.min(0.02, world.airResistance * 0.01));
}

function supportBodyOnRamps(body, world) {
  if (body.static) return;
  for (const ramp of world.bodies) {
    if (ramp.type !== 'ramp' || ramp.static === false) continue;
    const length = ramp.size.x;
    const height = ramp.size.y;
    if (length <= 0 || height <= 0) continue;
    const local = body.position.clone().sub(ramp.position).applyQuaternion(ramp.quaternion.clone().invert());
    const halfL = length / 2;
    if (local.x < -halfL || local.x > halfL) continue;
    const surfaceY = (height / length) * (local.x + halfL);
    const halfH = body.radius ?? body.halfExtents.y;
    const bottom = local.y - halfH;
    if (bottom < surfaceY + 0.01 && bottom > surfaceY - 1.0) {
      const target = local.clone().setY(surfaceY + halfH).applyQuaternion(ramp.quaternion).add(ramp.position);
      body.position.copy(target);
      if (body.velocity.y < 0) body.velocity.y = 0;
    }
  }
}

function stepWorld(world, h) {
  // integrate
  for (const body of world.bodies) {
    if (body.static) continue;
    integrateBody(body, h, world);

    // Zanjir / mayatnik distance constraint
    if ((body.type === 'rope' || body.type === 'pendulum') && body.anchor && body.restLength) {
      const delta = body.position.clone().sub(body.anchor);
      const dist = delta.length();
      if (dist > body.restLength) {
        const n = delta.normalize();
        body.position.addScaledVector(n, dist - body.restLength);
        const radial = body.velocity.dot(n);
        if (radial > 0) body.velocity.addScaledVector(n, -radial * 1.5);
      }
    }

    // Yerlarida pastga tashlamaslik
    const minY = body.position.y - (body.radius ?? body.halfExtents.y);
    if (minY < 0) {
      body.position.y = body.radius ?? body.halfExtents.y;
      if (body.velocity.y < 0) body.velocity.y = -body.velocity.y * RESTITUTION;
    }

    // Shar: yonida aylanma (I = 2/5 mR²) va yuqori tezlikda aylanadigan koeffitsiyent.
    if (body.type === 'sphere' && body.radius != null && body.position.y - body.radius <= 0.05) {
      const r = body.radius;
      const omega = new THREE.Vector3(-body.velocity.z / r, 0, body.velocity.x / r);
      if (omega.lengthSq() > 1e-10) {
        const axis = omega.clone().normalize();
        const angle = omega.length() * h;
        body.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle));
      }
      body.angularVelocity.copy(omega);
    }
  }

  // to'qnashuvlar
  for (let i = 0; i < world.bodies.length; i += 1) {
    for (let j = i + 1; j < world.bodies.length; j += 1) {
      const a = world.bodies[i];
      const b = world.bodies[j];
      if (a.static && b.static) continue;
      if (a.type === 'ramp') {
        resolveBodyRamp(b, a, h, world);
        continue;
      }
      if (b.type === 'ramp') {
        resolveBodyRamp(a, b, h, world);
        continue;
      }
      if (a.type === 'sphere' && b.type === 'sphere') resolveSphereSphere(a, b);
      else if (a.type === 'sphere') resolveSphereBox(a, b);
      else if (b.type === 'sphere') resolveSphereBox(b, a);
      else if (overlaps(a, b)) resolveBoxBox(a, b);
    }
  }

  // Qo'shimcha yer agrashini yaxshilash
  for (const body of world.bodies) {
    if (body.static) continue;
    const onGround = body.position.y - (body.radius ?? body.halfExtents.y) <= 0.03;
    if (onGround) applyGroundFriction(body, h, world);
  }

  // To'qnashuvlar keyin ham pastga tushib qolmasligi uchun yana tekshirish.
  for (const body of world.bodies) {
    if (body.static) continue;
    const minY = body.position.y - (body.radius ?? body.halfExtents.y);
    if (minY < 0) body.position.y = body.radius ?? body.halfExtents.y;
  }

  // Ragi ishqoriy teshiklar: yer chegarasidan keyin yana bir marta bosimni hal qilish.
  for (const body of world.bodies) {
    if (!body.static) supportBodyOnRamps(body, world);
  }

  world.time += h;
}

export function stepConstructorWorld(world, frameDt = 1 / 60, speedMultiplier = 1) {
  if (!world || !world.playing) return;
  const scaled = Math.min(Math.max(frameDt, 0), 0.05) * Math.max(0, speedMultiplier);
  world.accumulator += scaled;

  let guard = 0;
  while (world.accumulator >= FIXED_DT && guard < 12) {
    world.accumulator -= FIXED_DT;
    stepWorld(world, FIXED_DT);
    guard += 1;
  }
  if (guard >= 12) world.accumulator = 0;
}

export function getConstructorTelemetry(world) {
  if (!world) return null;
  let kinetic = 0;
  let potential = 0;
  let momentumX = 0;
  let momentumY = 0;
  let momentumZ = 0;
  for (const body of world.bodies) {
    if (body.static) continue;
    const v2 = body.velocity.length() ** 2;
    kinetic += 0.5 * body.mass * v2;
    potential += body.mass * world.gravity * Math.max(0, body.position.y);
    momentumX += body.mass * body.velocity.x;
    momentumY += body.mass * body.velocity.y;
    momentumZ += body.mass * body.velocity.z;
  }
  return {
    t: world.time.toFixed(2),
    E_kin: kinetic.toFixed(1),
    E_pot: potential.toFixed(1),
    E_total: (kinetic + potential).toFixed(1),
    momentum: `${momentumX.toFixed(1)}, ${momentumY.toFixed(1)}, ${momentumZ.toFixed(1)}`,
    bodies: world.bodies.length,
  };
}

