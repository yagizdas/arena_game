import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createBoss } from "./bosses.js";
import { BOSSES } from "../../data/bosses.js";
import { TEAM_COLORS } from "../../data/colors.js";
import {
  createRig,
  disposeRig,
  drawRig,
  tmpEuler,
  tmpMatB,
  tmpQuat,
  tmpScale,
  tmpVec,
} from "./champion-rig.js";
import {
  P_elbowA,
  P_elbowB,
  P_headYaw,
  P_legA,
  P_legB,
  P_shoulderA,
  P_shoulderB,
  P_spinePitch,
  REST_POSE,
} from "./pose.js";
import { box, cylinder, paintGeometry, place } from "../map/geometry.js";
import { VIEW } from "../view.js";

// Summoned helpers: Kemal’s agents, the twins’ brother, Emre’s living drawings. Bosses are in bosses.js.
const creatureCache = {};
let creatureMaterials = null;

const PRESET_DRAWINGS = [
  "m5o5m5e5k5c5j7j9j9jbkekemgmgof;9bafbf;hbgfhf;d8g8",
  "6g6c9a9c;9cfcfg;9cag;f9i7k9;i8i9;fcidig",
  "8k8g6g9c7cb7g7k9gahcgfhfgkgk;bacb;e9f9;aefe",
  "gcebccaeagcigigecagc;ggigjikh;ebd7f9h6h9;ccdc;fcgc",
];

const addPart = (creature, name, piv, geos, emissive) => {
  creature.parts.push({
    n: name,
    piv,
    geo: mergeGeometries(geos),
    em: emissive,
  });
  return creature;
};

const CREATURES = {
  ajan() {
    const o = {
      parts: [],
      h: 1.7,
      s: 0.8,
    };
    const W = "#e9e2f5";
    const V = "#7a4ad6";
    const K = "#17122a";
    addPart(
      o,
      "govde",
      [0, 0.6, 0],
      [
        box(0.8, 0.66, 0.66, W, 0, 0.92, 0),
        box(0.84, 0.1, 0.7, V, 0, 0.62, 0),
        box(0.64, 0.42, 0.04, K, 0, 0.98, 0.33),
        box(0.04, 0.24, 0.04, V, 0.22, 1.36, 0),
        cylinder(0.16, 0.08, 0.16, V, 0, 0.5, 0, 10),
      ],
    );
    addPart(
      o,
      "isik",
      [0, 0.6, 0],
      [
        box(0.1, 0.05, 0.03, "#9dffb0", -0.18, 1.05, 0.355, 0, 0, -0.6),
        box(0.1, 0.05, 0.03, "#9dffb0", -0.18, 0.98, 0.355, 0, 0, 0.6),
        box(0.18, 0.05, 0.03, "#9dffb0", 0.06, 0.92, 0.355),
        place(paintGeometry(new SphereGeometry(0.08, 8, 6), "#ff9ad8"), 0.22, 1.52, 0),
        place(paintGeometry(new SphereGeometry(0.1, 8, 6), "#c9a0ff"), 0, 0.4, 0),
      ],
      1,
    );
    for (const [i, x] of [
      [0, -1],
      [1, 1],
    ]) {
      addPart(
        o,
        "kol" + i,
        [x * 0.45, 0.95, 0],
        [box(0.13, 0.34, 0.15, V, x * 0.5, 0.78, 0), box(0.17, 0.12, 0.19, W, x * 0.5, 0.58, 0.02)],
      );
    }
    return o;
  },
};

function drawArtTexture(str) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const x = c.getContext("2d");
  const pal = ["#e2342b", "#2f6fe0", "#f0b21c", "#2f9a48", "#8a3fd0", "#ff5ab0"];
  const S = String(str)
    .split(";")
    .map((q) => {
      const p = [];
      for (let i = 0; i + 1 < q.length; i += 2) {
        p.push([(parseInt(q[i], 36) / 35) * 168 + 12, (parseInt(q[i + 1], 36) / 35) * 168 + 12]);
      }
      return p;
    })
    .filter((q) => q.length);
  x.lineCap = x.lineJoin = "round";
  const run = (w, col) =>
    S.forEach((p, i) => {
      x.lineWidth = w;
      x.strokeStyle = col || pal[i % 6];
      x.beginPath();
      x.moveTo(...p[0]);
      if (p.length < 2) {
        x.lineTo(p[0][0] + 0.5, p[0][1]);
      }
      for (let j = 1; j < p.length; j++) {
        const a = p[j - 1];
        const b = p[j];
        x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
      x.lineTo(...p.at(-1));
      x.stroke();
    });
  run(40, "#fffaf0");
  // fill closed shapes with paper colour so the body reads as one piece
  S.forEach((p) => {
    if (p.length > 5) {
      x.fillStyle = "#fffaf0";
      x.beginPath();
      p.forEach((q, j) => (j ? x.lineTo(...q) : x.moveTo(...q)));
      x.fill();
    }
  });
  run(17, "#2a1a10");
  run(11);
  return c;
}

