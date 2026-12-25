import { Plane, Raycaster, Vector2, Vector3 } from "three";
import { app, unitsById } from "./state.js";
import { clamp } from "../core/math.js";
import { ARENA } from "../data/arena.js";
import { VIEW } from "../render/view.js";

const tmpProject = new Vector3();
const tmpHit = new Vector3();
const raycaster = new Raycaster();
const groundPlane = new Plane(new Vector3(0, 1, 0), 0);
const tmpPointer = new Vector2();

export function updateCamera(match, dt, t) {
  const camera = app.stage.cam;
  const me = unitsById.get(match.myId);
  if (match.endAt) {
    const c = 1 - Math.exp(-dt * 3);
    match.cx += (match.endAt[0] - match.cx) * c;
    match.cz += (match.endAt[1] - match.cz) * c;
  } else if (me && (match.lock || match.center) && !match.peek) {
    const c = t || Math.hypot(me.x - match.cx, me.z - match.cz) > 14 ? 1 : 1 - Math.exp(-dt * 12);
    match.cx += (me.x - match.cx) * c;
    match.cz += (me.z - match.cz) * c;
  }
  match.cx = clamp(match.cx, -ARENA.X + 1, ARENA.X - 1);
  match.cz = clamp(match.cz, ARENA.Z0 + 2, ARENA.Z1);
  const zoom = match.zoom;
  const o = app.portrait
    ? 0.29 / (app.viewWidth / app.viewHeight)
    : 0.32 / Math.min(app.viewWidth / app.viewHeight, 1.2);
  const focusZ = (match.fz = match.cz * 0.9 + 0.4);
  const [backX, backZ] = VIEW.back;
  camera.fov = (Math.atan(Math.max(app.viewWidth / app.viewHeight < 1.2 ? o : 0, 0.3153)) * 360) / Math.PI;
  camera.aspect = app.viewWidth / app.viewHeight;
  camera.position.set(match.cx + backX * 12.5 * zoom, 17 * zoom, focusZ + backZ * 12.5 * zoom);
  camera.lookAt(match.cx - backX * 0.5, 0, focusZ - backZ * 0.5);
  camera.clearViewOffset();
  if (app.portrait) {
    camera.setViewOffset(
      app.viewWidth,
      app.viewHeight,
      0,
      app.viewHeight * 0.06,
      app.viewWidth,
      app.viewHeight,
    );
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export const worldToScreen = (x, y, z) => {
  tmpProject.set(x, y, z).project(app.stage.cam);
  return tmpProject.z > 1 || Math.abs(tmpProject.x) > 1.25 || Math.abs(tmpProject.y) > 1.3
    ? null
    : [((tmpProject.x + 1) / 2) * app.viewWidth, ((1 - tmpProject.y) / 2) * app.viewHeight];
};

/** Ground point under a screen position; `free` keeps points outside the arena where they are. */
export const screenToGround = (x, y, free = false) => {
  tmpPointer.set((x / app.viewWidth) * 2 - 1, 1 - (y / app.viewHeight) * 2);
  raycaster.setFromCamera(tmpPointer, app.stage.cam);
  return raycaster.ray.intersectPlane(groundPlane, tmpHit)
    ? free
      ? { x: tmpHit.x, z: tmpHit.z }
      : {
          x: clamp(tmpHit.x, -ARENA.X, ARENA.X),
          z: clamp(tmpHit.z, ARENA.Z0, ARENA.Z1),
        }
    : null;
};
