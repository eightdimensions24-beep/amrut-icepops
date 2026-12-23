/**
 * Chuski in 3D, drawn by the page's one WebGL renderer (no second WebGL canvas).
 *
 * The model (public/models/chuski.glb, built in Blender: see Amrut-Mascot-3D/) is rendered into a
 * small offscreen target ~30 times a second and copied into the mascot's plain 2D <canvas>, so it
 * stays in the corner above the page text like the 2D mascot did.
 * - Mascot.tsx tells it the pose (wave, jump, run...) through MASCOT_POSE_EVENT; each pose plays a
 *   clip and sets a face (Happy, Laughing, Wink...), then it eases back to Idle.
 * - The eyes and body follow the mouse; it blinks now and then.
 * - Paused while the tab is hidden or the mascot is off screen; with Motion off it holds still.
 */
import {
  AnimationAction,
  AnimationMixer,
  DirectionalLight,
  Euler,
  HemisphereLight,
  LoopOnce,
  LoopRepeat,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SRGBColorSpace,
  type Texture,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MascotPose } from '../data/site';
import { motionOff } from '../lib/env';
import { MASCOT_3D_READY, MASCOT_POSE_EVENT, type MascotPoseCue } from '../lib/mascot';

const MODEL_URL = '/models/chuski.glb';
const FPS = 30;

const CLIPS: Record<MascotPose, { clip: string; loop: boolean; face: string }> = {
  wave: { clip: 'Wave', loop: false, face: 'Happy' },
  point: { clip: 'Point', loop: false, face: 'Curious' },
  jump: { clip: 'Jump', loop: false, face: 'Laughing' },
  run: { clip: 'Run', loop: true, face: 'Excited' },
  cheer: { clip: 'Cheer', loop: false, face: 'Laughing' },
  thumbs: { clip: 'ThumbsUp', loop: false, face: 'Wink' },
};

