/**
 * FlavourExplosion: the flavour burst around the product in each showcase chapter.
 *
 * Pieces are real 3D objects drawn with InstancedMesh (one draw call per piece type): ridged cumin
 * seeds, spice grains, rounded ice cubes, faceted ice shards, juice droplets (stretched along their
 * motion as a motion-blur cue), orange wheels, raw-mango and ripe-mango slices, mango cubes and
 * cupped, velvety rose petals. Each flavour has its own motion (FlavourScene.burst.pattern).
 *
 * Everything is a pure function of burst progress e (0 → 1), which comes from scroll position:
 * scrolling back plays the burst in reverse, and any position always looks the same.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { FlavourScene, Piece, PieceKind } from '../data/flavourScenes';
import type { Tier } from '../lib/env';
import { rng } from './ProductPackaging3D';

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ shared geometry + materials */

function cuminGeometry() {
  const pts: Vector2[] = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    pts.push(new Vector2(0.0006 + 0.0115 * Math.pow(Math.sin(Math.PI * t), 0.8), (t - 0.5) * 0.08));
  }
  const g = new LatheGeometry(pts, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const k = 1 + 0.2 * Math.cos(Math.atan2(z, x) * 5); // the seed's ridges
    p.setX(i, x * k);
    p.setZ(i, z * k * 0.8);
  }
  g.rotateZ(0.25); // a slight curve
  g.computeVertexNormals();
  return g;
}

function shardGeometry(seed: number) {
  const g = new IcosahedronGeometry(0.06, 0);
  const r = rng(seed);
  const p = g.attributes.position;
  const moved = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!moved.has(key)) moved.set(key, [0.7 + r() * 0.6, 0.7 + r() * 0.7, 0.6 + r() * 0.5]);
    const m = moved.get(key)!;
    p.setXYZ(i, p.getX(i) * m[0], p.getY(i) * m[1] * 1.3, p.getZ(i) * m[2]);
  }
  g.computeVertexNormals(); // faceted, like broken ice
  return g;
}

/** Lens-shaped fruit slice (raw or ripe mango): flesh faces + skin rim (material groups 0 / 1). */
function sliceGeometry(len: number, height: number, depth: number) {
  const s = new Shape();
  const n = 20;
  for (let k = 0; k <= n; k++) {
    const x = -len / 2 + (len * k) / n;
    const y = height * Math.sqrt(Math.max(0, 1 - Math.pow((2 * x) / len, 2)));
    if (k === 0) s.moveTo(x, 0);
    else s.lineTo(x, y);
  }
  for (let k = n; k >= 0; k--) {
    const x = -len / 2 + (len * k) / n;
    s.lineTo(x, -height * 0.18 * Math.sqrt(Math.max(0, 1 - Math.pow((2 * x) / len, 2))));
  }
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * 0.3, bevelThickness: depth * 0.3, bevelSegments: 2, curveSegments: 4 });
  g.center();
  g.computeVertexNormals();
  return g;
}

/** Cupped rose petal, wide at the tip, pale at the base (vertex colours). */
function petalGeometry() {
  const g = new PlaneGeometry(0.15, 0.19, 10, 10);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = y / 0.19 + 0.5; // 0 base … 1 tip
    const w = Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.18 + t * 0.62)), 0.7) * (0.35 + 0.65 * Math.sqrt(t));
    const nx = x * w;
    const z = 0.06 * Math.pow(nx / 0.075, 2) + 0.035 * t * t - 0.012 * Math.sin(t * Math.PI);
    p.setXYZ(i, nx, y, z);
    const shade = 0.78 + 0.22 * t;
    col[i * 3] = shade; col[i * 3 + 1] = shade * (0.82 + 0.18 * (1 - t)); col[i * 3 + 2] = shade * (0.86 + 0.14 * (1 - t));
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Orange wheel cross-section: rind, pith and juicy segments. Only flavour art, not packaging. */
function orangeFaceTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f28a12';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#fff3d6';
  g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.fill();
  const r = rng(9);
  for (let k = 0; k < 10; k++) {
    const a0 = (k / 10) * TAU + 0.035, a1 = ((k + 1) / 10) * TAU - 0.035;
    const grd = g.createRadialGradient(128, 128, 8, 128, 128, 108);
    grd.addColorStop(0, '#ffc15a');
    grd.addColorStop(1, '#ff8f12');
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(128 + Math.cos((a0 + a1) / 2) * 9, 128 + Math.sin((a0 + a1) / 2) * 9);
    g.arc(128, 128, 106, a0, a1); g.closePath(); g.fill();
    // juice cells
    g.strokeStyle = 'rgba(255,240,200,0.35)';
    for (let j = 0; j < 14; j++) {
      const a = a0 + r() * (a1 - a0), rr = 20 + r() * 80;
      g.beginPath(); g.moveTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr);
      g.lineTo(128 + Math.cos(a) * (rr + 10), 128 + Math.sin(a) * (rr + 10)); g.stroke();
    }
  }
  g.fillStyle = '#fff3d6';
  g.beginPath(); g.arc(128, 128, 9, 0, TAU); g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export type BurstShared = {
  geo: Record<PieceKind, BufferGeometry>;
  mat: Record<PieceKind, Material | Material[]>;
  /** kinds whose look comes from their own materials (instance colour stays white) */
  fixedColour: Set<PieceKind>;
  dispose(): void;
};

