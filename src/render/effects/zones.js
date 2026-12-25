import { TAU, clamp, smoothstep } from "../../core/math.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { GROUND_PROPS } from "./ground-props.js";
import { cachedColor } from "./math.js";
import { WHITE } from "./palette.js";

export function installZones(fx) {
  const {
    still,
    styles,
    tmpVec,
    tmpQuat,
    tmpEuler,
    tmpScale,
    tmpMatrix,
    tmpA,
    tmpP,
    tmpC,
    tmpB,
    set4,
    setColor4,
    flatMatrix,
    standingMatrix,
    playAt,
    groundLayer,
    pillarLayer,
    emitParticle,
    jitter,
    dustPuff,
    sparks,
    addShockRing,
    modelPool,
    placeModel,
  } = fx;

  const zoneStates = new Map();

  const ZONE_KIND = {
    ring: 0,
    scribble: 1,
    spin: 2,
    puddle: 3,
    slam: 4,
    rain: 0,
    wall: 0,
  };

  const drawGroundProp = (I, K, Y, T, q, we, Ge = 0, ne = we, Ie = WHITE) => {
    const Se = modelPool("p:" + I, GROUND_PROPS[I]);
    if (!(Se.m.count >= Se.cap)) {
      tmpMatrix.compose(
        tmpVec.set(K, Y, T),
        tmpQuat.setFromEuler(tmpEuler.set(Ge, q, 0)),
        tmpScale.set(we, ne, we),
      );
      placeModel(Se, cachedColor(Ie));
    }
  };

  // a hanging tube between two people, with drops running through it
  const TUBE_PIECES = 13;
  const drawTube = (zone, visible) => {
    const dx = Math.sin(zone.yaw) * zone.r;
    const dz = Math.cos(zone.yaw) * zone.r;
    const sag = 0.75 * clamp(1.25 - zone.r / 5, 0.15, 1);
    const point = (k) => [
      zone.x + dx * (k * 2 - 1),
      1.75 - Math.sin(k * Math.PI) * sag + Math.sin(k * 9 + fx.now * 5) * 0.035,
      zone.z + dz * (k * 2 - 1),
    ];
    const pieces = modelPool("p:hortum", GROUND_PROPS.hortum, 64);
    const drops = modelPool("p:damlacik", GROUND_PROPS.damlacik, 32);
    for (let i = 0; i < TUBE_PIECES && pieces.m.count < pieces.cap; i++) {
      const a = point(i / TUBE_PIECES);
      const b = point((i + 1) / TUBE_PIECES);
      const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
      tmpMatrix.compose(
        tmpVec.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
        tmpQuat.setFromEuler(tmpEuler.set(-Math.atan2(b[1] - a[1], flat), zone.yaw, 0)),
        tmpScale.set(visible, visible, Math.hypot(flat, b[1] - a[1]) * 1.08),
      );
      placeModel(pieces, cachedColor(WHITE));
    }
    for (let i = 0; i < 5 && drops.m.count < drops.cap; i++) {
      const [x, y, z] = point((fx.now * 0.9 + i / 5) % 1);
      tmpMatrix.makeScale(visible, visible, visible).setPosition(x, y, z);
      placeModel(drops, cachedColor(WHITE));
    }
  };

  function updateZones(I, K) {
    for (const [Y, T, q, we, Ge, ne, Ie, Se] of K) {
      let ke = zoneStates.get(Y);
      if (!ke) {
        ke = {
          x: we,
          z: Ge,
          born: fx.now,
          seed: Math.random() * 9,
          g: 0,
          tg: 0,
          gAt: fx.now,
          rate: 0,
          k: T,
        };
        zoneStates.set(Y, ke);
        playAt(T === "koca" ? "creak" : "zone", we, Ge, T === "koca" ? 1.2 : 0.5);
      }
      const ce = 1 - Math.exp(-20 * I);
      ke.x += (we - ke.x) * ce;
      ke.z += (Ge - ke.z) * ce;
      ke.r = ne;
      ke.team = q;
      ke.yaw = Se || 0;
      if (Ie !== ke.tg) {
        ke.rate = Math.max(0, (Ie - ke.tg) / Math.max(0.02, fx.now - ke.gAt));
        ke.tg = Ie;
        ke.gAt = fx.now;
      }
      ke.g = Math.max(ke.g, Math.min(Ie >= 1 ? 1 : 0.995, Ie + ke.rate * Math.min(0.08, fx.now - ke.gAt)));
      ke.seen = fx.now;
      ke.out = 0;
    }

    for (const [Y, T] of zoneStates) {
      if (T.seen !== fx.now && ((T.out += I / 0.22), T.out >= 1)) {
        zoneStates.delete(Y);
        continue;
      }
      const q = styles.zones[T.k] || {
        shape: "ring",
        color: "#ffe2ad",
      };
      const we = cachedColor(TEAM_COLORS[T.team] || TEAM_COLORS[2]);
      const Ge = cachedColor(q.color);
      const ne = fx.now - T.born;
      const Ie = (1 - T.out) * smoothstep(0, 0.1, ne + 0.02);
      const Se = T.g >= 1;
      const ke = T.r < 1.3;
      if (q.shape === "wall") {
        const ce = Math.max(3, Math.round((T.r * 2) / 0.72));
        const pe = smoothstep(0, 0.25, ne) * (1 - T.out);
        for (let at = 0; at < ce; at++) {
          const Ct = (at / (ce - 1)) * 2 - 1;
          const be = clamp(ne * 6 - at * 0.35);
          const yt = be < 1 ? be * (1 + 0.35 * Math.sin(be * Math.PI)) : 1;
          drawGroundProp(
            "baraj",
            T.x + Math.cos(T.yaw) * Ct * (T.r - 0.3),
            0,
            T.z - Math.sin(T.yaw) * Ct * (T.r - 0.3),
            T.yaw,
            0.92 + (at % 2) * 0.06,
            Math.sin(fx.now * 2 + at) * 0.03 - T.out * 1.3,
            Math.max(0.01, yt * pe),
            at % 2 ? q.color : WHITE,
          );
        }
        flatMatrix(T.x, T.z, T.r + 0.15, T.yaw, 0.06, 0.55);
        groundLayer.add(
          tmpMatrix,
          set4(tmpA, 3, 1, T.seed, 2),
          set4(tmpP, 0, 0, 0, 0),
          setColor4(tmpC, we, 0.9 * Ie),
          setColor4(tmpB, we, 1),
        );
        continue;
      }
      if (q.shape === "stroke") {
        flatMatrix(T.x, T.z, q.width || 0.85, T.yaw, 0.07, T.r + 0.15);
        groundLayer.add(
          tmpMatrix,
          set4(tmpA, 5, Math.min(1, T.g * 1.02), T.seed, T.r),
          set4(tmpP, 0, 0, 0, 0),
          setColor4(tmpC, Ge, 0.95 * Ie),
          setColor4(tmpB, we, 1),
        );
        if (!Se && !still) {
          // paint flies off the tip of the brush
          const at = (T.g * 2 - 1) * T.r;
          for (let i = 0; i < 2; i++) {
            emitParticle(
              4,
              T.x + Math.sin(T.yaw) * at,
              0.3,
              T.z + Math.cos(T.yaw) * at,
              jitter() * 5 + Math.sin(T.yaw) * 3,
              2 + Math.random() * 3,
              jitter() * 5 + Math.cos(T.yaw) * 3,
              0.07 + Math.random() * 0.1,
              0.5,
              q.color,
              { gr: 11 },
            );
          }
        }
        continue;
      }
      if (q.shape === "tube") {
        drawTube(T, Ie);
        continue;
      }
      flatMatrix(T.x, T.z, T.r * 1.045, 0, 0.06 + (Math.floor(T.seed * 10) % 9) * 0.002);
      groundLayer.add(
        tmpMatrix,
        set4(tmpA, 0, T.g, T.seed, T.r),
        set4(tmpP, ZONE_KIND[q.shape] ?? 0, ne, 1, 0),
        setColor4(tmpC, Ge, Ie * (Se && ke ? 0.85 : 1)),
        setColor4(tmpB, we, 1),
      );
      if (GROUND_PROPS[T.k] && T.k !== "anahtar") {
        const ce = clamp(ne * 5);
        const pe = ce * (1 + 0.4 * Math.sin(ce * Math.PI));
        drawGroundProp(
          T.k,
          T.x,
          0,
          T.z - (T.k === "konsol" ? T.r * 0.92 : 0),
          T.k === "boyagol" ||
            T.k === "beton" ||
            T.k === "durak" ||
            T.k === "kalp" ||
            T.k === "konsol" ||
            T.k === "carpi"
            ? 0
            : T.seed,
          (T.k === "askida" ? 1.15 : 1) * pe * (1 - T.out),
        );
        if (T.k === "askida" && Math.random() < I * 5) {
          emitParticle(0, T.x, 1, T.z, jitter() * 0.2, 0.7, 0, 0.09, 0.9, "#fff4dc", {
            a: 0.4,
            grow: 2.4,
            drag: 0.5,
          });
        }
      }
      if (q.shape === "spin") {
        standingMatrix(T.x, T.z, T.r * 0.95, 1.7);
        pillarLayer.add(tmpMatrix, set4(tmpA, 1, 0, 0, 0), setColor4(tmpC, Ge, 0.8 * Ie));
        if (T.k === "anahtar") {
          for (let ce = 0; ce < 2; ce++) {
            const pe = fx.now * 11 + ce * Math.PI;
            drawGroundProp(
              "anahtar",
              T.x + Math.sin(pe) * T.r * 0.6,
              1.25,
              T.z + Math.cos(pe) * T.r * 0.6,
              pe,
              1 - T.out,
            );
          }
        }
        if (Math.random() < I * 14) {
          dustPuff(T.x + jitter() * T.r, T.z + jitter() * T.r, 0.15);
        }
      }
      if (q.shape === "rain") {
        const ce = Se ? 1 : 0.12 + 0.1 * T.g;
        standingMatrix(T.x, T.z, T.r * 0.5 * ce, 16);
        pillarLayer.add(tmpMatrix, set4(tmpA, 0, 0, 0, 0), setColor4(tmpC, Ge, (Se ? 0.95 : 0.35) * Ie));
        if (Se) {
          standingMatrix(T.x, T.z, T.r * 0.22, 16);
          pillarLayer.add(tmpMatrix, tmpA, setColor4(tmpC, cachedColor(WHITE), Ie));
          if (Math.random() < I * 40) {
            sparks(1, T.x, 0.2, T.z, 1, q.color, 4, 0.12, 0.35);
          }
          if (Math.floor(fx.now * 6) !== Math.floor((fx.now - I) * 6)) {
            addShockRing(T.x, T.z, T.r, q.color, 0.4);
          }
        }
      }
      if (q.shape === "puddle" && !still && !GROUND_PROPS[T.k] && Math.random() < I * T.r * 2.2) {
        const ce = Math.random() * TAU;
        const pe = Math.sqrt(Math.random()) * T.r * 0.85;
        emitParticle(
          4,
          T.x + Math.cos(ce) * pe,
          0.06,
          T.z + Math.sin(ce) * pe,
          0,
          0.5,
          0,
          0.05 + Math.random() * 0.07,
          0.8,
          q.color,
          {
            a: 0.8,
            drag: 0.2,
          },
        );
      }
      if (q.shape === "slam" && !Se && T.g > 0.4 && Math.random() < I * 26) {
        const ce = Math.random() * TAU;
        emitParticle(
          3,
          T.x + Math.cos(ce) * T.r * Math.random(),
          0.05,
          T.z + Math.sin(ce) * T.r * Math.random(),
          0,
          1.5 + Math.random() * 2,
          0,
          0.05,
          0.4,
          "#6e4a20",
          {
            gr: 7,
          },
        );
      }
    }
  }

  Object.assign(fx, {
    zoneStates,
    updateZones,
  });
}
