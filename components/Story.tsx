"use client";
import { BASE } from "@/lib/base";
import { useRef } from "react";
import { BOUQUET, KINDS, RIBBON } from "@/data/flowers";
import type { LabelId } from "@/lib/three/stage";

export const LABELS: { id: LabelId; side: "left" | "right" }[] = [
  { id: "rose", side: "left" }, { id: "ranunculus", side: "right" }, { id: "anemone", side: "left" }, { id: "hellebore", side: "right" },
  { id: "poppy", side: "left" }, { id: "eucalyptus", side: "right" }, { id: "ribbon", side: "right" },
];
export const SCENES: [string, number][] = [["Букет", 0], ["Состав", 0.62], ["Ваза", 1]];
/** The menu is drawn twice, white on blue and dark on light, and the slanted edge cuts between them. */
export function Bar({ ghost, className, go }: { ghost?: boolean; className: string; go?: (p: number) => void }) {
  return (
    <div className={`bar ${className}`} aria-hidden={ghost || undefined}>
      <span className="brand">Охапка</span>
      <div className="scenes" role={ghost ? undefined : "group"} aria-label={ghost ? undefined : "Сцены"}>
        {SCENES.map(([t, p], i) => ghost ? <span key={t} data-i={i + 1}>{t}</span> : <button key={t} type="button" data-i={i + 1} onClick={() => go!(p)}>{t}</button>)}
      </div>
      {ghost ? <div className="links"><span>Вблизи</span><span>Уход</span><span>Карточка</span></div>
        : <nav className="links" aria-label="Разделы"><a href="#closer">Вблизи</a><a href="#care">Уход</a><a href="#order">Карточка</a></nav>}
    </div>
  );
}
const inBouquet = (id: LabelId) => { const n = BOUQUET.filter(([k]) => k === id).length; return n ? `, ${n} ${n === 1 ? "стебель" : n < 5 ? "стебля" : "стеблей"}` : ""; };
type Props = { go: (p: number) => void;  picked: LabelId | null; pick: (id: LabelId | null) => void; reveal: () => void; seated: boolean; grab: (on: boolean) => void; spin: (dx: number) => void; flat: boolean };

export default function Story({ go, picked, pick, reveal, seated, grab, spin, flat }: Props) {
  const x = useRef<number | null>(null);
  const end = () => { if (x.current !== null) { x.current = null; grab(false); } };
  return (
    <section className="story" data-story>
      <div className="view" data-view>
        <div className="grip" aria-hidden="true"
          onPointerDown={(e) => { if (e.button) return; x.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); grab(true); }}
          onPointerMove={(e) => { if (x.current === null) return; spin(e.clientX - x.current); x.current = e.clientX; }}
          onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />
        <div className="slot slot-0" data-slot="0">
          <picture><source media="(max-width: 700px)" srcSet={`${BASE}/img/scene-1-small.webp`} /><img src={`${BASE}/img/scene-1.webp`} alt="Букет из роз, ранункулюсов, анемонов, маков и геллеборуса, перевязанный медной лентой" width={1200} height={1200} fetchPriority="high" /></picture>
        </div>
        <div className="slot slot-1" data-slot="1">{flat && <img src={`${BASE}/img/scene-2.webp`} alt="Тот же букет, разложенный на отдельные цветы, между ними вьётся лента" width={1200} height={1200} />}</div>
        <div className="slot slot-2" data-slot="2">{flat && <img src={`${BASE}/img/scene-3.webp`} alt="Букет стоит в серо-зелёной вазе, рядом карточка с пожеланием" width={1200} height={1200} />}</div>

        <Bar ghost className="ink" /><Bar className="real" go={go} />
        <div className="text text-1">
          <h1><span className="row"><span>Развяжи</span></span><span className="row"><span>и посмотри</span></span></h1>
          <div className="aside"><p>Шесть растений и&nbsp;одна лента. Листай вниз, и&nbsp;букет разойдётся на&nbsp;отдельные стебли.</p><a className="button light" href="#builder">Собрать букет</a></div>
        </div>
        <div className="text text-2">
          <h2>Здесь нет лишнего</h2>
          <p>Каждый стебель взят за&nbsp;характер.<br />Вместе их&nbsp;держит одна лента.</p>
        </div>
        <svg className="lines" aria-hidden="true">{LABELS.map((l) => <path key={l.id} data-line={l.id} pathLength={1} strokeDasharray="1" strokeDashoffset="1" />)}</svg>
        <ul className="labels" aria-label="Состав букета">
          {LABELS.map(({ id, side }) => {
            const k = id === "ribbon" ? RIBBON : KINDS[id];
            return (
              <li key={id} data-label={id} data-on="no" className={side}>
                <button type="button" aria-pressed={picked === id} aria-describedby={`note-${id}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && pick(id)} onPointerLeave={(e) => e.pointerType === "mouse" && pick(null)}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { reveal(); pick(id); } }} onBlur={() => pick(null)}
                  onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") pick(picked === id ? null : id); }}>
                  <span className="name">{k.name}</span><span className="latin"><span lang={id === "ribbon" ? "ru" : "la"}>{k.latin}</span><span className="count">{inBouquet(id)}</span></span>
                </button>
                <p id={`note-${id}`} className="note" data-open={picked === id}>{k.note}</p>
              </li>
            );
          })}
        </ul>
        <div className="text text-3">
          <h2>И сразу в&nbsp;вазу</h2>
          <p>Стебли встали свободно, лента завязана на&nbsp;горлышке. Теперь состав можно поменять.</p>
          <button type="button" className="button" disabled={!seated} onClick={() => document.getElementById("builder")!.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>Собрать букет</button>
          <dl className="facts"><div><dt>стеблей</dt><dd>{BOUQUET.length}</dd></div><div><dt>растений</dt><dd>{new Set(BOUQUET.map(([k]) => k)).size}</dd></div><div><dt>лента</dt><dd>1</dd></div></dl>
        </div>
      </div>
    </section>
  );
}
