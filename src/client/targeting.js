import { Color, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { screenToGround, worldToScreen } from "./camera.js";
import { castBlockReason } from "./commands.js";
import { joystick } from "./input.js";
import { app, indicatorCache, pointer, units } from "./state.js";
import { REDUCED_MOTION } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { screenToWorld } from "../render/view.js";
import { getAbility } from "../data/rules.js";

const PICK_RADIUS = {
  c: 34,
  m: 22,
  t: 44,
  n: 95,
  j: 46,
  b: 80,
  s: 22,
};

export function unitAt(x, y) {
  const t = app.match.info.roster[app.match.info.me].team;
  let i = null;
  let n = 1;
  for (const s of units) {
    if (s.team === t) {
      continue;
    }
    const o = worldToScreen(s.x, s.y, s.z);
    const a = worldToScreen(s.x, s.y + (s.$h || 2), s.z);
    if (!o || !a) {
      continue;
    }
    const c = a[0] - o[0];
    const r = a[1] - o[1];
    const B = clamp(((x - o[0]) * c + (y - o[1]) * r) / (c * c + r * r || 1));
    const l =
      Math.hypot(x - o[0] - c * B, y - o[1] - r * B) /
        (PICK_RADIUS[s.kind] * Math.max(0.7, app.viewHeight / 900)) -
      (s.kind === "c" ? 0.15 : 0);
    if (l < n) {
      n = l;
      i = s;
    }
  }
  return i;
}

export function createAimMarkers(scene) {
  const createMarkerMaterial = () =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: {
        m: {
          value: 0,
        },
        r: {
          value: 1,
        },
        w: {
          value: 1,
        },
        h: {
          value: 0.6,
        },
        c: {
          value: new Color("#ffeacb"),
        },
        a: {
          value: 1,
        },
        s: {
          value: 1,
        },
      },
      vertexShader:
        "uniform float s;varying vec2 p;void main(){p=position.xy*s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*s,0.,1.);}",
      fragmentShader: `uniform float m,r,w,h,a;uniform vec3 c;varying vec2 p;float edge(float d,float t){return 1.-smoothstep(t-.05,t,abs(d));}float inside(float d){return 1.-smoothstep(-.03,.03,d);}
      void main(){float f=0.,L=length(p);
        if(m<.5){float d=L-r;f=inside(d)*mix(.10,.26,smoothstep(r*.3,r,L))+edge(d+.07,.08);}
        else if(m<1.5){float x=abs(p.x),y=p.y,hd=min(1.5,r*.35),ww=y>r-hd?mix(w+.45,0.,(y-r+hd)/hd):w;float ins=step(.35,y)*step(y,r);f=ins*inside(x-ww)*mix(.12,.42,y/r)+ins*edge(x-ww+.05,.07)*.9;}
        else if(m<2.5){float t=abs(atan(p.x,p.y));f=inside(L-r)*inside(t-h)*mix(.12,.4,L/r)+edge(L-r+.06,.07)*step(t,h)+step(L,r)*edge((t-h)*L+.05,.06)*step(.2,L);}
        else{f=edge(L-r+.04,.05)*.8*step(.35,fract(atan(p.x,p.y)*3.8197+.5));}
        gl_FragColor=vec4(c,clamp(f,0.,1.)*a);
#include <colorspace_fragment>
}`,
    });

  const plane = new PlaneGeometry(2, 2);

  const markers = Array.from(
    {
      length: 5,
    },
    () => {
      const a = new Mesh(plane, createMarkerMaterial());
      a.rotation.order = "YXZ";
      a.rotation.x = -Math.PI / 2;
      a.position.y = 0.09;
      a.visible = false;
      a.frustumCulled = false;
      a.renderOrder = 1;
      scene.add(a);
      return a;
    },
  );

  let used = 0;

  const placeMarker = (a, c, r, B) => {
    const l = markers[used++];
    if (!l) {
      return;
    }
    const d = l.material.uniforms;
    l.visible = true;
    l.position.x = c;
    l.position.z = r;
    l.rotation.y = B.yaw || 0;
    d.m.value = a;
    d.r.value = B.r;
    d.w.value = B.w || 1;
    d.h.value = B.h || 0.6;
    d.a.value = B.a ?? 1;
    d.s.value = B.r + 1;
    d.c.value.set(B.c || "#ffeacb");
  };

  const reset = () => {
    used = 0;
    for (const a of markers) {
      a.visible = false;
    }
  };

  return {
    begin: reset,
    off: reset,
    disc: (a, c, r, B) =>
      placeMarker(0, a, c, {
        ...B,
        r,
      }),
    line: (a, c, r, B, l, d) =>
      placeMarker(1, a, c, {
        ...d,
        yaw: r + Math.PI,
        r: B,
        w: l,
      }),
    cone: (a, c, r, B, l, d) =>
      placeMarker(2, a, c, {
        ...d,
        yaw: r + Math.PI,
        r: B,
        h: l,
      }),
    dash: (a, c, r, B) =>
      placeMarker(3, a, c, {
        ...B,
        r,
      }),
  };
}

