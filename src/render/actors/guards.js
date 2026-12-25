import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, wrapAngle } from "../../core/math.js";
import { ARENA } from "../../data/arena.js";
import { TEAM_COLORS } from "../../data/colors.js";
import { box, cylinder, latheShape, paintGeometry, place } from "../map/geometry.js";
import { VIEW } from "../view.js";

// The campus guard at each spawn: tall, calm, orange uniform. He watches everybody and
// blows his whistle at whoever comes in from the other team.
const SKIN = "#5a3522";
const SKIN_LIGHT = "#6f4430";
const ORANGE = "#ff7a1a";
const ORANGE_DARK = "#d95f0c";
const NAVY = "#1d2430";
const STRIPE = "#f2f5dc";

const ball = (r, fill, x, y, z, scale = 1) =>
  place(paintGeometry(new SphereGeometry(r, 18, 13), fill), x, y, z, 0, scale);

const bodyParts = () => {
  const parts = [
    // trousers and boots
    ...[-1, 1].flatMap((s) => [
      cylinder(0.2, 0.17, 0.95, ORANGE_DARK, s * 0.22, 0.72, 0, 14),
      cylinder(0.185, 0.185, 0.07, STRIPE, s * 0.22, 0.5, 0, 14),
      ball(0.2, NAVY, s * 0.22, 0.16, 0.08, [0.92, 0.72, 1.5]),
      cylinder(0.18, 0.19, 0.2, NAVY, s * 0.22, 0.27, 0, 14),
    ]),
    // jacket
    place(
      latheShape(
        [
          [0, 1.08],
          [0.42, 1.08],
          [0.44, 1.2],
          [0.43, 1.5],
          [0.5, 1.95],
          [0.46, 2.14],
          [0.24, 2.27],
          [0.17, 2.36],
          [0, 2.36],
        ],
        ORANGE,
        26,
      ),
      0,
      0,
      0,
      0,
      [1.08, 1, 0.78],
    ),
    // belt with radio and torch
    place(paintGeometry(new CylinderGeometry(0.455, 0.455, 0.13, 26), NAVY), 0, 1.2, 0, 0, [1.08, 1, 0.8]),
    box(0.17, 0.13, 0.05, "#e0b24a", 0, 1.2, 0.365),
    box(0.14, 0.28, 0.1, "#2c3540", 0.4, 1.12, 0.17),
    cylinder(0.012, 0.012, 0.2, "#2c3540", 0.44, 1.34, 0.17, 5),
    cylinder(0.05, 0.05, 0.3, "#2c3540", -0.44, 1.08, 0.12, 9),
    // reflective stripes, zip, collar, badge
    place(
      paintGeometry(new CylinderGeometry(0.472, 0.462, 0.085, 26, 1, true), STRIPE),
      0,
      1.6,
      0,
      0,
      [1.08, 1, 0.79],
    ),
    ...[-1, 1].map((s) => box(0.075, 0.56, 0.02, STRIPE, s * 0.24, 1.88, 0.375, 0, -0.08)),
    box(0.025, 0.8, 0.02, NAVY, 0, 1.68, 0.385),
    place(paintGeometry(new TorusGeometry(0.2, 0.055, 8, 20), ORANGE_DARK), 0, 2.31, 0, 0, 1, Math.PI / 2),
    place(
      paintGeometry(new CylinderGeometry(0.075, 0.075, 0.03, 6), "#e0b24a"),
      0.32,
      1.93,
      0.375,
      0,
      1,
      Math.PI / 2,
    ),
    cylinder(0.13, 0.15, 0.16, SKIN, 0, 2.4, 0, 14),
  ];
  return mergeGeometries(parts);
};

