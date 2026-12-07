// manual.js: the product-manual line drawing as code (style card: styles/manual/STYLE.md).
//
// The look (made for an example launch trailer, 2 Dec 2026): an exploded product drawing filmed
// with a real camera. Flat two-tone fills lit from the upper left, black ink outlines and creases, see-through glass
// drawn as an outline, one accent colour for the one thing that matters, printed labels, dashed assembly guides.
//
// The colour rules this file enforces, each learned from a bug:
//   - flat fills are a ShaderMaterial without colour conversion, so they take the raw sRGB numbers (exact out);
//   - ink lines and outlines are built-in materials that convert to sRGB on output, so they take a managed colour
//     (raw numbers there rendered ink #111111 as #494949 and the whole film looked washed out);
//   - glass draws its outline AFTER the glass (otherwise the black outline shows through as grey smoke), with a faint
//     tint (≈ 0.1), so the fill inside keeps its own colour.
// Everything is deterministic: no clock, no Math.random.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ease, progress } from '../film.js';

/** The look's neutral colours (the accent is the film's own choice). Declare the ones the film uses in defineFilm({ palette }). */
export const MANUAL_PALETTE = Object.freeze({ ground: '#D9DAD5', light: '#F4F4F1', shade: '#C3C4BE', ink: '#111111', paper: '#FBFBF8', greyShade: '#A9AAA4' });

