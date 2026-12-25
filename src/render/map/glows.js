import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";

/** Soft halos around lamps and windows. */
export function addGlows({ group, timeUniform, pixelUniform, glowPoints }) {
  const geometry = new BufferGeometry();
  const attribute = (name, size, values) =>
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  attribute(
    "position",
    3,
    glowPoints.flatMap((glow) => glow.slice(0, 3)),
  );
  attribute(
    "tint",
    3,
    glowPoints.flatMap((glow) => glow[4].toArray()),
  );
  // size, how much it flickers, where in the flicker it starts
  attribute(
    "look",
    3,
    glowPoints.flatMap((glow) => [glow[3], glow[5], glow[6]]),
  );
  const points = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { time: timeUniform, px: pixelUniform },
      vertexShader: `attribute vec3 tint,look;uniform float time,px;varying vec4 vC;
        void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*look.x/-v.z;
          float t=time*(3.+look.z*4.)+look.z*60.;vC=vec4(tint,.42*(1.-look.y*.5*(sin(t)*.6+sin(t*2.3)*.4)));}`,
      fragmentShader: `varying vec4 vC;void main(){float k=smoothstep(.5,.0,length(gl_PointCoord-.5));gl_FragColor=vec4(vC.rgb,vC.a*k*k);
        #include <colorspace_fragment>
        }`,
    }),
  );
  points.frustumCulled = false;
  points.onBeforeRender = (renderer, _, camera) => {
    pixelUniform.value =
      (renderer.getRenderTarget()?.height ?? renderer.domElement.height) *
      camera.projectionMatrix.elements[5] *
      0.5;
  };
  group.add(points);
}
