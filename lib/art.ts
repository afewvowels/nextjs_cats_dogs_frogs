/**
 * Card art, drawn in code on a 160 x 100 grid in greys, then dithered to pure
 * black and white the way an e-ink driver would.
 */
type C = CanvasRenderingContext2D;
export const ART_W = 160, ART_H = 100;
const INK = "#000", PAPER = "#fff";
const g = (v: number) => `rgb(${v},${v},${v})`;

function shape(c: C, fill: string | null, draw: () => void, line = 2.4) {
  c.beginPath(); draw();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
}
const oval = (c: C, x: number, y: number, rx: number, ry: number, fill: string | null, line = 2.4, rot = 0) =>
  shape(c, fill, () => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2), line);
const path = (c: C, d: string, fill: string | null, line = 2.4) => {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(p); }
};
const box = (c: C, x: number, y: number, w: number, h: number, fill: string | null, line = 2.4, r = 0) =>
  shape(c, fill, () => c.roundRect(x, y, w, h, r), line);
function fade(c: C, top: number, bottom: number) {
  const s = c.createLinearGradient(0, 0, 0, ART_H);
  s.addColorStop(0, g(top)); s.addColorStop(1, g(bottom));
  c.fillStyle = s; c.fillRect(0, 0, ART_W, ART_H);
}
function at(c: C, x: number, y: number, s: number, f: () => void, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); f(); c.restore();
}

type Eyes = "open" | "sly" | "shut" | "wide" | "wink";
function eye(c: C, x: number, y: number, r: number, kind: Eyes, slit: boolean, flip = 1) {
  if (kind === "shut" || (kind === "wink" && flip > 0)) return path(c, `M${x - r} ${y} Q${x} ${y + r * 1.1} ${x + r} ${y}`, null, 2.4);
  oval(c, x, y, r, r, PAPER, 1.8);
  if (slit) oval(c, x, y, kind === "wide" ? r * 0.6 : r * 0.32, r * 0.8, INK, 0);
  else { oval(c, x, y, r * 0.66, r * 0.66, INK, 0); oval(c, x - r * 0.2, y - r * 0.25, r * 0.22, r * 0.22, PAPER, 0); }
  if (kind === "sly") path(c, `M${x - r - 1.5} ${y - r * 0.25 - flip * 2} L${x + r + 1.5} ${y - r * 0.25 + flip * 2} L${x + r} ${y - r - 2} L${x - r} ${y - r - 2}Z`, INK, 1);
}

interface Fur { fur: number; eyes?: Eyes; stripes?: boolean; mask?: number; patch?: number }

/** Cat head, about 60 wide, centred on its nose. */
function catHead(c: C, o: Fur) {
  const f = g(o.fur), mark = o.fur < 90 ? g(150) : g(40);
  for (const s of [-1, 1]) {
    path(c, `M${s * 27} -6 L${s * 25} -35 L${s * 7} -22Z`, f);
    path(c, `M${s * 22} -14 L${s * 22} -27 L${s * 13} -20Z`, g(o.fur < 90 ? 130 : 110), 0);
  }
  path(c, "M0 -24 C20 -24 31 -12 31 2 C31 17 17 24 0 24 C-17 24 -31 17 -31 2 C-31 -12 -20 -24 0 -24Z", f);
  if (o.patch !== undefined) path(c, "M2 -23 C20 -24 30 -12 30 2 C24 8 8 6 4 -4Z", g(o.patch), 0);
  if (o.stripes) for (const d of ["M0 -23 L0 -13", "M-8 -22 L-6 -14", "M8 -22 L6 -14", "M-30 0 L-22 1", "M-29 7 L-22 6", "M30 0 L22 1", "M29 7 L22 6"]) {
    c.strokeStyle = mark; c.lineWidth = 3; c.stroke(new Path2D(d));
  }
  if (o.mask !== undefined) path(c, "M0 -6 C6 2 20 6 18 14 C14 22 -14 22 -18 14 C-20 6 -6 2 0 -6Z", g(o.mask), 0);
  eye(c, -12, -2, 6.2, o.eyes ?? "open", true, -1); eye(c, 12, -2, 6.2, o.eyes ?? "open", true, 1);
  const line = o.fur < 90 && o.mask === undefined ? PAPER : INK;
  path(c, "M-3.4 7 L3.4 7 L0 11Z", line, 0);
  c.strokeStyle = line; c.lineWidth = 1.8; c.stroke(new Path2D("M0 10 Q-1 15 -7 14 M0 10 Q1 15 7 14"));
  c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke(new Path2D("M-24 9 L-43 5 M-24 12 L-43 14 M24 9 L43 5 M24 12 L43 14"));
}

