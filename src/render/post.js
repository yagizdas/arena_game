import {
  FramebufferTexture,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  GLSL3,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three";

// The last step of every frame: a soft glow around bright things, a little sharpening and one
// colour grade, so that maps, characters and effects look like they belong to the same picture.
// It works on the finished image, so nothing else has to know about it.

const VERTEX = `in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const HEAD = `precision highp float;in vec2 u;out vec4 o;uniform sampler2D src;uniform vec2 px;`;

const BRIGHT = `${HEAD}void main(){vec3 c=vec3(0.);
  for(int i=0;i<4;i++)c+=texture(src,u+px*vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)).rgb;
  c*=.25;float m=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.72,1.,m),1.);}`;

const BLUR = `${HEAD}void main(){vec3 c=texture(src,u).rgb*.227;
  c+=(texture(src,u+px*1.385).rgb+texture(src,u-px*1.385).rgb)*.316;
  c+=(texture(src,u+px*3.231).rgb+texture(src,u-px*3.231).rgb)*.0703;o=vec4(c,1.);}`;

const GRADE = `${HEAD}uniform sampler2D near,wide;uniform vec3 shade,light;uniform vec4 mood;uniform float t;
void main(){
  vec3 c=texture(src,u).rgb;
  vec3 around=(texture(src,u+vec2(px.x,0.)).rgb+texture(src,u-vec2(px.x,0.)).rgb+texture(src,u+vec2(0.,px.y)).rgb+texture(src,u-vec2(0.,px.y)).rgb)*.25;
  c=max(c+(c-around)*.22,0.);
  c+=(texture(near,u).rgb*.30+texture(wide,u).rgb*.38)*mood.x;
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,mood.y);
  c*=mix(shade,light,smoothstep(.08,.72,l));
  c=mix(c,c*c*(3.-2.*c),mood.z);
  vec2 q=(u-vec2(.5,.52))*vec2(1.,.92);
  c*=1.-mood.w*smoothstep(.18,.62,dot(q,q)*1.9);
  c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;
  o=vec4(c,1.);}`;

/** shadow tint, highlight tint, [glow, saturation, contrast, vignette] */
export const GRADES = {
  // cold: the frozen bridge
  0: { shade: [0.84, 0.95, 1.14], light: [1.05, 1.01, 0.96], mood: [1, 0.86, 0.34, 0.5] },
  // evening sun on the campus
  1: { shade: [0.9, 0.93, 1.1], light: [1.07, 1.0, 0.91], mood: [1, 0.88, 0.32, 0.48] },
  menu: { shade: [0.84, 0.94, 1.12], light: [1.06, 1.01, 0.95], mood: [1.1, 0.88, 0.3, 0.5] },
};

export function createPost(renderer) {
  const camera = new OrthographicCamera();
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);

  const pass = (fragmentShader, uniforms = {}) =>
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: VERTEX,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: { src: { value: null }, px: { value: new Vector2() }, ...uniforms },
    });

  const bright = pass(BRIGHT);
  const blur = pass(BLUR);
  const grade = pass(GRADE, {
    near: { value: null },
    wide: { value: null },
    shade: { value: new Vector3() },
    light: { value: new Vector3() },
    mood: { value: null },
    t: { value: 0 },
  });

  const size = new Vector2();
  let frame = null;
  let targets = [];

  const target = (divide) =>
    new WebGLRenderTarget(Math.max(2, size.x / divide) | 0, Math.max(2, size.y / divide) | 0, {
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });

  const release = () => {
    frame?.dispose();
    targets.forEach((t) => t.dispose());
    frame = null;
  };

  const draw = (material, source, to, dx, dy) => {
    material.uniforms.src.value = source;
    material.uniforms.px.value.set(dx, dy);
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
  };

  const soften = (a, b) => {
    draw(blur, a.texture, b, 1 / a.width, 0);
    draw(blur, b.texture, a, 0, 1 / a.height);
  };

  return {
    on: true,
    /** Call right after the scene was drawn to the canvas. */
    apply(name, time) {
      if (!this.on) {
        return;
      }
      const drawn = renderer.getDrawingBufferSize(new Vector2());
      if (!frame || !drawn.equals(size)) {
        release();
        size.copy(drawn);
        frame = new FramebufferTexture(size.x, size.y);
        frame.minFilter = frame.magFilter = LinearFilter;
        targets = [target(4), target(4), target(14), target(14)];
      }
      const { autoClear } = renderer;
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.autoClear = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.copyFramebufferToTexture(frame);
      const [a, b, c, d] = targets;
      draw(bright, frame, a, 1 / size.x, 1 / size.y);
      soften(a, b);
      draw(blur, a.texture, c, 1 / a.width, 1 / a.height);
      soften(c, d);
      soften(c, d);
      const look = GRADES[name];
      grade.uniforms.near.value = a.texture;
      grade.uniforms.wide.value = c.texture;
      grade.uniforms.shade.value.fromArray(look.shade);
      grade.uniforms.light.value.fromArray(look.light);
      grade.uniforms.mood.value = look.mood;
      grade.uniforms.t.value = (time * 60) % 97;
      draw(grade, frame, null, 1 / size.x, 1 / size.y);
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = shadows;
    },
  };
}
