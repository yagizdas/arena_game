// Baked character models. v = vertex count, i = index count, d = gzipped geometry (base64), t = texture (data URL).
// The byte layout is the one loadRigs() in champion-rig.js reads.
import barisGeometry from "../../../assets/models/baris.geo.gz";
import barisTexture from "../../../assets/textures/baris.webp";
import berkayGeometry from "../../../assets/models/berkay.geo.gz";
import berkayTexture from "../../../assets/textures/berkay.webp";
import boraGeometry from "../../../assets/models/bora.geo.gz";
import boraTexture from "../../../assets/textures/bora.webp";
import cihanGeometry from "../../../assets/models/cihan.geo.gz";
import cihanTexture from "../../../assets/textures/cihan.webp";
import emreGeometry from "../../../assets/models/emre.geo.gz";
import emreTexture from "../../../assets/textures/emre.webp";
import kaanGeometry from "../../../assets/models/kaan.geo.gz";
import kaanTexture from "../../../assets/textures/kaan.webp";
import kemalGeometry from "../../../assets/models/kemal.geo.gz";
import kemalTexture from "../../../assets/textures/kemal.webp";
import mehmetGeometry from "../../../assets/models/mehmet.geo.gz";
import mehmetTexture from "../../../assets/textures/mehmet.webp";
import ozanGeometry from "../../../assets/models/ozan.geo.gz";
import ozanTexture from "../../../assets/textures/ozan.webp";

export const RIG_DATA = {
  Baris: { v: 10773, i: 35202, d: barisGeometry, t: barisTexture },
  Berkay: { v: 11325, i: 37095, d: berkayGeometry, t: berkayTexture },
  Bora: { v: 7491, i: 21105, d: boraGeometry, t: boraTexture },
  Cihan: { v: 15153, i: 33645, d: cihanGeometry, t: cihanTexture },
  Emre: { v: 10615, i: 31677, d: emreGeometry, t: emreTexture },
  Kaan: { v: 14275, i: 37614, d: kaanGeometry, t: kaanTexture },
  Kemal: { v: 13404, i: 32214, d: kemalGeometry, t: kemalTexture },
  Mehmet: { v: 23956, i: 49593, d: mehmetGeometry, t: mehmetTexture },
  Ozan: { v: 7472, i: 26571, d: ozanGeometry, t: ozanTexture },
};
