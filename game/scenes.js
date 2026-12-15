// Lantern Twins scenes: three hand-drawn canvas pictures. Each scene is
// drawn twice; the right-hand copy quietly applies its differences, so the
// two panels differ only where the level's difference list says they do.
// Panel space is 560 x 400. A difference is { id, x, y, r, label } and the
// scene painter reads `alt` (true for picture B) to flip that one detail.
"use strict";

const PANEL_W = 560;
const PANEL_H = 400;

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rect(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width || 2; ctx.stroke();
}
function skyGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  rect(ctx, 0, 0, PANEL_W, PANEL_H, g);
}
// Deterministic star / speckle field so both panels match exactly.
function speckles(ctx, seed, count, yMax, color, size) {
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = rand() * PANEL_W, y = rand() * yMax, r = 0.7 + rand() * (size || 1.4);
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function lantern(ctx, x, y, r, body, glow) {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r * 3.1);
    g.addColorStop(0, "rgba(255,190,90,0.5)"); g.addColorStop(1, "rgba(255,190,90,0)");
    circle(ctx, x, y, r * 3.1, g);
  }
  ellipse(ctx, x, y, r * 0.82, r, body);
  ctx.strokeStyle = "rgba(90,30,10,0.55)"; ctx.lineWidth = 1.4;
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(r * 0.82 * (1 - Math.abs(k))), r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  rect(ctx, x - r * 0.34, y - r - 4, r * 0.68, 5, "#7a4a1e");
  rect(ctx, x - r * 0.34, y + r - 1, r * 0.68, 5, "#7a4a1e");
  line(ctx, x, y + r + 4, x, y + r + 13, "#e8b34b", 2);
}
function roof(ctx, x, y, w, h, fill, ridge) {
  poly(ctx, [[x - 12, y], [x + w / 2, y - h], [x + w + 12, y]], fill);
  line(ctx, x - 12, y, x + w + 12, y, ridge, 4);
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    line(ctx, x - 12 + (w + 24) * t, y, x + w / 2, y - h, "rgba(0,0,0,0.22)", 1.5);
  }
}
function windowPane(ctx, x, y, w, h, lit) {
  rect(ctx, x - 2, y - 2, w + 4, h + 4, "#4a3220");
  rect(ctx, x, y, w, h, lit ? "#ffd98a" : "#2c3550");
  line(ctx, x + w / 2, y, x + w / 2, y + h, "#4a3220", 2);
  line(ctx, x, y + h / 2, x + w, y + h / 2, "#4a3220", 2);
  if (lit) { ctx.globalAlpha = 0.25; circle(ctx, x + w / 2, y + h / 2, w * 0.9, "#ffca7a"); ctx.globalAlpha = 1; }
}
function catSilhouette(ctx, x, y, scale, fill) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = fill;
  ellipse(ctx, 0, 0, 17, 11, fill);                    // body
  circle(ctx, 15, -9, 8.5, fill);                       // head
  poly(ctx, [[9, -15], [11, -23], [15, -16]], fill);    // ears
  poly(ctx, [[16, -16], [20, -23], [22, -14]], fill);
  ctx.beginPath(); ctx.moveTo(-15, -2);                 // tail curled up
  ctx.quadraticCurveTo(-27, -16, -19, -27);
  ctx.strokeStyle = fill; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.stroke();
  ctx.restore();
}

