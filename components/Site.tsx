"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BOUQUET, MAX_STEMS, RIBBONS, VASES, type KindId } from "@/data/flowers";
import type { LabelId, Stage, Stem } from "@/lib/three/stage";
import Builder from "./Builder";
import { Care, Footer } from "./Care";
import OrderForm from "./OrderForm";
import Closer from "./Closer";
import Story, { Bar, LABELS } from "./Story";

const START: Stem[] = BOUQUET.map(([kind, variant], i) => ({ id: `s${i}`, kind, variant, slot: i }));
export const WISH = "Пусть дома пахнет весной";
const useBrowserLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** Moves the page itself: colour wash, menu, which text is on. Runs before the 3D is ready as well.
 *  Values go straight to the few elements that use them: a variable on the root would restyle the whole page every frame. */
function painter(root: HTMLElement) {
  const wash = [...root.querySelectorAll<HTMLElement>(".wash, .bar.ink")], steps = [1, 2, 3].map((i) => [...root.querySelectorAll<HTMLElement>(`.bar:not(.real) [data-i="${i}"]`)]), old = new Map<string, string>();
  const put = (key: string, v: string, set: (v: string) => void) => { if (old.get(key) !== v) { old.set(key, v); set(v); } };
  return (p: number) => {
    put("wash", clamp((p - 0.25) / 0.13).toFixed(4), (v) => wash.forEach((e) => e.style.setProperty("--wash", v)));
    ([[0, 0.27], [0.27, 0.65], [0.65, 0.96]] as const).forEach(([a, b], i) => put(`s${i}`, clamp((p - a) / (b - a)).toFixed(2), (v) => steps[i].forEach((e) => e.style.setProperty("--s", v))));
    put("scene", p < 0.27 ? "1" : p < 0.41 ? "1-2" : p < 0.65 ? "2" : p < 0.72 ? "2-3" : "3", (v) => { root.dataset.scene = v; });
    put("set", p > 0.955 ? "yes" : "no", (v) => { root.dataset.set = v; });
  };
}

