import { updateMasterVolume } from "../audio/context.js";
import { music, musicContext, updateMusicVolume } from "../audio/music.js";
import { openHistory } from "./history.js";
import { endMatch, togglePause } from "./match.js";
import { createSessionEvents, joinRoom, leaveSession, renderRoom, returnToRoom } from "./rooms.js";
import { BOT_LEVELS, CHAMPION_IDS, TEAM_SIZES, app, portraitCache, roomOptions, settings } from "./state.js";
import { $, $$, REDUCED_MOTION, bodyEl, createEl } from "../core/dom.js";
import { clamp } from "../core/math.js";
import { localStore, parseJson } from "../core/storage.js";
import { CHAMPIONS } from "../data/champions/index.js";
import { hostSession } from "../net/host.js";
import { normalizeRoomCode } from "../net/ids.js";
import { cleanChat, cleanName } from "../net/text.js";
import { MAP_NAMES } from "../render/current-map.js";
import { ICONS, iconSvg } from "../ui/icons.js";
import { portraitPainter } from "../ui/portraits.js";

export function showMessage(title, text, onOk) {
  $("#msgh").textContent = title;
  $("#msgp").textContent = text;
  $("#msg").hidden = false;
  $("#msgok").onclick = () => {
    $("#msg").hidden = true;
    onOk?.();
  };
  $("#msgok").focus();
}

export function showView(name) {
  const e = app.view;
  app.view = name;
  for (const t of $$("section[data-view]")) {
    t.hidden = t.dataset.view !== name;
  }
  $("#side").scrollTop = 0;
  if (e !== name) {
    $(`#v-${name} h2`)?.focus({
      preventScroll: true,
    });
  }
}

function createSegment(name, options, value, onChange) {
  const n = $(`[data-seg=${name}]`);
  n.setAttribute("role", "radiogroup");
  n.setAttribute("aria-label", n.previousElementSibling.textContent);
  options.forEach(([s, o]) => {
    const a = createEl("label");
    const c = createEl("input");
    c.type = "radio";
    c.name = name;
    c.value = s;
    c.addEventListener("change", () => onChange(s));
    a.append(c, createEl("span", "", o));
    n.append(a);
  });
  return () => {
    for (const s of n.querySelectorAll("input")) {
      s.checked = +s.value === value();
    }
  };
}

export function selectChampion(champ, silent) {
  app.champion = champ;
  const t = CHAMPIONS[champ];
  localStore.set("champ", champ);
  $("#cname").textContent = t.name;
  $("#crole").textContent = t.role;
  $("#cabout").textContent = t.about;
  $("#cskills").replaceChildren(
    ...["q", "w", "e", "r"].map((i) => {
      const n = t[i];
      const s = createEl("li");
      const o = createEl("span", "tile" + (i === "r" ? " ult" : ""));
      o.innerHTML = iconSvg(ICONS[n.ic] || ICONS[n.i] || ICONS.star);
      o.append(createEl("kbd", "", i.toUpperCase()));
      const a = createEl("div");
      a.append(createEl("b", "", n.n), createEl("p", "", n.d));
      s.append(o, a);
      return s;
    }),
  );
  for (const i of $$("#strip button")) {
    const n = i.dataset.id === champ;
    i.setAttribute("aria-checked", n);
    i.tabIndex = n ? 0 : -1;
    if (n && !silent) {
      i.scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: REDUCED_MOTION ? "auto" : "smooth",
      });
    }
  }
  if (!silent) {
    app.session?.pick?.(champ);
  }
}

export const playerName = () => cleanName($("#name").value || localStore.get("name") || "");
const roomLink = (code) => `${location.href.split("#")[0]}#oda=${code}`;

export const clearRoomHash = () => {
  if (location.hash) {
    history.replaceState(null, "", location.pathname + location.search);
  }
};

