"use client";
import { useState } from "react";
import { CLOSEUPS, KINDS, KIND_IDS } from "@/data/flowers";
import { BASE } from "@/lib/base";

/** One flower at a time, large enough to count the stamens. */
export default function Closer() {
  const [at, setAt] = useState(0), id = KIND_IDS[at];
  const move = (e: React.KeyboardEvent) => { const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!d) return; e.preventDefault(); const n = (at + d + KIND_IDS.length) % KIND_IDS.length; setAt(n); document.getElementById(`tab-${KIND_IDS[n]}`)!.focus(); };
  return (
    <section className="closer" id="closer" aria-labelledby="closer-h">
      <div className="closer-pic" id="closer-panel" role="tabpanel" aria-labelledby={`tab-${id}`}>
        <img key={id} src={`${BASE}/img/macro-${id}.webp`} alt={`${KINDS[id].name[0].toUpperCase()}${KINDS[id].name.slice(1)} крупным планом`} width={1300} height={1000} loading="lazy" />
      </div>
      <div className="closer-text">
        <h2 id="closer-h">Подойди ближе</h2>
        <p key={id} className="closer-note">{CLOSEUPS[id]}</p>
        <div className="closer-tabs" role="tablist" aria-label="Какой цветок показать" onKeyDown={move}>
          {KIND_IDS.map((k, i) => (
            <button key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={i === at} aria-controls="closer-panel" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>
              <img src={`${BASE}/img/thumb-${k}.webp`} alt="" width={112} height={112} loading="lazy" /><span>{KINDS[k].name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
