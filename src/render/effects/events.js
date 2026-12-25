import { HALF_PI, TAU } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { cachedColor } from "./math.js";
import { EFFECT_SOUNDS } from "../../audio/recipes.js";
import { AUGMENT_LEVELS } from "../../data/augments/index.js";
import { STATE } from "../actors/state-flags.js";
import { CREAM, EVIL_RED } from "./palette.js";

export function installEvents(fx) {
  const {
    styles,
    sound,
    playAt,
    nearness,
    abilityShape,
    emitParticle,
    DUST_COLOR,
    SHADOW_COLOR,
    jitter,
    dustPuff,
    sparks,
    addGroundMark,
    addShockRing,
    addScorch,
    addPillar,
    shout,
    scribble,
    addNumber,
    trackedUnits,
    UNIT_HEIGHT,
    whoAmI,
  } = fx;

  const write4 = (I, K, Y, T, q, we) => {
    I[K] = Y;
    I[K + 1] = T;
    I[K + 2] = q;
    I[K + 3] = we;
  };

  const HIT_WORDS = ["PAT", "KÜT", "TOK", "ŞAK"];
  const CRIT_WORDS = ["GÜM", "BAM", "ÇAT", "DAN"];
  const pickOne = (I) => I[Math.floor(Math.random() * I.length)];

  const coinBurst = (I, K, Y, T) => {
    for (let q = 0; q < T; q++) {
      const we = Math.random() * TAU;
      emitParticle(
        6,
        I,
        K,
        Y,
        Math.cos(we) * 1.6,
        3.4 + Math.random() * 1.6,
        Math.sin(we) * 1.6,
        0.13,
        0.7,
        "#ffd23e",
        {
          gr: 11,
          drag: 0.5,
          vr: 0,
        },
      );
    }
  };

  const TRANSFORMED = 16384;
  const hitSound = ({ champ, flags, fx2 }) => {
    const form = `h_${champ}2`;
    return flags & TRANSFORMED && sound.has(form)
      ? form
      : champ === "mehmet" && fx2 & STATE.rebar
        ? "h_rebar"
        : `h_${champ}`;
  };
  const castSound = ({ champ, flags }, key) =>
    [flags & TRANSFORMED && `${champ}2_${key}`, `${champ}_${key}`].find((name) => name && sound.has(name));

  function handleEvents(I, K) {
    if (K) {
      for (const ne of K) {
        if (ne.me) {
          fx.lastMe = [ne.id, ne.slot];
          fx.l = ne.team;
        }
        const Ie = trackedUnits.get(ne.id);
        if (Ie) {
          Ie.champ = ne.champ;
          Ie.slot = ne.slot;
        }
      }
    }

    const [Y, ...T] = I;
    const [q, we] = whoAmI();
    const Ge = (ne) => trackedUnits.get(ne);

    if (Y === "h") {
      const [ne, Ie, how, ke] = T;
      const Se = how & 1;
      const ce = Ge(ne);
      if (!ce) {
        return;
      }
      const pe = Ge(ke);
      const at = UNIT_HEIGHT[ce.kind] || 2;
      const Ct = !!q && ke === q;
      const be = !!q && ne === q;
      const yt = ce.kind === "c" && pe?.kind === "c";
      const AA = Ie > (ce.max || 600) * 0.12;
      let nt = 0;
      let hA = 0;
      if (pe) {
        nt = pe.x - ce.x;
        hA = pe.z - ce.z;
        const GA = Math.hypot(nt, hA) || 1;
        nt /= GA;
        hA /= GA;
      }
      const Ht =
        {
          n: 2.4,
          t: 1.1,
          b: 1.1,
        }[ce.kind] || 0.35;
      const UA = ce.x + nt * Ht;
      const vt = ce.z + hA * Ht;
      const Ri =
        (ce.y || 0) +
        ({
          t: 1.6,
          n: 1.6,
          b: 3.4,
        }[ce.kind] || at * 0.6);
      if (Ct || be) {
        addNumber(
          ne,
          Ie,
          be ? "me" : Se ? "crit" : "hit",
          ce.x,
          (ce.y || 0) + (ce.kind === "t" ? 4 : at) + 0.25,
          ce.z,
        );
      }
      if (ce.kind === "m" && !Ct) {
        if (Math.random() < 0.5) {
          sparks(1, UA, Ri, vt, 2, "#ffe2ad", 2, 0.07, 0.18);
        }
        playAt("tick", UA, vt, 0.3);
        return;
      }
      sparks(1, UA, Ri, vt, AA ? 7 : 4, Se ? "#ffd23e" : "#fff0d0", AA ? 4 : 2.8, AA ? 0.15 : 0.1, 0.24);
      if (Ie < 12) {
        playAt("tick", UA, vt, 0.4);
        return;
      }
      if (ce.kind === "c" || Ct) {
        scribble(UA, Ri, vt + 0.3, (ce.kind === "m" ? 0.8 : 1.1) * (AA || Se ? 1.45 : 1));
      }
      const loud = be ? 1 : Ct ? 0.95 : 0.55;
      if (pe?.kind === "c" && !(how & 6)) {
        // a basic attack sounds like the hands that threw it
        playAt(hitSound(pe), UA, vt, loud);
        if (Se) {
          playAt("crit", UA, vt, loud * 0.55);
        }
      } else {
        playAt(how & 4 ? "hit" : AA ? "burst" : how & 2 ? "spell" : "hit", UA, vt, loud * 0.85);
      }
      if (be) {
        playAt("ouch", UA, vt, AA ? 0.9 : 0.5);
      }
      if (AA && (be || Ct)) {
        fx.shake = Math.max(fx.shake, 0.16);
      }
      if ((yt || (Ct && ce.kind !== "m")) && (Se || AA) && fx.now - fx.lastWordAt > 0.3) {
        fx.lastWordAt = fx.now;
        shout(
          pickOne(Se || Ie > (ce.max || 600) * 0.25 ? CRIT_WORDS : HIT_WORDS),
          UA + jitter() * 0.7,
          Ri + 3,
          vt + 0.1,
          Ct || be ? 1.15 : 0.9,
          0.15,
        );
      }
    } else if (Y === "cast") {
      const ne = Ge(T[0]);
      if (!ne) {
        return;
      }
      const Ie = TEAM_COLORS[ne.team] || CREAM;
      const Se = T[1];
      const ke = abilityShape(ne.champ, Se);
      const own = castSound(ne, Se);
      if (own) {
        playAt(own, ne.x, ne.z, Se === "r" ? 1.15 : 1);
      }
      if (Se === "r") {
        playAt("star", ne.x, ne.z, own ? 0.35 : 1);
        addShockRing(ne.x, ne.z, 2.6, Ie, 0.55);
        addPillar(ne.x, ne.z, 0.9, 4.5, Ie, 0.6);
        sparks(2, ne.x, 1.4, ne.z, 7, "#ffd23e", 4, 0.15, 0.5, {
          gr: 7,
        });
      } else {
        if (!own) {
          playAt(ke || "dash", ne.x, ne.z, 0.8);
        }
        addGroundMark({
          kind: 2,
          x: ne.x,
          z: ne.z,
          r: 1.35,
          c: cachedColor(CREAM),
          d: 0.32,
          a: 0.7,
        });
      }
      if (ke === "shield") {
        addPillar(ne.x, ne.z, 1, 2.8, Ie, 0.5);
      }
      if (ke === "up") {
        for (let ce = 0; ce < 6; ce++) {
          emitParticle(
            1,
            ne.x + jitter() * 1.2,
            0.3,
            ne.z + jitter() * 1.2,
            0,
            3 + Math.random() * 2,
            0,
            0.12,
            0.5,
            "#ffd23e",
            {
              drag: 1,
            },
          );
        }
      }
      if (ke === "hide") {
        for (let ce = 0; ce < 8; ce++) {
          emitParticle(
            0,
            ne.x + jitter(),
            0.5 + Math.random() * 1.4,
            ne.z + jitter(),
            jitter() * 2,
            0.6,
            jitter() * 2,
            0.3,
            0.6,
            "#8d86a8",
            {
              a: 0.5,
              grow: 2,
            },
          );
        }
      }
    } else if (Y === "cone") {
      const ne = Ge(T[0]);
      if (!ne) {
        return;
      }
      const [Ie, Se, ke, ce, pe] = T;
      addGroundMark({
        kind: 1,
        id: Ie,
        x: ne.x,
        z: ne.z,
        r: ke,
        yaw: Se,
        half: ce,
        c: cachedColor(pe ? "#ffd9a0" : "#fff0d8"),
        tc: cachedColor(TEAM_COLORS[ne.team] || CREAM),
        d: pe ? 0.55 : 0.4,
        dir: Math.random() > 0.5 ? 1 : -1,
      });
      playAt("cone", ne.x, ne.z, pe ? 0.7 : 0.35);
      for (let at = 0; at < (pe ? 12 : 7); at++) {
        const Ct = Se + jitter() * 2 * ce;
        const be = ke * (0.35 + Math.random() * 0.3);
        const yt = 2.5 + Math.random() * 3;
        emitParticle(
          0,
          ne.x + Math.sin(Ct) * be,
          0.25,
          ne.z + Math.cos(Ct) * be,
          Math.sin(Ct) * yt,
          0.8,
          Math.cos(Ct) * yt,
          0.18,
          0.4,
          DUST_COLOR,
          {
            a: 0.5,
            grow: 2,
          },
        );
      }
      if (pe) {
        fx.shake = Math.max(fx.shake, 0.22 * nearness(ne.x, ne.z));
        shout("ŞAAAK", ne.x + Math.sin(Se) * ke * 0.85, 2.2, ne.z + Math.cos(Se) * ke * 0.85, 1.3);
      }
    } else if (Y === "fx") {
      playEffect(...T);
    } else if (Y === "die") {
      const ne = Ge(T[0]);
      if (!ne) {
        return;
      }
      const [Ie, Se, ke] = T;
      if (ne.kind === "c" || ne.kind === "j") {
        sparks(2, Se, 1.6, ke, 6, "#ffd23e", 3.4, 0.16, 0.55, {
          gr: 6,
        });
        scribble(Se, 1.7, ke, 2.1);
        playAt("crit", Se, ke, 1);
        if (Ie === q) {
          fx.shake = Math.max(fx.shake, 0.4);
        }
      } else if (ne.kind === "m") {
        sparks(0, Se, 0.5, ke, 3, DUST_COLOR, 1.4, 0.16, 0.35, {
          a: 0.5,
          grow: 2,
        });
      } else if (ne.kind === "b") {
        fx.shake = Math.max(fx.shake, 0.5);
        addShockRing(Se, ke, 7, "#ffd23e", 0.9);
        sparks(2, Se, 4, ke, 16, "#ffd23e", 7, 0.24, 0.9, {
          gr: 7,
        });
      }
      trackedUnits.delete(Ie);
    } else if (Y === "born") {
      const ne = Ge(T[0]);
      if (ne) {
        addPillar(ne.x, ne.z, 0.8, 4, TEAM_COLORS[ne.team], 0.7);
      }
    } else if (Y === "lvl") {
      const ne = Ge(T[0]);
      if (!ne) {
        return;
      }
      addPillar(ne.x, ne.z, 0.95, 5, "#ffd23e", 0.9);
      addShockRing(ne.x, ne.z, 2, "#ffd23e", 0.6);
      for (let Ie = 0; Ie < 8; Ie++) {
        const Se = (Ie / 8) * TAU;
        emitParticle(
          2,
          ne.x + Math.cos(Se) * 0.7,
          0.5,
          ne.z + Math.sin(Se) * 0.7,
          Math.cos(Se) * 0.6,
          3 + Math.random(),
          Math.sin(Se) * 0.6,
          0.13,
          0.8,
          "#ffe27a",
          {
            drag: 1.4,
          },
        );
      }
      if (T[0] === q) {
        sound.play("level");
        shout("SEVİYE", ne.x, 3.4, ne.z, 1.1);
        if (AUGMENT_LEVELS.includes(T[1])) {
          sound.play("offer");
        }
      } else {
        playAt("level", ne.x, ne.z, 0.3);
      }
    } else if (Y === "gold") {
      const [ne, Ie, Se] = T;
      const ke = Ge(Ie);
      if (ne !== we) {
        return;
      }
      if (ke) {
        addNumber("g" + Ie, Se, "gold", ke.x, 1.5, ke.z);
        coinBurst(ke.x, 0.7, ke.z, Se > 40 ? 6 : 3);
      }
      sound.play("coin", 0.7);
    } else if (Y === "heal") {
      const ne = Ge(T[0]);
      if (!ne) {
        return;
      }
      if (T[0] === q && T[1] >= 5) {
        addNumber(T[0], T[1], "heal", ne.x, 3, ne.z);
      }
      if (T[1] > 20) {
        for (let Ie = 0; Ie < 4; Ie++) {
          emitParticle(
            5,
            ne.x + jitter() * 1.2,
            0.5 + Math.random(),
            ne.z + jitter(),
            0,
            1.6,
            0,
            0.12,
            0.8,
            "#8fe07a",
            {
              vr: 0,
              drag: 0.5,
            },
          );
        }
      }
    } else if (Y === "kill") {
      if (T[0] === we) {
        sound.play("kill");
      } else {
        sound.play("ally", T[1] === we ? 1.1 : 0.35);
      }
    } else if (Y === "tower") {
      sound.play("fall", 0.9);
    } else if (Y === "koca" || Y === "baron") {
      sound.play("baron", 0.9);
    } else if (Y === "buy") {
      if (T[0] === we) {
        sound.play("buy");
      }
    } else if (Y === "aug") {
      if (T[0] === we) {
        sound.play("augment");
      }
    } else if (Y === "no") {
      if (T[0] === we) {
        sound.play("error", 0.7);
      }
    } else if (Y === "isim") {
      // Bora bites and shouts the name of whoever he bit
      fx.showPanel("yell", T[2], T[0], T[1]);
      fx.shake = Math.max(fx.shake, 0.24 * nearness(T[0], T[1]));
    } else if (Y === "node") {
      fx.showPanel("node", T[1], 0, 0, T[0]);
      const ne = Ge(T[0]);
      if (ne) {
        playAt("ready", ne.x, ne.z, 0.6);
      }
    } else if (Y === "cheat") {
      fx.showPanel("cheat", T[1], 0, 0, T[0]);
      const ne = Ge(T[0]);
      if (ne) {
        playAt("ready", ne.x, ne.z, 0.8);
        addShockRing(ne.x, ne.z, 2.2, "#6cf07a", 0.5);
        addPillar(ne.x, ne.z, 0.9, 4.2, "#6cf07a", 0.5);
      }
    } else if (Y === "guard") {
      const ne = Ge(T[1]);
      if (ne) {
        shout(pickOne(["DUR!", "KART GÖSTER!", "YASAK!", "ÇIK DIŞARI!"]), ne.x, 3.6, ne.z, 1.15, 1.1);
        playAt("error", ne.x, ne.z, 0.8);
      }
    } else if (Y === "over") {
      sound.play((Ge(q)?.team ?? fx.l) === T[0] ? "victory" : "defeat");
    }
  }

  function playEffect(I, K, Y, T = 1.5, q = 0) {
    const we = String(I).replace(/!$/, "");
    const Ge = styles.fx[I] || styles.fx[we] || styles.zones[we] || {};
    const ne = Ge.color || "#ffe2ad";
    const Ie = /!$/.test(I) && !q && styles.zones[we]?.shape !== "slam";
    const Se = styles.fx[I]?.word;
    const ke = (...ce) => ce.includes(we);
    // an effect with a sound of its own keeps the shared one in the background
    const own = Ie ? null : EFFECT_SOUNDS[we];
    const quiet = (name, x, z, gain) => playAt(name, x, z, gain * (own ? 0.4 : 1));
    if (own) {
      playAt(own, K, Y, 1);
    }

    if (Se) {
      shout(Se, K, 2.7, Y, q ? 1.55 : 1, 1.2);
    }

    if (q) {
      fx.shake = Math.max(fx.shake, 0.34 * nearness(K, Y));
      quiet("boom", K, Y, 1.1);
      dustPuff(K, Y, 1.9);
      addScorch(K, Y, T * 0.95, SHADOW_COLOR, 1.6);
    }

    if (ke("isirik")) {
      for (const side of [-1, 1]) {
        for (let ce = 0; ce < 7; ce++) {
          const pe = (ce / 6 - 0.5) * 2.2;
          emitParticle(3, K + pe * 0.8, 1.5 + side * 1.1, Y, 0, side * -7, 0, 0.17, 0.2, "#fff4dc", {
            st: 0.8,
            vr: 0,
            r: HALF_PI,
            drag: 5,
          });
        }
      }
      sparks(3, K, 1.4, Y, 14, ne, 5.5, 0.12, 0.6, { gr: 10, st: 0.8 });
      addShockRing(K, Y, T, ne, 0.3);
      quiet("crit", K, Y, 1);
      return;
    }

    if (ke("flas")) {
      quiet("ready", K, Y, 1);
      addShockRing(K, Y, T * 1.4, "#ffffff", 0.3);
      addPillar(K, Y, T * 0.7, 5, "#dff6ff", 0.28);
      sparks(1, K, 1.3, Y, 18, "#ffffff", 9, 0.4, 0.22);
      fx.shake = Math.max(fx.shake, 0.18 * nearness(K, Y));
      return;
    }

    if (ke("turbo")) {
      quiet("dash", K, Y, 1);
      addShockRing(K, Y, 2.6, ne, 0.35);
      sparks(1, K, 0.5, Y, 16, "#ff9a3a", 7, 0.2, 0.4);
      dustPuff(K, Y, 1.2);
      return;
    }

    if (ke("gegir")) {
      quiet("boom", K, Y, 0.9);
      for (let ce = 0; ce < 18; ce++) {
        const pe = Math.random() * TAU;
        const at = 3 + Math.random() * 5;
        emitParticle(0, K, 1.3, Y, Math.cos(pe) * at, 0.4 + Math.random(), Math.sin(pe) * at, 0.36, 0.8, ne, {
          a: 0.7,
          grow: 2.6,
          drag: 3,
        });
      }
      addShockRing(K, Y, 4.4, ne, 0.5);
      return;
    }

    if (ke("puf", "duman", "sek", "patinajla", "tamam", "deploy")) {
      quiet("blink", K, Y, 0.7);
      for (let ce = 0; ce < 10; ce++) {
        const pe = Math.random() * TAU;
        const at = 1 + Math.random() * 1.6;
        emitParticle(
          0,
          K + Math.cos(pe) * 0.2,
          0.4 + Math.random() * 1.5,
          Y + Math.sin(pe) * 0.2,
          Math.cos(pe) * at,
          0.5 + Math.random(),
          Math.sin(pe) * at,
          0.26 + Math.random() * 0.16,
          0.5 + Math.random() * 0.25,
          ne,
          {
            a: 0.8,
            grow: 1.9,
            drag: 3,
          },
        );
      }
      addShockRing(K, Y, T, ne, 0.35);
      return;
    }

    if (ke("sifa", "caylar", "tut", "nazar")) {
      quiet(we === "nazar" ? "shield" : "heal", K, Y, 0.8);
      addPillar(K, Y, T * 0.6, 3.4, ne, 0.8);
      addShockRing(K, Y, T, ne);
      for (let ce = 0; ce < 7; ce++) {
        emitParticle(
          we === "nazar" ? 1 : 5,
          K + jitter() * 1.6,
          0.3 + Math.random(),
          Y + jitter() * 1.4,
          0,
          1.5 + Math.random() * 1.4,
          0,
          0.13,
          0.9,
          ne,
          {
            vr: 0,
            drag: 0.6,
          },
        );
      }
      return;
    }

    if (ke("kolonya", "su", "tepsi", "kola") || styles.zones[we]?.shape === "puddle") {
      if (!Ie) {
        quiet("splash", K, Y, 0.8);
        addShockRing(K, Y, T, ne);
        addScorch(K, Y, T * 0.9, cachedColor(ne), 1.3);
      }
      sparks(4, K, 0.5, Y, Ie ? 3 : 14, ne, Ie ? 2 : 4.5, 0.1, 0.5, {
        gr: 9,
      });
      return;
    }

    if (ke("elektrik")) {
      quiet("zap", K, Y, 0.6);
      sparks(1, K, 1.2, Y, 12, ne, 6, 0.16, 0.3);
      addShockRing(K, Y, T, ne, 0.25);
      return;
    }

    if (ke("kart")) {
      quiet("error", K, Y, 1.2);
      quiet("crit", K, Y, 1);
      emitParticle(3, K, 2.6, Y, 0, 1.5, 0, 0.5, 1, EVIL_RED, {
        st: -0.35,
        vr: 0,
        r: HALF_PI,
        drag: 2,
      });
      addShockRing(K, Y, T, ne, 0.4);
      return;
    }

    if (ke("icra")) {
      coinBurst(K, 1.4, Y, 5);
      quiet("coin", K, Y, 0.7);
      return;
    }

    if (ke("zil")) {
      quiet("arrive", K, Y, 1);
      quiet("ready", K, Y, 1);
    }

    if (Ie) {
      addShockRing(K, Y, T, ne, 0.32);
      if (Math.random() < 0.6) {
        dustPuff(K + jitter() * T, Y + jitter() * T, 0.3);
      }
      quiet("tick", K, Y, 0.5);
      return;
    }

    addShockRing(K, Y, T, ne, q ? 0.65 : 0.48);

    if (!q) {
      quiet(we === "inis" ? "land" : "burst", K, Y, 0.8);
      dustPuff(K, Y, Math.min(1.4, T * 0.4));
    }

    sparks(3, K, 0.5, Y, q ? 16 : 8, ne, q ? 6.5 : 4.2, q ? 0.13 : 0.09, 0.7, {
      gr: 10,
      st: 0.7,
    });

    if (q) {
      sparks(1, K, 0.8, Y, 14, ne, 7, 0.22, 0.4);
    }
  }

  const SOUND_COOLDOWNS = {
    step: 0.3,
    pat: 0.7,
    snore: 0.7,
    creak: 0.8,
    opera: 0.8,
    sink: 0.6,
  };

  Object.assign(fx, {
    write4,
    handleEvents,
    playEffect,
    SOUND_COOLDOWNS,
  });
}
