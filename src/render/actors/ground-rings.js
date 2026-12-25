import { DoubleSide, InstancedBufferAttribute, InstancedMesh, ShaderMaterial } from "three";
import { writeVec4 } from "./minion-material.js";

export const ringTime = {
  value: 0,
};

const RING_VERTEX = {
  vertexShader: `attribute vec4 iCol;attribute vec4 iPar;varying vec4 c;varying vec4 p;varying vec2 q;
  void main(){c=iCol;p=iPar;q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
};

export const RING_FRAGMENT = `uniform float time;varying vec4 c;varying vec4 p;varying vec2 q;
  float band(float r,float a,float w){return smoothstep(w+fwidth(r)*1.2,w,abs(r-a));}
  void main(){float r=length(q),a=atan(q.x,q.y),k=0.;vec3 col=c.rgb;
    if(p.x<.5){                                   // team ring, drawn twice round with a marker; p.y: it is me
      float w=mix(.035,.055,p.y),j=.018*sin(a*3.+p.z)+.012*sin(a*7.+p.z*3.);
      k=band(r,.80+j,w)*(.85+.15*sin(a*23.+p.z));k=max(k,band(r,.86-j*1.6+.02*sin(a+p.z),w*.55)*smoothstep(-2.4,-.4,a)*.8);
      k=max(k,smoothstep(.82,.2,r)*mix(.10,.2,p.y));
      if(p.y>.5){float f=smoothstep(.98,.9,abs(q.x)*1.5+q.y)*step(.80,q.y)*step(abs(q.x),.17);k=max(k,f);col=mix(col,vec3(1.,.92,.75),band(r,.80+j,w*.3)*.75);}
    }else if(p.x<1.5){                            // blessed by Koca Kaan: slow golden sun
      float s=smoothstep(.35,.0,abs(fract((a+time*.35)/6.2832*10.)-.5)-.12);k=smoothstep(.98,.5,r)*smoothstep(.3,.62,r)*s*.75+band(r,.62,.025);
    }else if(p.x<2.5){                            // going home: the ring fills up while the tea is drunk
      float g=fract((a+3.1416)/6.2832);k=band(r,.9,.05)*step(g,p.y)+band(r,.9,.02)*.45+smoothstep(.9,.3,r)*.16+band(r,fract(time*.6)*.9,.03)*.3;
    }else{                                        // stuck feet
      float s=a+r*5.-time*.8;k=smoothstep(.95,.5,r)*(.28+.34*smoothstep(.1,.5,sin(s*3.)));
    }
    gl_FragColor=vec4(col,k*c.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export const SMEAR_FRAGMENT = `varying vec4 c;varying vec4 p;varying vec2 q;                        // p.x how far the swing got, p.y fade
  void main(){float r=length(q),a=atan(q.x,q.y)/1.9;float t=(p.x*2.6-1.3)-a;float k=smoothstep(0.,.05,t)*smoothstep(1.5,.0,t)*smoothstep(.52,.74,r)*smoothstep(1.,.93,r)*step(abs(a),1.);
    k*=.55+.45*smoothstep(.02,.0,abs(fract(r*7.)-.5)-.36);gl_FragColor=vec4(c.rgb,k*p.y*c.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createRingLayer(scene, geometry, fragment, capacity, order) {
  const s = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const o = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  geometry.setAttribute("iCol", s);
  geometry.setAttribute("iPar", o);
  const a = new InstancedMesh(
    geometry,
    new ShaderMaterial({
      ...RING_VERTEX,
      fragmentShader: fragment,
      uniforms: {
        time: ringTime,
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    capacity,
  );
  a.frustumCulled = false;
  a.renderOrder = order;
  a.count = 0;
  a.visible = false;
  scene.add(a);
  let c = 0;
  return {
    m: a,
    begin() {
      c = 0;
    },
    add(r, B, l, d, u, w, F = 0, p = 0) {
      if (!(c >= capacity)) {
        a.setMatrixAt(c, r);
        writeVec4(s, c * 4, B, l, d, u);
        writeVec4(o, c * 4, w, F, p, 0);
        c++;
      }
    },
    end() {
      a.count = c;
      a.visible = c > 0;
      a.instanceMatrix.needsUpdate = s.needsUpdate = o.needsUpdate = true;
    },
    dispose() {
      scene.remove(a);
      geometry.dispose();
      a.material.dispose();
      a.dispose();
    },
  };
}
// ---------- karakter modelleri (GLB'lerden) ----------