/** sRGB hex → a THREE.Color holding those exact numbers (for the flat ShaderMaterial, which writes colours as is). */
export function raw(hex) {
  const c = new THREE.Color();
  c.setRGB(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
  return c;
}

/**
 * The colour a fill shows through the kit's glass (tint blended over it at `opacity`, as the framebuffer does): declare
 * it in the palette (e.g. accentInGlass: throughGlass(ACCENT)), so check.mjs knows it is meant.
 */
export function throughGlass(hex, { opacity = 0.1, tint = '#E9F2F3' } = {}) {
  const c = (h, i) => parseInt(h.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(c(tint, i) * opacity + c(hex, i) * (1 - opacity)).toString(16).padStart(2, '0')).join('');
}

/** A renderer for the look: sRGB out, no tone mapping, the ground as the clear colour, pixel ratio 1. */
export function createManualRenderer({ canvas, width, height, ground = MANUAL_PALETTE.ground }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(new THREE.Color(ground)); // a managed colour: the clear colour is converted on output
  return renderer;
}

/**
 * The drawing kit for one film. `width`/`height` are the picture's size (line widths are in pixels at that size).
 *   const M = createManual({ width: W, height: H });
 *   const box = M.part(new RoundedBoxGeometry(3, 1.6, 2, 4, 0.16), M.flat(M.P.light, M.P.shade), { hull: 0.014 });
 */
export function createManual({ width, height, light = [-0.55, 0.75, 0.45], palette = MANUAL_PALETTE } = {}) {
  const P = { ...MANUAL_PALETTE, ...palette };
  const LIGHT = new THREE.Vector3(...light).normalize();
  const lineMats = [];

  /** Flat two-tone fill: `lit` where the face turns to the light, `shade` elsewhere; exact sRGB out. */
  function flat(lit, shade = P.shade, { cut = 0.18, opacity = 1 } = {}) {
    return new THREE.ShaderMaterial({
      uniforms: { uLight: { value: raw(lit) }, uShade: { value: raw(shade) }, uDir: { value: LIGHT }, uCut: { value: cut }, uOpacity: { value: opacity } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uLight; uniform vec3 uShade; uniform vec3 uDir; uniform float uCut; uniform float uOpacity; varying vec3 vN; void main(){ float d = dot(normalize(vN), uDir); gl_FragColor = vec4(d > uCut ? uLight : uShade, uOpacity); }',
      transparent: opacity < 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
  }

  /** Ink lines `px` wide (3 for outlines and creases, 1.6 for inner detail); dashed for assembly guides. */
  function inkLine(px = 3, { opacity = 1, dashed = false, color = P.ink } = {}) {
    const m = new LineMaterial({ color: new THREE.Color(color), linewidth: px, transparent: opacity < 1, opacity, dashed, dashSize: 0.12, gapSize: 0.09 });
    m.resolution.set(width, height);
    lineMats.push(m);
    return m;
  }
  const INK = inkLine(3), INK_FINE = inkLine(1.6);

  /**
   * A drawn part: the mesh, its creases in ink (edges sharper than `edges` degrees), and for round parts an outline
   * (`hull`: how far the outline shell stands out, in scene units; about 0.01 for a part 1–3 units big).
   * clearGlass: the part is see-through; its outline is drawn after it so only the rim shows.
   */
  function part(geo, material, { edges = 28, ink = INK, hull = 0, clearGlass = false, creases = true } = {}) {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(geo, material);
    g.add(mesh);
    if (creases) g.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, edges)), ink));
    if (hull) {
      const hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.ink), side: THREE.BackSide, transparent: clearGlass });
      hm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(normal) * ${hull.toFixed(4)};`); };
      // three.js keys compiled shaders on onBeforeCompile's source text, the same for every part: without this key all
      // shells share the first width compiled
      hm.customProgramCacheKey = () => `manual-hull-${hull.toFixed(4)}`;
      const h = new THREE.Mesh(geo, hm);
      if (clearGlass) h.renderOrder = 2;
      g.add(h);
    }
    g.userData.mesh = mesh;
    return g;
  }

  /** See-through glass: an outline and a faint tint, so what is inside keeps its own colour. */
  const glass = ({ opacity = 0.1, tint = '#E9F2F3', shade = '#D3DEE0' } = {}) => flat(tint, shade, { opacity });

  /** A canvas texture with centred lines of text (call again after fonts load: setup() → await document.fonts). */
  function textTexture(lines, { w = 512, h = 128, size = 64, color = P.ink, bg = P.paper, font = '"IBM Plex Mono"', weight = 700 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.fillStyle = color; x.font = `${weight} ${size}px ${font}`; x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, Math.max(8, (w - x.measureText(l).width) / 2), h / 2 + (i - (lines.length - 1) / 2) * size * 1.4));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  }

  /**
   * Text printed round a cylinder (a lid, a cup, a can): a slightly larger open cylinder segment with the text
   * texture. `facing` is the angle the camera sees it from (0 = +z); the canvas follows the arc's aspect, so letters
   * keep their shape. Returns { mesh, refresh() } (refresh after fonts load).
   */
  function curvedLabel(text, { radius, height: hgt, arc = 1.6, facing = 0, size = 0.6, color = P.ink, bg = null, radiusBottom } = {}) {
    const rb = radiusBottom ?? radius;
    const geo = new THREE.CylinderGeometry(radius + 0.003, rb + 0.003, hgt, 32, 1, true, facing - arc / 2, arc);
    const aspect = (arc * (radius + rb) / 2) / hgt;
    const h = 256, w = Math.min(4096, Math.round(h * aspect));
    const make = () => textTexture([text], { w, h, size: Math.round(h * size), color, bg });
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: make(), transparent: true }));
    return { mesh, refresh() { mesh.material.map = make(); } };
  }

  return { P, LIGHT, flat, inkLine, INK, INK_FINE, part, glass, textTexture, curvedLabel, lineMats };
}

/** Camera position for looking at `target` from direction `dir` at distance `dist`: returns [position, target]. */
export const aim = (target, dir, dist) => [target.clone().addScaledVector(dir.clone().normalize(), dist), target.clone()];

/**
 * Moves the camera along keys [[t, position, target, ease?], ...] (ease names from /lib/film.js; the ease of a key
 * shapes the move that ends at it; default power2InOut). Plan moves to start on the frame a caption changes and land
 * within about 1 s, then drift (sineInOut) until the next one.
 */
export function cameraPath(camera, t, keys) {
  const set = (p, q) => { camera.position.copy(p); camera.lookAt(q); };
  if (t <= keys[0][0]) return set(keys[0][1], keys[0][2]);
  for (let i = 1; i < keys.length; i++) {
    if (t > keys[i][0]) continue;
    const [t0, p0, q0] = keys[i - 1];
    const [t1, p1, q1, e] = keys[i];
    const k = ease[e ?? 'power2InOut'](progress(t, t0, t1));
    return set(p0.clone().lerp(p1, k), q0.clone().lerp(q1, k));
  }
  const last = keys[keys.length - 1];
  return set(last[1], last[2]);
}

/**
 * Exploded assembly: each { obj, off: Vector3, at: s, noGuide? } waits at home + off and moves home along that axis
 * over `dur` s from `at` (power3Out, no overshoot), with a dashed guide while it travels. Keep `off` short (about 300 px
 * on screen) and every waiting part inside the drawing zone. Returns update(t).
 */
export function assembly(scene, parts, guideMaterial, { dur = 0.6 } = {}) {
  for (const p of parts) p.home = p.obj.position.clone();
  const guides = parts.map(() => {
    const g = new LineSegmentsGeometry();
    g.setPositions([0, 0, 0, 0, 0, 0]);
    const l = new LineSegments2(g, guideMaterial);
    l.computeLineDistances();
    scene.add(l);
    return l;
  });
  return function update(t) {
    parts.forEach((p, i) => {
      const k = ease.power3Out(progress(t, p.at, p.at + dur));
      p.obj.position.copy(p.home).addScaledVector(p.off, 1 - k);
      const gl = guides[i];
      gl.visible = !p.noGuide && p.obj.visible !== false && k > 0.02 && k < 0.999;
      if (gl.visible) {
        const a = p.home.clone().add(p.off), b = p.obj.position;
        gl.geometry.setPositions([a.x, a.y, a.z, b.x, b.y, b.z]);
        gl.computeLineDistances();
      }
    });
  };
}