export default function Site() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null);
  const [mode, setMode] = useState<"wait" | "3d" | "flat">("wait");
  const [stems, setStems] = useState(START);
  const [ribbon, setRibbon] = useState(0), [vase, setVase] = useState(0), [wish, setWish] = useState("");
  const [picked, setPicked] = useState<LabelId | null>(null), [seated, setSeated] = useState(false);
  const serial = useRef(0);

  useBrowserLayout(() => {
    const el = root.current!, $ = (s: string) => el.querySelector<HTMLElement>(s)!, story = $("[data-story]"), view = $("[data-view]");
    const labels = LABELS.map((l) => ({ id: l.id, box: $(`[data-label="${l.id}"]`), line: el.querySelector<SVGPathElement>(`[data-line="${l.id}"]`)!, x: 0, y: 0, off: "", op: "", side: l.side }));
    const at = { x: 0, y: 0 };
    const paint = painter(el);
    let small = false;
    const measure = () => {
      const v = view.getBoundingClientRect(); small = getComputedStyle(view).getPropertyValue("--one-label").trim() === "1";
      for (const l of labels) { const b = (l.box.firstElementChild as HTMLElement).getBoundingClientRect(); l.x = small ? b.left + b.width / 2 : l.side === "left" ? b.right + 10 : b.left - 10; l.y = b.top - v.top + (small ? -4 : 26); }
    };
    const raw = () => clamp((scrollY - story.offsetTop) / Math.max(1, story.offsetHeight - view.offsetHeight));
    let last = -1;
    const draw = () => {
      const s = stage.current?.ready ? stage.current : null, p = s ? s.progress : raw();
      paint(p); setSeated(p > 0.955);
      if (p === last && !s) return;
      last = p;
      const shift = p > 0.43 && p < 0.66 ? view.getBoundingClientRect().top : 0;
      labels.forEach((l, i) => {
        const from = 0.43 + i * 0.024, k = s && p < 0.66 ? clamp((p - from) / 0.03) : 0, on = small ? k > 0 && p < from + (i === labels.length - 1 ? 1 : 0.024) : k > 0.55;
        const was = on ? "yes" : "no"; if (l.box.dataset.on !== was) l.box.dataset.on = was;
        const off = String(1 - (small && !on ? 0 : k)), op = (small ? on : k > 0) ? "1" : "0"; if (l.off !== off) l.line.style.strokeDashoffset = l.off = off; if (l.op !== op) l.line.style.opacity = l.op = op;
        if (k > 0 && s?.anchor(l.id, at)) { const y = at.y - shift, mx = small ? l.x : (l.x + at.x) / 2, my = small ? (l.y + y) / 2 : l.y; l.line.setAttribute("d", `M${at.x.toFixed(1)} ${y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${l.x.toFixed(1)} ${l.y.toFixed(1)}`); }
      });
    };
    measure(); draw();
    const onScroll = () => { if (!stage.current?.ready) draw(); }, onSize = () => { measure(); last = -1; draw(); };
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onSize); document.fonts.ready.then(onSize);

    let gone = false;
    (async () => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl || new URLSearchParams(location.search).has("flat")) { setMode("flat"); return; }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      const born = performance.now();
      try {
        const { Stage } = await import("@/lib/three/stage");
        const font = getComputedStyle(document.documentElement).getPropertyValue("--script"); await document.fonts.load(`80px ${font}`, WISH).catch(() => {});
        if (gone) return;
        const s = new Stage(canvas.current!, { story, scenes: [0, 1, 2].map((i) => $(`[data-slot="${i}"]`)), builder: $('[data-slot="builder"]'), form: $('[data-slot="form"]') }, matchMedia("(prefers-reduced-motion: reduce)").matches, font);
        s.setText(WISH); await s.load();
        if (gone) return s.dispose();
        stage.current = s; s.onFrame = draw; (window as unknown as { __stage: Stage }).__stage = s; draw();
        // let the first picture finish coming into focus before the live one takes over
        setTimeout(() => !gone && setMode("3d"), Math.max(0, 1250 - (performance.now() - born)));
      } catch (e) { console.warn("3D не запустилось, показываю снимки", e); setMode("flat"); }
    })();
    return () => { gone = true; removeEventListener("scroll", onScroll); removeEventListener("resize", onSize); stage.current?.dispose(); stage.current = null; };
  }, []);

  useEffect(() => { stage.current?.setStems(stems); }, [stems, mode]);
  useEffect(() => { stage.current?.setColors(RIBBONS[ribbon][1], VASES[vase][1]); }, [ribbon, vase, mode]);
  useEffect(() => { stage.current?.setText(wish.trim() || WISH); }, [wish, mode]);
  useEffect(() => { stage.current?.select(picked); }, [picked, mode]);

  const add = (kind: KindId) => setStems((list) => {
    if (list.length >= MAX_STEMS) return list;
    const used = new Set(list.map((s) => s.slot)), slot = Array.from({ length: MAX_STEMS }, (_, i) => i).find((i) => !used.has(i))!;
    return [...list, { id: `b${++serial.current}`, kind, variant: list.filter((s) => s.kind === kind).length, slot }];
  });
  const remove = (kind: KindId) => setStems((list) => { const i = list.findLastIndex((s) => s.kind === kind); return i < 0 ? list : list.filter((_, j) => j !== i); });
  const pick = useCallback((id: LabelId | null) => setPicked(id), []);
  /** A label reached with Tab is brought on screen. */
  const reveal = useCallback(() => { const el = root.current!, st = el.querySelector<HTMLElement>("[data-story]")!, v = el.querySelector<HTMLElement>("[data-view]")!; if (el.dataset.scene !== "2") scrollTo(0, st.offsetTop + (st.offsetHeight - v.offsetHeight) * 0.625); }, []);

  const go = (p: number) => { const el = root.current!, st = el.querySelector<HTMLElement>("[data-story]")!, v = el.querySelector<HTMLElement>("[data-view]")!; scrollTo({ top: st.offsetTop + (st.offsetHeight - v.offsetHeight) * p, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <div ref={root} className="site" data-mode={mode} data-scene="1" data-set="no">
      <a className="skip" href="#builder">Сразу к сборке букета</a>
      <div className="back" aria-hidden="true"><Bar ghost className="white" /><div className="word">Охапка</div><div className="wash" /></div>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      <main>
        <Story go={go} picked={picked} pick={pick} reveal={reveal} seated={seated || mode === "flat"} grab={(on) => stage.current?.grab(on)} spin={(d) => stage.current?.spin(d)} flat={mode === "flat"} />
        <Builder stems={stems} add={add} remove={remove} ribbon={ribbon} setRibbon={setRibbon} vase={vase} setVase={setVase} flat={mode === "flat"} />
        <Closer />
        <Care />
        <OrderForm wish={wish} setWish={setWish} flat={mode === "flat"} />
      </main>
      <Footer />
    </div>
  );
}
