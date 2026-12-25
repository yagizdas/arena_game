// How every fight sound is made. [loudness, shortest gap in seconds, recipe, drive]
// Names: a_x the swing or shot of champion x, h_x its hit, x_q ... x_r its skills,
// x2_q ... the skills of the other form. The rest is shared.
const FIGHT = {
  // ---- shared
  hit: [
    0.5,
    0.045,
    (s) => (
      s.thump({ f: 190, to: 60, dur: 0.13, gain: 0.7 }),
      s.noise({ f: 1700, to: 700, dur: 0.05, gain: 0.5 })
    ),
    1.4,
  ],
  crit: [
    0.85,
    0.07,
    (s) => {
      s.thump({ f: 240, to: 40, dur: 0.3, gain: 1 });
      s.noise({ f: 3200, to: 700, dur: 0.11, q: 0.7, gain: 0.8 });
      s.struck({ kind: "metal", tune: 620, gain: 0.13, ring: 0.5 });
      s.grains({ at: 0.03, dur: 0.18, count: 8, f: 2600, gain: 0.2 });
    },
    1.9,
  ],
  ouch: [
    0.75,
    0.09,
    (s) => {
      s.thump({ f: 150, to: 50, dur: 0.2, gain: 0.9 });
      s.noise({ f: 900, to: 260, dur: 0.12, type: "low", gain: 0.7 });
    },
    1.6,
  ],
  spell: [
    0.5,
    0.05,
    (s) => {
      s.thump({ f: 210, to: 55, dur: 0.18, gain: 0.7 });
      s.noise({ f: 2600, to: 500, dur: 0.14, q: 0.9, gain: 0.5 });
      s.tone({ f: 900, to: 260, dur: 0.12, wave: "tri", gain: 0.18 });
    },
    1.5,
  ],
  boom: [
    1,
    0.08,
    (s) => {
      s.thump({ f: 130, to: 28, dur: 0.75, gain: 1.1 });
      s.noise({ f: 1400, to: 90, dur: 0.6, type: "low", gain: 1, bend: 4.5 });
      s.noise({ f: 3000, to: 900, dur: 0.06, gain: 0.7 });
      s.grains({ at: 0.09, dur: 0.6, count: 16, f: 1500, to: 500, gain: 0.26, size: 0.03 });
    },
    2.2,
  ],
  burst: [
    0.7,
    0.06,
    (s) => {
      s.thump({ f: 190, to: 45, dur: 0.32, gain: 0.9 });
      s.noise({ f: 2000, to: 260, dur: 0.24, q: 0.7, gain: 0.7 });
      s.grains({ at: 0.04, dur: 0.22, count: 7, f: 1800, gain: 0.2 });
    },
    1.7,
  ],
  splash: [
    0.6,
    0.08,
    (s) => {
      s.noise({ f: 700, to: 2400, dur: 0.14, q: 1, gain: 0.5 });
      s.noise({ at: 0.05, f: 2600, to: 500, dur: 0.34, q: 0.8, gain: 0.55 });
      for (let i = 0; i < 7; i++) {
        const f = s.between(500, 1300);
        s.tone({ at: 0.08 + s.between(0, 0.26), f, to: f * 1.9, dur: 0.05, gain: 0.16 });
      }
    },
  ],
  dash: [
    0.55,
    0.08,
    (s) => (
      s.whoosh({ dur: 0.34, low: 260, high: 2300, gain: 0.7 }),
      s.thump({ f: 110, to: 60, dur: 0.16, gain: 0.4 })
    ),
  ],
  throw: [0.35, 0.05, (s) => s.whoosh({ dur: 0.17, low: 700, high: 2400, q: 1.8, gain: 0.5 })],
  shield: [
    0.55,
    0.08,
    (s) => {
      s.struck({ kind: "glass", tune: 620, gain: 0.35, ring: 1.4 });
      s.tone({ f: 220, to: 440, dur: 0.3, wave: "tri", gain: 0.3, attack: 0.02 });
      s.noise({ f: 1500, to: 5200, dur: 0.3, q: 2.4, gain: 0.2, attack: 0.05 });
    },
  ],
  heal: [
    0.42,
    0.1,
    (s) =>
      [523, 659, 784, 1047].forEach((f, i) => {
        s.struck({ at: i * 0.055, kind: "bell", tune: f, gain: 0.2, ring: 0.42, loose: 0.001 });
        s.tone({ at: i * 0.055, f, dur: 0.4, gain: 0.16, attack: 0.03 });
      }),
  ],
  star: [
    0.75,
    0.12,
    (s) => {
      s.noise({ f: 300, to: 3400, dur: 0.5, q: 1, gain: 0.5, attack: 0.3, bend: 2 });
      s.tone({ f: 98, to: 392, dur: 0.46, wave: "saw", gain: 0.25, attack: 0.12, bend: 1.5 });
      s.thump({ at: 0.4, f: 160, to: 38, dur: 0.5, gain: 0.9 });
      s.struck({ at: 0.4, kind: "bell", tune: 392, gain: 0.25, ring: 0.8 });
    },
    1.6,
  ],
  blink: [
    0.5,
    0.08,
    (s) => {
      s.tone({ f: 320, to: 1900, dur: 0.12, gain: 0.35 });
      s.noise({ at: 0.03, f: 4200, to: 700, dur: 0.24, q: 1.1, gain: 0.5 });
    },
  ],
  thud: [
    0.6,
    0.05,
    (s) => (
      s.thump({ f: 125, to: 36, dur: 0.26, gain: 1 }),
      s.noise({ f: 420, dur: 0.14, type: "low", gain: 0.6 })
    ),
    1.6,
  ],
  land: [
    0.45,
    0.06,
    (s) => (
      s.thump({ f: 105, to: 44, dur: 0.17, gain: 0.8 }),
      s.grains({ dur: 0.1, count: 5, f: 700, gain: 0.25 })
    ),
  ],
  tower: [
    0.7,
    0.12,
    (s) => {
      s.tone({ f: 420, to: 90, dur: 0.4, wave: "saw", gain: 0.35, fm: [1.5, 2.5, 4] });
      s.thump({ f: 170, to: 45, dur: 0.3, gain: 0.8 });
      s.noise({ f: 2600, to: 500, dur: 0.3, gain: 0.5 });
    },
    1.6,
  ],
  gun: [
    0.5,
    0.05,
    (s) => {
      s.noise({ f: 3400, to: 700, dur: 0.075, q: 0.6, gain: 1, attack: 0.0004 });
      s.thump({ f: 260, to: 70, dur: 0.09, gain: 0.8 });
      s.struck({ at: 0.018, kind: "metal", tune: 1900, gain: 0.07, ring: 0.16 });
      s.noise({ at: 0.05, f: 900, to: 300, dur: 0.16, gain: 0.15 });
    },
    2.4,
  ],
  zap: [
    0.55,
    0.06,
    (s) => {
      s.tone({ f: 1400, to: 240, dur: 0.16, wave: "saw", gain: 0.3, fm: [3.7, 5, 2] });
      s.grains({ dur: 0.2, count: 14, f: 5200, q: 1, gain: 0.4, size: 0.008 });
    },
    1.5,
  ],
  slipup: [
    0.6,
    0.1,
    (s) => (
      s.tone({ f: 420, to: 2100, dur: 0.2, gain: 0.4 }),
      s.tone({ at: 0.22, f: 1700, to: 300, dur: 0.34, gain: 0.3 }),
      s.thump({ at: 0.5, f: 150, to: 50, gain: 0.7 })
    ),
  ],
  coins: [
    0.5,
    0.05,
    (s) =>
      [0, 0.05, 0.11].forEach((at) =>
        s.struck({ at, kind: "bell", tune: s.between(1900, 2500), gain: 0.3, ring: 0.2 }),
      ),
  ],
  revive: [
    0.8,
    0.2,
    (s) => {
      [262, 392, 523, 784].forEach((f, i) =>
        s.tone({ at: i * 0.07, f, dur: 0.8, wave: "tri", gain: 0.2, attack: 0.05, vib: [5, 0.006] }),
      );
      s.noise({ f: 500, to: 4000, dur: 0.7, q: 1.5, gain: 0.25, attack: 0.35 });
    },
  ],
  augment: [
    0.8,
    0.2,
    (s) => {
      s.struck({ kind: "metal", tune: 330, gain: 0.25, ring: 1.6 });
      s.thump({ f: 150, to: 40, dur: 0.4, gain: 0.8 });
      [392, 587, 784, 1175].forEach((f, i) =>
        s.struck({ at: 0.05 + i * 0.07, kind: "bell", tune: f, gain: 0.22, ring: 0.7, loose: 0.001 }),
      );
    },
    1.4,
  ],
  offer: [
    0.55,
    0.3,
    (s) =>
      [294, 440, 587].forEach((f, i) =>
        s.struck({ at: i * 0.1, kind: "bell", tune: f, gain: 0.3, ring: 0.6, loose: 0.001 }),
      ),
  ],
};