/* ---------------- Scene 1: Lantern Market (night) ---------------- */
function drawLanternMarket(ctx, alt) {
  skyGradient(ctx, [[0, "#1b1440"], [0.55, "#33235f"], [1, "#5a2d52"]]);
  speckles(ctx, 1234567, 90, 190, "#ffeecf", 1.5);

  // Moon: full in A, crescent in B.        (difference: moon)
  circle(ctx, 478, 60, 31, "rgba(255,236,190,0.22)");
  circle(ctx, 478, 60, 25, "#f7e3ae");
  circle(ctx, 468, 52, 5, "#e8d096"); circle(ctx, 488, 70, 4, "#e8d096");
  if (alt) circle(ctx, 494, 52, 22, "#241a4e");

  // Distant rooftops.
  poly(ctx, [[0, 210], [70, 168], [150, 210]], "#2a1f4d");
  poly(ctx, [[120, 212], [215, 160], [320, 212]], "#241a45");
  poly(ctx, [[300, 210], [420, 152], [540, 210], [560, 196], [560, 214], [300, 214]], "#2a1f4d");

  // Flag on the middle roof: orange in A, violet in B.   (difference: flag)
  line(ctx, 215, 160, 215, 118, "#cbbce6", 3);
  poly(ctx, [[215, 118], [248, 127], [215, 138]], alt ? "#9b5de5" : "#f4842c");

  // String of small lanterns across the top.
  ctx.beginPath(); ctx.moveTo(-6, 66); ctx.quadraticCurveTo(200, 118, 430, 58);
  ctx.strokeStyle = "rgba(20,12,40,0.8)"; ctx.lineWidth = 2; ctx.stroke();
  const stringColors = ["#e63946", "#f4a261", "#e9c46a", "#e63946", "#f4a261", "#e9c46a", "#e63946"];
  for (let i = 0; i < 7; i++) {
    const t = 0.06 + i * 0.135;
    const x = -6 + (430 + 6) * t;
    const y = 66 + (58 - 66) * t + Math.sin(t * Math.PI) * 26;
    lantern(ctx, x, y + 15, 11, stringColors[i], false);
  }

  // Market buildings.
  rect(ctx, 26, 226, 150, 128, "#6d3b2a");
  roof(ctx, 26, 228, 150, 44, "#3d2b5c", "#2a1d45");
  rect(ctx, 196, 240, 168, 114, "#7c4630");
  roof(ctx, 196, 242, 168, 40, "#46336b", "#2f2150");
  rect(ctx, 384, 222, 150, 132, "#63352c");
  roof(ctx, 384, 224, 150, 46, "#3d2b5c", "#2a1d45");

  windowPane(ctx, 52, 252, 30, 38, true);
  windowPane(ctx, 116, 252, 30, 38, false);
  windowPane(ctx, 224, 264, 30, 36, true);
  windowPane(ctx, 306, 264, 30, 36, true);
  // Right window lit in A, dark in B.      (difference: window)
  windowPane(ctx, 440, 250, 32, 40, !alt);
  windowPane(ctx, 396, 300, 28, 34, true);

  // Cat on the left roof in A, gone in B.  (difference: cat)
  if (!alt) catSilhouette(ctx, 96, 196, 0.95, "#e09a52");

  // Balloons by the left stall: three in A, two in B.  (difference: balloon)
  line(ctx, 58, 330, 44, 268, "#d9c9a8", 1.5);
  line(ctx, 58, 330, 66, 262, "#d9c9a8", 1.5);
  ellipse(ctx, 42, 248, 15, 19, "#e63946");
  ellipse(ctx, 68, 242, 15, 19, "#2a9d8f");
  if (!alt) { line(ctx, 58, 330, 54, 252, "#d9c9a8", 1.5); ellipse(ctx, 54, 232, 14, 18, "#f2c14e"); }

  // Stall awnings and counters.
  for (const [x, w, c1, c2] of [[30, 142, "#c0392b", "#f6ead2"], [202, 156, "#1d7874", "#f6ead2"], [390, 138, "#7d3c98", "#f6ead2"]]) {
    for (let i = 0; i < 6; i++) rect(ctx, x + (w / 6) * i, 312, w / 6, 20, i % 2 ? c2 : c1);
    rect(ctx, x, 332, w, 10, "#4a3220");
    rect(ctx, x + 4, 342, w - 8, 26, "#5a3d24");
  }
  // Goods on counters: jars, fruit piles, bowls.
  for (let i = 0; i < 5; i++) roundRect(ctx, 44 + i * 26, 296, 15, 16, 3, ["#e9c46a", "#e76f51", "#2a9d8f", "#f4a261", "#e63946"][i]);
  for (let i = 0; i < 6; i++) circle(ctx, 222 + i * 22, 304, 9, i % 2 ? "#f4842c" : "#e63946");
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(412 + i * 30, 308, 11, 0, Math.PI); ctx.fillStyle = "#a8dadc"; ctx.fill(); }

  // Big centre lantern: red in A, teal in B.  (difference: lantern)
  line(ctx, 280, 196, 280, 214, "#17102e", 2.5);
  lantern(ctx, 280, 238, 24, alt ? "#17a398" : "#d62828", true);
  lantern(ctx, 150, 252, 16, "#f4a261", true);
  lantern(ctx, 404, 246, 16, "#e9c46a", true);

  // Hanging sign: fish glyph in A, star in B.  (difference: sign)
  roundRect(ctx, 470, 296, 52, 62, 6, "#f2dfba");
  ctx.strokeStyle = "#7a4a1e"; ctx.lineWidth = 3; ctx.strokeRect(470, 296, 52, 62);
  if (!alt) {
    ellipse(ctx, 492, 327, 15, 8, "#1d7874");
    poly(ctx, [[505, 327], [516, 318], [516, 336]], "#1d7874");
    circle(ctx, 485, 325, 2.2, "#f2dfba");
  } else {
    ctx.save(); ctx.translate(496, 327); ctx.fillStyle = "#d62828";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 7 : 16;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // Ground and reflections.
  rect(ctx, 0, 368, PANEL_W, 32, "#241640");
  ctx.globalAlpha = 0.35;
  ellipse(ctx, 280, 380, 60, 6, "#ff9e57"); ellipse(ctx, 120, 384, 44, 5, "#e76f51");
  ellipse(ctx, 450, 382, 48, 5, "#e9c46a");
  ctx.globalAlpha = 1;
}