export function initMenu() {
  for (const c of $$("[data-go]")) {
    c.addEventListener("click", () => showView(c.dataset.go));
  }

  const nameInputs = [$("#name"), $("#name2")];

  for (const c of nameInputs) {
    c.value = localStore.get("name") || "";
    c.addEventListener("input", () => {
      localStore.set("name", c.value.slice(0, 16));
      nameInputs.forEach((r) => r !== c && (r.value = c.value));
    });
  }

  const sizeOptions = TEAM_SIZES.map((c) => [c, `${c}v${c}`]);
  const levelOptions = BOT_LEVELS.map((c, r) => [r, c]);
  const mapOptions = MAP_NAMES.map((c, r) => [r, c]);

  portraitCache.map = createSegment(
    "map",
    mapOptions,
    () => roomOptions.map,
    (c) => {
      roomOptions.map = c;
      localStore.set("map", c);
    },
  );

  portraitCache.map();

  portraitCache.rmap = createSegment(
    "rmap",
    mapOptions,
    () => app.session?.map | 0,
    (c) => {
      app.session?.config?.({
        map: c,
      });
      portraitCache.rmap();
    },
  );

  portraitCache.size = createSegment(
    "size",
    sizeOptions,
    () => roomOptions.size,
    (c) => {
      roomOptions.size = c;
      localStore.set("size", c);
    },
  );

  portraitCache.skill = createSegment(
    "skill",
    levelOptions,
    () => roomOptions.skill,
    (c) => {
      roomOptions.skill = c;
      localStore.set("skill", c);
    },
  );

  portraitCache.size();
  portraitCache.skill();

  portraitCache.rsize = createSegment(
    "rsize",
    sizeOptions,
    () => app.session?.size,
    (c) => {
      app.session?.config?.({
        size: c,
      });
      portraitCache.rsize();
    },
  );

  portraitCache.rskill = createSegment(
    "rskill",
    levelOptions,
    () => app.session?.skill,
    (c) =>
      app.session?.config?.({
        skill: c,
      }),
  );

  const champStrip = $("#strip");

  for (const c of CHAMPION_IDS) {
    const r = createEl("button");
    r.type = "button";
    r.dataset.id = c;
    r.setAttribute("role", "radio");
    r.append(portraitPainter.copy(c, 84), createEl("span", "", CHAMPIONS[c].name.replace(/ Kaan$/, "")));
    r.insertAdjacentHTML(
      "beforeend",
      '<svg class="loop" viewBox="0 0 100 100" aria-hidden="true"><path d="M22 20C50-2 96 14 95 52S58 99 32 92 0 52 14 28 52 3 74 12"/></svg>',
    );
    r.setAttribute("aria-label", CHAMPIONS[c].name);
    r.addEventListener("click", () => selectChampion(c));
    champStrip.append(r);
  }

  champStrip.addEventListener("keydown", (c) => {
    const r = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }[c.key];
    if (r) {
      c.preventDefault();
      selectChampion(
        CHAMPION_IDS[(CHAMPION_IDS.indexOf(app.champion) + r + CHAMPION_IDS.length) % CHAMPION_IDS.length],
      );
      $("#strip [aria-checked=true]").focus();
    }
  });

  let n = null;
  const turntable = $("#turn");

  turntable.addEventListener("pointerdown", (c) => {
    n = [c.clientX, app.lobby.yaw0];
    try {
      turntable.setPointerCapture(c.pointerId);
    } catch {}
  });

  turntable.addEventListener("pointermove", (c) => {
    if (n) {
      app.lobby.yaw0 = n[1] + (c.clientX - n[0]) * 0.012;
    }
  });

  for (const c of ["pointerup", "pointercancel"]) {
    turntable.addEventListener(c, () => {
      n = null;
    });
  }

  $("#play").addEventListener("click", () => {
    leaveSession();
    app.session = hostSession(
      {
        name: playerName(),
        champ: app.champion,
        size: roomOptions.size,
        skill: roomOptions.skill,
        map: roomOptions.map,
      },
      createSessionEvents(),
    );
    app.session.start();
  });

  $("#mkroom").addEventListener("click", () => {
    leaveSession();
    app.session = hostSession(
      {
        name: playerName(),
        champ: app.champion,
        size: 3,
        skill: roomOptions.skill,
        online: true,
        map: roomOptions.map,
      },
      createSessionEvents(),
    );
    showView("room");
    renderRoom(app.session.view());
  });

  $("#code").addEventListener("input", (c) => {
    c.target.value = normalizeRoomCode(c.target.value);
  });

  $("#joinform").addEventListener("submit", (c) => {
    c.preventDefault();
    const r = normalizeRoomCode($("#code").value);
    if (r.length < 5) {
      $("#joinsay").textContent = "Kod beş harf olacak.";
      $("#code").focus();
      return;
    }
    const B = parseJson(localStore.get("last"));
    joinRoom(r, B?.code === r && B.tok, true);
  });

  $("#joinback").addEventListener("click", () => {
    leaveSession();
    showView("home");
  });

  $("#rleave").addEventListener("click", () => {
    leaveSession();
    showView("home");
  });

  $("#rstart").addEventListener("click", () => app.session?.start?.());

  $("#copy").addEventListener("click", async () => {
    const c = roomLink(app.session.code);
    let r = false;
    try {
      await navigator.clipboard.writeText(c);
      r = true;
    } catch {
      const B = createEl("textarea");
      B.value = c;
      bodyEl.append(B);
      B.select();
      try {
        r = document.execCommand("copy");
      } catch {}
      B.remove();
    }
    $("#copy").textContent = r ? "Kopyalandı" : "Kopyalanamadı";
    setTimeout(() => {
      $("#copy").textContent = "Linki kopyala";
    }, 1800);
  });

  $("#rchat form").addEventListener("submit", (c) => {
    c.preventDefault();
    const r = c.target.querySelector("input");
    const B = cleanChat(r.value);
    if (B) {
      app.session?.chat?.(B);
    }
    r.value = "";
  });

  $("#how").addEventListener("click", () => toggleHelp(true));
  $("#his").addEventListener("click", openHistory);
  $("#p-how").addEventListener("click", () => toggleHelp(true));

  for (const c of $$("[data-close]")) {
    c.addEventListener("click", () => {
      if (c.dataset.close === "shop") {
        app.hud.shop(false);
      } else if (c.dataset.close === "history") {
        $("#history").hidden = true;
        $("#his").focus({ preventScroll: true });
      } else {
        toggleHelp(false);
      }
    });
  }

  $("#p-go").addEventListener("click", () => togglePause(false));
  $("#p-quit").addEventListener("click", goHome);
  $("#e-quit").addEventListener("click", goHome);

  $("#p-lobby").addEventListener("click", () => {
    app.session?.toLobby?.();
  });

  $("#e-again").addEventListener("click", () => {
    if (app.session?.online) {
      if (app.session.host) {
        app.session.toLobby();
      } else {
        returnToRoom();
      }
    } else {
      app.session.toLobby();
      app.session.start();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (musicContext && music.want && music.el[music.want]) {
      if (document.hidden && !app.session?.online) {
        music.el[music.want].pause();
      } else {
        updateMusicVolume();
      }
    }
  });

  document.addEventListener("click", (c) => {
    if (c.target.closest("button, label.sw")) {
      app.match?.fx?.sound.play("click");
    }
  });

  music.on = localStore.get("muz") !== "0";
  music.vol = clamp(+(localStore.get("muzv") ?? 50) || 0, 0, 100) / 100;

  {
    const c = $("#s-muz");
    const v_ = $("#s-muzv");
    const q = () => v_.style.setProperty("--v", music.vol * 100 + "%");
    c.checked = music.on;
    v_.value = music.vol * 100;
    q();
    c.addEventListener("change", () => {
      music.on = c.checked;
      localStore.set("muz", c.checked ? "1" : "0");
      return updateMusicVolume();
    });
    v_.addEventListener("input", () => {
      music.vol = +v_.value / 100;
      localStore.set("muzv", v_.value);
      q();
      if (!music.on) {
        music.on = c.checked = true;
        localStore.set("muz", "1");
      }
      return updateMusicVolume();
    });
  }

  const volumeSlider = $("#s-vol");

  const showVolume = () => {
    volumeSlider.style.setProperty("--v", settings.vol + "%");
    updateMasterVolume();
  };

  volumeSlider.value = settings.vol;
  showVolume();

  volumeSlider.addEventListener("input", () => {
    settings.vol = +volumeSlider.value;
    localStore.set("vol", volumeSlider.value);
    showVolume();
    if (!settings.snd) {
      $("#s-snd").click();
    }
  });

  volumeSlider.addEventListener("change", () => app.match?.fx?.sound.play("buy"));

  for (const [c, r] of [
    ["snd", "#s-snd"],
    ["fast", "#s-fast"],
    ["cam", "#s-cam"],
  ]) {
    const B = $(r);
    B.checked = settings[c];
    B.addEventListener("change", () => {
      settings[c] = B.checked;
      localStore.set(c, B.checked ? "1" : "0");
      if (c === "snd" && app.match?.fx) {
        app.match.fx.sound.on = B.checked;
      }
      if (c === "cam" && app.match) {
        app.match.lock = B.checked;
      }
    });
  }
}