interface Dog extends Fur { ears: "flop" | "point" | "round"; tongue?: boolean; jowls?: boolean }
function dogHead(c: C, o: Dog) {
  const f = g(o.fur), e = g(o.patch ?? Math.max(0, o.fur - 110));
  if (o.ears === "point") for (const s of [-1, 1]) { path(c, `M${s * 25} -8 L${s * 22} -38 L${s * 5} -22Z`, f); path(c, `M${s * 20} -15 L${s * 19} -29 L${s * 11} -21Z`, e, 0); }
  if (o.ears === "round") for (const s of [-1, 1]) oval(c, s * 22, -20, 11, 11, e);
  path(c, "M0 -26 C17 -26 28 -16 28 -2 C28 14 18 25 0 25 C-18 25 -28 14 -28 -2 C-28 -16 -17 -26 0 -26Z", f);
  if (o.mask !== undefined) path(c, "M0 -25 C5 -14 5 -6 16 2 C22 12 14 24 0 24 C-14 24 -22 12 -16 2 C-5 -6 -5 -14 0 -25Z", g(o.mask), 0);
  if (o.ears === "flop") for (const s of [-1, 1]) path(c, `M${s * 14} -24 C${s * 30} -30 ${s * 40} -10 ${s * 36} 10 C${s * 34} 20 ${s * 25} 14 ${s * 25} 2 C${s * 25} -8 ${s * 22} -14 ${s * 14} -24Z`, e);
  if (o.tongue) path(c, "M-6 17 L-6 27 Q0 36 6 27 L6 17Z", g(150), 2);
  const m = g(Math.min(255, o.mask ?? o.fur + 50));
  oval(c, -7, 12, 10, o.jowls ? 11 : 8, m, 1.8); oval(c, 7, 12, 10, o.jowls ? 11 : 8, m, 1.8);
  oval(c, 0, 5, 7, 5, INK, 0); oval(c, -2, 3.4, 2, 1.1, PAPER, 0);
  eye(c, -12, -6, 5, o.eyes ?? "open", false, -1); eye(c, 12, -6, 5, o.eyes ?? "open", false, 1);
}

interface Frog { skin: number; eyes?: Eyes; spots?: boolean; puff?: boolean; grin?: boolean }
function frogHead(c: C, o: Frog) {
  const f = g(o.skin);
  oval(c, -19, -17, 12, 12, f); oval(c, 19, -17, 12, 12, f);
  path(c, "M0 -18 C26 -20 38 -4 38 6 C38 20 20 26 0 26 C-20 26 -38 20 -38 6 C-38 -4 -26 -20 0 -18Z", f);
  c.fillStyle = f; c.fillRect(-26, -16, 14, 9); c.fillRect(12, -16, 14, 9);
  if (o.puff) oval(c, 0, 27, 24, 15, g(235));
  if (o.spots) for (const [x, y, r] of [[-26, 3, 4], [-7, -11, 4.5], [8, -8, 3], [27, 2, 5], [-16, -5, 2.5]]) oval(c, x, y, r, r * 0.85, INK, 0);
  eye(c, -19, -18, 8, o.eyes ?? "open", false, -1); eye(c, 19, -18, 8, o.eyes ?? "open", false, 1);
  c.lineWidth = 2.4; c.strokeStyle = o.skin < 80 ? PAPER : INK;
  c.stroke(new Path2D(o.grin ? "M-30 6 Q0 26 30 6 M-32 3 L-28 8 M32 3 L28 8" : "M-29 9 Q0 17 29 9"));
  oval(c, -4, -2, 1.2, 1.2, INK, 0); oval(c, 4, -2, 1.2, 1.2, INK, 0);
}

const stars = (c: C, pts: number[][], fill = PAPER) => pts.forEach(([x, y, r]) => path(c, `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z`, fill, 0));
const speed = (c: C, x: number, ys: number[], w: number) => ys.forEach((y, i) => { c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(new Path2D(`M${x + (i % 2) * 7} ${y} h${w - (i % 3) * 6}`)); });
function water(c: C, y: number, v = 120) {
  c.fillStyle = g(v); c.fillRect(0, y, ART_W, ART_H - y);
  c.strokeStyle = PAPER; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) c.stroke(new Path2D(`M${(i * 53) % 150} ${y + 7 + ((i * 17) % Math.max(10, 96 - y))} q6 -4 12 0`));
}
const pad = (c: C, x: number, y: number, w: number, v = 200) => path(c, `M${x} ${y} L${x + w} ${y - w * 0.12} A${w} ${w * 0.3} 0 1 1 ${x + w * 0.75} ${y - w * 0.2}Z`, g(v));
function reeds(c: C, x: number) {
  for (const [dx, h] of [[0, 62], [9, 48], [-8, 40]]) { path(c, `M${x + dx} 100 L${x + dx} ${100 - h}`, null, 2.4); box(c, x + dx - 3, 100 - h - 6, 6, 18, g(30), 0, 3); }
}
const rain = (c: C, n: number, color = INK) => { c.strokeStyle = color; c.lineWidth = 2; for (let i = 0; i < n; i++) { const x = (i * 47) % 170, y = (i * 31) % 95; c.stroke(new Path2D(`M${x} ${y} l-4 9`)); } };
const paw = (c: C, x: number, y: number, s: number, fill: string, rot = 0) => at(c, x, y, s, () => {
  path(c, "M-9 8 C-9 0 -4 -3 0 -3 C4 -3 9 0 9 8 C9 13 4 11 0 11 C-4 11 -9 13 -9 8Z", fill, 0);
  for (const [px, py] of [[-10, -4], [-4, -10], [4, -10], [10, -4]]) oval(c, px, py, 3.2, 4.2, fill, 0);
}, rot);