/* ---------------- Scene 2: Harbor Dawn ---------------- */
function drawHarborDawn(ctx, alt) {
  skyGradient(ctx, [[0, "#7fb2d9"], [0.45, "#f2c48d"], [0.62, "#f7a56b"], [1, "#f7a56b"]]);
  // Sun low over the water; a cloud crosses it in B.   (difference: cloud)
  circle(ctx, 120, 196, 58, "rgba(255,214,150,0.45)");
  circle(ctx, 120, 196, 38, "#ffd98a");
  const cloud = (x, y, s, fill) => {
    ellipse(ctx, x, y, 42 * s, 15 * s, fill);
    ellipse(ctx, x - 26 * s, y + 4 * s, 28 * s, 12 * s, fill);
    ellipse(ctx, x + 28 * s, y + 4 * s, 30 * s, 12 * s, fill);
  };
  cloud(330, 70, 1, "rgba(255,240,220,0.9)");
  cloud(486, 112, 0.75, "rgba(255,240,220,0.8)");
  if (alt) cloud(126, 188, 0.95, "rgba(255,226,200,0.92)");
  else cloud(196, 96, 0.7, "rgba(255,240,220,0.75)");

  // Gulls: four in A, three in B.          (difference: gull)
  const gull = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y); ctx.quadraticCurveTo(x - 4 * s, y - 8 * s, x, y);
    ctx.quadraticCurveTo(x + 4 * s, y - 8 * s, x + 13 * s, y);
    ctx.strokeStyle = "#33506b"; ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.stroke();
  };
  gull(240, 66, 1); gull(292, 92, 0.8); gull(428, 54, 0.9);
  if (!alt) gull(370, 128, 0.75);

  // Headland and lighthouse; top stripe red in A, teal in B. (difference: stripe)
  poly(ctx, [[400, 252], [470, 196], [560, 222], [560, 252]], "#4c6a7d");
  poly(ctx, [[452, 252], [458, 128], [486, 128], [492, 252]], "#f6ead2");
  rect(ctx, 456, 158, 32, 20, alt ? "#17877b" : "#c0392b");
  rect(ctx, 454, 198, 36, 20, "#c0392b");
  rect(ctx, 460, 106, 24, 22, "#33506b");
  circle(ctx, 472, 117, 7, "#ffd98a");
  poly(ctx, [[456, 106], [472, 90], [488, 106]], "#c0392b");
  windowPane(ctx, 466, 224, 12, 16, true);

  // Sea.
  const sea = ctx.createLinearGradient(0, 248, 0, PANEL_H);
  sea.addColorStop(0, "#e8906b"); sea.addColorStop(0.25, "#7d94b8"); sea.addColorStop(1, "#33506b");
  rect(ctx, 0, 248, PANEL_W, PANEL_H - 248, sea);
  ctx.strokeStyle = "rgba(255,240,210,0.55)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  let s = 987654;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < 46; i++) {
    const x = rand() * 530, y = 258 + rand() * 128, w = 12 + rand() * 30;
    ctx.globalAlpha = 0.25 + rand() * 0.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ellipse(ctx, 120, 300, 34, 7, "rgba(255,200,120,0.5)");
  ellipse(ctx, 120, 336, 24, 5, "rgba(255,200,120,0.35)");

  // Fishing boat with sail: cream sail in A, striped red in B. (difference: sail)
  line(ctx, 268, 300, 268, 168, "#5a3d24", 5);
  poly(ctx, [[274, 176], [274, 292], [338, 292]], alt ? "#d62828" : "#f6ead2");
  if (alt) { poly(ctx, [[274, 214], [274, 240], [306, 240], [296, 214]], "#f6ead2"); }
  poly(ctx, [[262, 188], [262, 292], [216, 292]], "#f2dfba");
  poly(ctx, [[196, 300], [352, 300], [330, 334], [220, 334]], "#8a4b2a");
  rect(ctx, 196, 296, 156, 9, "#6d3b2a");
  // Hull stripe: gold in A, white in B.    (difference: hull)
  rect(ctx, 210, 314, 128, 7, alt ? "#f6ead2" : "#e9c46a");
  // Fisher with hat: straw in A, red cap in B. (difference: hat)
  circle(ctx, 246, 272, 9, "#e8b08a");
  rect(ctx, 240, 280, 13, 18, "#1d7874");
  if (!alt) { ellipse(ctx, 246, 264, 15, 4.5, "#e9c46a"); }
  else { ctx.beginPath(); ctx.arc(246, 266, 9, Math.PI, 0); ctx.fillStyle = "#c0392b"; ctx.fill(); rect(ctx, 246, 262, 14, 4, "#c0392b"); }
  line(ctx, 252, 286, 316, 262, "#5a3d24", 2.5);
  line(ctx, 316, 262, 316, 306, "rgba(240,240,240,0.8)", 1.2);
  circle(ctx, 316, 309, 3, "#e63946");

  // Small rowboat and buoy: buoy orange in A, violet in B. (difference: buoy)
  poly(ctx, [[52, 344], [142, 344], [128, 364], [66, 364]], "#33506b");
  rect(ctx, 52, 340, 90, 7, "#26405a");
  line(ctx, 84, 340, 118, 322, "#5a3d24", 4);
  circle(ctx, 408, 344, 13, alt ? "#9b5de5" : "#f4842c");
  rect(ctx, 396, 340, 24, 7, "#f6ead2");
  circle(ctx, 408, 328, 4, "#33506b");

  // Dock posts in the foreground.
  for (const x of [18, 168, 512]) {
    rect(ctx, x, 352, 13, 48, "#4a3220");
    ellipse(ctx, x + 6, 352, 9, 4, "#6d4c2f");
  }
  rect(ctx, 0, 384, PANEL_W, 16, "#3d2b1c");
}

