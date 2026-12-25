// The lane runs from the bottom left to the top right of the screen. Everything that turns
// a screen direction into a world direction, or faces the camera, goes through here.
const ANGLE = 0.62;
const cos = Math.cos(ANGLE);
const sin = Math.sin(ANGLE);

export const VIEW = {
  angle: ANGLE,
  cos,
  sin,
  // yaw of something that should face the camera
  yaw: -ANGLE,
  // ground direction from the look-at point towards the camera
  back: [-sin, cos],
};

/** Screen direction (x to the right, y down) to world direction [x, z]. */
export const screenToWorld = (x, y) => [x * cos - y * sin, x * sin + y * cos];

/** World direction to screen direction (x to the right, y down). */
export const worldToView = (x, z) => [x * cos + z * sin, z * cos - x * sin];
