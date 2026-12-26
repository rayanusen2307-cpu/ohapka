import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { BASE } from "@/lib/base";
import { FLOOR, KINDS, KIND_IDS, MAX_STEMS, type KindId } from "@/data/flowers";
import { DATA, bowIn, cardIn, clamp, plunge, poseAt, ramp, smooth, untie, vaseIn, type Out } from "@/lib/motion";
import { softenPetal, sunLight, windowLight } from "./look";
import { Card, contactShadow, makeVase } from "./props";
import { Ribbon } from "./ribbon";

export type Stem = { id: string; kind: KindId; variant: number; slot: number };
export type LabelId = KindId | "ribbon";
export type Slots = { story: HTMLElement; scenes: HTMLElement[]; builder: HTMLElement; form: HTMLElement };
type Live = Stem & { k: number; on: boolean; story: number };
type Rect = { x: number; y: number; w: number; h: number };

const DIST = 14, PITCH = 0.15, SMOOTH = 0.055; // SMOOTH: time constant, 95 % of the way in 0.17 s
/** What each slot shows: height of the world point in its centre, sideways offset, world units across the slot. */
const VIEW = [{ y: -1.02, x: 0, u: 4.8 }, { y: 0, x: 0, u: 8.6 }, { y: -0.8, x: 0.15, u: 5.05 }, { y: -0.8, x: 0.15, u: 5.05 }, { y: -1.2, x: 0.3, u: 4.1 }];

export class Stage {
  progress = 0;
  selected: LabelId | null = null;
  onFrame: (() => void) | null = null;
  ready = false;
  private r: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam = new T.PerspectiveCamera(20, 1, 1, 40);
  private turn = new T.Group();
  private sun = sunLight();
  private ribbon = new Ribbon();
  private vase = makeVase();
  private card: Card;
  private blob = contactShadow();
  private floor: T.Mesh<T.PlaneGeometry, T.ShadowMaterial>;
  private heads = new Map<string, { m: T.InstancedMesh; base: T.Matrix4 }>();
  private stems = new Map<string, { m: T.InstancedMesh; base: T.Matrix4 }>();
  private live: Live[] = [];
  private rects: Rect[] = [];
  private storyTop = 0; private storyLen = 1; private w = 1; private h = 1;
  private dpr = 1; private slow = 0; private fast = 0;
  private raf = 0; private last = 0; private awake = 0; private time = 0;
  private yaw = 0; private pitch = 0; private aimYaw = 0; private aimPitch = 0; private drag = 0; private dragging = false;
  private dim = new Map<string, number>(KIND_IDS.map((k) => [k, 0] as [string, number]).concat([["ribbon", 0]]));
  private anchors = new Map<LabelId, T.Vector3>();
  private ribbonAim = new T.Color("#d2571d"); private vaseAim = new T.Color("#8f9f93");

