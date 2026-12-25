import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { clamp, seededRandom } from "../../core/math.js";
import { environment } from "../environment.js";

const GRASS_SWAY_GLSL = `
  vec4 rp=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
  rp=instanceMatrix*rp;
  #endif
  float hh=max(transformed.y,0.);
  float wv=sin(time*1.1+rp.x*.55+rp.z*.35)*.5+sin(time*2.3+rp.x*1.7)*.18;
  vec2 fd=rp.xz-feet.xy;float ds=length(fd)+.001;
  transformed.xz+=hh*hh*(vec2(.10,.03)*wv*(1.+gust*2.)+fd/ds*(gust*.55*exp(-ds*.35)+feet.z*.8*smoothstep(1.5,.2,ds)));`;

function createBladePatch(seed) {
  const e = seededRandom(seed);
  const t = [];
  const i = [];
  const n = [];
  const s = [];
  const o = new Color("#0a1118");
  const a = new Color();
  for (let r = 0; r < 8; r++) {
    const B = e() * 6.28;
    const l = e() * 0.22;
    const d = 0.55 + e() * 1.05;
    const u = 0.1 + e() * 0.95;
    const w = 0.016 + e() * 0.026;
    const F = 6;
    const p = e() > 0.4 ? 2 + Math.floor(e() * 3) : 99;
    const Q = new Color().setHSL(0.56 + e() * 0.05, 0.09 + e() * 0.06, 0.2 + e() * 0.26);
    let E = Math.cos(B) * l;
    let x = Math.sin(B) * l;
    let G = -0.05;
    let H = u * 0.35;
    const R = Math.cos(B);
    const C = Math.sin(B);
    const U = -C;
    const b = R;
    const D = t.length / 3;
    for (let W = 0; W <= F; W++) {
      const te = W / F;
      const X = w * (1 - te * 0.85) * (W === F ? 0.2 : 1);
      t.push(E - U * X, G, x - b * X, E + U * X, G, x + b * X);
      n.push(R * 0.5, 0.75, C * 0.5, R * 0.5, 0.75, C * 0.5);
      a.lerpColors(o, Q, Math.pow(clamp(te * 1.25), 1.3));
      i.push(a.r, a.g, a.b, a.r, a.g, a.b);
      if (W < F) {
        const _ = D + W * 2;
        s.push(_, _ + 1, _ + 2, _ + 1, _ + 3, _ + 2);
      }
      H += (u / F) * 1.1 + (W === p ? 1.1 : 0);
      const j = d / F;
      E += R * Math.sin(H) * j;
      x += C * Math.sin(H) * j;
      G += Math.cos(H) * j;
    }
  }
  const c = new BufferGeometry();
  c.setIndex(s);
  [
    ["position", t],
    ["color", i],
    ["normal", n],
  ].forEach(([r, B]) => c.setAttribute(r, new Float32BufferAttribute(B, 3)));
  return c;
}

export function createGrass(scene, density) {
  const t = (l) => {
    l.uniforms.time = environment.time;
    l.uniforms.gust = environment.gust;
    l.uniforms.feet = environment.feet;
    l.vertexShader = l.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float time,gust;uniform vec3 feet;`,
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>" + GRASS_SWAY_GLSL);
  };
  const i = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  i.onBeforeCompile = t;
  const n = seededRandom(77);
  const s = new Matrix4();
  const o = new Quaternion();
  const a = new Vector3(0, 1, 0);
  const c = Math.round(620 * density);
  const r = [];
  const B = [];
  for (let l = 0; l < c * 3; l++) {
    const d = 8.2 - Math.pow(n(), 1.25) * 21;
    const u = 5 + (8.2 - d) * 1;
    const w = (n() - 0.5) * 2 * u;
    const F = Math.hypot(w, d * 0.9);
    if (F < 0.6 || (d > 6.4 && n() < 0.5)) {
      continue;
    }
    const p = d > 4.2 ? 0.62 : 1;
    const Q = (0.4 + n() * 0.34) * p * (F < 2.4 && d > 0 ? 0.95 : 1);
    s.compose(new Vector3(w, 0, d), o.setFromAxisAngle(a, n() * 6.28), new Vector3(1.35, Q, 1.35));
    (F < 4 ? r : B).push(s.clone());
  }
  [r, B].forEach((l, d) =>
    [0, 1, 2].forEach((u) => {
      const w = l.filter((p, Q) => Q % 3 === u);
      const F = new InstancedMesh(createBladePatch(100 + u * 7), i, w.length);
      w.forEach((p, Q) => F.setMatrixAt(Q, p));
      F.frustumCulled = false;
      F.receiveShadow = true;
      F.castShadow = d === 0;
      scene.add(F);
    }),
  );
}

export function createMotes(scene) {
  const t = seededRandom(5);
  const i = new Float32Array(510);
  const n = new Float32Array(170);
  for (let a = 0; a < 170; a++) {
    i.set([(t() - 0.5) * 18, 0.3 + t() * 4.8, -7 + t() * 13], a * 3);
    n[a] = t();
  }
  const s = new BufferGeometry();
  s.setAttribute("position", new BufferAttribute(i, 3));
  s.setAttribute("s", new BufferAttribute(n, 1));
  const o = new Points(
    s,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        time: environment.time,
        night: environment.night,
        dpr: {
          value: 1,
        },
      },
      vertexShader: `attribute float s;uniform float time,night,dpr;varying float a;void main(){vec3 p=position;p.y=mod(p.y-time*(.16+s*.22),5.2);p.x+=sin(time*.4+s*40.)*.7;p.z+=cos(time*.19+s*90.)*.5;
      p.y=mix(p.y,p.y*.55,night);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=dpr*mix(12.,34.,night)*(.5+s)/-v.z;a=mix(.5*smoothstep(0.,.5,p.y)*smoothstep(5.2,4.4,p.y),.95*smoothstep(.1,.9,sin(time*1.4+s*200.)*.5+.5),night);}`,
      fragmentShader:
        "uniform float night;varying float a;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.0,d);gl_FragColor=vec4(mix(vec3(.80,.88,1.),vec3(.75,1.,.35),night),a*k*k);}",
    }),
  );
  o.frustumCulled = false;
  scene.add(o);
  return o;
}
