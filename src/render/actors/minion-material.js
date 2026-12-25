import { BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh } from "three";
import {
  P_elbowA,
  P_elbowB,
  P_headPitch,
  P_headRoll,
  P_headScale,
  P_headYaw,
  P_kneeA,
  P_kneeB,
  P_legA,
  P_legB,
  P_legSpread,
  P_puff,
  P_reachA,
  P_reachB,
  P_spinePitch,
  P_spineSide,
  P_spineTwist,
} from "./pose.js";

export const BODY_SCALE = {
  c: 0.62,
  m: 0.36,
  j: 0.7,
  b: 1.7,
};

export const FIGURE_VERTEX_GLSL = `
attribute vec4 iTnt,iFx;varying vec4 vTnt;varying vec4 vFx;
#ifdef ARM
attribute vec2 iElb;
#else
attribute vec4 iLeg,iSpn,iHed;
#endif
#ifndef COST
varying vec3 vO;varying vec3 vON;
#endif
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void rig(inout vec3 p,inout vec3 n){
  p+=n*iFx.w*smoothstep(3.25,2.9,p.y);
  #ifdef ARM
    float w=smoothstep(2.48,1.98,p.y);vec3 e=vec3(ELB,2.24,0.);
    mat3 m=rY(iElb.y*w)*rX(-iElb.x*w);p=m*(p-e)+e;n=m*n;
  #else
    if(p.y<1.75){
      float lr=smoothstep(LEGM-.07,LEGM+.07,p.x),sd=lr*2.-1.,lx=mix(LEGA,LEGB,lr),k=1.;
      #ifdef COST
        k=smoothstep(-.62,-.5,p.z);                              // whatever hangs down the back is not a leg
      #endif
      float hip=mix(iLeg.x,iLeg.y,lr)*k,kn=mix(iLeg.z,iLeg.w,lr)*k,hw=smoothstep(1.66,1.16,p.y),kw=smoothstep(.92,.52,p.y),fw=smoothstep(.34,.16,p.y);
      vec3 c=vec3(lx,.15,0.);mat3 m=rX(clamp(hip-kn,-.75,.6)*fw);p=m*(p-c)+c;n=m*n;
      c=vec3(lx,.72,-.03);m=rX(kn*kw);p=m*(p-c)+c;n=m*n;
      c=vec3(lx*.8,1.42,0.);m=rZ(sd*iSpn.w*k*hw)*rX(-hip*hw);p=m*(p-c)+c;n=m*n;
    }
    if(p.y>1.3){
      float hw=smoothstep(3.,3.34,p.y),sw=smoothstep(1.35,2.4,p.y);
      vec3 c=vec3(HEDX,3.1,-.03);mat3 m=rY(iHed.y*hw)*rX(iHed.x*hw)*rZ(iHed.z*hw);p=m*((p-c)*mix(1.,iHed.w,hw))+c;n=m*n;
      c=vec3(0.,1.5,0.);m=rY(iSpn.z*sw)*rX(iSpn.x*sw)*rZ(iSpn.y*sw);p=m*(p-c)+c;n=m*n;
    }
  #endif
}`;

export const FIGURE_RIG_GLSL = "vec3 rp=position,rn=normal;rig(rp,rn);";

export const FIGURE_PAINT_GLSL = `
  float wst=WST.x+WST.y*vO.x+WST.z*vO.x*vO.x,sh=smoothstep(HEM-.012,HEM+.012,vO.y)*smoothstep(wst+.012,wst-.006,vO.y)*step(.5,vTnt.w);
  #ifndef ARM
  float lm=dot(tx,vec3(.35,.55,.1));vec3 clo=vTnt.rgb*(.42+1.9*lm);
  clo=mix(clo,vec3(1.,.83,.6)*(.45+1.5*lm),smoothstep(wst-.085,wst-.07,vO.y)*.9);
  diffuseColor.rgb=mix(diffuseColor.rgb,clo,sh);
  #endif`;

export const FIGURE_RIM_GLSL = `
  { float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);float cold=max(fract(vTnt.w+.0001)*2.-.0002,0.);
    diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.4,.5,.1))*vec3(.55,.8,1.5),min(cold,1.)*.62);
    totalEmissiveRadiance+=vec3(1.,.62,.42)*vFx.y+vec3(1.,.62,.12)*fr*vFx.z*1.5+vec3(.35,.7,1.)*fr*cold*.5;
    #ifdef GHOST
    totalEmissiveRadiance+=vec3(.20,.26,.34)*cold;
    #endif
  }`;

