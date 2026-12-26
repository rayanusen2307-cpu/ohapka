const TIPS = [
  ["Подрежь стебли", "Отрежь пару сантиметров острым ножом или секатором и сразу поставь цветы в чистую воду."],
  ["Убери нижние листья", "В воде они загнивают, и бактерии забивают срезы. Всё, что ниже кромки воды, лучше снять."],
  ["Меняй воду", "Раз в два-три дня. Заодно вымой вазу и обнови срезы."],
  ["Поставь подальше от фруктов", "Спелые плоды выделяют этилен, от него многие цветы вянут быстрее. Прямое солнце и батарея тоже ни к чему."],
];
const BY = "https://creativecommons.org/licenses/by/4.0/deed.ru";
const MODELS = [
  { t: "Rose Scan", a: "Bandit", u: "https://sketchfab.com/3d-models/rose-scan-48bc8f9448184489807301064d5dd538", w: "садовая роза; сетка упрощена, цвет перенесён на вершины" },
  { t: "Cosmos Flower", a: "Lassi Kaukonen", u: "https://sketchfab.com/3d-models/cosmos-flower-a7b24492647640ab9c0efcd58995df7f", w: "лепестки скана: прожилки, рельеф и край; из них собраны ранункулюс, анемон, мак и геллеборус" },
  { t: "Flowers", a: "rahumbarger27", u: "https://sketchfab.com/3d-models/flowers-2aa7264393544dc98f7b2e74857e6952", w: "две ветки эвкалипта; упрощены и перекрашены" },
];

export function Care() {
  return (
    <section className="care" aria-labelledby="care-h">
      <h2 id="care-h">Как ухаживать</h2>
      <ol>{TIPS.map(([h, t]) => <li key={h}><h3>{h}</h3><p>{t}</p></li>)}</ol>
      <p className="source">Сверено с памятками университетов <a href="https://extension.illinois.edu/news-releases/care-fresh-cut-flowers">Иллинойса</a> и&nbsp;<a href="https://extension.msstate.edu/publications/mississippi-grown-cut-flowers-care-guide">Миссисипи</a>.</p>
    </section>
  );
}

export function Footer() {
  return (
    <footer>
      <p className="mark">Концепт для портфолио. Студия вымышленная.</p>
      <div>
        <h2>Модели</h2>
        <ul>{MODELS.map((m) => <li key={m.t}><a href={m.u}>{m.t}</a>, {m.a}, <a href={BY}>CC&nbsp;BY&nbsp;4.0</a>. Изменено: {m.w}.</li>)}</ul>
        <p>Ваза, лента, стебли и карточка сделаны для этого сайта. Шрифты Yeseva One, Great Vibes и Onest, лицензия SIL OFL.</p>
      </div>
    </footer>
  );
}