export function createBurstShared(tier: Tier): BurstShared {
  const orangeTex = orangeFaceTexture();
  const geo: Record<PieceKind, BufferGeometry> = {
    cumin: cuminGeometry(),
    spice: new IcosahedronGeometry(0.011, 0),
    iceCube: new RoundedBoxGeometry(0.13, 0.13, 0.13, 2, 0.026),
    iceShard: shardGeometry(5),
    droplet: new SphereGeometry(0.022, 10, 8),
    fleck: new OctahedronGeometry(0.014, 0),
    rawMango: sliceGeometry(0.3, 0.15, 0.03),
    orangeSlice: new CylinderGeometry(0.17, 0.17, 0.04, 36, 1),
    petal: petalGeometry(),
    mangoCube: new RoundedBoxGeometry(0.085, 0.085, 0.085, 2, 0.02),
    mangoSlice: sliceGeometry(0.42, 0.12, 0.05),
  };
  const physical = tier !== 'low';
  const ice = tier === 'high'
    ? new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.06, transmission: 0.92, thickness: 0.35, ior: 1.31, clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new Color('#cfeeff'), attenuationDistance: 0.8 })
    : new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false });
  const juicy = (rough: number) =>
    physical ? new MeshPhysicalMaterial({ color: '#ffffff', roughness: rough, clearcoat: 0.8, clearcoatRoughness: 0.15 }) : new MeshStandardMaterial({ color: '#ffffff', roughness: rough });
  const drop = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.86, ior: 1.33, specularIntensity: 1 });
  const mat: Record<PieceKind, Material | Material[]> = {
    cumin: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }),
    spice: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
    iceCube: ice,
    iceShard: ice,
    droplet: drop,
    fleck: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.08 }),
    rawMango: [juicy(0.32), new MeshStandardMaterial({ color: '#4f9a1e', roughness: 0.55 })],
    orangeSlice: [
      new MeshStandardMaterial({ color: '#f28a12', roughness: 0.55 }),
      physical ? new MeshPhysicalMaterial({ map: orangeTex, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }) : new MeshStandardMaterial({ map: orangeTex, roughness: 0.35 }),
      physical ? new MeshPhysicalMaterial({ map: orangeTex, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }) : new MeshStandardMaterial({ map: orangeTex, roughness: 0.35 }),
    ],
    petal: physical
      ? new MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, sheen: 1, sheenRoughness: 0.45, sheenColor: new Color('#ffc2d6'), side: DoubleSide })
      : new MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.6, side: DoubleSide }),
    mangoCube: juicy(0.28),
    mangoSlice: [juicy(0.3), new MeshStandardMaterial({ color: '#e8a21a', roughness: 0.5 })],
  };
  const fixedColour = new Set<PieceKind>(['orangeSlice']);
  return {
    geo,
    mat,
    fixedColour,
    dispose() {
      Object.values(geo).forEach((g) => g.dispose());
      const seen = new Set<Material>();
      Object.values(mat).flat().forEach((m) => { if (!seen.has(m)) { seen.add(m); m.dispose(); } });
      orangeTex.dispose();
    },
  };
}

/* ------------------------------------------------------------------ one flavour's burst */

type Seed = {
  start: Vector3; dir: Vector3; speed: number; size: number; delay: number;
  axis: Vector3; turn: number; spin0: number; phase: number;
};

export type Burst = { group: Group; update(e: number): void; dispose(): void };

const tmpQ = new Quaternion(), tmpQ2 = new Quaternion(), tmpM = new Matrix4();
const pos = new Vector3(), pos2 = new Vector3(), vel = new Vector3(), scl = new Vector3();
const yUp = new Vector3(0, 1, 0), xAx = new Vector3(1, 0, 0);

function randUnit(r: () => number, out: Vector3) {
  const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u);
  return out.set(s * Math.cos(a), u, s * Math.sin(a));
}