/* ---------------- Scene 3: Rain Garden ---------------- */
function drawRainGarden(ctx, alt) {
  skyGradient(ctx, [[0, "#a8c8bc"], [0.5, "#cfe3d4"], [1, "#e8efd8"]]);
  // Distant bamboo grove.
  for (let i = 0; i < 14; i++) {
    const x = 12 + i * 41 + (i % 3) * 7;
    rect(ctx, x, 30 + (i % 4) * 14, 7, 220, i % 2 ? "#5d8a6a" : "#4c7a5c");
    for (let j = 0; j < 4; j++) ellipse(ctx, x + (j % 2 ? 17 : -11), 58 + j * 44 + (i % 3) * 9, 17, 5.5, "#6fa37e", j % 2 ? 0.6 : -0.6);
  }
  // Blossom branch top-left; one cluster missing in B. (difference: blossom)
  ctx.beginPath(); ctx.moveTo(-8, 44); ctx.quadraticCurveTo(90, 66, 178, 34);
  ctx.strokeStyle = "#5a4030"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.stroke();
  const blossom = (x, y) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6.5, "#f6c6d8");
    }
    circle(ctx, x, y, 3.4, "#e98bb0");
  };
  blossom(38, 52); blossom(84, 62); blossom(150, 44);
  if (!alt) blossom(116, 54);

  // Tea house.
  rect(ctx, 330, 168, 196, 128, "#f2e6cf");
  roof(ctx, 322, 170, 212, 52, "#546e5e", "#3d5546");
  rect(ctx, 352, 196, 52, 74, "#8a6d4b");
  rect(ctx, 358, 202, 40, 62, "#cfe3d4");
  line(ctx, 378, 202, 378, 264, "#8a6d4b", 3); line(ctx, 358, 233, 398, 233, "#8a6d4b", 3);
  rect(ctx, 430, 196, 66, 100, "#6d4c2f");
  rect(ctx, 437, 203, 52, 86, "#ffe9bd");
  // Teapot steam curls in A, none in B.    (difference: steam)
  ellipse(ctx, 463, 262, 17, 12, "#33506b");
  poly(ctx, [[478, 258], [492, 250], [480, 266]], "#33506b");
  circle(ctx, 463, 249, 4, "#33506b");
  if (!alt) {
    ctx.strokeStyle = "rgba(120,140,150,0.85)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (const dx of [-7, 4]) {
      ctx.beginPath(); ctx.moveTo(463 + dx, 240);
      ctx.bezierCurveTo(455 + dx, 228, 472 + dx, 222, 463 + dx, 210); ctx.stroke();
    }
  }
  // Paper lantern by the door: round in A, square in B. (difference: lanternShape)
  line(ctx, 318, 182, 318, 200, "#5a4030", 2.5);
  if (!alt) lantern(ctx, 318, 222, 19, "#f6e7c8", true);
  else { roundRect(ctx, 300, 202, 36, 40, 5, "#f6e7c8"); ctx.strokeStyle = "#b3541e"; ctx.lineWidth = 2.5; ctx.strokeRect(300, 202, 36, 40); circle(ctx, 318, 222, 7, "#e07b2a"); }

  // Garden ground and pond.
  rect(ctx, 0, 296, PANEL_W, 104, "#7fae7a");
  ellipse(ctx, 168, 352, 158, 42, "#7fb8c9");
  ellipse(ctx, 168, 348, 146, 36, "#93c9d8");
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
  for (const [x, y, r] of [[96, 340, 16], [228, 360, 20], [160, 366, 12]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Lily pads and a lotus.
  ellipse(ctx, 84, 362, 24, 8, "#4c8a5c"); ellipse(ctx, 252, 338, 20, 7, "#4c8a5c");
  ellipse(ctx, 196, 330, 16, 6, "#5d9a6c");
  for (let i = -2; i <= 2; i++) ellipse(ctx, 252 + i * 7, 326 - Math.abs(i) * -2, 6, 11, "#f6a8c6", i * 0.35);
  // Koi: three in A, two in B.             (difference: koi)
  const koi = (x, y, color, flip) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
    ellipse(ctx, 0, 0, 17, 6.5, color);
    poly(ctx, [[16, 0], [27, -7], [27, 7]], color);
    circle(ctx, -9, -2, 2, "#26405a");
    ctx.restore();
  };
  koi(128, 350, "#f4842c", 1); koi(206, 364, "#f6ead2", -1);
  if (!alt) koi(168, 336, "#d62828", 1);
  // Frog on a stone in A, gone in B.       (difference: frog)
  ellipse(ctx, 52, 330, 26, 10, "#8d99a6");
  if (!alt) {
    ellipse(ctx, 52, 318, 13, 9, "#57a773");
    circle(ctx, 45, 310, 4.5, "#57a773"); circle(ctx, 59, 310, 4.5, "#57a773");
    circle(ctx, 45, 310, 2, "#17301f"); circle(ctx, 59, 310, 2, "#17301f");
  }
  // Stepping stones: four in A, three in B. (difference: stone)
  ellipse(ctx, 356, 322, 24, 8, "#9aa7b4");
  ellipse(ctx, 404, 344, 26, 9, "#8d99a6");
  if (!alt) ellipse(ctx, 452, 364, 28, 9, "#9aa7b4");
  ellipse(ctx, 508, 384, 30, 9, "#8d99a6");

  // Girl with umbrella: coral in A, blue in B. (difference: umbrella)
  const ux = 150, uy = 210;
  ctx.beginPath(); ctx.arc(ux, uy, 62, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = alt ? "#3a7bd5" : "#ef6f6c"; ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 2;
  for (const dx of [-40, -14, 14, 40]) { ctx.beginPath(); ctx.moveTo(ux, uy - 60); ctx.quadraticCurveTo(ux + dx, uy - 34, ux + dx * 1.45, uy); ctx.stroke(); }
  line(ctx, ux, uy - 66, ux, uy - 58, "#5a4030", 3.5);
  line(ctx, ux, uy, ux + 6, uy + 74, "#5a4030", 3.5);
  circle(ctx, ux - 2, uy + 22, 13, "#f2c49b");
  ctx.beginPath(); ctx.arc(ux - 2, uy + 18, 13.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fillStyle = "#3d2b1c"; ctx.fill();
  poly(ctx, [[ux - 16, uy + 78], [ux + 14, uy + 78], [ux + 6, uy + 34], [ux - 8, uy + 34]], "#f2c14e");
  line(ctx, ux + 4, uy + 44, ux + 6, uy + 66, "#f2c49b", 6);
  // Butterfly: violet in A, orange in B.   (difference: butterfly)
  const bx = 268, by = 150;
  ellipse(ctx, bx - 10, by - 6, 11, 7, alt ? "#f4842c" : "#9b5de5", -0.6);
  ellipse(ctx, bx + 10, by - 6, 11, 7, alt ? "#f4842c" : "#9b5de5", 0.6);
  ellipse(ctx, bx - 8, by + 7, 8, 5.5, alt ? "#f4a261" : "#c39bd3", 0.6);
  ellipse(ctx, bx + 8, by + 7, 8, 5.5, alt ? "#f4a261" : "#c39bd3", -0.6);
  ellipse(ctx, bx, by, 3, 10, "#3d2b1c");

  // Rain streaks over everything.
  ctx.strokeStyle = "rgba(90,130,160,0.4)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
  let s = 24680;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < 70; i++) {
    const x = rand() * PANEL_W, y = rand() * PANEL_H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13); ctx.stroke();
  }
}

