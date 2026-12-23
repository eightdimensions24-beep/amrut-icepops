/** Poses kept as plain numbers (Euler angles as numbers, so 360° turns survive interpolation). */
export type P = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; dim: number };
export const P = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1, dim = 1): P => ({ x, y, z, rx, ry, rz, s, dim });
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function mix(a: P, b: P, t: number, out: P = { ...a }): P {
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t);
  out.rx = lerp(a.rx, b.rx, t); out.ry = lerp(a.ry, b.ry, t); out.rz = lerp(a.rz, b.rz, t);
  out.s = lerp(a.s, b.s, t); out.dim = lerp(a.dim, b.dim, t);
  return out;
}
export const TAU = Math.PI * 2;

/** Everything the scene needs for one place on the page: pouch, five pops and the camera move. */
export type Pose = { pouch: P; pops: P[]; zoom: number; orbit: number; lift: number };
