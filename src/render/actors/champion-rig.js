import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  Quaternion,
  RGBADepthPacking,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  Vector4,
} from "three";
import { clamp, smoothstep } from "../../core/math.js";
import { getAccessory } from "./accessories.js";
import {
  P_armInA,
  P_armInB,
  P_armOutA,
  P_armOutB,
  P_elbowA,
  P_elbowB,
  P_headPitch,
  P_headRoll,
  P_headYaw,
  P_kneeA,
  P_legA,
  P_legSpread,
  P_offsetZ,
  P_pitch,
  P_roll,
  P_shoulderA,
  P_shoulderB,
  P_spinePitch,
  P_spineSide,
  P_spineTwist,
  P_squash,
  P_y,
  P_yaw,
} from "./pose.js";
import { drawExtras } from "./rig-extras.js";
import { RIG_DATA } from "./rig-data.js";
import { STATE } from "./state-flags.js";
import { box, paintGeometry, place } from "../map/geometry.js";

const rigCache = {};
let rigLoading = null;
const RIG_SCALE = 1.36;

const loadRigImage = (url) =>
  new Promise((e, t) => {
    const i = new Image();
    i.onload = () => e(i);
    i.onerror = t;
    i.src = url;
  });

const createRigTexture = (image) => {
  const e = new CanvasTexture(image);
  e.colorSpace = SRGBColorSpace;
  e.flipY = false;
  e.anisotropy = 4;
  e.needsUpdate = true;
  return e;
};

const createRigGeometry = (vertexCount, positions, normals, colors, uvs, bones, index) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  g.setAttribute("normal", new BufferAttribute(normals, 3));
  g.setAttribute("rc", new BufferAttribute(colors, 4, true));
  g.setAttribute("uv", new BufferAttribute(uvs, 2));
  g.setAttribute("bone", new BufferAttribute(bones, 1));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
};

export const loadRigs = () =>
  (rigLoading ||= Promise.all(
    Object.keys(RIG_DATA).map(async (k) => {
      const R = RIG_DATA[k];
      const bin = Uint8Array.from(atob(R.d), (q) => q.charCodeAt(0));
      const B = new Uint8Array(
        await new Response(
          new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip")),
        ).arrayBuffer(),
      );
      const V = R.v;
      const dv = new DataView(B.buffer);
      const p = new Float32Array(V * 3);
      const n = new Float32Array(V * 3);
      const c = new Uint8Array(V * 4);
      const u = new Float32Array(V * 2);
      const b = new Float32Array(V);
      const ix = new Uint16Array(R.i);
      let o = 0;
      for (let q = 0; q < 3; q++) {
        for (let v = 0; v < V; v++, o += 2) {
          p[v * 3 + q] = dv.getInt16(o, true) / 8e3;
        }
      }
      for (let q = 0; q < 3; q++) {
        for (let v = 0; v < V; v++) {
          n[v * 3 + q] = dv.getInt8(o++) / 127;
        }
      }
      for (let q = 0; q < 4; q++) {
        for (let v = 0; v < V; v++) {
          c[v * 4 + q] = B[o++];
        }
      }
      for (let q = 0; q < 2; q++) {
        for (let v = 0; v < V; v++, o += 2) {
          u[v * 2 + q] = dv.getUint16(o, true) / 65535;
        }
      }
      for (let v = 0; v < V; v++) {
        b[v] = B[o++];
      }
      for (let v = 0; v < R.i; v++, o += 2) {
        ix[v] = dv.getUint16(o, true);
      }
      const im = await loadRigImage(R.t);
      const cv = document.createElement("canvas");
      cv.width = im.width;
      cv.height = im.height;
      cv.getContext("2d").drawImage(im, 0, 0);
      rigCache[k.toLowerCase()] = {
        geo: createRigGeometry(V, p, n, c, u, b, ix),
        tex: createRigTexture(cv),
      };
    }),
  ).then(() => {
    rigCache.ikiz = buildIkizRig();
  }));

