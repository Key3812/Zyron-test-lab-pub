import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const planetTexCache = {};
const nasaModelCache = {};
const nasaModelPromises = {};
let gltfLoaderInstance = null;
const NASA_MODEL_URLS = {
  earth: '/models/earth.glb',
  mars: '/models/mars.glb',
  neptune: '/models/neptune.glb',
  moon: '/models/moon.glb',
  venus: '/models/venus.glb',
  jupiter: '/models/jupiter.glb',
};
let solarTexCache = null;
let glowTexCache = null;
let envMapCache = null;

// Deterministic 2D hash & value noise for realistic procedural FBM surfaces
function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    val += amp * noise2(x * freq, y * freq);
    freq *= 2.05;
    amp *= 0.5;
  }
  return val;
}

/**
 * Yengil protsedural Studio/Kosmik Environment Map (PBR metallar va shishalar real yaltirashi uchun).
 */
export function getStudioEnvMap(renderer) {
  if (envMapCache) return envMapCache;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#334155');
  bg.addColorStop(0.45, '#111827');
  bg.addColorStop(1, '#070b12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Overhead studio reflection band + violet key & cool cyan softboxes
  const topStrip = ctx.createLinearGradient(0, 0, 256, 0);
  topStrip.addColorStop(0, 'rgba(148, 163, 184, 0.15)');
  topStrip.addColorStop(0.5, 'rgba(255, 244, 224, 0.85)');
  topStrip.addColorStop(1, 'rgba(148, 163, 184, 0.15)');
  ctx.fillStyle = topStrip;
  ctx.fillRect(0, 8, 256, 16);

  const warmSpot = ctx.createRadialGradient(186, 36, 6, 186, 36, 72);
  warmSpot.addColorStop(0, 'rgba(255, 232, 194, 1)');
  warmSpot.addColorStop(0.42, 'rgba(168, 85, 247, 0.55)');
  warmSpot.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = warmSpot;
  ctx.fillRect(0, 0, 256, 128);

  const coolSpot = ctx.createRadialGradient(58, 42, 6, 58, 42, 64);
  coolSpot.addColorStop(0, 'rgba(210, 240, 255, 0.95)');
  coolSpot.addColorStop(0.45, 'rgba(56, 189, 248, 0.45)');
  coolSpot.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = coolSpot;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  if (renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envMapCache = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    pmrem.dispose();
  } else {
    envMapCache = tex;
  }
  return envMapCache;
}

/**
 * FBM fraktal shovqin va krater relyefli realistik Mars/Yer teksturasi + bumpMap.
 */
export function getPlanetTextures(type = 'mars') {
  if (planetTexCache[type]) {
    return planetTexCache[type];
  }

  const w = 1024;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');
  const cImg = cCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');
  const bImg = bCtx.createImageData(w, h);

  // Deterministic craters for realistic Mars surface
  const craters = Array.from({ length: 74 }, (_, i) => ({
    u: hash2(i, 11) * w,
    v: (0.12 + hash2(i, 23) * 0.76) * h,
    r: 5 + hash2(i, 37) * 24,
  }));

  for (let y = 0; y < h; y += 1) {
    const lat = (y / h - 0.5) * Math.PI;
    const polar = Math.max(0, (Math.abs(y / h - 0.5) - 0.42) / 0.08);

    for (let x = 0; x < w; x += 1) {
      // Seamless horizontal wrapping via cylindrical projection
      const ang = (x / w) * Math.PI * 2;
      const nx = Math.cos(ang) * 2.4 + 4.0;
      const nz = Math.sin(ang) * 2.4 + 4.0;
      const ny = (y / h) * 4.8;

      const elev = fbm(nx + ny * 0.35, nz + ny * 0.85, 5);
      const fine = fbm(nx * 4.2, ny * 4.2 + nz * 2.1, 3);
      const ridge = 1 - Math.abs(fbm(nx * 2.2, ny * 2.2 + nz, 3) * 2 - 1);

      let height = elev * 0.62 + ridge * 0.23 + fine * 0.15;

      // Deep Valles Marineris equatorial canyon scar across visible face
      const canyonPath = 0.51 + Math.sin(ang * 2.2) * 0.025 + (fine - 0.5) * 0.02;
      const canyonDist = Math.abs(y / h - canyonPath);
      if (type === 'mars' && canyonDist < 0.032 && Math.sin(ang + 0.5) > -0.25) {
        height -= (1 - canyonDist / 0.032) * 0.34;
      }

      // Crater depressions + raised bright rims ONLY on Mars & Moon (never on Earth!)
      if (type === 'mars' || type === 'moon') {
        for (let c = 0; c < craters.length; c += 1) {
          const cr = craters[c];
          const dx = Math.min(Math.abs(x - cr.u), w - Math.abs(x - cr.u));
          const dy = y - cr.v;
          const d = Math.hypot(dx, dy);
          if (d < cr.r) {
            const t = d / cr.r;
            height += t > 0.76 ? 0.16 * (1 - (t - 0.76) / 0.24) : -0.24 * (1 - t / 0.76);
          }
        }
      }

      const clampedH = Math.max(0, Math.min(1, height));
      const idx = (y * w + x) * 4;

      if (type === 'earth') {
        const cloud = Math.max(0, fbm(nx * 1.9 + 9.2, ny * 2.3 + nz * 1.1, 3) - 0.56) * 2.25;
        let er;
        let eg;
        let eb;
        if (polar > 0.42) {
          er = 235;
          eg = 244;
          eb = 252;
        } else if (clampedH > 0.51) {
          const land = (clampedH - 0.51) / 0.49;
          er = 42 + land * 102;
          eg = 112 + land * 48;
          eb = 54 + land * 34;
        } else {
          const depth = clampedH / 0.51;
          er = 12 + depth * 26;
          eg = 54 + depth * 76;
          eb = 126 + depth * 82;
        }
        const cw = Math.min(0.82, cloud);
        cImg.data[idx] = Math.min(250, Math.round(er * (1 - cw) + 245 * cw));
        cImg.data[idx + 1] = Math.min(250, Math.round(eg * (1 - cw) + 248 * cw));
        cImg.data[idx + 2] = Math.min(255, Math.round(eb * (1 - cw) + 255 * cw));
      } else if (type === 'moon') {
        const shade = 92 + clampedH * 130;
        cImg.data[idx] = Math.round(shade);
        cImg.data[idx + 1] = Math.round(shade * 1.01);
        cImg.data[idx + 2] = Math.round(shade * 1.04);
      } else if (type === 'jupiter') {
        const latNorm = y / h;
        const swirl = (fine - 0.5) * 0.08 + Math.sin(ang * 3) * 0.015;
        const band = Math.sin((latNorm + swirl) * 28);
        const spotDist = Math.hypot((x / w - 0.62) * 2.2, (latNorm - 0.6) * 5.0);
        if (spotDist < 0.18) {
          cImg.data[idx] = 204;
          cImg.data[idx + 1] = 88;
          cImg.data[idx + 2] = 52;
        } else {
          cImg.data[idx] = Math.min(245, Math.round(188 + band * 38));
          cImg.data[idx + 1] = Math.min(230, Math.round(146 + band * 44));
          cImg.data[idx + 2] = Math.min(205, Math.round(108 + band * 40));
        }
      } else if (type === 'venus') {
        const latNorm = y / h;
        const swirl = (fine - 0.5) * 0.1 + Math.sin(ang * 2) * 0.02;
        const band = Math.sin((latNorm + swirl) * 14);
        cImg.data[idx] = Math.min(248, Math.round(212 + band * 24));
        cImg.data[idx + 1] = Math.min(220, Math.round(172 + band * 26));
        cImg.data[idx + 2] = Math.min(165, Math.round(106 + band * 24));
      } else if (type === 'neptune') {
        const latNorm = y / h;
        const swirl = (fine - 0.5) * 0.06 + Math.sin(ang * 2) * 0.014;
        const band = Math.sin((latNorm + swirl) * 20);
        const stormDist = Math.hypot((x / w - 0.56) * 2.4, (latNorm - 0.58) * 5.2);
        if (stormDist < 0.16) {
          cImg.data[idx] = 24;
          cImg.data[idx + 1] = 56;
          cImg.data[idx + 2] = 148;
        } else {
          cImg.data[idx] = Math.max(18, Math.min(140, Math.round(42 + band * 22 + fine * 20)));
          cImg.data[idx + 1] = Math.max(58, Math.min(198, Math.round(112 + band * 28 + fine * 24)));
          cImg.data[idx + 2] = Math.max(155, Math.min(252, Math.round(218 + band * 20 + fine * 14)));
        }
      } else {
        // High-contrast Mars rust ochre + Syrtis dark volcanic basalt plains
        if (polar > 0.62) {
          cImg.data[idx] = 236;
          cImg.data[idx + 1] = 210;
          cImg.data[idx + 2] = 192;
        } else if (type === 'neptune') {
        const latNorm = y / h;
        const swirl = (fine - 0.5) * 0.06 + Math.sin(ang * 2) * 0.014;
        const band = Math.sin((latNorm + swirl) * 20);
        const stormDist = Math.hypot((x / w - 0.56) * 2.4, (latNorm - 0.58) * 5.2);
        if (stormDist < 0.16) {
          cImg.data[idx] = 24;
          cImg.data[idx + 1] = 56;
          cImg.data[idx + 2] = 148;
        } else {
          cImg.data[idx] = Math.max(18, Math.min(140, Math.round(42 + band * 22 + fine * 20)));
          cImg.data[idx + 1] = Math.max(58, Math.min(198, Math.round(112 + band * 28 + fine * 24)));
          cImg.data[idx + 2] = Math.max(155, Math.min(252, Math.round(218 + band * 20 + fine * 14)));
        }
      } else {
          const darkBasalt = Math.max(0, 0.48 - clampedH) * 1.65;
          const r = 206 * clampedH + 58 * (1 - clampedH) - darkBasalt * 42 + Math.cos(lat) * 26;
          const g = 94 * clampedH + 26 * (1 - clampedH) - darkBasalt * 18;
          const b = 42 * clampedH + 18 * (1 - clampedH);
          cImg.data[idx] = Math.max(18, Math.min(246, Math.round(r)));
          cImg.data[idx + 1] = Math.max(12, Math.min(170, Math.round(g)));
          cImg.data[idx + 2] = Math.max(10, Math.min(120, Math.round(b)));
        }
      }
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(clampedH * 255);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const mapTex = new THREE.CanvasTexture(colorCanvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.wrapS = THREE.RepeatWrapping;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;

  planetTexCache[type] = { map: mapTex, bumpMap: bumpTex };
  return planetTexCache[type];
}

function getSolarPanelTexture() {
  if (solarTexCache) return solarTexCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f2347';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  solarTexCache = new THREE.CanvasTexture(c);
  solarTexCache.colorSpace = THREE.SRGBColorSpace;
  return solarTexCache;
}

export function getGlowTexture() {
  if (glowTexCache) return glowTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,214,150,0.75)');
  grad.addColorStop(0.55, 'rgba(235,130,55,0.22)');
  grad.addColorStop(1, 'rgba(235,130,55,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  glowTexCache = new THREE.CanvasTexture(canvas);
  return glowTexCache;
}

export function createAtmosphereMesh(radius, colorHex = 0xff9b54) {
  const geo = new THREE.SphereGeometry(radius * 1.075, 48, 32);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunDir: { value: new THREE.Vector3(0.55, 0.65, 0.42).normalize() },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vObjNormal;
      void main() {
        vObjNormal = normalize(normal);
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vObjNormal;
      void main() {
        float viewDot = max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
        float fresnel = pow(1.0 - viewDot, 3.8);
        float sunSide = smoothstep(-0.35, 0.78, dot(normalize(vObjNormal), uSunDir));
        vec3 hotEdge = mix(uColor, vec3(1.0, 0.92, 0.8), pow(sunSide, 2.0) * 0.65);
        float alpha = fresnel * (0.14 + 0.92 * sunSide);
        gl_FragColor = vec4(hotEdge, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Silliq so'nib boradigan oltin orbital halqa (sun'iy yo'ldosh yonida eng yorqin).
 */
export function createFadingOrbitRing(radius = 2.8, colorHex = 0xfba94c) {
  const geo = new THREE.TorusGeometry(radius, 0.012, 8, 160);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSatAngle: { value: 0.35 },
    },
    vertexShader: `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uSatAngle;
      varying vec3 vLocal;
      void main() {
        float ang = atan(vLocal.y, vLocal.x);
        float diff = abs(mod(ang - uSatAngle + 3.14159265, 6.2831853) - 3.14159265);
        float fade = smoothstep(3.14, 0.0, diff);
        float alpha = 0.22 + 0.78 * pow(fade, 1.5);
        gl_FragColor = vec4(uColor * (0.8 + 0.55 * fade), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Kosmik fon uchun yengil Somon yo'li tumanligi va uzoq sayyora ufq yoyi.
 */
export function createNebulaBackdrop() {
  const g = new THREE.Group();

  const nebCanvas = document.createElement('canvas');
  nebCanvas.width = 256;
  nebCanvas.height = 256;
  const ctx = nebCanvas.getContext('2d');
  // Keep gradient radius strictly inside 256x256 bounds so zero square edge artifacts appear
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 104);
  grad.addColorStop(0, 'rgba(255, 204, 145, 0.28)');
  grad.addColorStop(0.45, 'rgba(186, 120, 72, 0.1)');
  grad.addColorStop(1, 'rgba(5, 7, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const nebTex = new THREE.CanvasTexture(nebCanvas);
  nebTex.colorSpace = THREE.SRGBColorSpace;

  const nebula = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nebTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  nebula.position.set(5.4, 3.8, -12);
  nebula.scale.set(9.5, 6.5, 1);
  nebula.material.rotation = 0.42;
  g.add(nebula);

  return g;
}

/**
 * Polga tushuvchi vertikal yumshoq chiroq izi (mayatnik va sharcha osti akslari uchun).
 */
export function createFloorReflectionStreak(colorHex = 0xf59e0b, scaleX = 0.95, scaleZ = 2.6) {
  const mat = new THREE.MeshBasicMaterial({
    map: getGlowTexture(),
    color: colorHex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(scaleX, scaleZ), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Kosmik fon: har xil rangdagi yulduzlar va Somon yo'li tasmasiga o'xshash yorug'lik.
 */
export function createStarfield(count = 650, radius = 40) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const isBand = i < count * 0.35;
    const phi = isBand ? Math.PI / 2 + (Math.random() - 0.5) * 0.35 : Math.acos(2 * Math.random() - 1);
    const r = radius * (0.65 + Math.random() * 0.35);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) + Math.sin(theta) * 4;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = Math.random();
    if (tint < 0.25) c.setHex(0xffd7b0);
    else if (tint < 0.55) c.setHex(0xbae6fd);
    else c.setHex(0xf8fafc);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.13,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

/**
 * Realistik aks beruvchi studiya poli + yumshoq pol nuri.
 */
export function createStudioFloor(y = -2.1) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 18),
    new THREE.MeshStandardMaterial({
      color: 0x0a0e16,
      metalness: 0.86,
      roughness: 0.16,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = y;
  group.add(floor);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 7),
    new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = y + 0.003;
  group.add(pool);

  const grid = new THREE.GridHelper(20, 24, 0x334155, 0x161f30);
  grid.position.y = y + 0.006;
  grid.material.transparent = true;
  grid.material.opacity = 0.14;
  group.add(grid);

  return group;
}

/**
 * 3D hajmli yorqin vektor strelkasi (ingichka chiziq o'rniga real 3D silindr + konus).
 */
export function createVector3D(dirVec, length = 1.0, colorHex = 0xf59e0b, thickness = 0.032) {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.22,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, 1, 12), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(thickness * 2.6, 0.22, 14), mat);
  const tipGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: colorHex,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.55,
    })
  );
  tipGlow.scale.set(0.38, 0.38, 1);
  root.add(shaft, head, tipGlow);

  const up = new THREE.Vector3(0, 1, 0);
  const dir = dirVec.clone().normalize();
  root.quaternion.setFromUnitVectors(up, dir);

  const setLength = (len) => {
    const safeLen = Math.max(0.28, len);
    const shaftLen = Math.max(0.08, safeLen - 0.2);
    shaft.scale.set(1, shaftLen, 1);
    shaft.position.y = shaftLen * 0.5;
    head.position.y = shaftLen + 0.1;
    tipGlow.position.y = shaftLen + 0.14;
  };
  setLength(length);

  return {
    group: root,
    setLength,
    setDirection(nextDir) {
      root.quaternion.setFromUnitVectors(up, nextDir.clone().normalize());
    },
  };
}

/**
 * Kalibrlangan latun laboratoriya toshi (dinamika, richag va prujina uchun).
 */
export function createBrassWeight(radius = 0.34, height = 0.46) {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xe09f5a, metalness: 0.88, roughness: 0.18 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius, height, 28), brass);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, height * 0.14, 28), brass);
  rim.position.y = height * 0.43;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.26, 16, 12), silver);
  knob.position.y = height * 0.58;
  g.add(body, rim, knob);
  return g;
}

/**
 * G'ildirakli realistik dinamika aravachasi (Nyuton qonunlari va to'qnashuv uchun).
 */
export function createLabCart(accentHex = 0x38bdf8) {
  const cart = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.24 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.22,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.72), chassisMat);
  body.position.y = 0.28;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.75), accentMat);
  stripe.position.y = 0.34;
  const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 14), accentMat);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0.64, 0.28, 0);
  cart.add(body, stripe, bumper);

  const wheelPositions = [
    [-0.38, 0.11, 0.38],
    [0.38, 0.11, 0.38],
    [-0.38, 0.11, -0.38],
    [0.38, 0.11, -0.38],
  ];
  wheelPositions.forEach(([x, y, z]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, y, z);
    cart.add(w);
  });

  return cart;
}

/**
 * Graduirovka chizg'ichi (relslar va o'lchov shkalalari uchun).
 */
export function createRulerBar(length = 6.2, ticks = 12, colorHex = 0x94a3b8) {
  const g = new THREE.Group();
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(length, 0.06, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 })
  );
  g.add(rail);

  const pts = [];
  for (let i = 0; i <= ticks; i += 1) {
    const x = -length * 0.46 + (length * 0.92 * i) / ticks;
    const h = i % 2 === 0 ? 0.09 : 0.05;
    pts.push(new THREE.Vector3(x, 0.032, -0.06), new THREE.Vector3(x, 0.032, -0.06 + h));
  }
  const tickGeo = new THREE.BufferGeometry().setFromPoints(pts);
  g.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75 })));
  return g;
}

/**
 * Detallashgan oltin folgali va quyosh panelli sun'iy yo'ldosh modeli.
 */
export function createSatelliteModel() {
  const sat = new THREE.Group();

  const goldFoil = new THREE.MeshStandardMaterial({
    color: 0xd99052,
    metalness: 0.88,
    roughness: 0.24,
  });
  const silverMetal = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.18,
  });

  // Main bus + octagonal ring
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 12), goldFoil);
  body.rotation.z = Math.PI / 2;
  sat.add(body);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 12), silverMetal);
  collar.rotation.z = Math.PI / 2;
  collar.position.x = 0.08;
  sat.add(collar);

  // Dish antenna at front
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 16, 1, true), silverMetal);
  dish.rotation.z = -Math.PI / 2;
  dish.position.x = 0.22;
  sat.add(dish);

  // Solar panel wings with grid cell texture
  const panelMat = new THREE.MeshStandardMaterial({
    map: getSolarPanelTexture(),
    metalness: 0.55,
    roughness: 0.25,
  });
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 8), silverMetal);
  strut.rotation.x = Math.PI / 2;
  sat.add(strut);

  const wingGeo = new THREE.BoxGeometry(0.22, 0.014, 0.46);
  const w1 = new THREE.Mesh(wingGeo, panelMat);
  w1.position.z = 0.34;
  const w2 = new THREE.Mesh(wingGeo, panelMat);
  w2.position.z = -0.34;
  sat.add(w1, w2);

  // Warm thruster glow at rear
  const thrusterGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: 0xffa94d,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.95,
    })
  );
  thrusterGlow.scale.set(0.55, 0.55, 1);
  thrusterGlow.position.x = -0.22;
  sat.add(thrusterGlow);

  return sat;
}

export function createSpringGeometry(coils = 10, radius = 0.22, height = 2.0, segments = 90) {
  const pts = [];
  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const angle = u * coils * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, -u * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments, 0.028, 6, false);
}

export function projectToScreen(pos3, camera, width, height) {
  const v = pos3.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * width,
    y: (-v.y * 0.5 + 0.5) * height,
    visible: v.z < 1,
  };
}

export function createNasaPlanet(planetKind = 'mars', targetRadius = 1.65) {
  const pivot = new THREE.Group();
  const tex = getPlanetTextures(planetKind);
  const placeholder = new THREE.Mesh(
    new THREE.SphereGeometry(targetRadius, 56, 36),
    new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: planetKind === 'mars' || planetKind === 'moon' ? 0.055 : 0.03,
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  pivot.add(placeholder);

  const modelUrl = NASA_MODEL_URLS[planetKind];
  if (modelUrl && typeof window !== 'undefined' && typeof fetch !== 'undefined') {
    if (!nasaModelPromises[planetKind]) {
      if (!gltfLoaderInstance) gltfLoaderInstance = new GLTFLoader();
      nasaModelPromises[planetKind] = new Promise((resolve) => {
        gltfLoaderInstance.load(
          modelUrl,
          (gltf) => {
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const maxDim = Math.max(size.x, size.y, size.z) || 1000;
            root.userData.unitRadius = maxDim * 0.5;
            root.userData.centerOffset = center;
            root.traverse((obj) => {
              if (obj.isMesh) {
                obj.userData.sharedAsset = true;
                if (obj.material) {
                  obj.material.needsUpdate = true;
                }
              }
            });
            nasaModelCache[planetKind] = root;
            resolve(root);
          },
          undefined,
          () => resolve(null)
        );
      });
    }

    const mountClone = (cachedRoot) => {
      if (!cachedRoot || !pivot.parent) return;
      const clone = cachedRoot.clone(true);
      const scale = targetRadius / Math.max(0.001, cachedRoot.userData.unitRadius || 500);
      clone.scale.setScalar(scale);
      const c = cachedRoot.userData.centerOffset;
      if (c) clone.position.set(-c.x * scale, -c.y * scale, -c.z * scale);
      if (placeholder.parent === pivot) {
        pivot.remove(placeholder);
        placeholder.geometry.dispose();
        placeholder.material.dispose();
      }
      pivot.add(clone);
    };

    if (nasaModelCache[planetKind]) {
      // Mount immediately next tick after caller adds pivot to group, or right away if needed
      Promise.resolve().then(() => mountClone(nasaModelCache[planetKind]));
    } else {
      nasaModelPromises[planetKind].then((loaded) => mountClone(loaded));
    }
  }

  return pivot;
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.userData?.sharedAsset) return;
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}
