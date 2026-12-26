"use client";
import { BASE } from "@/lib/base";
import { KINDS, KIND_IDS, MAX_STEMS, MIN_STEMS, RIBBONS, VASES, type KindId } from "@/data/flowers";
import type { Stem } from "@/lib/three/stage";

const stemsWord = (n: number) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? "стебель" : a > 1 && a < 5 && (b < 12 || b > 14) ? "стебля" : "стеблей"; };
type Props = { stems: Stem[]; add: (k: KindId) => void; remove: (k: KindId) => void; ribbon: number; setRibbon: (i: number) => void; vase: number; setVase: (i: number) => void; flat: boolean };

function Swatches({ title, name, list, value, set }: { title: string; name: string; list: readonly (readonly [string, string])[]; value: number; set: (i: number) => void }) {
  return (
    <fieldset className="swatches"><legend>{title}: <b>{list[value][0]}</b></legend>
      {list.map(([label, color], i) => (
        <label key={label}><input type="radio" name={name} checked={value === i} onChange={() => set(i)} /><span style={{ background: color }} /><span className="sr">{label}</span></label>
      ))}
    </fieldset>
  );
}

export default function Builder({ stems, add, remove, ribbon, setRibbon, vase, setVase, flat }: Props) {
  const count = (k: KindId) => stems.filter((s) => s.kind === k).length, n = stems.length;
  const price = stems.reduce((s, x) => s + KINDS[x.kind].price, 0);
  return (
    <section className="builder" id="builder" aria-labelledby="builder-h">
      <div className="slot-builder"><div className="slot" data-slot="builder">{flat && <img src={`${BASE}/img/scene-3.webp`} alt="Букет в вазе" width={1200} height={1200} loading="lazy" />}</div></div>
      <div className="panel">
        <h2 id="builder-h">Собери свой букет</h2>
        <ul className="counts">
          {KIND_IDS.map((k) => (
            <li key={k}>
              <img src={`${BASE}/img/thumb-${k}.webp`} alt="" width={112} height={112} loading="lazy" /><span className="name">{KINDS[k].name}</span><span className="each">{KINDS[k].price}&nbsp;₽</span>
              <button type="button" aria-label={`Убрать: ${KINDS[k].name}`} disabled={!count(k) || n <= MIN_STEMS} onClick={() => remove(k)}>−</button>
              <output aria-label={`${KINDS[k].name}, количество`}>{count(k)}</output>
              <button type="button" aria-label={`Добавить: ${KINDS[k].name}`} disabled={n >= MAX_STEMS} onClick={() => add(k)}>+</button>
            </li>
          ))}
        </ul>
        <div className="choice"><Swatches title="Лента" name="ribbon" list={RIBBONS} value={ribbon} set={setRibbon} /><Swatches title="Ваза" name="vase" list={VASES} value={vase} set={setVase} /></div>
        <div className="sum" role="status">
          <p><b>{n} {stemsWord(n)}</b>{n >= MAX_STEMS ? ", больше в вазу не войдёт" : n <= MIN_STEMS ? ", меньше трёх уже не букет" : ""}</p>
          <p className="list">{KIND_IDS.filter(count).map((k) => `${KINDS[k].name} ${count(k)}`).join(", ")}</p>
          <p className="price">≈ {price.toLocaleString("ru-RU")}&nbsp;₽ <small>пример</small></p>
        </div>
      </div>
    </section>
  );
}