// the square one: an original boxy digger robot, same skeleton as the rest
function buildIkizRig() {
  const P = [];
  const T = "#2b9c93";
  const D = "#1f6f6a";
  const W = "#ece7dc";
  const G = "#3a434b";
  const O = "#ff8b2b";
  const L = "#8df6ff";
  const add = (b, g, em = 0) => P.push([b, g, em]);

  for (const [b, x] of [
    [2, -0.3],
    [3, 0.3],
  ]) {
    add(b, box(0.26, 0.5, 0.28, G, x, 0.45, 0));
    add(b, box(0.34, 0.1, 0.36, O, x, 0.5, 0));
    add(b, box(0.44, 0.2, 0.62, D, x, 0.1, 0.07));
    add(b, box(0.46, 0.06, 0.64, G, x, 0.03, 0.07));
  }

  add(1, box(0.92, 0.2, 0.72, G, 0, 0.74, 0));
  add(4, box(1.22, 1.06, 0.92, T, 0, 1.38, 0));
  add(4, box(1.26, 0.1, 0.96, D, 0, 0.9, 0));
  add(4, box(1.26, 0.1, 0.96, D, 0, 1.88, 0));

  add(
    4,
    place(paintGeometry(new CylinderGeometry(0.36, 0.36, 0.1, 22), O), 0, 1.38, 0.48, 0, 1, Math.PI / 2),
  );

  add(
    4,
    place(
      paintGeometry(new CylinderGeometry(0.28, 0.28, 0.12, 22), "#12313a"),
      0,
      1.38,
      0.49,
      0,
      1,
      Math.PI / 2,
    ),
  );

  add(
    4,
    place(
      paintGeometry(new CylinderGeometry(0.2, 0.2, 0.13, 18), "#6b4a2c"),
      0.03,
      1.33,
      0.49,
      0,
      1,
      Math.PI / 2,
    ),
  );

  for (const x of [-0.5, 0.5]) {
    for (const y of [1.02, 1.76]) {
      add(4, box(0.08, 0.08, 0.06, W, x, y, 0.47));
    }
  }

  add(4, box(0.7, 0.5, 0.24, D, 0, 1.45, -0.54));
  add(4, box(0.16, 0.5, 0.16, G, -0.42, 2.0, -0.42));
  add(4, box(0.2, 0.06, 0.2, O, -0.42, 2.26, -0.42));
  add(5, box(0.3, 0.14, 0.3, G, 0, 1.99, 0));
  add(5, box(1.02, 0.78, 0.82, W, 0, 2.44, 0));
  add(5, box(1.06, 0.08, 0.86, O, 0, 2.82, 0));
  add(5, box(0.84, 0.56, 0.06, "#101a22", 0, 2.43, 0.41));

  for (const x of [-0.2, 0.2]) {
    add(5, box(0.17, 0.2, 0.04, L, x, 2.52, 0.44), 1);
  }

  for (const [x, y] of [
    [-0.18, 2.29],
    [-0.09, 2.25],
    [0, 2.25],
    [0.09, 2.25],
    [0.18, 2.29],
  ]) {
    add(5, box(0.07, 0.05, 0.04, L, x, y, 0.44), 1);
  }

  for (const x of [-0.56, 0.56]) {
    add(
      5,
      place(paintGeometry(new CylinderGeometry(0.17, 0.17, 0.12, 14), D), x, 2.44, 0, 0, 1, 0, Math.PI / 2),
    );
  }

  add(5, box(0.05, 0.3, 0.05, G, 0.28, 3.0, 0));
  add(5, place(paintGeometry(new SphereGeometry(0.1, 10, 8), "#ffb04a"), 0.28, 3.18, 0), 1);

  for (const [s, a] of [
    [-1, 6],
    [1, 9],
  ]) {
    add(a, box(0.36, 0.36, 0.42, D, s * 0.76, 1.7, 0));
    add(a, box(0.22, 0.4, 0.24, G, s * 0.8, 1.42, 0));
    add(a + 1, box(0.32, 0.42, 0.34, T, s * 0.82, 1.08, 0.02));
  }

  add(8, place(paintGeometry(new CylinderGeometry(0.19, 0.19, 0.12, 12), O), -0.82, 0.84, 0.03));
  add(8, place(paintGeometry(new ConeGeometry(0.17, 0.62, 6), "#c9d2d8"), -0.82, 0.48, 0.03, 0, 1, Math.PI));

  for (let i = 0; i < 4; i++) {
    add(
      8,
      place(
        paintGeometry(new TorusGeometry(0.15 - i * 0.032, 0.022, 4, 10), G),
        -0.82,
        0.72 - i * 0.12,
        0.03,
        0,
        1,
        Math.PI / 2,
        0.25,
      ),
    );
  }

  add(11, box(0.12, 0.16, 0.12, G, 0.82, 0.82, 0.03));
  add(11, box(0.4, 0.36, 0.08, "#c9d2d8", 0.82, 0.6, 0.0));
  add(11, box(0.08, 0.36, 0.2, "#c9d2d8", 0.64, 0.6, 0.08));
  add(11, box(0.08, 0.36, 0.2, "#c9d2d8", 1.0, 0.6, 0.08));
  let V = 0;
  let I = 0;

  for (const [, g] of P) {
    V += g.attributes.position.count;
    I += g.index.count;
  }

  const p = new Float32Array(V * 3);
  const n = new Float32Array(V * 3);
  const c = new Uint8Array(V * 4);
  const u = new Float32Array(V * 2).fill(0.5);
  const b = new Float32Array(V);
  const ix = new Uint16Array(I);
  let o = 0;
  let k = 0;
  const q = (x) => Math.round(255 * Math.pow(Math.max(0, x), 1 / 2.2));

  for (const [B, g, em] of P) {
    const a = g.attributes;
    for (let v = 0; v < a.position.count; v++) {
      for (let j = 0; j < 3; j++) {
        p[(o + v) * 3 + j] = a.position.array[v * 3 + j];
        n[(o + v) * 3 + j] = a.normal.array[v * 3 + j];
        c[(o + v) * 4 + j] = q(a.color.array[v * 3 + j]);
      }
      c[(o + v) * 4 + 3] = em ? 255 : 0;
      b[o + v] = B;
    }
    for (const v of g.index.array) {
      ix[k++] = o + v;
    }
    o += a.position.count;
  }

  const cv = document.createElement("canvas");
  cv.width = cv.height = 4;
  const x = cv.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, 4, 4);

  return {
    geo: createRigGeometry(V, p, n, c, u, b, ix),
    tex: createRigTexture(cv),
  };
}