let helpReturnFocus = null;

export function toggleHelp(open) {
  $("#help").hidden = !open;
  if (open) {
    helpReturnFocus = document.activeElement;
    $("#help h2").focus({
      preventScroll: true,
    });
    $("#help").scrollTop = 0;
  } else {
    helpReturnFocus?.focus?.({
      preventScroll: true,
    });
  }
}

const goHome = () => {
  leaveSession();
  endMatch();
  showView("home");
};

export const ERROR_MESSAGES = {
  broker: [
    "Buluşma sunucusuna ulaşılamadı",
    "Oda kurmak ve katılmak için internet gerekiyor. Bağlantını kontrol edip tekrar dene.",
  ],
  taken: ["Oda kurulamadı", "Bir daha dene, bu sefer olur."],
  nocode: [
    "Böyle bir oda yok",
    "Kod yanlış olabilir ya da odayı kuran çıkmıştır. Kurucunun sekmesi açık kalmalı.",
  ],
  p2p: [
    "Doğrudan bağlantı kurulamadı",
    "Bu oyunun sunucusu yok, bilgisayarlar birbirine doğrudan bağlanıyor. Bazı okul, iş ve mobil ağlar buna izin vermiyor. Başka bir Wi-Fi ya da telefon internetini paylaşmayı deneyin, VPN açıksa kapatın.",
  ],
  version: ["Sürümler farklı", "Birinizin sayfası eski kalmış. İkiniz de sayfayı yenileyip tekrar deneyin."],
  full: ["Oda dolu", "Boş yer kalmamış. Kurucu takım boyutunu büyütebilir."],
  dup: ["Bu oda başka sekmede açık", "Aynı odaya iki sekmeden girilmiyor."],
  kicked: ["Odadan çıkarıldın", "Kurucu seni odadan çıkardı."],
  host: ["Kurucu ayrıldı", "Oyunu kuran çıkınca maç bitiyor. Yeni bir oda kurabilirsiniz."],
  broken: ["Bağlantı bozuldu", "Karşıdan anlaşılmayan veri geldi. Sayfayı yenileyip tekrar deneyin."],
};
