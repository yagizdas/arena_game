import { Vector3 } from "three";

export const MAP_BOUNDS = {
  x0: -84,
  x1: 84,
  z0: -44,
  z1: 20,
};

export const MAP_WIDTH = MAP_BOUNDS.x1 - MAP_BOUNDS.x0;
export const MAP_DEPTH = MAP_BOUNDS.z1 - MAP_BOUNDS.z0;
export const WATER_Y = -0.3;
export const SUN_DIRECTION = new Vector3(-0.62, 0.74, 0.5).normalize();
export const CHUNK_SIZE = 10;
export const MAX_FEET = 8;
