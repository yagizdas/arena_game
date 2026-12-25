import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Points,
  Quaternion,
  ShaderMaterial,
} from "three";
import { MAX_FEET } from "./bounds.js";
import { color, hash2, vec3 } from "./helpers.js";
import { createGrassTuft, createRippleGeometry } from "./vegetation.js";

export function buildFoliage(map) {
  const {
    still,
    group,
    timeUniform,
    feetUniform,
    focusUniform,
    pixelUniform,
    random,
    foliageChunks,
    glowPoints,
    extraPoints,
    grassDensity,
  } = map;

  const foliageMaterial = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });

  foliageMaterial.onBeforeCompile = (k) => {
    Object.assign(k.uniforms, {
      time: timeUniform,
      mv: feetUniform,
    });
    k.vertexShader = k.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float time;uniform vec4 mv[${MAX_FEET}];`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      { vec3 rp=instanceMatrix[3].xyz;float hh=max(position.y,0.)*length(instanceMatrix[1].xyz);float k=hh*hh;
        vec2 o=vec2(.11,.04)*(sin(time*1.1+rp.x*.55+rp.z*.35)+.4*sin(time*2.3+rp.x*1.7))*k;
        for(int i=0;i<${MAX_FEET};i++){vec2 d=rp.xz-mv[i].xy;float l=length(d)+.001;o+=d/l*mv[i].z*min(k,hh)*.75*smoothstep(1.5,.25,l);}
        vec2 ax=normalize(instanceMatrix[0].xz);float sx=length(instanceMatrix[0].xyz);transformed.xz+=vec2(dot(o,ax),dot(o,vec2(-ax.y,ax.x)))/sx; }`,
      );
    k.fragmentShader = k.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      `#include <normal_fragment_begin>
normal=normalize(vNormal);`,
    );
  };

  const M = ["#f0cf8a", "#d9b468", "#c79a4e", "#e6c27a"];

  const foliageShapes = {
    tuft: createGrassTuft(5, {
      n: 9,
      h: [0.28, 0.6],
      w: 0.035,
      sp: 0.14,
      lean: 1.1,
      seg: 2,
      c0: "#3a3216",
      c1: ["#c9c07a", "#a8a45c", "#d8c684"],
    }),
    reed: createGrassTuft(9, {
      n: 12,
      h: [0.8, 1.55],
      w: 0.034,
      sp: 0.24,
      lean: 0.85,
      seg: 4,
      c0: "#2c1c0c",
      c1: M,
    }),
    cat: createGrassTuft(13, {
      n: 9,
      h: [1, 1.5],
      w: 0.03,
      sp: 0.2,
      lean: 0.4,
      seg: 3,
      c0: "#2c2410",
      c1: ["#b7ab62", "#8f9a4c", "#d2b56c"],
      head: 1,
    }),
    lily: createRippleGeometry(0),
    lilyf: createRippleGeometry(1),
  };

  {
    const k = new Matrix4();
    const Z = new Quaternion();
    const z = vec3(0, 1, 0);
    for (const [f, J] of foliageChunks) {
      const y = new InstancedMesh(foliageShapes[f.split(":")[0]], foliageMaterial, J.length);
      J.forEach(([$, v, V, ue, re, Te], je) => {
        y.setMatrixAt(
          je,
          k.compose(
            vec3($, v, V),
            Z.setFromAxisAngle(z, hash2(je, 3) * 6.28),
            vec3(ue, re * (f[0] === "l" ? ue : 1), ue),
          ),
        );
        y.setColorAt(je, color(Te));
      });
      y.receiveShadow = true;
      y.computeBoundingSphere();
      group.add(y);
    }
  }

  const addPoints = (k, Z) => {
    const z = new BufferGeometry();
    for (const [J, [y, $]] of Object.entries(k)) {
      z.setAttribute(J, new BufferAttribute(new Float32Array(y), $));
    }
    const f = new Points(
      z,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          time: timeUniform,
          px: pixelUniform,
          foc: focusUniform,
        },
        ...Z,
      }),
    );
    f.frustumCulled = false;
    f.onBeforeRender = (J, y, $) => {
      pixelUniform.value = J.getRenderTarget()?.height ?? J.domElement.height;
      pixelUniform.value *= $.projectionMatrix.elements[5] * 0.5;
    };
    group.add(f);
    return f;
  };

  const pointShader = (
    k,
  ) => `varying vec4 vC;void main(){float k=smoothstep(.5,.0,length(gl_PointCoord-.5));gl_FragColor=vec4(vC.rgb,vC.a*${k});
#include <colorspace_fragment>
}`;

  addPoints(
    {
      position: [glowPoints.flatMap((k) => k.slice(0, 3)), 3],
      gc: [glowPoints.flatMap((k) => k[4].toArray()), 3],
      gs: [glowPoints.flatMap((k) => [k[3], k[5], k[6]]), 3],
    },
    {
      blending: AdditiveBlending,
      fragmentShader: pointShader("k*k"),
      vertexShader:
        "attribute vec3 gc,gs;uniform float time,px;varying vec4 vC;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*gs.x/-v.z;float t=time*(3.+gs.z*4.)+gs.z*60.;vC=vec4(gc,.42*(1.-gs.y*.5*(sin(t)*.6+sin(t*2.3)*.4)));}",
    },
  );

  if (!still) {
    const k = extraPoints.flatMap(([J, y, $, v]) =>
      Array.from(
        {
          length: 9,
        },
        (V, ue) => [J, y, $, ue / 9, v],
      ),
    );
    addPoints(
      {
        position: [k.flatMap((J) => J.slice(0, 3)), 3],
        s: [k.flatMap((J) => J.slice(3)), 2],
      },
      {
        fragmentShader: pointShader("k"),
        vertexShader:
          "attribute vec2 s;uniform float time,px;varying vec4 vC;void main(){float t=fract(time*.16+s.x);vec3 p=position+vec3(sin(t*5.+s.x*9.)*.25+t*.7,t*2.6,0.)*s.y;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*s.y*(.35+t*1.3)/-v.z;vC=vec4(1.,.9,.76,.2*smoothstep(0.,.15,t)*(1.-t));}",
      },
    );
    const Z = Math.round(150 * grassDensity);
    const z = [];
    const f = [];
    for (let J = 0; J < Z; J++) {
      z.push(random() * 46, 0.25 + random() * 2.4, random() * 32);
      f.push(random());
    }
    addPoints(
      {
        position: [z, 3],
        s: [f, 1],
      },
      {
        blending: AdditiveBlending,
        fragmentShader: pointShader("k*k"),
        vertexShader: `attribute float s;uniform float time,px;uniform vec2 foc;varying vec4 vC;void main(){vec3 p=position;p.x+=sin(time*.23+s*40.)*1.2+time*.12;p.z+=cos(time*.19+s*90.)*1.1;p.y+=sin(time*.31+s*70.)*.3;vec2 b=vec2(46.,32.),o=foc+vec2(0.,-4.);p.xz=o+mod(p.xz-o+b*.5,b)-b*.5;
      float j=smoothstep(-6.5,-8.5,p.z)*step(abs(p.x),38.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*mix(.09,.34,j)*(.6+s*.8)/-v.z;vec2 e=smoothstep(b*.5,b*.5-3.,abs(p.xz-o));vC=vec4(mix(vec3(1.,.72,.4),vec3(.62,.9,.22),j),e.x*e.y*mix(.32,.85*smoothstep(.2,.95,sin(time*1.3+s*200.)*.5+.5),j));}`,
      },
    );
  }
}