const BONES = 18;

// The models carry one bone per vertex, which bends like a wooden puppet. Here every vertex near
// a joint follows both of its bones, the spine curves along its whole length, and each leg gets
// a knee and an ankle of its own (bones 14 to 17).
const SKIN_GLSL = `attribute float bone;uniform mat4 uB[${BONES}];uniform float uSoft;
mat4 mixBone(int a,int b,float w){return uB[a]*(1.-w)+uB[b]*w;}
mat4 skin(vec3 p){int b=int(bone+.5);
  if(b==2||b==3){int i=b-2;
    if(p.y<.24)return mixBone(14+i,16+i,smoothstep(.20,.09,p.y));
    if(p.y<.56)return mixBone(b,14+i,smoothstep(.52,.28,p.y));
    return mixBone(b,1,smoothstep(.62,.84,p.y)*.6*uSoft);}
  if(uSoft<.5||b==0||b>11)return uB[b];
  if(b==1||b==4){mat4 m=mixBone(1,4,smoothstep(.70,1.42,p.y));
    float side=p.x<0.?1.:0.;int arm=p.x<0.?6:9;float near=smoothstep(.30,.04,distance(vec2(abs(p.x),p.y),vec2(.60,1.62)));
    return m*(1.-near*.5)+uB[arm]*near*.5;}
  if(b==5){float neck=smoothstep(2.0,2.2,p.y),out_=smoothstep(.24,.36,length(p.xz));return mixBone(4,5,max(neck,out_));}
  int base=b<9?6:9;vec2 q=vec2(abs(p.x),p.y);
  float along=dot(q-vec2(.6161,1.2511),normalize(vec2(.0774,-.4502)));
  if(b==base||b==base+1){mat4 m=mixBone(base,base+1,smoothstep(-.17,.17,along));
    float root=smoothstep(.10,-.16,dot(q-vec2(.545,1.665),normalize(vec2(.55,-.83))));
    // cloth on the inside of the arm belongs to the chest
    root=max(root*.55,smoothstep(.57,.45,q.x)*smoothstep(.95,1.2,p.y));
    return m*(1.-root)+uB[4]*root;}
  return uB[b];}
`;
const RIG_VERTEX_GLSL = `attribute vec4 rc;varying vec4 vRc;${SKIN_GLSL}`;

// brush marks that stick to the body, and a body that gets darker towards the ground
const PAINT_GLSL = `varying vec3 vBody;varying float vHigh;
float ph(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float pn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 painted(vec3 c){float b=pn(vBody*vec3(7.,3.,7.))*.6+pn(vBody*vec3(23.,9.,23.))*.4;
  c*=.80+.34*b;return c*mix(vec3(.50,.54,.66),vec3(1.),smoothstep(-.05,1.25,vHigh));}`;

const createRigMaterial = (texture, uniforms) => {
  const m = new MeshLambertMaterial({
    map: texture,
    side: DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vBody;varying float vHigh;" + RIG_VERTEX_GLSL,
      )
      .replace(
        "#include <beginnormal_vertex>",
        "mat4 bM=skin(position);vec3 objectNormal=normalize(mat3(bM)*normal+vec3(0.,1e-5,0.));",
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed=(bM*vec4(position,1.)).xyz;vRc=rc;vBody=position;vHigh=transformed.y;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec4 vRc;uniform vec4 uFx;uniform vec3 uTint;uniform vec4 uMood;uniform vec4 uGlow;" +
          PAINT_GLSL,
      )
      .replace(
        "#include <map_fragment>",
        "vec3 rTx=texture2D(map,vMapUv).rgb;diffuseColor.rgb=rTx*pow(vRc.rgb,vec3(2.2));diffuseColor.rgb=painted(diffuseColor.rgb);{float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uMood.rgb*(lum*1.5+.05),uMood.a);}",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance+=diffuseColor.rgb*(.10+1.9*step(.97,vRc.a));{float rf=pow(1.-abs(normalize(vNormal).z),3.);totalEmissiveRadiance+=uTint*rf*.11+vec3(1.,.7,.2)*uFx.z*(.12+rf*.9)+vec3(.35,.6,1.)*uFx.w*(.1+rf*.7)+uGlow.rgb*uGlow.a*(.1+rf*1.5);}totalEmissiveRadiance+=vec3(1.,.55,.4)*uFx.y*.55;diffuseColor.a=uFx.x;",
      );
  };
  m.uSoftRef = uniforms.uSoft;
  m.customProgramCacheKey = () => "pepirig";
  return m;
};

