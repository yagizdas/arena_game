import { world } from "../current-map.js";

export const MAX_PARTS = 12;
export const MAX_DEBRIS = 10;

export const TURRET_PART = {
  body: 0,
  sign: 1,
  turret: 2,
  arm: 3,
  plA: 4,
  plB: 5,
  legL: 6,
  legR: 7,
  bag: 8,
  spin: 9,
  plot: 10,
  board: 11,
};

export const NEXUS_PART = {
  body: 0,
  plA: 4,
  plB: 5,
  glasses: 6,
  ring: 7,
  sol: 8,
  spin: 9,
  plot: 10,
  sign: 11,
};

export const SURFACE = {
  plain: 0,
  win: 1,
  team: 2,
  glow: 3,
  sign: 4,
  flag: 5,
  glass: 6,
  mesh: 7,
  grid: 8,
};

export const SIGN_ATLAS = {
  ada: [0, 0.75, 1, 1],
  tas: [0, 0.5, 1, 0.75],
  bilgi: [0, 0.25, 0.72, 0.5],
  yaz: [0, 0, 0.72, 0.25],
  ver: [0.74, 0, 0.86, 0.5],
  ver2: [0.88, 0, 1, 0.5],
};

export const signTexts = () =>
  world.currentMap
    ? ["PFC", "TAVUK BİTTİ!", "YEDİTEPE", "ÜNİVERSİTESİ", "YAZ", "TATİLİ!", "PFC", "TAVUK"]
    : ["ADAKULE", "TAŞINDIK!", "BİLGİ", "ÜNİVERSİTESİ", "DERSLER", "İPTAL!", "ADAKULE", "BİLGİ"];
