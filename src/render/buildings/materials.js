import {
  Color,
  DoubleSide,
  Euler,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshDepthMaterial,
  MeshLambertMaterial,
  Quaternion,
  RGBADepthPacking,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { TAU, easeOutBack, smoothstep } from "../../core/math.js";
import { TEAM_THREE_COLORS } from "../../data/colors.js";
import { createBuilder } from "./builder.js";
import { world } from "../current-map.js";
import { MAX_DEBRIS, MAX_PARTS } from "./constants.js";

const PART_VERTEX_GLSL = `attribute vec4 tag;uniform mat4 uP[${MAX_PARTS}];uniform mat4 uB;uniform vec2 uBend;uniform float uT,uStill;
varying vec4 vTag;varying vec2 vU;varying vec3 vN2,vV2,vL2;
mat4 partM(){return uP[int(tag.x+.5)];}
vec3 place(vec3 p){float w=0.;if(tag.y>4.5&&tag.y<5.5){float s=tag.w>.5?1.-uv.x:uv.x;w=sin(uT*4.2-s*5.+tag.z*9.)*.09*s;p.z+=w;p.y+=w*.25-s*s*.06;}
 p=(partM()*vec4(p,1.)).xyz;if(tag.x<${MAX_DEBRIS - 0.5}){p.xz+=uBend*p.y*.1;p=(uB*vec4(p,1.)).xyz;}return p;}`;

export function createBuildingMaterials(atlas, uniforms) {
  const t = new MeshLambertMaterial({
    vertexColors: true,
  });

  t.onBeforeCompile = (n) => {
    Object.assign(n.uniforms, uniforms);
    n.vertexShader = n.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
` + PART_VERTEX_GLSL,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 objectNormal=mat3(partM())*normal;if(tag.x<${MAX_DEBRIS - 0.5})objectNormal=mat3(uB)*objectNormal;objectNormal=normalize(objectNormal);vTag=tag;vU=uv;vL2=position;`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed=place(position);")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vN2=normalize(transformedNormal);vV2=-mvPosition.xyz;`,
      );
    n.fragmentShader = n.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      uniform sampler2D uTex;uniform vec3 uTeam;uniform float uT,uLit,uStill,uFlash,uPow;varying vec4 vTag;varying vec2 vU;varying vec3 vN2,vV2,vL2;vec3 em;
      float hh(float a){return fract(sin(a*91.7+3.1)*437.585);}
      // is this window lit now? each one changes its mind every ~25 s, with a short flicker
      float lamp(float ph){float c=uStill>.5?ph*37.:uT*.04+ph*37.,n=floor(c),f=fract(c),a=step(hh(ph+n*.173),uLit),b=step(hh(ph+(n-1.)*.173),uLit);return f<.03?(fract(uT*7.+ph*5.)>.5?a:b):a;}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      { float k=floor(vTag.y+.5),ph=vTag.z,w=vTag.w;em=vec3(0.);float fr=1.-abs(dot(normalize(vN2),normalize(vV2)));
        vec3 sky=mix(vec3(.10,.20,.30),vec3(.55,.62,.66),pow(fr,1.6)),warm=mix(vec3(1.,.42,.10),vec3(1.,.64,.26),fract(ph*7.));
        if(k==1.){ // flat window: two panes, teal balustrade
          float on=lamp(ph);float fm=max(step(.45,vU.x)*step(vU.x,.55),max(step(vU.x,.07),step(.93,vU.x)));fm=max(fm,step(.95,vU.y));
          vec3 g=mix(vec3(.075,.10,.13),vec3(.22,.28,.32),vU.y*.6);if(ph>.94)warm=mix(vec3(.35,.55,1.),vec3(.6,.8,1.),uStill>.5?.5:step(.5,fract(uT*1.7+ph*50.)));
          em=warm*vec3(1.,.82,.6)*on*(1.-fm)*(.62+.25*vU.y);diffuseColor.rgb=mix(mix(g,vec3(.10,.04,.01),on),vec3(.17,.12,.09),fm);
          if(vU.y<.3){diffuseColor.rgb=mix(vec3(.30,.55,.50),diffuseColor.rgb,.3);em*=.45;} }
        else if(k==2.){vec3 t=uTeam*uTeam;diffuseColor.rgb*=w>.5?mix(vec3(.34,.32,.33),mix(t,uTeam,.35),.6):mix(t,uTeam,.3);}
        else if(k==3.){float pu=uStill>.5?.8:.78+.22*sin(uT*2.6+vL2.x);if(w>2.5)pu*=1.25;else if(w>.5&&w<1.5)pu=1.;vec3 t=uTeam;diffuseColor.rgb=t*.35;em=mix(t*t,t,.35)*pu*uPow;if(w>2.5)em=mix(em,vec3(1.,.95,.85)*uPow,pow(1.-fr,3.)*.55);if(w>1.5&&w<2.5)em*=.45;}
        else if(k==4.){float a=smoothstep(.35,.65,texture2D(uTex,vU).r);vec3 bg=uTeam*uTeam*.62;diffuseColor.rgb=mix(bg,vec3(1.,.93,.78),a);em=mix(bg*.35,vec3(1.,.86,.6)*.55,a)*(w>.5?uPow:.3);}
        else if(k==5.){diffuseColor.rgb=mix(uTeam*uTeam,uTeam,.2);em=uTeam*uTeam*.18;float d=fract(vU.x*1.5+vU.y*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.8),step(.36,d)*step(d,.62));}
        else if(k==6.){diffuseColor.rgb=mix(vec3(.07,.27,.52),vec3(.36,.62,.86),fr);vec2 q=fract(vU*vec2(3.,2.));float l=max(step(q.x,.09),step(q.y,.07));if(w<.5){float on=lamp(ph);em=mix(vec3(1.,.42,.10),vec3(1.,.58,.2),vU.y)*on*.62*(1.-l);diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.2,.11,.05),on),vec3(.86,.92,.98),l*.75);if(on<.5)em=vec3(.0,.035,.09);}else{em=vec3(.02,.12,.26);} }
        else if(k==7.){vec2 q=vU*vec2(7.,8.);vec2 f=fract(q);float l=max(step(f.x,.05),step(f.y,.07));float t=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5);diffuseColor.rgb=mix(vec3(.27,.30,.36)*(.85+.3*t),vec3(.12),l);
          float gl=step(.72,fract(t*5.3))*lamp(t*.9);diffuseColor.rgb*=1.-gl*.6;em=vec3(1.,.48,.15)*gl*.6*(1.-l)*smoothstep(1.,.2,length(f-.5)*1.3);}
        else if(k==8.){vec2 q=vU*w;vec2 f=fract(q);float l=max(step(f.x,.14),step(f.y,.14));float on=lamp(ph+floor(vU.y*1.9)*.31);diffuseColor.rgb=mix(mix(vec3(.10,.13,.16),vec3(.16,.08,.03),on),vec3(.34,.15,.10),l);em=mix(vec3(1.,.40,.10),vec3(1.,.60,.22),clamp(vU.y*.4,0.,1.))*on*(1.-l)*.9;}
        ${world.currentMap ? "" : "if(k<.5||k>8.5){vec3 wn=normalize((vec4(normalize(vN2),0.)*viewMatrix).xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.50,.60),smoothstep(.6,.85,wn.y)*.8);}"}
        diffuseColor.rgb*=.90;diffuseColor.rgb+=uFlash*.5;em+=uFlash*vec3(.25,.2,.15); }`,
      )
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=em;");
  };

  t.customProgramCacheKey = () => `bina${world.currentMap}`;

  const i = new MeshDepthMaterial({
    depthPacking: RGBADepthPacking,
  });

  i.onBeforeCompile = (n) => {
    Object.assign(n.uniforms, uniforms);
    n.vertexShader = n.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
` + PART_VERTEX_GLSL.replace("varying vec4 vTag;varying vec2 vU;varying vec3 vN2,vV2,vL2;", ""),
      )
      .replace("#include <begin_vertex>", "vec3 transformed=place(position);");
  };

  i.customProgramCacheKey = () => "binaD";

  return {
    m: t,
    d: i,
  };
}