const ART: Record<string, (c: C) => void> = {
  "alley-scrapper": (c) => {
    c.fillStyle = g(90); c.fillRect(0, 0, 160, 100);
    c.strokeStyle = g(20); c.lineWidth = 1.6;
    for (let y = 0; y < 7; y++) { c.stroke(new Path2D(`M0 ${y * 14} H160`)); for (let x = 0; x < 7; x++) c.stroke(new Path2D(`M${x * 28 + (y % 2) * 14} ${y * 14} v14`)); }
    box(c, 104, 46, 44, 60, g(190), 2.4, 3); path(c, "M98 46 h56 v-8 h-56Z", g(235)); for (const x of [114, 126, 138]) path(c, `M${x} 52 V100`, null, 2);
    path(c, "M30 102 C30 78 42 70 62 70 C84 70 94 80 94 102Z", g(225));
    at(c, 62, 46, 1.12, () => { catHead(c, { fur: 225, eyes: "sly", stripes: true }); path(c, "M14 -14 L24 6 M15 -4 l8 -4 M18 3 l8 -4", null, 2); });
  },
  "window-watcher": (c) => {
    fade(c, 235, 235); box(c, 22, 6, 116, 78, g(150)); oval(c, 112, 28, 11, 11, PAPER);
    path(c, "M24 74 l20 -22 l14 12 l24 -28 l30 30 l12 -8 l12 14 v11 h-112Z", g(80), 0);
    path(c, "M80 6 V84 M22 44 H138", null, 4); box(c, 12, 84, 136, 9, PAPER);
    path(c, "M52 86 C48 58 58 46 72 46 C88 46 98 60 94 86Z", g(35)); path(c, "M92 82 C112 88 118 76 112 66", null, 8);
    at(c, 73, 34, 0.86, () => catHead(c, { fur: 35, mask: 250, eyes: "sly" }));
  },
  "midnight-prowler": (c) => {
    fade(c, 10, 60); oval(c, 124, 26, 18, 18, PAPER, 0); oval(c, 117, 22, 16, 16, g(14), 0); stars(c, [[20, 18, 6], [48, 10, 4], [88, 16, 5], [148, 58, 4], [12, 50, 4]]);
    path(c, "M0 80 H160 V100 H0Z", g(120), 0); path(c, "M0 80 H160", null, 3);
    path(c, "M20 82 C14 58 40 54 62 58 L100 60 L104 82 L94 82 L90 72 L50 74 L44 82Z", INK, 0);
    c.strokeStyle = g(210); c.lineWidth = 1.8; c.stroke(new Path2D("M20 80 C14 57 40 53 62 57 L90 58"));
    path(c, "M22 66 C4 62 6 40 18 38", null, 7); c.strokeStyle = g(210); c.lineWidth = 1.4; c.stroke(new Path2D("M17 62 C6 56 9 44 18 41"));
    at(c, 104, 58, 0.78, () => { oval(c, 0, 0, 34, 27, g(200), 0); catHead(c, { fur: 0, eyes: "sly" }); });
  },
  "boxed-loaf": (c) => {
    fade(c, 250, 215); path(c, "M0 88 H160", null, 2);
    path(c, "M34 54 L12 40 L22 34 L46 48Z M126 54 L148 40 L138 34 L114 48Z", g(200));
    path(c, "M42 60 C42 34 58 28 80 28 C102 28 118 34 118 60Z", g(170));
    at(c, 80, 38, 1, () => catHead(c, { fur: 170, eyes: "shut", patch: 60 }));
    box(c, 34, 54, 92, 38, g(228)); path(c, "M34 64 H126", g(0), 1.4); path(c, "M100 74 v12 m-5 -8 l5 -5 l5 5 M112 74 v12 m-5 -8 l5 -5 l5 5", null, 2);
  },
  "old-marmalade": (c) => {
    fade(c, 170, 235); path(c, "M22 100 V40 C22 14 138 14 138 40 V100Z", g(110)); path(c, "M36 100 V52 C36 32 124 32 124 52 V100Z", g(145), 1.6);
    path(c, "M42 102 C40 72 56 64 80 64 C104 64 120 72 118 102Z", g(210)); for (const d of ["M50 80 l12 3", "M110 80 l-12 3", "M46 92 l13 2", "M114 92 l-13 2"]) path(c, d, null, 3);
    at(c, 80, 46, 1.15, () => { catHead(c, { fur: 210, stripes: true, eyes: "wink" }); path(c, "M-25 -35 l5 12 l-9 -2Z", g(145), 0); path(c, "M-20 14 C-12 22 -6 16 0 16 C6 16 12 22 20 14", null, 2.4); });
  },
  "hallway-racer": (c) => {
    fade(c, 245, 245); path(c, "M0 0 L56 30 V66 L0 100Z M160 0 L118 30 V66 L160 100Z", g(195)); path(c, "M56 66 H118 L160 100 H0Z", g(125)); box(c, 74, 34, 24, 32, g(70)); oval(c, 93, 51, 1.6, 1.6, PAPER, 0);
    speed(c, 4, [38, 48, 58, 68, 78], 34);
    path(c, "M44 60 C58 44 88 46 106 56 L122 74 L114 77 L98 68 L74 70 L52 84 L45 79 L58 66Z", g(250)); path(c, "M48 60 C34 58 26 48 14 50", null, 6);
    at(c, 112, 50, 0.72, () => catHead(c, { fur: 250, eyes: "wide", patch: 40 }), 0.12);
  },
  hairball: (c) => {
    fade(c, 215, 250); oval(c, 80, 82, 66, 13, g(170)); oval(c, 80, 82, 52, 8, g(225), 1.6);
    oval(c, 80, 54, 30, 27, g(95)); c.lineWidth = 2; c.strokeStyle = INK;
    for (let i = 0; i < 26; i++) { const a = i * 0.9, r = 26 + (i % 3) * 5; c.stroke(new Path2D(`M${80 + Math.cos(a) * 12} ${54 + Math.sin(a) * 10} Q${80 + Math.cos(a + 0.5) * 28} ${54 + Math.sin(a + 0.5) * 25} ${80 + Math.cos(a + 0.2) * (r + 6)} ${54 + Math.sin(a + 0.2) * r}`)); }
    eye(c, 71, 50, 6, "wide", false, -1); eye(c, 90, 50, 6, "wide", false); path(c, "M74 64 q7 -5 14 0", null, 2.4);
  },
  "off-the-shelf": (c) => {
    fade(c, 240, 225); box(c, 0, 48, 96, 9, g(150)); path(c, "M14 57 v12 h12 M70 57 v12 h12", null, 3);
    path(c, "M4 48 C4 30 12 24 30 24 C50 24 54 34 56 48Z", g(60)); path(c, "M50 40 C64 34 78 34 92 38 C98 40 96 47 90 47 L56 48Z", g(60));
    at(c, 34, 24, 0.68, () => catHead(c, { fur: 60, eyes: "sly" }));
    at(c, 122, 58, 1, () => { path(c, "M-13 -14 H13 L10 16 H-10Z", PAPER); path(c, "M13 -8 C24 -8 22 8 11 7", null, 3); path(c, "M-10 0 H10", null, 1.6); }, 0.6);
    for (const [x, y] of [[104, 34], [128, 28], [142, 40]]) oval(c, x, y, 3, 4, g(80), 0); speed(c, 108, [84, 91], 26);
  },
  catnip: (c) => {
    fade(c, 250, 205); path(c, "M80 98 C78 70 82 46 80 14", null, 3.6);
    for (const [y, s] of [[82, 1.25], [62, 1.1], [44, 0.9], [28, 0.65]]) for (const d of [-1, 1]) { c.save(); c.translate(80, y); c.scale(d * s, s); path(c, "M0 0 C8 -18 28 -20 38 -12 C34 4 16 8 0 0Z", g(d > 0 ? 130 : 170)); path(c, "M0 0 L30 -10 M12 -4 l4 -8 M20 -7 l3 -7", null, 1.4); c.restore(); }
    stars(c, [[24, 28, 13], [134, 22, 14], [144, 68, 10], [18, 76, 9]], INK);
  },
  sunbeam: (c) => {
    c.fillStyle = g(120); c.fillRect(0, 0, 160, 100); path(c, "M50 0 H112 L150 100 H16Z", g(250), 0); path(c, "M81 0 L83 100", null, 1.6);
    path(c, "M34 82 C36 58 66 52 98 60 C124 66 128 84 118 90 H42Z", g(200)); path(c, "M118 86 C140 90 146 74 134 68", null, 7); oval(c, 98, 87, 12, 5, g(200)); 
    at(c, 52, 68, 0.76, () => catHead(c, { fur: 200, eyes: "shut", stripes: true }), -0.12);
  },
  "good-boy": (c) => {
    fade(c, 245, 245); path(c, "M0 74 H160 V100 H0Z", g(175)); for (let x = 4; x < 160; x += 26) { path(c, `M${x} 78 V36 l8 -9 l8 9 V78Z`, g(228)); } path(c, "M0 48 H160 M0 66 H160", null, 2);
    path(c, "M46 102 C44 74 58 64 80 64 C102 64 116 74 114 102Z", g(200)); path(c, "M66 72 L80 98 L94 72", g(250), 2);
    at(c, 80, 42, 1.18, () => dogHead(c, { fur: 205, ears: "flop", tongue: true, mask: 250, patch: 90 })); oval(c, 80, 84, 7, 7, PAPER);
  },
  "porch-barker": (c) => {
    fade(c, 190, 230); box(c, 0, 0, 14, 100, g(240)); box(c, 146, 0, 14, 100, g(240)); path(c, "M0 84 H160 V100 H0Z", g(140)); path(c, "M14 12 H146", null, 5);
    path(c, "M26 86 C24 60 40 52 58 56 L76 86Z", g(110)); 
    at(c, 62, 46, 0.98, () => { dogHead(c, { fur: 110, ears: "point", mask: 235, eyes: "sly" }); path(c, "M-10 18 Q0 13 12 18 L8 31 Q0 35 -7 31Z", INK); path(c, "M-5 27 Q0 24 6 27 L4 31 Q0 33 -4 31Z", g(190), 0); });
    for (const r of [18, 30, 42]) path(c, `M${96 + r * 0.6} ${58 - r * 0.62} Q${102 + r} 58 ${96 + r * 0.6} ${58 + r * 0.62}`, null, 3.6);
  },
  "sled-pair": (c) => {
    fade(c, 120, 200); path(c, "M0 54 L34 18 L58 44 L92 10 L132 46 L160 26 V70 H0Z", g(225)); path(c, "M0 70 Q80 58 160 72 V100 H0Z", PAPER, 2);
    for (const [x, f] of [[50, 70], [110, 140]]) { path(c, `M${x - 26} 102 C${x - 26} 78 ${x - 12} 72 ${x} 72 C${x + 12} 72 ${x + 26} 78 ${x + 26} 102Z`, g(f)); path(c, `M${x - 20} 84 L${x} 98 L${x + 20} 84`, null, 4); at(c, x, 54, 0.95, () => dogHead(c, { fur: f, ears: "point", mask: 252, tongue: f > 100, patch: 200 }), x < 80 ? -0.08 : 0.08); }
    for (const [x, y] of [[14, 16], [76, 26], [146, 14], [80, 86], [12, 84], [150, 60]]) oval(c, x, y, 2.4, 2.4, PAPER, 0);
  },
  "couch-bear": (c) => {
    fade(c, 245, 220); path(c, "M12 98 V44 C12 26 26 26 30 38 V28 C30 16 130 16 130 28 V38 C134 26 148 26 148 44 V98Z", g(165)); path(c, "M30 38 V74 H130 V38 M80 18 V60", null, 2);
    path(c, "M22 88 C22 58 48 54 84 56 C124 56 140 66 138 88Z", g(70)); oval(c, 116, 88, 15, 6, g(70));
    at(c, 56, 58, 1.1, () => dogHead(c, { fur: 70, ears: "round", eyes: "shut", patch: 50, mask: 170, jowls: true }), -0.06); path(c, "M108 40 l8 0 l-8 9 h8 M124 24 h11 l-11 12 h11", null, 2.4);
  },
  "ball-chaser": (c) => {
    fade(c, 250, 250); path(c, "M0 80 Q80 68 160 82 V100 H0Z", g(150)); speed(c, 2, [44, 54, 64, 74], 30);
    path(c, "M26 66 C42 46 74 48 90 56 L102 84 H92 L82 72 L54 72 L36 90 L27 86 L38 72Z", g(235)); path(c, "M30 62 C18 58 14 46 20 38", null, 6);
    at(c, 94, 50, 0.84, () => dogHead(c, { fur: 240, ears: "flop", eyes: "wide", tongue: true, patch: 40 }), 0.1);
    oval(c, 142, 26, 12, 12, g(205)); path(c, "M134 17 Q142 26 134 35 M150 17 Q142 26 150 35", null, 2);
  },
  "junkyard-duchess": (c) => {
    fade(c, 130, 200); for (const [x, y, w, h, v] of [[2, 62, 34, 22, 90], [6, 40, 28, 22, 180], [124, 56, 34, 28, 100], [128, 34, 26, 22, 200]]) box(c, x, y, w, h, g(v), 2.4, 4); for (const [x, y] of [[20, 82], [140, 82]]) { oval(c, x, y, 13, 13, g(40)); oval(c, x, y, 5, 5, g(210)); }
    path(c, "M44 102 C42 76 58 68 80 68 C102 68 118 76 116 102Z", g(150)); for (const x of [58, 69, 80, 91, 102]) oval(c, x, 79 + (5 - Math.abs(80 - x) * 0.2), 4.4, 4.4, PAPER, 2);
    at(c, 80, 50, 1.12, () => { dogHead(c, { fur: 150, ears: "round", eyes: "sly", jowls: true, patch: 90, mask: 220 }); path(c, "M-15 -24 L-19 -42 L-8 -33 L0 -46 L8 -33 L19 -42 L15 -24Z", PAPER); });
  },
  fetch: (c) => {
    fade(c, 235, 190); path(c, "M0 82 Q80 74 160 82 V100 H0Z", g(120), 2);
    c.setLineDash([6, 6]); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(new Path2D("M18 78 C34 8 108 0 128 40")); c.setLineDash([]);
    at(c, 108, 54, 0.95, () => { path(c, "M-34 -5 L28 -5 L38 -16 L43 -12 L35 -2 L35 6 L-34 6 Q-40 0 -34 -5Z", g(165)); path(c, "M-24 0 H-6 M4 1 H22", null, 1.6); oval(c, -34, 0.5, 3, 5, g(235), 1.8); }, 0.5);
    paw(c, 34, 88, 0.8, INK, 0.3); paw(c, 62, 90, 0.7, INK, 0.2);
  },
  "big-bark": (c) => {
    c.fillStyle = g(70); c.fillRect(0, 0, 160, 100);
    path(c, "M74 50 L64 26 L86 32 L92 8 L108 26 L132 6 L132 30 L158 34 L142 52 L158 72 L132 72 L126 96 L108 78 L88 92 L86 70 L64 74Z", PAPER, 3);
    path(c, "M4 104 C4 84 16 76 34 76 C52 76 64 84 64 104Z", g(190));
    at(c, 35, 46, 1.12, () => { dogHead(c, { fur: 190, ears: "point", patch: 90, mask: 250, eyes: "sly" }); path(c, "M-11 15 Q0 9 13 15 L10 32 Q0 39 -8 32Z", INK); path(c, "M-5 29 Q1 24 7 29 L5 33 Q0 36 -4 33Z", g(190), 0); }, 0.12);
    c.font = "21px 'Magic Pixel', sans-serif"; c.fillStyle = INK; c.textAlign = "center"; c.fillText("WOOF", 110, 60, 50);
  },
  "spiked-collar": (c) => {
    fade(c, 225, 250); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.02 + i * 0.12), x = 80 + Math.cos(a) * 54, y = 42 + Math.sin(a) * 30; at(c, x, y, 1, () => path(c, "M-6 0 L0 20 L6 0Z", g(235)), a - Math.PI / 2); }
    oval(c, 80, 42, 55, 31, g(45)); oval(c, 80, 36, 45, 21, g(205)); path(c, "M72 20 h16 v-10 h-16Z", PAPER); oval(c, 80, 84, 11, 11, PAPER); paw(c, 80, 84, 0.5, INK);
  },
  "belly-rub": (c) => {
    fade(c, 215, 240); path(c, "M14 74 C22 48 58 44 92 48 C130 50 146 66 142 82 C130 96 36 96 14 74Z", g(120)); path(c, "M40 72 C50 56 104 54 122 68 C112 82 56 84 40 72Z", g(248), 0);
    for (const [x, r] of [[50, -0.5], [106, 0.3], [126, 0.5]]) at(c, x, 48, 1, () => { box(c, -6, -26, 12, 30, g(120), 2.4, 6); oval(c, 0, -21, 3.4, 3.4, PAPER, 0); }, r);
    at(c, 28, 66, 0.78, () => dogHead(c, { fur: 120, ears: "flop", eyes: "shut", tongue: true, mask: 245 }), -1.35);
    path(c, "M92 0 L88 34 C76 40 72 54 78 60 C81 63 84 58 85 54 C84 64 88 68 91 64 L93 56 C93 66 98 68 101 63 L102 54 C104 62 110 62 111 56 L112 36 L114 0Z", PAPER);
  },
  "lily-lurker": (c) => {
    fade(c, 225, 170); reeds(c, 142); water(c, 56, 85); pad(c, 24, 82, 20); pad(c, 122, 90, 24);
    c.save(); c.beginPath(); c.rect(0, 0, 160, 62); c.clip(); at(c, 74, 56, 1.35, () => frogHead(c, { skin: 150, eyes: "sly" })); c.restore();
    c.strokeStyle = PAPER; c.lineWidth = 2.4; c.stroke(new Path2D("M14 63 Q74 70 134 63 M4 70 Q74 80 146 70"));
  },
  "dart-frog": (c) => {
    fade(c, 60, 130); path(c, "M-4 100 C30 60 100 50 166 66 V104 H-4Z", g(205)); path(c, "M10 94 C50 72 110 66 156 80", null, 1.6);
    path(c, "M52 82 C44 60 60 50 80 52 C102 50 114 62 108 82Z", g(245)); for (const s of [-1, 1]) { path(c, `M${80 + s * 26} 66 C${80 + s * 50} 58 ${80 + s * 48} 78 ${80 + s * 36} 84 L${80 + s * 50} 87`, null, 6); }
    for (const [x, y, r] of [[66, 76, 5], [94, 74, 6], [80, 80, 4]]) oval(c, x, y, r, r, INK, 0); at(c, 80, 48, 0.86, () => frogHead(c, { skin: 245, spots: true, eyes: "wide" }));
    at(c, 134, 26, 0.9, () => { oval(c, 0, 0, 14, 12, PAPER); box(c, -7, 7, 14, 10, PAPER, 2.4, 2); oval(c, -5, 0, 3.6, 4, INK, 0); oval(c, 5, 0, 3.6, 4, INK, 0); path(c, "M-2 9 v6 M3 9 v6", null, 1.6); });
  },
  "bog-bouncer": (c) => {
    fade(c, 70, 110); box(c, 98, 4, 56, 100, g(30)); box(c, 104, 12, 44, 90, g(150)); path(c, "M112 24 h28 v14 h-28Z", PAPER, 2);
    path(c, "M10 104 C8 68 30 60 58 60 C88 60 108 70 106 104Z", g(35)); path(c, "M46 62 L58 90 L70 62", PAPER, 2); path(c, "M55 66 h6 l4 24 l-7 8 l-7 -8Z", INK, 1); path(c, "M14 92 C34 78 80 78 102 92", null, 8); c.strokeStyle = g(180); c.lineWidth = 1.6; c.stroke(new Path2D("M16 88 C34 75 80 75 100 88"));
    at(c, 58, 42, 1.08, () => { frogHead(c, { skin: 175 }); for (const s of [-1, 1]) box(c, s * 19 - 13, -24, 26, 13, INK, 0, 5); path(c, "M-8 -19 H8", null, 3); });
  },
  "tadpole-trio": (c) => {
    fade(c, 215, 110); for (const [x, y] of [[20, 20], [140, 30], [70, 12], [112, 86], [30, 84]]) oval(c, x, y, 4, 4, PAPER, 1.6);
    for (const [x, y, s, r, e] of [[52, 36, 1, 0.15, "open"], [106, 44, 1.15, -0.2, "wide"], [58, 74, 0.9, 0.05, "shut"]] as [number, number, number, number, Eyes][]) at(c, x, y, s, () => { path(c, "M-12 -4 C-26 -12 -30 6 -44 -4 C-34 12 -24 6 -12 7Z", g(70)); oval(c, 0, 0, 18, 14, g(70)); oval(c, 6, 5, 9, 6, g(170), 0); eye(c, 2, -4, 5, e, false, -1); eye(c, 13, -4, 4.4, e, false, 1); path(c, "M5 6 q5 3 9 -1", null, 1.8); }, r);
  },
  "rain-singer": (c) => {
    fade(c, 130, 190); rain(c, 26, PAPER); path(c, "M34 34 C40 4 120 4 126 34 C114 26 104 28 96 34 C88 26 72 26 64 34 C56 28 46 26 34 34Z", g(240)); path(c, "M112 30 V84", null, 3);
    water(c, 86, 70); pad(c, 78, 88, 46, 190); path(c, "M52 88 C50 72 64 66 76 66 C92 66 104 74 100 88Z", g(160)); at(c, 74, 56, 0.8, () => { frogHead(c, { skin: 160, eyes: "shut", puff: true }); oval(c, 0, 10, 8, 6, INK, 0); });
    for (const [x, y] of [[22, 54], [138, 58]]) { oval(c, x, y + 10, 5, 4, INK, 0); path(c, `M${x + 4} ${y + 10} V${y - 8} q8 2 8 10`, null, 2.6); }
  },
  "bullfrog-baron": (c) => {
    fade(c, 235, 235); path(c, "M0 0 H26 C22 40 30 70 18 100 H0Z M160 0 H134 C138 40 130 70 142 100 H160Z", g(80)); 
    path(c, "M24 104 C22 74 48 66 80 66 C112 66 138 74 136 104Z", g(50)); path(c, "M62 68 L80 94 L98 68Z", PAPER); path(c, "M80 74 l-11 -6 v13Z M80 74 l11 -6 v13Z", INK);
    at(c, 80, 52, 1.12, () => { frogHead(c, { skin: 135, eyes: "sly", grin: true }); eye(c, 19, -18, 8, "open", false); oval(c, 19, -18, 11.5, 11.5, null, 2.6); path(c, "M30 -14 Q38 6 33 26", null, 1.6); });
    box(c, 62, 1, 36, 25, g(20), 2, 2); path(c, "M48 27 H112", null, 5); c.fillStyle = g(200); c.fillRect(63, 17, 34, 5);
  },
  "tongue-lash": (c) => {
    c.fillStyle = g(245); c.fillRect(0, 0, 160, 100); for (let i = 0; i < 14; i++) { const a = i * 0.45; path(c, `M132 40 L${132 + Math.cos(a) * 180} ${40 + Math.sin(a) * 180} L${132 + Math.cos(a + 0.16) * 180} ${40 + Math.sin(a + 0.16) * 180}Z`, g(195), 0); }
    at(c, 36, 62, 1.1, () => { frogHead(c, { skin: 120, eyes: "sly" }); path(c, "M4 4 Q22 0 34 6 Q30 20 8 18Z", INK); }); c.lineCap = "round"; path(c, "M58 72 C84 92 98 36 124 42", null, 12); c.strokeStyle = g(205); c.lineWidth = 7; c.stroke(new Path2D("M58 72 C84 92 98 36 124 42")); c.lineCap = "butt"; oval(c, 128, 41, 10, 9, g(205));
    at(c, 136, 32, 1, () => { oval(c, -6, -9, 5, 9, PAPER, 1.6, -0.5); oval(c, 7, -9, 5, 9, PAPER, 1.6, 0.5); oval(c, 0, 0, 7, 6, INK, 0); });
  },
  downpour: (c) => {
    fade(c, 120, 215); rain(c, 60); path(c, "M22 46 C8 46 8 26 26 26 C28 8 58 4 66 18 C78 4 108 8 108 24 C128 18 146 30 140 46Z", g(60)); c.strokeStyle = g(190); c.lineWidth = 2; c.stroke(new Path2D("M30 28 C34 14 54 12 62 24 M74 22 C84 12 100 16 102 28"));
    water(c, 82, 90); for (const [x, y] of [[36, 86], [84, 90], [124, 86]]) { oval(c, x, y, 13, 3.6, null, 1.8); path(c, `M${x - 5} ${y - 3} l-4 -7 M${x} ${y - 4} v-9 M${x + 5} ${y - 3} l4 -7`, null, 2); }
  },
  "lily-pad": (c) => {
    fade(c, 90, 60); water(c, 0, 75); path(c, "M80 56 L140 40 A64 34 0 1 1 124 30Z", g(205), 3); for (const d of ["M80 56 L20 46", "M80 56 L36 78", "M80 56 L82 90", "M80 56 L122 78", "M80 56 L52 28", "M80 56 L88 24"]) path(c, d, null, 1.6);
    at(c, 62, 50, 1, () => { for (const r of [-1.2, -0.6, 0.6, 1.2, 0]) at(c, 0, 0, 1, () => path(c, "M0 4 C-11 -8 -7 -24 0 -32 C7 -24 11 -8 0 4Z", PAPER), r); oval(c, 0, 0, 8, 5, g(150)); });
  },
  "slime-coat": (c) => {
    fade(c, 240, 240); box(c, 44, 24, 72, 74, g(250), 2.8, 8); box(c, 52, 10, 56, 15, g(60), 2.4, 3); path(c, "M38 20 C40 8 120 8 122 20 C126 40 116 40 116 52 C116 62 106 62 106 50 C106 42 98 42 98 52 V72 C98 82 86 82 86 72 V54 C86 46 76 46 76 54 C76 64 64 64 64 54 C64 46 56 46 56 58 C56 68 44 66 44 54 C44 42 34 38 38 20Z", g(115)); c.strokeStyle = PAPER; c.lineWidth = 3; c.stroke(new Path2D("M48 22 Q50 16 60 15 M91 60 V70"));
    at(c, 80, 84, 0.34, () => frogHead(c, { skin: 200, grin: true })); for (const [x, y, r] of [[24, 70, 6], [30, 86, 4], [136, 76, 7]]) oval(c, x, y, r, r, g(115), 2);
  },
};