export function createCreatures(scene) {
  creatureMaterials ||= [
    new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    }),
    new MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
    }),
  ];

  const creatures = new Map();
  const artTextures = new Map();
  let clock = 0;

  const createCreature = (u) => {
    const L =
      u.kind === "b" || u.kind === "j"
        ? "boss"
        : ["", "ajan", "ikiz", "tablo"][Math.floor(u.tier / 10)] || "ajan";

    const o = {
      L,
      id: u.id,
      t: Math.random() * 9,
      atk: 9,
      aseq: u.aseq,
      cseq: u.cseq,
      yaw: u.yaw,
      born: 0,
      flash: 0,
      x: u.x,
      z: u.z,
      w: 0,
      root: new Group(),
      dead: -1,
      P: {},
      mats: null,
      big: u.big,
    };

    if (L === "boss") {
      o.boss = createBoss(scene, BOSSES[u.tier]?.k, u);
    } else if (L === "ikiz") {
      o.rig = createRig(scene, "ikiz");
      o.f = {
        P: Float32Array.from(REST_POSE),
        champ: "ikiz",
        s: 0.5,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        flags: 0,
        alpha: 1,
        flash: 0,
        gold: 0,
        cold: 0,
        tint: new Color(TEAM_COLORS[u.team] || TEAM_COLORS[2]),
        stun: 0,
        rec: 0,
        w: 0,
      };
    } else if (L === "tablo") {
      const cv = drawArtTexture(artTextures.get(u.id) || PRESET_DRAWINGS[u.tier % 10] || PRESET_DRAWINGS[0]);
      const tx = new CanvasTexture(cv);
      tx.colorSpace = SRGBColorSpace;
      o.tx = tx;
      const g = new PlaneGeometry(2.8, 2.8);
      const ms = [
        new MeshLambertMaterial({
          map: tx,
          alphaTest: 0.4,
          side: DoubleSide,
          emissive: "#555",
          emissiveMap: tx,
        }),
        new MeshBasicMaterial({
          map: tx,
          alphaTest: 0.4,
          color: "#7a5a3a",
        }),
      ];
      o.mats = ms;
      for (let i = 0; i < 4; i++) {
        const m = new Mesh(g, ms[i ? 1 : 0]);
        m.position.z = -i * 0.05;
        m.castShadow = !i;
        o.root.add(m);
      }
    } else {
      const G = (creatureCache[L] ||= CREATURES[L]());
      o.G = G;
      o.mats = [creatureMaterials[0].clone()];
      for (const p of G.parts) {
        const q = new Group();
        const m = new Mesh(p.geo, p.em ? creatureMaterials[1] : o.mats[0]);
        m.position.set(-p.piv[0], -p.piv[1], -p.piv[2]);
        m.castShadow = !p.em;
        m.receiveShadow = !p.em;
        q.position.set(...p.piv);
        q.add(m);
        o.root.add(q);
        o.P[p.n] = q;
        q.userData = p.piv;
      }
    }

    scene.add(o.root);
    return o;
  };

  const removeCreature = (o) => {
    scene.remove(o.root);
    if (o.rig) {
      disposeRig(o.rig);
    }
    o.boss?.dispose();
    o.tx?.dispose();
    o.mats?.forEach((m) => m.dispose());
    creatures.delete(o.id);
  };

  const poseCreature = (o, u, dt) => {
    o.t += dt;
    o.atk += dt;
    o.born += dt;
    o.flash = Math.max(0, o.flash - dt * 5);
    let mv = Math.hypot(u.x - o.x, u.z - o.z) / Math.max(dt, 1e-3);

    if (mv > 40) {
      mv = 0;
    }

    o.x = u.x;
    o.z = u.z;
    o.w += ((mv > 0.4 ? 1 : 0) - o.w) * Math.min(1, dt * 10);
    o.yaw += Math.atan2(Math.sin(u.yaw - o.yaw), Math.cos(u.yaw - o.yaw)) * Math.min(1, dt * 12);

    if (u.aseq !== o.aseq) {
      o.aseq = u.aseq;
      o.atk = 0;
      o.n = (o.n || 0) + 1;
    }

    if (u.cseq !== o.cseq) {
      o.cseq = u.cseq;
      o.slam = 0;
    }

    if (o.slam !== undefined) {
      o.slam += dt;
    }

    const a = o.atk < 0.45 ? Math.sin((o.atk / 0.45) * Math.PI) : 0;
    const grow = Math.min(1, o.born * 3.5);
    const pop = grow < 1 ? grow * (1 + 0.4 * Math.sin(grow * Math.PI)) : 1;
    const die = o.dead >= 0 ? Math.min(1, o.dead / 0.6) : 0;
    const R = o.root;
    const st_ = u.flags & 2 ? Math.sin(o.t * 12) * 0.15 : 0;
    const hop = Math.abs(Math.sin(o.t * 9)) * o.w;

    if (o.mats?.[0]?.emissive && o.L !== "tablo") {
      o.mats[0].emissive.setRGB(o.flash * 0.7, o.flash * 0.4, o.flash * 0.3);
    }

    if (o.boss) {
      o.boss.draw(u, dt, { yaw: o.yaw, walk: o.w, flash: o.flash, size: pop * (1 - die), stun: st_ });
      return;
    }

    if (o.L === "ikiz") {
      const f = o.f;
      const V = f.P;
      V.set(REST_POSE);
      const q = Math.sin(o.t * 11) * o.w;
      V[P_legA] = q * 0.7;
      V[P_legB] = -q * 0.7;
      V[P_shoulderA] = -q * 0.6 - a * (o.n % 2 ? 1.7 : 0.2);
      V[P_shoulderB] = q * 0.6 - a * (o.n % 2 ? 0.2 : 1.7);
      V[P_elbowA] = 0.5;
      V[P_elbowB] = 0.5;
      V[P_spinePitch] = 0.08 * o.w + a * 0.25;
      V[P_headYaw] = Math.sin(o.t * 1.3) * 0.2;
      f.x = u.x;
      f.z = u.z;
      f.yaw = o.yaw;
      f.flash = o.flash;
      f.w = o.w;
      const k = f.s * pop * (1 - die);
      tmpEuler.set(st_, o.yaw, 0);
      tmpMatB.compose(
        tmpVec.set(u.x, u.y + hop * 0.06, u.z),
        tmpQuat.setFromEuler(tmpEuler),
        tmpScale.set(k, k, k),
      );
      o.m0 ||= new Matrix4();
      o.m0.copy(tmpMatB);
      drawRig(o.rig, f, o.m0, dt);
      return;
    }

    const G = o.G;
    const sc = (G ? G.s : 1) * pop * (1 - die);

    if (o.L === "tablo") {
      const sq = 1 + Math.sin(o.t * 6) * 0.04;
      R.position.set(u.x, u.y + 1.36 * sc + hop * 0.35, u.z);
      R.scale.set(sc * sq, sc * (2 - sq), sc);
      R.rotation.set(
        -0.25 + a * 0.6,
        VIEW.yaw + Math.max(-0.7, Math.min(0.7, Math.sin(o.yaw - VIEW.yaw) * 0.6)),
        Math.sin(o.t * 9) * 0.16 * o.w + st_ + die * 1.4,
        "YXZ",
      );
      return;
    }

    R.position.set(
      u.x + Math.sin(o.yaw) * a * 0.35,
      u.y + (o.L === "ajan" ? 0.12 + Math.sin(o.t * 3.1) * 0.08 : hop * 0.22) - die * 0.6,
      u.z + Math.cos(o.yaw) * a * 0.35,
    );

    R.scale.set(sc, sc * (1 + Math.sin(o.t * 2.2) * 0.015), sc);

    R.rotation.set(o.L === "ajan" ? 0.2 * o.w + a * 0.5 : 0, o.yaw, st_, "YXZ");

    const P = o.P;
    const s = Math.sin(o.t * 9) * o.w;

    if (P.kol0) {
      const L0 = o.n % 2;
      P.kol0.rotation.x = -s * 0.5 - (L0 ? a * 1.9 : 0);
      P.kol1.rotation.x = s * 0.5 - (L0 ? 0 : a * 1.9);
    }
  };

  return {
    update(dt, L) {
      clock++;
      for (const u of L) {
        if (u.kind !== "j" && u.kind !== "b" && u.kind !== "s") {
          continue;
        }
        let o = creatures.get(u.id);
        if (o && o.dead >= 0) {
          continue;
        }
        if (!o) {
          o = createCreature(u);
          creatures.set(u.id, o);
        }
        o.seen = clock;
        o.u = {
          ...u,
        };
        poseCreature(o, u, dt);
      }
      for (const o of [...creatures.values()]) {
        if (o.seen !== clock) {
          if (o.dead < 0) {
            o.dead = 0;
          }
          o.dead += dt;
          if (o.dead > 0.6) {
            removeCreature(o);
          } else {
            poseCreature(o, o.u, dt);
          }
        }
      }
    },
    event(A) {
      if (A[0] === "art") {
        artTextures.set(A[1], A[2]);
        const o = creatures.get(A[1]);
        if (o) {
          removeCreature(o);
        }
      } else if (A[0] === "h") {
        const o = creatures.get(A[1]);
        if (o) {
          o.flash = 0.6;
        }
      } else if (A[0] === "die") {
        const o = creatures.get(A[1]);
        if (o && o.dead < 0) {
          o.dead = 0;
        }
      }
    },
    dispose() {
      for (const o of [...creatures.values()]) {
        removeCreature(o);
      }
    },
  };
}
