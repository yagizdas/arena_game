import { ShaderChunk } from "three";

// Every softly lit material gets the same cool light along its upper edges. It lifts characters,
// towers and props off the ground the way a second lamp behind them would.
const RIM_GLSL = `
#ifdef LAMBERT
{ vec3 toEye=normalize(vViewPosition),above=normalize((viewMatrix*vec4(-.35,1.,-.55,0.)).xyz);
  float edge=pow(1.-saturate(dot(toEye,normal)),2.6)*smoothstep(-.25,.75,dot(normal,above));
  outgoingLight+=vec3(.50,.66,.95)*edge*(.07+.75*diffuseColor.rgb); }
#endif
`;

export function installSurfaceLook() {
  if (!ShaderChunk.opaque_fragment.includes("toEye")) {
    ShaderChunk.opaque_fragment = RIM_GLSL + ShaderChunk.opaque_fragment;
  }
}
