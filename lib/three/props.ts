import * as T from "three";
import { VASE_PROFILE, WALL } from "@/data/flowers";

/** Matte stoneware: smooth spline of the measured profile, inner wall, throwing rings and fine grain. */
export function makeVase() {
  const c = new T.CatmullRomCurve3(VASE_PROFILE.map(([r, y]) => new T.Vector3(r, y, 0)), false, "centripetal");
  const outer = c.getPoints(60).map((p) => new T.Vector2(p.x, p.y)), inner = outer.slice(3).reverse().map((p) => new T.Vector2(Math.max(0.02, p.x - WALL), Math.max(0.05, p.y)));
  const lip = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI, e = outer.at(-1)!; return new T.Vector2(e.x - WALL / 2 + (Math.cos(a) * WALL) / 2, e.y + (Math.sin(a) * WALL) / 2); });
  const g = new T.LatheGeometry([new T.Vector2(0.001, 0.0), ...outer, ...lip, ...inner, new T.Vector2(0.001, 0.05)], 72);
  const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const x = cv.getContext("2d")!, im = x.createImageData(N, N); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const row = Array.from({ length: N }, () => rnd());
  for (let i = 0; i < N * N; i++) { const y = (i / N) | 0, v = 120 + 45 * (row[y] * 0.5 + row[(y + 1) % N] * 0.5 - 0.5) + (rnd() - 0.5) * 60 + (rnd() > 0.994 ? -70 : 0); im.data.set([v, v, v, 255], i * 4); }
  x.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); t.anisotropy = 4;
  // glaze: cloudy tone, iron speckles, a drier band at the foot
  const N2 = 512, c2 = document.createElement("canvas"); c2.width = c2.height = N2; const g2 = c2.getContext("2d")!; g2.fillStyle = "#f2f2ee"; g2.fillRect(0, 0, N2, N2);
  for (let i = 0; i < 260; i++) { const r = 12 + rnd() * 60, a = rnd() * N2, b = rnd() * N2, q = g2.createRadialGradient(a, b, 0, a, b, r), d = rnd() > 0.5; q.addColorStop(0, d ? "rgba(255,255,250,.10)" : "rgba(96,104,92,.08)"); q.addColorStop(1, "rgba(150,150,140,0)"); g2.fillStyle = q; g2.fillRect(a - r, b - r, r * 2, r * 2); }
  for (let i = 0; i < 900; i++) { const r = 0.35 + rnd() ** 4 * 1.9; g2.fillStyle = `rgba(58,46,34,${0.25 + rnd() * 0.5})`; g2.beginPath(); g2.ellipse(rnd() * N2, rnd() * N2, r, r * (0.6 + rnd() * 0.5), rnd() * 3, 0, 7); g2.fill(); }
  const map = new T.CanvasTexture(c2); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(2, 1); map.anisotropy = 8;
  const m = new T.MeshStandardMaterial({ map, color: "#7f8d83", roughness: 0.82, bumpMap: t, bumpScale: 0.9, side: T.DoubleSide });
  const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export class Card {
  mesh: T.Mesh;
  private cv = document.createElement("canvas");
  private tex: T.CanvasTexture;
  constructor(private font: string) {
    this.cv.width = 1024; this.cv.height = 700;
    this.tex = new T.CanvasTexture(this.cv); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = new T.PlaneGeometry(1.24, 0.85, 16, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.cos(p.getX(i) * 2.1) + 0.02 * Math.sin(p.getY(i) * 3 + p.getX(i)));
    g.computeVertexNormals();
    this.mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map: this.tex, roughness: 0.95, side: T.DoubleSide }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  text(value: string) {
    const x = this.cv.getContext("2d")!, W = 1024, H = 700;
    x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H);
    let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(120,95,60,${rnd() * 0.07})`; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 7, 1); }
    x.strokeStyle = "rgba(150,122,84,.45)"; x.lineWidth = 3; x.strokeRect(34, 34, W - 68, H - 68); x.lineWidth = 1; x.strokeRect(44, 44, W - 88, H - 88); // pressed frame
    x.fillStyle = "#1c2f78"; x.textAlign = "center"; x.textBaseline = "middle";
    // the largest size at which the wish fits
    for (let size = 128; size >= 44; size -= 6) {
      x.font = `${size}px ${this.font}`;
      const lines: string[] = [];
      for (const para of value.split("\n")) {
        let l = "";
        for (let word of para.split(/\s+/)) {
          while (x.measureText(word).width > W - 150 && word.length > 1) { let n = word.length; while (n > 1 && x.measureText(word.slice(0, n)).width > W - 150) n--; if (l) { lines.push(l); l = ""; } lines.push(word.slice(0, n)); word = word.slice(n); }
          const t = l ? `${l} ${word}` : word;
          if (x.measureText(t).width > W - 150) { lines.push(l); l = word; } else l = t;
        }
        lines.push(l);
      }
      const lh = size * 1.12;
      if (lines.length * lh > H - 110 && size > 44) continue;
      x.strokeStyle = x.fillStyle; x.lineWidth = size / 40; x.lineJoin = "round";
      lines.forEach((l, i) => { const y = H / 2 + (i - (lines.length - 1) / 2) * lh; x.fillText(l, W / 2, y); x.strokeText(l, W / 2, y); });
      break;
    }
    this.tex.needsUpdate = true;
  }
}

/** Soft round shadow lying under an object. */
export function contactShadow() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const x = cv.getContext("2d")!, g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(6,12,44,.75)"); g.addColorStop(0.35, "rgba(6,12,44,.36)"); g.addColorStop(1, "rgba(6,12,44,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1;
  return m;
}
