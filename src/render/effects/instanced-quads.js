import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh } from "three";

export function createInstancedLayer(scene, geometry, material, capacity, order, attributes) {
  const o = new InstancedMesh(geometry, material, capacity);
  const a = attributes.map((r) => {
    const B = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage);
    geometry.setAttribute(r, B);
    return B;
  });
  o.frustumCulled = false;
  o.renderOrder = order;
  o.count = 0;
  o.visible = false;
  scene.add(o);
  let c = 0;
  return {
    begin() {
      c = 0;
    },
    add(r, ...B) {
      if (!(c >= capacity)) {
        r.toArray(o.instanceMatrix.array, c * 16);
        for (let l = 0; l < a.length; l++) {
          a[l].array.set(B[l], c * 4);
        }
        c++;
      }
    },
    end() {
      o.count = c;
      o.visible = c > 0;
      if (c) {
        for (const r of [o.instanceMatrix, ...a]) {
          r.clearUpdateRanges();
          r.addUpdateRange(0, c * r.itemSize);
          r.needsUpdate = true;
        }
      }
    },
    dispose() {
      scene.remove(o);
      geometry.dispose();
      material.dispose();
      o.dispose();
    },
  };
}
