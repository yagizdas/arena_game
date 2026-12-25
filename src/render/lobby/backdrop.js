import {
  BackSide,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, seededRandom } from "../../core/math.js";
import { environment } from "../environment.js";
import { NOISE_GLSL } from "../shaders/noise.js";

export function createSky() {
  return new Mesh(
    new SphereGeometry(150, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: {
        top: environment.top,
        hor: environment.hor,
        time: environment.time,
        night: environment.night,
      },
      vertexShader:
        "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform vec3 top,hor;uniform float time,night;varying vec3 d;${NOISE_GLSL}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(hor,top,smoothstep(0.,.5,y));
      vec2 q=v.xz/(y+.16);float n=fbm(q*vec2(.55,1.5)+vec2(time*.006,0.));
      float cl=smoothstep(.42,.78,n)*smoothstep(.02,.2,y);
      c=mix(c,mix(hor*1.16,top*1.35,.45),cl*.55);
      vec2 g=vec2(atan(v.x,-v.z)*60.,v.y*60.);float s=h21(floor(g));
      float st=step(.987,s)*smoothstep(.45,.0,length(fract(g)-.5));
      c+=st*night*(1.-cl)*smoothstep(.05,.25,y)*vec3(.8,.85,1.)*(.6+.4*sin(time*2.+s*900.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
}

export function createSea() {
  const A = new Mesh(
    new PlaneGeometry(260, 60),
    new ShaderMaterial({
      uniforms: {
        top: environment.top,
        hor: environment.hor,
        time: environment.time,
      },
      vertexShader:
        "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader: `uniform vec3 top,hor;uniform float time;varying vec3 w;${NOISE_GLSL}
    void main(){float r=vn(vec2(w.x*.5,w.z*3.5+time*.5))*.6+vn(vec2(w.x*1.3-time*.2,w.z*8.))*.4;
      float f=smoothstep(10.,75.,-w.z);
      vec3 c=mix(top*.34,hor*.92,smoothstep(.35,.75,r)*.55+f*.45);c=mix(c,hor,f*.6);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  A.rotation.x = -Math.PI / 2;
  A.position.set(0, 0.04, -42);
  return A;
}

export function createHills() {
  const A = new Group();
  [
    [-68, 7.5, "#3d5169", 3],
    [-52, 4, "#26374b", 9],
  ].forEach(([e, t, i, n]) => {
    const o = new PlaneGeometry(240, 1, 160, 1);
    const a = o.attributes.position;
    for (let r = 0; r <= 160; r++) {
      const B = (r / 160) * 12 + n;
      const l =
        t * (0.35 + 0.4 * Math.sin(B * 0.9) ** 2 + 0.18 * Math.sin(B * 2.3 + 1) + 0.05 * Math.sin(B * 9));
      a.setY(r, Math.max(0.3, l));
      a.setY(r + 160 + 1, -1);
    }
    const c = new Mesh(
      o,
      new MeshBasicMaterial({
        color: i,
      }),
    );
    c.position.z = e;
    A.add(c);
  });
  return A;
}

function createBranch(points, startRadius, endRadius, segments = 7) {
  const n = new CatmullRomCurve3(points);
  const s = points.length * 4;
  const o = new TubeGeometry(n, s, 1, segments, false);
  const a = o.attributes.position;
  const c = new Vector3();
  const r = new Vector3();
  for (let B = 0; B <= s; B++) {
    n.getPointAt(B / s, r);
    const l = B / s;
    const d = startRadius + (endRadius - startRadius) * Math.pow(l, 0.8);
    for (let u = 0; u <= segments; u++) {
      const w = B * (segments + 1) + u;
      c.fromBufferAttribute(a, w)
        .sub(r)
        .multiplyScalar(
          d *
            (1 +
              0.11 * Math.sin((u / segments) * 6.2832 * 3 + B * 0.22) +
              0.05 * Math.sin((u / segments) * 6.2832 * 5 - B * 0.5)),
        )
        .add(r);
      a.setXYZ(w, c.x, c.y, c.z);
    }
  }
  return o;
}

function createTree(seed, height, radius) {
  const i = seededRandom(seed);
  const n = [];
  const s = (c, r, B) => new Vector3(c, r, B);
  const o = (i() - 0.5) * 0.5;
  n.push(
    createBranch(
      [
        s(0, -0.3, 0),
        s(o * 0.1, height * 0.25, 0),
        s(o * 0.4, height * 0.55, 0.1),
        s(o, height * 0.8, 0),
        s(o * 1.4, height, 0),
      ],
      radius * 1.35,
      radius * 0.42,
      12,
    ),
  );
  const a = (c, r, B, l, d) => {
    const u = [c.clone()];
    const w = c.clone();
    const F = r.clone();
    for (let p = 0; p < 4; p++) {
      F.add(s((i() - 0.5) * 0.9, (i() - 0.25) * 0.55, (i() - 0.5) * 0.6)).normalize();
      w.addScaledVector(F, B / 4);
      u.push(w.clone());
    }
    n.push(createBranch(u, l, l * 0.18, d > 1 ? 7 : 4));
    if (d > 0) {
      for (let p = 0; p < (d > 1 ? 4 : 3); p++) {
        a(
          u[1 + Math.floor(i() * 3.9)],
          s((i() - 0.5) * 2 + F.x, i() * 0.9, (i() - 0.5) * 1.2),
          B * (0.38 + i() * 0.25),
          l * 0.42,
          d - 1,
        );
      }
    }
  };
  for (let c = 0; c < 8; c++) {
    const r = (c / 8) * 6.28 + i() * 0.6;
    const B = height * (0.52 + 0.46 * i());
    a(
      s((o * B) / height, B, 0),
      s(Math.cos(r) * 1.1, 0.25 + i() * 0.5, Math.sin(r) * 0.7),
      height * (0.35 + i() * 0.3),
      radius * (0.3 + i() * 0.12),
      2,
    );
  }
  return mergeGeometries(n);
}

export function createTrees(scene) {
  const e = new MeshLambertMaterial({
    color: "#2a2f38",
  });
  [
    [-8.6, -4.6, 9.5, 1.05, 11],
    [3.4, -21, 11, 1.1, 5],
    [-14, -17, 9, 0.8, 23],
    [15, -26, 12, 1.1, 37],
    [-4.5, -34, 11, 1, 41],
    [24, -18, 9, 0.8, 59],
  ].forEach(([t, i, n, s, o], a) => {
    const c = new Mesh(createTree(o, n, s), e);
    c.position.set(t, 0, i);
    c.rotation.y = o;
    c.castShadow = a === 0;
    scene.add(c);
  });
}

export function createRock(scene) {
  const e = new IcosahedronGeometry(1, 44);
  const t = e.attributes.position;
  const i = new Vector3();
  const n = [];
  const s = new Color();
  const o = new Color("#1c222b");
  const a = new Color("#6b747f");
  const c = new Color("#a9b8c8");
  const r = (d, u, w) => {
    const F = Math.sin(d * 127.1 + u * 311.7 + w * 74.7) * 43758.5453;
    return F - Math.floor(F);
  };
  const B = (d, u, w) => {
    const F = Math.floor(d);
    const p = Math.floor(u);
    const Q = Math.floor(w);
    const E = (U) => U * U * (3 - 2 * U);
    const x = E(d - F);
    const G = E(u - p);
    const H = E(w - Q);
    const R = (U, b, D) => U + (b - U) * D;
    const C = (U) => R(R(r(F, p, U), r(F + 1, p, U), x), R(r(F, p + 1, U), r(F + 1, p + 1, U), x), G);
    return R(C(Q), C(Q + 1), H) * 2 - 1;
  };
  for (let d = 0; d < t.count; d++) {
    i.fromBufferAttribute(t, d);
    const u =
      B(i.x * 1.6, i.y * 1.6, i.z * 1.6) * 0.22 +
      B(i.x * 5, i.y * 5, i.z * 5) * 0.08 +
      B(i.x * 13, i.y * 13, i.z * 13) * 0.03;
    i.multiplyScalar(1 + u);
    t.setXYZ(d, i.x, i.y, i.z);
    const w = clamp(0.5 + B(i.x * 7, i.y * 7, i.z * 7) * 0.5 + B(i.x * 24, i.y * 24, i.z * 24) * 0.55);
    s.lerpColors(o, a, w).lerp(c, clamp(i.y * 0.7));
    n.push(s.r, s.g, s.b);
  }
  e.setAttribute("color", new Float32BufferAttribute(n, 3));
  e.computeVertexNormals();
  const l = new Mesh(
    e,
    new MeshLambertMaterial({
      vertexColors: true,
    }),
  );
  l.position.set(9.4, 0.7, -4.8);
  l.scale.set(3.4, 4.4, 3);
  l.rotation.y = 0.6;
  l.castShadow = l.receiveShadow = true;
  scene.add(l);
  return l;
}
