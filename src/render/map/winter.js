import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import { ARENA } from "../../data/arena.js";
import { world } from "../current-map.js";
import { box } from "./geometry.js";
import { color } from "./helpers.js";
import { arch } from "./yeditepe.js";

// The Adakule map is a worn stone causeway in the snow, with a misty drop on both sides.

/** Runs at the end of the shared ground shader and repaints it. */
export const WINTER_GROUND_GLSL = `
  { float court=smoothstep(.4,.6,S.b);
    // the lane: long slabs. The courtyard: smaller square stones, a shade darker.
    vec2 q1=vec2(p.x/3.4+.5*step(.5,fract(p.y*.2)),p.y/2.5),q2=vec2(p.x/1.9+.5*step(.5,fract(p.y*.27)),p.y/1.85);
    vec2 q=mix(q1,q2,step(.5,court)),id=floor(q),g=fract(q)-.5,f=abs(g);
    float hh=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5),h2=fract(hh*57.3);
    f+=(c.r-.5)*mix(.035,.055,court);
    float gap=max(smoothstep(.462,.492,f.x),smoothstep(.448,.488,f.y));
    vec3 st=mix(vec3(.172,.188,.210),vec3(.200,.215,.235),hh);st=mix(st,vec3(.212,.208,.198),step(.72,h2)*.6);
    st*=mix(1.,.80,court);
    st*=(.74+.5*c.g)*(.86+.3*a.r);
    float lit2=smoothstep(.36,.47,-g.x)+smoothstep(.34,.46,g.y),low=smoothstep(.36,.47,g.x)+smoothstep(.34,.46,-g.y);
    st*=1.+.12*lit2-.11*low;
    float crack=smoothstep(.030,.0,abs(texture2D(nz,p*.11+hh).r-.47))*step(.72,h2);st*=1.-.22*crack;
    st*=1.-.40*gap;
    vec3 sn=mix(vec3(.205,.270,.365),vec3(.345,.415,.505),smoothstep(.25,.75,b.r))*(.93+.14*c.g)*(1.+lit*.7);
    // only what the wind left: a thin line along the kerbs and in some joints
    float edge=smoothstep(1.7,.15,shore(p)+(b.r-.5)*1.3),wall=smoothstep(1.9,.9,abs(p.y-(${ARENA.WZ.toFixed(2)}))+(b.r-.5)*1.1)*step(abs(p.x),36.);
    float drift=max(max(edge,wall*.9),gap*smoothstep(.52,.70,a.r)*.55);
    col=mix(st,sn,clamp(drift*.85,0.,1.));
    float lx=abs(abs(abs(p.x)-16.)-8.)-${(ARENA.GW + 0.28).toFixed(2)};vec2 toLamp=vec2(lx,p.y+${(-ARENA.WZ - 0.5).toFixed(2)});
    col+=col*vec3(2.1,1.05,.34)*exp(-dot(toLamp,toLamp)*.17)*step(abs(p.x),34.);
    vec2 toWall=vec2(mod(p.x+10.2,10.2)-5.1,p.y+17.6);col+=col*vec3(1.7,.85,.28)*exp(-dot(toWall,toWall)*.20)*court;
    float cliff=smoothstep(-.06,-.55,vG.y);
    vec3 rock=vec3(.055,.068,.088)*(.6+.9*texture2D(nz,vec2(p.x*.09,vG.y*.33)).a)*(.8+.5*c.g);
    col=mix(col,rock,cliff); }`;

/** The back of the courtyard: a row of blind arches with a lamp on every other pillar. */
export const addArcade = (addStatic, addGlow) => {
  const bay = 5.1;
  const z = -18.9;
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * bay;
    addStatic(
      [
        box(bay, 3.1, 0.9, "#59636d", 0, 1.55, 0),
        box(bay + 0.04, 0.34, 1.3, "#78828b", 0, 3.2, 0.05),
        box(bay, 0.4, 1.25, "#4b545d", 0, 0.2, 0.05),
        arch(3.1, 2.1, "#1c252e", 0, 0.4, 0.47),
        arch(3.6, 2.4, "#707a84", 0, 0.32, 0.46),
      ],
      x,
      z,
      0,
      1,
      { y: 0 },
    );
  }
  for (let i = 0; i <= 12; i++) {
    const x = (i - 6) * bay;
    const lamp = i % 2 === 1;
    addStatic(
      [
        box(1.15, 4, 1.5, "#646e78", 0, 2, 0.1),
        box(1.4, 0.3, 1.75, "#848e96", 0, 4.1, 0.1),
        box(1.4, 0.45, 1.75, "#525b64", 0, 0.22, 0.1),
        ...(lamp
          ? [
              box(0.3, 0.42, 0.3, color("#ffc470").multiplyScalar(1.9), 0, 2.5, 1.02),
              box(0.4, 0.07, 0.4, "#2a1c12", 0, 2.75, 1.02),
            ]
          : []),
      ],
      x,
      z,
      0,
      1,
      { r: 0.9, dark: 0.4, y: 0 },
    );
    if (lamp) {
      addGlow(x, 2.5, z + 1.15, 3, "#ffb45c", 0.25);
    }
  }
};