const CHAMPIONS = {
  // ---- Barış: a broken mechanical keyboard
  a_baris: [
    0.4,
    0.06,
    (s) => (
      s.whoosh({ dur: 0.2, low: 420, high: 2000, gain: 0.6 }),
      s.grains({ at: 0.06, dur: 0.1, count: 3, f: 3000, gain: 0.12, size: 0.008 })
    ),
  ],
  h_baris: [
    0.7,
    0.05,
    (s) => {
      s.struck({ kind: "plastic", tune: s.between(330, 390), gain: 0.6 });
      s.thump({ f: 170, to: 60, dur: 0.13, gain: 0.7 });
      s.grains({ at: 0.01, dur: 0.13, count: 9, f: 3400, q: 3, gain: 0.34, size: 0.007 });
    },
    1.6,
  ],
  baris_q: [
    0.62,
    0.08,
    (s) => (
      s.whoosh({ dur: 0.26, low: 320, high: 2600, gain: 0.8 }),
      s.struck({ at: 0.13, kind: "plastic", tune: 420, gain: 0.3 }),
      s.grains({ at: 0.14, dur: 0.14, count: 7, f: 3200, gain: 0.25, size: 0.007 })
    ),
  ],
  baris_w: [
    0.95,
    0.1,
    (s) => {
      s.whoosh({ dur: 0.16, low: 260, high: 1500, gain: 0.5 });
      s.thump({ at: 0.13, f: 180, to: 38, dur: 0.4, gain: 1 });
      s.struck({ at: 0.13, kind: "plastic", tune: 260, gain: 0.7, ring: 1.5 });
      s.grains({ at: 0.15, dur: 0.6, count: 34, f: 3600, to: 2000, q: 3, gain: 0.4, size: 0.009 });
    },
    1.9,
  ],
  baris_e: [
    0.6,
    0.08,
    (s) => (
      s.tone({ f: 500, to: 2400, dur: 0.1, wave: "tri", gain: 0.3 }),
      s.whoosh({ at: 0.02, dur: 0.24, low: 500, high: 3600, gain: 0.7 }),
      s.struck({ at: 0.12, kind: "glass", tune: 780, gain: 0.16 })
    ),
  ],
  baris_r: [
    0.95,
    0.2,
    (s) => {
      [196, 247, 294, 392].forEach((f, i) =>
        s.tone({ at: i * 0.08, f, dur: 0.5, wave: "saw", gain: 0.16, attack: 0.01, bend: 2.5 }),
      );
      for (let i = 0; i < 9; i++) {
        s.struck({ at: i * 0.045, kind: "plastic", tune: 420 + i * 60, gain: 0.26 });
      }
      s.thump({ at: 0.42, f: 170, to: 36, dur: 0.5, gain: 1 });
      s.struck({ at: 0.42, kind: "metal", tune: 392, gain: 0.2, ring: 1.4 });
    },
    1.7,
  ],

  // ---- Berkay: glass, tyres and a sabre
  a_berkay: [
    0.4,
    0.05,
    (s) => (s.tone({ f: 300, to: 760, dur: 0.09, gain: 0.5 }), s.noise({ f: 1500, dur: 0.05, gain: 0.2 })),
  ],
  h_berkay: [
    0.55,
    0.05,
    (s) => (
      s.tone({ f: 760, to: 240, dur: 0.11, gain: 0.4 }),
      s.noise({ f: 1900, to: 600, dur: 0.12, gain: 0.5 }),
      s.struck({ kind: "glass", tune: 1250, gain: 0.12, ring: 0.3 })
    ),
  ],
  berkay_q: [
    0.85,
    0.2,
    (s) => {
      s.tone({
        f: 62,
        to: 210,
        dur: 1.05,
        wave: "saw",
        gain: 0.42,
        attack: 0.05,
        bend: 1.3,
        fm: [0.5, 1.2, 0.5],
      });
      s.tone({ f: 93, to: 315, dur: 1.05, wave: "square", gain: 0.2, attack: 0.08, bend: 1.4 });
      s.noise({ f: 2300, to: 1500, dur: 0.4, q: 5, gain: 0.45, attack: 0.02, flutter: 31 });
    },
    1.8,
  ],
  berkay_w: [
    0.6,
    0.1,
    (s) => (
      s.struck({ kind: "glass", tune: 900, gain: 0.35, ring: 0.6 }),
      s.whoosh({ at: 0.03, dur: 0.26, low: 400, high: 1500, gain: 0.4 }),
      s.tone({ at: 0.1, f: 260, to: 120, dur: 0.24, gain: 0.3, vib: [18, 0.1] })
    ),
  ],
  berkay_e: [
    0.8,
    0.12,
    (s) => (
      s.noise({ f: 1900, to: 2700, dur: 0.6, q: 7, gain: 0.7, attack: 0.03, bend: 2, flutter: 23 }),
      s.noise({ f: 700, to: 420, dur: 0.6, gain: 0.35, attack: 0.05, bend: 2 }),
      s.struck({ kind: "metal", tune: 460, gain: 0.12, ring: 0.4 })
    ),
    1.5,
  ],
  berkay_r: [
    0.95,
    0.2,
    (s) => {
      s.tone({ f: 70, to: 150, dur: 0.9, wave: "saw", gain: 0.3, attack: 0.18, bend: 1.6, vib: [22, 0.03] });
      s.noise({ f: 900, to: 5200, dur: 0.22, q: 2, gain: 0.7, attack: 0.02 });
      s.tone({ at: 0.05, f: 180, to: 520, dur: 0.24, wave: "saw", gain: 0.3 });
      s.thump({ at: 0.02, f: 180, to: 40, dur: 0.5, gain: 0.9 });
    },
    1.7,
  ],
  a_berkay2: [
    0.55,
    0.06,
    (s) => (
      s.tone({ f: 118, to: 260, dur: 0.3, wave: "saw", gain: 0.36, attack: 0.05, bend: 2, vib: [34, 0.05] }),
      s.noise({ f: 700, to: 2600, dur: 0.24, q: 2.5, gain: 0.35, attack: 0.08 })
    ),
    1.5,
  ],
  h_berkay2: [
    0.75,
    0.05,
    (s) => (
      s.grains({ dur: 0.2, count: 18, f: 4600, q: 1, gain: 0.5, size: 0.009 }),
      s.tone({ f: 260, to: 110, dur: 0.2, wave: "saw", gain: 0.4, fm: [2.7, 4, 2] }),
      s.thump({ f: 190, to: 60, dur: 0.16, gain: 0.7 })
    ),
    1.8,
  ],
  berkay2_q: [
    0.8,
    0.08,
    (s) => (
      s.tone({
        f: 100,
        to: 340,
        dur: 0.42,
        wave: "saw",
        gain: 0.42,
        attack: 0.07,
        bend: 1.8,
        vib: [30, 0.06],
      }),
      s.noise({ f: 500, to: 3600, dur: 0.34, q: 1.8, gain: 0.55, attack: 0.12 }),
      s.grains({ at: 0.2, dur: 0.2, count: 12, f: 4800, gain: 0.3, size: 0.008 })
    ),
    1.6,
  ],
  berkay2_w: [
    0.65,
    0.1,
    (s) =>
      [0, 0.11, 0.22, 0.33].forEach((at) =>
        s.tone({ at, f: 140, to: 260, dur: 0.15, wave: "saw", gain: 0.35, attack: 0.03, vib: [30, 0.05] }),
      ),
    1.4,
  ],
  berkay2_e: [
    0.75,
    0.08,
    (s) => (
      s.whoosh({ dur: 0.34, low: 300, high: 2900, gain: 0.8 }),
      s.tone({ f: 130, to: 420, dur: 0.36, wave: "saw", gain: 0.34, attack: 0.05, vib: [30, 0.05] })
    ),
    1.5,
  ],

  // ---- Bora: servos and teeth
  a_bora: [
    0.42,
    0.06,
    (s) => (
      s.tone({ f: 170, to: 420, dur: 0.14, wave: "square", gain: 0.25, bend: 2 }),
      s.whoosh({ dur: 0.18, low: 300, high: 1400, gain: 0.5 })
    ),
  ],
  h_bora: [
    0.75,
    0.05,
    (s) => (
      s.struck({ kind: "metal", tune: s.between(290, 340), gain: 0.3, ring: 0.3 }),
      s.thump({ f: 160, to: 50, dur: 0.17, gain: 0.9 }),
      s.noise({ f: 1500, to: 600, dur: 0.05, gain: 0.5 })
    ),
    1.9,
  ],
  bora_q: [
    0.85,
    0.1,
    (s) => {
      s.tone({ f: 130, to: 460, dur: 0.15, wave: "square", gain: 0.25, bend: 1.5 });
      s.struck({ at: 0.15, kind: "metal", tune: 520, gain: 0.4, ring: 0.35 });
      s.struck({ at: 0.17, kind: "metal", tune: 390, gain: 0.35, ring: 0.3 });
      s.tone({
        at: 0.22,
        f: 220,
        to: 1300,
        dur: 0.4,
        wave: "saw",
        gain: 0.2,
        attack: 0.05,
        fm: [2, 2, 1],
        bend: 2,
      });
    },
    1.8,
  ],
  bora_w: [
    0.8,
    0.15,
    (s) => (
      s.struck({ kind: "metal", tune: 760, gain: 0.35, ring: 0.2 }),
      s.struck({ at: 0.13, kind: "metal", tune: 560, gain: 0.45, ring: 0.25 }),
      s.noise({ at: 0.12, f: 2500, dur: 0.05, gain: 0.5 })
    ),
    1.7,
  ],
  bora_e: [
    0.75,
    0.12,
    (s) => (
      s.tone({ f: 700, to: 180, dur: 0.12, gain: 0.5 }),
      s.noise({ f: 2400, dur: 0.05, gain: 0.5 }),
      [0.12, 0.27, 0.4, 0.51].forEach(
        (at) => (
          s.struck({ at, kind: "stone", tune: 210, gain: 0.5 }),
          s.thump({ at, f: 120, to: 50, dur: 0.1, gain: 0.5 })
        ),
      )
    ),
    1.6,
  ],
  bora_r: [
    1,
    0.3,
    (s) => {
      [0, 0.17, 0.34].forEach((at, i) =>
        s.struck({ at, kind: "skin", tune: 92 + i * 9, gain: 1, ring: 2.2 }),
      );
      s.tone({
        at: 0.45,
        f: 150,
        to: 62,
        dur: 0.95,
        wave: "saw",
        gain: 0.45,
        attack: 0.05,
        bend: 1.8,
        vib: [19, 0.14],
      });
      s.noise({ at: 0.45, f: 700, to: 240, dur: 0.9, gain: 0.45, attack: 0.05, bend: 2, flutter: 19 });
    },
    2,
  ],

  // ---- Cihan: needles, pills, latex
  a_cihan: [
    0.42,
    0.05,
    (s) => (s.tone({ f: 420, to: 1100, dur: 0.055, gain: 0.7 }), s.noise({ f: 2600, dur: 0.02, gain: 0.35 })),
  ],
  h_cihan: [
    0.5,
    0.05,
    (s) => (
      s.struck({ kind: "plastic", tune: 900, gain: 0.45 }),
      s.thump({ f: 190, to: 80, dur: 0.09, gain: 0.5 })
    ),
  ],
  cihan_q: [
    0.6,
    0.08,
    (s) => (
      s.noise({ f: 2400, to: 5400, dur: 0.24, q: 3, gain: 0.55, attack: 0.01 }),
      s.tone({ f: 1500, to: 2900, dur: 0.13, gain: 0.18 }),
      s.struck({ kind: "glass", tune: 1500, gain: 0.18, ring: 0.3 })
    ),
  ],
  cihan_w: [
    0.85,
    0.15,
    (s) => (
      s.tone({ f: 500, to: 7000, dur: 0.22, gain: 0.16, attack: 0.12, bend: 1 }),
      s.noise({ at: 0.2, f: 6000, to: 900, dur: 0.24, q: 0.6, gain: 1, attack: 0.0005 }),
      s.thump({ at: 0.2, f: 210, to: 60, dur: 0.2, gain: 0.7 }),
      s.tone({ at: 0.24, f: 3100, dur: 0.5, gain: 0.05 })
    ),
    1.5,
  ],
  cihan_e: [
    0.55,
    0.1,
    (s) =>
      [0, 0.12, 0.23, 0.33].forEach((at, i) =>
        s.tone({ at, f: 620 + i * 90, to: 1150 + i * 120, dur: 0.09, gain: 0.45 }),
      ),
  ],
  cihan_r: [
    0.95,
    0.3,
    (s) => (
      s.noise({ f: 700, to: 3800, dur: 0.4, q: 4, gain: 0.5, attack: 0.3, bend: 1.2 }),
      s.noise({ at: 0.42, f: 2600, to: 900, dur: 0.09, q: 0.6, gain: 1.1, attack: 0.0004 }),
      s.thump({ at: 0.42, f: 260, to: 70, dur: 0.16, gain: 0.8 }),
      [0.62, 0.9].forEach((at) => s.tone({ at, f: 988, dur: 0.13, gain: 0.28, bend: 1 }))
    ),
    1.6,
  ],

  // ---- Emre: brushes and wet paint
  a_emre: [0.36, 0.05, (s) => s.noise({ f: 1300, to: 3600, dur: 0.13, q: 1.6, gain: 0.7, attack: 0.03 })],
  h_emre: [
    0.55,
    0.05,
    (s) => (
      s.noise({ f: 1500, to: 380, dur: 0.13, q: 1.4, gain: 0.8 }),
      s.tone({ f: 420, to: 150, dur: 0.1, gain: 0.45 }),
      s.tone({ at: 0.06, f: 380, to: 760, dur: 0.05, gain: 0.2 })
    ),
  ],
  emre_q: [
    0.55,
    0.08,
    (s) =>
      [0, 0.09, 0.17].forEach((at) =>
        s.noise({ at, f: 1900, to: 3300, dur: 0.1, q: 2.2, gain: 0.6, attack: 0.03 }),
      ),
  ],
  emre_w: [
    0.75,
    0.1,
    (s) => (
      s.noise({ f: 900, to: 4200, dur: 0.36, q: 1.8, gain: 0.9, attack: 0.1, bend: 1.6 }),
      s.noise({ at: 0.28, f: 1300, to: 400, dur: 0.24, gain: 0.7 }),
      s.thump({ at: 0.28, f: 150, to: 60, gain: 0.4 })
    ),
  ],
  emre_e: [
    0.75,
    0.1,
    (s) => (
      s.noise({ f: 500, to: 2300, dur: 0.24, gain: 0.7, attack: 0.05 }),
      s.noise({ at: 0.16, f: 2100, to: 320, dur: 0.6, q: 0.8, gain: 0.7 }),
      [0.22, 0.3, 0.37, 0.48].forEach((at) =>
        s.tone({ at, f: s.between(300, 560), to: 900, dur: 0.07, gain: 0.2 }),
      )
    ),
  ],
  emre_r: [
    0.8,
    0.2,
    (s) => (
      [330, 415, 494, 659, 831].forEach((f, i) =>
        s.struck({ at: i * 0.075, kind: "bell", tune: f, gain: 0.24, ring: 0.8, loose: 0.001 }),
      ),
      s.noise({ f: 700, to: 3900, dur: 0.6, q: 1.6, gain: 0.3, attack: 0.3 })
    ),
  ],

  // ---- Kaan: sixteen colours, four channels
  a_kaan: [0.4, 0.05, (s) => s.tone({ f: 980, to: 330, dur: 0.1, wave: "square", gain: 0.6 })],
  h_kaan: [
    0.5,
    0.05,
    (s) => (
      s.tone({ f: 300, to: 90, dur: 0.1, wave: "square", gain: 0.6 }),
      s.noise({ f: 2600, to: 900, dur: 0.07, q: 0.6, gain: 0.5 })
    ),
  ],
  kaan_q: [
    0.65,
    0.08,
    (s) =>
      [1175, 988, 740, 494].forEach((f, i) =>
        s.tone({ at: i * 0.05, f, dur: 0.09, wave: "square", gain: 0.45, bend: 2 }),
      ),
  ],
  kaan_w: [
    0.6,
    0.08,
    (s) =>
      [392, 523, 659, 1047].forEach((f, i) =>
        s.tone({ at: i * 0.055, f, dur: 0.12, wave: "square", gain: 0.4, bend: 2 }),
      ),
  ],
  kaan_e: [
    0.7,
    0.08,
    (s) => (
      Array.from({ length: 9 }, (_, i) =>
        s.tone({ at: i * 0.026, f: s.between(200, 2200), dur: 0.026, wave: "square", gain: 0.45, bend: 0.6 }),
      ),
      s.noise({ at: 0.2, f: 4400, to: 900, dur: 0.18, q: 0.8, gain: 0.45 })
    ),
  ],
  kaan_r: [
    0.85,
    0.2,
    (s) => (
      [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) =>
        s.tone({ at: i * 0.06, f, dur: 0.16, wave: "square", gain: 0.34, bend: 2 }),
      ),
      s.tone({ at: 0.42, f: 131, dur: 0.6, wave: "saw", gain: 0.35, bend: 2 }),
      s.thump({ at: 0.42, f: 170, to: 40, dur: 0.4, gain: 0.8 })
    ),
    1.4,
  ],

  // ---- Kemal: quick blade, chat bubbles, many feet
  a_kemal: [
    0.45,
    0.05,
    (s) => (
      s.whoosh({ dur: 0.14, low: 900, high: 4600, q: 1.8, gain: 0.7 }),
      s.struck({ at: 0.04, kind: "metal", tune: 1700, gain: 0.05, ring: 0.3 })
    ),
  ],
  h_kemal: [
    0.65,
    0.05,
    (s) => (
      s.noise({ f: 5200, to: 1500, dur: 0.085, q: 0.8, gain: 0.9 }),
      s.struck({ kind: "metal", tune: 1350, gain: 0.12, ring: 0.25 }),
      s.thump({ f: 170, to: 70, dur: 0.1, gain: 0.6 })
    ),
    1.5,
  ],
  kemal_q: [
    0.6,
    0.08,
    (s) => (
      s.tone({ f: 620, to: 930, dur: 0.07, gain: 0.5 }),
      s.tone({ at: 0.075, f: 930, to: 1240, dur: 0.09, gain: 0.5 }),
      s.whoosh({ at: 0.05, dur: 0.2, low: 700, high: 2800, gain: 0.4 })
    ),
  ],
  kemal_w: [
    0.6,
    0.1,
    (s) => (
      [0, 0.05, 0.1, 0.15].forEach((at, i) =>
        s.struck({ at, kind: "bell", tune: 880 + i * 220, gain: 0.22, ring: 0.25 }),
      ),
      s.noise({ f: 1400, to: 4800, dur: 0.32, q: 2.4, gain: 0.25, attack: 0.08 })
    ),
  ],
  kemal_e: [
    0.7,
    0.08,
    (s) => (
      s.whoosh({ dur: 0.36, low: 340, high: 3300, gain: 0.9 }),
      [0.05, 0.1, 0.15, 0.2].forEach((at) => s.thump({ at, f: 190, to: 90, dur: 0.06, gain: 0.4 }))
    ),
  ],
  kemal_r: [
    0.95,
    0.2,
    (s) => {
      for (let i = 0; i < 12; i++) {
        s.thump({ at: i * 0.042, f: s.between(150, 230), to: 80, dur: 0.07, gain: 0.5 });
      }
      s.tone({ f: 110, to: 440, dur: 0.55, wave: "saw", gain: 0.24, attack: 0.2, bend: 1.4 });
      s.whoosh({ at: 0.36, dur: 0.4, low: 260, high: 4000, gain: 0.9 });
      s.struck({ at: 0.5, kind: "metal", tune: 900, gain: 0.16, ring: 0.8 });
    },
    1.6,
  ],

  // ---- Mehmet: concrete, steel, diesel
  a_mehmet: [0.42, 0.06, (s) => s.whoosh({ dur: 0.28, low: 200, high: 1000, q: 1, gain: 0.8 })],
  h_mehmet: [
    0.8,
    0.05,
    (s) => (
      s.thump({ f: 140, to: 40, dur: 0.24, gain: 1.1 }),
      s.struck({ kind: "stone", tune: 260, gain: 0.55 }),
      s.grains({ at: 0.02, dur: 0.16, count: 6, f: 1300, gain: 0.25 })
    ),
    2,
  ],
  h_rebar: [
    0.8,
    0.05,
    (s) => (
      s.struck({ kind: "metal", tune: s.between(410, 470), gain: 0.42, ring: 0.85 }),
      s.thump({ f: 160, to: 45, dur: 0.2, gain: 0.9 })
    ),
    1.7,
  ],
  mehmet_q: [
    0.65,
    0.1,
    (s) => (
      [0, 0.06, 0.12].forEach((at) => s.noise({ at, f: 1600, dur: 0.05, q: 2, gain: 0.5 })),
      s.tone({ at: 0.2, f: 340, to: 900, dur: 0.05, gain: 0.7 }),
      s.noise({ at: 0.22, f: 3200, to: 6500, dur: 0.5, q: 0.7, gain: 0.6, bend: 2.5 })
    ),
  ],
  mehmet_w: [
    0.85,
    0.1,
    (s) => (
      s.struck({ kind: "metal", tune: 330, gain: 0.5, ring: 1.5 }),
      s.whoosh({ at: 0.12, dur: 0.3, low: 240, high: 1500, gain: 0.8 }),
      s.struck({ at: 0.24, kind: "metal", tune: 440, gain: 0.35, ring: 1 })
    ),
    1.6,
  ],
  mehmet_e: [
    0.75,
    0.1,
    (s) => (
      s.noise({ f: 420, to: 260, dur: 0.7, q: 0.9, gain: 0.9, attack: 0.08, bend: 2, flutter: 13 }),
      s.grains({ dur: 0.6, count: 30, f: 1300, to: 700, gain: 0.35, size: 0.02 }),
      s.thump({ at: 0.36, f: 110, to: 46, dur: 0.3, gain: 0.7 })
    ),
  ],
  mehmet_r: [
    1,
    0.3,
    (s) => {
      s.tone({ f: 46, to: 78, dur: 1.3, wave: "saw", gain: 0.6, attack: 0.1, bend: 1.3, vib: [24, 0.12] });
      s.noise({ f: 340, to: 620, dur: 1.2, q: 1.2, gain: 0.5, attack: 0.1, bend: 1.4, flutter: 24 });
      s.struck({ at: 0.35, kind: "metal", tune: 150, gain: 0.5, ring: 1.6 });
      s.thump({ at: 0.35, f: 130, to: 28, dur: 0.8, gain: 1.1 });
    },
    2.1,
  ],
  a_mehmet2: [
    0.5,
    0.08,
    (s) => (
      s.tone({ f: 60, to: 96, dur: 0.34, wave: "saw", gain: 0.5, attack: 0.06, bend: 1.4, vib: [26, 0.1] }),
      s.noise({ f: 900, to: 1500, dur: 0.26, q: 5, gain: 0.3, attack: 0.08 })
    ),
    1.6,
  ],
  h_mehmet2: [
    0.95,
    0.06,
    (s) => (
      s.struck({ kind: "metal", tune: 170, gain: 0.55, ring: 1 }),
      s.thump({ f: 130, to: 30, dur: 0.4, gain: 1.2 }),
      s.grains({ at: 0.03, dur: 0.3, count: 12, f: 1100, gain: 0.3 })
    ),
    2.2,
  ],
  mehmet2_q: [
    0.85,
    0.08,
    (s) => (
      s.tone({ f: 58, to: 120, dur: 0.4, wave: "saw", gain: 0.5, attack: 0.06, bend: 1.4 }),
      s.noise({ f: 700, to: 1700, dur: 0.4, q: 4, gain: 0.4, attack: 0.12 }),
      s.struck({ at: 0.2, kind: "metal", tune: 210, gain: 0.4 })
    ),
    1.8,
  ],
  mehmet2_w: [
    0.9,
    0.1,
    (s) => (
      s.noise({ f: 1500, to: 700, dur: 0.36, q: 5, gain: 0.45, attack: 0.1 }),
      s.thump({ at: 0.36, f: 130, to: 28, dur: 0.7, gain: 1.2 }),
      s.grains({ at: 0.38, dur: 0.6, count: 24, f: 1200, to: 500, gain: 0.4, size: 0.03 })
    ),
    2,
  ],
  mehmet2_e: [
    0.85,
    0.12,
    (s) =>
      s.tone({ f: 52, to: 130, dur: 0.9, wave: "saw", gain: 0.8, attack: 0.05, bend: 1.3, vib: [28, 0.14] }),
    2,
  ],

  // ---- Ozan: belly and wind
  a_ozan: [0.42, 0.06, (s) => s.whoosh({ dur: 0.26, low: 220, high: 1200, gain: 0.8 })],
  h_ozan: [
    0.75,
    0.05,
    (s) => (
      s.struck({ kind: "skin", tune: 118, gain: 1, ring: 1.3 }),
      s.noise({ f: 900, to: 380, dur: 0.07, gain: 0.6 }),
      s.tone({ at: 0.03, f: 190, to: 95, dur: 0.18, gain: 0.3, vib: [21, 0.12] })
    ),
    1.7,
  ],
  ozan_q: [
    0.85,
    0.12,
    (s) => (
      s.noise({ f: 500, to: 3300, dur: 0.62, q: 2.2, gain: 1, attack: 0.42, bend: 1, slide: 1.4 }),
      s.tone({ f: 180, to: 640, dur: 0.6, gain: 0.22, attack: 0.35, bend: 1 }),
      s.tone({ at: 0.6, f: 700, to: 200, dur: 0.05, gain: 0.5 })
    ),
  ],
  ozan_q2: [
    0.95,
    0.12,
    (s) => (
      s.tone({ f: 118, to: 62, dur: 0.75, wave: "saw", gain: 0.75, attack: 0.02, bend: 1.7, vib: [27, 0.2] }),
      s.noise({ f: 520, to: 260, dur: 0.75, q: 1.6, gain: 0.7, attack: 0.02, bend: 1.8, flutter: 27 })
    ),
    2,
  ],
  ozan_w: [
    0.6,
    0.2,
    (s) => (
      s.noise({ f: 3800, dur: 0.04, gain: 0.7 }),
      s.noise({ at: 0.05, f: 2600, to: 1300, dur: 0.24, q: 1, gain: 0.4 }),
      s.noise({ at: 0.36, f: 600, to: 1500, dur: 0.6, q: 1.4, gain: 0.35, attack: 0.25, bend: 1.5 })
    ),
  ],
  ozan_e: [
    0.8,
    0.12,
    (s) => (
      s.struck({ kind: "skin", tune: 130, gain: 0.9, ring: 1.4 }),
      s.noise({ at: 0.05, f: 600, to: 1500, dur: 0.6, q: 2, gain: 0.7, attack: 0.08, bend: 1.7 }),
      s.tone({ at: 0.08, f: 240, to: 620, dur: 0.5, gain: 0.24, attack: 0.05, bend: 1.4, vib: [11, 0.09] })
    ),
  ],
  ozan_r: [
    0.9,
    0.2,
    (s) => (
      [392, 494, 587, 784].forEach((f, i) =>
        s.struck({ at: i * 0.09, kind: "bell", tune: f, gain: 0.3, ring: 0.6, loose: 0.001 }),
      ),
      s.tone({ at: 0.4, f: 2000, to: 300, dur: 0.34, gain: 0.2 }),
      s.thump({ at: 0.72, f: 140, to: 34, dur: 0.5, gain: 1 })
    ),
    1.4,
  ],
  eat: [
    0.85,
    0.12,
    (s) => (
      [0, 0.13, 0.25].forEach(
        (at) => (
          s.noise({ at, f: 1500, to: 700, dur: 0.07, q: 1, gain: 0.8 }),
          s.grains({ at, dur: 0.07, count: 5, f: 2400, gain: 0.35, size: 0.01 })
        ),
      ),
      s.tone({ at: 0.38, f: 300, to: 110, dur: 0.16, gain: 0.6 })
    ),
    1.7,
  ],

  // ---- İkiz: pickaxes and earth
  a_ikiz: [
    0.42,
    0.06,
    (s) => (
      s.whoosh({ dur: 0.22, low: 340, high: 1700, gain: 0.7 }),
      s.struck({ at: 0.05, kind: "metal", tune: 1150, gain: 0.04, ring: 0.3 })
    ),
  ],
  h_ikiz: [
    0.7,
    0.05,
    (s) => (
      s.struck({ kind: "metal", tune: s.between(760, 880), gain: 0.26, ring: 0.45 }),
      s.thump({ f: 150, to: 50, dur: 0.15, gain: 0.8 }),
      s.grains({ at: 0.015, dur: 0.14, count: 7, f: 1500, gain: 0.3 })
    ),
    1.7,
  ],
  ikiz_q: [
    0.7,
    0.08,
    (s) =>
      [0, 0.2, 0.4].forEach(
        (at) => (
          s.struck({ at: at + 0.03, kind: "metal", tune: s.between(620, 760), gain: 0.26, ring: 0.35 }),
          s.noise({ at, f: 700, to: 260, dur: 0.12, gain: 0.7 }),
          s.grains({ at: at + 0.03, dur: 0.12, count: 6, f: 1100, gain: 0.3 })
        ),
      ),
    1.6,
  ],
  ikiz_w: [
    0.75,
    0.12,
    (s) => (
      s.noise({
        f: 300,
        to: 190,
        dur: 0.9,
        type: "low",
        q: 1,
        gain: 1.4,
        attack: 0.05,
        bend: 1.4,
        flutter: 17,
      }),
      s.grains({ dur: 0.8, count: 40, f: 900, to: 500, gain: 0.4, size: 0.025 })
    ),
    1.5,
  ],
  ikiz_e: [
    0.7,
    0.12,
    (s) => (
      s.tone({ f: 330, to: 494, dur: 0.16, wave: "tri", gain: 0.4 }),
      s.tone({ at: 0.15, f: 494, to: 660, dur: 0.2, wave: "tri", gain: 0.4 }),
      s.thump({ at: 0.28, f: 140, to: 44, dur: 0.24, gain: 0.8 }),
      s.grains({ at: 0.28, dur: 0.3, count: 12, f: 1000, gain: 0.35 })
    ),
  ],
  ikiz_r: [
    1,
    0.2,
    (s) => (
      [0, 0.14, 0.27, 0.39].forEach(
        (at, i) => (
          s.struck({ at, kind: "metal", tune: 560 + i * 40, gain: 0.3, ring: 0.5 }),
          s.thump({ at, f: 140, to: 50, dur: 0.14, gain: 0.7 })
        ),
      ),
      s.thump({ at: 0.55, f: 120, to: 26, dur: 0.9, gain: 1.2 }),
      s.noise({ at: 0.55, f: 900, to: 120, dur: 0.8, type: "low", gain: 0.9 }),
      s.grains({ at: 0.6, dur: 0.8, count: 34, f: 1200, to: 450, gain: 0.4, size: 0.03 })
    ),
    2,
  ],
};

export const RECIPES = { ...FIGHT, ...CHAMPIONS };

/** Effects that have a sound of their own, by the name the engine sends. */
export const EFFECT_SOUNDS = {
  isirik: "h_bora",
  carpisma: "h_rebar",
  sapla: "ozan_e",
  gegir: "ozan_q2",
  ham: "eat",
  yuttu: "eat",
  kovaindi: "boom",
  boyapat: "h_emre",
  elektrik: "zap",
  kaydi: "slipup",
  dirilt: "revive",
  dondu: "h_mehmet",
  klavyekir: "h_baris",
  toprak: "h_ikiz",
};

/** Launch sounds of projectiles. Whoever is not listed gets a short whoosh. */
export const SHOT_SOUNDS = {
  mermi: "gun",
  damla: "a_berkay",
  hap: "a_cihan",
  boya: "a_emre",
  piksel: "a_kaan",
};
