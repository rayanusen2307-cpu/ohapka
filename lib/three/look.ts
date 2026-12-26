import * as T from "three";

/** Petals let light through: a second, tinted lobe on the side facing away from the sun. */
export function softenPetal(mat: T.MeshStandardMaterial, glow = 0.8, spec = 0.35) {
  mat.side = T.DoubleSide;
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float back = pow(clamp(dot(-normal, directionalLights[0].direction) * .75 + .25, 0., 1.), 1.5);
        reflectedLight.directDiffuse += back * ${glow.toFixed(2)} * directionalLights[0].color * RECIPROCAL_PI * pow(diffuseColor.rgb, vec3(.85));
      #endif
      reflectedLight.indirectDiffuse *= 1. + .55 * (1. - diffuseColor.rgb) * step(diffuseColor.b, diffuseColor.r) + .12;
      float rim = pow(1. - abs(dot(normal, geometryViewDir)), 3.); // velvet bloom on grazing petals
      reflectedLight.indirectDiffuse += rim * .22 * diffuseColor.rgb * reflectedLight.indirectDiffuse / max(vec3(.05), diffuseColor.rgb);
      reflectedLight.directSpecular *= ${spec.toFixed(2)};
      reflectedLight.indirectSpecular *= ${spec.toFixed(2)};`,
    );
  };
  mat.customProgramCacheKey = () => `petal${glow}${spec}`;
  return mat;
}

/** A room with one tall window on the left and a pale wall on the right, used only as reflected light. */
export function windowLight(renderer: T.WebGLRenderer) {
  const s = new T.Scene();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, k: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z);
    s.add(m);
  };
  box(12, 8, 12, 0, 0, 0, "#e2e0dc", 0.7);
  box(0.1, 5, 2.2, -5.6, 1.2, 1.6, "#fff6e8", 9);
  box(0.1, 5, 2.2, -5.6, 1.2, 4.2, "#fff6e8", 9);
  box(4, 0.1, 4, 0, 3.8, 1, "#ffffff", 2.2);
  box(12, 0.1, 12, 0, -3.8, 0, "#d9cdbd", 0.5);
  const p = new T.PMREMGenerator(renderer);
  const env = p.fromScene(s, 0.03).texture;
  p.dispose();
  return env;
}

export function sunLight() {
  const sun = new T.DirectionalLight("#fff1dc", 4.2);
  sun.position.set(-4.2, 4.6, 3.6);
  return sun;
}