const headParts = () =>
  mergeGeometries([
    ball(0.37, SKIN, 0, 0.36, 0, [0.94, 1.06, 0.97]),
    ball(0.25, SKIN, 0, 0.17, 0.09, [1.06, 0.72, 0.9]),
    // ears, nose, cheeks
    ...[-1, 1].map((s) => ball(0.08, SKIN_LIGHT, s * 0.35, 0.34, 0, [0.55, 1.1, 0.9])),
    ball(0.068, SKIN_LIGHT, 0, 0.3, 0.36, [1.05, 0.9, 0.95]),
    // eyes and brows: friendly, one brow a little up
    ...[-1, 1].flatMap((s) => [
      ball(0.066, "#fdf8ee", s * 0.135, 0.41, 0.31, [1, 0.95, 0.55]),
      ball(0.036, "#2a1810", s * 0.13, 0.41, 0.345, [1, 1, 0.5]),
      ball(0.012, "#ffffff", s * 0.13 + 0.014, 0.424, 0.362),
      box(0.13, 0.03, 0.04, "#17100c", s * 0.14, s > 0 ? 0.525 : 0.51, 0.325, 0, 0, s * -0.1),
    ]),
    // short beard and a moustache
    place(
      paintGeometry(
        new SphereGeometry(0.265, 18, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        "#1c120d",
      ),
      0,
      0.18,
      0.085,
      0,
      [1.05, 0.78, 0.95],
    ),
    box(0.15, 0.028, 0.03, "#1c120d", 0, 0.225, 0.358),
    box(0.1, 0.026, 0.02, "#8a4a3c", 0, 0.178, 0.352),
    // hair under the cap
    place(
      paintGeometry(new CylinderGeometry(0.36, 0.35, 0.16, 20), "#17100c"),
      0,
      0.53,
      -0.025,
      0,
      [0.97, 1, 0.98],
    ),
    // peaked cap
    place(paintGeometry(new CylinderGeometry(0.375, 0.365, 0.13, 26), NAVY), 0, 0.62, 0),
    place(paintGeometry(new CylinderGeometry(0.41, 0.37, 0.12, 26), ORANGE), 0, 0.73, -0.05, 0, 1, -0.2),
    place(
      paintGeometry(new CylinderGeometry(0.395, 0.41, 0.03, 26), ORANGE_DARK),
      0,
      0.8,
      -0.065,
      0,
      1,
      -0.2,
    ),
    place(
      paintGeometry(new CylinderGeometry(0.29, 0.31, 0.03, 22, 1, false, -1.25, 2.5), NAVY),
      0,
      0.6,
      0.1,
      0,
      [1, 1, 1.02],
      0.05,
    ),
    place(
      paintGeometry(new CylinderGeometry(0.06, 0.06, 0.03, 8), "#e0b24a"),
      0,
      0.7,
      0.405,
      0,
      1,
      Math.PI / 2 - 0.2,
    ),
  ]);

const armParts = (side) =>
  mergeGeometries([
    ball(0.17, ORANGE, 0, 0, 0),
    cylinder(0.145, 0.125, 0.5, ORANGE, 0, -0.27, 0, 14),
    cylinder(0.14, 0.14, 0.07, STRIPE, 0, -0.3, 0, 14),
    ball(0.128, ORANGE, 0, -0.52, 0),
    // forearm bent forward
    place(
      paintGeometry(new CylinderGeometry(0.105, 0.12, 0.42, 14), ORANGE),
      0,
      -0.66,
      0.15,
      0,
      1,
      Math.PI / 2 + 0.75,
    ),
    ball(0.115, SKIN, 0, -0.81, 0.32, [0.95, 0.95, 1.15]),
    ball(0.04, SKIN_LIGHT, side * -0.09, -0.78, 0.36, [0.9, 0.9, 1.4]),
  ]);

// whistle on a cord, held at the mouth when he blows
const whistleParts = () =>
  mergeGeometries([
    place(
      paintGeometry(new CylinderGeometry(0.06, 0.06, 0.07, 14), "#f0c040"),
      0,
      0,
      0,
      0,
      1,
      0,
      Math.PI / 2,
    ),
    box(0.05, 0.045, 0.14, "#f0c040", 0, 0.035, -0.08),
  ]);

const boothParts = (team) => {
  const paint = TEAM_COLORS[team];
  const g = [
    box(1.7, 0.16, 1.5, "#8c8578", 0, 0.08, 0),
    box(1.5, 1.0, 0.08, "#e9e2d2", 0, 0.66, 0.62),
    box(1.5, 2.2, 0.08, "#e9e2d2", 0, 1.26, -0.62),
    box(0.08, 1.0, 1.3, "#e9e2d2", 0.72, 0.66, 0),
    box(1.54, 0.12, 0.1, paint, 0, 1.18, 0.63),
    box(0.1, 0.12, 1.32, paint, 0.73, 1.18, 0),
    box(1.95, 0.14, 1.75, ORANGE, 0, 2.42, 0),
    box(1.75, 0.1, 1.55, NAVY, 0, 2.54, 0),
    box(1.2, 0.05, 0.36, "#a9764a", 0.05, 1.1, 0.4),
    // a glass of tea, of course
    cylinder(0.05, 0.035, 0.12, "#b3401c", 0.3, 1.2, 0.42, 10),
    box(0.3, 0.2, 0.04, "#2c3540", -0.2, 1.24, 0.42, 0.2, -0.2),
  ];
  for (const [x, z] of [
    [-0.72, 0.62],
    [0.72, 0.62],
    [-0.72, -0.62],
    [0.72, -0.62],
  ]) {
    g.push(box(0.09, 2.3, 0.09, NAVY, x, 1.3, z));
  }
  // cones on the ground
  for (const [x, z] of [
    [-1.45, 1.0],
    [1.5, 1.15],
  ]) {
    g.push(
      place(paintGeometry(new ConeGeometry(0.17, 0.5, 14), ORANGE), x, 0.3, z),
      place(paintGeometry(new CylinderGeometry(0.105, 0.125, 0.09, 14), STRIPE), x, 0.32, z),
      box(0.42, 0.05, 0.42, NAVY, x, 0.03, z),
    );
  }
  return mergeGeometries(g);
};

const createSign = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const g = canvas.getContext("2d");
  const paint = () => {
    g.fillStyle = "#1d2430";
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = "#fff4dc";
    g.font = '900 70px Gabarito,"Arial Black",sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("GÜVENLİK", 256, 52, 480);
  };
  paint();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  document.fonts
    ?.load("900 40px Gabarito", "ÜİĞ")
    .then(() => {
      paint();
      texture.needsUpdate = true;
    })
    .catch(() => {});
  return texture;
};

