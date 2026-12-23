/**
 * ProductCameraController: framing. The camera itself stays put (with a gentle cursor parallax);
 * each section's composition is placed inside its HTML anchor box and the per-section camera move
 * (zoom = dolly, orbit = swing round the product, lift) is applied to the composition.
 * This keeps the 3D lined up with the responsive layout at every screen size.
 */
import { Euler, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { P, Pose } from './pose';
import { lerp } from './pose';

export const CAM_Z = 10;

export type Anchor = { x: number; y: number; scale: number };
export type W = { pos: Vector3; quat: Quaternion; scale: number; dim: number };
export const newW = (): W => ({ pos: new Vector3(), quat: new Quaternion(), scale: 1, dim: 1 });

const eul = new Euler(0, 0, 0, 'YXZ');
const orbitQ = new Quaternion();
const yAxis = new Vector3(0, 1, 0);

export function createCameraController(camera: PerspectiveCamera) {
  const fovK = 2 * Math.tan((camera.fov * Math.PI) / 360) * CAM_Z;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };

  return {
    /** Anchor box on screen → world offset + scale for a composition of size boundsW × boundsH. */
    anchorOf(el: HTMLElement | null, boundsW: number, boundsH: number, vw: number, vh: number): Anchor {
      const k = fovK / vh;
      if (!el) return { x: 0, y: 0, scale: 1 };
      const r = el.getBoundingClientRect();
      return {
        x: (r.left + r.width / 2 - vw / 2) * k,
        y: -(r.top + r.height / 2 - vh / 2) * k,
        scale: Math.max(0.05, Math.min((r.width * k) / boundsW, (r.height * k) / boundsH)),
      };
    },

    /** Composition-local pose → world transform, applying the section's camera move. */
    toWorld(p: P, pose: Pose, anchor: Anchor, out: W) {
      orbitQ.setFromAxisAngle(yAxis, pose.orbit);
      out.pos.set(p.x * pose.zoom, (p.y - pose.lift) * pose.zoom, p.z * pose.zoom).applyQuaternion(orbitQ);
      out.pos.multiplyScalar(anchor.scale);
      out.pos.x += anchor.x;
      out.pos.y += anchor.y;
      eul.set(p.rx, p.ry, p.rz);
      out.quat.setFromEuler(eul).premultiply(orbitQ);
      out.scale = p.s * pose.zoom * anchor.scale;
      out.dim = p.dim;
    },

    mixW(a: W, b: W, t: number, out: W) {
      out.pos.lerpVectors(a.pos, b.pos, t);
      out.quat.slerpQuaternions(a.quat, b.quat, t);
      out.scale = lerp(a.scale, b.scale, t);
      out.dim = lerp(a.dim, b.dim, t);
    },

    pointer(nx: number, ny: number) {
      tilt.tx = nx;
      tilt.ty = ny;
    },

    /** Gentle cursor parallax, eased. */
    update(dt: number) {
      const a = 1 - Math.exp(-dt * 3);
      tilt.x = lerp(tilt.x, tilt.tx, a);
      tilt.y = lerp(tilt.y, tilt.ty, a);
      camera.position.set(tilt.x * 0.22, -tilt.y * 0.13, CAM_Z);
      camera.lookAt(tilt.x * 0.09, -tilt.y * 0.045, 0);
    },
  };
}
