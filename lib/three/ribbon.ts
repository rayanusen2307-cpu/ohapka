import * as T from "three";
import { NECK_Y, vaseRadius } from "@/data/flowers";
import { clamp, smooth } from "@/lib/motion";

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type Key = { p: T.Vector3; w: T.Vector3; k: number }; // point, direction across the ribbon, relative width
const TURN = 12, SEG = 220, ACROSS = 6, WIDTH = 0.17;

/** Bow around a round bundle: tail, loop, one turn around, knot, loop, tail. Same number of keys for every shape. */
function bow(cy: number, rb: number, size: number): Key[] {
  const z = rb + 0.05, K: Key[] = [], up = V(0, 1, 0);
  const add = (x: number, y: number, dz: number, w: T.Vector3, k = 1) => K.push({ p: V(x * size, cy + y * size, z + dz * size), w: w.clone().normalize(), k });
  const loop = (s: number) => {
    add(0, 0.01, 0.03, V(-0.2 * s, 1, 0), 0.4); add(0.2 * s, 0.09, 0.13, V(-0.3 * s, 1, 0.1), 0.85); add(0.5 * s, 0.22, 0.17, V(-0.35 * s, 1, 0.1), 1.15);
    add(0.73 * s, 0.25, 0.07, V(-0.3 * s, 1, 0), 1.2); add(0.7 * s, 0.17, -0.05, V(-0.25 * s, 1, 0), 1.15); add(0.42 * s, 0.05, -0.05, V(-0.2 * s, 1, 0), 1); add(0.12 * s, -0.02, 0, V(-0.1 * s, 1, 0), 0.5);
  };
  const tail = (s: number, rev: boolean) => {
    const pts: [number, number, number, T.Vector3, number][] = [[0.02, -0.03, 0.03, V(1, 0.3 * s, 0), 0.4], [0.12, -0.22, 0.08, V(1, 0.45 * s, 0.25), 0.9], [0.2, -0.48, 0.05, V(1, 0.3 * s, -0.35), 1.05], [0.33, -0.74, 0.1, V(1, 0.5 * s, 0.3), 1.05], [0.38, -1.02, 0.05, V(1, 0.3 * s, -0.1), 1.05]];
    for (const [x, y, d, w, k] of rev ? pts.reverse() : pts) add(x * s, y, d, w, k);
  };
  tail(-1, true); loop(-1);
  for (let i = 0; i <= TURN; i++) { const a = (i / TURN) * Math.PI * 2; K.push({ p: V(Math.sin(a) * (rb + 0.02), cy + 0.02 * Math.sin(a * 2), Math.cos(a) * (rb + 0.02)), w: up.clone(), k: i % TURN ? 1 : 0.7 }); }
  add(0, 0.1, 0.03, V(1, 0, 0), 0.9); add(0, 0.06, 0.1, V(1, 0.05, 0), 1.0); add(0, -0.05, 0.11, V(1, 0, 0), 1.0); add(0, -0.1, 0.03, V(1, 0, 0), 0.9);
  loop(1); tail(1, false);
  return K;
}

/** Long wave running down between the separated flowers, in front of some and behind others. */
function wave(n: number): Key[] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), a = t * Math.PI * 5.2 + 0.5, r = 0.95 + 0.45 * Math.sin(t * 7);
    return { p: V(Math.sin(a) * r, 2.75 - t * 5.75, -1.75 + Math.cos(a) * 0.95), w: V(0.35 * Math.cos(a), 1, 0.5 * Math.sin(a * 0.5)).normalize(), k: 1.15 };
  });
}

function sample(keys: Key[]) {
  const c = new T.CatmullRomCurve3(keys.map((k) => k.p), false, "centripetal"), w = new T.CatmullRomCurve3(keys.map((k) => k.w), false, "catmullrom", 0.5), out: Key[] = [];
  for (let i = 0; i <= SEG; i++) { const t = i / SEG, x = t * (keys.length - 1), j = Math.min(keys.length - 2, x | 0); out.push({ p: c.getPoint(t), w: w.getPoint(t).normalize(), k: T.MathUtils.lerp(keys[j].k, keys[j + 1].k, x - j) }); }
  return out;
}

/** Satin weave: floating threads along the ribbon, a denser woven edge. */
function silk() {
  const W = 128, H = 128, make = (f: (x: number, y: number) => number, srgb: boolean) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!, im = x.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const v = f(i % W, (i / W) | 0); im.data.set([v, v, v, 255], i * 4); }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t;
  };
  const noise = (a: number) => { const s = Math.sin(a * 91.7) * 4375.5; return s - Math.floor(s); };
  const edge = (x: number) => Math.max(0, 1 - Math.min(x, W - 1 - x) / 7);
  return {
    map: make((x, y) => 244 - 26 * noise(x) * 0.6 - 9 * noise(x * 3 + (y >> 3)) - (edge(x) > 0 ? 34 * (0.4 + 0.6 * +((y >> 1) % 2 === 0)) * edge(x) : 0), true),
    bump: make((x, y) => 130 + 60 * (noise(x) - 0.5) + 26 * Math.sin((y + (x % 5) * 3) * 1.2) * 0.5 + 70 * edge(x) * +((y >> 1) % 2 === 0), false),
  };
}