  constructor(private canvas: HTMLCanvasElement, private slots: Slots, private calm: boolean, font: string) {
    const r = (this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }));
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.scene.environment = windowLight(r); this.scene.environmentIntensity = 0.6;
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 3.5; s.shadow.bias = -0.0008; s.shadow.normalBias = 0.015;
    Object.assign(s.shadow.camera, { left: -4.2, right: 4.2, top: 4.4, bottom: -4.4, near: 0.5, far: 22 }); s.position.multiplyScalar(1.6); s.target.position.set(0, -0.8, -0.4);
    this.floor = new T.Mesh(new T.PlaneGeometry(14, 10), new T.ShadowMaterial({ color: "#0a1440", opacity: 0.2 }));
    this.floor.material.onBeforeCompile = (s) => { // the cast shadow melts away before it reaches the text
      s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vAt;\nvoid main() { vAt = position.xy;");
      s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec2 vAt;\nvoid main() {").replace("#include <tonemapping_fragment>", "gl_FragColor.a *= 1. - smoothstep(1.1, 2.7, length(vAt - vec2(.3, 0.)));\n#include <tonemapping_fragment>");
    };
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = FLOOR; this.floor.receiveShadow = true;
    this.card = new Card(font); this.vase.position.y = -7;
    this.turn.add(this.ribbon.mesh, this.vase);
    this.scene.add(s, s.target, this.turn, this.floor, this.blob, this.card.mesh);
    DATA.items.forEach((it, i) => this.live.push({ id: `s${i}`, kind: it.kind as KindId, variant: it.variant, slot: i, k: 1, on: true, story: i }));
  }

  async load() {
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
    const g = await l.loadAsync(`${BASE}/3d/flowers.glb`), done = new Set<T.Material>();
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh) return;
      const mat = m.material as T.MeshStandardMaterial;
      if (!done.has(mat)) { done.add(mat); softenPetal(mat); for (const t of [mat.map, mat.normalMap]) if (t) t.anisotropy = 8; }
      const im = new T.InstancedMesh(m.geometry, mat, MAX_STEMS); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0;
      im.setColorAt(0, new T.Color(1, 1, 1)); this.turn.add(im);
      const stem = m.name.startsWith("stem_");
      (stem ? this.stems : this.heads).set(stem ? m.name.slice(5) : m.name, { m: im, base: m.matrixWorld.clone() });
    });
    this.measure(); this.readScroll(); this.progress = this.target;
    // compile and upload everything while the still picture is on screen
    this.pose(0); for (const x of [...this.heads.values(), ...this.stems.values()]) x.m.count = Math.max(1, x.m.count);
    await this.r.compileAsync(this.scene, this.cam);
    this.render(); this.ready = true;
    addEventListener("scroll", this.onScroll, { passive: true }); addEventListener("resize", this.onResize); addEventListener("pointermove", this.onPointer, { passive: true }); document.addEventListener("visibilitychange", this.onScroll);
    this.wake();
  }
  dispose() {
    cancelAnimationFrame(this.raf); removeEventListener("scroll", this.onScroll); removeEventListener("resize", this.onResize); removeEventListener("pointermove", this.onPointer); document.removeEventListener("visibilitychange", this.onScroll);
    this.r.dispose(); this.ready = false;
  }

  // ---- input
  private target = 0;
  private onScroll = () => { this.readScroll(); this.wake(); };
  private onResize = () => { this.measure(); this.readScroll(); this.wake(); };
  private onPointer = (e: PointerEvent) => {
    if (this.calm || e.pointerType === "touch") return;
    this.aimYaw = (e.clientX / this.w - 0.5) * 2 * (8 * Math.PI / 180); this.aimPitch = (e.clientY / this.h - 0.5) * 0.09; this.wake();
  };
  grab(on: boolean) { this.dragging = on; this.wake(); }
  spin(dx: number) { this.drag += dx * 0.009; this.wake(); }
  measure() {
    const { canvas, slots } = this; this.w = canvas.clientWidth; this.h = canvas.clientHeight;
    const sy = scrollY, st = slots.story.getBoundingClientRect(), view = (slots.scenes[0].closest("[data-view]") as HTMLElement).getBoundingClientRect();
    this.storyTop = st.top + sy; this.storyLen = Math.max(1, st.height - view.height);
    this.rects = slots.scenes.map((e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top - view.top + b.height / 2, w: b.width, h: b.height }; });
    this.size();
  }
  private size() {
    const cap = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (this.w * this.h)));
    if (!this.dpr0 || this.dpr > cap) this.dpr = cap;
    this.dpr0 = cap; this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false);
  }
  private dpr0 = 0;
  private readScroll() {
    const p = clamp((scrollY - this.storyTop) / this.storyLen);
    this.target = this.calm ? (p < 0.33 ? 0 : p < 0.7 ? 0.62 : 1) : p;
    if (this.calm) this.progress = this.target;
  }

  // ---- what the page can change
  select(id: LabelId | null) { this.selected = id; this.wake(); }
  setText(t: string) { this.card.text(t); this.wake(); }
  setColors(ribbon: string, vase: string) { const c = this.ribbonAim.set(ribbon); c.setRGB(Math.min(1, c.r * 1.7), Math.min(1, c.g * 1.5), Math.min(1, c.b * 1.5)); // silk returns less light than a flat swatch
    this.vaseAim.set(vase); this.wake(); }
  setStems(list: Stem[]) {
    for (const l of this.live) l.on = list.some((s) => s.id === l.id);
    for (const s of list) if (!this.live.some((l) => l.id === s.id)) this.live.push({ ...s, k: 0, on: true, story: -1 });
    this.wake();
  }
  /** Screen position of the point a label is tied to. */
  anchor(id: LabelId, out: { x: number; y: number }) {
    const a = this.anchors.get(id); if (!a) return false;
    P.copy(a).applyMatrix4(this.turn.matrixWorld).project(this.cam); out.x = (P.x * 0.5 + 0.5) * this.w; out.y = (0.5 - P.y * 0.5) * this.h; return true;
  }
  stats() { return { dpr: this.dpr, calls: this.r.info.render.calls, tris: this.r.info.render.triangles, running: !!this.raf }; }

  // ---- loop: runs while something moves, then stops
  wake(ms = 7000) { this.awake = Math.max(this.awake, performance.now() + (this.calm ? 400 : ms)); if (!this.raf && this.ready && !document.hidden) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => {
    const raw = this.last ? now - this.last : 16.7, dt = Math.min(raw, 50) / 1000; if (this.last) this.quality(raw); this.last = now; this.time += dt;
    const e = 1 - Math.exp(-dt / SMOOTH);
    this.progress += (this.target - this.progress) * e; if (Math.abs(this.target - this.progress) < 0.00005) this.progress = this.target;
    const soft = 1 - Math.exp(-dt / 0.16);
    if (!this.dragging) this.drag += (Math.round(this.drag / (Math.PI * 2)) * Math.PI * 2 - this.drag) * (1 - Math.exp(-dt / 0.38));
    this.yaw += (this.aimYaw - this.yaw) * soft; this.pitch += (this.aimPitch - this.pitch) * soft;
    this.pose(dt); this.render(); this.onFrame?.();
    const busy = now < this.awake || this.live.some((l) => l.k !== this.goal(l)) || this.dragging;
    this.raf = busy && !document.hidden ? requestAnimationFrame(this.tick) : 0;
  };
  /** Too slow for a while: fewer pixels, never fewer frames. */
  private quality(ms: number) {
    if (ms > 200) return;
    this.slow = this.slow * 0.94 + (ms > 21 ? 0.06 : 0); this.fast = ms < 18 ? this.fast + 1 : 0;
    if (this.slow > 0.6 && this.dpr > 0.6) { this.dpr = Math.max(0.6, this.dpr * 0.82); this.slow = 0; this.size(); }
    else if (this.fast > 420 && this.dpr < this.dpr0 * 0.95 && this.tries < 2) { this.tries++; this.fast = 0; this.dpr = Math.min(this.dpr0, this.dpr * 1.15); this.size(); }
  }
  private tries = 0;
  private goal(l: Live) { return this.progress < 0.9995 ? (l.story >= 0 ? 1 : 0) : l.on ? 1 : 0; }

  private pose(dt: number) {
    const p = this.progress, n = DATA.items.length, sway = this.calm ? 0 : clamp((this.awake - performance.now()) / 2500), t = this.time;
    const u = untie(p), apart = smooth(u) * (1 - ramp(p, 0.65, 0.7));
    for (const [k, v] of this.dim) { const aim = this.selected ? (this.selected === k ? -1 : 1) : 0; this.dim.set(k, this.calm ? aim : v + (aim - v) * (1 - Math.exp(-dt / 0.12))); }
    for (const x of this.heads.values()) x.m.count = 0; for (const x of this.stems.values()) x.m.count = 0;
    const lead = new Set<string>();
    for (const l of this.live) {
      const kind = KINDS[l.kind], branch = l.kind === "eucalyptus", goal = this.goal(l);
      if (l.k !== goal) l.k = this.calm ? goal : clamp(l.k + Math.sign(goal - l.k) * dt / 1.15);
      if (l.k <= 0) continue;
      const it = l.story >= 0 ? DATA.items[l.story] : null;
      if (l.k >= 1 && it) poseAt(O, it.poses, l.story, n, p);
      else { const b = branch ? DATA.slots[l.slot].branch : DATA.slots[l.slot].flower; plunge(O, b, smooth((l.k - 0.42) / 0.58), 5.5 * (1 - smooth(l.k / 0.5)) ** 1.6); }
      const seed = l.slot * 1.7;
      if (sway) { E.set(Math.sin(t * 0.8 + seed) * 0.012 * sway, 0, Math.sin(t * 0.65 + seed * 2) * 0.014 * sway); Q.setFromEuler(E); O.q.multiply(Q); }
      const first = !lead.has(l.kind) && l.story >= 0; if (first) lead.add(l.kind);
      const d = this.dim.get(l.kind)!, own = -Math.min(0, d) * apart;
      if (first && own > 0) { O.p.z += 2.1 * own; O.p.x *= 1 - 0.06 * own; O.s *= 1 + 0.06 * own; }
      const shade = 1 - 0.52 * Math.max(0, d) * apart - (!first && this.selected === l.kind ? 0.52 * own : 0), warm = l.slot * 0.37;
      if (it) C.setRGB(it.tint[0], it.tint[1], it.tint[2]); else C.setRGB(0.97 + 0.05 * Math.sin(warm), 0.97 + 0.05 * Math.sin(warm * 3), 0.97 + 0.05 * Math.cos(warm * 2));
      C.multiplyScalar(shade); S.setScalar(O.s); M.compose(O.p, O.q, S);
      this.push(this.stems.get(l.kind), M, C);
      E.set(kind.nod, l.slot * (branch ? 1.3 : 0), 0); N.makeRotationFromEuler(E).setPosition(0, 0, kind.reach);
      if (!branch) { R.makeRotationY(l.slot * 2.1); N.multiply(R); }
      M.multiply(N);
      if (first) { const a = this.anchors.get(l.kind) ?? new T.Vector3(); this.anchors.set(l.kind, a.set(0, branch ? 1.25 : 0.22, 0).applyMatrix4(M)); }
      this.push(this.heads.get(kind.heads[l.variant % kind.heads.length]), M, C);
    }
    this.live = this.live.filter((l) => l.k > 0 || l.on || l.story >= 0);
    for (const x of [...this.heads.values(), ...this.stems.values()]) { x.m.instanceMatrix.needsUpdate = true; if (x.m.instanceColor) x.m.instanceColor.needsUpdate = true; x.m.visible = x.m.count > 0; }

    this.ribbon.update(u, bowIn(p), sway, t);
    const rm = this.ribbon.mesh.material, soft = dt ? 1 - Math.exp(-dt / 0.15) : 1, rd = this.dim.get("ribbon")!;
    this.ribbonNow.lerp(this.ribbonAim, soft); rm.color.copy(this.ribbonNow).multiplyScalar(1 - 0.5 * Math.max(0, rd) * apart); this.vase.material.color.lerp(this.vaseAim, soft);
    this.anchors.set("ribbon", this.ribbon.anchor(this.anchors.get("ribbon") ?? new T.Vector3()));

    const vi = vaseIn(p), ci = cardIn(p), [v] = [DATA.vase[2]], c = DATA.card[2], c0 = DATA.card[1];
    this.vase.position.set(v.p[0], FLOOR - 4.1 * (1 - vi), v.p[2]); this.vase.visible = vi > 0;
    const cm = this.card.mesh; cm.visible = ci > 0; cm.position.fromArray(c0.p).lerp(P.fromArray(c.p), ci); cm.quaternion.fromArray(c.q);
    this.turn.rotation.set(this.calm ? 0 : this.pitch, this.yaw + this.drag, 0);
    const ground = Math.max(1 - smooth(u * 1.6), ramp(p, 0.7, 0.78)); this.floor.material.opacity = (vi > 0 ? 0.13 : 0.07) * ground; this.floor.visible = ground > 0;
    this.blob.visible = ground > 0; (this.blob.material as T.MeshBasicMaterial).opacity = 0.62 * ground; this.blob.position.set(0.12, FLOOR + 0.004, -0.02); this.blob.scale.set(vi > 0 ? 2.5 : 1.5, vi > 0 ? 1.9 : 1.1, 1);
  }
  private ribbonNow = new T.Color("#d2571d");
  private push(x: { m: T.InstancedMesh; base: T.Matrix4 } | undefined, m: T.Matrix4, c: T.Color) { if (!x) return; R.multiplyMatrices(m, x.base); x.m.setMatrixAt(x.m.count, R); x.m.setColorAt(x.m.count, c); x.m.count++; }

  /** Interpolates framing between the page slots, so layout is decided in CSS alone. */
  private frame() {
    const p = this.progress, h = this.h, top = Math.max(0, this.storyTop - scrollY), out = Math.max(0, scrollY - this.storyTop - this.storyLen);
    const see = (r: Rect, v: (typeof VIEW)[number], dy: number) => { const unit = Math.min(r.w, r.h) / v.u; return { x: r.x - v.x * unit, y: r.y + dy, unit, wy: v.y }; };
    const get = (i: number) => see(this.rects[i], VIEW[i], top - out);
    const free = (e: HTMLElement, i: number) => { const b = e.getBoundingClientRect(); return { top: b.top, f: see({ x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }, VIEW[i], 0) }; };
    const mix = (a: ReturnType<typeof get>, b: ReturnType<typeof get>, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, unit: a.unit + (b.unit - a.unit) * k, wy: a.wy + (b.wy - a.wy) * k });
    let f = mix(get(0), get(1), ramp(p, 0.25, 0.42)); if (p > 0.6) { f = mix(f, get(2), ramp(p, 0.64, 0.82)); const back = ramp(p, 0.65, 0.73) * (1 - ramp(p, 0.84, 0.95)); f.unit *= 1 - 0.17 * back; f.wy += 0.3 * back; } // step back while stems hang above the vase
    if (out > 0) { // from the end of the story into the builder, then the order form
      const form = free(this.slots.form, 4);
      f = form.top < h * 1.05 ? form.f : mix(f, free(this.slots.builder, 3).f, smooth(out / (h * 0.9)));
    }
    return f;
  }
  private render() {
    const { cam, w, h } = this, f = this.frame(), reach = f.unit * 3.6;
    const seen = f.y > -reach && f.y < h + reach; this.canvas.style.visibility = seen ? "" : "hidden"; if (!seen) return;
    cam.fov = (2 * Math.atan(h / 2 / f.unit / DIST) * 180) / Math.PI; cam.aspect = w / h;
    cam.position.set(0, f.wy + Math.sin(PITCH) * DIST, Math.cos(PITCH) * DIST); cam.lookAt(0, f.wy, 0);
    cam.setViewOffset(w, h, w / 2 - f.x, h / 2 - f.y, w, h); cam.updateMatrixWorld(); this.scene.updateMatrixWorld();
    this.r.render(this.scene, cam);
  }
}
const O: Out = { p: new T.Vector3(), q: new T.Quaternion(), s: 1 }, P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(), S = new T.Vector3(), M = new T.Matrix4(), N = new T.Matrix4(), R = new T.Matrix4();
