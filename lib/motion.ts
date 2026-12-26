import * as T from "three";
import data from "../data/poses.json" with { type: "json" };

export type Pose = { p: number[]; q: number[]; s: number };
export type Out = { p: T.Vector3; q: T.Quaternion; s: number };
export const STAGGER = 0.03;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ramp = (x: number, a: number, b: number) => smooth((x - a) / (b - a));

/** Page scroll 0..1 to the three phases of the story. */
export const untie = (p: number) => clamp((p - 0.25) / 0.17);
export const settle = (p: number) => clamp((p - 0.65) / 0.3);
export const wipe = (p: number) => clamp((p - 0.25) / 0.13);
export const vaseIn = (p: number) => ramp(p, 0.65, 0.73);
export const bowIn = (p: number) => ramp(p, 0.84, 0.965);
export const cardIn = (p: number) => ramp(p, 0.93, 0.99);

/** Own progress of item i when every next one starts 0.03 later. */
export const local = (k: number, i: number, n: number) => clamp((k - STAGGER * i) / (1 - STAGGER * (n - 1)));

const A = new T.Vector3(), B = new T.Vector3(), H = new T.Vector3(), U = new T.Vector3(), Q = new T.Quaternion();
const set = (o: Out, a: Pose) => { o.p.fromArray(a.p); o.q.fromArray(a.q); o.s = a.s; return o; };

/** How far a stem is lifted along its own axis so that it clears the neck of the vase. */
export const LIFT = 1.45;
/** k: 0 hovering above the vase, 1 standing in it. The stem moves strictly along its axis. */
export function plunge(o: Out, b: Pose, k: number, extra = 0) {
  set(o, b);
  U.set(0, 1, 0).applyQuaternion(o.q);
  o.p.addScaledVector(U, LIFT * (1 - k));
  o.p.y += extra;
  return o;
}

export function poseAt(o: Out, poses: Pose[], i: number, n: number, p: number): Out {
  const [a, b, c] = poses;
  const k2 = local(settle(p), i, n);
  if (k2 <= 0) {
    const t = smooth(local(untie(p), i, n));
    set(o, a);
    if (t <= 0) return o;
    B.fromArray(b.p); A.copy(o.p);
    o.p.lerp(B, t);
    const arc = Math.sin(Math.PI * t);
    o.p.x += arc * 0.45 * Math.sign(B.x + A.x || 1); o.p.y += arc * 0.25; o.p.z += arc * 0.5;
    o.q.slerp(Q.fromArray(b.q), t); o.s += (b.s - o.s) * t;
    return o;
  }
  const inT = 0.62;
  if (k2 >= inT) return plunge(o, c, smooth((k2 - inT) / (1 - inT)));
  // rise behind the vase first, then come over its neck
  const t = k2 / inT;
  plunge(o, c, 0); H.copy(o.p); Q.copy(o.q); const s = o.s;
  set(o, b); B.copy(o.p);
  const up = ramp(t, 0, 0.62), over = ramp(t, 0.42, 1);
  o.p.set(B.x + (H.x - B.x) * over, B.y + (H.y - B.y) * up + 0.18 * Math.sin(Math.PI * t), B.z + (H.z - B.z) * over);
  o.q.slerp(Q, ramp(t, 0.35, 1)); o.s += (s - o.s) * over;
  return o;
}
export const DATA = data as unknown as { items: { kind: string; variant: number; tint: number[]; poses: Pose[] }[]; slots: { flower: Pose; branch: Pose }[]; vase: Pose[]; card: Pose[] };
