/** Species shown on the site. `nod` is how far the head leans off the stem (radians), `reach` how far it moves sideways. */
export type KindId = "ranunculus" | "rose" | "anemone" | "poppy" | "hellebore" | "eucalyptus";
export type Kind = { name: string; latin: string; note: string; price: number; heads: string[]; nod: number; reach: number; len: number };

export const KINDS: Record<KindId, Kind> = {
  ranunculus: { name: "ранункулюс", latin: "Ranunculus asiaticus", note: "Десятки лепестков, тонких, как папиросная бумага.", price: 290, heads: ["ranunculus_peach", "ranunculus_coral", "ranunculus_white"], nod: 0.8, reach: 0.27, len: 2.6 },
  rose: { name: "садовая роза", latin: "Rosa", note: "Раскрывается в вазе постепенно, от края к середине.", price: 420, heads: ["rose", "rose_peche"], nod: 0.72, reach: 0.24, len: 2.6 },
  anemone: { name: "анемон", latin: "Anemone coronaria", note: "На ночь закрывается, утром открывается снова.", price: 310, heads: ["anemone_white", "anemone_wine"], nod: 0.95, reach: 0.28, len: 2.6 },
  poppy: { name: "исландский мак", latin: "Papaver nudicaule", note: "Бутон сбрасывает мохнатый колпачок и расправляет мятые лепестки.", price: 350, heads: ["poppy_yellow", "poppy_peach"], nod: 0.85, reach: 0.28, len: 2.6 },
  hellebore: { name: "геллеборус", latin: "Helleborus", note: "То, что похоже на лепестки, на самом деле чашелистики.", price: 380, heads: ["hellebore_white", "hellebore_wine"], nod: 1.0, reach: 0.28, len: 2.6 },
  eucalyptus: { name: "эвкалипт", latin: "Eucalyptus", note: "Сизый налёт на листьях это природный воск.", price: 180, heads: ["eucalyptus_a", "eucalyptus_b"], nod: 0, reach: 0, len: 1.9 },
};
export const KIND_IDS = Object.keys(KINDS) as KindId[];

/** The bouquet of the story, in the order the stems start moving. [species, head variant] */
export const BOUQUET: [KindId, number][] = [
  ["rose", 0], ["ranunculus", 0], ["anemone", 0], ["poppy", 0], ["hellebore", 1], ["ranunculus", 1], ["anemone", 1],
  ["rose", 1], ["poppy", 1], ["hellebore", 0], ["ranunculus", 2], ["eucalyptus", 0], ["eucalyptus", 1], ["eucalyptus", 0],
];
/** Close-ups: what to look at in each flower. */
export const CLOSEUPS: Record<KindId, string> = {
  ranunculus: "Лепестки лежат рядами. У сердцевины каждый ряд прячет следующий, наружные уже отошли и просвечивают.",
  rose: "Край лепестка розовый, ближе к чашечке цвет становится жёлтым.",
  anemone: "Почти чёрная середина в кольце тычинок. У винного цветка вокруг неё светлый ободок.",
  poppy: "Лепестки мятые и такие тонкие, что на них видна тень соседних.",
  hellebore: "Крапинки сгущаются к основанию, а вокруг тычинок стоят зелёные нектарники.",
  eucalyptus: "Круглые листья с сизым налётом. Они сидят почти вплотную к ветке.",
};
export const RIBBON = { name: "лента", latin: "100 % шёлк", note: "Держит весь букет одним узлом." };
export const RIBBONS = [["медная", "#d2571d"], ["синяя", "#1a3fc0"], ["сливочная", "#e9dcc3"], ["бордовая", "#7a1f35"]] as const;
export const VASES = [["серо-зелёная", "#8f9f93"], ["белая", "#e9e6df"], ["графитовая", "#4a4f55"], ["терракотовая", "#96583f"]] as const;
export const MIN_STEMS = 3, MAX_STEMS = 15;

/** Vase wall, [radius, height above the floor]. The inner wall is WALL thinner. */
export const VASE_PROFILE: [number, number][] = [[0.5, 0], [0.56, 0.05], [0.72, 0.35], [0.82, 0.75], [0.76, 1.12], [0.56, 1.42], [0.45, 1.6], [0.45, 1.72], [0.5, 1.85]];
export const WALL = 0.045, FLOOR = -2.9, NECK_Y = FLOOR + 1.85;
export const vaseRadius = (y: number) => {
  const h = y - FLOOR, P = VASE_PROFILE;
  for (let i = 1; i < P.length; i++) if (h <= P[i][1]) { const t = (h - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t; }
  return Infinity;
};
