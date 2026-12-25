import { Euler, Matrix4, Mesh, Quaternion, Sphere, Vector2, Vector3 } from "three";
import { TAU, clamp, easeOutBack, lerpAngle, smoothstep } from "../../core/math.js";
import { TEAM_THREE_COLORS } from "../../data/colors.js";
import { buildBilgiNexus } from "./bilgi.js";
import { MAX_PARTS, NEXUS_PART, TURRET_PART } from "./constants.js";
import { createBuildingMaterials, createDebris, createShieldDomes, createSmoke } from "./materials.js";
import { buildApartmentTurret, buildCampusNexus, buildChickenTurret } from "./models.js";
import { createSignAtlas } from "./textures.js";
import { world } from "../current-map.js";

export function createBuildings(scene, { still = false, aniso: anisotropy = 8 } = {}) {
  const buildings = new Map();
  const signAtlas = createSignAtlas(anisotropy);

  const timeUniform = {
    value: 0,
  };

  const atlasUniform = {
    value: signAtlas.t,
  };

  const stillUniform = {
    value: still ? 1 : 0,
  };

  const geometryCache = {};
  const smoke = createSmoke(scene, 64);
  const debris = createDebris(scene, 90);
  const shieldDomes = createShieldDomes(scene, 8, timeUniform, still);

  const geometryFor = (C, U) =>
    (geometryCache[C ? "n" : U] ||= C
      ? world.currentMap
        ? buildCampusNexus()
        : buildBilgiNexus()
      : world.currentMap
        ? buildChickenTurret(U === 2 ? 2 : 1)
        : buildApartmentTurret(U === 2 ? 2 : 1));

  const tmpVec = new Vector3();
  const tmpEuler = new Euler(0, 0, 0, "YXZ");
  const tmpQuat = new Quaternion();
  const tmpScale = new Vector3();

  const compose = (C, U, b, D, W = 0, te = 0, X = 0, j = 1, _ = j, Ee = j) =>
    C.compose(
      tmpVec.set(U, b, D),
      tmpQuat.setFromEuler(tmpEuler.set(W, te, X)),
      tmpScale.set(Math.max(j, 1e-4), Math.max(_, 1e-4), Math.max(Ee, 1e-4)),
    );

  function createBuilding(C) {
    const U = C.kind === "n";
    const b = geometryFor(U, C.tier);

    const D = {
      uP: {
        value: Array.from(
          {
            length: MAX_PARTS,
          },
          () => new Matrix4(),
        ),
      },
      uB: {
        value: new Matrix4(),
      },
      uBend: {
        value: new Vector2(),
      },
      uT: timeUniform,
      uTex: atlasUniform,
      uStill: stillUniform,
      uTeam: {
        value: TEAM_THREE_COLORS[C.team] || TEAM_THREE_COLORS[2],
      },
      uLit: {
        value: 0.5,
      },
      uFlash: {
        value: 0,
      },
      uPow: {
        value: 1,
      },
    };

    const { m: W, d: te } = createBuildingMaterials(signAtlas, D);
    const X = new Mesh(b.geo, W);
    X.customDepthMaterial = te;
    X.castShadow = X.receiveShadow = true;
    X.position.set(C.x, 0, C.z);

    if (!b.geo.boundingSphere) {
      b.geo.boundingSphere = new Sphere(new Vector3(0, 3.4, 0), U ? 5 : 5.2);
    }

    scene.add(X);

    const j = {
      id: C.id,
      nexus: U,
      tier: C.tier,
      team: C.team,
      x: C.x,
      z: C.z,
      U: D,
      mesh: X,
      m: W,
      d: te,
      H: b.H,
      G: b,
      hp: C.max ? C.hp / C.max : 1,
      shown: C.max ? C.hp / C.max : 1,
      aseq: C.aseq,
      yaw: C.yaw || 0,
      aim: C.yaw || 0,
      atk: 9,
      hit: 9,
      age: Math.random() * 20,
      sh: C.flags & 512 ? 1 : 0,
      shPop: false,
      open: !(C.flags & 512),
      puff: Math.random(),
      chim: 0,
      dead: -1,
      miss: 0,
      pA: 0,
      pB: 0,
      step: 0,
      seed: (C.id * 7.31) % 6,
    };

    j.pA = j.hp < 0.66 ? 1 : 0;
    j.pB = j.hp < 0.36 ? 1 : 0;
    buildings.set(C.id, j);
    return j;
  }

  function removeBuilding(C) {
    scene.remove(C.mesh);
    C.m.dispose();
    C.d.dispose();
    buildings.delete(C.id);
  }

  function collapse(C) {
    if (!(C.dead >= 0)) {
      C.dead = 0;
      C.shPop = C.sh > 0;
      C.open = true;
      C.mesh.frustumCulled = false;
    }
  }

  function animateTurret(C, U) {
    const { uP: b, uB: D, uBend: W, uPow: X } = C.U;
    const j = b.value;
    const _ = timeUniform.value;
    const Ee = C.H;
    const oe = C.dead;
    const Me = still ? 0 : 1;
    const Ce = 1 - C.shown;
    const Ue = C.atk;
    const qe = Ue < 0.35 ? Math.sin((Ue / 0.35) * Math.PI) : 0;
    const ct = C.hit < 0.4 ? Math.sin(C.hit * 38) * (1 - C.hit / 0.4) * 0.02 : 0;
    let fe = 1 + qe * 0.018 + ct;
    const Ye = Ee - 1.5;
    const Xe = Me * Math.sin(_ * 2.1 + C.seed) * 0.015;
    compose(j[TURRET_PART.turret], 0, Ye + Xe, 0, 0, C.yaw);

    compose(
      j[TURRET_PART.arm],
      0,
      0.56,
      1.42 -
        (Ue < 0.35 ? Math.sin(Math.min(1, Ue / 0.09) * 1.57) * (1 - smoothstep(0.09, 0.35, Ue)) * 0.34 : 0),
      oe >= 0 ? 0.5 : 0.1,
      0,
      0,
    );

    j[TURRET_PART.arm].premultiply(j[TURRET_PART.turret]);
    const Be = oe >= 0 ? easeOutBack(clamp((oe - 0.12) / 0.4)) * Math.PI : 0;
    const xe = -0.16 * smoothstep(0.35, 0.9, Ce) + (Ce > 0.5 ? Me * Math.sin(_ * 1.7 + C.seed) * 0.018 : 0);

    compose(
      j[TURRET_PART.sign],
      0,
      Ee + 0.08 - 0.08 * smoothstep(0.35, 0.9, Ce),
      1.17,
      -0.55 + Be,
      0,
      oe >= 0 ? xe * (1 - smoothstep(0, 0.3, oe)) : xe,
    );

    compose(j[TURRET_PART.plA], -0.33, 3.3, 0.965, 0, 0, 0, easeOutBack(C.pA) * 1.15);
    compose(j[TURRET_PART.plB], 0.2, Ee + 0.56, 0.36, -0.62, 0.4, 0, easeOutBack(C.pB) * 1.1);
    compose(j[TURRET_PART.board], 0, 0.1, 0.15, 0, 0, 0, 0);
    compose(j[TURRET_PART.plot], 0, 0, 0);
    compose(j[TURRET_PART.bag], 0, 0, 0, 0, 0, 0, 0);
    compose(j[TURRET_PART.legL], 0, 0, 0, 0, 0, 0, 0);
    compose(j[TURRET_PART.legR], 0, 0, 0, 0, 0, 0, 0);

    X.value =
      oe >= 0
        ? 1
        : (1 + qe * 0.9) *
          (Ce > 0.7 && !still ? (Math.sin(_ * 23 + Math.sin(_ * 7) * 4) > -0.6 ? 1 : 0.35) : 1);

    W.value.set(0, 0);

    if (oe < 0) {
      compose(D.value, 0, 0, 0, 0, 0, 0, 1 / Math.sqrt(fe), fe, 1 / Math.sqrt(fe));
      return;
    }

    const de = C.team ? 1 : -1;
    const me = easeOutBack(clamp((oe - 0.42) / 0.32));
    const Pe = oe < 0.42 ? Math.sin((oe / 0.42) * Math.PI) : 0;
    const Ze = clamp((oe - 0.85) / 1.35);
    const Fe = Ze * Ze * (0.6 + 0.4 * Ze);
    const P = Math.max(0, oe - 0.8) * 15;
    const ie = oe > 0.8 ? 1 : 0;
    const he = smoothstep(2.15, 2.6, oe);
    const le = 1.75 * me;
    const De = ie * Math.abs(Math.sin(P)) * 0.2 + Math.sin(clamp((oe - 2.05) / 0.55) * Math.PI) * 1.8;
    const Re = de * Fe * 6.2;
    const Ve = -Fe * 3.4;
    const et = 1 - he;

    fe =
      1 -
      Pe * 0.13 +
      (oe > 0.42 && oe < 0.8 ? Math.sin(((oe - 0.42) / 0.38) * Math.PI) * 0.1 : 0) +
      ie * Math.sin(P * 2) * 0.025;

    compose(
      D.value,
      Re,
      (le + De) * (1 - he * 0.3),
      Ve,
      -0.13 * me,
      he * 5 * de,
      ie * Math.sin(P) * 0.075 - de * ie * 0.06,
      et / Math.sqrt(fe),
      et * fe,
      et / Math.sqrt(fe),
    );

    W.value.set(ie * -de * (1 + Math.sin(P + 1) * 0.9) * 0.8, ie * 0.5);

    for (const [ze, Oe] of [
      [TURRET_PART.legL, -1],
      [TURRET_PART.legR, 1],
    ]) {
      compose(
        j[ze],
        Oe * 0.42 - de * 0.1,
        0.28,
        0.72,
        ie * Math.sin(P + (Oe > 0 ? Math.PI : 0)) * 0.8,
        de * 1.15 * ie,
        0,
        1.25,
        1.42 * me,
        1.25,
      );
    }

    compose(
      j[TURRET_PART.bag],
      -de * 1,
      0.25,
      0.95,
      0,
      0,
      ie * Math.sin(P * 0.5) * 0.15,
      easeOutBack(clamp((oe - 0.5) / 0.3)),
    );

    compose(
      j[TURRET_PART.board],
      0,
      0.1,
      0.15,
      0,
      0,
      0,
      easeOutBack(clamp((oe - 1.25) / 0.35)) * (1 - smoothstep(6.5, 7, oe)),
    );

    const $e = 1 - smoothstep(6.7, 7.2, oe);
    compose(j[TURRET_PART.plot], 0, 0, 0, 0, 0, 0, $e, 1, $e);
    const L = Math.floor(P / Math.PI);

    if (ie && L !== C.step && oe < 2.2) {
      C.step = L;
      smoke.put(C.x + Re - de * 0.3, 0.2, C.z + Ve, {
        r: 0.34,
        d: 0.7,
        vy: 0.5,
        vx: -de * 0.8,
      });
    }

    if (oe - U < 0.42 && oe >= 0.42) {
      for (let ze = 0; ze < 12; ze++) {
        const Oe = (ze / 12) * TAU;
        smoke.put(C.x + Math.sin(Oe) * 0.95, 0.2, C.z + Math.cos(Oe) * 0.95, {
          vx: Math.sin(Oe) * 2.6,
          vz: Math.cos(Oe) * 2.6,
          vy: 0.5,
          r: 0.36,
          d: 0.8,
          g: 2.5,
        });
      }
    }

    if (oe - U < 2.5 && oe >= 2.5) {
      for (let ze = 0; ze < 9; ze++) {
        const Oe = (ze / 9) * TAU;
        smoke.put(C.x + Re, 2.4, C.z + Ve, {
          vx: Math.cos(Oe) * 2.2,
          vy: 0.3 + Math.sin(Oe) * 2.2,
          vz: 0.6,
          r: 0.42,
          d: 0.75,
          g: 2,
          c: ze % 3 ? "#fff2d6" : C.team ? "#ff9a86" : "#8fc0ff",
        });
      }
    }

    if (oe > 7.2) {
      removeBuilding(C);
    }
  }

  function animateNexus(C, U) {
    const { uP: b, uB: D, uBend: W, uPow: te } = C.U;
    const X = b.value;
    const j = timeUniform.value;
    const _ = C.dead;
    const Ee = still ? 0 : 1;
    const oe = 1 - C.shown;
    const { hx: Me, zf: Ce } = C.G;
    const Ue = C.hit < 0.4 ? Math.sin(C.hit * 36) * (1 - C.hit / 0.4) * 0.013 : 0;
    const He = 1 + Ue;
    const qe = _ >= 0 ? easeOutBack(clamp((_ - 0.15) / 0.5)) * Math.PI : 0;
    const ct = -0.1 * smoothstep(0.35, 0.9, oe) * (_ >= 0 ? 1 - smoothstep(0, 0.3, _) : 1);
    const fe = _ < 0 ? 0 : smoothstep(0.6, 0.95, _) * (1 - smoothstep(2.3, 2.9, _));

    compose(
      X[NEXUS_PART.sign],
      0,
      0.82 + Math.sin(clamp((_ - 0.15) / 0.5) * Math.PI) * 0.75 + fe * 0.75,
      2.02 + fe * 0.85,
      -0.72 + qe,
      0,
      ct,
    );

    compose(X[NEXUS_PART.plot], 0, 0, 0);
    compose(X[NEXUS_PART.plA], Me + 0.81, 2.72, Ce + 0.06, 0, 0, 0.1, easeOutBack(C.pA) * 1.05);
    compose(X[NEXUS_PART.plB], -2, 3.32, -0.2, -Math.PI / 2 + 0.1, 0, 0, easeOutBack(C.pB) * 1.5);

    compose(
      X[NEXUS_PART.spin],
      Me,
      4.42,
      -0.55,
      0,
      Ee * j * 0.7,
      Ee * Math.sin(j * 0.6) * 0.2,
      1 + 0.06 * Ee * Math.sin(j * 2.2),
    );

    for (const P of [NEXUS_PART.glasses, NEXUS_PART.ring, NEXUS_PART.sol]) {
      compose(X[P], 0, 0, 0, 0, 0, 0, 0);
    }

    W.value.set(0, 0);

    te.value =
      _ >= 0 ? 0.75 : oe > 0.6 && !still ? (Math.sin(j * 19 + Math.sin(j * 5) * 5) > -0.7 ? 1 : 0.4) : 1;

    if (Ee && _ < 3.4 && ((C.chim -= U), C.chim <= 0)) {
      C.chim = _ >= 0 ? 0.17 : 0.5;
      const P = D.value.elements;
      const ie = Math.hypot(P[0], P[1], P[2]);
      const he = Math.random() < 0.5;
      const chimneys = C.G.chimneys;
      if (chimneys) {
        tmpVec.set(...chimneys[he ? 1 : 0]).applyMatrix4(D.value);
      } else {
        tmpVec.set(he ? -1.02 : -1.06, he ? 5.65 : 5, he ? 0.62 : 0.08).applyMatrix4(D.value);
      }
      smoke.put(C.x + tmpVec.x, tmpVec.y, C.z + tmpVec.z, {
        r: (_ >= 0 ? 0.36 : 0.27) * ie,
        d: 2.3,
        vy: 0.85,
        vx: 0.4,
        vz: -0.15,
        g: 0.1,
        c: "#ece0cd",
      });
    }

    if (_ < 0) {
      compose(D.value, 0, 0, 0, 0, 0, 0, 1 / Math.sqrt(He), He, 1 / Math.sqrt(He));
      return;
    }

    const Ye = easeOutBack(clamp((_ - 0.75) / 0.45));
    const Xe = clamp((_ - 1.65) / 2.5);
    const se = Xe * Xe * (1.7 - 0.7 * Xe);
    const Be = C.team ? 1 : -1;
    const xe = smoothstep(3.55, 4.15, _);
    const de = 1 - se * 0.25 - xe * 0.75;
    const me = smoothstep(0.8, 1.2, _);
    const Pe = _ > 0.75 && _ < 1.35 ? Math.sin(((_ - 0.75) / 0.6) * Math.PI) : 0;
    const Ze = clamp((_ - 0.3) / 0.42);

    const Fe =
      1 + Pe * 0.06 + Ue - (_ > 0.72 && _ < 0.95 ? Math.sin(((_ - 0.72) / 0.23) * Math.PI) * 0.05 : 0);

    compose(
      X[NEXUS_PART.glasses],
      Me,
      2 + (1 - Ze * Ze) * 5,
      Ce + 0.16,
      0,
      0,
      (1 - Ze) * 0.5,
      _ > 0.28 ? 1.08 : 0,
    );

    compose(X[NEXUS_PART.ring], 0, 0.12, 0, 0, _ * 0.25, 0, Ye, Ye, Ye);
    compose(X[NEXUS_PART.sol], -1.75, 0.13, 1.2, -0.08, _ * 0.8, 0.14, easeOutBack(clamp((_ - 1.05) / 0.4)));

    compose(
      D.value,
      Be * se * 3.2,
      me * (0.26 + Math.sin(_ * 4.6) * 0.09) + Pe * 0.7,
      -se * 11,
      Math.sin(_ * 3.7) * 0.035 * me,
      -Be * se * 0.35,
      Math.sin(_ * 4.4) * 0.07 * me,
      de / Math.sqrt(Fe),
      de * Fe,
      de / Math.sqrt(Fe),
    );

    if (_ - U < 0.3 && _ >= 0.3) {
      debris.burst(C.x + Me, 3.6, C.z, 30);
    }

    if (_ - U < 1.2 && _ >= 1.2) {
      debris.burst(C.x - 1, 3.8, C.z, 24);
    }

    if (_ - U < 0.75 && _ >= 0.75) {
      for (let P = 0; P < 18; P++) {
        const ie = (P / 18) * TAU;
        smoke.put(C.x + Math.sin(ie) * 2.9, 0.2, C.z + Math.cos(ie) * 2.9, {
          vx: Math.sin(ie) * 2.4,
          vz: Math.cos(ie) * 2.4,
          vy: 0.5,
          r: 0.42,
          d: 0.9,
          g: 2.4,
        });
      }
    }

    if (_ > 1.6 && _ < 3.8 && ((C.puff -= U), C.puff <= 0)) {
      C.puff = 0.07;
      const P = Math.random() * 6;
      smoke.put(C.x + Be * se * 3.2 + Math.cos(P) * 2 * de, 0.2, C.z - se * 11 + 2.6 * de, {
        r: 0.34 * de,
        d: 0.8,
        vy: 0.3,
        vz: 1.2,
        c: "#c9d6d2",
      });
    }

    if (_ > 4.2) {
      compose(D.value, 0, 0, 0, 0, 0, 0, 0);
    }
  }

  return {
    update(C, U) {
      C = Math.min(C, 0.1);
      timeUniform.value += C;
      const b = new Set();

      for (const D of U) {
        if (D.kind !== "t" && D.kind !== "n") {
          continue;
        }
        b.add(D.id);
        let W = buildings.get(D.id);
        if (W && W.dead > 1.5 && D.hp > 0) {
          removeBuilding(W);
          W = null;
        }
        if (!W) {
          if (D.hp <= 0) {
            continue;
          }
          W = createBuilding(D);
        }
        if (W.dead >= 0) {
          continue;
        }
        if (D.hp <= 0) {
          collapse(W);
          continue;
        }
        W.miss = 0;
        W.x = D.x;
        W.z = D.z;
        W.mesh.position.set(D.x, 0, D.z);
        const te = D.max ? clamp(D.hp / D.max) : 1;
        if (te < W.hp - 0.012 && W.hit > 0.9) {
          W.hit = 0;
        }
        W.hp = te;
        W.aim = D.yaw || 0;
        if (D.aseq !== W.aseq) {
          W.aseq = D.aseq;
          W.atk = 0;
        }
        const X = !(D.flags & 512);
        if (X && !W.open) {
          W.shPop = true;
        }
        if (!X && W.open) {
          W.shPop = false;
        }
        W.open = X;
      }

      for (const D of [...buildings.values()]) {
        if (D.dead < 0 && U.length && !b.has(D.id) && (D.miss += C) > 0.3) {
          collapse(D);
        }
        if (D.dead >= 0) {
          D.dead += C;
        }
        D.atk += C;
        D.hit += C;
        D.age += C;
        D.shown += (D.hp - D.shown) * Math.min(1, C * 5);
        D.yaw = lerpAngle(D.yaw, D.aim, Math.min(1, C * 14));
        D.sh = clamp(D.sh + (D.open ? -C * 2.4 : C * 1.6));
        if (D.sh === 0) {
          D.shPop = false;
        }
        D.pA = clamp(D.pA + (D.shown < 0.66 ? C : -C) * 3);
        D.pB = clamp(D.pB + (D.shown < 0.36 ? C : -C) * 3);
        D.U.uFlash.value = D.hit < 0.14 ? (1 - D.hit / 0.14) * 0.3 : 0;
        D.U.uLit.value =
          D.dead >= 0
            ? D.nexus
              ? 0.12
              : 0.72
            : (0.42 + 0.3 * Math.min(1, D.age / 90)) * (0.12 + 0.88 * smoothstep(0, 0.85, D.shown));
        if (D.dead < 0 && D.shown < 0.5 && !still && ((D.puff -= C), D.puff <= 0)) {
          D.puff = 0.25 + D.shown * 1.4;
          const W = Math.random() * TAU;
          const te = D.nexus ? 1.3 : 0.8;
          smoke.put(D.x + Math.sin(W) * te, D.nexus ? 2.9 : D.H + 0.1, D.z + Math.cos(W) * te * 0.7, {
            r: D.nexus ? 0.3 : 0.22,
            d: 1.5,
            vy: 1.3,
            vx: 0.4,
            c: D.shown < 0.25 ? "#a89e96" : "#d8d0c8",
          });
        }
        (D.nexus ? animateNexus : animateTurret)(D, C);
      }

      shieldDomes.update(buildings.values());
      smoke.update(C);
      debris.update(C);
    },
    event(C) {
      const U = buildings.get(C[1]);
      if (U) {
        if (C[0] === "die") {
          collapse(U);
        } else if (C[0] === "h" && C[4] && U.hit > 0.9) {
          U.hit = 0;
        }
      }
    },
    height: (C) => (C.kind === "t" ? (C.tier === 2 ? 7.95 : 7.05) : 6),
    dispose() {
      for (const C of [...buildings.values()]) {
        removeBuilding(C);
      }
      for (const C in geometryCache) {
        geometryCache[C].geo.dispose();
      }
      smoke.dispose();
      debris.dispose();
      shieldDomes.dispose();
      signAtlas.dispose();
    },
  };
}
