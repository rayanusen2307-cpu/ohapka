"use client";
import { useEffect, useRef } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { softenPetal, sunLight, windowLight } from "@/lib/three/look";
export default function Lab() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    (async () => {
      const q = new URLSearchParams(location.search);
      const r = new T.WebGLRenderer({ canvas: ref.current!, antialias: true, alpha: true, preserveDrawingBuffer: true });
      const w = innerWidth, h = innerHeight;
      r.setSize(w, h, false); r.setClearColor(q.get("bg") ? "#1238D6" : "#EEF3F2", q.get("clear") ? 0 : 1); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
      const s = new T.Scene(); s.environment = windowLight(r); s.environmentIntensity = 0.6;
      const sun = sunLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.normalBias = 0.012; sun.shadow.bias = -0.0008; const c = sun.shadow.camera; c.left = c.bottom = -1.6; c.right = c.top = 1.6; s.add(sun);
      const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
      const g = (await l.loadAsync("/3d/flowers.glb?" + Date.now())).scene;
      const names = (q.get("m") || "").split(",").filter(Boolean);
      const list = g.children.filter((o) => !names.length || names.includes(o.name));
      const n = list.length, cols = +(q.get("cols") || Math.ceil(Math.sqrt(n * w / h)));
      const views = (q.get("v") || "0.55,0").split(";").map((v) => v.split(",").map(Number));
      const seen = new Set();
      g.traverse((o) => { const m = o as T.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (!seen.has(m.material)) { seen.add(m.material); softenPetal(m.material as T.MeshStandardMaterial); } } });
      const cells = list.flatMap((o) => views.map((v) => [o, v] as const));
      const C = names.length ? views.length * Math.min(n, +(q.get("cols") || n)) : cols, Rr = Math.ceil(cells.length / C);
      r.setScissorTest(true); s.clear(); s.add(sun);
      cells.forEach(([o, v], i) => {
        const x = (i % C) * w / C, y = h - (Math.floor(i / C) + 1) * h / Rr; r.setViewport(x, y, w / C, h / Rr); r.setScissor(x, y, w / C, h / Rr);
        const p = new T.Group(); p.add(o); s.add(p); p.rotation.set(v[0], v[1], 0); p.updateMatrixWorld(true); const b = new T.Box3().setFromObject(p), ce = b.getCenter(new T.Vector3()); const z = +(q.get("z") || 1); p.position.sub(ce);
        const cam = new T.PerspectiveCamera(24, w / C / (h / Rr), 0.1, 50); cam.position.z = b.getSize(new T.Vector3()).length() / 2 / Math.sin(0.21) / z; r.shadowMap.needsUpdate = true; r.render(s, cam); s.remove(p);
      });
      document.title = "ready";
    })();
  }, []);
  return <canvas ref={ref} style={{ position: "fixed", inset: 0, width: "100%", height: "100%" }} />;
}
