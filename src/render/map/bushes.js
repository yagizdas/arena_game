import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshLambertMaterial } from "three";
import { seededRandom } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { MAX_FEET } from "./bounds.js";
import { color } from "./helpers.js";

// Tall grass you can hide in. Blades sway, lean away from whoever walks through, and thin
// out while my champion stands inside so that I still see myself.
const PALETTES = [
  { root: "#16303a", tip: "#6f93a0", other: "#4f7a86", flower: "#c8d8e2" },
  { root: "#27381d", tip: "#9a9a52", other: "#74833f", flower: "#d9bd72" },
];
const BLADES_PER_AREA = 15;
const STEPS = 3;

export function addBushes({ group, timeUniform, feetUniform, still }) {
  const palette = PALETTES[world.currentMap] || PALETTES[0];
  const random = seededRandom(909);
  const root = color(palette.root);
  const positions = [];
  const colors = [];
  const sway = [];
  const index = [];

  ARENA.BUSHES.forEach(([x, z, w, d], bush) => {
    const blades = Math.round(Math.PI * w * d * BLADES_PER_AREA);
    for (let i = 0; i < blades; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random());
      const bx = x + Math.sin(a) * r * w;
      const bz = z + Math.cos(a) * r * d;
      const flower = random() < 0.035;
      const height = (1.25 + random() * 0.75) * (1 - r * r * 0.28) + (flower ? 0.25 : 0);
      const width = 0.1 + random() * 0.09;
      const turn = random() * Math.PI;
      const bend = 0.18 + random() * 0.42;
      const out = a + (random() - 0.5) * 1.6;
      const tip = color(random() < 0.4 ? palette.other : palette.tip).multiplyScalar(0.8 + random() * 0.35);
      const start = positions.length / 3;
      for (let s = 0; s <= STEPS; s++) {
        const k = s / STEPS;
        const half = width * (s === STEPS ? 0.12 : 1 - k * 0.45);
        const lean = bend * k * k;
        const shade = root.clone().lerp(flower && s === STEPS ? color(palette.flower) : tip, k ** 0.85);
        for (const side of [-1, 1]) {
          positions.push(
            bx + Math.sin(out) * lean + Math.cos(turn) * half * side,
            height * k * (1 - lean * 0.18),
            bz + Math.cos(out) * lean + Math.sin(turn) * half * side,
          );
          colors.push(shade.r, shade.g, shade.b);
          sway.push(k, bush, bx, bz);
        }
      }
      for (let s = 0; s < STEPS; s++) {
        const q = start + s * 2;
        index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  // lit from above like the ground, whatever way the blade faces
  geometry.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array(positions.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setAttribute("sway", new BufferAttribute(new Float32Array(sway), 4));
  geometry.setIndex(index);

  const inside = { value: new Float32Array(ARENA.BUSHES.length) };
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: timeUniform, uFeet: feetUniform, uInside: inside });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec4 sway;uniform float uTime;uniform vec4 uFeet[${MAX_FEET}];
        uniform float uInside[${ARENA.BUSHES.length}];varying float vInside;`,
      )
      .replace("#include <defaultnormal_vertex>", "vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);")
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed=position;float k2=sway.x*sway.x;vInside=uInside[int(sway.y+.5)];
        transformed.x+=(sin(uTime*1.5+sway.z*.9+sway.w)*.09+sin(uTime*3.7+sway.z*2.3)*.035)*k2;
        transformed.z+=cos(uTime*1.2+sway.w*1.3)*.06*k2;
        for(int i=0;i<${MAX_FEET};i++){vec2 away=sway.zw-uFeet[i].xy;float far=length(away),push=smoothstep(1.35,.1,far)*uFeet[i].z*sway.x;
          transformed.xz+=away/max(far,.05)*push*.75;transformed.y*=1.-push*.38;}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vInside;")
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        if(vInside>.01){vec2 g=mod(floor(gl_FragCoord.xy),4.);
          float grid=fract(dot(g,vec2(.25,.5625))+mod(g.x+g.y,2.)*.5);if(grid<vInside*.62)discard;}`,
      );
  };
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.castShadow = !still;
  group.add(mesh);

  return {
    /** `bush` is the index of the bush my champion is in, or -1. */
    update(dt, bush) {
      inside.value.forEach((value, i) => {
        inside.value[i] = value + ((i === bush ? 1 : 0) - value) * Math.min(1, dt * 9);
      });
    },
  };
}
