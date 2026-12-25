import { NeutralToneMapping, PCFShadowMap } from "three";
import { loadGame } from "./client/loading.js";
import { selectChampion, showMessage } from "./client/menu.js";
import { sendCommand } from "./client/commands.js";
import { app } from "./client/state.js";
import * as state from "./client/state.js";
import { $, bodyEl } from "./core/dom.js";
import { createPost } from "./render/post.js";
import { installSurfaceLook } from "./render/surface.js";

// Test handles; esbuild drops this from the published page.
if (__DEBUG__) {
  window.arena = { ...state, selectChampion, sendCommand };
}

if (app.renderer) {
  app.renderer.toneMapping = NeutralToneMapping;
  app.renderer.toneMappingExposure = 1;
  installSurfaceLook();
  app.post = createPost(app.renderer);
  app.renderer.shadowMap.enabled = true;
  app.renderer.shadowMap.type = PCFShadowMap;
  loadGame().catch((A) => {
    console.error(A);
    $("#load").hidden = true;
    showMessage("Bir şey ters gitti", "Sayfayı yenilemeyi dene.", () => location.reload());
  });
} else {
  bodyEl.classList.remove("loading");
  $("#load").remove();
  $("#menu").hidden = true;
  showMessage(
    "Tarayıcın 3B çizemiyor",
    "Bu oyun WebGL ister. Başka bir tarayıcı dene ya da tarayıcı ayarlarından donanım hızlandırmayı aç.",
  );
  $("#msgok").hidden = true;
}