export function createBurst(cfg: FlavourScene, index: number, tier: Tier, shared: BurstShared): Burst {
  const group = new Group();
  group.visible = false;
  const tierK = tier === 'high' ? 1 : tier === 'mid' ? 0.6 : 0.3;
  const R = cfg.burst.reach * 1.6;
  const dirMain = new Vector3(...cfg.burst.dir).normalize();
  const pattern = cfg.burst.pattern;

  const sets = cfg.burst.pieces.map((piece: Piece, pi) => {
    const count = Math.max(2, Math.round(piece.count * tierK));
    const mesh = new InstancedMesh(shared.geo[piece.kind], shared.mat[piece.kind], count);
    mesh.frustumCulled = false;
    const r = rng(1000 + index * 97 + pi * 13);
    const c = new Color();
    const seeds: Seed[] = [];
    for (let i = 0; i < count; i++) {
      const start = new Vector3((r() - 0.5) * 0.5, (r() - 0.5) * 1.8, (r() - 0.5) * 0.3);
      const dir = randUnit(r, new Vector3());
      if (pattern === 'puff') dir.addScaledVector(dirMain, 0.8);
      if (pattern === 'slice') { dir.multiplyScalar(0.55).addScaledVector(dirMain, 1.4); start.x -= 0.4; }
      if (pattern === 'splash') { dir.y = Math.abs(dir.y) * 0.3 + 0.45; start.y = -0.55 + r() * 1.25; }
      if (pattern === 'bloom') dir.addScaledVector(dirMain, 0.6);
      dir.normalize();
      seeds.push({
        start, dir,
        speed: piece.speed[0] + r() * (piece.speed[1] - piece.speed[0]),
        size: piece.size[0] + r() * (piece.size[1] - piece.size[0]),
        delay: piece.delay + r() * 0.08,
        axis: randUnit(r, new Vector3()),
        turn: piece.spin * (0.5 + r()),
        spin0: r() * TAU,
        phase: r() * TAU,
      });
      c.set(shared.fixedColour.has(piece.kind) ? '#ffffff' : piece.colors[i % piece.colors.length]);
      mesh.setColorAt(i, c);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return { piece, mesh, seeds, count };
  });

  /** Position of a piece at its local progress x (0 → 1). */
  function place(s: Seed, x: number, out: Vector3) {
    const sp = s.speed;
    switch (pattern) {
      case 'puff': { // a spice cloud: quick puff outward, then the seeds settle and drift down
        const k = 1 - Math.pow(1 - x, 2.6);
        out.copy(s.start).addScaledVector(s.dir, R * sp * k);
        out.y -= 0.9 * x * x * sp;
        break;
      }
      case 'slice': { // slices whip across the product in an arc
        out.copy(s.start).addScaledVector(s.dir, R * sp * (x * 1.15 - 0.15));
        out.y += 0.55 * Math.sin(Math.PI * x) * sp;
        break;
      }
      case 'splash': { // a juice crown: up and out, then falling back
        const h = R * sp * 1.05 * (1 - Math.pow(1 - x, 2));
        out.set(s.start.x + s.dir.x * h, s.start.y + R * (0.95 * sp * x - 1.0 * x * x), s.start.z + s.dir.z * h);
        break;
      }
      case 'swirl': { // petals spiral around the pop and rise
        const ang = s.phase + (1.2 + sp) * 2.3 * x;
        const rad = 0.62 + R * 0.5 * sp * x;
        out.set(Math.cos(ang) * rad, s.start.y * 0.8 + R * 0.45 * sp * x - 0.15, Math.sin(ang) * rad * 0.85);
        break;
      }
      case 'bloom': { // heavy, slow-motion burst that hangs in the air
        const k = 1 - Math.pow(2, -6 * x);
        out.copy(s.start).addScaledVector(s.dir, R * sp * k);
        out.y -= 0.3 * x * x;
        break;
      }
    }
    return out;
  }

  return {
    group,
    update(e: number) {
      const on = e > 0 && e < 1;
      group.visible = on;
      if (!on) return;
      sets.forEach(({ piece, mesh, seeds, count }) => {
        const isDrop = piece.kind === 'droplet';
        const isPetal = piece.kind === 'petal';
        for (let i = 0; i < count; i++) {
          const s = seeds[i];
          const x = Math.max(0, (e - s.delay) / (1 - s.delay));
          const grow = Math.min(1, x / 0.06);
          const fade = 1 - Math.min(1, Math.max(0, (x - 0.78) / 0.22)); // disperse at the end
          const k = x <= 0 ? 0 : grow * grow * (3 - 2 * grow) * fade * s.size;
          place(s, x, pos);
          if (isDrop) {
            // orient along the motion and stretch with speed: a cheap, honest motion blur
            place(s, Math.min(1, x + 0.02), pos2);
            vel.subVectors(pos2, pos);
            const v = vel.length() / 0.02;
            if (v > 1e-4) tmpQ.setFromUnitVectors(yUp, vel.normalize());
            else tmpQ.identity();
            scl.set(k, k * (1 + Math.min(2.2, v * 0.45)), k);
          } else {
            tmpQ.setFromAxisAngle(s.axis, s.spin0 + s.turn * TAU * x);
            if (isPetal) tmpQ.multiply(tmpQ2.setFromAxisAngle(xAx, 0.6 * Math.sin(x * 9 + s.phase))); // flutter
            scl.setScalar(k);
          }
          tmpM.compose(pos, tmpQ, scl);
          mesh.setMatrixAt(i, tmpM);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    },
    dispose() {
      sets.forEach(({ mesh }) => mesh.dispose());
    },
  };
}
