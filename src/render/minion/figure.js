import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { base64ToBuffer } from "../../core/bytes.js";
import { environment } from "../environment.js";
import { NOISE_GLSL } from "../shaders/noise.js";

const HEAD_LOOK_GLSL = `
  uniform vec3 look;uniform float time,follow;varying vec3 vO;varying vec3 vON;
  mat3 headM(float y,mat4 m){
    #ifdef ARM
    return mat3(1.);
    #endif
    vec3 t=(vec4(look-(m*vec4(0.,3.6,0.,1.)).xyz,0.)*m).xyz;
    float k=smoothstep(3.05,3.42,y)*follow,a=clamp(atan(t.x,max(t.z,.2)),-.95,.95)*k,b=clamp(-atan(t.y,max(length(t.xz),.2)),-.38,.32)*k;
    if(t.z<0.)a*=smoothstep(-6.,0.,t.z);
    float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb);
  }
  #ifdef USE_INSTANCING
    #define OM (modelMatrix*instanceMatrix)
    #ifdef FIGHTER
    #define PH float(gl_InstanceID)*2.1
    #else
    #define PH (instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7)
    #endif
  #else
    #define OM modelMatrix
    #define PH 0.
  #endif`;

const HEAD_LOOK_BODY_GLSL = `
  transformed=headM(position.y,OM)*(transformed-vec3(0.,3.15,0.))+vec3(0.,3.15,0.);
  {float br=sin(time*1.5+PH),up=smoothstep(.7,2.2,position.y);transformed.z*=1.+br*.014*up*smoothstep(3.4,2.4,position.y);transformed.x+=sin(time*.8+PH)*.02*up;transformed.y+=br*.009*up;}`;

const decodeQuantizedMesh = (data) => {
  const e = new Uint16Array(base64ToBuffer(data.p));
  const t = e.length / 3;
  const i = new Float32Array(t * 3);
  for (let s = 0; s < t * 3; s++) {
    i[s] = data.lo[s % 3] + (e[s] / 65535) * (data.hi[s % 3] - data.lo[s % 3]);
  }
  const n = new BufferGeometry();
  n.setAttribute("position", new BufferAttribute(i, 3));
  n.setIndex(new BufferAttribute(new Uint16Array(base64ToBuffer(data.i)), 1));
  n.computeVertexNormals();
  return n;
};

const loadTexture = (url, anisotropy) =>
  new Promise((t) =>
    new TextureLoader().load(url, (i) => {
      i.colorSpace = SRGBColorSpace;
      i.anisotropy = anisotropy;
      t(i);
    }),
  );

export async function loadMinionFigure(data, anisotropy) {
  const [frontTexture, backTexture] = await Promise.all([
    loadTexture(data.front, anisotropy),
    loadTexture(data.back, anisotropy),
  ]);

  const n = {
    value: data.mesh.cx,
  };

  const s = (l) =>
    Object.assign(l.uniforms, {
      look: environment.look,
      time: environment.time,
      follow: environment.follow,
      tF: {
        value: frontTexture,
      },
      tB: {
        value: backTexture,
      },
      cx: n,
    });

  const o = new MeshStandardMaterial({
    roughness: 0.58,
  });

  const a = (
    l,
    d = {
      common: HEAD_LOOK_GLSL,
      normal: "objectNormal=headM(position.y,OM)*objectNormal;",
      body: HEAD_LOOK_BODY_GLSL,
      paint: "",
    },
  ) => {
    s(l);
    l.vertexShader = l.vertexShader
      .replace("#include <common>", "#include <common>" + d.common)
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
vO=position;vON=objectNormal;` + d.normal,
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>" + d.body);
    l.fragmentShader = l.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform sampler2D tF,tB;uniform float cx;varying vec3 vO;varying vec3 vON;${NOISE_GLSL}`,
      )
      .replace(
        "#include <map_fragment>",
        `
        vec2 px=vec2(vO.x*400.+cx,1640.-vO.y*400.);vec2 fu=vec2(px.x/980.,1.-px.y/1712.);
        vec3 n0=normalize(vON);
        #ifdef FIGHTER
        fu.x-=n0.x*abs(n0.x)*.045*smoothstep(3.2,3.,vO.y);   // seen from the side, use the skin just inside the outline
        #endif
        vec3 tx=mix(texture2D(tB,fu).rgb,texture2D(tF,fu).rgb,smoothstep(-.2,.25,n0.z));
        float grain=fbm(vec2(vO.x+vO.z,vO.y)*70.);tx*=.93+.14*grain;
        diffuseColor.rgb*=tx*vec3(.80,1.12,1.75);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.70)*mix(vec3(.46,.50,.62),vec3(.92),smoothstep(-.1,2.6,vO.y));` +
          d.paint,
      );
  };

  o.onBeforeCompile = (l) => a(l);

  const c = new MeshDepthMaterial({
    depthPacking: RGBADepthPacking,
  });

  c.onBeforeCompile = (l) => {
    s(l);
    l.vertexShader = l.vertexShader
      .replace("#include <common>", "#include <common>" + HEAD_LOOK_GLSL)
      .replace("#include <begin_vertex>", "#include <begin_vertex>" + HEAD_LOOK_BODY_GLSL);
  };

  const r = new Mesh(decodeQuantizedMesh(data.mesh), o);
  r.customDepthMaterial = c;
  r.castShadow = r.receiveShadow = true;
  r.frustumCulled = false;

  return {
    mesh: r,
    mat: o,
    dep: c,
    part: (l, d) => {
      const u = l.startsWith("arm");
      const w = new InstancedMesh(decodeQuantizedMesh(data[l]), o.clone(), d);
      const F = c.clone();
      w.material.onBeforeCompile = o.onBeforeCompile;
      F.onBeforeCompile = c.onBeforeCompile;
      for (const p of [w.material, F]) {
        p.defines = {
          ...p.defines,
          FIGHTER: 1,
          ...(u
            ? {
                ARM: 1,
              }
            : {}),
        };
      }
      w.customDepthMaterial = F;
      w.castShadow = w.receiveShadow = true;
      w.frustumCulled = false;
      w.count = 0;
      for (let p = 0; p < d; p++) {
        w.setColorAt(p, new Color(1, 1, 1));
      }
      return w;
    },
    lod: () => decodeQuantizedMesh(data.lod),
    geo: (l) => decodeQuantizedMesh(data[l]),
    skin: a,
    tex: [frontTexture, backTexture],
  };
}
