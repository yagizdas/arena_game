import {
  BufferGeometry,
  CircleGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { smoothstep } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { MAP_BOUNDS, MAP_DEPTH, MAP_WIDTH, WATER_Y } from "./bounds.js";
import { stripAttributes } from "./geometry.js";
import { createGroundNormalMap } from "./ground-texture.js";
import { color, glslColor, valueNoise } from "./helpers.js";
import { groundHeight, groundWeights } from "./terrain.js";
import { createPitTexture } from "./theme.js";
import { CAMPUS_GROUND_GLSL } from "./yeditepe.js";
import { NOISE_GLSL } from "../shaders/noise.js";

export function buildGround(map) {
  const { group, timeUniform, noiseUniform, textures, staticChunks, obstacles, Ee, addDecal } = map;
  const WEIGHT_SCALE = 6;
  const weightWidth = MAP_WIDTH * WEIGHT_SCALE;
  const weightHeight = MAP_DEPTH * WEIGHT_SCALE;
  const weightHeights = new Float32Array(weightWidth * weightHeight);
  const weightPixels = new Uint8Array(weightWidth * weightHeight * 4);

  for (const [k, Z, z, f] of obstacles) {
    const J = (k - MAP_BOUNDS.x0) * WEIGHT_SCALE;
    const y = (Z - MAP_BOUNDS.z0) * WEIGHT_SCALE;
    const $ = z * WEIGHT_SCALE;
    for (let v = Math.max(0, (y - $) | 0); v < Math.min(weightHeight, y + $); v++) {
      for (let V = Math.max(0, (J - $) | 0); V < Math.min(weightWidth, J + $); V++) {
        const ue = Math.hypot(V - J, v - y) / $;
        if (ue < 1) {
          weightHeights[v * weightWidth + V] = Math.max(
            weightHeights[v * weightWidth + V],
            f * (1 - ue * ue) ** 1.5,
          );
        }
      }
    }
  }

  for (let k = 0, Z = 0; k < weightHeight; k++) {
    for (let z = 0; z < weightWidth; z++, Z += 4) {
      const f = MAP_BOUNDS.x0 + (z + 0.5) / WEIGHT_SCALE;
      const J = MAP_BOUNDS.z0 + (k + 0.5) / WEIGHT_SCALE;
      const y = groundWeights(f, J);
      let $ = weightHeights[k * weightWidth + z];
      if (!world.currentMap && y[1] > 0.1) {
        $ = Math.max(
          $,
          y[1] * 0.34 * smoothstep(0.42, 0.7, valueNoise(f * 0.42 + 70, J * 0.42)) * (1 - y[2] * 0.6),
        );
      }
      weightPixels[Z] = y[0] * 255;
      weightPixels[Z + 1] = y[1] * 255;
      weightPixels[Z + 2] = y[2] * 255;
      weightPixels[Z + 3] = (1 - $) * 255;
    }
  }

  const weightTexture = new DataTexture(weightPixels, weightWidth, weightHeight);
  weightTexture.magFilter = weightTexture.minFilter = LinearFilter;
  weightTexture.needsUpdate = true;
  const groundNormalMap = createGroundNormalMap();
  textures.push(weightTexture, groundNormalMap);
  const rows = [];

  {
    let k = MAP_BOUNDS.z0;
    while (k < MAP_BOUNDS.z1) {
      rows.push(k);
      k += k < -25 ? 1.2 : k < -15 ? 0.55 : k < -6 ? 3 : k < 5.9 ? 2.4 : k < 9 ? 0.3 : 0.85;
    }
    rows.push(MAP_BOUNDS.z1);
  }

  const columns = MAP_WIDTH / 1.5;
  const groundPositions = [];
  const groundIndex = [];
  const waterPositions = [];
  const waterDepths = [];
  const waterIndex = [];

  for (const k of rows) {
    for (let Z = 0; Z <= columns; Z++) {
      const z = MAP_BOUNDS.x0 + Z * 1.5;
      const f = groundHeight(z, k);
      groundPositions.push(z, f, k);
      waterPositions.push(z, WATER_Y, k);
      waterDepths.push(WATER_Y - f);
    }
  }

  for (let k = 0; k < rows.length - 1; k++) {
    for (let Z = 0; Z < columns; Z++) {
      const z = k * (columns + 1) + Z;
      const f = z + 1;
      const J = z + columns + 1;
      const y = J + 1;
      const $ = [z, J, f, f, J, y];
      groundIndex.push(...$);
      if (Math.max(waterDepths[z], waterDepths[f], waterDepths[J], waterDepths[y]) > -0.1) {
        waterIndex.push(...$);
      }
    }
  }

  const groundGeometry = new BufferGeometry();
  groundGeometry.setAttribute("position", new Float32BufferAttribute(groundPositions, 3));
  groundGeometry.setIndex(groundIndex);
  groundGeometry.computeVertexNormals();

  const injectGroundUniforms = (k) => {
    k.vertexShader = k.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vG;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
    { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vG=(modelMatrix*q).xyz; }`,
      );
  };

  const groundMaterial = new MeshLambertMaterial();

  groundMaterial.onBeforeCompile = (k) => {
    Object.assign(k.uniforms, {
      splat: {
        value: weightTexture,
      },
      nz: noiseUniform,
      track: {
        value: groundNormalMap,
      },
    });
    injectGroundUniforms(k);
    k.fragmentShader = k.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vG;uniform sampler2D splat,nz,track;`,
      )
      .replace(
        "#include <map_fragment>",
        `
      vec2 p=vG.xz;vec4 S=texture2D(splat,(p-vec2(${MAP_BOUNDS.x0}.,${MAP_BOUNDS.z0}.))/vec2(${MAP_WIDTH}.,${MAP_DEPTH}.));
      vec4 a=texture2D(nz,p*.031),b=texture2D(nz,p*.13+.37),c=texture2D(nz,p*.47+.11),l=texture2D(nz,p*.47+.11+vec2(-.0075,.006));
      float e=(b.r-.5)*.62+(c.r-.5)*.34,bl=texture2D(nz,p.yx*vec2(.21,.33)+a.r*.1).a,dirt=smoothstep(.30,.68,S.r+e+(bl-.5)*.28),wild=smoothstep(.2,.8,S.g+e*.7),trail=smoothstep(.32,.72,S.b+e+(bl-.5)*.28);
      float lit=(c.r-l.r)*2.6+(c.g-l.g)*.16;
      float blade=bl;
      vec3 grass=mix(${glslColor("#525c30")},${glslColor("#8f8650")},smoothstep(.3,.72,a.r*.6+b.r*.4));grass=mix(grass,${glslColor("#6c7442")},c.r*.4)*(.66+.62*blade);
      vec3 moss=mix(${glslColor("#33432a")},${glslColor("#4f6238")},smoothstep(.3,.75,b.r))*(.7+.5*blade);moss=mix(moss,${glslColor("#554634")}*(.65+.7*c.g),smoothstep(.52,.72,a.r*.5+c.r*.5)*.8);
      vec3 col=mix(grass,moss,wild);
      float mid=smoothstep(4.6,1.2,abs(p.y))*(1.-smoothstep(47.,51.,abs(p.x)));
      float tr=texture2D(track,vec2(p.x/24.,(p.y+6.)/12.)).g*2.;
      vec3 soil=mix(${glslColor("#8a7a62")},${glslColor("#b8a88c")},clamp(mid*.75+(b.r-.5)*.7,0.,1.));soil*=.86+.26*c.g;soil*=mix(1.,tr,.72);
      float zc=sin(p.x*.07)*1.1+sin(p.x*.19+1.)*.35,rut=exp(-pow((abs(p.y-zc)-.82)/.16,2.))*smoothstep(.3,.55,b.r+.12)*step(abs(p.x),44.);
      soil*=1.-.2*rut;soil+=.035*exp(-pow((abs(p.y-zc)-1.12)/.1,2.))*mid;
      vec3 duff=mix(${glslColor("#64553f")},${glslColor("#8c7759")},b.r)*(.8+.35*c.g);duff*=mix(1.,texture2D(track,vec2(p.y*.06+.3,p.x*.11)).g*2.,.5);
      float rim=smoothstep(.0,.5,dirt)*smoothstep(1.,.5,dirt);
      col=mix(col,duff,trail);col=mix(col,soil,dirt*(1.-wild*.6))*(1.-rim*.16);
      col*=1.+lit*mix(1.,.6,dirt);
      float peb=smoothstep(.62,.72,texture2D(nz,p*.17).b)*step(.62,texture2D(nz,p*.021+.5).g+b.r*.3);col=mix(col,${glslColor("#a89878")}*(.7+c.g*.5),peb*.55*max(dirt*.5,trail));
      float mud=smoothstep(-.02,-.3,vG.y+(c.r-.5)*.14);col=mix(col,${glslColor("#3d2f1e")}*(.8+.4*c.g),mud*.9);
      float far=smoothstep(50.,70.,abs(p.x))+smoothstep(-22.,-34.,p.y);col*=1.-.3*clamp(far,0.,1.);
${world.currentMap ? CAMPUS_GROUND_GLSL : ""}
      diffuseColor.rgb=col*mix(vec3(.30,.27,.33),vec3(1.),S.a);`,
      );
  };

  const addMesh = (k, Z, z = {}) => {
    const f = new Mesh(k, Z);
    Object.assign(f, z);
    f.matrixAutoUpdate = false;
    f.updateMatrix();
    group.add(f);
    return f;
  };

  addMesh(groundGeometry, groundMaterial, {
    receiveShadow: true,
  });

  const waterGeometry = new BufferGeometry();
  waterGeometry.setAttribute("position", new Float32BufferAttribute(waterPositions, 3));
  waterGeometry.setAttribute("dep", new Float32BufferAttribute(waterDepths, 1));
  waterGeometry.setIndex(waterIndex);

  const waterMaterial = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
  });

  waterMaterial.onBeforeCompile = (k) => {
    Object.assign(k.uniforms, {
      nz: noiseUniform,
      time: timeUniform,
    });
    injectGroundUniforms(k);
    k.vertexShader = k.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float dep;varying float vD;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vD=dep;`,
      );
    k.fragmentShader = k.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vG;varying float vD;uniform sampler2D nz;uniform float time;`,
      )
      .replace(
        "#include <map_fragment>",
        `
      vec2 p=vG.xz;float t=time*.012;
      float r1=texture2D(nz,p*vec2(.022,.06)+vec2(t,t*.6)).r,r2=texture2D(nz,p*vec2(.06,.21)+vec2(-t*1.4,t)).r,r3=texture2D(nz,p*vec2(.13,.52)+vec2(t*2.,-t*1.6)).r,r4=texture2D(nz,p*vec2(.13,.52)+vec2(t*2.,-t*1.6+.012)).r;
      float w=r1*.55+r2*.3+r3*.15,d=vD+(r2-.5)*.12,rip=clamp((r3-r4)*5.,-1.,1.);
      vec3 col=mix(${glslColor("#6b5d3a")},${glslColor("#2f4239")},smoothstep(.05,.75,d));
      col=mix(col,${glslColor("#b58e6c")},smoothstep(.25,.85,w)*.5);col*=1.+rip*.3;col+=${glslColor("#ffd9a0")}*smoothstep(.35,.95,rip)*smoothstep(.45,.7,r1)*.28*smoothstep(.2,.6,d);
      float lap=smoothstep(.055,.0,abs(d-.07-.03*sin(time*.7+p.x*.8)));col+=${glslColor("#d8b890")}*lap*.3;
      diffuseColor=vec4(col,smoothstep(-.02,.22,d)*.94);`,
      );
  };

  if (waterIndex.length) {
    addMesh(waterGeometry, waterMaterial, {
      renderOrder: -6,
    });
  } else {
    waterGeometry.dispose();
    waterMaterial.dispose();
  }

  {
    const k = new CircleGeometry(1, 56).rotateX(-Math.PI / 2);
    const Z = new MeshLambertMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const z = new InstancedMesh(k, Z, Ee.length);
    const f = [];
    const J = new Matrix4();
    Ee.forEach(([y, $, v, V, ue, re, Te], je) => {
      z.setMatrixAt(je, J.makeScale(v, 1, v).setPosition(y, 0.03, $));
      z.setColorAt(je, color(re));
      f.push(v, V, ue, Te);
    });
    k.setAttribute("aP", new InstancedBufferAttribute(new Float32Array(f), 4));
    Z.onBeforeCompile = (y) => {
      y.uniforms.nz = noiseUniform;
      injectGroundUniforms(y);
      y.vertexShader = y.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute vec4 aP;varying vec4 vP;varying vec2 vL;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vP=aP;vL=position.xz*aP.x;`,
        );
      y.fragmentShader = y.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying vec3 vG;varying vec4 vP;varying vec2 vL;uniform sampler2D nz;` + NOISE_GLSL,
        )
        .replace(
          "#include <color_fragment>",
          `
        float r=length(vL),w=.46,k=floor(r/w),n=max(1.,floor(6.2832*(k+.5)*w/.62)),u=fract(atan(vL.y,vL.x)/6.2832+.5+h21(vec2(k,floor(vP.w+.5))))*n,id=floor(u);
        vec2 f=abs(vec2(fract(u)-.5,fract(r/w)-.5)),hs=vec2(6.2832*r/n,w);vec2 q=max(f*hs-(hs*.5-.115),0.);float sd=length(q)-.085;
        float h=h21(vec2(id+k*17.3,floor(vP.w+.5))),h1=h21(vec2(k*3.1+id,floor(vP.w+.5)+4.));vec4 c=texture2D(nz,vG.xz*.6);
        float edge=max(smoothstep(vP.x-1.5,vP.x,(k+1.)*w),0.);float on=step(edge*1.15,h1+.02)*step(vP.y,(k+.5)*w);if(vP.y>0.)on=step(.12,h1)*step(vP.y,(k+.5)*w)*step((k+.5)*w,vP.x);
        float st=smoothstep(.028,-.012,sd);vec3 col=mix(${glslColor("#8e7b62")},${glslColor("#b8a485")},h)*(.78+.4*c.g);
        float ring=1.-step(.5,abs(k-floor(vP.z/w)));col=mix(col,mix(col,vColor.rgb*(.55+.5*h),.72),ring);
        col*=1.+.28*smoothstep(-.09,.0,sd)*dot(normalize(vL+.001),vec2(-.4,.3));
        diffuseColor=vec4(mix(${glslColor("#54452c")},col,st),on*mix(.55*smoothstep(1.,.3,edge),1.,st));`,
        );
    };
    z.receiveShadow = true;
    z.renderOrder = -5;
    z.frustumCulled = false;
    group.add(z);
  }

  const L = createPitTexture();
  textures.push(L);
  addDecal(L, ARENA.PIT[0], 0.014, ARENA.PIT[1], 11, 7.3, 0).material.opacity = 0.82;

  const finishWater = (k) => {
    k.uniforms.nz = noiseUniform;
    injectGroundUniforms(k);
    k.fragmentShader = k.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vG;uniform sampler2D nz;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{vec3 gn=abs(normalize(cross(dFdx(vG),dFdy(vG))));vec4 q=gn.y>.6?texture2D(nz,vG.xz*.45):gn.x>gn.z?texture2D(nz,vG.zy*.45):texture2D(nz,vG.xy*.45);diffuseColor.rgb*=(.72+.4*q.g+.24*q.r)*mix(.55,1.,smoothstep(-.1,.45,vG.y));}`,
      );
  };

  const litMaterial = new MeshLambertMaterial({
    vertexColors: true,
  });

  litMaterial.onBeforeCompile = finishWater;

  const shinyMaterial = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 70,
    specular: "#a88a60",
  });

  const clothMaterial = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });

  clothMaterial.onBeforeCompile = (k) => {
    k.uniforms.time = timeUniform;
    k.vertexShader = k.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float time;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
transformed.z+=(sin(time*1.9+position.x*1.3+position.y*2.)*.06+sin(time*3.1+position.x*3.)*.03);`,
      );
  };

  const MATERIALS = {
    solid: litMaterial,
    shiny: shinyMaterial,
    cloth: clothMaterial,
  };

  for (const [k, Z] of staticChunks) {
    const z = k.split(":")[0];
    Z.forEach(stripAttributes);
    const f = mergeGeometries(Z);
    Z.forEach((J) => J.dispose());
    addMesh(f, MATERIALS[z], {
      castShadow: true,
      receiveShadow: true,
    });
  }

  Object.assign(map, {
    litMaterial,
  });
}
