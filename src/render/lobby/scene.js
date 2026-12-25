import {
  ConeGeometry,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Scene,
  Vector3,
} from "three";
import { createHills, createRock, createSea, createSky, createTrees } from "./backdrop.js";
import { createGrass, createMotes } from "./foliage.js";

export function createLobbyScene(density) {
  const e = new Scene();
  e.fog = new Fog("#64727f", 11, 58);
  const t = {
    scene: e,
    sun: new Vector3(),
    key: new DirectionalLight("#fff", 3),
    hemi: new HemisphereLight("#fff", "#000", 1),
    tent: new MeshBasicMaterial({
      color: "#5f8230",
    }),
  };
  t.key.castShadow = true;
  t.key.shadow.mapSize.set(2048, 2048);
  t.key.shadow.bias = -6e-4;
  t.key.shadow.normalBias = 0.03;
  t.key.shadow.radius = 4;
  Object.assign(t.key.shadow.camera, {
    left: -11,
    right: 11,
    top: 9,
    bottom: -7,
    near: 1,
    far: 50,
  });
  e.add(t.key, t.key.target, t.hemi, createSky(), createSea(), createHills());
  const i = new Mesh(
    new PlaneGeometry(260, 40),
    new MeshLambertMaterial({
      color: "#1b2430",
    }),
  );
  i.rotation.x = -Math.PI / 2;
  i.position.z = 6;
  i.receiveShadow = true;
  e.add(i);
  createTrees(e);
  t.rock = createRock(e);
  createGrass(e, density);
  t.motes = createMotes(e);
  const n = new Mesh(new ConeGeometry(0.9, 1.1, 4), t.tent);
  n.position.set(-10.5, 0.5, -11);
  n.rotation.y = 0.5;
  e.add(n);
  return t;
}