/** Draw a card's picture into a canvas at w x h dots, in pure black and white. */
export function drawArt(canvas: HTMLCanvasElement, id: string, w: number, h: number) {
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return;
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  // Cover the frame, keeping the drawing's proportions.
  const s = Math.max(w / ART_W, h / ART_H);
  c.setTransform(s, 0, 0, s, (w - ART_W * s) / 2, (h - ART_H * s) / 2);
  c.lineJoin = "round";
  ART[id]?.(c);
  const im = c.getImageData(0, 0, w, h), px = im.data;
  // Atkinson dithering: crisp whites and solid blacks.
  const v = new Float32Array(w * h);
  for (let i = 0; i < v.length; i++) v[i] = px[i * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, on = v[i] > 127 ? 255 : 0, e = (v[i] - on) / 8;
    v[i] = on;
    if (x + 1 < w) v[i + 1] += e;
    if (x + 2 < w) v[i + 2] += e;
    if (y + 1 < h) { if (x) v[i + w - 1] += e; v[i + w] += e; if (x + 1 < w) v[i + w + 1] += e; }
    if (y + 2 < h) v[i + 2 * w] += e;
    // The panel's own black and white, not the monitor's.
    px[i * 4] = on ? 222 : 33; px[i * 4 + 1] = on ? 223 : 33; px[i * 4 + 2] = on ? 216 : 33; px[i * 4 + 3] = 255;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.putImageData(im, 0, 0);
}
