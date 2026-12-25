import { Quaternion, Vector3 } from "three";
import { playVoice } from "../../audio/voices.js";
import { clamp, hash1, smoothstep, wrapAngle } from "../../core/math.js";
import { CHAMPIONS } from "../../data/champions/index.js";
import { getAbility } from "../../data/rules.js";
import { disposeRig } from "./champion-rig.js";
import { CLIPS, CLIP_FOR_SHAPE } from "./clips.js";
import { ringTime } from "./ground-rings.js";
import { P_yaw } from "./pose.js";

export function installUpdate(cast) {
  const {
    scene,
    instances,
    creatures,
    guards,
    activeRigs,
    deathProps,
    groundRings,
    smears,
    frustum,
    viewProjection,
    actors,
    corpses,
    diedAt,
    recentHits,
    lastHits,
    tmpVec,
    tmpQuat,
    tmpEuler,
    createActor,
    playClip,
    bounce,
    animate,
    startDeath,
    stepCorpse,
    drawActor,
    extraActors,
    lensPoint,
    lensQuat,
  } = cast;

  function placeOnLens(f) {
    if (!cast.viewCamera) {
      return;
    }
    const J = f.dt;
    const y = clamp((J - 0.1) / 0.75);
    const $ = y * y * (1.6 - 0.6 * y);
    const v = 5.1;
    cast.viewCamera.updateMatrixWorld();
    const V = J > 1.05 ? 0.32 * (J - 1.05) ** 1.7 + (J > 2.35 ? (J - 2.35) ** 2 * 9 : 0) : 0;
    lensPoint.set(0, 0.12 - V, -v).applyMatrix4(cast.viewCamera.matrixWorld);
    cast.viewCamera.getWorldQuaternion(lensQuat);
    f.lensP ||= new Vector3();
    f.lensQ ||= new Quaternion();
    f.lensP.copy(f.lens).lerp(lensPoint, $);
    const ue = (1 - y) * 9 * (f.cm ? 1 : -1);
    f.lensQ
      .setFromEuler(tmpEuler.set(0, f.yaw0, 0))
      .slerp(lensQuat, smoothstep(0.1, 0.8, y))
      .multiply(
        tmpQuat.setFromAxisAngle(
          tmpVec.set(0, 0, 1),
          ue + (J > 1 ? (f.cm ? 1 : -1) * Math.min(0.3, (J - 1) * 0.16) : 0),
        ),
      );
    f.yaw = 0;
    f.P[P_yaw] = 0;
    const re = f.D.late;
    while (f.li < re.length && J >= re[f.li][0]) {
      playVoice(scene, re[f.li][1], lensPoint.x, lensPoint.y, lensPoint.z, re[f.li][2]);
      f.li++;
    }
  }

  function update(f, J) {
    f = Math.min(f, 0.1);
    cast.frameDelta = f;
    cast.frameNumber++;
    creatures.update(f, J);
    guards.update(f, J);
    cast.clock += f;
    ringTime.value = cast.clock;
    cast.shake *= Math.exp(-6 * f);

    if (cast.viewCamera) {
      viewProjection.multiplyMatrices(cast.viewCamera.projectionMatrix, cast.viewCamera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(viewProjection);
    }

    for (const $ in instances) {
      instances[$].begin();
    }

    groundRings.begin();
    smears.begin();

    for (const $ in deathProps) {
      deathProps[$].count = 0;
    }

    extraActors.length = 0;
    const y = J.filter(($) => $.kind === "c");

    for (const $ of J) {
      if ($.kind !== "c" && $.kind !== "m") {
        continue;
      }
      if ($.me) {
        cast.ct = $.id;
      }
      const v = diedAt.get($.id);
      if (v !== undefined) {
        if ($.kind === "c" && cast.clock - v > 2.5 && $.hp > 0) {
          diedAt.delete($.id);
        } else {
          continue;
        }
      }
      let V = actors.get($.id);
      if (!V) {
        V = createActor(
          $,
          cast.clock > 0.3 && $.kind === "m" ? "hop" : cast.clock > 0.3 && $.kind !== "c" ? "born" : null,
        );
        actors.set($.id, V);
      }
      if (V.kind === "c" && V.champ !== $.champ) {
        actors.delete($.id);
        V = createActor($);
        actors.set($.id, V);
        playClip(V, "born");
      }
      if (V.limbo > 0) {
        V.limbo = 0;
        V.px = $.x;
        V.pz = $.z;
      }
      V.seen = cast.clock;
      V.dtt = f;
      animate(V, $, f, y);
      drawActor(V);
    }

    for (const [$, v] of actors) {
      if (v.seen !== cast.clock) {
        v.limbo += f;
        if (v.limbo > 1.5) {
          actors.delete($);
        } else if (v.hpv < v.max * 0.5 && v.limbo < 0.15 && !(v.flags & 4)) {
          drawActor(v);
        }
      }
    }

    for (let $ = corpses.length - 1; $ >= 0; $--) {
      const v = corpses[$];
      if (!stepCorpse(v, f)) {
        corpses.splice($, 1);
        continue;
      }
      if (v.D.lens) {
        placeOnLens(v);
      }
      drawActor(v);
    }

    for (const $ of extraActors) {
      drawActor($);
    }

    for (const $ of activeRigs) {
      if ($.used !== cast.frameNumber) {
        $.M.visible = false;
        for (const v in $.acc) {
          $.acc[v].visible = false;
        }
        if (cast.frameNumber - $.used > 240) {
          activeRigs.delete($);
          disposeRig($);
          $.k = "";
        }
      }
    }

    for (const [$, v] of diedAt) {
      if (cast.clock - v > 90) {
        diedAt.delete($);
      }
    }

    for (const $ in instances) {
      instances[$].end();
    }

    groundRings.end();
    smears.end();
    groundRings.m.visible = true;

    for (const $ in deathProps) {
      const v = deathProps[$];
      v.visible = v.count > 0;
      v.instanceMatrix.needsUpdate = true;
    }
  }

  function handleEvent(f) {
    creatures.event(f);
    if (f[0] === "guard") {
      guards.alarm(f[1], f[2]);
    }
    const [J, ...y] = f;

    const $ = (v) => {
      for (const V of actors.values()) {
        if (V.kind === "c" && V.slot === v) {
          return V;
        }
      }
    };

    if (J === "h") {
      const v = actors.get(y[0]);
      lastHits.set(y[0], {
        n: y[1],
        crit: y[2],
        at: cast.clock,
      });
      if (!v) {
        return;
      }
      const V = actors.get(y[3]);
      const ue = clamp(y[1] / Math.max(60, v.max * 0.16));
      v.flash = Math.max(v.flash, 0.25 + ue * 0.6);
      if (v.kind === "b") {
        v.flash *= 0.5;
        return;
      }
      if (V) {
        const re = wrapAngle(Math.atan2(V.x - v.x, V.z - v.z) - v.yaw);
        v.fv -= Math.cos(re) * (1.5 + ue * 5.5);
        v.frv = (v.frv || 0) + Math.sin(re) * (1 + ue * 4.5);
      }
      bounce(v, -(0.6 + ue * 2.4));
    } else if (J === "cast") {
      const v = actors.get(y[0]);
      if (!v) {
        return;
      }
      const V = CHAMPIONS[v.champ] && getAbility(v.champ, y[1], v.flags & 16384);
      const ue = V?.i;
      const re =
        V?.clip && CLIPS[V.clip]
          ? V.clip
          : y[1] === "r"
            ? /cone/.test(String(V?.go))
              ? "coneR"
              : /dash/.test(String(V?.go))
                ? "dash"
                : "star"
            : CLIP_FOR_SHAPE[ue] || "zone";
      playClip(v, re, hash1(cast.clock) > 0.5);
      v.slow = 1;
    } else if (J === "cone") {
      const v = actors.get(y[0]);
      if (v && v.clip?.smear?.[2] !== 1) {
        playClip(v, y[4] ? "coneR" : "cone", hash1(cast.clock) > 0.5);
      }
    } else if (J === "kill") {
      recentHits.push({
        slot: y[1],
        streak: y[3] || 0,
        at: cast.clock,
      });
      if (recentHits.length > 12) {
        recentHits.shift();
      }
      const v = $(y[0]);
      if (v) {
        v.boast = 1;
      }
    } else if (J === "lvl") {
      const v = actors.get(y[0]);
      if (v && !(v.clip && !v.low)) {
        if (v.w < 0.3) {
          playClip(v, "level");
        } else {
          bounce(v, 5);
        }
      }
      if (v) {
        v.flash = 0.5;
      }
    } else if (J === "born") {
      diedAt.delete(y[0]);
      actors.delete(y[0]);
      cast.justBorn.set(y[0], cast.clock);
    } else if (J === "over") {
      cast.lastDeathClip = y[0];
    } else if (J === "die") {
      const v = actors.get(y[0]);
      diedAt.set(y[0], cast.clock);
      if (!v) {
        return;
      }
      actors.delete(y[0]);
      const V = recentHits.findLast((re) => re.slot === v.slot && cast.clock - re.at < 0.5);
      const ue = lastHits.get(y[0]);
      lastHits.delete(y[0]);
      v.x = y[1];
      v.z = y[2];
      startDeath(v, {
        dx: y[3] - y[1],
        dz: y[4] - y[2],
        big: !!ue && (ue.n > v.max * 0.3 || (ue.crit && v.kind === "m")),
        streak: V?.streak || 0,
        force: y[5],
      });
      for (const re of actors.values()) {
        if (re.boast) {
          re.boast = 0;
          if (v.kind === "c" && !(re.flags & 3)) {
            re.wantT = cast.clock + 0.35;
          }
        }
      }
    }
  }

  Object.assign(cast, {
    update,
    handleEvent,
  });
}