export function getIndicator(champ, key) {
  const fo = app.hud?.my?.()?.f ? 1 : 0;
  const t = "df".includes(key) ? key : champ + key + fo;

  if (key === "r" && CHAMPIONS[champ].r.ind2 && app.hud?.my?.()?.ag?.[3]) {
    return CHAMPIONS[champ].r.ind2;
  }

  if (indicatorCache.has(t)) {
    return indicatorCache.get(t);
  }

  let i;

  if (!"df".includes(key) && getAbility(champ, key, fo).ind) {
    indicatorCache.set(t, (i = getAbility(champ, key, fo).ind));
    return i;
  }

  if (key === "d") {
    i = {
      t: "line",
      len: 4.6,
      w: 0.35,
      stop: 1,
    };
  } else if (key === "f") {
    i = {
      t: "self",
      r: 1.2,
    };
  } else {
    const n = CHAMPIONS[champ][key];
    const s = String(n.go).replace(/\s+/g, "");
    const o = (l) => {
      const d = s.match(l);
      return d ? +d[1] : null;
    };
    const a = s.match(/\.cone\(\w+,\w+,\w+,([\d.]+),([\d.]+)/);
    const c = o(/[{,]r:([\d.]+)/);
    const r = /\.aim\(/.test(s);
    const B = o(/land:\{r:([\d.]+)/);
    if (a) {
      i = {
        t: "cone",
        len: +a[1],
        h: +a[2],
      };
    } else if (n.aimAt) {
      i = {
        t: "pick",
        len: n.range,
      };
    } else if (n.range) {
      if (/\.shot\(/.test(s) && !r) {
        i = {
          t: "line",
          len: Math.min(n.range, 40),
          w: Math.max(0.3, c || 0.5),
        };
      } else if (/\.(?:dash|blink)\(/.test(s)) {
        i = {
          t: "line",
          len: n.range,
          w: 0.5,
          stop: 1,
          land: B,
        };
      } else if (r) {
        i = {
          t: "spot",
          len: n.range,
          r: c || 1.6,
        };
      } else if (/\.ally\(/.test(s)) {
        i = {
          t: "pick",
          len: n.range,
          ally: 1,
        };
      } else {
        i =
          n.range < 7
            ? {
                t: "self",
                r: c || n.range,
              }
            : {
                t: "spot",
                len: n.range,
                r: c || 1.6,
              };
      }
    } else {
      i = {
        t: "self",
        r: c || 1.3,
      };
    }
  }

  indicatorCache.set(t, i);
  return i;
}

export function drawIndicators(match, me, dt) {
  const markers = app.stage.aim;
  markers.begin();

  for (const Q of match.clicks) {
    Q.t += dt * 2.6;
    if (Q.t < 1) {
      markers.disc(Q.x, Q.z, Q.r * (REDUCED_MOTION ? 1 : 1.15 - Q.t * 0.75), {
        c: Q.c,
        a: 1 - Q.t,
      });
    }
  }

  match.clicks = match.clicks.filter((Q) => Q.t < 1);

  if (!me || match.over >= 0) {
    return;
  }

  if (match.amove) {
    markers.dash(me.x, me.z, CHAMPIONS[me.champ].range + 0.3, {
      c: "#ff6a55",
      a: 0.9,
    });
  }

  const aim = match.aim;

  if (!aim) {
    const Q = match.hover;
    if (Q && !app.touch) {
      markers.disc(
        Q.x,
        Q.z,
        {
          c: 0.95,
          m: 0.6,
          t: 1.7,
          n: 3.3,
          j: 1.5,
          b: 2.2,
          s: 0.8,
        }[Q.kind],
        {
          c: "#ff5a48",
          a: 0.75,
        },
      );
    }
    return;
  }

  const indicator = getIndicator(me.champ, aim.k);
  const point = aimPoint(match, me);
  const dx = point.x - me.x;
  const dz = point.z - me.z;
  const length = Math.hypot(dx, dz);
  const yaw = length < 0.05 ? me.yaw : Math.atan2(dx, dz);
  const ready = castBlockReason(aim.k) === true && !aim.off;
  const lineColor = ready ? "#ffeacb" : "#8f8376";
  const hitColor = ready ? "#ff5a48" : "#8f8376";
  const reach = Math.min(length, indicator.len || 0);
  const endX = me.x + Math.sin(yaw) * reach;
  const endZ = me.z + Math.cos(yaw) * reach;

  if (indicator.len && indicator.len < 30) {
    markers.dash(me.x, me.z, indicator.len, {
      c: lineColor,
      a: 0.65,
    });
  }

  if (indicator.t === "line") {
    markers.line(me.x, me.z, yaw, indicator.stop ? Math.max(1.2, reach) : indicator.len, indicator.w, {
      c: hitColor,
      a: 0.95,
    });
    if (indicator.land) {
      markers.disc(endX, endZ, indicator.land, {
        c: hitColor,
        a: 0.9,
      });
    }
  } else if (indicator.t === "cone") {
    markers.cone(me.x, me.z, yaw, indicator.len, indicator.h, {
      c: hitColor,
    });
  } else if (indicator.t === "self") {
    markers.disc(me.x, me.z, indicator.r, {
      c: hitColor,
    });
  } else if (indicator.t === "pick") {
    const Q = nearestTarget(point.x, point.z, indicator.ally, 3);
    markers.disc(Q ? Q.x : endX, Q ? Q.z : endZ, 1, {
      c: hitColor,
    });
  } else if (indicator.t === "draw") {
    const P = (aim.pts ||= []);
    const L = P.at(-1);
    if (aim.via !== "click" && (!L || Math.hypot(L[0] - point.x, L[1] - point.z) > 0.16) && P.length < 260) {
      P.push([point.x, point.z]);
    }
  } else if (indicator.t === "wall") {
    markers.line(
      endX - Math.cos(yaw) * indicator.r * 0 + Math.sin(yaw + Math.PI / 2) * -indicator.r,
      endZ + Math.cos(yaw + Math.PI / 2) * -indicator.r,
      yaw + Math.PI / 2,
      indicator.r * 2,
      0.4,
      {
        c: hitColor,
        a: 0.95,
      },
    );
  } else {
    markers.disc(endX, endZ, indicator.r, {
      c: hitColor,
    });
  }
}

export const aimPoint = (match, me) => {
  const t = match.aim;
  if (t?.via === "touch") {
    const i = getIndicator(me.champ, t.k);
    const n = Math.min(12, i.len || 3);
    const [dirX, dirZ] = screenToWorld(t.dx, t.dy);
    return t.moved
      ? {
          x: me.x + dirX * n,
          z: me.z + dirZ * n,
        }
      : autoAim(t.k, me);
  }
  return (
    screenToGround(pointer.x, pointer.y) || {
      x: me.x,
      z: me.z,
    }
  );
};

export const nearestTarget = (x, z, allies, range, accept) => {
  const s = app.match.info.roster[app.match.info.me].team;
  let o = null;
  let a = range;
  for (const c of units) {
    if ((allies ? c.team !== s || c.kind !== "c" : c.team === s || c.flags & 512) || (accept && !accept(c))) {
      continue;
    }
    const r = Math.hypot(c.x - x, c.z - z) - (c.kind === "n" ? 2.5 : c.kind === "t" ? 1 : 0);
    if (r < a) {
      a = r;
      o = c;
    }
  }
  return o;
};

export function autoAim(key, me) {
  const t = getIndicator(me.champ, key);
  const i = "df".includes(key) ? null : getAbility(me.champ, key, me.flags & 16384);
  const [stickX, stickZ] = screenToWorld(joystick.x, joystick.y);
  const n = joystick.on
    ? {
        x: me.x + stickX * 6,
        z: me.z + stickZ * 6,
      }
    : {
        x: me.x + Math.sin(me.yaw) * 5,
        z: me.z + Math.cos(me.yaw) * 5,
      };
  if (!i) {
    return n;
  }
  const s = Math.max(3, Math.min(14, t.len || t.r || 3)) + 1;
  if (i.use === "flee" || i.use === "fast") {
    return n;
  }
  if (t.ally || (!i.use && !i.aimAt && ["heal", "zone", "shield"].includes(i.i))) {
    let o = me;
    for (const a of units) {
      if (
        a.kind === "c" &&
        a.team === me.team &&
        Math.hypot(a.x - me.x, a.z - me.z) < s &&
        a.hp / a.max < o.hp / o.max - 0.05
      ) {
        o = a;
      }
    }
    return o;
  }
  return (
    nearestTarget(me.x, me.z, 0, s, (o) => o.kind === "c") ||
    nearestTarget(me.x, me.z, 0, s, (o) => "jb".includes(o.kind)) ||
    nearestTarget(me.x, me.z, 0, s, (o) => o.kind === "m") ||
    n
  );
}
