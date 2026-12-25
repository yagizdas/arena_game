import { createClip } from "./pose.js";

// Skill animations. Every one has the same three beats: a short wind-up against the motion,
// a fast strike, and a settle that overshoots a little before going back to idle.
export const SKILL_CLIPS = {
  // Bora bites: leans back, snaps forward with both arms, pulls away
  isir: createClip(0.62, [
    [0.1, { sp: -0.35, hp: -0.4, uA: 0.5, uB: 0.5, eA: 0.9, eB: 0.9, oz: -0.18, sq: 0.94 }, "o"],
    [
      0.19,
      { sp: 0.62, hp: 0.35, uA: -1.5, uB: -1.5, iA: 0.45, iB: 0.45, eA: 0.55, eB: 0.55, oz: 0.5, sq: 1.06 },
      "i",
    ],
    [0.32, { sp: 0.5, hp: 0.05, hr: 0.35, uA: -1.35, uB: -1.35, eA: 1, eB: 1, oz: 0.38, sq: 0.98 }, "e"],
    [0.44, { sp: 0.22, hp: -0.3, hr: -0.2, uA: -0.7, uB: -0.7, oz: 0.1 }, "s"],
  ]),
  // pulls the rifle from the back to the hip
  cek: createClip(0.42, [
    [0.1, { tw: 0.55, uA: 0.9, oA: 0.5, eA: 1.6, sp: -0.12, hy: -0.4 }, "o"],
    [
      0.22,
      {
        tw: -0.28,
        uA: -1.05,
        iA: 0.3,
        eA: 0.9,
        uB: -1.2,
        iB: 0.5,
        eB: 0.6,
        sp: 0.2,
        hy: 0.15,
        kA: 0.3,
        kB: 0.3,
      },
      "b",
    ],
  ]),
  // syringe: overhead dart throw
  igne: createClip(
    0.5,
    [
      [0.12, { uA: -2.7, oA: 0.35, eA: 1.7, tw: -0.6, sp: -0.2, uB: -0.9, eB: 0.3, hp: -0.1, lB: 0.3 }, "o"],
      [0.21, { uA: -1.2, oA: 0, iA: 0.35, eA: 0.1, tw: 0.55, sp: 0.34, uB: 0.4, eB: 0.8, oz: 0.22 }, "i"],
      [0.33, { uA: -0.8, iA: 0.4, eA: 0.25, tw: 0.42, sp: 0.24, oz: 0.16 }, "h"],
    ],
    { smear: [0.14, 0.3, 0] },
  ),
  // x-ray: both hands frame the shot, then recoil from the flash
  roket: createClip(0.7, [
    [
      0.12,
      { uA: -1.45, uB: -1.45, iA: 0.3, iB: 0.3, eA: 1.2, eB: 1.2, sp: 0.14, hp: 0.12, kA: 0.35, kB: 0.35 },
      "o",
    ],
    [0.17, { uA: -1.6, uB: -1.6, eA: 0.5, eB: 0.5, sp: -0.24, hp: -0.25, oz: -0.16, sq: 1.05 }, "l"],
    [0.4, { uA: -1.35, uB: -1.35, eA: 1, eB: 1, sp: 0.06, hp: 0.05 }, "e"],
  ]),
  // glove: hand up, pull, SNAP, wiggle
  eldiven: createClip(0.95, [
    [0.14, { uA: -1.5, iA: 0.35, eA: 1.9, uB: -1.2, iB: 0.55, eB: 1.6, hp: 0.15, sp: 0.05 }, "o"],
    [0.28, { uA: -1.55, eA: 2, uB: -0.75, iB: 0.35, eB: 0.9, tw: -0.12 }, "s"],
    [0.32, { uA: -1.6, eA: 1.9, uB: -0.2, oB: 0.7, eB: 0.4, tw: 0.15, sp: -0.12, hp: -0.12 }, "l"],
    [0.62, { uA: -1.5, eA: 1.8, uB: 0.1, eB: 0.4, hr: 0.18, sp: 0.05 }, "e"],
  ]),
  // Emre: one long stroke from the back to the front
  ciz: createClip(
    0.62,
    [
      [0.12, { uA: 0.9, oA: 0.55, eA: 0.9, tw: -0.75, sp: 0.1, lA: -0.35, lB: 0.25, hy: 0.5 }, "o"],
      [
        0.27,
        {
          uA: -1.55,
          iA: 0.25,
          eA: 0.05,
          tw: 0.6,
          sp: 0.5,
          oz: 0.42,
          lA: 0.5,
          kA: 0.5,
          lB: -0.4,
          hy: -0.35,
          hp: -0.25,
        },
        "i",
      ],
      [
        0.42,
        { uA: -1.75, iA: 0.15, eA: 0.1, tw: 0.5, sp: 0.38, oz: 0.34, lA: 0.42, kA: 0.42, lB: -0.3 },
        "h",
      ],
    ],
    { smear: [0.12, 0.34, 2] },
  ),
  // shake shake shake, spray
  fiskirt: createClip(0.8, [
    [0.08, { uA: -1.3, uB: -1.2, iA: 0.4, iB: 0.5, eA: 1.6, eB: 1.6, y: 0.04 }, "s"],
    [0.14, { uA: -1.0, uB: -0.9, y: -0.03 }, "s"],
    [0.2, { uA: -1.35, uB: -1.25, y: 0.04 }, "s"],
    [0.26, { uA: -1.0, uB: -0.9, sp: 0.1, y: -0.03 }, "s"],
    [
      0.34,
      { uA: -1.6, uB: -1.5, eA: 0.35, eB: 0.35, sp: -0.32, hp: -0.15, oz: -0.18, kA: 0.35, kB: 0.35 },
      "b",
    ],
    [0.58, { uA: -1.5, uB: -1.4, eA: 0.45, eB: 0.45, sp: -0.2, oz: -0.1 }, "e"],
  ]),
  // two-handed rebar swing with the whole hip behind it
  demir: createClip(
    0.62,
    [
      [
        0.15,
        {
          uA: -0.9,
          oA: 1.1,
          eA: 0.9,
          uB: -1.3,
          iB: 0.9,
          eB: 0.9,
          tw: -1.1,
          sp: 0.02,
          lA: -0.4,
          lB: 0.4,
          rol: 0.05,
          hy: 0.7,
        },
        "o",
      ],
      [
        0.26,
        {
          uA: -1.4,
          oA: 0,
          iA: 0.9,
          eA: 0.25,
          uB: -1.1,
          iB: -0.4,
          eB: 0.4,
          tw: 1.05,
          sp: 0.28,
          oz: 0.3,
          lA: 0.45,
          lB: -0.35,
          hy: -0.5,
        },
        "i",
      ],
      [0.4, { uA: -1.1, iA: 1.1, eA: 0.35, uB: -0.7, tw: 1.2, sp: 0.2, oz: 0.22, hy: -0.4 }, "h"],
    ],
    { smear: [0.15, 0.36, 1] },
  ),
  // heaves a sack up and tips it over
  dok: createClip(0.85, [
    [
      0.14,
      {
        uA: -0.4,
        uB: -0.4,
        iA: 0.3,
        iB: 0.3,
        eA: 0.7,
        eB: 0.7,
        sp: 0.5,
        y: -0.16,
        kA: 0.6,
        kB: 0.6,
        lA: 0.35,
        lB: 0.35,
      },
      "o",
    ],
    [
      0.3,
      {
        uA: -2.35,
        uB: -2.35,
        iA: 0.2,
        iB: 0.2,
        eA: 0.7,
        eB: 0.7,
        sp: -0.25,
        y: 0.03,
        kA: 0.05,
        kB: 0.05,
        lA: 0,
        lB: 0,
      },
      "b",
    ],
    [0.46, { uA: -1.35, uB: -1.35, eA: 0.35, eB: 0.35, sp: 0.4, oz: 0.2 }, "i"],
    [0.64, { uA: -1.2, uB: -1.2, eA: 0.45, eB: 0.45, sp: 0.32, sd: 0.08 }, "e"],
  ]),
  // Ozan inhales: chest out, arms wide, then belly swells
  hup: createClip(0.62, [
    [0.13, { sp: 0.3, hp: 0.2, uA: -0.6, uB: -0.6, oA: 0.4, oB: 0.4 }, "o"],
    [
      0.3,
      {
        sp: -0.42,
        hp: -0.5,
        uA: 0.35,
        uB: 0.35,
        oA: 1.05,
        oB: 1.05,
        eA: 0.7,
        eB: 0.7,
        sx: 1.12,
        sz: 1.2,
        sq: 1.05,
        oz: -0.1,
      },
      "b",
    ],
    [0.5, { sp: -0.3, hp: -0.4, oA: 0.9, oB: 0.9, sx: 1.18, sz: 1.26, sq: 1.02 }, "s"],
  ]),
  // belly slide start
  kay: createClip(0.3, [
    [0.07, { sp: 0.4, y: -0.2, kA: 0.7, kB: 0.7, uA: 0.8, uB: 0.8 }, "o"],
    [0.16, { sp: 0.1, uA: -2.8, uB: -2.8, oA: 0.3, oB: 0.3, y: 0.1 }, "i"],
  ]),
  // Kaan drags a wire from one node to the next, then plugs it in
  node: createClip(0.6, [
    [0.1, { uA: -1.75, oA: 0.55, eA: 0.7, uB: -0.9, iB: 0.3, eB: 1.2, tw: -0.4, hy: -0.3 }, "o"],
    [0.27, { uA: -1.45, oA: 0, iA: 0.6, eA: 0.35, tw: 0.45, hy: 0.25, sp: 0.1 }, "s"],
    [0.33, { uA: -1.5, iA: 0.55, eA: 0.05, tw: 0.4, sp: 0.2, oz: 0.12 }, "b"],
    [0.45, { uA: -1.35, iA: 0.5, eA: 0.3, tw: 0.28, sp: 0.1 }, "s"],
  ]),
  // types a console command, slams Enter
  hile: createClip(1.35, [
    [
      0.12,
      { uA: -1.05, uB: -1.05, iA: 0.3, iB: 0.3, eA: 0.75, eB: 0.75, sp: 0.22, hp: 0.2, kA: 0.2, kB: 0.2 },
      "o",
    ],
    ...Array.from({ length: 9 }, (_, i) => [
      0.2 + i * 0.075,
      { uA: i % 2 ? -1.12 : -0.96, uB: i % 2 ? -0.96 : -1.12, hr: i % 2 ? 0.05 : -0.05 },
      "l",
    ]),
    [0.98, { uA: -2.2, eA: 1.1, sp: 0.02, hp: -0.1 }, "o"],
    [1.06, { uA: -0.95, eA: 0.4, uB: -0.6, sp: 0.38, hp: 0.2, sq: 0.95 }, "i"],
    [1.2, { uA: -0.9, eA: 0.5, sp: 0.25, sq: 1.03 }, "e"],
  ]),
  // Kemal: low flick from the hip, keeps running
  at: createClip(
    0.36,
    [
      [0.08, { uA: 0.75, eA: 1.1, tw: -0.5, sp: 0.18 }, "o"],
      [0.16, { uA: -1.5, iA: 0.2, eA: 0.05, tw: 0.5, sp: 0.26, uB: 0.6 }, "i"],
      [0.25, { uA: -1.2, eA: 0.3, tw: 0.32, sp: 0.18 }, "h"],
    ],
    { smear: [0.08, 0.2, 2] },
  ),
  // both blades back, body low
  dal: createClip(
    0.42,
    [
      [0.05, { sp: 0.5, uA: 0.9, uB: 0.9, oA: 0.4, oB: 0.4, y: -0.12 }, "o"],
      [0.27, { sp: 0.42, uA: 1.1, uB: 1.1, oA: 0.55, oB: 0.55 }, "s"],
      [0.33, { sp: 0.3, uA: -1.3, uB: -1.3, iA: 0.7, iB: 0.7, eA: 0.3, eB: 0.3, tw: 0.3 }, "i"],
    ],
    { smear: [0.26, 0.38, 1] },
  ),
  // chair: rocks back before launching
  teker: createClip(0.45, [
    [0.12, { pit: 0.35, sp: 0.35, uA: -0.9, uB: -0.9, hp: -0.2, oz: -0.2 }, "o"],
    [0.24, { pit: -0.55, sp: -0.25, uA: 0.5, uB: 0.5, hp: 0.15 }, "b"],
  ]),
  // chair: full turn on the handbrake
  patinaj: createClip(
    0.56,
    [
      [0.06, { yw: -0.35, sp: 0.2, uA: -0.7, uB: 0.6 }, "o"],
      [0.46, { yw: 6.283, rol: 0.16, sp: 0.1, uA: -0.4, uB: 0.4, oB: 0.6 }, "h"],
      [0.56, { yw: 6.283, rol: 0 }, "s"],
    ],
    { hold: true, wrap: true, smear: [0.05, 0.4, 1] },
  ),
};
