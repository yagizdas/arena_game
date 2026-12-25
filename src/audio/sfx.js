import { clamp } from "../core/math.js";
import { RECIPES } from "./recipes.js";
import { RATE, createSketch } from "./synth.js";
import { worldToView } from "../render/view.js";

export function createSoundEffects(getListener) {
  let context;
  let output;
  let echo;
  let noiseBuffer;
  let voicesPlaying = 0;
  const lastPlayed = {};

  const sounds = {
    on: true,
  };

  sounds.wake = () => {
    if (!context) {
      try {
        context = new AudioContext();
      } catch {
        return;
      }
      const E = context.createDynamicsCompressor();
      E.threshold.value = -16;
      E.ratio.value = 7;
      E.attack.value = 0.003;
      E.release.value = 0.16;
      output = context.createGain();
      output.gain.value = 0.5;
      output.connect(E).connect(context.destination);
      echo = context.createConvolver();
      echo.buffer = courtyard();
      echo.connect(E);
      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const x = noiseBuffer.getChannelData(0);
      for (let G = 0; G < x.length; G++) {
        x[G] = Math.random() * 2 - 1;
      }
    }
    if (context.state !== "running") {
      context.resume();
    }
  };

  /** The echo of a stone courtyard: a short, dark tail. */
  const courtyard = () => {
    const length = Math.round(context.sampleRate * 0.95);
    const tail = context.createBuffer(2, length, context.sampleRate);
    for (const channel of [0, 1]) {
      const data = tail.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const x = i / length;
        smooth += (Math.random() * 2 - 1 - smooth) * (0.5 - 0.38 * x);
        data[i] = smooth * (1 - x) ** 3.2 * (i < 300 ? i / 300 : 1) * 0.5;
      }
    }
    return tail;
  };

  let volume = 1;
  let pan = 0;

  // every recipe is drawn a few times, so that no two hits in a row are the same
  const TAKES = 3;
  const drawn = new Map();
  const takeOf = (name, take) => {
    const key = name + take;
    let buffer = drawn.get(key);
    if (!buffer) {
      const [, , recipe, drive = 1] = RECIPES[name];
      const sketch = createSketch();
      recipe(sketch);
      const data = sketch.finish(drive);
      buffer = context.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      drawn.set(key, buffer);
    }
    return buffer;
  };

  const playRecipe = (name, distance) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    const air = context.createBiquadFilter();
    source.buffer = takeOf(name, Math.floor(Math.random() * TAKES));
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    gain.gain.value = RECIPES[name][0] * volume;
    // far away only the low end arrives, and more of the echo
    air.type = "lowpass";
    air.frequency.value = 15000 * (1 - 0.8 * distance);
    let last = source.connect(air).connect(gain);
    if (pan) {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      last = last.connect(panner);
    }
    last.connect(output);
    const send = context.createGain();
    send.gain.value = 0.1 + 0.25 * distance;
    last.connect(send).connect(echo);
    voicesPlaying++;
    source.onended = () => {
      voicesPlaying--;
      send.disconnect();
      last.disconnect();
    };
    source.start();
  };

  /** Draws the sounds of these champions ahead of time, a few at a time. */
  sounds.prepare = (champs) => {
    const names = Object.keys(RECIPES).filter((name) => {
      const champ = name.replace(/^[ah]_/, "").replace(/2?(_.*)?$/, "");
      return champs.includes(champ) || !/_/.test(name);
    });
    const step = () => {
      if (!context) {
        setTimeout(step, 1000);
        return;
      }
      for (const name of names.splice(0, 2)) {
        for (let take = 0; take < TAKES; take++) {
          takeOf(name, take);
        }
      }
      if (names.length) {
        setTimeout(step, 60);
      }
    };
    setTimeout(step, 400);
  };

  const route = (E, x, G, H) => {
    voicesPlaying++;
    E.onended = () => {
      voicesPlaying--;
    };
    let R = x;
    if (pan) {
      const C = context.createStereoPanner();
      C.pan.value = pan;
      x.connect(C);
      R = C;
    }
    R.connect(output);
    E.start(G);
    E.stop(G + H + 0.02);
  };

  const envelope = (E, x, G, H, R = 0.004) => {
    E.gain.setValueAtTime(1e-4, G);
    E.gain.linearRampToValueAtTime(Math.max(3e-4, x * volume), G + Math.min(R, H * 0.6));
    E.gain.exponentialRampToValueAtTime(2e-4, G + H);
  };

  const tone = (E, x, G, H, R = "sine", C = 0, U) => {
    const b = context.currentTime + C;
    const D = context.createOscillator();
    const W = context.createGain();
    D.type = R;
    D.frequency.setValueAtTime(E, b);
    D.frequency.exponentialRampToValueAtTime(Math.max(20, x), b + G);
    envelope(W, H, b, G, U);
    D.connect(W);
    route(D, W, b, G);
  };

  const noise = (E, x, G, H = 1, R = E, C = 0, U = "bandpass", b) => {
    const D = context.currentTime + C;
    const W = context.createBufferSource();
    const te = context.createBiquadFilter();
    const X = context.createGain();
    W.buffer = noiseBuffer;
    W.loop = true;
    te.type = U;
    te.frequency.setValueAtTime(E, D);
    te.frequency.exponentialRampToValueAtTime(Math.max(30, R), D + x);
    te.Q.value = H;
    envelope(X, G, D, x, b);
    W.connect(te).connect(X);
    route(W, X, D, x);
  };

  const wobble = (E, x, G, H, R, C = "sine", U = 0, b = E) => {
    const D = context.currentTime + U;
    const W = context.createOscillator();
    const te = context.createOscillator();
    const X = context.createGain();
    const j = context.createGain();
    W.type = C;
    W.frequency.setValueAtTime(E, D);
    W.frequency.exponentialRampToValueAtTime(b, D + x);
    te.frequency.value = H;
    X.gain.value = R;
    te.connect(X).connect(W.frequency);
    envelope(j, G, D, x, 0.03);
    W.connect(j);
    te.start(D);
    te.stop(D + x);
    route(W, j, D, x);
  };

  const chord = (E, x, G, H = "triangle", R = 0.3) => E.forEach((C, U) => C && tone(C, C, R, G, H, U * x));
  const randomBetween = (E, x) => E + Math.random() * (x - E);

  const SOUNDS = {
    tick: [0.05, () => noise(randomBetween(1500, 2300), 0.045, 0.16, 1.2)],
    cone: [
      0.08,
      () => {
        noise(500, 0.22, 0.5, 1.2, 2100);
        noise(1900, 0.08, 0.7, 0.7, 1500, 0.13);
        tone(210, 60, 0.16, 0.6, "sine", 0.13);
      },
    ],
    ring: [
      0.08,
      () => {
        tone(130, 48, 0.34, 0.8);
        wobble(95, 0.4, 0.4, 11, 26);
      },
    ],
    zone: [
      0.08,
      () => {
        noise(2600, 0.1, 0.2, 3, 1800);
        noise(2100, 0.12, 0.22, 3, 2900, 0.1);
        noise(2700, 0.09, 0.2, 3, 1700, 0.22);
      },
    ],
    up: [
      0.1,
      () => {
        tone(260, 520, 0.13, 0.25, "triangle");
        tone(390, 780, 0.18, 0.25, "triangle", 0.1);
      },
    ],
    hide: [
      0.1,
      () => {
        noise(3e3, 0.4, 0.22, 1, 500);
        tone(700, 180, 0.35, 0.12);
      },
    ],
    wall: [
      0.1,
      () => [0, 0.06, 0.12, 0.18].forEach((E) => noise(randomBetween(300, 520), 0.07, 0.5, 1, 240, E)),
    ],
    pat: [
      0.05,
      () => {
        tone(210, 90, 0.07, 0.4);
        noise(800, 0.05, 0.3);
      },
    ],
    plank: [
      0.05,
      () => {
        tone(330, 170, 0.09, 0.7, "triangle");
        tone(520, 300, 0.05, 0.4, "square");
        noise(900, 0.05, 0.5);
      },
    ],
    step: [0.1, () => noise(randomBetween(260, 420), 0.05, 0.07, 1)],
    stomp: [
      0.12,
      () => {
        tone(70, 34, 0.24, 0.8);
        noise(180, 0.18, 0.5, 0.7);
      },
    ],
    creak: [
      0.1,
      () => {
        for (let E = 0; E < 9; E++) {
          tone(
            randomBetween(190, 240) + E * 9,
            150 + E * 8,
            0.035,
            0.22,
            "sawtooth",
            E * 0.042 + randomBetween(0, 0.012),
          );
        }
      },
    ],
    puff: [
      0.1,
      () => {
        noise(500, 0.2, 0.5, 2, 1500, 0, "bandpass", 0.06);
        tone(180, 320, 0.2, 0.16, "triangle", 0, 0.05);
      },
    ],
    pfft: [
      0.3,
      () => {
        for (let E = 0; E < 11; E++) {
          tone(randomBetween(300, 520) - E * 14, randomBetween(180, 300), 0.075, 0.2, "sawtooth", E * 0.115);
        }
        noise(1800, 1.3, 0.5, 1.4, 500);
      },
    ],
    slip: [
      0.1,
      () => {
        tone(500, 1900, 0.22, 0.3);
        tone(1900, 520, 0.5, 0.16, "sine", 0.24);
      },
    ],
    slap: [
      0.08,
      () => {
        noise(1800, 0.06, 1, 0.6);
        tone(340, 120, 0.07, 0.6);
      },
    ],
    squeak: [0.2, () => wobble(620, 0.9, 0.16, 9, 60, "sine", 0, 1150)],
    launch: [
      0.1,
      () => {
        tone(260, 45, 0.22, 0.9);
        noise(1300, 0.1, 0.7);
        tone(420, 1500, 0.7, 0.14, "sine", 0.08);
      },
    ],
    plunge: [
      0.1,
      () => {
        tone(150, 40, 0.28, 1);
        noise(420, 0.35, 0.8, 0.7, 160);
        [0.12, 0.2, 0.3].forEach((E) => tone(randomBetween(200, 300), 480, 0.07, 0.2, "sine", E));
      },
    ],
    angel: [0.3, () => chord([523, 659, 784, 1047, 1319], 0.11, 0.11, "sine", 0.9)],
    yawn: [
      0.4,
      () => {
        wobble(190, 0.75, 0.22, 4, 8, "triangle", 0, 330);
        wobble(330, 0.6, 0.16, 4, 8, "triangle", 0.7, 130);
      },
    ],
    snore: [
      0.5,
      () => {
        noise(170, 0.8, 0.35, 3, 260, 0, "bandpass", 0.3);
        noise(1500, 0.5, 0.06, 6, 900, 0.9, "bandpass", 0.2);
      },
    ],
    opera: [
      0.5,
      () => {
        wobble(392, 0.55, 0.15, 6, 9, "triangle", 0, 523);
        wobble(523, 1, 0.17, 6.5, 14, "triangle", 0.5, 494);
      },
    ],
    whirl: [
      0.3,
      () => {
        for (let E = 0; E < 6; E++) {
          noise(900 + E * 60, 0.13, 0.3 - E * 0.03, 2, 1700, E * 0.17);
        }
      },
    ],
    boing: [0.15, () => wobble(140, 0.7, 0.5, 13, 70, "triangle", 0, 260)],
    roar: [
      0.5,
      () => {
        wobble(120, 1, 0.7, 21, 30, "sawtooth", 0, 62);
        noise(300, 0.8, 0.6, 0.8, 120);
      },
    ],
    sink: [
      0.15,
      () =>
        [0, 0.1, 0.17, 0.3].forEach((E) =>
          tone(randomBetween(130, 210), randomBetween(260, 380), 0.07, 0.15, "sine", E),
        ),
    ],
    spawn: [
      0.15,
      () => {
        tone(140, 520, 0.22, 0.3, "triangle");
        noise(500, 0.2, 0.35, 1, 1500);
      },
    ],
    arrive: [
      0.1,
      () => {
        noise(700, 0.3, 0.35, 1, 2400);
        chord([392, 523, 659], 0.07, 0.16, "triangle", 0.3);
      },
    ],
    coin: [
      0.04,
      () => {
        tone(1320, 1320, 0.06, 0.16, "triangle");
        tone(1760, 1760, 0.14, 0.16, "triangle", 0.05);
      },
    ],
    buy: [
      0.08,
      () => {
        noise(3e3, 0.05, 0.2);
        tone(988, 988, 0.07, 0.2, "triangle", 0.02);
        tone(1319, 1319, 0.2, 0.2, "triangle", 0.09);
      },
    ],
    error: [0.15, () => tone(180, 140, 0.12, 0.25, "square")],
    click: [0.03, () => noise(2400, 0.025, 0.2, 2)],
    ready: [0.1, () => tone(880, 1175, 0.1, 0.1)],
    level: [0.2, () => chord([392, 523, 659, 784], 0.07, 0.24, "triangle", 0.32)],
    wave: [0.5, () => chord([196, 294], 0.16, 0.24, "triangle", 0.3)],
    kill: [
      0.2,
      () => {
        chord([294, 294, 440], 0.09, 0.3, "square", 0.16);
        tone(110, 55, 0.3, 0.5);
      },
    ],
    ally: [0.2, () => chord([392, 311, 233], 0.11, 0.2, "triangle", 0.25)],
    fall: [
      0.4,
      () => {
        tone(140, 26, 1.1, 1);
        noise(240, 1.2, 0.9, 0.5, 80);
        noise(1100, 0.5, 0.4, 0.6, 200, 0.1);
      },
    ],
    baron: [
      0.5,
      () => {
        wobble(82, 1.2, 0.5, 5, 7, "sawtooth", 0, 65);
        chord([147, 175, 147], 0.2, 0.3, "square", 0.3);
      },
    ],
    victory: [
      1,
      () => {
        chord([392, 523, 659, 784, 659, 784, 1047], 0.13, 0.3, "triangle", 0.42);
        chord([131, 0, 196, 0, 262, 0, 262], 0.13, 0.3, "triangle", 0.4);
      },
    ],
    defeat: [
      1,
      () => {
        chord([330, 311, 294, 220], 0.24, 0.3, "triangle", 0.55);
        wobble(110, 1.3, 0.24, 5, 5, "triangle", 0.96, 82);
      },
    ],
  };

  Object.assign(SOUNDS, {
    lvl: SOUNDS.level,
    win: SOUNDS.victory,
    lose: SOUNDS.defeat,
    gold: SOUNDS.coin,
    tp: SOUNDS.arrive,
  });

  const play = (E, x, G, distance = 0) => {
    if (!context || !sounds.on || context.state !== "running") {
      return;
    }
    const recipe = Object.hasOwn(RECIPES, E) ? RECIPES[E] : null;
    const H = recipe ? [recipe[1], () => playRecipe(E, distance)] : SOUNDS[E];
    if (!H || x < 0.03 || voicesPlaying > 46 || (voicesPlaying > 26 && x < 0.35)) {
      return;
    }
    const R = context.currentTime;
    if (!(R - (lastPlayed[E] ?? -9) < H[0])) {
      lastPlayed[E] = R;
      volume = Math.min(1.3, x);
      pan = clamp(G, -0.8, 0.8);
      H[1]();
    }
  };

  sounds.play = (E, x = 1) => play(E, x, 0);

  sounds.at = (E, x, G, H = 1) => {
    const [R, C] = getListener();
    const U = Math.hypot(x - R, (G - C) * 1.2);
    play(E, H * clamp(1.15 - U / 17) ** 1.6, worldToView(x - R, G - C)[0] / 15, clamp(U / 17));
  };

  sounds.names = [...Object.keys(SOUNDS), ...Object.keys(RECIPES)];
  sounds.has = (name) => Object.hasOwn(RECIPES, name);
  return sounds;
}
