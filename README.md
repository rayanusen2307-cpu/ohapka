# Охапка

Концепт сайта цветочной студии: один букет развязывается, раскладывается на цветы и встаёт в вазу. Студия вымышленная.

**Посмотреть: https://rayanusen2307-cpu.github.io/ohapka/**

    npm install
    npm run build && npm start   # http://localhost:3000
    npm run dev                  # разработка
    npm test                     # стебли не задевают вазу, позы непрерывны (Node 22.18+)

- `data/flowers.ts`: виды, тексты, цены, профиль вазы. `data/poses.json`: все позы, пишет `node tools/make-poses.mjs`.
- `lib/motion.ts`: прокрутка → поза. `lib/three/stage.ts`: сцена. `app/globals.css`: вёрстка и рамки, по которым 3D встаёт на место.
- `node tools/posters.mjs <адрес>`: готовые снимки трёх сцен. `node tools/check.mjs state|build|keys|calm|load|fps <адрес>`: проверки в Chrome.
- Каждый push в `main` публикует сайт на GitHub Pages: `.github/workflows/pages.yml`.
- `?flat` в адресе показывает вариант без WebGL.

## Модели (CC BY 4.0)

| Модель | Автор | Что взято |
|---|---|---|
| [Rose Scan](https://sketchfab.com/3d-models/rose-scan-48bc8f9448184489807301064d5dd538) | Bandit | садовая роза: сетка упрощена, цвет и рельеф запечены |
| [Pêche Bonbons Rose 2022 Spring](https://sketchfab.com/3d-models/peche-bonbons-rose-2022-spring-fab8049fff4a4cd98dd3ebf8adcf6689) | Akiko_NAKAMURA | вторая садовая роза, лист убран |
| [Tchaikovsky Rose 20220510](https://sketchfab.com/3d-models/tchaikovsky-rose-20220510-48ed9064870c4f339b7d708d72641b04) | Akiko_NAKAMURA | рисунок жилок листа |
| [Cosmos Flower](https://sketchfab.com/3d-models/cosmos-flower-a7b24492647640ab9c0efcd58995df7f) | Lassi Kaukonen | прожилки, рельеф и край лепестка для ранункулюса, анемона, мака, геллеборуса |
| [Flowers](https://sketchfab.com/3d-models/flowers-2aa7264393544dc98f7b2e74857e6952) | rahumbarger27 | две ветки эвкалипта |

Исходные GLB взяты из набора Objaverse и в проект не входят. Крупные планы и превью рисует `closeups.mjs`. Пересборка моделей: `capture-scan.mjs` → `petal-maps.mjs` → `build-flowers.mjs` в `tools/`.