export function createGuards(scene) {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "totalEmissiveRadiance+=diffuseColor.rgb*.16;",
    );
  };
  const sign = createSign();
  const signMaterial = new MeshBasicMaterial({ map: sign, toneMapped: false });
  const shared = [bodyParts(), headParts(), armParts(-1), armParts(1), whistleParts()];
  const booths = [boothParts(0), boothParts(1)];
  const signGeometry = new PlaneGeometry(1.5, 0.28);
  const mesh = (geometry) => {
    const m = new Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const joint = (geometry, x, y, z) => {
    const g = new Group();
    g.position.set(x, y, z);
    g.add(mesh(geometry));
    return g;
  };

  const guards = [0, 1].map((team) => {
    const side = team ? 1 : -1;
    const root = new Group();
    root.position.set(side * ARENA.GUARD.x, 0, ARENA.GUARD.z);
    root.scale.setScalar(1.24);
    const body = new Group();
    const head = joint(shared[1], 0, 2.42, 0.02);
    head.scale.setScalar(1.14);
    const arms = [joint(shared[2], -0.58, 2.02, 0), joint(shared[3], 0.58, 2.02, 0)];
    const whistle = mesh(shared[4]);
    whistle.position.set(0, 0.17, 0.46);
    head.add(whistle);
    body.add(mesh(shared[0]), head, ...arms);
    root.add(body);
    const booth = new Group();
    booth.position.set(side * ARENA.GUARD.x + side * 0.4, 0, ARENA.GUARD.z - 2.1);
    booth.rotation.y = VIEW.yaw * 0.6;
    const board = new Mesh(signGeometry, signMaterial);
    board.position.set(0, 2.18, 0.7);
    booth.add(mesh(booths[team]), board);
    scene.add(root, booth);
    return { team, root, body, head, arms, whistle, booth, t: team * 3, blow: 9, yaw: VIEW.yaw, target: 0 };
  });

  return {
    /** The guard of `team` throws somebody out. */
    alarm(team, targetId) {
      const guard = guards[team];
      guard.blow = 0;
      guard.target = targetId;
    },
    update(dt, units) {
      for (const guard of guards) {
        guard.t += dt;
        guard.blow += dt;
        const { root, t } = guard;
        const angry = guard.blow < 0.9;
        const strike = angry ? Math.exp(-guard.blow * 5) : 0;
        // looks at the intruder, otherwise at whoever is closest
        let goal = VIEW.yaw;
        let nearest = 9;
        for (const u of units) {
          if (u.kind !== "c" || (angry && u.id !== guard.target)) {
            continue;
          }
          const far = Math.hypot(u.x - root.position.x, u.z - root.position.z);
          if (far < nearest && far > 0.4) {
            nearest = far;
            goal = Math.atan2(u.x - root.position.x, u.z - root.position.z);
          }
        }
        guard.yaw += wrapAngle(goal - guard.yaw) * Math.min(1, dt * (angry ? 12 : 3.5));
        const bodyYaw = wrapAngle(guard.yaw - VIEW.yaw) * (angry ? 1 : 0.55) + VIEW.yaw;
        root.rotation.y += wrapAngle(bodyYaw - root.rotation.y) * Math.min(1, dt * 8);
        const breath = Math.sin(t * 1.9);
        guard.body.scale.set(1, 1 + breath * 0.008 - strike * 0.05, 1);
        guard.body.rotation.set(strike * 0.16, 0, Math.sin(t * 0.7) * 0.02);
        guard.head.rotation.set(
          -0.26 - strike * 0.1 + breath * 0.015,
          clamp(wrapAngle(guard.yaw - root.rotation.y), -0.9, 0.9) + (angry ? 0 : Math.sin(t * 0.43) * 0.22),
          Math.sin(t * 0.9) * 0.03,
        );
        const raised = angry ? 1 : 0;
        const [right, left] = guard.arms;
        const k = Math.min(1, dt * 13);
        right.rotation.x += (raised * -2.05 - right.rotation.x) * k;
        right.rotation.z += (raised * 0.35 - 0.1 - right.rotation.z) * k;
        left.rotation.x += (raised * -1.25 + (1 - raised) * 0.06 * breath - left.rotation.x) * k;
        left.rotation.z += (0.12 - left.rotation.z) * k;
        guard.whistle.visible = angry;
        guard.whistle.scale.setScalar(1 + strike * 0.8);
      }
    },
    dispose() {
      for (const { root, booth } of guards) {
        scene.remove(root, booth);
      }
      for (const geometry of [...shared, ...booths, signGeometry]) {
        geometry.dispose();
      }
      material.dispose();
      signMaterial.dispose();
      sign.dispose();
    },
  };
}
