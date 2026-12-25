import { CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial } from "three";
import { TAU } from "../../core/math.js";
import { CREAM, EVIL_RED } from "./palette.js";

export function installWords(fx) {
  const { scene, TRANSPARENT, createSpriteLayer, jitter } = fx;
  const TITLE_FONT = '"Bagel Fat One"';
  const fontOf = (I) => `${I}px ${TITLE_FONT},sans-serif`;
  const wordTextures = new Map();

  const makeTexture = (I, K, Y) => {
    const T = document.createElement("canvas");
    T.width = I;
    T.height = K;
    const q = T.getContext("2d");
    q.lineCap = q.lineJoin = "round";
    Y(q);
    const we = new CanvasTexture(T);
    we.colorSpace = SRGBColorSpace;
    we.anisotropy = 4;
    return we;
  };

  const measure = document.createElement("canvas").getContext("2d");

  const wordTexture = (I) => {
    let K = wordTextures.get(I);
    if (!K) {
      measure.font = fontOf(92);
      const Y = Math.ceil(measure.measureText(I).width) + 64;
      const T = 176;
      K = makeTexture(Y, T, (q) => {
        q.translate(Y / 2, T / 2 + 4);
        q.font = fontOf(92);
        q.textAlign = "center";
        q.textBaseline = "middle";
        q.lineWidth = 24;
        q.strokeStyle = EVIL_RED;
        q.strokeText(I, 0, 0);
        q.fillStyle = CREAM;
        q.fillText(I, 0, 0);
      });
      K.userData = {
        w: Y / T,
      };
      wordTextures.set(I, K);
    }
    return K;
  };

  const scribbleTexture = makeTexture(256, 256, (I) => {
    I.translate(128, 128);
    I.strokeStyle = EVIL_RED;
    I.lineWidth = 15;
    for (let K = 0; K < 9; K++) {
      const Y = (K / 9) * TAU + (K % 2) * 0.15;
      const T = K % 2 ? 84 : 112;
      I.beginPath();
      I.moveTo(Math.cos(Y) * 50, Math.sin(Y) * 50);
      I.lineTo(Math.cos(Y) * T, Math.sin(Y) * T);
      I.stroke();
    }
  });

  const wordSprites = Array.from(
    {
      length: 22,
    },
    () => {
      const I = new Sprite(
        new SpriteMaterial({
          ...TRANSPARENT,
          map: scribbleTexture,
          depthTest: false,
          fog: false,
          toneMapped: false,
        }),
      );
      I.visible = false;
      I.renderOrder = 8;
      scene.add(I);
      return {
        s: I,
        t: 1,
        d: 1,
      };
    },
  );

  const lastShoutAt = new Map();
  let nextWord = 0;
  fx.lastWordAt = -9;

  const showWord = (I, K, Y, T, q, we, Ge, ne = 1, Ie = 0) => {
    const Se = wordSprites[nextWord++ % wordSprites.length];
    Se.s.material.map = I;
    Se.s.material.rotation = Ie;
    Se.s.position.set(K, Y, T);
    Se.s.scale.setScalar(0.01);
    Object.assign(Se, {
      t: 0,
      d: we,
      size: q,
      up: Ge,
      asp: ne,
    });
    Se.s.visible = true;
  };

  const shout = (I, K, Y, T, q = 1, we = 0.5) => {
    if (fx.now - (lastShoutAt.get(I) ?? -9) < we) {
      return;
    }
    lastShoutAt.set(I, fx.now);
    const Ge = wordTexture(I);
    const ne = q * Ge.userData.w;
    for (let Ie = 0; Ie < 3; Ie++) {
      const Se = wordSprites.find(
        (ke) =>
          ke.s.visible &&
          ke.up &&
          Math.abs(ke.s.position.x - K) < (ne + ke.size * ke.asp) * 0.46 &&
          Math.abs((ke.s.position.y - Y) * 0.6 - (ke.s.position.z - T) * 0.8) < (q + ke.size) * 0.4,
      );
      if (!Se) {
        break;
      }
      Y = Se.s.position.y - (Se.s.position.z - T) * 1.33 + (q + Se.size) * 0.7;
    }
    showWord(Ge, K, Y, T, q, 0.8, 1.1, Ge.userData.w, jitter() * 0.34);
  };

  const scribble = (I, K, Y, T) => showWord(scribbleTexture, I, K, Y, T, 0.2, 0, 1, Math.random() * 6);
  const DIGITS = "0123456789+-";
  const MAX_NUMBERS = 200;
  const digitCanvas = document.createElement("canvas");
  const digitTexture = new CanvasTexture(digitCanvas);
  digitCanvas.width = 64 * DIGITS.length;
  digitCanvas.height = 88;

  const drawDigits = () => {
    const I = digitCanvas.getContext("2d");
    I.clearRect(0, 0, digitCanvas.width, 88);
    I.textAlign = "center";
    I.textBaseline = "middle";
    I.lineJoin = "round";
    I.font = fontOf(62);
    [...DIGITS].forEach((K, Y) => {
      I.lineWidth = 13;
      I.strokeStyle = "#f00";
      I.strokeText(K, Y * 64 + 32, 46);
      I.fillStyle = "#ff0";
      I.fillText(K, Y * 64 + 32, 46);
    });
    digitTexture.needsUpdate = true;
  };

  drawDigits();

  if (document.fonts && !document.fonts.check(`92px ${TITLE_FONT}`)) {
    document.fonts.load(`92px ${TITLE_FONT}`, "KÜTŞĞ0").then(
      () => {
        for (const I of wordTextures.values()) {
          I.dispose();
        }
        wordTextures.clear();
        drawDigits();
      },
      () => {},
    );
  }

  const numberLayer = createSpriteLayer(
    MAX_NUMBERS,
    `attribute vec4 iP,iC,iM;varying vec2 u;varying vec4 c;void main(){c=iC;u=vec2((iM.x+.5+position.x*.98)/${DIGITS.length}.,position.y+.5);vec4 p=modelViewMatrix*vec4(iP.xyz,1.);p.xy+=vec2(iM.y+position.x*.727,position.y)*iP.w;gl_Position=projectionMatrix*p;}`,
    `uniform sampler2D map;varying vec2 u;varying vec4 c;void main(){vec4 t=texture2D(map,u);gl_FragColor=vec4(mix(vec3(.05,.02,.01),c.rgb,smoothstep(.3,.7,t.g)),smoothstep(.2,.7,t.a)*c.a);
    #include <colorspace_fragment>
  }`,
    9,
    {
      uniforms: {
        map: {
          value: digitTexture,
        },
      },
      depthTest: false,
    },
  );

  const numbers = [];

  const NUMBER_STYLES = {
    hit: [CREAM, 0.44, 0.8],
    crit: ["#ffd23e", 0.68, 0.95],
    me: ["#ff6a55", 0.5, 0.85],
    gold: ["#ffd23e", 0.5, 1.1],
    heal: ["#8fe07a", 0.48, 0.9],
  };

  const addNumber = (I, K, Y, T, q, we) => {
    const Ge = numbers.find((ne) => ne.id === I && ne.kind === Y && ne.t < 0.22);
    if (Ge) {
      Ge.n += K;
      Ge.pop = 1;
      return;
    }
    if (numbers.length > 26) {
      numbers.shift();
    }
    numbers.push({
      id: I,
      n: K,
      kind: Y,
      x: T + jitter() * 0.5,
      y: q,
      z: we,
      t: 0,
      pop: 1,
      vx: jitter() * 0.9,
    });
  };

  Object.assign(fx, {
    wordTextures,
    scribbleTexture,
    wordSprites,
    shout,
    scribble,
    DIGITS,
    MAX_NUMBERS,
    digitTexture,
    numberLayer,
    numbers,
    NUMBER_STYLES,
    addNumber,
  });
}