const PART_ATTRIBUTES = {
  trunk: ["iTnt", "iFx", "iLeg", "iSpn", "iHed"],
  armL: ["iTnt", "iFx", "eL"],
  armR: ["iTnt", "iFx", "eR"],
};

export function createFigureInstances(
  scene,
  parts,
  materialFor,
  capacity,
  { shadow = true, ghost = false } = {},
) {
  const attributes = {};

  const attribute = (B, l) =>
    (attributes[B] ||= new InstancedBufferAttribute(new Float32Array(capacity * l), l).setUsage(
      DynamicDrawUsage,
    ));

  const meshes = [];
  let count = 0;

  for (const B of ["trunk", "armL", "armR"]) {
    const l = parts[B];
    if (!l) {
      continue;
    }
    const d = new BufferGeometry();
    if (l.index) {
      d.setIndex(l.index);
    }
    for (const p of ["position", "normal", "color"]) {
      if (l.attributes[p]) {
        d.setAttribute(p, l.attributes[p]);
      }
    }
    for (const p of PART_ATTRIBUTES[B]) {
      d.setAttribute(p === "eL" || p === "eR" ? "iElb" : p, attribute(p, p === "eL" || p === "eR" ? 2 : 4));
    }
    const u = (p, Q) => {
      const E = new InstancedMesh(d, p, capacity);
      E.frustumCulled = false;
      E.count = 0;
      E.visible = false;
      E.renderOrder = Q;
      E.castShadow = shadow && !ghost;
      E.receiveShadow = !ghost;
      if (E.castShadow) {
        E.customDepthMaterial = materialFor(B, "depth");
      }
      E.instanceMatrix.setUsage(DynamicDrawUsage);
      scene.add(E);
      return E;
    };
    const w = u(materialFor(B, ghost ? "ghost" : "solid"), ghost ? 3 : 0);
    const F = ghost && u(materialFor(B, "pre"), 2);
    if (F) {
      F.instanceMatrix = w.instanceMatrix;
    }
    meshes.push({
      k: B,
      m: w,
      pre: F,
    });
  }

  return {
    parts: meshes,
    get n() {
      return count;
    },
    begin() {
      count = 0;
    },
    add(B, l) {
      if (count >= capacity) {
        return;
      }
      const d = count++;
      const u = d * 4;
      const w = l.P;
      for (const p of meshes) {
        p.m.setMatrixAt(d, B[p.k]);
      }
      const F = l.tint;
      writeVec4(attributes.iTnt, u, F.r, F.g, F.b, l.shorts + Math.min(0.49, l.cold * 0.5));
      writeVec4(attributes.iFx, u, l.alpha, l.flash, l.gold, w[P_puff]);
      if (attributes.iLeg) {
        writeVec4(attributes.iLeg, u, w[P_legA], w[P_legB], w[P_kneeA], w[P_kneeB]);
        writeVec4(attributes.iSpn, u, w[P_spinePitch], w[P_spineSide], w[P_spineTwist], w[P_legSpread]);
        writeVec4(attributes.iHed, u, w[P_headPitch], w[P_headYaw], w[P_headRoll], w[P_headScale]);
      }
      if (attributes.eL) {
        attributes.eL.array[d * 2] = w[P_elbowA];
        attributes.eL.array[d * 2 + 1] = w[P_reachA];
      }
      if (attributes.eR) {
        attributes.eR.array[d * 2] = w[P_elbowB];
        attributes.eR.array[d * 2 + 1] = -w[P_reachB];
      }
    },
    end() {
      for (const { m: B, pre: l } of meshes) {
        B.count = count;
        B.visible = count > 0;
        if (l) {
          l.count = count;
          l.visible = count > 0;
        }
        if (count) {
          B.instanceMatrix.clearUpdateRanges();
          B.instanceMatrix.addUpdateRange(0, count * 16);
          B.instanceMatrix.needsUpdate = true;
        }
      }
      if (count) {
        for (const B in attributes) {
          attributes[B].clearUpdateRanges();
          attributes[B].addUpdateRange(0, count * attributes[B].itemSize);
          attributes[B].needsUpdate = true;
        }
      }
    },
    dispose() {
      for (const { m: B, pre: l } of meshes) {
        for (const d of [B, l]) {
          if (d) {
            scene.remove(d);
            d.geometry.dispose();
            d.material.dispose();
            d.customDepthMaterial?.dispose();
            d.dispose();
          }
        }
      }
    },
  };
}

export const writeVec4 = (attribute, index, x, y, z, w) => {
  const o = attribute.array;
  o[index] = x;
  o[index + 1] = y;
  o[index + 2] = z;
  o[index + 3] = w;
};