async function waitFor(id: string, ms = 8000): Promise<HTMLCanvasElement | null> {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    const el = document.getElementById(id);
    if (el instanceof HTMLCanvasElement) return el;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

export async function mountMascot3D(renderer: WebGLRenderer, env: Texture | null): Promise<() => void> {
  const canvas = await waitFor('chuski-3d');
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);

  const scene = new Scene();
  scene.environment = env;
  // Studio lighting with real contrast: a warm key from upper left, cool rims behind both edges
  // (they outline the flat tube so it reads round), low fill, and the room reflections on the film.
  scene.environmentIntensity = 0.9;
  scene.add(new HemisphereLight('#ffffff', '#8fb3cf', 0.35));
  const key = new DirectionalLight('#fff1dc', 2.6);
  key.position.set(-2.4, 3.2, 3.2);
  const rim = new DirectionalLight('#e6f4ff', 3.2);
  rim.position.set(2.8, 2.2, -2.6);
  const rim2 = new DirectionalLight('#fff3e0', 2.2);
  rim2.position.set(-3, 1.6, -2.4);
  const fill = new DirectionalLight('#dceeff', 0.45);
  fill.position.set(3, 0.2, 3.5);
  scene.add(key, rim, rim2, fill);

  const holder = new Object3D(); // pointer turn sits on top of the clips
  const model = gltf.scene;
  holder.add(model);
  scene.add(holder);

  const camera = new PerspectiveCamera(20, 0.75, 0.1, 50);
  // Frame from the feet (y 0) to ~2.2: room above the head for the jump (root +0.34) and raised arms.
  camera.position.set(0, 1.07, 6.3);
  camera.lookAt(0, 1.05, 0);

  // ---- animation
  const mixer = new AnimationMixer(model);
  const action = (name: string): AnimationAction | null => {
    const clip = gltf.animations.find((c) => c.name === name);
    return clip ? mixer.clipAction(clip) : null;
  };
  const idle = action('Idle');
  idle?.setLoop(LoopRepeat, Infinity).play();
  let current: AnimationAction | null = idle;
  let backToIdle = 0; // seconds left before easing back to Idle
  const fadeTo = (next: AnimationAction | null, sec = 0.25) => {
    if (!next || next === current) return;
    next.reset().setEffectiveWeight(1).play();
    if (current) current.crossFadeTo(next, sec, false);
    current = next;
  };
  mixer.addEventListener('finished', (e) => {
    if ((e as unknown as { action: AnimationAction }).action === current) backToIdle = 1.1;
  });

  // ---- face (morph targets, same names on mouth, brows and lids)
  const faceMeshes: Mesh[] = [];
  model.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.frustumCulled = false; // skinned: the bind-pose bounds don't follow jumps
      if (m.morphTargetDictionary) faceMeshes.push(m);
    }
  });
  const faceTarget: Record<string, number> = {};
  let face = 'Happy';
  const setFace = (name: string) => { face = name; };
  let blink = 0, nextBlink = 2 + Math.random() * 3;

  // ---- eyes follow the pointer
  const eyes = ['eyeL', 'eye.L', 'eyeR', 'eye.R'].map((n) => model.getObjectByName(n)).filter(Boolean) as Object3D[];
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const tq = new Quaternion(), pq = new Quaternion(), dq = new Quaternion(), eu = new Euler();
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    look.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 500));
    look.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.25)) / 400));
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  // ---- pose cues from Mascot.tsx
  let poseDirty = true;
  const onPose = (e: Event) => {
    const { pose } = (e as CustomEvent<MascotPoseCue>).detail;
    const c = CLIPS[pose];
    if (!c) return;
    const a = action(c.clip);
    if (!a) return;
    a.setLoop(c.loop ? LoopRepeat : LoopOnce, c.loop ? Infinity : 1);
    a.clampWhenFinished = !c.loop;
    if (a === current) a.reset().play();
    else fadeTo(a);
    backToIdle = 0;
    setFace(c.face);
    poseDirty = true;
  };
  window.addEventListener(MASCOT_POSE_EVENT, onPose);

  // ---- offscreen target → 2D canvas
  let rt: WebGLRenderTarget | null = null;
  let buf = new Uint8Array(0);
  let img: ImageData | null = null;
  let w = 0, h = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nw = Math.round(r.width * dpr), nh = Math.round(r.height * dpr);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh;
    canvas.width = w; canvas.height = h;
    rt?.dispose();
    rt = new WebGLRenderTarget(w, h, { samples: 4 });
    rt.texture.colorSpace = SRGBColorSpace;
    buf = new Uint8Array(w * h * 4);
    img = ctx.createImageData(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    poseDirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let announced = false;
  const draw = () => {
    if (!rt || !img) return;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    renderer.setRenderTarget(prev);
    // flip rows (GL is bottom-up) and undo premultiplied alpha at soft edges
    const out = img.data, row = w * 4;
    for (let y = 0; y < h; y++) {
      const s = (h - 1 - y) * row, d = y * row;
      for (let i = 0; i < row; i += 4) {
        const a = buf[s + i + 3];
        if (a === 0) { out[d + i + 3] = 0; continue; }
        if (a === 255) {
          out[d + i] = buf[s + i]; out[d + i + 1] = buf[s + i + 1]; out[d + i + 2] = buf[s + i + 2];
        } else {
          const k = 255 / a;
          out[d + i] = Math.min(255, buf[s + i] * k); out[d + i + 1] = Math.min(255, buf[s + i + 1] * k); out[d + i + 2] = Math.min(255, buf[s + i + 2] * k);
        }
        out[d + i + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (!announced) { announced = true; window.dispatchEvent(new Event(MASCOT_3D_READY)); }
  };

  const update = (dt: number) => {
    const still = motionOff();
    if (still) {
      // hold the pose's key moment, no idle drift
      if (current && current !== idle) current.time = current.getClip().duration * 0.55;
      mixer.update(0);
    } else {
      mixer.update(dt);
      if (backToIdle > 0 && (backToIdle -= dt) <= 0) { fadeTo(idle, 0.35); setFace('Happy'); }
    }
    // face weights ease toward the chosen expression; blink now and then
    for (const m of faceMeshes) {
      const dict = m.morphTargetDictionary!, inf = m.morphTargetInfluences!;
      for (const name in dict) {
        let t = name === face ? 1 : 0;
        if ((name === 'Blink_L' || name === 'Blink_R') && face !== 'Laughing' && face !== 'Wink') t = blink;
        faceTarget[name] = t;
        const i = dict[name];
        inf[i] = still ? t : inf[i] + (t - inf[i]) * Math.min(1, dt * 14);
      }
    }
    if (!still) {
      nextBlink -= dt;
      if (nextBlink <= 0) { blink = 1; if (nextBlink < -0.12) { blink = 0; nextBlink = 2.5 + Math.random() * 3.5; } }
      const k = Math.min(1, dt * 6);
      look.x += (look.tx - look.x) * k;
      look.y += (look.ty - look.y) * k;
    }
    holder.rotation.y = look.x * 0.32;
    // eyes: an extra world-space turn on top of whatever the clip set
    eu.set(look.y * 0.35, look.x * 0.55, 0);
    dq.setFromEuler(eu);
    for (const e of eyes) {
      if (!e.parent) continue;
      e.parent.updateWorldMatrix(true, false);
      e.parent.getWorldQuaternion(pq);
      e.getWorldQuaternion(tq);
      e.quaternion.copy(pq.invert().multiply(dq.clone().multiply(tq)));
    }
  };

  // ---- loop: ~30 fps, only while the mascot is on screen and the tab visible
  const box = canvas.closest('.mascot') as HTMLElement | null;
  let raf = 0, last = performance.now(), acc = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    if (acc < 1 / FPS) return;
    const step = acc;
    acc = 0;
    if (document.hidden || (box && !box.classList.contains('is-shown') && announced)) return;
    if (motionOff() && !poseDirty) return;
    poseDirty = false;
    update(step);
    draw();
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener(MASCOT_POSE_EVENT, onPose);
    mixer.stopAllAction();
    rt?.dispose();
    model.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        Object.values(mat).forEach((v) => { if (v && (v as Texture).isTexture) (v as Texture).dispose(); });
        mat.dispose();
      });
    });
  };
}