export function createSmoke(scene, capacity) {
  const t = new IcosahedronGeometry(1, 2);

  const i = new InstancedMesh(
    t,
    new MeshLambertMaterial({
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      emissive: "#7d7064",
    }),
    capacity,
  );

  const n = [];
  const s = new Matrix4();
  const o = new Color();
  i.frustumCulled = false;
  i.visible = false;
  i.setColorAt(0, o);
  scene.add(i);

  return {
    put(a, c, r, B = {}) {
      if (n.length >= capacity) {
        n.shift();
      }
      n.push({
        x: a,
        y: c,
        z: r,
        vx: B.vx || 0,
        vy: B.vy ?? 0.6,
        vz: B.vz || 0,
        r: B.r || 0.25,
        d: B.d || 1.6,
        t: 0,
        g: B.g ?? 0.8,
        c: B.c || "#d9cbb8",
      });
    },
    update(a) {
      let c = 0;
      for (let r = n.length - 1; r >= 0; r--) {
        const B = n[r];
        if ((B.t += a / B.d) >= 1) {
          n.splice(r, 1);
        }
      }
      for (const r of n) {
        r.x += r.vx * a;
        r.y += r.vy * a;
        r.z += r.vz * a;
        r.vx *= 1 - a * r.g;
        r.vz *= 1 - a * r.g;
        const B = r.r * (0.35 + 1.1 * Math.sqrt(r.t)) * (1 - smoothstep(0.55, 1, r.t));
        i.setMatrixAt(c, s.makeScale(B, B, B).setPosition(r.x, r.y, r.z));
        i.setColorAt(c++, o.set(r.c));
      }
      i.count = c;
      i.visible = c > 0;
      if (c) {
        i.instanceMatrix.needsUpdate = true;
        i.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(i);
      t.dispose();
      i.material.dispose();
      i.dispose();
    },
  };
}

export function createDebris(scene, capacity) {
  const t = createBuilder(9);

  t.cyl(0.09, 0.09, 0.62, 0, 0, 0, "#fff4d8", {
    seg: 7,
    rz: Math.PI / 2,
    mid: 1,
  });

  t.torus(0.1, 0.035, 0, 0, 0, "#df1d1c", {
    rx: 0,
    ry: Math.PI / 2,
    seg: 8,
    t: 4,
  });

  t.box(0.1, 0.2, 0.02, 0.02, -0.12, 0.07, "#df1d1c", {
    rz: 0.3,
  });

  const i = t.build();
  i.deleteAttribute("tag");

  const n = new InstancedMesh(
    i,
    new MeshLambertMaterial({
      vertexColors: true,
      emissive: "#6b5a40",
    }),
    capacity,
  );

  const s = [];
  const o = new Matrix4();
  const a = new Euler();
  const c = new Quaternion();
  const r = new Vector3();
  const B = new Vector3();
  n.frustumCulled = false;
  n.visible = false;
  scene.add(n);

  return {
    burst(l, d, u, w) {
      for (let F = 0; F < w; F++) {
        if (s.length >= capacity) {
          s.shift();
        }
        const p = Math.random() * TAU;
        const Q = 1 + Math.random() * 3.6;
        s.push({
          x: l,
          y: d,
          z: u,
          vx: Math.cos(p) * Q,
          vy: 5 + Math.random() * 6,
          vz: Math.sin(p) * Q,
          a: Math.random() * 6,
          b: Math.random() * 6,
          w: 3 + Math.random() * 7,
          t: 0,
          d: 3 + Math.random() * 1.6,
          s: 0.8 + Math.random() * 0.45,
        });
      }
    },
    update(l) {
      let d = 0;
      for (let u = s.length - 1; u >= 0; u--) {
        if ((s[u].t += l) >= s[u].d) {
          s.splice(u, 1);
        }
      }
      for (const u of s) {
        u.vy = Math.max(-1.7, u.vy - 11 * l);
        if (u.y < 0.15 && u.vy < 0) {
          u.y = 0.12;
          u.vx = u.vz = u.vy = 0;
          u.w = 0;
        }
        u.x += u.vx * l;
        u.y += u.vy * l;
        u.z += u.vz * l;
        u.vx *= 1 - 0.7 * l;
        u.vz *= 1 - 0.7 * l;
        u.a += u.w * l;
        u.b += u.w * 0.6 * l;
        const w = u.s * (1 - smoothstep(u.d - 0.5, u.d, u.t));
        n.setMatrixAt(
          d++,
          o.compose(r.set(u.x, u.y, u.z), c.setFromEuler(a.set(u.w ? u.a : 0, u.b, 0)), B.setScalar(w)),
        );
      }
      n.count = d;
      n.visible = d > 0;
      if (d) {
        n.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(n);
      i.dispose();
      n.material.dispose();
      n.dispose();
    },
  };
}

export function createShieldDomes(scene, capacity, time, still) {
  const n = new SphereGeometry(1, 36, 14, 0, TAU, 0, Math.PI / 2);
  const s = new InstancedBufferAttribute(new Float32Array(capacity), 1);
  n.setAttribute("aO", s);
  const o = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uT: time,
    },
    vertexShader:
      "attribute float aO;varying float o;varying vec3 c,n,v,p;void main(){o=aO;c=instanceColor;p=position;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=-q.xyz;gl_Position=projectionMatrix*q;}",
    fragmentShader: `uniform float uT;varying float o;varying vec3 c,n,v,p;
    float hex(vec2 q){q.x*=1.1547;q.y+=mod(floor(q.x),2.)*.5;q=abs(fract(q)-.5);return abs(max(q.x*1.5+q.y,q.y*2.)-1.);}
    void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float h=smoothstep(.10,.0,hex(vec2(atan(p.x,p.z)*4.775,p.y*7.)));float w=.5+.5*sin(p.y*9.-uT*1.6);
      float a=.025+pow(f,3.)*.42+h*(.06+.12*w)*(1.-p.y*.6)+smoothstep(.09,.0,p.y)*.3;gl_FragColor=vec4(mix(c,vec3(1.),.18+.25*pow(f,4.)),a*o);
      #include <colorspace_fragment>
    }`,
  });
  const a = new InstancedMesh(n, o, capacity);
  const c = new Matrix4();
  a.setColorAt(0, TEAM_THREE_COLORS[0]);
  a.frustumCulled = false;
  a.renderOrder = 3;
  a.visible = false;
  scene.add(a);
  return {
    update(r) {
      let B = 0;
      for (const l of r) {
        if (l.sh <= 0.01 || B >= capacity) {
          continue;
        }
        const d = l.shPop ? 1 + (1 - l.sh) * 0.28 : 1;
        const u = (l.nexus ? 3.35 : 1.85) * d;
        const w = (l.nexus ? 6.1 : l.H + 1.75) * d * (l.shPop ? 1 : easeOutBack(l.sh));
        a.setMatrixAt(B, c.makeScale(u, w, u).setPosition(l.x, 0.02, l.z));
        a.setColorAt(B, TEAM_THREE_COLORS[l.team]);
        s.array[B++] = l.sh;
      }
      a.count = B;
      a.visible = B > 0;
      if (B) {
        a.instanceMatrix.needsUpdate = true;
        a.instanceColor.needsUpdate = true;
        s.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(a);
      n.dispose();
      o.dispose();
      a.dispose();
    },
  };
}
// ---------- iki harita: PEPI Meydanı ve Yeditepe ----------