/** Snow on whatever faces up. Needs \`normal\` in view space. */
export const SNOW_CAP_GLSL = `
  { vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
    float cap=smoothstep(.62,.86,wn.y+(q.r-.5)*.5)*smoothstep(.12,.5,vG.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.50,.60)*(.9+.2*q.g),cap*.92); }`;

const MIST_FRAGMENT = `uniform sampler2D nz;uniform float time;uniform vec3 deep,pale;varying vec3 w;
#include <fog_pars_fragment>
void main(){float n=texture2D(nz,w.xz*.013+vec2(time*.0045,time*.0016)).r*.62+texture2D(nz,w.xz*.031-vec2(time*.006,-time*.002)).r*.38;
  gl_FragColor=vec4(mix(deep,pale,smoothstep(.3,.78,n)),mix(.55,.92,n)*THICK);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function addAbyss({ group, timeUniform, noiseUniform }) {
  for (const [y, thick] of [
    [-7.5, "1."],
    [-4.6, ".62"],
    [-2.6, ".34"],
  ]) {
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      defines: { THICK: thick },
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        { deep: { value: color("#1d2c3f") }, pale: { value: color("#5d7690") } },
      ]),
      vertexShader: `varying vec3 w;
        #include <fog_pars_vertex>
        void main(){vec4 wp=modelMatrix*vec4(position,1.);w=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: MIST_FRAGMENT,
    });
    material.uniforms.nz = noiseUniform;
    material.uniforms.time = timeUniform;
    const mist = new Mesh(new PlaneGeometry(230, 110).rotateX(-Math.PI / 2), material);
    mist.position.set(0, y, -8);
    mist.renderOrder = -7;
    group.add(mist);
  }
}

/** Slow snow on one map, dust and leaves in the sun on the other. Follows the camera. */
export function addWeather({ group, timeUniform, focusUniform, pixelUniform, random, density }) {
  const snow = !world.currentMap;
  const count = Math.round((snow ? 520 : 150) * density);
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([random() * 44, random() * 11, random() * 34], i * 3);
    seed[i] = random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("s", new BufferAttribute(seed, 1));
  const points = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: timeUniform,
        foc: focusUniform,
        px: pixelUniform,
        tint: { value: color(snow ? "#dfeaf6" : "#e8b978") },
      },
      vertexShader: `attribute float s;uniform float time,px;uniform vec2 foc;varying float a;
        void main(){vec3 p=position;float fall=${snow ? ".55+s*.7" : ".10+s*.16"};
          p.y=mod(p.y-time*fall,11.);p.x+=time*(${snow ? ".45" : ".28"}+s*.35)+sin(time*.7+s*50.)*.5;p.z+=cos(time*.5+s*80.)*.45;
          vec2 b=vec2(44.,34.);p.xz=foc+mod(p.xz-foc+b*.5,b)-b*.5;
          vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*(${snow ? ".035+s*.055" : ".03+s*.04"})/-v.z;
          vec2 e=smoothstep(b*.5,b*.5-4.,abs(p.xz-foc));a=e.x*e.y*smoothstep(0.,1.2,p.y)*smoothstep(11.,8.5,p.y)*${snow ? ".62" : ".5"};}`,
      fragmentShader: `uniform vec3 tint;varying float a;void main(){float k=smoothstep(.5,.12,length(gl_PointCoord-.5));gl_FragColor=vec4(tint,a*k);
        #include <colorspace_fragment>
        }`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 4;
  points.onBeforeRender = (renderer, _, camera) => {
    pixelUniform.value =
      (renderer.getRenderTarget()?.height ?? renderer.domElement.height) *
      camera.projectionMatrix.elements[5] *
      0.5;
  };
  group.add(points);
}