const createRigDepthMaterial = (uniforms) => {
  const m = new MeshDepthMaterial({
    depthPacking: RGBADepthPacking,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + SKIN_GLSL)
      .replace("#include <begin_vertex>", "vec3 transformed=(skin(position)*vec4(position,1.)).xyz;");
  };
  m.customProgramCacheKey = () => "pepirigD";
  return m;
};

// leg lengths in the space of the model
const LEG = 0.72;
const THIGH = 0.33;
const SHIN = 0.39;

const BONE_PIVOTS = [
  [0, 0.72, 0],
  [0, 0.72, 0],
  [-0.26, 0.72, 0],
  [0.26, 0.72, 0],
  [0, 0.8, 0],
  [0, 2.08, 0.01],
  [-0.545, 1.665, 0],
  [-0.6161, 1.2511, 0],
  [-0.6933, 0.8009, 0.0551],
  [0.545, 1.665, 0],
  [0.6161, 1.2511, 0],
  [0.6933, 0.8009, 0.0551],
];

const tmpMatA = new Matrix4();
export const tmpMatB = new Matrix4();
const tmpMatC = new Matrix4();
export const tmpEuler = new Euler(0, 0, 0, "YXZ");
const tmpEulerB = new Euler();
export const tmpQuat = new Quaternion();
export const tmpVec = new Vector3();
export const tmpScale = new Vector3();
const ZERO_SCALE = new Matrix4().makeScale(0, 0, 0);

