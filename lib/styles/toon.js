// toon.js: the 3D cartoon look as code (style card: styles/toon/STYLE.md).
//
// The look (owner's reference: animationmenu "What if Elon Musk took the AI race to space?", Nov 2026, and the
// "Explainer 3D" / "Lego" items of tonistelk's 10 styles): toy-like 3D with 2–3 tone cel shading (gradientMap with
// nearest filtering), dark ink outlines (inverted hull), soft grounding shadows, a warm key light and a cool fill,
// saturated but harmonious colour, a simple round-headed character with big readable poses.
// Everything is deterministic: no clock, no Math.random.
import * as THREE from 'three';

/** A renderer set up for cartoon colour: sRGB out, Neutral tone mapping (keeps palette colours true), soft shadows. */
export function createToonRenderer({ canvas, width, height, exposure = 1 }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft since r182
  return renderer;
}

const gradientCache = new Map();
/** A gradient map with `steps` flat bands (2 = hard cartoon, 3 = classic cel, 4 = softer). */
export function toonGradient(steps = 3) {
  if (gradientCache.has(steps)) return gradientCache.get(steps);
  const data = new Uint8Array(steps);
  for (let i = 0; i < steps; i++) data[i] = Math.round((i / (steps - 1)) * 255 * 0.85 + 255 * 0.15 * (i > 0 ? 1 : 0.6));
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradientCache.set(steps, tex);
  return tex;
}

/** A cel-shaded material. color: any three.js colour (hex strings are sRGB). */
export function toonMaterial(color, { steps = 3, ...opts } = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(steps), ...opts });
}

/**
 * Ink outline by the inverted-hull method: a back-face copy of the mesh pushed out along its normals.
 * thickness is in world units (0.02–0.04 for a 1.7-unit character); colour is a warm near-black by default.
 */
export function addOutline(mesh, { thickness = 0.025, color = '#2a1d1a' } = {}) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uThick = { value: thickness };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uThick;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uThick;');
  };
  m.customProgramCacheKey = () => `outline-${thickness}`;
  const hull = new THREE.Mesh(mesh.geometry, m);
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.name = 'outline';
  mesh.add(hull);
  return hull;
}

/** Adds outlines to every mesh under root (skips meshes named "nooutline" and existing outlines). */
export function outlineAll(root, opts) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && o.name !== 'outline' && o.name !== 'nooutline') meshes.push(o); });
  for (const m of meshes) addOutline(m, opts);
}

/** Warm key (casting soft shadows), cool fill from the sky, a rim from behind. Returns the lights. */
export function threePointLights(scene, { key = '#fff1dc', fill = '#9fb6ff', rim = '#ffd7a8', keyIntensity = 2.6, target = [0, 1, 0] } = {}) {
  const k = new THREE.DirectionalLight(key, keyIntensity);
  k.position.set(-4, 7, 5);
  k.target.position.set(...target);
  k.castShadow = true;
  k.shadow.mapSize.set(2048, 2048);
  k.shadow.bias = -0.0001;
  k.shadow.normalBias = 0.02;
  k.shadow.radius = 6;
  Object.assign(k.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  const f = new THREE.HemisphereLight(fill, '#6b5a4a', 1.1);
  const r = new THREE.DirectionalLight(rim, 1.4);
  r.position.set(3, 4, -6);
  scene.add(k, k.target, f, r);
  return { key: k, fill: f, rim: r };
}

/** A soft round shadow under a character or object (a cheap, always-clean grounding). */
export function softShadow(radius = 0.7, opacity = 0.28) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(0,0,0,${opacity})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.005;
  m.name = 'nooutline';
  return m;
}

/**
 * A simple cartoon character: a big round head, a bean body, stick arms and legs on pivots, eyes with highlights.
 * Returns { root, head, body, arms: [left, right], legs: [left, right], eyes, pupils, mouth, pose(name, k) }.
 * Units: about 1.7 tall. Colours are sRGB hex strings. Every part casts a shadow; call outlineAll(root) after.
 */
export function makeCharacter({ skin = '#f2d0b0', shirt = '#2f6fb5', trousers = '#2b2f3a', shoes = '#1f1a17', hair = null, headScale = 1 } = {}) {
  const root = new THREE.Group();
  const mat = (c) => toonMaterial(c);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 16), mat(shirt));
  body.position.y = 0.78;
  root.add(body);
  const head = new THREE.Group();
  head.position.y = 1.32;
  root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3 * headScale, 32, 24), mat(skin));
  head.add(skull);
  if (hair) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.31 * headScale, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), mat(hair));
    cap.rotation.x = -0.25;
    head.add(cap);
  }
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075 * headScale, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    eye.position.set(s * 0.1 * headScale, 0.04 * headScale, 0.26 * headScale);
    eye.scale.set(1, 1.15, 0.6);
    eye.name = 'nooutline';
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042 * headScale, 12, 10), new THREE.MeshBasicMaterial({ color: '#1b1512' }));
    pupil.position.set(0, -0.005, 0.05);
    pupil.name = 'nooutline';
    eye.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014 * headScale, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    glint.position.set(0.016, 0.02, 0.04);
    glint.name = 'nooutline';
    pupil.add(glint);
    eyes.push(eye);
    pupils.push(pupil);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06 * headScale, 0.012 * headScale, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: '#5a2a22' }));
  mouth.position.set(0, -0.1 * headScale, 0.275 * headScale);
  mouth.rotation.z = Math.PI;
  mouth.name = 'nooutline';
  head.add(mouth);
  const limb = (len, color) => {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, len, 4, 10), mat(color));
    m.position.y = -len / 2 - 0.04;
    pivot.add(m);
    return pivot;
  };
  const arms = [-1, 1].map((s) => { const a = limb(0.42, shirt); a.position.set(s * 0.29, 1.0, 0); a.rotation.z = s * 0.12; root.add(a); return a; });
  const hands = arms.map((a) => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat(skin)); h.position.y = -0.52; a.add(h); return h; });
  const legs = [-1, 1].map((s) => { const l = limb(0.36, trousers); l.position.set(s * 0.11, 0.5, 0); root.add(l); return l; });
  for (const l of legs) { const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.2), mat(shoes)); shoe.position.set(0, -0.46, 0.04); l.add(shoe); }
  root.traverse((o) => { if (o.isMesh && o.name !== 'nooutline') { o.castShadow = true; o.receiveShadow = true; } });
  return { root, head, body, arms, hands, legs, eyes, pupils, mouth };
}
