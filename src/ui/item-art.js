// Hand-drawn item pictures, 64 by 64. `shape` has an outline, `line` is only a stroke,
// `glint` is a highlight without an outline.
const INK = "#2a140a";
const shape = (d, fill, width = 2.4) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const line = (d, color, width = 3) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const outlined = (d, color, width = 4) => line(d, INK, width + 4) + line(d, color, width);
const dot = (x, y, r, fill, width = 2.4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const spot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const glint = (d, alpha = 0.45, width = 3) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${alpha}" stroke-width="${width}"/>`;

export const ITEM_ART = {
  // cold nuggets in a paper tray
  simit:
    shape("M14 30q-3-13 10-14 9-1 10 8 0 9-9 11-9 2-11-5Z", "#d88f35") +
    shape("M31 27q0-12 11-12 12 1 11 12-1 10-11 10-10 0-11-10Z", "#e8a548") +
    shape("M22 36q1-10 12-10 11 1 10 11-1 9-11 9-11 0-11-10Z", "#c97b28") +
    shape("M7 37h50l-6 18H13Z", "#fff4dc") +
    shape("M9 43h46l-2 6H11Z", "#e2342b", 0.01) +
    spot(21, 23, 1.6, "#8a4a12") +
    spot(27, 28, 1.4, "#8a4a12") +
    spot(43, 24, 1.6, "#a35c18") +
    spot(33, 33, 1.5, "#7d420f") +
    glint("M18 22q3-4 7-3M37 20q3-2 6-2"),
  // open-toe slipper
  terlik:
    shape("M12 41q-4-20 8-31 8-7 15 1 5 7 1 18-3 8 1 17 2 10-9 11-12 1-16-16Z", "#4f7fc9") +
    shape("M16 39q-3-17 6-25 6-5 10 1 4 6 0 15-3 8 1 17 1 7-6 7-9 0-11-15Z", "#8fb4ea", 0.01) +
    shape("M10 26q12-13 28-4l1 13q-13-10-27 3Z", "#e2342b") +
    shape("M22 24l4-3 4 3 1 5-5 4-5-4Z", "#ffd23e", 2) +
    line("M46 14q6 3 5 10M52 34q4 5 1 11", "#ffeacb", 3) +
    glint("M14 26q9-7 18-4"),
  // claw hammer
  kasik:
    outlined("M30 24L16 55", "#c98a42", 7) +
    shape("M12 13q12-7 27-1l12 4q6 5 2 13-6-7-14-7l-4 5-12-5-4 6-9-4Z", "#aebac4") +
    shape("M9 15l6-3 6 13-7 3Z", "#7f8c97") +
    glint("M24 13q8-2 15 3", 0.7) +
    line("M21 46l-3 7", "#8a5a24", 3),
  // paint brush
  kursun:
    outlined("M52 9L33 32", "#e0a53a", 6) +
    shape("M36 27l7 6-6 8-9-7Z", "#c9d2d8") +
    shape("M29 33l9 8q0 12-12 15-10 3-18-2 7-2 8-9 2-11 13-12Z", "#ff5ab0") +
    glint("M22 43q1-5 6-6", 0.6) +
    spot(50, 47, 4, "#4aa0ff") +
    spot(56, 39, 2.4, "#ffd23e"),
  // leather jacket
  atlet:
    shape("M22 9L8 18 5 47l9 2 2-14v21h32V35l2 14 9-2-3-29L42 9 32 16Z", "#3a2a30") +
    shape("M22 9l10 9-4 11-9-15Z", "#5a434c") +
    shape("M42 9L32 18l4 11 9-15Z", "#5a434c") +
    line("M33 26l-4 29", "#d9dfe3", 2.4) +
    line("M20 40h6M39 40h6", "#d9dfe3", 2.4) +
    glint("M12 22l-2 16M52 22l2 16", 0.3),
  // hard hat
  kapak:
    shape("M9 42Q8 14 32 13q24 1 23 29Z", "#ffc53a") +
    shape("M26 14q6-3 12 0v27H26Z", "#ffdd7a") +
    shape("M4 41h56q1 8-6 8H10q-7 0-6-8Z", "#f0a51e") +
    glint("M15 35q0-12 8-16", 0.7) +
    dot(32, 29, 5, "#e2342b"),
  // gaming mouse
  mandal:
    outlined("M32 18q0-9 9-8 8 1 11-6", "#3a3350", 3) +
    shape("M32 16q16 0 16 20 0 21-16 21T16 36q0-20 16-20Z", "#2f2740") +
    shape("M32 16q-15 1-16 18l16 2Z", "#ff3b6b") +
    shape("M32 16q15 1 16 18l-16 2Z", "#4aa0ff") +
    shape("M29 22h6v9h-6Z", "#fff4dc", 2) +
    line("M24 48q8 5 16 0", "#6cf07a", 3) +
    glint("M21 29q1-6 5-8", 0.6),
  // drip bag
  cay:
    line("M32 5v6", "#d5dde1", 4) +
    shape("M18 10h28v22q0 12-14 12T18 32Z", "#e4f6ff") +
    shape("M19 24h26v8q0 11-13 11T19 32Z", "#ffd76a", 0.01) +
    shape("M26 15h12v7H26Z", "#e2342b", 2) +
    line("M32 16.500v4M30 18.500h4", "#fff", 1.8) +
    outlined("M32 45v6q0 6 8 6h10", "#bfeaf4", 2.5) +
    glint("M23 14v16", 0.8),
  // light-up sneaker
  bayramlik:
    shape("M8 18l12-3q5 10 14 13 18 3 22 13v6H8Z", "#f2f6fb") +
    shape("M8 18l12-3 4 6-8 10H8Z", "#7a4ad6") +
    line("M27 25l6-5M33 28l6-5M39 31l5-4", "#7a4ad6", 3) +
    shape("M7 42h50q2 9-5 9H11q-5 0-4-9Z", "#2f2740") +
    line("M11 46.500h10", "#ff3b6b", 3) +
    line("M24 46.500h10", "#ffe14a", 3) +
    line("M37 46.500h14", "#3bd8ff", 3) +
    line("M4 58h20M32 58h12", "#ffeacb", 2.5) +
    glint("M12 23l2 8", 0.5),
  // steel toe boot
  takunya:
    shape("M16 7h20v24q18 1 21 15v4H14Z", "#a9643a") +
    shape("M38 33q17 2 19 15H40q-4-8-2-15Z", "#aebac4") +
    shape("M12 48h46v8H12Z", "#3a2a24") +
    shape("M14 7h24v8H14Z", "#d98a52") +
    line("M22 21h12M22 27h12M23 33h12", "#ffe0a8", 3) +
    glint("M46 38q5 2 6 6", 0.8),
  // I-beam with rivets
  oklava:
    shape("M9 12h46v11H38v18h17v11H9V41h17V23H9Z", "#8797a6") +
    shape("M9 12h46v4H9ZM9 41h46v4H9Z", "#b8c6d2", 0.01) +
    [15, 24, 40, 49].map((x) => spot(x, 19.5, 2, "#3f4a55") + spot(x, 48.5, 2, "#3f4a55")).join("") +
    line("M32 26v13", "#5f6f7d", 3) +
    line("M12 58l8-3M44 58l8-2", "#ff9a3a", 3),
  // spicy drumstick
  doner:
    outlined("M22 42L12 52", "#fff4dc", 6) +
    dot(9, 51, 4.5, "#fff4dc") +
    dot(13, 56, 4.5, "#fff4dc") +
    shape("M20 40q-3-22 16-31 14-5 20 7 5 14-7 23-11 8-22 7Z", "#c8651e") +
    shape("M27 32q0-14 12-19 9-3 12 5 2 9-7 14-9 5-17 0Z", "#e8953a", 0.01) +
    spot(36, 22, 2, "#7d1f12") +
    spot(44, 18, 1.8, "#7d1f12") +
    spot(42, 29, 1.8, "#7d1f12") +
    glint("M31 20q3-6 9-8", 0.6),
  // power drill
  matkap:
    shape("M7 14h31q6 0 6 6v5q0 5-6 5H7Z", "#2b9c93") +
    shape("M13 29h13l-3 25H9Z", "#1f6f6a") +
    shape("M7 48h20v9H7Z", "#ff8b2b") +
    shape("M44 18h6v9h-6Z", "#3a434b") +
    shape("M50 20l12 2.500L50 25Z", "#d9dfe3", 2) +
    shape("M26 30h4q0 6-5 7Z", "#e2342b", 2) +
    line("M13 20h12M13 24h8", "#bff0ea", 2.5) +
    glint("M12 17h22", 0.5, 2),
  // loot case, cracked open with light inside
  piyango:
    `<path d="M32 28L8 4M32 28L24 2M32 28L41 2M32 28L57 5" stroke="#ffe27a" stroke-opacity=".75" stroke-width="5"/>` +
    shape("M8 30L13 15h38l5 15Z", "#8a4ad6") +
    shape("M7 30h50v25H7Z", "#5f2fa8") +
    shape("M7 30h50v7H7Z", "#ffd23e") +
    shape("M25 33h14v13H25Z", "#e0a53a") +
    line("M32 38v4", INK, 3.5) +
    line("M14 43v8M50 43v8", "#a77be8", 3),
  // scalpel
  maket:
    outlined("M12 55L34 32", "#5fd0c0", 7) +
    shape("M32 26l7 7 4-4Q56 18 57 6 42 10 34 22Z", "#dfe8ee") +
    line("M18 44l5 5M23 39l5 5", "#2a8f84", 3) +
    glint("M41 21q6-7 11-10", 0.95) +
    spot(49, 46, 3.5, "#e2342b") +
    spot(55, 53, 2.2, "#e2342b"),
  // gold chain with a big pendant
  anne:
    `<path d="M10 7q0 28 22 32 22-4 22-32" fill="none" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M10 7q0 28 22 32 22-4 22-32" fill="none" stroke="#ffd23e" stroke-width="4.5" stroke-dasharray="5 4"/>` +
    shape("M16 36h32v20H16Z", "#ffc53a") +
    shape("M19 39h26v14H19Z", "#e09a1e", 1.5) +
    line("M24 50v-8l4 5 4-5v8M38 42v8M38 46h4", "#fff6d0", 2.6) +
    glint("M19 36.500h12", 0.9, 2) +
    line("M55 31v6M52 34h6", "#fff6d0", 2.4),
  // hot motherboard
  kombi:
    [16, 26, 38, 48].map((x) => line(`M${x} 5v8M${x} 51v8`, "#e0b24a", 4)).join("") +
    shape("M9 11h46v42H9Z", "#1f8a4a") +
    line("M14 18h10v6M50 46H40v-6M14 44h8M50 20h-8", "#9ff0a8", 2.2) +
    shape("M21 21h22v22H21Z", "#3a434b") +
    shape("M32 40q-9-1-8-9 1-5 4-7 0 4 3 4 0-6 5-10 0 6 4 10 3 11-8 12Z", "#ff7a2a", 2) +
    shape("M32 39q-4-1-3-5 1-3 4-5 0 4 2 5 1 5-3 5Z", "#ffe27a", 0.01),
  // first aid kit
  semaver:
    outlined("M23 17q0-8 9-8t9 8", "#8c979d", 4) +
    shape("M6 17h52v36H6Z", "#e2342b") +
    shape("M6 17h52v8H6Z", "#ff6a5a") +
    dot(32, 37, 12, "#fff8ec") +
    shape("M29.5 29h5v5.500H40v5h-5.500V45h-5v-5.500H24v-5h5.500Z", "#e2342b", 0.01) +
    shape("M12 15h7v5h-7ZM45 15h7v5h-7Z", "#ffd23e", 2) +
    glint("M11 30v16", 0.4),
  // sparking charge cable
  priz:
    line("M23 7v11M38 7v11", "#d9dfe3", 5) +
    shape("M14 17h33v11q0 13-16 13T14 28Z", "#f4f8fa") +
    shape("M14 17h33v6H14Z", "#c9d2d8", 0.01) +
    outlined("M30 42q0 14 13 11 10-2 14 5", "#3f8dff", 4) +
    shape("M53 17l-9 15h7l-4 13 13-18h-7l5-10Z", "#ffe14a", 2) +
    glint("M19 26q1 7 6 9", 0.4) +
    shape("M25 25h11l-6 9Z", "#3f8dff", 0.01),
  // game pad
  kumanda:
    shape("M18 18h28q10 1 13 21 2 14-7 14-5 0-9-10H21q-4 10-9 10-9 0-7-14 3-20 13-21Z", "#e9e2f5") +
    shape("M18 24h5v5h5v5h-5v5h-5v-5h-5v-5h5Z", "#3a3350", 2) +
    dot(43, 25, 3.2, "#e2342b", 1.8) +
    dot(49, 31, 3.2, "#3f8dff", 1.8) +
    dot(43, 37, 3.2, "#ffd23e", 1.8) +
    dot(37, 31, 3.2, "#2f9a48", 1.8) +
    outlined("M32 18V9l6-4", "#3a3350", 2.5) +
    glint("M12 32q2-8 6-9", 0.9),
  // spiked bracelet
  tava:
    [
      [10, 24, -30],
      [21, 16, -12],
      [33, 13, 3],
      [45, 17, 18],
      [54, 25, 34],
    ]
      .map(
        ([x, y, a]) =>
          `<g transform="rotate(${a} ${x} ${y})">${shape(`M${x - 5} ${y + 9}L${x} ${y - 9}l5 18Z`, "#d9dfe3")}</g>`,
      )
      .join("") +
    shape("M5 33q27-19 54 0l-2 18q-25-17-50 0Z", "#2a2230") +
    line("M10 36q22-14 44 0", "#5a4a66", 2.5) +
    [15, 26, 38, 49].map((x) => dot(x, 40 - (x > 20 && x < 44 ? 4 : 0), 2.6, "#c9d2d8", 1.6)).join(""),
  // thick quilt
  yorgan:
    shape("M8 18q0-9 9-9h30q9 0 9 9v36H8Z", "#3f6fc9") +
    shape("M8 18q0-9 9-9h30q9 0 9 9v5H8Z", "#fff4dc") +
    line("M8 40l16-17 16 31M24 54l16-31 16 17M8 40l12 14M56 40L44 54", "#8fb4f0", 2.4) +
    shape("M8 23h48", "none") +
    [
      [16, 31],
      [32, 38],
      [48, 31],
    ]
      .map(([x, y]) => dot(x, y, 2.6, "#ffd23e", 1.6))
      .join("") +
    line("M46 3h7l-7 7h7", "#ffeacb", 2.4),
  // foaming flask
  kolonya:
    shape("M25 22h14v11l14 20q2 5-4 5H15q-6 0-4-5l14-20Z", "#e4f6ff") +
    shape("M20 43h24l8 11q1 3-3 3H15q-4 0-3-3Z", "#4fc0ff", 0.01) +
    dot(22, 20, 7, "#ffffff", 2) +
    dot(33, 15, 9, "#ffffff", 2) +
    dot(43, 21, 7, "#ffffff", 2) +
    dot(47, 9, 4, "#ffffff", 2) +
    shape("M23 22h18v5H23Z", "#c9d6dc") +
    spot(25, 49, 2.5, "#d8f4ff") +
    spot(36, 51, 3.2, "#d8f4ff") +
    glint("M27 34l-7 10", 0.9),
  // shield badge
  nazar:
    shape("M32 5l22 8v17q0 19-22 29Q10 49 10 30V13Z", "#2f9a48") +
    shape("M32 5l22 8v17q0 19-22 29Z", "#5fc96a", 0.01) +
    `<path d="M32 5l22 8v17q0 19-22 29Q10 49 10 30V13Z" fill="none" stroke="${INK}" stroke-width="2.4"/>` +
    outlined("M21 31l8 9 15-18", "#fffdf6", 5) +
    glint("M15 17v12", 0.6),
  // floppy disk
  anahtar:
    shape("M9 8h38l9 9v39H9Z", "#2f5fd0") +
    shape("M19 8h23v17H19Z", "#c9d2d8") +
    shape("M33 11h6v11h-6Z", "#2f5fd0", 1.8) +
    shape("M16 34h33v22H16Z", "#fff8ec") +
    line("M21 41h23M21 48h15", "#8fa8d8", 2.6) +
    glint("M13 13v14", 0.5) +
    shape("M50 40q0-5 5-5 6 1 5 6-1 5-10 11-9-6-10-11-1-5 5-6 5 0 5 5Z", "#ff5a7a", 2),
  // music notes made of coins
  altin:
    outlined("M23 45V14l29-6v31", "#ffd23e", 5) +
    line("M23 21l29-6", INK, 9) +
    line("M23 21l29-6", "#ffb01e", 5) +
    dot(16, 47, 9.5, "#ffd23e") +
    dot(45, 41, 9.5, "#ffd23e") +
    dot(16, 47, 5.5, "#ffb01e", 0.01) +
    dot(45, 41, 5.5, "#ffb01e", 0.01) +
    line("M16 44v6M45 38v6", "#fff6d0", 2.6) +
    glint("M10 43q1-3 4-4M39 37q1-3 4-4", 0.9, 2),
};

export const itemArt = (id) =>
  ITEM_ART[id] &&
  `<svg viewBox="0 0 64 64" class="ic art" stroke="none" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${ITEM_ART[id]}</svg>`;