export const composeBone = (out, parent, pivot, x, y, z, scaleY = 1) => {
  tmpEulerB.set(x, y, z);
  tmpMatA.makeRotationFromEuler(tmpEulerB);
  if (scaleY !== 1) {
    tmpMatA.multiply(tmpMatB.makeScale(1, scaleY, 1));
  }
  return out
    .copy(parent)
    .multiply(tmpMatC.makeTranslation(pivot[0], pivot[1], pivot[2]))
    .multiply(tmpMatA)
    .multiply(tmpMatC.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
};

export function createRig(scene, champ) {
  const R = rigCache[champ];
  const U = {
    uB: {
      value: Array.from(
        {
          length: BONES,
        },
        () => new Matrix4(),
      ),
    },
    // the robot is made of boxes and stays stiff
    uSoft: {
      value: champ === "ikiz" ? 0 : 1,
    },
    uFx: {
      value: new Vector4(1, 0, 0, 0),
    },
    uTint: {
      value: new Color(),
    },
    // recolours the whole body: rgb and how much
    uMood: {
      value: new Vector4(0, 0, 0, 0),
    },
    // light around the edges: rgb and strength
    uGlow: {
      value: new Vector4(0, 0, 0, 0),
    },
  };
  const m = createRigMaterial(R.tex, U);
  const d = createRigDepthMaterial(U);
  const M = new Mesh(R.geo, m);
  M.customDepthMaterial = d;
  M.castShadow = M.receiveShadow = true;
  M.frustumCulled = false;
  scene.add(M);
  return {
    k: champ,
    U,
    m,
    d,
    M,
    acc: {},
    A: scene,
    used: 0,
    t: 0,
    aw: 0,
  };
}

export const disposeRig = (rig) => {
  if (rig.head) {
    disposeRig(rig.head);
  }
  rig.A.remove(rig.M);
  rig.m.dispose();
  rig.d.dispose();
  for (const q in rig.acc) {
    rig.A.remove(rig.acc[q]);
  }
};

export const attachAccessory = (rig, name, matrix, visible = true) => {
  let o = rig.acc[name];
  if (!visible) {
    return void (o && (o.visible = false));
  }
  o ||= rig.acc[name] = getAccessory(rig.A, name);
  o.visible = true;
  o.matrix.copy(matrix);
  o.matrixWorldNeedsUpdate = true;
  return o;
};

/** A damped spring per joint: stiff enough to hit the pose, loose enough to follow through. */
export const spring = (rig, name, target, dt, stiffness, damping) => {
  const store = (rig.springs ||= {});
  const s = (store[name] ||= [target, 0]);
  let left = Math.min(dt, 0.05);
  while (left > 0) {
    const h = Math.min(left, 1 / 120);
    s[1] += ((target - s[0]) * stiffness - s[1] * damping) * h;
    s[0] += s[1] * h;
    left -= h;
  }
  return s[0];
};

// drive the 12 joints from the shared pose vector
export function drawRig(rig, actor, root, dt) {
  const y = actor.P;
  const B = rig.U.uB.value;
  const fl = actor.flags | 0;
  const f2 = actor.fx2 | 0;
  const k = actor.champ;
  const dead = !!actor.D || !!actor.ghosted;
  const form = !dead && !!(fl & 16384);
  const M0 = rig.m0 || (rig.m0 = new Matrix4());

  const sc =
    RIG_SCALE *
    (rig.grow =
      (rig.grow ?? 1) +
      ((k === "ozan" && form ? 1.3 : 1) * (f2 & STATE.huge ? 1.3 : f2 & STATE.large ? 1.13 : 1) -
        (rig.grow ?? 1)) *
        Math.min(1, dt * 6)) *
    (rig.mini = (rig.mini ?? 1) + ((fl & 65536 ? 0.7 : 1) - (rig.mini ?? 1)) * Math.min(1, dt * 9));

  rig.t += dt;
  rig.M.visible = true;
  const act = actor.clip && !actor.low ? 1 : 0;
  rig.aw += (act - rig.aw) * Math.min(1, dt * (act ? 22 : 9));
  const aw = dead || actor.stun > 0.3 ? 1 : rig.aw;
  const seat = k === "berkay" && !form;
  const kep = k === "mehmet" && form;
  const w = actor.w || 0;
  const rec = actor.rec || 0;

  if (seat && !dead) {
    // the chair rocks on its own springs: back on the throttle, into every bend, up on one wheel at full speed
    const rush = f2 & STATE.rush ? 1 : 0;
    const slide = f2 & STATE.driftLeft ? 1 : f2 & STATE.driftRight ? -1 : 0;
    const lean = spring(rig, "lean", -(actor.turn || 0) * 0.3 * w - slide * 0.34, dt, 150, 13);
    const lift = spring(rig, "lift", -(actor.accel || 0) * 0.28 - rush * (slide ? 0.12 : 0.42), dt, 120, 11);
    tmpEuler.set(
      y[P_pitch] * 0.5 + y[P_spinePitch] * 0.12 + lift,
      actor.yaw + y[P_yaw],
      y[P_roll] * 0.3 + lean,
    );
    tmpQuat.setFromEuler(tmpEuler);
    M0.compose(
      tmpVec.set(
        actor.x + Math.sin(actor.yaw) * y[P_offsetZ] * actor.s,
        actor.y +
          Math.abs(Math.sin(rig.t * 17)) * 0.03 * w +
          Math.max(0, -lift) * 0.32 * actor.s +
          Math.abs(lean) * 0.22 * actor.s,
        actor.z + Math.cos(actor.yaw) * y[P_offsetZ] * actor.s,
      ),
      tmpQuat,
      tmpScale.set(actor.s * sc, actor.s * sc * (0.6 + 0.4 * y[P_squash]), actor.s * sc),
    );
  } else {
    M0.copy(root).multiply(tmpMatC.makeScale(sc, sc, sc));
  }

  // legs: thigh, knee and ankle angles, then the body sinks until the lower foot is on the floor
  const grounded = !dead && !seat && !kep && rec < 0.4;
  const legs = [0, 1].map((i) => {
    const bend = Math.max(0, y[P_kneeA + i]);
    const planted = 1 - w;
    const thigh = y[P_legA + i] + bend * 0.5 * planted * (dead ? 0 : 1);
    return {
      thigh,
      bend: Math.min(bend, 2.2),
      reach: THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh - bend),
    };
  });
  if (grounded) {
    const sink = LEG - Math.max(legs[0].reach, legs[1].reach);
    const up = Math.max(0, y[P_y]);
    const wanted = -sink * RIG_SCALE - Math.min(0, Math.max(y[P_y], -0.45));
    rig.sink = (rig.sink ?? wanted) + (wanted - (rig.sink ?? wanted)) * (1 - Math.exp(-30 * dt));
    M0.premultiply(tmpMatC.makeTranslation(0, rig.sink * actor.s * (1 - smoothstep(0.05, 0.4, up)), 0));
  }

  if (kep) {
    // he sits in the cabin whatever the body clip does
    tmpQuat.setFromEuler(tmpEuler.set(0, actor.yaw, 0));
    M0.compose(tmpVec.set(actor.x, actor.y, actor.z), tmpQuat, tmpScale.setScalar(actor.s * sc));
    M0.multiply(tmpMatC.makeTranslation(-0.22, 0.62, 0.05)).multiply(tmpMatC.makeScale(0.62, 0.62, 0.62));
  }

  B[0].copy(M0);
  B[1].copy(M0);
  const tp = !dead && !!(fl & 131072);
  let ap = [y[P_shoulderA], y[P_shoulderB]];
  let ao = [y[P_armOutA], y[P_armOutB]];
  const ai_ = [y[P_armInA], y[P_armInB]];
  let el = [y[P_elbowA], y[P_elbowB]];
  let hx = y[P_headPitch];
  let hy = y[P_headYaw];
  let hz = y[P_headRoll];
  let leg = [legs[0].thigh, legs[1].thigh];
  let tx = y[P_spinePitch];
  let ty = y[P_spineTwist];
  let tz = y[P_spineSide];

  if (seat) {
    const q = Math.sin(rig.t * 9) * 0.5 * w;
    tx = tx * 0.45 + (w ? 0.12 * w : 0);
    ty *= 0.6;
    for (const i of [0, 1]) {
      ap[i] = ap[i] * aw + (1 - aw) * (-0.05 + q);
      ao[i] = ao[i] * aw;
      el[i] = (el[i] - 1) * aw * 0.9 + (1 - aw) * -q * 0.5;
    }
  } else if (k === "berkay") {
    for (const i of [0, 1]) {
      el[i] -= 1;
    }
  }

  if (k === "emre") {
    for (const i of [0, 1]) {
      ap[i] = ap[i] * (0.25 + 0.75 * aw);
      el[i] = (el[i] - 1.45) * aw * 0.55;
    }
    if (fl & 524288 && !dead) {
      ap[0] = -0.75 + Math.sin(rig.t * 9) * 0.45;
      ai_[0] = Math.sin(rig.t * 6.3) * 0.6;
      ap[1] = -0.35;
      hx = 0.1;
      hy = Math.sin(rig.t * 6.3) * 0.2;
    }
  }

  if (fl & 2097152 && !dead) {
    const q = smoothstep(0.2, 0.45, rig.t % 2.2) * smoothstep(1.5, 1.2, rig.t % 2.2);
    ap[0] += (-1.35 - ap[0]) * q;
    el[0] += (2.0 - el[0]) * q;
    ai_[0] += (-0.55 - ai_[0]) * q;
    hx -= 0.2 * smoothstep(1.3, 1.6, rig.t % 2.2) * smoothstep(2.2, 1.9, rig.t % 2.2);
  }

  if (k === "kemal" && !act && w < 0.1 && !dead && rec < 0.1 && actor.kind === "c" && !actor.show) {
    const q = rig.t * 13;
    ap[0] = -0.95 + Math.sin(q) * 0.05;
    ap[1] = -0.95 - Math.sin(q * 1.1) * 0.05;
    el[0] = 0.75 + Math.sin(q * 1.3) * 0.12;
    el[1] = 0.75 - Math.sin(q * 1.2) * 0.12;
    ai_[0] = -0.35;
    ai_[1] = -0.35;
    hx += 0.12;
  }

  const cave = !dead && !!(fl & 16777216) && !kep;
  const yuv = !dead && !!(fl & 33554432);

  if (yuv) {
    tx = 0.42;
    ty = 0;
    for (const i of [0, 1]) {
      ap[i] = -1.35 + Math.sin(rig.t * 14 + i * 3) * 0.18;
      ao[i] = 0.12;
      el[i] = 0.25;
      ai_[i] = -0.1;
    }
  }

  if (cave && !act) {
    const q = Math.sin(rig.t * 7) * 0.25;
    tx += 0.24;
    hx -= 0.15;
    ap[0] = -2.1 + q;
    el[0] = 0.8;
    ao[0] = 0.35;
    ap[1] = 0.1 - q;
    ao[1] = 0.45;
    hz += Math.sin(rig.t * 5) * 0.18;
  }

  if (fl & 32768 && !dead) {
    hy += rig.t * 11;
    tz += Math.sin(rig.t * 7) * 0.12;
  }

  if (tp) {
    ap = [0, 0];
    ao = [1.45, 1.45];
    el = [0, 0];
    tx = ty = tz = 0;
    leg = [0, 0];
  }

  if (kep) {
    leg = [1.4, 1.4];
    ap = [-0.9, -0.9 + Math.sin(rig.t * 5) * 0.12];
    el = [0.6, 0.6];
  }

  // Bora holds the rifle at the hip and shakes with every shot
  if (!dead && f2 & STATE.rifle) {
    const kick = Math.sin(rig.t * 62) * 0.05;
    ap = [-0.72 + kick, -1.12 + kick];
    ai_[0] = 0.25;
    ai_[1] = 0.62;
    ao = [0.1, 0.02];
    el = [1.15, 0.55];
    tx = 0.26 + kick * 0.6;
    ty = -0.32;
    hy = 0.3;
    hx = -0.12;
  }

  // the doctor works behind the screen
  if (!dead && f2 & STATE.examining && !act) {
    const push = Math.sin(rig.t * 4.2);
    ap = [-1.25 + push * 0.08, -0.55];
    ai_[0] = 0.12;
    el = [0.45 - push * 0.12, 1.3];
    tx = 0.22 + push * 0.03;
    hx = 0.1;
    hz = Math.sin(rig.t * 1.7) * 0.1;
  }

  // everything above the hips follows with a little weight, so strikes overshoot and settle
  if (!dead) {
    tx = spring(rig, "tx", tx, dt, 560, 33);
    ty = spring(rig, "ty", ty, dt, 520, 31);
    tz = spring(rig, "tz", tz, dt, 380, 26);
    hx = spring(rig, "hx", hx, dt, 260, 20);
    hy = spring(rig, "hy", hy, dt, 240, 22);
    hz = spring(rig, "hz", hz, dt, 190, 16);
    for (const i of [0, 1]) {
      ap[i] = spring(rig, "ap" + i, ap[i], dt, 480, 29);
      ao[i] = spring(rig, "ao" + i, ao[i], dt, 300, 22);
      ai_[i] = spring(rig, "ai" + i, ai_[i], dt, 380, 26);
      el[i] = spring(rig, "el" + i, el[i], dt, 250, 19);
    }
  }

  // hips turn against the shoulders, roll with the steps and carry the weight from leg to leg
  const hip = (rig.hip ||= new Matrix4());
  const sway = seat || kep ? 0 : (leg[0] - leg[1]) * 0.5;
  const shift = seat || kep || dead ? 0 : actor.shift || 0;
  composeBone(hip, M0, BONE_PIVOTS[1], 0, -ty * 0.34 + sway * 0.26, sway * 0.05 * w + shift * 0.1);
  hip.multiply(tmpMatC.makeTranslation(shift * 0.045, 0, 0));
  if (!seat && !kep) {
    B[1].copy(hip);
  }

  const T = composeBone(
    B[4],
    seat || kep ? M0 : hip,
    BONE_PIVOTS[4],
    tx,
    ty * (seat || kep ? 1 : 1.3) - sway * 0.4,
    tz - shift * 0.13,
  );
  composeBone(B[5], T, BONE_PIVOTS[5], hx, hy, hz);

  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const a = i ? 9 : 6;
    composeBone(B[a], T, BONE_PIVOTS[a], ap[i], s * ai_[i], s * -ao[i]);
    composeBone(B[a + 1], B[a], BONE_PIVOTS[a + 1], -el[i], 0, 0);
    B[a + 2].copy(B[a + 1]);
    const b = i ? 3 : 2;
    if (seat) {
      B[b].copy(ZERO_SCALE);
      B[14 + i].copy(ZERO_SCALE);
      B[16 + i].copy(ZERO_SCALE);
    } else {
      const { bend } = legs[i];
      const out = s * -(0.05 + y[P_legSpread] * 0.8) - shift * 0.16;
      composeBone(B[b], hip, BONE_PIVOTS[b], -leg[i], 0, out);
      composeBone(B[14 + i], B[b], [BONE_PIVOTS[b][0], LEG - THIGH, 0], kep ? 0 : bend, 0, 0);
      // the sole stays level on the floor and points down in the air
      const lift = clamp(leg[i] - bend, -1.1, 0.7);
      composeBone(
        B[16 + i],
        B[14 + i],
        [BONE_PIVOTS[b][0], 0.13, 0],
        lift * (w > 0.3 ? 0.72 : 1),
        0,
        -out * 0.8,
      );
    }
  }

  if (k === "berkay" && form) {
    B[12].copy(ZERO_SCALE);
    B[13].copy(ZERO_SCALE);
  } else {
    B[12].copy(M0);
    B[13].copy(M0);
  }

  if (fl & 8388608 && !dead) {
    B[5].copy(ZERO_SCALE);
  }

  // the loose head: same mesh, every joint but the head shut
  if (yuv) {
    rig.rt = (rig.rt || 0) + dt;
    rig.spin = (rig.spin || 0) + dt * (5 + rig.rt * 2);
    const H = (rig.head ||= createRig(rig.A, k));
    const q = Math.min(1, rig.rt / 3.2);
    const R = 0.5 + q * 0.72;
    const V = 0.9 + q * 0.8;
    const h = H.U.uB.value;
    for (let i = 0; i < BONES; i++) {
      h[i].copy(ZERO_SCALE);
    }
    h[5]
      .compose(
        tmpVec.set(actor.x + Math.sin(actor.yaw) * V, R, actor.z + Math.cos(actor.yaw) * V),
        tmpQuat.setFromEuler(tmpEuler.set(rig.spin, actor.yaw, 0)),
        tmpScale.setScalar(R / 0.52),
      )
      .multiply(tmpMatC.makeTranslation(0, -2.52, -0.02));
    H.M.visible = true;
    H.U.uFx.value.set(1, 0, 0, 0);
    H.U.uTint.value.copy(actor.tint);
  } else {
    rig.rt = 0;
    if (rig.head) {
      rig.head.M.visible = false;
    }
  }

  drawExtras(rig, actor, { M0, dt, dead, form, w, act, hidden: !!(fl & 262144) });

  const F = rig.U.uFx.value;
  const gone = fl & 262144 && !dead;
  F.set(actor.alpha, actor.flash, actor.gold, actor.cold);
  rig.U.uTint.value.copy(actor.tint);
  const tr = actor.alpha < 0.99;

  if (rig.m.transparent !== tr) {
    rig.m.transparent = tr;
    rig.m.needsUpdate = true;
  }

  rig.M.castShadow = !tr;

  if (gone) {
    rig.M.visible = false;
  }

  // extras
  attachAccessory(
    rig,
    "tumsek",
    tmpMatA.compose(
      tmpVec.set(actor.x, 0, actor.z),
      tmpQuat.setFromEuler(tmpEuler.set(0, actor.yaw, 0)),
      tmpScale.set(1, 0.8 + 0.3 * Math.sin(rig.t * 24), 1),
    ),
    !!gone,
  );

  if (cave || rig.cave) {
    rig.cave = cave;
    attachAccessory(rig, "post", B[4], cave && !gone);
    attachAccessory(rig, "sac", B[5], cave && !gone);
    if (cave) {
      rig.mc ||= new Matrix4();
      rig.mc
        .copy(B[8])
        .multiply(tmpMatC.makeTranslation(-0.69, 0.74, 0.1))
        .multiply(tmpMatA.makeRotationX(1.35));
      attachAccessory(rig, "sopa", rig.mc, !gone);
    } else {
      attachAccessory(rig, "sopa", tmpMatA, false);
    }
  }

  if (k === "baris") {
    const on = !dead && !cave && !gone;
    (rig.m1 ||= new Matrix4())
      .copy(B[8])
      .multiply(tmpMatC.makeTranslation(-0.69, 0.74, 0.1))
      .multiply(tmpMatA.makeRotationX(1.35));
    rig.sab = (rig.sab || 0) + ((form ? 1 : 0) - (rig.sab || 0)) * Math.min(1, dt * 7);
    attachAccessory(rig, "klavye", rig.m1, on && !form);
    if (form) {
      rig.m1.multiply(tmpMatB.makeScale(1, 0.4 + 0.6 * rig.sab, 1));
    }
    attachAccessory(rig, "klavyeT", rig.m1, on && form);
  }

  if (k === "berkay") {
    rig.sab = (rig.sab || 0) + ((form ? 1 : 0) - (rig.sab || 0)) * Math.min(1, dt * 7);
    attachAccessory(rig, "kilic", (rig.m1 ||= new Matrix4()), form && !cave);
    if (form && !cave) {
      rig.m1
        .copy(B[8])
        .multiply(tmpMatC.makeTranslation(-0.69, 0.74, 0.1))
        .multiply(tmpMatA.makeRotationX(1.0 + 0.35))
        .multiply(tmpMatB.makeScale(1, Math.max(0.05, rig.sab), 1));
      attachAccessory(rig, "kilic", rig.m1);
    }
  }

  if (k === "ozan") {
    const q = fl & 2097152 && !dead;
    attachAccessory(rig, "sigara", tmpMatA, !!q);
    if (q) {
      rig.m1 ||= new Matrix4();
      rig.m1
        .copy(B[8])
        .multiply(tmpMatC.makeTranslation(-0.66, 0.74, 0.16))
        .multiply(tmpMatA.makeRotationX(1.2));
      attachAccessory(rig, "sigara", rig.m1);
    }
    attachAccessory(rig, "kova", tmpMatA, form);
    if (form) {
      rig.m2 ||= new Matrix4();
      rig.m2
        .copy(B[11])
        .multiply(tmpMatC.makeTranslation(0.72, 0.5, 0.22))
        .multiply(tmpMatA.makeRotationX(y[P_elbowB] + 0.1));
      attachAccessory(rig, "kova", rig.m2);
    }
  }

  if (k === "mehmet") {
    const N = ["sasi", "kabin", "bom", "kepce"];
    if (!kep || gone) {
      for (const q of N) {
        attachAccessory(rig, q, tmpMatA, false);
      }
    } else {
      const R0 = (rig.e0 ||= new Matrix4());
      const R1 = (rig.e1 ||= new Matrix4());
      const R2 = (rig.e2 ||= new Matrix4());
      const R3 = (rig.e3 ||= new Matrix4());
      const h = actor.s * 1.12;
      const pr = act && actor.clip ? Math.sin(Math.min(1, actor.ct / actor.clip.d) * Math.PI) : 0;
      tmpQuat.setFromEuler(tmpEuler.set(0, actor.yaw, 0));
      R0.compose(tmpVec.set(actor.x, actor.y, actor.z), tmpQuat, tmpScale.set(h, h, h));
      attachAccessory(rig, "sasi", R0);
      R1.copy(R0)
        .multiply(tmpMatA.makeRotationY(pr * (actor.cm ? 0.7 : -0.7) + (actor.hy || 0) * 0.5))
        .multiply(tmpMatC.makeTranslation(0, 0.02 * Math.sin(rig.t * 30), 0));
      attachAccessory(rig, "kabin", R1);
      R2.copy(R1)
        .multiply(tmpMatC.makeTranslation(0.68, 1.4, 0.6))
        .multiply(tmpMatA.makeRotationX(-0.95 + pr * 0.75));
      attachAccessory(rig, "bom", R2);
      R3.copy(R2)
        .multiply(tmpMatC.makeTranslation(0, 0, 1.95))
        .multiply(tmpMatA.makeRotationX(1.75 - pr * 0.9));
      attachAccessory(rig, "kepce", R3);
    }
  }
}
