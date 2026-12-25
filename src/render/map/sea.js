import { Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from "three";
import { color } from "./helpers.js";
import { shoreGlsl } from "./land.js";
import { box, cylinder, latheShape } from "./geometry.js";

/** The strait around the campus: slow swell, evening glitter, a little foam along the quay. */
export function addSea({ group, timeUniform, noiseUniform }) {
  const material = new ShaderMaterial({
    fog: true,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        deep: { value: color("#16323f") },
        shallow: { value: color("#2f6470") },
        sky: { value: color("#9c8f92") },
        sun: { value: color("#ffcf9a") },
      },
    ]),
    vertexShader: `varying vec3 w;
      #include <fog_pars_vertex>
      void main(){vec4 wp=modelMatrix*vec4(position,1.);w=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D nz;uniform float time;uniform vec3 deep,shallow,sky,sun;varying vec3 w;
      #include <fog_pars_fragment>
      ${shoreGlsl()}
      float swell(vec2 p){return texture2D(nz,p*vec2(.020,.034)+time*vec2(.0040,.0022)).r*.6+texture2D(nz,p*vec2(.055,.085)-time*vec2(.0052,-.0036)).r*.28+texture2D(nz,p*vec2(.16,.22)+time*vec2(.010,.012)).r*.12;}
      void main(){vec2 p=w.xz;float h=swell(p),e=.35;vec3 n=normalize(vec3(h-swell(p+vec2(e,0.)),.115,h-swell(p+vec2(0.,e))));
        vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);
        float d=-shore(p);vec3 c=mix(shallow,deep,smoothstep(.0,7.,d+h*3.));
        c=mix(c,c*1.35,smoothstep(.45,.7,h));c=mix(c,sky,clamp(f*.75,0.,.55));
        vec3 r=reflect(-normalize(vec3(-.62,.74,.5)),n);c+=sun*pow(max(dot(r,v),0.),90.)*.55;
        float foam=smoothstep(.62,.0,d-.18-.28*sin(time*.8+p.x*.7+p.y*.9+h*7.))*smoothstep(.34,.56,texture2D(nz,p*.21+time*.004).r);
        c=mix(c,vec3(.62,.66,.66),foam*.55);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  material.uniforms.nz = noiseUniform;
  material.uniforms.time = timeUniform;
  const sea = new Mesh(new PlaneGeometry(260, 130).rotateX(-Math.PI / 2), material);
  sea.position.set(0, -1.15, -8);
  sea.renderOrder = -8;
  group.add(sea);
}

/** An old city ferry, moored where nobody plays. */
export const createFerry = () => {
  const windows = Array.from({ length: 9 }, (_, i) => box(0.62, 0.42, 0.05, "#f2c987", -4 + i, 2.05, 1.23));
  return [
    box(13, 1.3, 3.1, "#26323b", 0, 0.35, 0),
    box(13.1, 0.16, 3.16, "#c9bfa9", 0, 1.02, 0),
    box(10.6, 1.35, 2.4, "#d8d1c0", 0, 1.8, 0),
    ...windows,
    box(11.2, 0.12, 2.8, "#8d7a62", 0, 2.54, 0),
    box(5.6, 0.95, 1.9, "#d8d1c0", -0.6, 3.05, 0),
    box(6, 0.1, 2.2, "#8d7a62", -0.6, 3.56, 0),
    latheShape(
      [
        [0.42, 0],
        [0.5, 0.1],
        [0.46, 1.5],
        [0.38, 1.5],
      ],
      "#b08a3c",
      14,
    ).translate(1.4, 3.55, 0),
    cylinder(0.05, 0.05, 2, "#5a4a3a", -3.6, 4.4, 0, 6),
  ];
};