const LEVELS = [
  {
    name: "Lantern Market",
    paint: drawLanternMarket,
    differences: [
      { id: "moon", x: 478, y: 60, r: 34, label: "the moon lost a bite" },
      { id: "flag", x: 231, y: 128, r: 30, label: "the roof flag changed colour" },
      { id: "cat", x: 96, y: 194, r: 34, label: "the roof cat slipped away" },
      { id: "balloon", x: 54, y: 232, r: 30, label: "a balloon is missing" },
      { id: "lantern", x: 280, y: 238, r: 34, label: "the big lantern changed colour" },
      { id: "window", x: 456, y: 270, r: 32, label: "a window went dark" },
      { id: "sign", x: 496, y: 327, r: 36, label: "the hanging sign changed its mark" },
    ],
  },
  {
    name: "Harbor Dawn",
    paint: drawHarborDawn,
    differences: [
      { id: "cloud", x: 126, y: 190, r: 40, label: "a cloud crossed the sun" },
      { id: "gull", x: 370, y: 128, r: 30, label: "a gull flew off" },
      { id: "stripe", x: 472, y: 168, r: 30, label: "the lighthouse stripe changed colour" },
      { id: "sail", x: 300, y: 232, r: 40, label: "the sail gained red stripes" },
      { id: "hat", x: 246, y: 266, r: 28, label: "the fisher swapped hats" },
      { id: "hull", x: 274, y: 318, r: 34, label: "the hull stripe changed colour" },
      { id: "buoy", x: 408, y: 342, r: 30, label: "the buoy changed colour" },
    ],
  },
  {
    name: "Rain Garden",
    paint: drawRainGarden,
    differences: [
      { id: "blossom", x: 116, y: 54, r: 30, label: "a blossom cluster fell" },
      { id: "umbrella", x: 150, y: 186, r: 44, label: "the umbrella changed colour" },
      { id: "butterfly", x: 268, y: 150, r: 28, label: "the butterfly changed colour" },
      { id: "lanternShape", x: 318, y: 222, r: 30, label: "the paper lantern changed shape" },
      { id: "steam", x: 463, y: 228, r: 30, label: "the teapot steam vanished" },
      { id: "frog", x: 52, y: 316, r: 28, label: "the frog hopped away" },
      { id: "koi", x: 168, y: 336, r: 30, label: "a koi is missing" },
      { id: "stone", x: 452, y: 364, r: 32, label: "a stepping stone sank" },
    ],
  },
];
