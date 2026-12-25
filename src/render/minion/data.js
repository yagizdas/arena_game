import mesh from "../../../assets/models/minion.json";
import back from "../../../assets/textures/minion-back.jpg";
import front from "../../../assets/textures/minion-front.jpg";

// The small Kaan figure that walks in the lane.
export const MINION_FIGURE = { guy: { ...mesh, front, back } };
