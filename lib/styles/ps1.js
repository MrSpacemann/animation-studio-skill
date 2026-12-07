// ps1.js: the PlayStation-1 low-poly look as code (style card: styles/ps1/STYLE.md).
//
// The look is six numeric rules, taken from the owner's reference (visualizemy_, Nov 2026):
//   1. low poly: about 300 triangles a character, flat shading          → lowpoly geometry helpers below
//   2. 64-pixel textures painted by code, no smoothing                  → paintTexture()
//   3. a tiny picture (270×480 for 9:16), scaled up with no smoothing   → createPs1Renderer({ internal })
//   4. vertices snapped to a coarse screen grid ("the wobble")          → ps1Material({ snap })
//   5. colour quantised to 15-bit and ordered-dithered                  → the output pass
//   6. textures mapped without perspective correction (affine warp)     → ps1Material({ affine: true })
// Everything is deterministic: no clock, no Math.random (use rng from /lib/film.js).
import * as THREE from 'three';

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// The vertex-snap grid every ps1Material uses by default: half the picture of the last createPs1Renderer (so 9:16 and
// 16:9 both snap to 2-pixel steps). Shared object: materials made before the renderer follow it too.
const DEFAULT_SNAP = new THREE.Vector2(135, 240);

/**
 * A renderer that draws the scene at a small internal size, then quantises and dithers it into the canvas, which the
 * page shows scaled up with `image-rendering: pixelated` (set here). One canvas, one draw call for the output pass.
 *   canvas: the <canvas>; width/height: the film's output size; internal: [w, h] picture size (default output / 4)
 *   colorBits: bits per channel after quantising (5 = the PS1's 15-bit colour); dither: ordered 4×4 Bayer on/off
 *   ditherStrength: how far the dither pushes a colour, in quantisation steps (1 = classic)
 */
export function createPs1Renderer({ canvas, width, height, internal, colorBits = 5, dither = true, ditherStrength = 1 }) {
  const [iw, ih] = internal ?? [Math.round(width / 4), Math.round(height / 4)];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(iw, ih, false);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.imageRendering = 'pixelated';
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // The scene renders into a linear half-float target; the output pass converts to sRGB, dithers and quantises.
  const target = new THREE.WebGLRenderTarget(iw, ih, {
    type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true,
  });
  const bayer = new THREE.DataTexture(new Uint8Array(BAYER4.map((v) => Math.round((v / 16) * 255))), 4, 4, THREE.RedFormat);
  bayer.magFilter = bayer.minFilter = THREE.NearestFilter;
  bayer.wrapS = bayer.wrapT = THREE.RepeatWrapping;
  bayer.needsUpdate = true;

  const post = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: target.texture }, tBayer: { value: bayer },
      uLevels: { value: 2 ** colorBits - 1 }, uDither: { value: dither ? ditherStrength : 0 }, uSize: { value: new THREE.Vector2(iw, ih) },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tScene; uniform sampler2D tBayer; uniform float uLevels; uniform float uDither; uniform vec2 uSize;
      varying vec2 vUv;
      vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec3 c = toSRGB(texture2D(tScene, vUv).rgb);
        float b = texture2D(tBayer, gl_FragCoord.xy / 4.0).r - 0.5;   // -0.5..0.5, repeating every 4 px
        c = c + b * uDither / uLevels;
        c = floor(c * uLevels + 0.5) / uLevels;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  DEFAULT_SNAP.set(iw / 2, ih / 2);
  return {
    renderer, internal: [iw, ih], snapGrid: DEFAULT_SNAP,
    render(scene, camera) {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCam);
    },
  };
}

/**
 * A Lambert material with the PS1 vertex wobble (positions snapped to a coarse screen grid) and affine texture mapping.
 *   snap: a Vector2 grid in clip-space half-units (default: the renderer's picture halved, i.e. 2-pixel steps); (0,0) = off
 *   affine: map textures without perspective correction (warps on big, close polygons, the PS1 way)
 * Other options go to MeshLambertMaterial (color, map, vertexColors, emissive, side...). flatShading defaults to true.
 */
export function ps1Material({ snap, affine = true, flatShading = true, ...opts } = {}) {
  const m = new THREE.MeshLambertMaterial({ flatShading, ...opts });
  const grid = snap ?? DEFAULT_SNAP;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uSnap = { value: grid };
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `uniform vec2 uSnap;\n${affine ? 'varying vec3 vAffineUv;\n' : ''}void main() {`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        if (uSnap.x > 0.0) {
          vec4 snapped = gl_Position;
          snapped.xyz /= snapped.w;
          snapped.xy = floor(snapped.xy * uSnap + 0.5) / uSnap;
          snapped.xyz *= snapped.w;
          gl_Position = snapped;
        }
        ${affine ? '#ifdef USE_MAP\n vAffineUv = vec3(vMapUv * gl_Position.w, gl_Position.w);\n#endif' : ''}`);
    if (affine) {
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying vec3 vAffineUv;\nvoid main() {')
        .replace('#include <map_fragment>', `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D(map, vAffineUv.xy / vAffineUv.z);
          diffuseColor *= sampledDiffuseColor;
        #endif`);
    }
  };
  m.customProgramCacheKey = () => `ps1-${affine}`;
  return m;
}

/**
 * A small texture painted by code, sampled with no smoothing (64×64 by default).
 * paint(ctx, size, rand) draws with the 2D canvas API; rand is a seeded generator for speckles and wear.
 */
export function paintTexture(paint, { size = 64, seed = 1, rand } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paint(ctx, size, rand ?? seededRand(seed));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function seededRand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Low-poly primitives with a visible facet budget. Counts are triangles. */
export const lowpoly = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), // 12 tris
  sphere: (r, segments = 6, rings = 4) => new THREE.SphereGeometry(r, segments, rings), // ~2·seg·(rings-1)
  cylinder: (rTop, rBottom, h, segments = 6) => new THREE.CylinderGeometry(rTop, rBottom, h, segments, 1), // 4·seg
  cone: (r, h, segments = 5) => new THREE.ConeGeometry(r, h, segments, 1), // 2·seg
  ico: (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail), // 20 at detail 0
};

/** Triangles in an object tree (to hold the budget: about 300 a character). */
export function triangleCount(root) {
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    n += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return n;
}

/** A flat dark disc under a character: the PS1 did not have real shadows. */
export function blobShadow(radius = 0.5, opacity = 0.35) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 8),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  return m;
}
