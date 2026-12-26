"use client";
import { BASE } from "@/lib/base";
import { useState } from "react";

type Field = "name" | "phone" | "date" | "wish";
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export function check(v: Record<Field, string>, now = today()): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {}, digits = v.phone.replace(/\D/g, "");
  if (!v.name.trim()) e.name = "Напиши, как к тебе обращаться";
  if (!digits) e.phone = "Нужен номер телефона"; else if (digits.length < 10 || digits.length > 15 || /[^\d\s()+\-.]/.test(v.phone)) e.phone = "Проверь номер: должно быть от 10 до 15 цифр";
  if (!v.date) e.date = "Выбери день"; else if (v.date < now) e.date = "Этот день уже прошёл";
  if (v.wish.length > 90) e.wish = "На карточку помещается до 90 знаков";
  return e;
}

export default function OrderForm({ wish, setWish, flat }: { wish: string; setWish: (s: string) => void; flat: boolean }) {
  const [v, setV] = useState({ name: "", phone: "", date: "" }), [err, setErr] = useState<ReturnType<typeof check>>({}), [sent, setSent] = useState(false);
  const put = (k: Field, x: string) => { setSent(false); if (k === "wish") setWish(x); else setV((o) => ({ ...o, [k]: x })); if (err[k]) setErr((e) => ({ ...e, [k]: check({ ...v, wish, [k]: x })[k] })); };
  const field = (k: Field) => ({ id: `f-${k}`, name: k, "aria-invalid": !!err[k], "aria-describedby": err[k] ? `e-${k}` : undefined, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => put(k, e.target.value) });
  const fault = (k: Field) => <span className="error" id={`e-${k}`}>{err[k]}</span>;
  return (
    <section className="order" id="order" aria-labelledby="order-h">
      <div className="slot-form"><div className="slot" data-slot="form">{flat && <img src={`${BASE}/img/scene-3.webp`} alt="" width={1200} height={1200} loading="lazy" />}</div></div>
      <form className="panel" noValidate onSubmit={(e) => {
        e.preventDefault(); const bad = check({ ...v, wish }); setErr(bad); const first = (["name", "phone", "date", "wish"] as Field[]).find((k) => bad[k]);
        setSent(!first); if (first) document.getElementById(`f-${first}`)!.focus();
      }}>
        <h2 id="order-h">Подпиши карточку</h2>
        <div className="field wide"><label htmlFor="f-wish">Текст карточки</label><textarea {...field("wish")} rows={2} maxLength={90} value={wish} placeholder="Пусть дома пахнет весной" />{fault("wish")}</div>
        <div className="field"><label htmlFor="f-name">Имя</label><input {...field("name")} autoComplete="given-name" value={v.name} />{fault("name")}</div>
        <div className="field"><label htmlFor="f-phone">Телефон</label><input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} placeholder="+7 900 000-00-00" />{fault("phone")}</div>
        <div className="field"><label htmlFor="f-date">Дата</label><input {...field("date")} type="date" value={v.date} />{fault("date")}</div>
        <div className="field send"><button className="button">Отправить</button></div>
        <p className="sent" role="status">{sent && "Это демо, заказ никуда не отправлен."}</p>
      </form>
    </section>
  );
}