export class Ribbon {
  mesh: T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>;
  private shapes: Key[][];
  private P = Array.from({ length: SEG + 1 }, () => new T.Vector3());
  private W = Array.from({ length: SEG + 1 }, () => new T.Vector3());
  private last = "";
  constructor() {
    const a = bow(-2.02, 0.2, 1);
    this.shapes = [a, wave(a.length), bow(NECK_Y - 0.2, 0.455, 0.92)].map(sample);
    // the tails lie on the belly of the vase instead of sinking into it
    for (const k of this.shapes[2]) { const r = vaseRadius(k.p.y); if (k.p.y < NECK_Y - 0.3 && k.p.z > 0) k.p.z = Math.max(k.p.z, Math.sqrt(Math.max(0, r * r - k.p.x * k.p.x)) + 0.05); }
    const g = new T.BufferGeometry(), n = (SEG + 1) * (ACROSS + 1), idx: number[] = [];
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
    for (let i = 0; i < SEG; i++) for (let j = 0; j < ACROSS; j++) { const q = i * (ACROSS + 1) + j, r = q + ACROSS + 1; idx.push(q, q + 1, r, q + 1, r + 1, r); }
    const uv = new Float32Array(n * 2); for (let i = 0; i <= SEG; i++) for (let j = 0; j <= ACROSS; j++) { const o = (i * (ACROSS + 1) + j) * 2; uv[o] = j / ACROSS; uv[o + 1] = (i / SEG) * 46; }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    const { map, bump } = silk();
    // satin: a broad soft highlight stretched across the weave
    const m = new T.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 0.35, color: "#d2571d", roughness: 0.4, metalness: 0.22, specularColor: new T.Color("#ff9d66"), side: T.DoubleSide });
    this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  /** a: bow on the bouquet -> wave, b: wave -> bow on the vase, breeze: tiny idle movement */
  update(a: number, b: number, breeze: number, time: number) {
    const key = `${a.toFixed(4)}|${b.toFixed(4)}|${breeze ? (time * 30) | 0 : 0}|${breeze.toFixed(2)}`;
    if (key === this.last) return;
    this.last = key;
    const from = b > 0 ? 1 : 0, k = b > 0 ? b : a, S = this.shapes[from], E = this.shapes[from + 1], { P, W } = this;
    for (let i = 0; i <= SEG; i++) {
      const u = i / SEG, mid = 1 - Math.abs(2 * u - 1);
      // the ends let go first; when tying, the turn around the neck closes first
      const t = smooth(clamp((k - (from ? 1 - mid : mid) * 0.42) / 0.58));
      P[i].copy(S[i].p).lerp(E[i].p, t); W[i].copy(S[i].w).lerp(E[i].w, t).normalize();
      const arc = Math.sin(Math.PI * t);
      P[i].z += arc * (from ? 1.15 : 0.7); P[i].y += arc * 0.25 * Math.sin(u * 14); P[i].x += arc * 0.3 * Math.sin(u * 11 + 1);
      if (breeze) { const loose = from === 0 ? 0.25 + 0.75 * t : 1 - 0.75 * t, e = Math.abs(2 * u - 1) ** 3; P[i].x += Math.sin(time * 1.1 + u * 9) * 0.02 * breeze * Math.max(e, loose - 0.25); }
      W[i].multiplyScalar(T.MathUtils.lerp(S[i].k, E[i].k, t) * WIDTH);
    }
    const pos = this.mesh.geometry.attributes.position as T.BufferAttribute, nor = this.mesh.geometry.attributes.normal as T.BufferAttribute;
    const d = new T.Vector3(), w = new T.Vector3(), n = new T.Vector3(), v = new T.Vector3();
    for (let i = 0; i <= SEG; i++) {
      d.subVectors(P[Math.min(SEG, i + 1)], P[Math.max(0, i - 1)]).normalize();
      w.copy(W[i]).addScaledVector(d, -W[i].dot(d)); n.crossVectors(d, w).normalize();
      for (let j = 0; j <= ACROSS; j++) {
        const s = j / ACROSS - 0.5, o = i * (ACROSS + 1) + j;
        v.copy(P[i]).addScaledVector(w, s).addScaledVector(n, -0.09 * WIDTH * (4 * s * s));
        if ((i === 0 || i === SEG) && j !== 0 && j !== ACROSS) v.addScaledVector(d, (i ? -1 : 1) * 0.09 * (1 - Math.abs(s) * 2)); // swallow tail
        pos.setXYZ(o, v.x, v.y, v.z);
        v.copy(n).addScaledVector(w, (s * 0.9) / WIDTH); v.normalize(); nor.setXYZ(o, v.x, v.y, v.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
  /** Point of the wave used by the label. */
  anchor(out: T.Vector3) { return out.copy(this.P[Math.round(SEG * 0.955)]); }
}
