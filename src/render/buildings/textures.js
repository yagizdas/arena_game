import { CanvasTexture, NoColorSpace } from "three";
import { signTexts } from "./constants.js";

export function createSignAtlas(anisotropy) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;

  const drawSign = (a, c, r, B, l, d = {}) => {
    ctx.font = `900 ${l}px Gabarito, "Arial Black", sans-serif`;
    const u = ctx.measureText(a).width;
    ctx.save();
    ctx.translate(c, r);
    if (d.rot) {
      ctx.rotate(d.rot);
    }
    if (u > B) {
      ctx.scale(B / u, 1);
    } else if (d.wide) {
      ctx.scale(Math.min(1.25, B / u), 1);
    }
    ctx.fillText(a, 0, 0);
    ctx.restore();
  };

  const signs = signTexts();

  const drawAll = () => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawSign(signs[0], 512, 137, 940, 250, {
      wide: 1,
    });
    drawSign(signs[1], 512, 397, 940, 218, {
      wide: 1,
    });
    drawSign(signs[2], 368, 589, 690, 106, {
      wide: 1,
    });
    drawSign(signs[3], 368, 704, 690, 108);
    drawSign(signs[4], 368, 832, 690, 116, {
      wide: 1,
    });
    drawSign(signs[5], 368, 954, 690, 112, {
      wide: 1,
    });
    drawSign(signs[6], 819, 768, 480, 116, {
      rot: -Math.PI / 2,
    });
    drawSign(signs[7], 962, 768, 480, 116, {
      rot: -Math.PI / 2,
      wide: 1,
    });
    texture.needsUpdate = true;
  };

  drawAll();
  let o = false;

  document.fonts
    ?.load("900 40px Gabarito", "İŞĞÜ")
    .then(() => o || drawAll())
    .catch(() => {});

  return {
    t: texture,
    dispose() {
      o = true;
      texture.dispose();
    },
  };
}
