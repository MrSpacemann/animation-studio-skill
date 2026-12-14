// Rigged 3D characters (a Mixamo FBX, or a GLB) for three.js films: loaded once in setup(), posed from t in draw(t).
//
//   const guy = await loadCharacter('/character.fbx', { height: 1.85 });  // in setup()
//   scene.add(guy.root);
//   guy.pose(t);               // in draw(t): the file's first move, from 0 s, looping
//   guy.pose(t, 'Talking');    // a named move, when the file holds several (guy.moves lists them)
//
// Mixamo download settings: Format "FBX Binary (.fbx)", Skin "With Skin", 30 frames per second, keyframe reduction
// none. A file downloaded with a move holds that move under the name "mixamo.com".
// The file loads from the film folder, offline. Every texture inside it loads before the first frame, so stills and
// the renderer's repeat check agree. Mixamo files are in centimetres: the character is scaled to `height` metres and
// stands on y = 0 at x = z = 0 inside guy.root (move guy.root, not guy.model).
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Every character mesh gets its own fixed draw order. Without it three.js orders meshes partly by material id, and
// the loaders hand out ids in the order textures finish decoding, which changes from load to load. Two surfaces at the
// same depth (an eyebrow on skin, a sleeve on an arm) then swap a few pixels between loads and the repeat check fails.
let drawOrder = 0;

export async function loadCharacter(url, { height = 1.8 } = {}) {
  const manager = new THREE.LoadingManager();
  // onLoad fires once the file and every texture it asked for are done (a missing texture warns, it does not stop).
  const settled = new Promise((resolve) => { manager.onLoad = resolve; });
  manager.onError = (u) => console.warn(`loadCharacter: could not load ${u}`);
  const isGltf = /\.(glb|gltf)$/i.test(url);
  const loaded = await (isGltf ? new GLTFLoader(manager) : new FBXLoader(manager)).loadAsync(url);
  await settled;

  const model = isGltf ? loaded.scene : loaded;
  const clips = (isGltf ? loaded.animations : model.animations) ?? [];
  let triangles = 0;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; // an animated mesh can leave its bind-pose bounds and vanish at the frame edge
    o.renderOrder = ++drawOrder;
    o.castShadow = true;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });

  // Scale to `height` and stand on the floor, measured in the pose the file was saved in.
  const root = new THREE.Group();
  root.add(model);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const h = box.max.y - box.min.y;
  if (h > 0) model.scale.multiplyScalar(height / h);
  root.updateMatrixWorld(true);
  box.setFromObject(model);
  model.position.x -= (box.min.x + box.max.x) / 2;
  model.position.z -= (box.min.z + box.max.z) / 2;
  model.position.y -= box.min.y;

  const mixer = new THREE.AnimationMixer(model);
  const moves = clips.map((c) => c.name);
  let current = null;
  /** Sets the character's pose at film time t (seconds) from one move; same t and name, same pose, every time. */
  function pose(t, name) {
    if (!clips.length) return;
    const clip = name === undefined ? clips[0] : clips.find((c) => c.name === name);
    if (!clip) throw new Error(`loadCharacter: no move named "${name}" in ${url}; it has: ${moves.join(', ')}`);
    const action = mixer.clipAction(clip);
    if (action !== current) { mixer.stopAllAction(); action.play(); current = action; }
    mixer.setTime(Math.max(0, t)); // resets every action to 0, then plays forward to t: no state from the last frame
  }
  return { root, model, moves, mixer, pose, triangles: Math.round(triangles) };
}
