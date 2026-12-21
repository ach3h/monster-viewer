/*!
 * patch-gg/pixelfx (https://github.com/patch-gg/pixelfx) - MIT License
 * Copyright (c) 2026 Patch (plus Sprite Fusion VFX adaptations, MIT, Copyright (c) 2026 Hugo Duprez)
 * Bundled core + 32 selected VFX modules for Wasteland Monster Battle.
 */
(function(G){
"use strict";

const _c_math=(function(){

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
const remap = (x, a0, a1, b0, b1) => lerp(b0, b1, invLerp(a0, a1, x));
const fract = (x) => x - Math.floor(x);
const wrap = (x, m) => ((x % m) + m) % m;
/** Progress 0..1 of t through the window [t0, t1]: 0 before it, 1 after it. */
const seg = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
/** Hermite smoothstep of x between e0 and e1. */
const smooth = (e0, e1, x) => {
const t = seg(x, e0, e1);
return t * t * (3 - 2 * t);
};
/** 0 → 1 → 0 over the window [t0, t1] (sine bump). */
const bump = (t, t0, t1) => (t <= t0 || t >= t1 ? 0 : Math.sin(Math.PI * seg(t, t0, t1)));
const pingpong = (x) => 1 - Math.abs(wrap(x, 2) - 1);
const dist = (x0, y0, x1, y1) => Math.hypot(x1 - x0, y1 - y0);
const angleTo = (x0, y0, x1, y1) => Math.atan2(y1 - y0, x1 - x0);
/** Easing curves: input 0..1, output 0..1 (back and elastic overshoot). */
const ease = {
linear: (t) => t,
inQuad: (t) => t * t,
outQuad: (t) => 1 - (1 - t) * (1 - t),
inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
inCubic: (t) => t * t * t,
outCubic: (t) => 1 - Math.pow(1 - t, 3),
inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
inQuart: (t) => t * t * t * t,
outQuart: (t) => 1 - Math.pow(1 - t, 4),
inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
inSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
outSine: (t) => Math.sin((t * Math.PI) / 2),
inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
inBack: (t, s = 1.70158) => (t <= 0 ? 0 : t >= 1 ? 1 : (s + 1) * t * t * t - s * t * t),
outBack: (t, s = 1.70158) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2)),
outElastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
outBounce: (t) => {
const n = 7.5625, d = 2.75;
if (t < 1 / d) return n * t * t;
if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
return n * (t -= 2.625 / d) * t + 0.984375;
},
};
/** 32-bit integer hash of any number of integers. */
function hash(...ns) {
let h = 0x9e3779b9;
for (const n of ns) {
h = Math.imul(h ^ (n | 0), 0x85ebca6b);
h ^= h >>> 13;
h = Math.imul(h, 0xc2b2ae35);
h ^= h >>> 16;
}
return h >>> 0;
}
/** Deterministic random number in [0, 1) from integers (seed, particle index, which value...). */
const rand = (...ns) => hash(...ns) / 4294967296;
/** Seeded random generator (mulberry32). */
class Rng {
constructor(seed = 1) {
this.s = seed >>> 0 || 1;
}
next() {
let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
range(a, b) {
return a + (b - a) * this.next();
}
int(a, b) {
return Math.floor(this.range(a, b + 1));
}
chance(p) {
return this.next() < p;
}
sign() {
return this.next() < 0.5 ? -1 : 1;
}
pick(list) {
return list[Math.floor(this.next() * list.length)];
}
/** Roughly normal, mean 0, sd 1. */
gauss() {
return (this.next() + this.next() + this.next() + this.next() - 2) * 1.732;
}
}
/** A generator for one particle: rng(seed, i) gives the same numbers every frame. */
const rng = (...ns) => new Rng(hash(...ns));
/** Smooth 1D value noise in [-1, 1]. */
function noise(x, seed = 0) {
const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
return lerp(rand(i, seed), rand(i + 1, seed), u) * 2 - 1;
}
/** Smooth 2D value noise in [-1, 1]. */
function noise2(x, y, seed = 0) {
const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
const a = rand(ix, iy, seed), b = rand(ix + 1, iy, seed), c = rand(ix, iy + 1, seed), d = rand(ix + 1, iy + 1, seed);
return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
/** Fractal 2D noise in about [-1, 1]. */
function fbm(x, y, seed = 0, octaves = 3) {
let s = 0, a = 0.5, n = 0;
for (let o = 0; o < octaves; o++) {
s += noise2(x, y, seed + o * 101) * a;
n += a;
x *= 2.03;
y *= 2.03;
a *= 0.5;
}
return s / n;
}
/**
* 2D value noise whose lattice repeats every px cells in x and py cells in y (0: no repeat). Scroll it by
* exactly py cells over a loop and the loop has no seam: tileNoise(x, y + phase * py, 0, py).
*/
function tileNoise(x, y, px = 0, py = 0, seed = 0) {
const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
const x0 = px ? wrap(ix, px) : ix, x1 = px ? wrap(ix + 1, px) : ix + 1;
const y0 = py ? wrap(iy, py) : iy, y1 = py ? wrap(iy + 1, py) : iy + 1;
const a = rand(x0, y0, seed), b = rand(x1, y0, seed), c = rand(x0, y1, seed), d = rand(x1, y1, seed);
return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
/** Fractal tileNoise: every octave keeps the repeat, so scrolled fields still loop. */
function tileFbm(x, y, px = 0, py = 0, seed = 0, octaves = 3) {
let s = 0, a = 0.5, n = 0, k = 1;
for (let o = 0; o < octaves; o++) {
s += tileNoise(x * k, y * k, px * k, py * k, seed + o * 101) * a;
n += a;
a *= 0.5;
k *= 2;
}
return s / n;
}
/** Noise that loops: the same value at phase 0 and phase 1 (for seamless loops). */
function loopNoise(phase, radius = 1, seed = 0) {
const a = phase * TAU;
return noise2(Math.cos(a) * radius + 50, Math.sin(a) * radius + 50, seed);
}
return {TAU,clamp,lerp,invLerp,remap,fract,wrap,seg,smooth,bump,pingpong,dist,angleTo,ease,hash,rand,Rng,rng,noise,noise2,fbm,tileNoise,tileFbm,loopNoise};
})();
const _c_color=(function(){
const {clamp}=_c_math;
const rgb = (r, g, b) => (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
const red = (c) => c & 255;
const green = (c) => (c >>> 8) & 255;
const blue = (c) => (c >>> 16) & 255;
/** "#rgb" or "#rrggbb" (or a color number, passed through) to a color number. */
function hex(h) {
if (typeof h === "number") return h;
let s = h.replace("#", "");
if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
const v = parseInt(s.slice(0, 6), 16);
return rgb((v >> 16) & 255, (v >> 8) & 255, v & 255);
}
const toHex = (c) => "#" + [red(c), green(c), blue(c)].map((v) => v.toString(16).padStart(2, "0")).join("");
/** Linear mix of two colors. */
function mix(a, b, t) {
t = clamp(t);
return rgb(red(a) + (red(b) - red(a)) * t, green(a) + (green(b) - green(a)) * t, blue(a) + (blue(b) - blue(a)) * t);
}
/** Multiply a color's brightness by k. */
const scale = (c, k) => rgb(Math.min(255, red(c) * k), Math.min(255, green(c) * k), Math.min(255, blue(c) * k));
/** Perceived brightness 0..1. */
const luma = (c) => (0.299 * red(c) + 0.587 * green(c) + 0.114 * blue(c)) / 255;
/** A list of hex strings (dark to bright) to color numbers. */
const ramp = (list) => list.map(hex);
/**
* Resample a ramp to exactly n steps, keeping its ends (the darkest and brightest stay put). Lets an effect
* index steps by number (C[5]) whatever length of palette a caller passes.
*/
function fit(r, n) {
r = r.map(hex);
if (r.length === n) return r;
return Array.from({ length: n }, (_, i) => r[Math.round((i * (r.length - 1)) / Math.max(1, n - 1))]);
}
/** The ramp step for t in 0..1, no blending: pixel art picks a color, it doesn't fade between two. */
const at = (r, t) => r[clamp(Math.floor(t * r.length), 0, r.length - 1)];
/** Blended color along a ramp (for light, where smooth is right). */
function blend(r, t) {
const x = clamp(t) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(x));
return mix(r[i], r[i + 1], x - i);
}
const PAL = {
fire: ["#1f0b10", "#4a1118", "#8c1d1c", "#cc3a1a", "#f2701f", "#ffae35", "#ffe27a", "#fff8d6"],
ember: ["#1a0a0e", "#3d1012", "#701a14", "#a8301a", "#e0561e", "#ff8a2a", "#ffc46a"],
lava: ["#14060a", "#380a10", "#6e1210", "#ac2410", "#e8501a", "#ff8c2a", "#ffd25a"],
smoke: ["#0e0c12", "#1d1a22", "#2e2a35", "#433e4b", "#5c5664", "#7b7484", "#a39cab"],
dust: ["#1c1610", "#33281c", "#4f3f2c", "#6e5a40", "#927a58", "#b89f78", "#dcc8a2"],
ice: ["#0c1430", "#162c5c", "#1f4f94", "#2f7fcc", "#58b4ec", "#9bdcff", "#d8f4ff", "#ffffff"],
water: ["#081830", "#0e2e5a", "#14508c", "#1c76bc", "#36a2e0", "#78ccf4", "#c4ecff", "#ffffff"],
electric: ["#0a0f2e", "#172a78", "#2550d0", "#3f8cff", "#7cc8ff", "#c8f0ff", "#ffffff"],
volt: ["#24160a", "#5e3a0c", "#a8680f", "#e8a218", "#ffd23c", "#fff08a", "#ffffff"],
poison: ["#0d1a0c", "#173a14", "#265e18", "#3f8a1e", "#6cb82a", "#a8e04a", "#e0ff8a"],
holy: ["#2a1c08", "#5a3e10", "#9a6c18", "#d8a428", "#ffd84a", "#fff09a", "#fffbe6", "#ffffff"],
heal: ["#08201a", "#0f3f2c", "#17663e", "#24924e", "#3ec466", "#7ee88a", "#c8ffc4", "#ffffff"],
arcane: ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"],
shadow: ["#050308", "#0f0a18", "#1c1230", "#2c1a4a", "#432468", "#5e3290", "#8048b8", "#a970e0"],
blood: ["#14040a", "#3a0a14", "#6a101c", "#a01824", "#d42a30", "#ff5a50", "#ff9a8a"],
earth: ["#140e0a", "#2a1e14", "#47321e", "#69492a", "#8e6638", "#b88a52", "#dcb47c"],
stone: ["#0e0e12", "#1c1c24", "#2c2c38", "#42424f", "#5c5c6b", "#7d7d8c", "#a4a4b2", "#d0d0da"],
gold: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"],
leaf: ["#0c1a0e", "#163418", "#225224", "#357530", "#4f9a3a", "#7cc048", "#b4e070", "#e4ffb0"],
wood: ["#160c06", "#2e1a0c", "#4a2c14", "#6a421e", "#8e5c2c", "#b47c40", "#d8a464"],
metal: ["#0c0e14", "#1c2230", "#2e3648", "#4a5468", "#6e7a90", "#9aa6ba", "#d0d8e6", "#ffffff"],
bone: ["#1a1814", "#3a352c", "#5e5648", "#8a806c", "#b8ad96", "#e4dcc8", "#fffaf0"],
neon: ["#1a0516", "#3d0a33", "#701560", "#b0228f", "#f53cd1", "#ff86e6", "#ffd2f6", "#ffffff"],
cyber: ["#041418", "#08303a", "#0c5260", "#108088", "#18b4b0", "#4ce8d8", "#b4fff0", "#ffffff"],
matrix: ["#020a04", "#05200c", "#0a3c16", "#106624", "#1a9a34", "#3cd650", "#a4ffa8", "#e8ffe8"],
candy: ["#ff4a5a", "#ff9a2a", "#ffe03c", "#5ad84a", "#3cc8ff", "#7a6cff", "#f53cd1"],
night: ["#07060d", "#0c0a18", "#131026", "#1b1734", "#241f44", "#2f2956"],
};
/** The same ramps as color numbers. */
const RAMP = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, ramp(v)]));
const WHITE = hex("#ffffff");
const BLACK = hex("#000000");
const INK = hex("#0b0a10");
const PATCH = hex("#f53cd1");
return {rgb,red,green,blue,hex,toHex,mix,scale,luma,ramp,fit,at,blend,PAL,RAMP,WHITE,BLACK,INK,PATCH};
})();
const _c_particles=(function(){
const {rng,clamp}=_c_math;
/**
* Where a particle is after t seconds, launched from (x, y) at (vx, vy) px/s, under gravity g (px/s²,
* positive is down) and linear drag (1/s). Returns [x, y].
*/
function fly(x, y, vx, vy, t, g = 0, drag = 0) {
if (drag <= 0) return [x + vx * t, y + vy * t + 0.5 * g * t * t];
const f = (1 - Math.exp(-drag * t)) / drag, vt = g / drag;
return [x + vx * f, y + vt * t + (vy - vt) * f];
}
/** Its velocity at t, for streaks that point along the motion. Returns [vx, vy]. */
function flyV(vx, vy, t, g = 0, drag = 0) {
if (drag <= 0) return [vx, vy + g * t];
const e = Math.exp(-drag * t), vt = g / drag;
return [vx * e, vt + (vy - vt) * e];
}
/**
* n one-shot particles: fn(r, i) with a repeatable rng per particle (the same numbers every frame).
*/
function burst(n, seed, fn) {
for (let i = 0; i < n; i++) fn(rng(seed, i), i);
}
/**
* Particles that repeat every `period` seconds, for loops with no seam. Particle i is born at its own
* phase in the period and lives `life` seconds (a number, or a function of an rng). For every live copy,
* fn(age, life, r, i) is called; r is a fresh rng for particle i, the same each period.
*/
function cycle(t, period, count, seed, life, fn) {
for (let i = 0; i < count; i++) {
const g = rng(seed, i, 911);
const born = g.next() * period;
const L = typeof life === "function" ? life(g) : life;
let age = (((t - born) % period) + period) % period;
for (; age < L; age += period) fn(age, L, rng(seed, i), i);
}
}
/**
* Particles born at a steady rate between t0 and t1 (an emitter that stops): fn(age, life, r, i) for every
* particle alive at t. rate is particles per second.
*/
function stream(t, t0, t1, rate, seed, life, fn) {
const n = Math.floor((Math.min(t, t1) - t0) * rate);
for (let i = 0; i <= n; i++) {
const born = t0 + i / rate, g = rng(seed, i, 911), L = typeof life === "function" ? life(g) : life;
const age = t - born;
if (age >= 0 && age < L) fn(age, L, rng(seed, i), i);
}
}
/** A simple simulated particle list, for effects that export create() and keep state. */
class Particles {
constructor() {
this.list = [];
}
/** p: { x, y, vx, vy, life, g?, drag?, ground?, bounce? } plus anything you want to draw with. */
add(p) {
p.age = 0;
p.g ??= 0;
p.drag ??= 0;
this.list.push(p);
return p;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const p = this.list[i];
if ((p.age += dt) >= p.life) {
this.list.splice(i, 1);
continue;
}
p.vx -= p.vx * p.drag * dt;
p.vy += p.g * dt - p.vy * p.drag * dt;
p.x += p.vx * dt;
p.y += p.vy * dt;
if (p.ground !== undefined && p.y > p.ground) {
p.y = p.ground;
p.vy = -Math.abs(p.vy) * (p.bounce ?? 0.3);
p.vx *= 0.7;
}
}
}
/** Life left, 1 at birth to 0 at death. */
static k(p) {
return clamp(1 - p.age / p.life);
}
}
return {fly,flyV,burst,cycle,stream,Particles};
})();
const _c_shapes=(function(){
const {TAU}=_c_math;
/**
* A jagged lightning path from (x0, y0) to (x1, y1) by midpoint displacement. jag is how far a midpoint
* may move sideways, as a share of the segment's length. Returns [[x, y], ...].
*/
function bolt(r, x0, y0, x1, y1, { jag = 0.22, depth = 5 } = {}) {
let pts = [[x0, y0], [x1, y1]];
for (let d = 0; d < depth; d++) {
const next = [pts[0]];
for (let i = 1; i < pts.length; i++) {
const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
const off = (r.next() * 2 - 1) * jag * L;
next.push([(ax + bx) / 2 + (-dy / (L || 1)) * off, (ay + by) / 2 + (dx / (L || 1)) * off], pts[i]);
}
pts = next;
}
return pts;
}
/** Forks off a bolt path: count branches, each up to len px long. Returns a list of paths. */
function forks(r, path, { count = 3, len = 20, jag = 0.3, spread = 0.9 } = {}) {
const out = [];
for (let k = 0; k < count; k++) {
const i = 1 + Math.floor(r.next() * (path.length - 2)), [x, y] = path[i], [px, py] = path[i - 1];
const a = Math.atan2(y - py, x - px) + (r.next() < 0.5 ? -1 : 1) * spread * (0.4 + 0.6 * r.next());
const l = len * (0.4 + 0.6 * r.next());
out.push(bolt(r, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, { jag, depth: 3 }));
}
return out;
}
/** A star: n points between radii r1 (tips) and r0 (inner corners). */
function star(cx, cy, r0, r1, n = 5, rot = -Math.PI / 2) {
const pts = [];
for (let i = 0; i < n * 2; i++) {
const a = rot + (i * Math.PI) / n, r = i % 2 ? r0 : r1;
pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
}
return pts;
}
/** A regular polygon with n sides. */
function ngon(cx, cy, r, n = 6, rot = 0) {
return Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + (i * TAU) / n) * r, cy + Math.sin(rot + (i * TAU) / n) * r]);
}
/** Positions of pos(t - i * dt) for i = 0..n-1: a moving thing's trail, newest first. */
function trail(pos, t, n, dt) {
const out = [];
for (let i = 0; i < n; i++) out.push(pos(Math.max(0, t - i * dt)));
return out;
}
return {bolt,forks,star,ngon,trail};
})();
const _c_font=(function(){

const MINI = {
A: ".#.|#.#|###|#.#|#.#", B: "##.|#.#|##.|#.#|##.", C: ".##|#..|#..|#..|.##", D: "##.|#.#|#.#|#.#|##.",
E: "###|#..|##.|#..|###", F: "###|#..|##.|#..|#..", G: ".##|#..|#.#|#.#|.##", H: "#.#|#.#|###|#.#|#.#",
I: "###|.#.|.#.|.#.|###", J: "..#|..#|..#|#.#|.#.", K: "#.#|#.#|##.|#.#|#.#", L: "#..|#..|#..|#..|###",
M: "#.#|###|###|#.#|#.#", N: "##.|#.#|#.#|#.#|#.#", O: ".#.|#.#|#.#|#.#|.#.", P: "##.|#.#|##.|#..|#..",
Q: ".#.|#.#|#.#|##.|.##", R: "##.|#.#|##.|#.#|#.#", S: ".##|#..|.#.|..#|##.", T: "###|.#.|.#.|.#.|.#.",
U: "#.#|#.#|#.#|#.#|###", V: "#.#|#.#|#.#|#.#|.#.", W: "#.#|#.#|###|###|#.#", X: "#.#|#.#|.#.|#.#|#.#",
Y: "#.#|#.#|.#.|.#.|.#.", Z: "###|..#|.#.|#..|###",
0: "###|#.#|#.#|#.#|###", 1: ".#.|##.|.#.|.#.|###", 2: "##.|..#|.#.|#..|###", 3: "##.|..#|.#.|..#|##.",
4: "#.#|#.#|###|..#|..#", 5: "###|#..|##.|..#|##.", 6: ".##|#..|###|#.#|###", 7: "###|..#|.#.|.#.|.#.",
8: "###|#.#|###|#.#|###", 9: "###|#.#|###|..#|##.",
"+": "...|.#.|###|.#.|...", "-": "...|...|###|...|...", "!": "#|#|#|.|#", "?": "##.|..#|.#.|...|.#.",
".": ".|.|.|.|#", ",": "..|..|..|.#|#.", ":": ".|#|.|#|.", "/": "..#|..#|.#.|#..|#..",
"%": "#.#|..#|.#.|#..|#.#", x: "...|#.#|.#.|#.#|...", "*": "#.#|.#.|#.#|...|...", "'": "#|#|.|.|.",
"(": ".#|#.|#.|#.|.#", ")": "#.|.#|.#|.#|#.", "<": "..#|.#.|#..|.#.|..#", ">": "#..|.#.|..#|.#.|#..",
"=": "...|###|...|###|...", _: "...|...|...|...|###", "#": "#.#|###|#.#|###|#.#",
};
const BIG = {
A: ".###.|#...#|#...#|#####|#...#|#...#|#...#", B: "####.|#...#|#...#|####.|#...#|#...#|####.",
C: ".###.|#...#|#....|#....|#....|#...#|.###.", D: "####.|#...#|#...#|#...#|#...#|#...#|####.",
E: "#####|#....|#....|####.|#....|#....|#####", F: "#####|#....|#....|####.|#....|#....|#....",
G: ".###.|#...#|#....|#.###|#...#|#...#|.####", H: "#...#|#...#|#...#|#####|#...#|#...#|#...#",
I: "###|.#.|.#.|.#.|.#.|.#.|###", J: "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#", L: "#....|#....|#....|#....|#....|#....|#####",
M: "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#", N: "#...#|#...#|##..#|#.#.#|#..##|#...#|#...#",
O: ".###.|#...#|#...#|#...#|#...#|#...#|.###.", P: "####.|#...#|#...#|####.|#....|#....|#....",
Q: ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#", R: "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
S: ".####|#....|#....|.###.|....#|....#|####.", T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
U: "#...#|#...#|#...#|#...#|#...#|#...#|.###.", V: "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
W: "#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.", X: "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
Y: "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..", Z: "#####|....#|...#.|..#..|.#...|#....|#####",
0: ".###.|#...#|#..##|#.#.#|##..#|#...#|.###.", 1: ".#.|##.|.#.|.#.|.#.|.#.|###",
2: ".###.|#...#|....#|...#.|..#..|.#...|#####", 3: "#####|...#.|..#..|...#.|....#|#...#|.###.",
4: "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.", 5: "#####|#....|####.|....#|....#|#...#|.###.",
6: "..##.|.#...|#....|####.|#...#|#...#|.###.", 7: "#####|....#|...#.|..#..|.#...|.#...|.#...",
8: ".###.|#...#|#...#|.###.|#...#|#...#|.###.", 9: ".###.|#...#|#...#|.####|....#|...#.|.##..",
"!": "#|#|#|#|#|.|#", "?": ".###.|#...#|....#|...#.|..#..|.....|..#..", "+": ".....|..#..|..#..|#####|..#..|..#..|.....",
"-": "....|....|....|####|....|....|....", ".": ".|.|.|.|.|.|#", ",": "..|..|..|..|..|.#|#.", ":": ".|.|#|.|.|#|.",
"/": "....#|....#|...#.|..#..|.#...|#....|#....", "%": "##...|##..#|...#.|..#..|.#...|#..##|...##",
x: ".....|.....|#...#|.#.#.|..#..|.#.#.|#...#", "*": ".....|..#..|#.#.#|.###.|#.#.#|..#..|.....", "'": "#|#|.|.|.|.|.",
"<": "...#|..#.|.#..|#...|.#..|..#.|...#", ">": "#...|.#..|..#.|...#|..#.|.#..|#...", "=": "....|....|####|....|####|....|....",
"(": "..#|.#.|#..|#..|#..|.#.|..#", ")": "#..|.#.|..#|..#|..#|.#.|#..", "#": ".#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.",
};
function build(table, h) {
const out = {};
for (const [ch, src] of Object.entries(table)) {
const rows = src.split("|");
out[ch] = { w: rows[0].length, rows: rows.map((r) => [...r].map((c) => c === "#")) };
if (rows.length !== h) throw new Error(`glyph ${ch} has ${rows.length} rows, expected ${h}`);
}
return out;
}
const FONTS = {
mini: { h: 5, space: 2, gap: 1, glyphs: build(MINI, 5) },
big: { h: 7, space: 3, gap: 1, glyphs: build(BIG, 7) },
};
/** Width in font pixels of a string (before scaling). */
function textWidth(str, font = "mini") {
const F = FONTS[font];
let w = 0;
for (const ch of String(str)) {
const g = F.glyphs[ch] ?? F.glyphs[ch.toUpperCase()];
w += (g ? g.w : F.space) + F.gap;
}
return Math.max(0, w - F.gap);
}
/** Calls plot(x, y) for every inked font pixel of str, with the top-left of the text at (0, 0). */
function rasterText(str, font, plot) {
const F = FONTS[font];
let x = 0;
for (const ch of String(str)) {
const g = F.glyphs[ch] ?? F.glyphs[ch.toUpperCase()];
if (!g) {
x += F.space + F.gap;
continue;
}
for (let r = 0; r < F.h; r++) for (let c = 0; c < g.w; c++) if (g.rows[r][c]) plot(x + c, r);
x += g.w + F.gap;
}
}
return {FONTS,textWidth,rasterText};
})();
const _c_painter=(function(){
const {clamp}=_c_math;
const {hex}=_c_color;
const {rasterText,textWidth,FONTS}=_c_font;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const OUT = { c: 0, a: 1, l: 0, k: 0 };
const sprites = new WeakMap();
const call = (v, ...args) => (typeof v === "function" ? v(...args) : v);
class Painter {
constructor(frame) {
this.frame = frame;
this.reset();
}
/** Re-read the frame and clear placement, fade and light strength. */
reset() {
const f = this.frame;
this.w = f.w; this.h = f.h; this.ox = f.ox | 0; this.oy = f.oy | 0; this.C = f.color; this.L = f.light;
this.tx = 0; this.ty = 0; this.fx = 1; this.cs = 1; this.sn = 0;
this.fade = 1; this.lightK = 1; this.layer = "front";
return this;
}
/** Put the effect's origin at (x, y) in frame space, mirrored if flip, rotated by angle (radians). */
place(x, y, flip = false, angle = 0) {
this.tx = x; this.ty = y; this.fx = flip ? -1 : 1; this.cs = Math.cos(angle); this.sn = Math.sin(angle);
return this;
}
toX(x, y) { return this.tx + x * this.fx * this.cs - y * this.sn; }
toY(x, y) { return this.ty + x * this.fx * this.sn + y * this.cs; }
fromX(sx, sy) { const dx = sx - this.tx, dy = sy - this.ty; return (dx * this.cs + dy * this.sn) * this.fx; }
fromY(sx, sy) { const dx = sx - this.tx, dy = sy - this.ty; return -dx * this.sn + dy * this.cs; }
cellX(x, y) { return Math.floor(this.toX(Math.floor(x) + 0.5, Math.floor(y) + 0.5)); }
cellY(x, y) { return Math.floor(this.toY(Math.floor(x) + 0.5, Math.floor(y) + 0.5)); }
put(sx, sy, c, a = 1) {
if (!c) return;
a *= this.fade;
if (a < 1 && a <= BAYER[((sy & 3) << 2) | (sx & 3)]) return;
const x = sx - this.ox, y = sy - this.oy;
if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
this.C[y * this.w + x] = c;
}
add(sx, sy, c, k = 1) {
k *= this.fade * this.lightK;
if (k <= 0.004) return;
const x = sx - this.ox, y = sy - this.oy;
if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
const i = y * this.w + x, d = this.L[i];
const r = Math.min(255, (d & 255) + (c & 255) * k) | 0;
const g = Math.min(255, ((d >>> 8) & 255) + ((c >>> 8) & 255) * k) | 0;
const b = Math.min(255, ((d >>> 16) & 255) + ((c >>> 16) & 255) * k) | 0;
this.L[i] = (255 << 24) | (b << 16) | (g << 8) | r;
}
/**
* Blend a color over what's there at alpha a (0..1), keeping the result's own alpha: soft smoke, vapour and
* mist. Use dithered dot() for hard pixel fades and blend() for translucent volumes.
*/
blendPx(sx, sy, c, a) {
a *= this.fade;
if (!c || a <= 0.004) return;
const x = sx - this.ox, y = sy - this.oy;
if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
const i = y * this.w + x, d = this.C[i], da = (d >>> 24) / 255, oa = a + da * (1 - a), k = a / oa;
const ch = (s) => ((((c >>> s) & 255) * k + ((d >>> s) & 255) * (1 - k)) & 255);
this.C[i] = (((oa * 255) & 255) << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
/** Translucent pixel at a local point. */
blend(x, y, c, a) { this.blendPx(this.cellX(x, y), this.cellY(x, y), c, a); }
/** A translucent disc: puffs of smoke, vapour, dust. c and a may be functions of (d: 0 center..1 rim, angle). */
disc(cx, cy, r, c, a) {
if (r < 0.5) return this.blend(cx, cy, call(c, 0, 0), call(a, 0, 0));
this.each(cx - r, cy - r, cx + r, cy + r, (x, y, sx, sy) => {
const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
if (d2 > r * r) return;
const d = Math.sqrt(d2) / r, ang = Math.atan2(dy, dx);
this.blendPx(sx, sy, call(c, d, ang), call(a, d, ang));
});
}
/** Read back the color under a local point (0 if empty). */
get(x, y) {
const sx = this.cellX(x, y) - this.ox, sy = this.cellY(x, y) - this.oy;
return sx < 0 || sy < 0 || sx >= this.w || sy >= this.h ? 0 : this.C[sy * this.w + sx];
}
/** One opaque pixel. */
px(x, y, c) { this.put(this.cellX(x, y), this.cellY(x, y), c, 1); }
/** One pixel at alpha a (0..1), faded by ordered dither. */
dot(x, y, c, a = 1) { if (a > 0) this.put(this.cellX(x, y), this.cellY(x, y), c, a); }
/** Add light to one pixel. */
light(x, y, c, k = 1) { this.add(this.cellX(x, y), this.cellY(x, y), c, k); }
/**
* Visit every screen pixel whose center falls in the local box [x0, x1] x [y0, y1], with that center in
* local space: fn(lx, ly, sx, sy). The basis of every filled shape, so shapes mirror and rotate exactly.
*/
each(x0, y0, x1, y1, fn) {
let ax = Infinity, bx = -Infinity, ay = Infinity, by = -Infinity;
for (let k = 0; k < 4; k++) {
const x = k & 1 ? x1 : x0, y = k & 2 ? y1 : y0, sx = this.toX(x, y), sy = this.toY(x, y);
if (sx < ax) ax = sx; if (sx > bx) bx = sx; if (sy < ay) ay = sy; if (sy > by) by = sy;
}
const sx0 = Math.max(Math.floor(ax), this.ox), sx1 = Math.min(Math.ceil(bx), this.ox + this.w - 1);
const sy0 = Math.max(Math.floor(ay), this.oy), sy1 = Math.min(Math.ceil(by), this.oy + this.h - 1);
for (let sy = sy0; sy <= sy1; sy++)
for (let sx = sx0; sx <= sx1; sx++) {
const cx = sx + 0.5, cy = sy + 0.5;
fn(this.fromX(cx, cy), this.fromY(cx, cy), sx, sy);
}
}
/**
* A pixel shader over a local box. fn(x, y, out) returns a color, or sets out.c (color), out.a (alpha),
* out.l (light color, defaults to out.c) and out.k (light amount). Return nothing to leave the pixel alone.
*/
shade(x0, y0, x1, y1, fn) {
const o = OUT;
this.each(x0, y0, x1, y1, (lx, ly, sx, sy) => {
o.c = 0; o.a = 1; o.l = 0; o.k = 0;
const c = fn(lx, ly, o) || o.c;
if (c) this.put(sx, sy, c, o.a);
if (o.k > 0) this.add(sx, sy, o.l || c, o.k);
});
}
/** 1 px line. c and a may be functions of u (0 at the start, 1 at the end). */
line(x0, y0, x1, y1, c, a = 1) {
let sx = this.cellX(x0, y0), sy = this.cellY(x0, y0);
const ex = this.cellX(x1, y1), ey = this.cellY(x1, y1);
const dx = Math.abs(ex - sx), dy = -Math.abs(ey - sy), stepx = sx < ex ? 1 : -1, stepy = sy < ey ? 1 : -1;
const n = Math.max(dx, -dy) || 1, fc = typeof c === "function", fa = typeof a === "function";
let err = dx + dy, i = 0;
for (;;) {
const u = i++ / n;
this.put(sx, sy, fc ? c(u) : c, fa ? a(u) : a);
if (sx === ex && sy === ey) break;
const e2 = 2 * err;
if (e2 >= dy) { err += dy; sx += stepx; }
if (e2 <= dx) { err += dx; sy += stepy; }
}
}
/** Lines through a list of points [[x, y], ...]. */
polyline(pts, c, a = 1) {
for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, a);
}
/** Thick segment with round ends. c and a may be functions of (u along, v across: 0 center, 1 edge). */
beam(x0, y0, x1, y1, width, c, a = 1) {
const r = width / 2, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
this.shade(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y, o) => {
const u = clamp(((x - x0) * dx + (y - y0) * dy) / L2), px = x0 + dx * u - x, py = y0 + dy * u - y;
const d2 = px * px + py * py;
if (d2 > r * r) return;
const v = Math.sqrt(d2) / r;
o.c = call(c, u, v);
o.a = call(a, u, v);
});
}
/** Filled disc. c and a may be functions of (d: 0 center to 1 rim, angle). */
circle(cx, cy, r, c, a = 1) {
if (r < 0.6) return this.dot(cx, cy, call(c, 0, 0), call(a, 0, 0));
this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
if (d2 > r * r) return;
const d = Math.sqrt(d2) / r, ang = Math.atan2(dy, dx);
o.c = call(c, d, ang);
o.a = call(a, d, ang);
});
}
/** Ellipse. c and a may be functions of (d: 0 center to 1 rim, angle). */
ellipse(cx, cy, rx, ry, c, a = 1) {
if (rx <= 0 || ry <= 0) return;
this.shade(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, o) => {
const dx = (x - cx) / rx, dy = (y - cy) / ry, d2 = dx * dx + dy * dy;
if (d2 > 1) return;
const d = Math.sqrt(d2), ang = Math.atan2(dy, dx);
o.c = call(c, d, ang);
o.a = call(a, d, ang);
});
}
/** Ring from radius r - w to r. c and a may be functions of (v: 0 inner to 1 outer, angle). */
ring(cx, cy, r, w, c, a = 1) {
const r0 = Math.max(0, r - w);
this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
if (d2 > r * r || d2 < r0 * r0) return;
const v = w > 0 ? (Math.sqrt(d2) - r0) / (r - r0 || 1) : 1, ang = Math.atan2(dy, dx);
o.c = call(c, v, ang);
o.a = call(a, v, ang);
});
}
/**
* Band of a ring from angle a0 to a1 (radians, a1 > a0), radius r - w to r: the slash and smear shape.
* c and a may be functions of (u: 0 at a0 to 1 at a1, v: 0 inner to 1 outer). w can be a function of u
* for a crescent that tapers at both ends.
*/
arc(cx, cy, r, w, a0, a1, c, a = 1) {
const span = a1 - a0, wf = typeof w === "function";
this.shade(cx - r, cy - r, cx + r, cy + r, (x, y, o) => {
const dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
if (d > r) return;
let ang = Math.atan2(dy, dx) - a0;
ang -= Math.floor(ang / (Math.PI * 2)) * Math.PI * 2;
if (ang > span) return;
const u = ang / span, ww = wf ? w(u) : w;
if (ww <= 0 || d < r - ww) return;
const v = (d - (r - ww)) / ww;
o.c = call(c, u, v);
o.a = call(a, u, v);
});
}
/** Filled rectangle. */
rect(x, y, w, h, c, a = 1) {
if (this.sn === 0) {
const X0 = Math.round(x), Y0 = Math.round(y), X1 = Math.round(x + w), Y1 = Math.round(y + h);
for (let yy = Y0; yy < Y1; yy++) for (let xx = X0; xx < X1; xx++) this.put(this.cellX(xx, yy), this.cellY(xx, yy), c, a);
return;
}
this.shade(x, y, x + w, y + h, (lx, ly, o) => {
if (lx < x || ly < y || lx >= x + w || ly >= y + h) return;
o.c = c; o.a = a;
});
}
/** Filled polygon from points [[x, y], ...] (even-odd rule). */
poly(pts, c, a = 1) {
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
const n = pts.length;
this.shade(x0, y0, x1, y1, (x, y, o) => {
let inside = false;
for (let i = 0, j = n - 1; i < n; j = i++) {
const [xi, yi] = pts[i], [xj, yj] = pts[j];
if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
}
if (!inside) return;
o.c = call(c, x, y);
o.a = call(a, x, y);
});
}
tri(x0, y0, x1, y1, x2, y2, c, a = 1) { this.poly([[x0, y0], [x1, y1], [x2, y2]], c, a); }
/** Radial glow into the light buffer: k at the center, falling to 0 at radius r. */
glow(x, y, r, c, k = 0.5) {
if (r < 1 || k <= 0.004) return;
const cx = this.toX(x, y), cy = this.toY(x, y);
const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r), y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
for (let sy = y0; sy <= y1; sy++) {
const dy = (sy + 0.5 - cy) / r;
for (let sx = x0; sx <= x1; sx++) {
const dx = (sx + 0.5 - cx) / r, d = dx * dx + dy * dy;
if (d >= 1) continue;
const f = 1 - Math.sqrt(d);
this.add(sx, sy, c, f * f * k);
}
}
}
/** Glow around a segment (a soft beam of light). */
glowLine(x0, y0, x1, y1, r, c, k = 0.5) {
if (r < 1 || k <= 0.004) return;
const ax = this.toX(x0, y0), ay = this.toY(x0, y0), bx = this.toX(x1, y1), by = this.toY(x1, y1);
const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
const X0 = Math.floor(Math.min(ax, bx) - r), X1 = Math.ceil(Math.max(ax, bx) + r);
const Y0 = Math.floor(Math.min(ay, by) - r), Y1 = Math.ceil(Math.max(ay, by) + r);
for (let sy = Y0; sy <= Y1; sy++)
for (let sx = X0; sx <= X1; sx++) {
const px = sx + 0.5, py = sy + 0.5, u = clamp(((px - ax) * dx + (py - ay) * dy) / L2);
const ex = ax + dx * u - px, ey = ay + dy * u - py, d = Math.sqrt(ex * ex + ey * ey) / r;
if (d >= 1) continue;
const f = 1 - d;
this.add(sx, sy, c, f * f * k);
}
}
/** Glow hugging a circle of radius R (a shockwave's light), falling off over width r. */
glowRing(x, y, R, r, c, k = 0.5) {
if (r < 1 || k <= 0.004) return;
const cx = this.toX(x, y), cy = this.toY(x, y), E = R + r;
for (let sy = Math.floor(cy - E); sy <= Math.ceil(cy + E); sy++)
for (let sx = Math.floor(cx - E); sx <= Math.ceil(cx + E); sx++) {
const d = Math.abs(Math.hypot(sx + 0.5 - cx, sy + 0.5 - cy) - R) / r;
if (d >= 1) continue;
const f = 1 - d;
this.add(sx, sy, c, f * f * k);
}
}
/**
* A little sprite from strings: rows like ["..##..", ".#oo#."], pal maps characters to colors
* ({ "#": "#222034", o: 0xff... }); "." and " " are empty. Top-left at (x, y).
* opts: { scale, a, flip (mirror left-right), flipY (upside down), tint (draw every pixel in one color) }.
*/
sprite(rows, pal, x, y, opts = {}) {
let s = sprites.get(rows);
if (!s) sprites.set(rows, (s = rows.map((r) => [...r])));
const k = opts.scale ?? 1, a = opts.a ?? 1, W = s[0]?.length ?? 0, cache = {};
for (let r = 0; r < s.length; r++)
for (let q = 0; q < s[r].length; q++) {
const ch = s[r][q];
if (ch === "." || ch === " ") continue;
let c = opts.tint;
if (c === undefined) {
c = cache[ch];
if (c === undefined) c = cache[ch] = pal[ch] === undefined ? 0 : hex(pal[ch]);
}
if (!c) continue;
const col = opts.flip ? W - 1 - q : q, row = opts.flipY ? s.length - 1 - r : r;
if (k === 1) this.dot(x + col, y + row, c, a);
else this.rect(x + col * k, y + row * k, k, k, c, a);
}
}
/**
* Pixel text. opts: { font: "mini" (3x5) | "big" (5x7), scale, align: "left" | "center" | "right",
* outline: color, shadow: color, a }. (x, y) is the top of the text, at the left, center or right.
*/
text(str, x, y, c, opts = {}) {
const font = opts.font ?? "mini", k = opts.scale ?? 1, a = opts.a ?? 1, w = textWidth(str, font) * k;
const left = Math.round(opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x), top = Math.round(y);
const ol = opts.outline, sh = opts.shadow;
if (ol !== undefined) rasterText(str, font, (gx, gy) => this.rect(left + gx * k - 1, top + gy * k - 1, k + 2, k + 2, ol, a));
if (sh !== undefined) rasterText(str, font, (gx, gy) => this.rect(left + gx * k + 1, top + gy * k + 1, k, k, sh, a));
rasterText(str, font, (gx, gy) => this.rect(left + gx * k, top + gy * k, k, k, call(c, gx, gy), a));
}
/** Size of text in pixels: [w, h]. */
measure(str, opts = {}) {
const k = opts.scale ?? 1;
return [textWidth(str, opts.font ?? "mini") * k, FONTS[opts.font ?? "mini"].h * k];
}
/** Fill a mask ({ w, h, data }) with its top-left at (x, y). c may be a function of (mx, my). */
mask(m, x, y, c, a = 1) {
for (let my = 0; my < m.h; my++)
for (let mx = 0; mx < m.w; mx++) if (m.data[my * m.w + mx]) this.dot(x + mx, y + my, call(c, mx, my), call(a, mx, my));
}
/** The 1 px outline just outside a mask. */
outline(m, x, y, c, a = 1) {
const at = (mx, my) => mx >= 0 && my >= 0 && mx < m.w && my < m.h && m.data[my * m.w + mx];
for (let my = -1; my <= m.h; my++)
for (let mx = -1; mx <= m.w; mx++)
if (!at(mx, my) && (at(mx - 1, my) || at(mx + 1, my) || at(mx, my - 1) || at(mx, my + 1)))
this.dot(x + mx, y + my, call(c, mx, my), call(a, mx, my));
}
}
return {Painter};
})();
const _c_sim=(function(){
const {Rng,clamp,TAU}=_c_math;
const {hex,scale,mix,rgb,WHITE}=_c_color;
const GRAVITY = 950; // px/s²
const CROSS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const HOT = ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"].map(hex);
/** Fire from white-hot to smouldering, and smoke from fresh to thin: the ramps FIRE puffs and SMOKE walk down. */
const FIRE_RAMP = ["#ffffff", "#fff3a6", "#ffe26b", "#ffc23d", "#ff8a2a", "#f2561d", "#c9281f", "#8a1f17", "#4a1712"].map(hex);
const SMOKE_RAMP = ["#7b6f72", "#5d5660", "#433d48", "#2b2630", "#1a171e"].map(hex);
const rampAt = (r, t) => r[Math.min(r.length - 1, Math.max(0, Math.floor(t * r.length)))];
/** Particle kinds. */
const P = { SPARK: 0, MOTE: 1, STREAK: 2, FLAKE: 3, VAPOUR: 4, DUST: 5, STAR: 6, EMBER: 7, SMOKE: 8, FIRE: 9, BRAND: 10, GRIT: 11 };
/** Particle flags: SMOKES (a FIRE puff leaves smoke when it dies), BIG (bigger, slower smoke), BACK (draw behind). */
const PF = { SMOKES: 1, BIG: 2, BACK: 4 };
const SOFT = new Set([P.VAPOUR, P.DUST, P.SMOKE]);
/**
* A particle system. opts: { seed, ground: (x) => floor y (local px; sparks bounce on it), sparks: [head..tail]
* colors for SPARK, haze: color vapour glows with }.
* spawn(kind, x, y, vx, vy, life, color, size); update(dt); draw(p, layer): "back" draws the soft kinds
* (vapour, dust, smoke), "front" the rest, nothing for both.
*/
class Particles {
constructor(opts = {}) {
this.R = opts.rng ?? new Rng(opts.seed ?? 1);
this.list = [];
this.t = 0;
this.ground = opts.ground ?? (() => Infinity);
this.sparks = (opts.sparks ?? HOT).map(hex);
this.haze = opts.haze === undefined ? null : hex(opts.haze);
this.onLand = opts.onLand ?? null; // (x, y) when a BRAND hits the floor
}
/** delay: seconds before it appears; flag: PF bits. col 0 lets FIRE and SMOKE use their own ramps. */
spawn(k, x, y, vx, vy, life, col = WHITE, size = 1, delay = 0, flag = 0) {
this.list.push({ k, x, y, vx, vy, life, max: life, col: col ? hex(col) : 0, size, seed: this.R.next() * 100, delay, flag });
}
get count() {
return this.list.length;
}
update(dt) {
this.t += dt;
const R = this.R, t = this.t;
for (let i = this.list.length - 1; i >= 0; i--) {
const p = this.list[i];
if (p.delay > 0) {
p.delay -= dt;
continue;
}
if ((p.life -= dt) <= 0) {
if (p.k === P.FIRE && p.flag & PF.SMOKES) {
const big = p.flag & PF.BIG;
this.spawn(P.SMOKE, p.x, p.y, p.vx * 0.6, p.vy * 0.6 - 6, big ? R.range(1.3, 2.3) : R.range(0.8, 1.4), 0, p.size * (big ? 0.85 : 0.7), 0, big ? PF.BIG : 0);
}
this.list.splice(i, 1);
continue;
}
switch (p.k) {
case P.FIRE:
p.vy -= 95 * dt;
p.vx += Math.sin(t * 17 + p.seed) * 30 * dt;
p.vx -= p.vx * 5 * dt;
p.vy -= p.vy * 3.2 * dt;
break;
case P.GRIT: {
p.vy += GRAVITY * dt;
p.vx -= p.vx * 0.8 * dt;
const g = this.ground(p.x), ny = p.y + p.vy * dt;
p.x += p.vx * dt;
if (p.vy > 0 && p.y <= g && ny >= g) {
p.y = g - 0.25;
if (p.vy > 130 && R.chance(0.4)) (p.vy = -p.vy * 0.25), (p.vx = p.vx * 0.5 + R.range(-10, 10));
else (p.vx = p.vy = 0), (p.life = Math.min(p.life, 0.5));
} else p.y = ny;
continue;
}
case P.BRAND: {
p.vy += GRAVITY * 0.8 * dt;
p.vx -= p.vx * 0.9 * dt;
if (R.chance(0.9 * Math.min(1, dt * 60))) this.spawn(P.FIRE, p.x, p.y, p.vx * 0.1 + R.range(-7, 7), p.vy * 0.1 - 10, R.range(0.16, 0.32), 0, R.range(0.9, 1.7) * (0.5 + (p.life / p.max) * 0.6), 0, R.chance(0.4) ? PF.SMOKES : 0);
const g = this.ground(p.x), ny = p.y + p.vy * dt;
p.x += p.vx * dt;
if (p.vy > 0 && p.y <= g && ny >= g) {
this.onLand?.(p.x, g);
this.list.splice(i, 1);
} else p.y = ny;
continue;
}
case P.SPARK: {
p.vy += GRAVITY * 0.45 * dt;
p.vx -= p.vx * 2.2 * dt;
p.vy -= p.vy * 2.2 * dt;
const g = this.ground(p.x), ny = p.y + p.vy * dt;
p.x += p.vx * dt;
if (p.vy > 0 && p.y <= g && ny >= g) (p.vy = -p.vy * 0.45), (p.vx *= 0.7), (p.y = g - 0.25);
else p.y = ny;
continue;
}
case P.STREAK: (p.vx += p.vx * 3 * dt), (p.vy += p.vy * 3 * dt); break;
case P.FLAKE:
p.vx -= p.vx * 2.2 * dt;
p.vy -= p.vy * 2.2 * dt - 35 * dt;
p.x += Math.sin(this.t * 2.5 + p.seed) * 7 * dt;
break;
case P.EMBER:
p.vy += (-30 + Math.sin(t * 3 + p.seed) * 20) * dt;
p.vx += Math.cos(t * 2.3 + p.seed) * 45 * dt;
p.vx -= p.vx * 1.6 * dt;
p.vy -= p.vy * 1.6 * dt;
break;
case P.SMOKE: {
const big = p.flag & PF.BIG;
p.vy -= (big ? 23 : 16) * dt;
p.vx += Math.sin(t * 1.3 + p.seed) * 8 * dt;
p.vx -= p.vx * 1.6 * dt;
p.vy -= p.vy * 1.2 * dt;
break;
}
case P.MOTE: p.vx -= p.vx * 0.6 * dt; p.vy -= p.vy * 0.6 * dt; break;
default: {
const drag = SOFT.has(p.k) ? 4 : 1.6;
p.vx -= p.vx * drag * dt;
p.vy -= p.vy * drag * dt + 5 * dt;
}
}
p.x += p.vx * dt;
p.y += p.vy * dt;
}
}
draw(p, layer) {
for (const q of this.list) {
if (q.delay > 0) continue;
if (layer && (SOFT.has(q.k) || q.flag & PF.BACK ? "back" : "front") !== layer) continue;
const k = q.life / q.max, x = q.x, y = q.y, sp = Math.hypot(q.vx, q.vy) || 1, ux = q.vx / sp, uy = q.vy / sp;
switch (q.k) {
case P.SPARK: {
const S = this.sparks, head = k > 0.6 ? S[0] : k > 0.3 ? S[1] : S[2], len = Math.min(9, 1 + sp * 0.022);
p.line(x - ux * len, y - uy * len, x - ux * len * 0.4, y - uy * len * 0.4, k > 0.5 ? head : S[S.length - 1]);
p.line(x - ux * len * 0.45, y - uy * len * 0.45, x, y, head);
p.glow(x, y, 3, head, 0.45 * k);
break;
}
case P.MOTE: {
const len = Math.min(16, 0.5 + sp * 0.026) * q.size, a = k < 0.35 ? k / 0.35 : 1;
p.line(x - ux * len, y - uy * len, x - ux * len * 0.35, y - uy * len * 0.35, scale(q.col, 0.55), a);
p.line(x - ux * len * 0.4, y - uy * len * 0.4, x, y, q.col, a);
p.glow(x, y, 2.5 + q.size, q.col, 0.4 * k);
break;
}
case P.STREAK: {
const L = clamp(sp / 30, 1, 7);
for (let d = L; d >= 0; d -= 0.5) p.dot(x - ux * d, y - uy * d, d < 1 ? WHITE : d < L * 0.5 ? q.col : scale(q.col, 0.6), d < L * 0.5 ? 1 : 1.2 - d / L);
p.glow(x, y, 4, q.col, 0.4);
break;
}
case P.FLAKE: {
const a = Math.min(1, k * 3);
p.dot(x, y, q.col, a);
if (q.size > 1.3) for (const [dx, dy] of CROSS) p.dot(x + dx, y + dy, scale(q.col, 0.8), a * 0.8);
break;
}
case P.VAPOUR: {
const r = q.size * (0.6 + (1 - k) * 0.9);
p.disc(x, y, r, q.col, Math.pow(k, 1.3) * 0.45);
if (this.haze) p.glow(x, y, r * 1.8, this.haze, 0.16 * k);
break;
}
case P.DUST: p.disc(x, y, q.size * (0.6 + (1 - k) * 0.9), q.col, Math.pow(k, 1.3) * 0.7); break;
case P.SMOKE: {
const age = 1 - k, big = q.flag & PF.BIG;
const r = q.size * (0.65 + Math.min(1, age * 2.5) * 0.45 + age * (big ? 0.5 : 0.4));
const a = Math.min(1, age * 12) * Math.min(1, k * 2.4) * (big ? 0.7 : 0.58);
const c = q.col ? mix(q.col, rampAt(SMOKE_RAMP, age), age) : rampAt(SMOKE_RAMP, age * 1.05);
p.disc(x, y, r, c, a * 0.45);
p.disc(x + r * 0.05, y + r * 0.06, r * 0.74, c, a * 0.62);
if (age < 0.5) p.disc(x - r * 0.22, y - r * 0.3, r * 0.5, mix(c, WHITE, 0.12), a * 0.4 * (1 - age * 2));
break;
}
case P.FIRE: {
const age = 1 - k, heat = Math.min(0.999, Math.pow(age, 0.62) + (q.seed % 1) * 0.1), F = FIRE_RAMP, n = F.length;
const idx = Math.min(n - 2, Math.floor(heat * (n - 1)));
const r = q.size * (0.55 + 0.45 * Math.min(1, age * 7)) * (1 - age * 0.55), c = F[idx];
if (idx >= n - 2) p.disc(x, y, r, c, Math.min(1, k * 3) * 0.85);
else {
p.circle(x, y, r, F[Math.min(n - 1, idx + 2)]);
p.circle(x - r * 0.16, y - r * 0.22, r * 0.78, c);
if (r > 1.6) p.circle(x, y - r * 0.9, r * 0.42, c);
if (idx <= 3 && r > 1.8) p.circle(x - r * 0.28, y - r * 0.34, r * 0.36, F[Math.max(0, idx - 1)]);
if (idx < 6) p.glow(x, y, r * 2.4 + 2, c, 0.18 * k);
}
break;
}
case P.BRAND:
p.circle(x, y, 1.6, HOT[3]);
p.px(x, y, Math.sin(this.t * 40 + q.seed) > 0 ? HOT[0] : HOT[1]);
p.px(x + 1, y, HOT[1]);
p.glow(x, y, 7, HOT[2], 0.45);
break;
case P.GRIT:
if (k > 0.25 || k * 4 > 0.5) {
p.px(x, y, q.col);
if (q.size >= 2) p.px(x + 1, y, q.col), p.px(x, y + 1, scale(q.col, 0.8)), p.px(x + 1, y + 1, scale(q.col, 0.7));
}
break;
case P.EMBER: {
const c = k > 0.6 ? this.sparks[0] : k > 0.3 ? this.sparks[1] : this.sparks[2];
if (k < 0.25 && Math.sin(this.t * 40 + q.seed) < 0) break;
p.px(x, y, c);
if (q.size > 1.5) p.px(x, y + 1, this.sparks[this.sparks.length - 1]);
p.glow(x, y, 3 + q.size, c, 0.35 * k);
break;
}
default: {
const tw = 0.6 + 0.4 * Math.sin(this.t * (8 + (q.seed % 5)) + q.seed);
if (q.size < 1) {
if (tw * k > 0.25) p.px(x, y, tw > 0.8 ? WHITE : q.col);
p.glow(x, y, 3, q.col, 0.4 * k * tw);
break;
}
sparkle(p, x, y, q.size * tw * Math.min(1, k * 3), q.col, scale(q.col, 0.75), 0.5 * k * tw);
}
}
}
}
}
/**
* Little fires burning where something landed: add(x, y, life, power) feeds FIRE puffs (and the odd ember)
* into a particle system, fading over its life. update(dt); drawBack(p) adds a hot pixel and a glow at its foot.
*/
class Blazes {
constructor(ps) {
this.ps = ps;
this.list = [];
}
add(x, y, life, power) {
this.list.push({ x, y, life, max: life, acc: this.ps.R.next(), power });
}
get count() {
return this.list.length;
}
update(dt) {
const ps = this.ps, R = ps.R;
for (let i = this.list.length - 1; i >= 0; i--) {
const b = this.list[i];
if ((b.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
const k = b.life / b.max, intensity = b.power * (k > 0.7 ? 1 : 0.35 + (k / 0.7) * 0.65);
for (b.acc += dt * (6 + 16 * intensity); b.acc > 1; b.acc--) {
const s = R.range(1.2, 2.8) * intensity;
ps.spawn(P.FIRE, b.x + R.range(-1.5, 1.5), b.y - s * 0.6, R.range(-6, 6), R.range(-30, -12), R.range(0.28, 0.6), 0, s, 0, PF.BACK | (R.chance(0.3) ? PF.SMOKES : 0));
if (R.chance(0.06)) ps.spawn(P.EMBER, b.x, b.y - 1.5, R.range(-15, 15), R.range(-45, -15), R.range(0.6, 1.4), HOT[2], 1, 0, PF.BACK);
}
}
}
drawBack(p) {
for (const b of this.list) {
const k = b.life / b.max;
p.px(b.x, b.y, k > 0.4 ? (Math.sin(b.life * 31 + b.x) > 0 ? HOT[1] : HOT[2]) : HOT[3]);
p.glow(b.x, b.y, 6 + 5 * k * b.power, HOT[2], 0.3 * k * b.power);
}
}
}
/** Debris kinds. */
const B = { SHARD: 0, CHUNK: 1, DRIP: 2 };
/**
* Rigid debris that tumbles, bounces and settles. add({ kind, x, y, vx, vy, a, va, s (size), c (color), ramp
* (chunk shading, dark to bright), g (gravity scale), drag, bounce, life }); update(dt); draw(p).
*/
class Bits {
constructor(opts = {}) {
this.list = [];
this.ground = opts.ground ?? (() => Infinity);
}
add(b) {
const life = b.life ?? 1;
this.list.push({ kind: B.SHARD, vx: 0, vy: 0, a: 0, va: 0, s: 1, c: WHITE, g: 1, drag: 0, bounce: 0, rest: false, ...b, life, max: life });
}
get count() {
return this.list.length;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const b = this.list[i];
if ((b.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
if (b.rest) continue;
b.vy += GRAVITY * b.g * dt;
b.vx -= b.vx * b.drag * dt;
b.vy -= b.vy * b.drag * dt;
b.x += b.vx * dt;
b.y += b.vy * dt;
b.a += b.va * dt;
const floor = this.ground(b.x), sp = b.vy;
if (b.g <= 0 || b.y < floor || sp <= 0) continue;
b.y = floor - 0.01;
if (b.kind === B.DRIP) b.life = 0;
else if (b.bounce > 0 && sp > 70) (b.vy = -sp * b.bounce), (b.vx *= 0.7), (b.va *= 0.6);
else (b.rest = true), (b.vx = b.vy = 0);
}
}
draw(p) {
for (const b of this.list) {
const a = Math.min(1, b.life / 0.4), ca = Math.cos(b.a), sa = Math.sin(b.a);
if (b.kind === B.SHARD) {
for (let d = -b.s / 2; d <= b.s / 2; d += 0.5) p.dot(b.x + ca * d, b.y + sa * d, d > b.s / 2 - 0.6 ? WHITE : hex(b.c), a);
} else if (b.kind === B.DRIP) {
p.dot(b.x, b.y, hex(b.c), a);
p.dot(b.x, b.y - 1, hex(b.c), a * 0.5);
} else {
const R = (b.ramp ?? ["#1c2030", "#3a4a66", "#6e86a8", "#a8c0dc", "#e8f2ff"]).map(hex), n = R.length;
const x = Math.round(b.x), y = Math.round(b.y), r = Math.ceil(b.s) + 1;
for (let py = -r; py <= r; py++)
for (let px = -r; px <= r; px++) {
const u = (px + 0.5) * ca + (py + 0.5) * sa, v = -(px + 0.5) * sa + (py + 0.5) * ca;
const d = Math.abs(u) / b.s + Math.abs(v) / (b.s * 0.62);
if (d > 1.3) continue;
p.dot(x + px, y + py, d > 1 ? R[0] : v < 0 ? (u < 0 ? R[n - 1] : R[n - 2]) : u < 0 ? R[n - 3] : R[Math.max(1, n - 4)], a);
}
}
}
}
}
/** Lights that flare and die: add(x, y, r, color, k, life); update(dt); draw(p). */
class Lights {
constructor() {
this.list = [];
}
add(x, y, r, color, k, life) {
this.list.push({ x, y, r, color: hex(color), k, life, max: life });
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) if ((this.list[i].life -= dt) <= 0) this.list.splice(i, 1);
}
draw(p) {
for (const l of this.list) {
const k = l.life / l.max;
p.glow(l.x, l.y, l.r * (0.55 + 0.45 * k), l.color, l.k * k * k);
}
}
}
/** A star glint: arms of length arm in color c with tips in tip, a white heart, light. */
function sparkle(p, x, y, arm, c, tip = c, k = 0.6) {
const n = Math.round(arm);
if (n < 1) return;
const X = Math.floor(x), Y = Math.floor(y);
for (let d = 1; d <= n; d++) {
const cc = d > n * 0.6 ? tip : c;
for (const [dx, dy] of CROSS) p.px(X + dx * d, Y + dy * d, cc);
}
if (n >= 3) for (const [dx, dy] of DIAG) p.px(X + dx, Y + dy, c);
if (n >= 6) for (const [dx, dy] of DIAG) p.px(X + dx * 2, Y + dy * 2, tip);
p.px(X, Y, WHITE);
p.glow(x, y, 4 + n * 2, c, k);
}
/** An 8-ray flare: long rays on the axes, shorter between, fading out along their length. ramp dark to bright. */
function flare(p, x, y, L, k, ramp) {
if (L < 1) return;
const R = ramp.map(hex), n = R.length;
for (let i = 0; i < 8; i++) {
const an = (i * Math.PI) / 4, len = i % 4 === 0 ? L : i % 2 === 0 ? L * 0.6 : L * 0.3, ca = Math.cos(an), sa = Math.sin(an);
for (let d = 0; d <= len; d += 0.5) {
const u = d / len;
p.dot(x + ca * d, y + sa * d, u < 0.35 ? WHITE : u < 0.7 ? R[n - 2] : R[n - 3], u < 0.6 ? 1 : k * 1.5 * (1 - u) + 0.2);
}
}
}
/**
* A ring on a tilted plane (sy squashes it: 0.16 lies on the floor, 1 stands up), thickness th inward, alpha k,
* colored by depth through the band with ramp (dark to bright). keep(angle) picks which part to draw, so the
* far half can go behind things and the near half in front: (g) => Math.sin(g) < 0 is the far half.
*/
function band(p, cx, cy, r, sy, th, k, ramp, keep = () => true, hot = false) {
if (r <= 0 || k <= 0) return;
const R = ramp.map(hex), n = R.length;
for (let j = 0, m = Math.ceil(r * TAU * 1.2); j < m; j++) {
const ang = (j / m) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
if (!keep(ang)) continue;
for (let o = th; o >= 0; o -= 0.5) {
const u = o / th, c = u < 0.15 ? (hot ? WHITE : R[n - 1]) : u < 0.4 ? R[n - 2] : u < 0.7 ? R[n - 3] : R[n - 4];
p.dot(cx + ca * (r - o), cy + sa * (r - o) * sy, c, k * (u < 0.4 ? 1.2 : 1.15 - u));
}
}
}
/**
* A faceted crystal spike standing on (x, base), height h, base width w, leaning lean px at the tip, shaded in
* ramp (dark to bright, 6+ steps): a lit ridge, a bright left face, a darker right face, a dark rim.
* opts: { a (alpha), white (flash it white), glint (0..1 height of a sweeping highlight, or -1) }.
*/
function crystal(p, x, base, h, w, lean, ramp, opts = {}) {
if (h < 1.5) return;
const R = ramp.map(hex), n = R.length, C = (i) => R[Math.max(0, n - 1 - i)];
const a = opts.a ?? 1, top = base - h, ridge0 = x - w * 0.14, glint = opts.glint ?? -1;
const inside = (px, py) => {
const u = (base - (py + 0.5)) / h;
return u >= 0 && u <= 1 && Math.abs(px + 0.5 - (x + lean * u)) <= (w / 2) * (1 - u) + 0.35;
};
for (let py = Math.floor(top) - 1; py < Math.ceil(base); py++)
for (let px = Math.floor(x - w / 2 - Math.abs(lean) - 2); px <= Math.ceil(x + w / 2 + Math.abs(lean) + 2); px++) {
if (!inside(px, py)) {
if (inside(px - 1, py) || inside(px + 1, py) || inside(px, py + 1) || (inside(px, py - 1) && py < base - 1)) p.dot(px, py, R[0], a);
continue;
}
if (opts.white) {
p.dot(px, py, WHITE, a);
continue;
}
const u = (base - (py + 0.5)) / h, rx = ridge0 + (x + lean - ridge0) * u, c = x + lean * u, hw = (w / 2) * (1 - u) + 0.35, fx = px + 0.5;
let col = u > 0.9 ? WHITE : Math.abs(fx - rx) < 0.55 ? C(1)
: fx < rx ? (fx - (c - hw) < 1 ? C(1) : (fx - (c - hw)) / Math.max(1, rx - (c - hw)) > 0.55 ? C(2) : C(3))
: c + hw - fx < 1.2 ? C(Math.min(n - 2, 6)) : (fx - rx) / Math.max(1, c + hw - rx) > 0.5 ? C(5) : C(4);
if (glint >= 0 && fx <= rx + 0.6) {
const g = Math.abs(u - glint);
if (g < 0.05) col = WHITE;
else if (g < 0.1) col = C(1);
}
p.dot(px, py, col, a);
}
}
return {GRAVITY,FIRE_RAMP,SMOKE_RAMP,P,PF,Particles,Blazes,B,Bits,Lights,sparkle,flare,band,crystal};
})();
const _c_actor=(function(){
const {hex}=_c_color;
const HERO = [
"....kkkkk...",
"..kkhhhhhk..",
".khhhhhhhhk.",
".khhhhhhhhhk",
".khhssssshhk",
".khsessesshk",
".khsessesshk",
"..ksssssssk.",
"...kkSSSkk..",
"..kttttttk..",
".kttTttTttk.",
".ksttTTttsk.",
".kstttttttk.",
"..kbbbbbbk..",
"..kppkkppk..",
"..kppk.kppk.",
"..kppk.kppk.",
"..koook.kook",
"..kkkkk.kkkk",
];
const HERO_PAL = {
k: "#17121f", h: "#7a4128", s: "#f3c49d", S: "#c98b6c", e: "#17121f",
t: "#5f6f94", T: "#46536f", b: "#8a5a32", p: "#38334a", o: "#6a4030",
H: "#a35d34", w: "#ffffff", m: "#a3564a", g: "#e8c060", L: "#7f90b6", O: "#8f5a3f", P: "#4b4560",
c: "#f53cd1", C: "#ff8fe6", D: "#a31f8a",
};
const DUMMY_PAL = {
k: "#0e0c14", A: "#e4e6ec", B: "#b6b9c3", C: "#868995", D: "#5c5e6a", E: "#6e707c", F: "#4b4d58", G: "#34353f", J: "#2a2b33", m: "#f53cd1",
};
const HERO2 = [
"...........kkk..........",
"..........kAABk.........",
".........kAAABJk........",
".........kABBJJk........",
".........kBBBJCDk.......",
".........kBCJDDDk.......",
".........kkJJJDk........",
".......kkkkABBJCkk......",
"......kAABCJBCCCkDk.....",
"......kABBCJCCCmDkDk....",
"......kBBCDDJCDDDkDk....",
"......kABCDJDDDDDkk.....",
".....kAABDkDDDDJkk......",
".....kABCDkDDJJGkk......",
".....kABCkJJJGGGkk......",
"....kJJCDkFFFGGGk.......",
"....kAJJDkJJJGGGk.......",
"....kJCJJkABBJGGk.......",
".....kJCCkBBCDJJJk......",
".....kCCCJBBCDJJDk......",
".....kCCCDJCCDkJDDk.....",
"......kCDDJBCDkDDDk.....",
".......kDJJJCDkDDDkk....",
".......kJBCJCDkDDDkk....",
".......kBDJBCDkCDDkk....",
"........kJJBCDkCDDk.....",
"........kBBBCDkCCDDk....",
"........kBBBCDkCCDDk....",
".........kBBCDkJDDDk....",
"........kBJJJJkCJJJk....",
"........kBBCCDkCCDDk....",
"........kBBCDDkCDDk.....",
"........kBBCDkCCDDk.....",
"........kBCCDkCCDDk.....",
"........kBCDDkCDDDk.....",
".......kJBCJkkkDJkkkk...",
".......kAJJAAAAkCCCCCk..",
"........kkkkkkkkkkkkk...",
];
function maskOf(rows, k = 1) {
const h = rows.length * k, w = rows[0].length * k, data = new Uint8Array(w * h);
rows.forEach((r, y) => [...r].forEach((ch, x) => {
if (ch === ".") return;
for (let j = 0; j < k * k; j++) data[(y * k + ((j / k) | 0)) * w + x * k + (j % k)] = 1;
}));
return { w, h, data };
}
const MASKS = { 1: maskOf(HERO, 1), 2: maskOf(HERO2, 1) };
const SPRITES = { 1: HERO, 2: HERO2 };
function pixelsOf(rows, pal) {
const w = rows[0].length, data = new Uint32Array(w * rows.length);
rows.forEach((r, y) => [...r].forEach((ch, x) => (data[y * w + x] = ch === "." ? 0 : hex(pal[ch]))));
return data;
}
const PIXELS = { 1: pixelsOf(HERO, HERO_PAL), 2: pixelsOf(HERO2, DUMMY_PAL) };
/**
* The stock actor at scale k (1: 12 x 19 px, 2: 24 x 38 px), in local space with its feet at (0, 0):
* { mask, x, y (top-left of the mask), w, h, k, head: [x, y] (top of the head), chest: [x, y] }.
*/
function stockActor(k = 1) {
k = k === 2 ? 2 : 1;
const m = MASKS[k], x = -Math.floor(m.w / 2), y = -m.h;
return { mask: m, pixels: PIXELS[k], x, y, w: m.w, h: m.h, k, head: [0, y], chest: [0, k === 2 ? -26 : y + 11], ...(k === 2 ? { eyes: [[13, 3], [15, 3]] } : {}) };
}
/** Draw the stock actor with its feet at the painter's origin, at alpha a (dithered). */
function drawActor(p, actor = stockActor(), a = 1) {
if (a > 0) p.sprite(SPRITES[actor.k === 2 ? 2 : 1], actor.k === 2 ? DUMMY_PAL : HERO_PAL, actor.x, actor.y, { a });
}
/** How visible an effect wants the stand-in character at time t (effects may export actorAlpha). */
const actorAlphaOf = (mod, t, o) => (typeof mod.actorAlpha === "function" ? mod.actorAlpha(t, o) : 1);
return {stockActor,drawActor,actorAlphaOf,HERO,HERO2,HERO_PAL,DUMMY_PAL};
})();
const _c_poses=(function(){

const READY = { crouch: 3, fx: 11, fy: -21, bx: 9, by: -21, ffx: 7, fbx: -7 };
return {READY};
})();
const _c_fx=(function(){
const {Painter}=_c_painter;
const {clamp}=_c_math;
const {stockActor}=_c_actor;
const {fit,toHex}=_c_color;
/**
* A frame: w x h pixels whose top-left sits at (ox, oy) in world space. `color` holds opaque pixels,
* `light` additive glow; composite() puts them together. Same shape as Sprite Fusion's VFX frames.
*/
function createFrame(w, h, ox = 0, oy = 0) {
return { w, h, ox, oy, color: new Uint32Array(w * h), light: new Uint32Array(w * h) };
}
function clearFrame(f) {
f.color.fill(0);
f.light.fill(0);
return f;
}
const painters = new WeakMap();
/** The painter for a frame (one per frame, reused). */
function painterFor(frame) {
let p = painters.get(frame);
if (!p) painters.set(frame, (p = new Painter(frame)));
return p.reset();
}
const FADE = 0.3;
const isRamp = (v) => Array.isArray(v) && v.length > 0 && v.every((c) => typeof c === "number" || /^#[0-9a-f]{3,8}$/i.test(c));
/**
* An effect's options: its defaults with the caller's on top. Any color ramp (palette, or another ramp option
* like dust or smoke) of a different length than its default is resampled to the default's length, so effects
* can index steps by number whatever a caller passes.
*/
function resolveOptions(meta, o = {}) {
const opts = { ...(meta.options ?? {}), ...o };
for (const [k, def] of Object.entries(meta.options ?? {}))
if (isRamp(def) && isRamp(o[k]) && o[k].length !== def.length) opts[k] = fit(o[k], def.length).map(toHex);
if (meta.actor && !opts.actor) opts.actor = stockActor(meta.actor === 2 ? 2 : 1);
return opts;
}
/**
* A live instance of an effect module: { update(dt), draw(frame, layer), stop(), done() }.
* o: { x, y, flip, angle, seed, palette, light (glow strength), actor, ...the effect's own options }.
* draw(frame, "back") draws what goes behind a character, "front" what goes in front, nothing both.
*/
function createFx(mod, o = {}) {
const meta = mod.meta ?? {};
const opts = resolveOptions(meta, o);
const impl = mod.create ? mod.create(opts) : mod;
const D = meta.duration ?? 1;
let t = 0, stopAt = Infinity;
return {
meta,
options: opts,
get t() {
return t;
},
update(dt) {
t += dt;
if (!impl.update) return;
const n = Math.max(1, Math.ceil(dt * 120 - 1e-9));
for (let i = 0; i < n; i++) impl.update(dt / n, opts);
},
draw(frame, layer) {
const p = painterFor(frame);
p.place(opts.x ?? 0, opts.y ?? 0, !!opts.flip, opts.angle ?? 0);
p.fade = stopAt === Infinity ? 1 : clamp(1 - (t - stopAt) / FADE);
p.lightK = opts.light ?? 1;
const tt = meta.loop ? t % D : Math.min(t, D);
if (layer !== "front" && impl.drawBack) {
p.layer = "back";
impl.drawBack(p, tt, opts);
}
if (layer !== "back") {
p.layer = "front";
impl.draw(p, tt, opts);
}
},
/** Let it end: loops fade out, one-shots cut short. */
stop() {
if (stopAt === Infinity) stopAt = t;
},
done() {
return t - stopAt >= FADE || (!meta.loop && t >= D);
},
};
}
/**
* Color over a background, plus light, into RGBA bytes (a Uint8ClampedArray or Buffer, w * h * 4).
* bg: null for transparent, a color number, or a Uint32Array of the frame's size. Over transparency, light
* becomes color with alpha (its brightest channel), which reads as additive over dark backgrounds.
*/
function composite(f, out, bg = null, lightK = 1) {
const n = f.w * f.h, C = f.color, L = f.light, flat = typeof bg === "number";
for (let i = 0; i < n; i++) {
const c = C[i], l = L[i] & 0xffffff;
let r, g, b, a;
const ca = c >>> 24;
if (ca === 255) {
r = c & 255; g = (c >>> 8) & 255; b = (c >>> 16) & 255; a = 255;
} else if (bg === null) {
r = c & 255; g = (c >>> 8) & 255; b = (c >>> 16) & 255; a = ca;
} else {
const k = flat ? bg : bg[i], f = ca / 255;
r = (c & 255) * f + (k & 255) * (1 - f); g = ((c >>> 8) & 255) * f + ((k >>> 8) & 255) * (1 - f);
b = ((c >>> 16) & 255) * f + ((k >>> 16) & 255) * (1 - f); a = 255;
}
if (l) {
const lr = (l & 255) * lightK, lg = ((l >>> 8) & 255) * lightK, lb = ((l >>> 16) & 255) * lightK;
if (a < 255) {
const pa = a / 255, pr = r * pa + lr, pg = g * pa + lg, pb = b * pa + lb;
const na = Math.min(1, Math.max(pa, Math.max(lr, lg, lb) / 255));
if (na > 0) { r = Math.min(255, pr / na); g = Math.min(255, pg / na); b = Math.min(255, pb / na); a = na * 255; }
} else {
r = Math.min(255, r + lr); g = Math.min(255, g + lg); b = Math.min(255, b + lb);
}
}
const j = i * 4;
out[j] = r; out[j + 1] = g; out[j + 2] = b; out[j + 3] = a;
}
return out;
}
return {createFrame,clearFrame,painterFor,resolveOptions,createFx,composite};
})();
const CORE=Object.assign({},_c_math,_c_color,_c_particles,_c_shapes,_c_painter,_c_font,_c_actor,_c_poses,_c_fx,{Particles:_c_sim.Particles,Bits:_c_sim.Bits,Lights:_c_sim.Lights,Blazes:_c_sim.Blazes,P:_c_sim.P,PF:_c_sim.PF,B:_c_sim.B,GRAVITY:_c_sim.GRAVITY,FIRE_RAMP:_c_sim.FIRE_RAMP,SMOKE_RAMP:_c_sim.SMOKE_RAMP,sparkle:_c_sim.sparkle,flare:_c_sim.flare,band:_c_sim.band,crystal:_c_sim.crystal});
const _lib_fire__lib_js=(function(){
const {rand,rng,wrap,noise,mix,hex,clamp,WHITE,SMOKE_RAMP,P,PF}=CORE;
/** Smooth value noise in [-1, 1] that repeats every `period` cells (a whole number). */
function pnoise(x, period, seed = 0) {
const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
const a = rand(wrap(i, period), seed), b = rand(wrap(i + 1, period), seed);
return (a + (b - a) * u) * 2 - 1;
}
/**
* Noise for a loop D seconds long: N(tt, rate, seed, off) wobbles about `rate` times a second and is the same at
* tt and tt + D. Pass D = 0 for one-shots (plain noise, no repeat).
*/
function noiseFor(D) {
if (!D) return (tt, rate, seed = 0, off = 0) => noise(tt * rate + off, seed);
return (tt, rate, seed = 0, off = 0) => {
const P = Math.max(1, Math.round(rate * D));
return pnoise((tt / D) * P + off, P, seed);
};
}
/**
* Seamless particles for a loop D seconds long: count particles, each born at its own phase and reborn every D.
* make(r, i) builds particle i from its own rng (the same every frame) and returns it with a .life (which may
* be longer than D); draw(q, age, i) is called for every live copy.
*/
function looped(t, D, count, seed, make, draw) {
for (let i = 0; i < count; i++) {
const r = rng(seed, i), born = r.next() * D, q = make(r, i);
for (let age = wrap(t - born, D); age < q.life; age += D) draw(q, age, i);
}
}
/** Hugo's flicker, 0.74 to 1: a slow breath and a fast crackle. N(rate, seed) at the current time. */
const flicker = (N, s = 0) => 0.74 + 0.16 * N(7.3, 1 + s) + 0.1 * N(19, 2 + s);
/** A fire ramp hot-first (H[0] white .. H[8] smouldering) from a palette dark to bright, any length. */
const hotFirst = (F) => [...F].reverse();
/** Tongue layers [width share, height share, step of the hot-first ramp]: red rim, orange, yellow, white heart. */
const LAYERS = [[1, 1, 6], [0.76, 0.86, 4], [0.54, 0.68, 2], [0.3, 0.42, 0]];
/** Layers for big tongues: more orange and a smaller white heart, so the light doesn't wash them out. */
const BIG_LAYERS = [[1, 1, 6], [0.8, 0.9, 5], [0.62, 0.78, 4], [0.44, 0.6, 3], [0.26, 0.4, 1], [0.12, 0.22, 0]];
/** The same layers a step cooler, for flames further back: dark red rim, deep orange, gold, yellow. */
const BACK_LAYERS = [[1, 1, 7], [0.76, 0.86, 5], [0.54, 0.68, 3], [0.3, 0.42, 2]];
/**
* A flame tongue standing at (x, y), h tall, w its half-width at the base, its tip swept sx px sideways: a red
* rim round orange round yellow round a white heart, every row's width and centre jittered by noise so the
* edges crackle. N(rate, seed, off) is the effect's noise at this frame; n seeds this tongue. H: hot-first ramp.
* jit: how far the edges crackle (px); wob: how far the tip wanders (px).
*/
function flameTongue(p, x, y, h, w, sx, N, n, H, layers = LAYERS, jit = 0.5, wob = 1.1) {
if (h < 1) return;
for (const [lw, lh, ri] of layers) {
const L = h * lh, c = H[ri];
for (let r = 0; r <= L; r++) {
const u = r / Math.max(1, L);
const half = w * lw * Math.pow(1 - u, 0.85) * Math.min(1, (r + 1.5) / 3.5) + N(9, n, r * 0.45) * jit;
if (half < 0.3) continue;
const cx = x + sx * u * u * lh + N(4, n + 7, r * 0.2) * u * wob, Y = Math.round(y - r);
for (let px = Math.round(cx - half), x1 = Math.round(cx + half); px <= x1; px++) p.px(px, Y, c);
}
}
}
/**
* The same tongue lying along any direction (ux, uy) from its root (x, y): for jets, breath and comet tails.
* len long, w half-width at the root, bend: px the tip is swept sideways (to the left of the direction).
*/
function flameBlade(p, x, y, ux, uy, len, w, bend, N, n, H, layers = LAYERS, jit = 0.5, wob = 1.1) {
if (len < 1) return;
const nx = -uy, ny = ux;
for (const [lw, lh, ri] of layers) {
const L = len * lh, c = H[ri];
for (let r = 0; r <= L; r += 0.5) {
const u = r / Math.max(1, L);
const half = w * lw * Math.pow(1 - u, 0.85) * Math.min(1, (r + 1.5) / 3.5) + N(9, n, r * 0.45) * jit;
if (half < 0.3) continue;
const off = bend * u * u * lh + N(4, n + 7, r * 0.2) * u * wob, cx = x + ux * r + nx * off, cy = y + uy * r + ny * off;
for (let q = -half; q <= half; q += 0.5) p.px(cx + nx * q, cy + ny * q, c);
}
}
}
/** A solid disc drawn straight in screen space (fast; a disc looks the same mirrored or turned). */
function solid(p, x, y, r, c) {
if (r < 0.6) return p.px(x, y, c);
const cx = p.toX(x, y), cy = p.toY(x, y), r2 = r * r;
for (let sy = Math.floor(cy - r); sy <= Math.ceil(cy + r); sy++) {
const dy = sy + 0.5 - cy, s2 = r2 - dy * dy;
if (s2 < 0) continue;
const s = Math.sqrt(s2);
for (let sx = Math.ceil(cx - s - 0.5); sx <= Math.floor(cx + s - 0.5); sx++) p.put(sx, sy, c, 1);
}
}
/** A translucent disc in screen space: smoke and haze. */
function soft(p, x, y, r, c, a) {
if (a <= 0.004) return;
if (r < 0.5) return p.blend(x, y, c, a);
const cx = p.toX(x, y), cy = p.toY(x, y), r2 = r * r;
for (let sy = Math.floor(cy - r); sy <= Math.ceil(cy + r); sy++) {
const dy = sy + 0.5 - cy, s2 = r2 - dy * dy;
if (s2 < 0) continue;
const s = Math.sqrt(s2);
for (let sx = Math.ceil(cx - s - 0.5); sx <= Math.floor(cx + s - 0.5); sx++) p.blendPx(sx, sy, c, a);
}
}
/**
* A ball of flame with life left k (1 new, 0 gone) cooling down the hot-first ramp H as it ages: a darker rim,
* a lit core up and to the left, a little tongue on top, a hot heart while it's young, and its light.
* frac (0..1) nudges how hot it starts. (tx, ty): which way its tongue points (up, unless it's streaming).
*/
function firePuff(p, x, y, k, size, frac, H, glowK = 0.18, tx = 0, ty = -1) {
const age = 1 - k, n = H.length, heat = Math.min(0.999, Math.pow(age, 0.62) + frac * 0.1);
const idx = Math.min(n - 2, Math.floor(heat * (n - 1)));
const r = size * (0.55 + 0.45 * Math.min(1, age * 7)) * (1 - age * 0.55), c = H[idx];
if (idx >= n - 2) return soft(p, x, y, r, c, Math.min(1, k * 3) * 0.85);
solid(p, x, y, r, H[Math.min(n - 1, idx + 2)]);
if (r > 1.6 && ty > -0.99) solid(p, x + tx * r * 1.5, y + ty * r * 1.5, r * 0.3, H[Math.min(n - 1, idx + 1)]);
solid(p, x - r * 0.16, y - r * 0.22, r * 0.78, c);
if (r > 1.6) solid(p, x + tx * r * 0.9, y + ty * r * 0.9, r * 0.42, c);
if (idx <= 3 && r > 1.8) solid(p, x - r * 0.28, y - r * 0.34, r * 0.36, H[Math.max(0, idx - 1)]);
if (idx < 6) p.glow(x, y, r * 2.4 + 2, c, glowK * k);
}
/** A lick: a blob of flame torn off a tongue's tip, a red rim round a yellow heart, shrinking as it rises. */
function lick(p, x, y, k, s, H) {
const r = s * (0.4 + 0.6 * k);
solid(p, x, y, r + 0.6, k > 0.5 ? H[5] : H[6]);
if (k > 0.35) solid(p, x, y - 0.3, r * 0.6, k > 0.7 ? H[2] : H[4]);
}
const rampAt = (r, t) => r[Math.min(r.length - 1, Math.max(0, Math.floor(t * r.length)))];
/**
* A puff of smoke with life left k: three soft discs (a body, a denser core sitting low, a lit cap while it's
* young), swelling and thinning. col tints it (0 for plain smoke); big for slower, fuller smoke.
*/
function smokePuff(p, x, y, k, size, col = 0, big = false, aMul = 1) {
const age = 1 - k;
const r = size * (0.65 + Math.min(1, age * 2.5) * 0.45 + age * (big ? 0.5 : 0.4));
const a = Math.min(1, age * 12) * Math.min(1, k * 2.4) * (big ? 0.7 : 0.58) * aMul;
const c = col ? mix(col, rampAt(SMOKE_RAMP, age), age) : rampAt(SMOKE_RAMP, age * 1.05);
soft(p, x, y, r, c, a * 0.45);
soft(p, x + r * 0.05, y + r * 0.06, r * 0.74, c, a * 0.62);
if (age < 0.5) soft(p, x - r * 0.22, y - r * 0.3, r * 0.5, mix(c, WHITE, 0.12), a * 0.4 * (1 - age * 2));
}
/**
* An ember with life left k: a hot pixel cooling through cols [hot, warm, cool, rim], flickering out near the
* end (ph: its flicker phase), with its own light. Big ones (size 2) are a little cross with a darker rim.
*/
function ember(p, x, y, k, size, cols, ph) {
if (k < 0.25 && Math.sin(ph) < 0) return;
const c = k > 0.6 ? cols[0] : k > 0.3 ? cols[1] : cols[2];
if (size >= 2) {
const rim = k > 0.45 ? cols[2] : cols[3];
p.px(x - 1, y, rim), p.px(x + 1, y, rim), p.px(x, y - 1, rim), p.px(x, y + 1, rim);
p.px(x, y, c);
p.glow(x, y, 8, c, 0.4 * k);
return;
}
p.px(x, y, c);
if (size > 1.4) p.px(x, y + 1, cols[3]);
p.glow(x, y, 3 + size, c, 0.35 * k);
}
/** A spark: a streak stretched along its velocity, a hot head and a cooler tail, and a point of light. */
function spark(p, x, y, vx, vy, k, cols) {
const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, len = Math.min(9, 1 + sp * 0.022);
const head = k > 0.6 ? cols[0] : k > 0.3 ? cols[1] : cols[2];
p.line(x - ux * len, y - uy * len, x - ux * len * 0.4, y - uy * len * 0.4, k > 0.5 ? head : cols[cols.length - 1]);
p.line(x - ux * len * 0.45, y - uy * len * 0.45, x, y, head);
p.glow(x, y, 3, head, 0.45 * k);
}
function along(x, v, a, k, t) {
if (k <= 0) return [x + v * t + 0.5 * a * t * t, v + a * t];
const e = Math.exp(-k * t), vt = a / k;
return [x + vt * t + ((v - vt) * (1 - e)) / k, vt + (v - vt) * e];
}
/**
* Where a body is t seconds after launch from (x, y) at (vx, vy), under acceleration (ax, ay) px/s² and linear
* drag kx, ky (1/s): [x, y, vx, vy]. The particle kinds' own numbers: FIRE (0, -95, 5, 3.2), SMOKE
* (0, -16, 1.6, 1.2), EMBER (0, -30, 1.6, 1.6), SPARK (0, 427, 2.2, 2.2).
*/
function drift(x, y, vx, vy, t, ax, ay, kx, ky) {
const X = along(x, vx, ax, kx, t), Y = along(y, vy, ay, ky, t);
return [X[0], Y[0], X[1], Y[1]];
}
/** A spark's flight: falls, drags, and bounces off the floor at y = floor, losing speed each time. */
function sparkAt(x, y, vx, vy, t, floor = 0, g = 427, k = 2.2) {
let s = [x, y, vx, vy], left = t;
for (let b = 0; b < 3; b++) {
const e = drift(s[0], s[1], s[2], s[3], left, 0, g, k, k);
if (e[1] < floor || s[1] >= floor) return e;
let lo = 0, hi = left;
for (let i = 0; i < 16; i++) {
const m = (lo + hi) / 2;
if (drift(s[0], s[1], s[2], s[3], m, 0, g, k, k)[1] < floor) lo = m;
else hi = m;
}
const c = drift(s[0], s[1], s[2], s[3], hi, 0, g, k, k);
s = [c[0], floor - 0.25, c[2] * 0.7, -Math.abs(c[3]) * 0.45];
left -= hi;
}
const e = drift(s[0], s[1], s[2], s[3], left, 0, g, k, k);
return e[1] < floor ? e : [e[0], floor - 0.25, e[2], 0];
}
/** A pool of light on the floor: an ellipse of glow, k at its middle falling to 0 at its rim. */
function floorLight(p, x, y, rx, ry, c, k) {
if (k <= 0.004 || rx < 1 || ry < 0.5) return;
p.shade(x - rx, y - ry, x + rx, y + ry, (px, py, out) => {
const dx = (px - x) / rx, dy = (py - y) / ry, d = dx * dx + dy * dy;
if (d >= 1) return;
const f = 1 - Math.sqrt(d);
out.l = c;
out.k = f * f * k;
});
}
/**
* A core Particles system drawn with its flame puffs recoloured down the hot-first ramp H (the core draws them
* in its own fire colours): smoke and back particles, then the flames, then sparks and the rest on top.
*/
function simDraw(p, ps, H, layer) {
const all = ps.list, rest = [], fire = [];
for (const q of all) (q.k === P.FIRE ? fire : rest).push(q);
const puffs = (back) => {
for (const q of fire) if (q.delay <= 0 && !!(q.flag & PF.BACK) === back) firePuff(p, q.x, q.y, q.life / q.max, q.size, q.seed % 1, H);
};
ps.list = rest;
if (layer !== "front") ps.draw(p, "back"), puffs(true);
if (layer !== "back") puffs(false), ps.draw(p, "front");
ps.list = all;
}
const SMOKE1 = hex("#5b5566");
/**
* A fire for loops, drawn from t alone. Tongues T: [[dx, dy, height share, half-width, back row?], ...] from the
* base (o.x, o.y), back row first then outer to inner; licks torn off their tips, flame puffs that burn out into
* smoke, a smoke plume curling off with the draught, embers, and the fire's light.
* o: { H, D, NL (noiseFor(D)), S (seed), height, lean, rates per second: puffs and licks (per tongue), smoke,
* embers; spread (how wide embers and smoke leave), glow (light strength), glowR, mid() (called after the
* tongues, before what flies off them: draw what the fire burns out of there) }. Wide tongues get BIG_LAYERS.
* Returns { tip(i, tt), fl (this frame's flicker) }.
*/
function burn(p, t, T, o) {
const { H, D, NL, S } = o, HC = o.height, X = o.x ?? 0, Y = o.y ?? 0, W = o.spread ?? 6, G = o.glow ?? 1;
const N = (rate, seed = 0, off = 0) => NL(t, rate, seed, off);
const fla = (tt) => 0.74 + 0.16 * NL(tt, 7.3, S + 1) + 0.1 * NL(tt, 19, S + 2), fl = fla(t);
const SMOKE = mix(SMOKE1, H[6], 0.25), EMB = [H[1], H[2], H[4], H[6]], GLOW = mix(mix(H[3], H[4], 0.5), WHITE, 0.25);
const R = rng(S, 77), count = (rate) => Math.round(rate * D);
const TT = T.map(([dx, dy, h, w, back], i) => ({ dx: dx + R.range(-0.3, 0.3), y: dy, h: 2 + HC * h * R.range(0.92, 1.08), w: w * R.range(0.92, 1.08), back, env: h, n: (S * 7 + i) * 13 }));
const lean = (tt) => NL(tt, 0.67, S + 90) * (o.lean ?? 0.1);
const height = (i, tt) => {
const { h, n } = TT[i], leap = Math.max(0, NL(tt, 2.6, n + 70) - 0.55) * 1.4;
return (h + 0.25 * h * NL(tt, 3.3, n) + h * leap) * (0.9 + 0.1 * fla(tt));
};
const sweep = (i, tt, h) => NL(tt, 2.2, TT[i].n + 40) * (1 + h * 0.08) + lean(tt) * h * 0.9 - clamp(TT[i].dx * 0.3, -2.5, 2.5);
const tip = (i, tt) => {
const h = height(i, tt);
return [X + TT[i].dx + sweep(i, tt, h) * 0.85, Y + TT[i].y - h * 0.88 + 3, h];
};
const tongueAt = (i) => {
const { dx, y, w, n, back } = TT[i], h = height(i, t);
flameTongue(p, X + dx, Y + y, h, w, sweep(i, t, h), N, n, H, back ? BACK_LAYERS : w > 2.2 ? BIG_LAYERS : LAYERS, 0.5, 1.1 + h * 0.04);
};
looped(t, D, count(o.smoke ?? 12), S + 300, (r) => ({ x: r.range(-W, W) * 0.7, y: -HC * 0.8 - r.range(0, 6), vx: r.range(-2, 2), vy: -r.range(10, 17), life: r.range(...(o.smokeLife ?? [1.6, 2.6])), s: r.range(0.7, 1.1) * (o.smokeSize ?? 3) }), (q, age) => {
const [x, y] = drift(q.x, q.y, q.vx, q.vy, age, o.wind ?? 3, -20, 1.6, 1);
smokePuff(p, X + x + NL(t - age, 0.8, S + 60) * (1.5 + 2.5 * age), Y + y, 1 - age / q.life, q.s, SMOKE);
});
const puffs = [];
looped(t, D, TT.length * count(o.puffs ?? 8), S + 200, (r, j) => {
const i = j % TT.length, fire = r.range(0.14, 0.3), smokes = r.chance(0.45);
return { i, fire, smokes, sl: r.range(0.8, 1.4), ox: r.range(-1, 1), oy: r.range(0, 4), vx: r.range(-4, 4), vy: -r.range(15, 30), s: r.range(0.8, 1.6) * (0.8 + 0.6 * TT[i].env), f: r.next(), life: fire + (smokes ? 1.4 : 0) };
}, (q, age) => {
const [tx, ty] = tip(q.i, t - age);
const [x, y, vx, vy] = drift(tx + q.ox, ty + q.oy, q.vx, q.vy, Math.min(age, q.fire), 0, -95, 5, 3.2);
if (age < q.fire) return puffs.push([x, y, 1 - age / q.fire, q.s, q.f]);
if (age - q.fire > q.sl) return;
const [sx, sy] = drift(x, y, vx * 0.6, vy * 0.6 - 6, age - q.fire, o.wind ?? 3, -16, 1.6, 1.2);
smokePuff(p, sx, sy, 1 - (age - q.fire) / q.sl, q.s * 0.7, 0);
});
for (let i = 0; i < TT.length; i++) if (TT[i].back) tongueAt(i);
for (let i = 0; i < TT.length; i++) if (!TT[i].back) tongueAt(i);
o.mid?.(fl);
looped(t, D, TT.length * count(o.licks ?? 4), S + 220, (r, j) => ({ i: j % TT.length, vx: r.range(-3, 3), vy: -r.range(12, 22), s: r.range(0.9, 1.6) * (0.8 + 0.5 * TT[j % TT.length].env), life: 0.26 }), (q, age) => {
const [tx, ty] = tip(q.i, t - age);
lick(p, tx + q.vx * age, ty - 2 + q.vy * age, 1 - age / q.life, q.s, H);
});
for (const [x, y, k, s, f] of puffs) firePuff(p, x, y, k, s, f, H);
looped(t, D, count(o.embers ?? 8), S + 500, (r) => ({ x: r.range(-W, W), y: -r.range(HC * 0.3, HC * 0.8), vx: r.range(-15, 15), vy: -r.range(25, 60), life: r.range(1.1, 2.4), s: r.chance(0.15) ? 2 : r.range(1, 1.6), a: r.range(0, 6.3), b: r.range(0, 6.3) }), (q, age) => {
const [x, y] = drift(q.x, q.y, q.vx, q.vy, age, 0, -30, 1.6, 1.6);
ember(p, X + x + 7 * (Math.sin(age * 2.3 + q.a) - Math.sin(q.a)), Y + y + 2 * (Math.sin(age * 3 + q.b) - Math.sin(q.b)), 1 - age / q.life, q.s, EMB, age * 40 + q.a);
});
if (G > 0) {
const R1 = o.glowR ?? 46, lx = X + lean(t) * 12;
p.glow(lx, Y - HC * 0.35, R1 * 1.5, GLOW, 0.22 * fl * G);
p.glow(lx, Y - HC * 0.75, R1, GLOW, 0.34 * fl * G);
p.glow(X, Y - HC * 0.2, R1 * 0.32, H[2], 0.2 * fl * G);
p.glow(X, Y - 2, 8, H[0], 0.14 * fl * G);
}
return { tip, fl };
}
return {pnoise,noiseFor,looped,flicker,hotFirst,LAYERS,BIG_LAYERS,BACK_LAYERS,flameTongue,flameBlade,solid,soft,firePuff,lick,smokePuff,ember,spark,drift,sparkAt,floorLight,simDraw,burn};
})();
const _lib_lightning__lib_js=(function(){
const {clamp,rand,rng,hash,Rng,GRAVITY,FIRE_RAMP,SMOKE_RAMP,hex,mix}=CORE;
/** Default palette, dark to bright: deep violet shadow, electric blue, icy white. */
const VOLT = ["#120a33", "#2a1b78", "#4630c0", "#5a62f0", "#58a6ff", "#9ed8ff", "#e4f6ff", "#ffffff"];
/** Plasma sparks, head to tail: cyan that reads apart from the violet bolt. */
const PLASMA = ["#ffffff", "#c8f8ff", "#7ff3ff", "#1ab8e6"];
const SOOT = hex("#110c16"), SOOT2 = hex("#1c1522");
/**
* A bolt from (x0, y0) to (x1, y1): midpoint displacement down to ~3 px segments (jag: how far the first
* midpoint may swing, as a share of the length), with forks that split off along the way, each thinner (w)
* and forking again up to two levels. Returns { paths: [{ pts: [[x, y], ...], w }] }, the trunk first.
*/
function zigzag(R, x0, y0, x1, y1, jag = 0.32, forks = 0.35, w = 1, depth = 0) {
const out = { paths: [] }, L = Math.hypot(x1 - x0, y1 - y0);
let pts = [[x0, y0], [x1, y1]], off = L * jag;
while (pts.length < 2 + L / 3) {
const nxt = [pts[0]];
for (let i = 0; i < pts.length - 1; i++) {
const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, o = R.range(-off, off);
nxt.push([(ax + bx) / 2 + (-(by - ay) / l) * o, (ay + by) / 2 + ((bx - ax) / l) * o], [bx, by]);
}
pts = nxt;
off *= 0.52;
}
out.paths.push({ pts, w });
if (depth < 2)
for (let i = 2; i < pts.length - 3; i++)
if (R.chance(forks / (1 + depth) / Math.max(4, pts.length / 6))) {
const [ax, ay] = pts[i], [bx, by] = pts[Math.min(pts.length - 1, i + 3)];
const a = Math.atan2(by - ay, bx - ax) + R.sign() * R.range(0.35, 0.9), l = (L - (i / pts.length) * L) * R.range(0.25, 0.55);
out.paths.push(...zigzag(R, ax, ay, ax + Math.cos(a) * l, ay + Math.sin(a) * l, jag * 1.1, forks, w * 0.55, depth + 1).paths);
}
return out;
}
/** A bolt bowed off the straight line by `bow` px at its middle (negative: up for a left-to-right arc). */
function bowed(R, x0, y0, x1, y1, bow, jag = 0.22, forks = 0.4) {
const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
const mx = (x0 + x1) / 2 + nx * bow + R.range(-2, 2), my = (y0 + y1) / 2 + ny * bow;
const a = zigzag(R, x0, y0, mx, my, jag, forks), b = zigzag(R, mx, my, x1, y1, jag, forks);
return { paths: [{ pts: [...a.paths[0].pts, ...b.paths[0].pts.slice(1)], w: 1 }, ...a.paths.slice(1), ...b.paths.slice(1)] };
}
/** Move every point of a bolt: fn(x, y) => [x, y]. */
function bend(b, fn) {
return { paths: b.paths.map((q) => ({ w: q.w, pts: q.pts.map(([x, y]) => fn(x, y)) })) };
}
const N = 1024, HALF = 512, GRID = new Uint8Array(N * N), HIT = [];
function mark(x, y, lvl) {
const X = Math.floor(x) + HALF, Y = Math.floor(y) + HALF;
if (X < 0 || Y < 0 || X >= N || Y >= N) return;
const i = Y * N + X, v = GRID[i];
if (!v) HIT.push(i);
if (lvl > v) GRID[i] = lvl;
}
function stamp(x, y, r, lvl) {
if (r <= 0.5) return mark(Math.round(x), Math.round(y), lvl);
const r2 = r * r;
for (let py = Math.floor(y - r); py <= Math.ceil(y + r); py++) {
const dy = py + 0.5 - y;
for (let px = Math.floor(x - r); px <= Math.ceil(x + r); px++) {
const dx = px + 0.5 - x;
if (dx * dx + dy * dy <= r2) mark(px, py, lvl);
}
}
}
/** Draw what was gathered: level n in cols[n - 1] at alpha alphas[n - 1] (dithered below 1). */
function flush(p, cols, alphas) {
for (const i of HIT) {
const v = GRID[i];
GRID[i] = 0;
const x = (i % N) - HALF, y = ((i / N) | 0) - HALF, a = alphas ? alphas[v - 1] : 1;
if (a >= 1) p.px(x, y, cols[v - 1]);
else if (a > 0) p.dot(x, y, cols[v - 1], a);
}
HIT.length = 0;
}
const walk = (pts, fn) => {
for (let i = 0; i < pts.length - 1; i++) {
const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.max(1, Math.hypot(bx - ax, by - ay));
for (let d = 0; d <= l; d += 0.5) fn(ax + ((bx - ax) * d) / l, ay + ((by - ay) * d) / l, i);
}
};
/**
* A bolt at full power: a deep halo, a pale body, a white core on the trunk, light every few points. k is the
* stroke's brightness (forks drop out below 0.5, the trunk thins below 0.6), s scales the thickness.
* o: { hero (a white frame: the body goes white), light (glow strength), a (alpha), upTo (draw the trunk only
* to this share of its length), core (radius of a thicker white core), minY (no glow above this y) }.
*/
function stroke(p, b, k, C, s = 1, o = {}) {
if (k <= 0.02) return;
const lk = o.light ?? 0.5;
for (const q of b.paths) {
const trunk = q.w >= 1;
if (!trunk && k < 0.5) continue;
const rh = (trunk ? (k > 0.6 ? 2.1 : 1.6) : 1.1) * s, rb = (trunk ? (k > 0.6 ? 1.3 : 0.8) : 0.5) * s;
const pts = o.upTo !== undefined && trunk ? q.pts.slice(0, Math.max(2, Math.ceil(q.pts.length * o.upTo))) : q.pts;
walk(pts, (x, y) => {
stamp(x, y, rh, 1);
stamp(x, y, rb, trunk ? 3 : 2);
if (trunk && k > 0.3) o.core ? stamp(x, y, o.core, 4) : mark(x, y, 4);
});
for (let i = 0; i < pts.length - 1; i += 3) if (o.minY === undefined || pts[i][1] > o.minY) p.glow(pts[i][0], pts[i][1], (trunk ? 14 : 7) * s, C[4], lk * k * q.w);
}
const a = o.a ?? 1;
flush(p, o.hero ? [C[3], C[6], C[7], C[7]] : [C[2], C[4], C[5], C[7]], [a, a, a, a]);
}
/**
* A thin crackle: a 1 px core (white on the trunk while bright), a 2 px pale body, a dithered halo while k is
* high, light along it. For short arcs that live a frame or two.
*/
function crackle(p, b, k, C, glowK = 0.5, a = 1) {
if (k <= 0.02) return;
for (const q of b.paths) {
const thick = q.w >= 1;
walk(q.pts, (x, y) => {
if (k > 0.45 && thick) for (const [dx, dy] of CROSS) mark(x + dx * 1.5, y + dy * 1.5, 1);
if (k > 0.25 && (thick || q.w > 0.4)) (mark(x + 1, y, 2), mark(x, y + 1, 2));
mark(x, y, thick && k > 0.3 ? 4 : 3);
});
for (let i = 0; i < q.pts.length - 1; i += 3) p.glow(q.pts[i][0], q.pts[i][1], (thick ? 9 : 5) * (0.5 + k * 0.5), C[4], glowK * k * q.w);
}
flush(p, [C[3], C[5], C[5], C[7]], [Math.min(1, (k - 0.45) * 1.6) * a, a, a, a]);
}
const CROSS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** A bolt's trunk as a 1 px line in one color (leaders, afterimages, cooling channels). */
function trace(p, pts, c, a = 1, from = 0, to = pts.length - 1) {
for (let i = Math.max(0, from); i < Math.min(to, pts.length - 1); i++) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, a);
}
/**
* Heat left on the floor: a flat ellipse, white-hot in the middle cooling through the fire ramp to soot.
* T0 is the heat (1 fresh, 0 cold), fade takes the soot away.
*/
function scorch(p, cx, cy, rx, T0, fade = 1, ry = Math.max(2.5, rx * 0.12)) {
if (fade <= 0) return;
for (let y = Math.floor(cy); y <= cy + ry; y++)
for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
if (d > 1) continue;
const n = rand(x, y, 41), T = T0 * (1.25 - d) - n * 0.35;
if (T > 0.06) {
const c = FIRE_RAMP[Math.min(FIRE_RAMP.length - 1, Math.floor((1 - Math.min(1, T)) * (FIRE_RAMP.length - 1)))];
p.dot(x, y, c, fade);
if ((x & 3) === 0) p.glow(x + 0.5, y, 6, c, 0.18 * T * fade);
} else p.dot(x, y, d < 0.5 ? SOOT : SOOT2, (d < 0.95 - n * 0.3 ? 1 : 1 - d) * fade);
}
}
/** A heat-ramp color for T (1 white-hot .. 0 cold), or 0 when it's cold. */
const heat = (T) => (T > 0.06 ? FIRE_RAMP[Math.min(FIRE_RAMP.length - 1, Math.floor((1 - Math.min(1, T)) * (FIRE_RAMP.length - 1)))] : 0);
/**
* Where a spark launched at (x, y, vx, vy) is after `age` seconds, stepped like the simulation's SPARK (gravity,
* drag, bouncing on a floor at `floor`), so pure loops get the same physics. Returns [x, y, vx, vy].
*/
function flight(x, y, vx, vy, age, { g = 0.45, drag = 2.2, floor = Infinity, bounce = 0.45 } = {}) {
const dt = 1 / 120;
for (let s = 0; s < age; s += dt) {
const h = Math.min(dt, age - s);
vy += GRAVITY * g * h;
vx -= vx * drag * h;
vy -= vy * drag * h;
const ny = y + vy * h;
x += vx * h;
if (vy > 0 && y <= floor && ny >= floor) (vy = -vy * bounce), (vx *= 0.7), (y = floor - 0.25);
else y = ny;
}
return [x, y, vx, vy];
}
/** A spark drawn the way the simulation draws one (a streak stretched by speed, a hot head, light), for pure loops. */
function spark(p, x, y, vx, vy, k, S) {
const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, head = k > 0.6 ? S[0] : k > 0.3 ? S[1] : S[2], len = Math.min(9, 1 + sp * 0.022);
p.line(x - ux * len, y - uy * len, x - ux * len * 0.4, y - uy * len * 0.4, k > 0.5 ? head : S[S.length - 1]);
p.line(x - ux * len * 0.45, y - uy * len * 0.45, x, y, head);
p.glow(x, y, 3, head, 0.45 * k);
}
/** A soft smoke puff at age u (0..1) of its life, drawn like the simulation's SMOKE, for pure loops. */
function puff(p, x, y, size, u, c) {
const k = 1 - u, r = size * (0.65 + Math.min(1, u * 2.5) * 0.45 + u * 0.4), a = Math.min(1, u * 12) * Math.min(1, k * 2.4) * 0.58;
if (a <= 0.01) return;
const col = mix(c, SMOKE_RAMP[Math.min(SMOKE_RAMP.length - 1, Math.floor(u * SMOKE_RAMP.length))], u);
p.disc(x, y, r, col, a * 0.45);
p.disc(x + r * 0.05, y + r * 0.06, r * 0.74, col, a * 0.62);
if (u < 0.5) p.disc(x - r * 0.22, y - r * 0.3, r * 0.5, mix(col, hex("#ffffff"), 0.12), a * 0.4 * (1 - u * 2));
}
/** A seeded generator for frame f of a loop (new shapes every frame, the same shapes every time). */
const frameRng = (seed, f, salt = 0) => rng(seed, salt, f);
return {VOLT,PLASMA,SOOT,zigzag,bowed,bend,stroke,crackle,trace,scorch,heat,flight,spark,puff,frameRng,rand,rng,hash,Rng,clamp,SOOT2};
})();
const _lib_ice__lib_js=(function(){
const {GRAVITY,clamp,luma,TAU,WHITE}=CORE;
/** Is (x, y) inside the polygon pts [[x, y], ...]? (even-odd rule) */
function inPoly(pts, x, y) {
let inside = false;
for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
const [xi, yi] = pts[i], [xj, yj] = pts[j];
if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
}
return inside;
}
/** A polygon's centroid and area: { x, y, area }. */
function centroid(pts) {
let a = 0, cx = 0, cy = 0;
for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
const [x0, y0] = pts[j], [x1, y1] = pts[i], k = x0 * y1 - x1 * y0;
a += k;
cx += (x0 + x1) * k;
cy += (y0 + y1) * k;
}
if (Math.abs(a) < 1e-6) {
const n = pts.length;
return { x: pts.reduce((s, q) => s + q[0], 0) / n, y: pts.reduce((s, q) => s + q[1], 0) / n, area: 0 };
}
return { x: cx / (3 * a), y: cy / (3 * a), area: Math.abs(a) / 2 };
}
/** Cut a polygon along the line through (x, y) at angle a: the pieces with three corners or more. */
function splitPoly(pts, x, y, a) {
const nx = -Math.sin(a), ny = Math.cos(a), side = (q) => (q[0] - x) * nx + (q[1] - y) * ny, L = [], Rt = [];
for (let i = 0; i < pts.length; i++) {
const p = pts[i], q = pts[(i + 1) % pts.length], sp = side(p), sq = side(q);
(sp >= 0 ? L : Rt).push(p);
if (sp >= 0 !== sq >= 0) {
const u = sp / (sp - sq), m = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
L.push(m);
Rt.push(m);
}
}
return [L, Rt].filter((s) => s.length >= 3);
}
/** A color turned to ice: its brightness picks a step of the ice ramp C (dark to bright), never the darkest. */
function iceOf(c, C) {
const n = C.length, l = luma(c);
return C[clamp(Math.round(((l < 0.12 ? 2 : 2 + l * 5.2) * (n - 1)) / 7), 1, n - 1)];
}
/** Fill a polygon with translucent color (true blending, no dither): glass, ice, light. */
function glassPoly(p, pts, c, a) {
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
for (const [x, y] of pts) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) if (inPoly(pts, x + 0.5, y + 0.5)) p.blend(x, y, c, a);
}
/**
* Panes of ice: flat polygons that fly, spin and tumble end over end (they squash as they turn edge-on and
* flash as they square up to the light), bounce on the floor, skid, settle and fade. Drawn as glass: a
* translucent face, edges lit where they face the light, a glint.
* add({ pts (corners around 0, 0), x, y, vx, vy, a (turn), va, f (tumble), vf, lit (0..1: how much light its
* face catches), g, drag, bounce, life, brittle (breaks on that many hard landings), crumble (seconds it lies
* still before it crumbles), solid (opaque: one `tone` 0..1, or shaded like a blade split along `ridge`, an angle) });
* update(dt); draw(p, C)
* with an ice ramp, dark to bright. onLand(q, x, y, speed) when one hits the floor hard, onCrumble(q) when one
* that lay still crumbles away, onSkid(q, x, y) while one slides along the floor.
*/
class Panes {
constructor(opts = {}) {
this.list = [];
this.ground = opts.ground ?? (() => Infinity);
this.onLand = opts.onLand ?? null;
this.onCrumble = opts.onCrumble ?? null;
this.onSkid = opts.onSkid ?? null;
}
add(q) {
const life = q.life ?? 1;
this.list.push({ vx: 0, vy: 0, a: 0, va: 0, f: 0, vf: 0, lit: 0.6, g: 1, drag: 0.3, bounce: 0.35, rest: false, brittle: false, ...q, life, max: life });
}
get count() {
return this.list.length;
}
/** The pane's corners as drawn: tumbled (squashed across its own width), turned and placed. */
corners(q) {
const ca = Math.cos(q.a), sa = Math.sin(q.a), k = Math.cos(q.f);
return q.pts.map(([x, y]) => {
const yy = y * k;
return [q.x + x * ca - yy * sa, q.y + x * sa + yy * ca];
});
}
seat(q) {
let low = -Infinity;
for (const c of this.corners(q)) low = Math.max(low, c[1]);
return low;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const q = this.list[i];
if ((q.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
const floor = this.ground(q.x) - 0.5;
if (q.rest && q.crumble !== undefined && (q.restT = (q.restT ?? 0) + dt) > q.crumble) {
this.onCrumble?.(q);
this.list.splice(i, 1);
continue;
}
if (q.rest) {
if (Math.abs(q.vx) > 8) this.onSkid?.(q, q.x, floor + 0.5);
q.x += q.vx * dt;
q.vx -= q.vx * 7 * dt;
q.a += q.va * dt;
q.va -= q.va * 9 * dt;
q.vf -= q.vf * 9 * dt;
q.f += q.vf * dt;
q.y -= this.seat(q) - floor;
continue;
}
q.vy += GRAVITY * q.g * dt;
q.vx -= q.vx * q.drag * dt;
q.vy -= q.vy * q.drag * dt;
q.x += q.vx * dt;
q.y += q.vy * dt;
q.a += q.va * dt;
q.f += q.vf * dt;
const low = this.seat(q);
if (q.g <= 0 || low < floor || q.vy <= 0) continue;
q.y -= low - floor;
if (q.vy > 70) (q.hits = (q.hits ?? 0) + 1), this.onLand?.(q, q.x, floor + 0.5, q.vy);
if (q.brittle && q.vy > 70 && q.hits >= q.brittle) {
this.list.splice(i, 1);
continue;
}
if (q.vy > 70 && q.bounce > 0) {
q.vy = -q.vy * q.bounce;
q.vx *= 0.75;
q.va *= 0.6;
q.vf *= 0.5;
} else {
q.rest = true;
q.vy = 0;
}
}
}
draw(p, C) {
const n = C.length;
for (const q of this.list) {
const a = Math.min(1, q.life / 0.35), pts = this.corners(q), k = Math.cos(q.f), face = Math.abs(k);
const lv = q.lit * (0.35 + 0.65 * face), flash = face > 0.97 && !q.rest;
if (face > 0.25) {
if (q.solid && q.tone !== undefined) {
p.poly(pts, flash ? C[n - 1] : C[clamp(Math.round(1 + q.tone * 5 * (0.6 + 0.4 * face)), 1, n - 2)], a);
} else if (q.solid) {
const rr = q.ridge ?? -Math.PI / 2, cr = Math.cos(rr), sr = Math.sin(rr), ca = Math.cos(q.a), sa = Math.sin(q.a);
const rx = cr * ca - sr * k * sa, ry = cr * sa + sr * k * ca;
let nx = -ry, ny = rx;
if (nx * -0.55 + ny * -0.84 < 0) (nx = -nx), (ny = -ny);
const lit = flash ? C[n - 1] : C[clamp(Math.round(3 + lv * 3), 3, n - 2)], deep = C[clamp(Math.round(1 + lv * 2), 1, 3)];
p.poly(pts, (x, y) => {
const d = (x - q.x) * nx + (y - q.y) * ny;
return d > 0.6 ? lit : d > -0.6 ? C[n - 2] : deep;
}, a);
} else glassPoly(p, pts, flash ? C[n - 1] : C[clamp(Math.round(3 + lv * 3), 3, n - 2)], (0.3 + 0.35 * lv + (flash ? 0.3 : 0)) * a);
}
let cx = 0, cy = 0, top = 0;
for (const [x, y] of pts) (cx += x), (cy += y);
cx /= pts.length;
cy /= pts.length;
for (let i = 0; i < pts.length; i++) {
const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
let nx = y1 - y0, ny = x0 - x1;
if (nx * ((x0 + x1) / 2 - cx) + ny * ((y0 + y1) / 2 - cy) < 0) (nx = -nx), (ny = -ny);
const l = Math.hypot(nx, ny) || 1, lit = (-nx * 0.55 - ny * 0.84) / l;
p.line(x0, y0, x1, y1, face < 0.25 || lit > 0.35 ? C[n - 1] : lit > -0.25 ? C[n - 2] : q.solid ? C[1] : C[Math.max(2, n - 4)], a);
if (pts[i][1] < pts[top][1]) top = i;
}
if (face > 0.7) p.dot(pts[top][0], pts[top][1], WHITE, a);
p.glow(cx, cy, 5, C[n - 3], (flash ? 0.5 : 0.14) * a);
}
}
}
/**
* A jagged ice blade standing on its base (bx, by), tip at (tx, ty), w wide at the base. Shaded in an ice ramp
* C (dark to bright, 8 steps): a lit facet on the left with a pale edge, a bright ridge, a deep facet on the
* right, a white tip, a dark rim, and a notch cut into one side so it reads as a shard, not a cone.
* opts: { a (alpha), white (flash it white), glint (0..1: a highlight across it at that height, or -1),
* jag (0..1: where the notch starts, or -1), dim (steps darker, for back rows) }.
*/
function blade(p, bx, by, tx, ty, w, C, opts = {}) {
const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy);
if (L < 1.5 || w < 0.5) return;
const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, a = opts.a ?? 1, dim = opts.dim ?? 0, jag = opts.jag ?? -1, glint = opts.glint ?? -1;
const K = (i) => C[clamp(i - dim, 0, C.length - 1)], hw = w / 2;
const left = (u) => hw * (1 - u) + 0.35, right = (u) => hw * (1 - u) * (jag >= 0 && u > jag ? 0.55 : 1) + 0.35, ridge = (u) => -w * 0.12 * (1 - u);
const pad = hw + 2;
p.shade(Math.min(bx, tx) - pad, Math.min(by, ty) - pad, Math.max(bx, tx) + pad, Math.max(by, ty), (x, y, o) => {
const rx = x - bx, ry = y - by, u = (rx * ux + ry * uy) / L, s = rx * nx + ry * ny;
if (u < 0) return;
const l = left(Math.min(u, 1)), r = right(Math.min(u, 1));
if (u > 1 || s < -l || s > r) {
const over = u > 1 ? (u - 1) * L : 0, out = Math.max(over, s < -l ? -l - s : s - r);
if (out < 1 && u < 1 + 1 / L) {
o.c = K(0);
o.a = a;
}
return;
}
o.a = a;
if (opts.white) return (o.c = WHITE);
const rd = ridge(u);
let c;
if (u > 0.88) c = WHITE;
else if (Math.abs(s - rd) < 0.55) c = K(6);
else if (s < rd) c = s + l < 1 ? K(6) : (s + l) / Math.max(1, rd + l) > 0.55 ? K(5) : K(4);
else c = r - s < 1.1 ? K(1) : (s - rd) / Math.max(1, r - rd) > 0.5 ? K(2) : K(3);
if (jag >= 0 && Math.abs(u - jag) * L < 0.8 && s > rd) c = K(6);
else if (s < rd && c !== K(6) && ((Math.floor(x) * 73856093) ^ (Math.floor(y) * 19349663)) % 997 < 30) c = K(7);
if (glint >= 0 && s <= rd + 0.6) {
const g = Math.abs(u - glint) * L;
if (g < 0.8) c = WHITE;
else if (g < 1.8) c = K(6);
}
o.c = c;
});
}
/**
* A snowflake design, seeded: pairs of side branches along each arm ([where 0..1, length 0..1 of the arm]),
* maybe a hexagonal plate round the heart, maybe forked tips.
*/
function flakeDesign(R) {
const n = R.int(1, 3), branches = [];
for (let i = 0; i < n; i++) branches.push([0.38 + (0.4 * (i + R.range(0.2, 0.8))) / n, R.range(0.24, 0.36) * (1 - i * 0.15)]);
return { branches, plate: R.chance(0.45), fork: R.chance(0.45) };
}
/**
* A six-armed snowflake of radius r turned by rot, crisp 1 px lines: pale arms, side branches at 60 degrees,
* a plate or forked tips by design, a white heart, light. hot (0..1) makes it twinkle white.
*/
function snowflake(p, x, y, r, rot, d, C, opts = {}) {
const n = C.length, a = opts.a ?? 1, hot = opts.hot ?? 0;
rot = Math.round(rot / (Math.PI / 18)) * (Math.PI / 18); // turn in 10 degree ticks, like sprite frames
if (r < 1.2) {
p.dot(x, y, WHITE, a);
return;
}
if (r < 2.6) {
const pose = Math.floor(((rot % (Math.PI / 3)) + Math.PI / 3) / (Math.PI / 6)) % 2;
const pts = pose ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [-1, -1], [1, -1], [-1, 1]];
for (const [dx, dy] of pts) p.dot(x + dx, y + dy, hot > 0.5 ? WHITE : C[n - 3], a);
p.dot(x, y, WHITE, a);
p.glow(x, y, 4, C[n - 3], 0.2 * a);
return;
}
const arm = hot > 0.5 ? WHITE : C[n - 2], br = hot > 0.5 ? C[n - 2] : C[n - 3], big = r >= 7;
const branches = r < 4 ? [] : big ? d.branches.slice(0, 2) : [[0.58, 0.36]];
for (let k = 0; k < 6; k++) {
const g = rot + (k * TAU) / 6, ca = Math.cos(g), sa = Math.sin(g);
p.line(x, y, x + ca * r, y + sa * r, arm, a);
for (const [u, l] of branches) {
const bx = x + ca * r * u, by = y + sa * r * u, bl = Math.max(1, r * l);
for (const s of [-1, 1]) p.line(bx, by, bx + Math.cos(g + (s * Math.PI) / 3) * bl, by + Math.sin(g + (s * Math.PI) / 3) * bl, br, a);
}
if (d.fork && big && !d.plate)
for (const s of [-1, 1]) p.dot(x + ca * r + Math.cos(g + s * 0.9) * 1.2, y + sa * r + Math.sin(g + s * 0.9) * 1.2, br, a);
p.dot(x + ca * r, y + sa * r, WHITE, a);
}
if (d.plate && big) {
const q = r * 0.34;
for (let k = 0; k < 6; k++) {
const g0 = rot + Math.PI / 6 + (k * TAU) / 6, g1 = g0 + TAU / 6;
p.line(x + Math.cos(g0) * q, y + Math.sin(g0) * q, x + Math.cos(g1) * q, y + Math.sin(g1) * q, C[n - 3], a);
}
}
p.px(x, y, WHITE);
p.glow(x, y, 3 + r * 1.2, C[n - 4], (0.14 + 0.35 * hot) * a);
if (hot > 0.3) p.glow(x, y, 2 + r * 0.5, WHITE, 0.3 * hot * a);
}
/** Nothing outlives the effect: trims the life of every particle, bit and pane that would last past D. */
function endBy(t, D, ...systems) {
const left = Math.max(0.001, D - 0.05 - t);
for (const sys of systems) for (const q of sys.list) if (q.life > left) q.life = left;
}
/**
* Cracks racing out from (x, y) through a shape: n jagged lines that wander, fork now and then and stop at
* the shape's edge (inside(x, y) says what's in it). Each point carries its distance from the start along the
* crack, so drawFractures can grow them at a speed. Returns polylines [[x, y, d], ...].
*/
function fractures(R, inside, x, y, n, opts = {}) {
const out = [], step = opts.step ?? [1.6, 2.6], len = opts.len ?? 18, fork = opts.fork ?? 0.16, a0 = opts.a0 ?? R.range(0, TAU), spread = opts.spread ?? TAU;
const walk = (x, y, d, a, len, depth) => {
const pts = [[x, y, d]];
for (let s = 0; s < len; s++) {
a += R.range(-0.55, 0.55);
const st = R.range(step[0], step[1]), nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st;
if (!inside(nx, ny)) break;
(x = nx), (y = ny), (d += st);
pts.push([x, y, d]);
if (depth < 2 && pts.length > 2 && R.chance(fork)) walk(x, y, d, a + R.sign() * R.range(0.6, 1.2), Math.ceil(len * 0.5), depth + 1);
}
if (pts.length > 1) out.push(pts);
};
for (let i = 0; i < n; i++) walk(x, y, 0, a0 + (i / n) * spread + R.range(-0.3, 0.3) * Math.min(1, spread / TAU), len, 0);
return out;
}
/**
* Draw cracks grown out to distance `reach` from their start: a bright line over a dark one a pixel lower (an
* engraved fracture), a white-hot tip while they run, light leaking out along them. ox, oy shift them.
*/
function drawFractures(p, cracks, reach, C, opts = {}) {
const n = C.length, ox = opts.ox ?? 0, oy = opts.oy ?? 0, hot = opts.hot ?? true, a = opts.a ?? 1;
const seg = (pts, i) => {
const [x0, y0, d0] = pts[i - 1], [x1, y1, d1] = pts[i];
if (d0 >= reach) return null;
const u = Math.min(1, (reach - d0) / Math.max(0.01, d1 - d0));
return [x0 + ox, y0 + oy, x0 + ox + (x1 - x0) * u, y0 + oy + (y1 - y0) * u, reach - d1 < 3];
};
for (const pts of cracks)
for (let i = 1; i < pts.length; i++) {
const s = seg(pts, i);
if (!s) break;
p.line(s[0], s[1] + 1, s[2], s[3] + 1, C[Math.min(2, n - 1)], a);
}
for (const pts of cracks)
for (let i = 1; i < pts.length; i++) {
const s = seg(pts, i);
if (!s) break;
const tip = hot && s[4];
p.line(s[0], s[1], s[2], s[3], tip ? WHITE : C[n - 2], a);
if (tip) p.glow(s[2], s[3], 5, C[n - 3], 0.5 * a);
else if (i % 2) p.glow(s[2], s[3], 3, C[n - 3], 0.18 * a);
}
}
return {inPoly,centroid,splitPoly,iceOf,glassPoly,Panes,blade,flakeDesign,snowflake,endBy,fractures,drawFractures};
})();
const _lib_water__lib_js=(function(){
const {noise,noise2,TAU,WHITE,hex}=CORE;
/** Water, deep to white: deep color only in shadow, tinted middles, white crests. */
const WATER = ["#0a1630", "#123063", "#1b5596", "#2a7fc4", "#45a9e3", "#86d3f5", "#cdf1ff", "#ffffff"];
/** Wet stone for props (lips, basins, vents), outline to highlight. */
const ROCK = ["#141219", "#221f2b", "#34303f", "#4a4558", "#655f74", "#8a8498"];
/**
* A droplet at (x, y) moving at (vx, vy) px/s: s 1 is a pixel, 2 a shaded 2x2, 3 a round bead with a
* highlight; a tail trails back along its motion, longer the faster it goes. C: an 8-step water ramp.
*/
function bead(p, x, y, vx, vy, s, C, a = 1) {
const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, tail = Math.min(5, sp * 0.011);
if (tail >= 1) p.line(x - ux * (tail + 1), y - uy * (tail + 1), x - ux * 1.2, y - uy * 1.2, (u) => (u < 0.45 ? C[3] : s > 1 ? C[5] : C[4]), a);
if (s >= 3) {
p.circle(x, y, 1.75, C[4], a);
p.circle(x - 0.25, y - 0.25, 1.15, C[6], a);
p.dot(x - 0.7, y - 0.7, WHITE, a);
} else if (s >= 2) {
const X = Math.floor(x), Y = Math.floor(y);
p.dot(X, Y, WHITE, a);
p.dot(X + 1, Y, C[6], a);
p.dot(X, Y + 1, C[5], a);
p.dot(X + 1, Y + 1, C[4], a);
} else p.dot(x, y, sp > 160 ? C[6] : C[5], a);
}
/**
* Droplets in flight over a flat surface seen at a low angle: x across, z into the screen (negative is far),
* h height above the surface; on screen they sit at (x, z * sy - h). Gravity pulls h down; when a drop
* reaches the surface it calls onLand(drop) and is gone. add({ x, z, h, vx, vz, vh, s (1..3), life, delay }).
*/
class Drops {
constructor({ sy = 0.22, g = 820, drag = 0.35, onLand = null } = {}) {
this.sy = sy;
this.g = g;
this.drag = drag;
this.onLand = onLand;
this.list = [];
}
add(d) {
const life = d.life ?? 4;
this.list.push({ x: 0, z: 0, h: 0, vx: 0, vz: 0, vh: 0, s: 1, delay: 0, ...d, life, max: life });
}
get count() {
return this.list.length;
}
update(dt) {
const k = this.drag * dt;
for (let i = this.list.length - 1; i >= 0; i--) {
const d = this.list[i];
if (d.delay > 0) {
d.delay -= dt;
continue;
}
if ((d.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
d.vh -= this.g * dt;
d.vx -= d.vx * k;
d.vz -= d.vz * k;
d.vh -= d.vh * k * 0.5;
d.x += d.vx * dt;
d.z += d.vz * dt;
d.h += d.vh * dt;
if (d.h <= 0 && d.vh < 0) {
d.h = 0;
this.list.splice(i, 1);
this.onLand?.(d);
}
}
}
/** Draw the drops behind z = 0 ("back"), in front of it ("front"), or all. */
draw(p, C, layer) {
for (const d of this.list) {
if (d.delay > 0 || (layer === "back" && d.z >= 0) || (layer === "front" && d.z < 0)) continue;
const x = d.x, y = d.z * this.sy - d.h;
bead(p, x, y, d.vx, d.vz * this.sy - d.vh, d.s, C, Math.min(1, d.life / 0.2));
p.glow(x, y, 2.5 + d.s, C[5], 0.1 + 0.05 * d.s);
}
}
}
/**
* A ripple on a surface seen at a low angle: a train of n crests gap px apart around (cx, cy), squashed by sy,
* the outer crest brightest. k 0..1+ strength: a crisp 1 px crest that steps down the ramp as k falls and
* only breaks into dashes at the very end. half: 0 the whole ring, -1 the far half (draw it behind things),
* 1 the near half. hot: a white crest. glint: a white catch-light on the near side. wob: px the crest wanders
* in and out round the ring, so it isn't a perfect ellipse.
*/
function ring(p, cx, cy, r, sy, k, C, { n = 2, gap = 3, half = 0, hot = false, glint = 0, seed = 0, wob = 0 } = {}) {
if (k <= 0.02 || r < 0.5) return;
for (let j = 0; j < n; j++) {
const rr = r - j * gap;
if (rr < 0.6) break;
const kj = k * (1 - j * 0.42), m = Math.max(6, Math.ceil(rr * TAU * 1.3)), need = 1.15 - 2.3 * Math.min(1, kj * 1.25);
for (let i = 0; i < m; i++) {
const a = (i / m) * TAU, s = Math.sin(a), near = s > 0;
if ((half > 0 && !near) || (half < 0 && near)) continue;
if (noise(a * 4.7 + seed * 13.1 + j * 5.3, seed) * 0.65 + noise(a * 11.3 + seed * 7.7, seed + 3) * 0.35 < need) continue;
const lit = kj * (near ? 1 : 0.7) * (0.88 - 0.12 * Math.cos(a));
const c = hot && near && j === 0 ? WHITE : C[lit > 0.7 ? 6 : lit > 0.38 ? 5 : 4], ra = wob ? rr + wob * noise(a * 2.6 + seed * 1.9 + j, seed + 11) : rr;
const x = cx + Math.cos(a) * ra, y = cy + s * ra * sy;
p.dot(x, y, c);
if (j === 0) p.light(x, y, C[4], 0.3 * lit);
}
}
if (glint > 0 && half >= 0) {
const x = cx + Math.cos(2.05) * r, y = cy + Math.sin(2.05) * r * sy;
p.px(x, y, WHITE);
p.glow(x, y, 3 + glint * 2, C[5], 0.35 * glint);
}
}
/**
* Ripples that spread and fade: add(x, z, r0, r1, life, { n, gap, k, hot (seconds of white crest), glint, delay }).
* update(dt); draw(p, C, half) with half as in ring().
*/
class Ripples {
constructor({ sy = 0.22 } = {}) {
this.sy = sy;
this.list = [];
}
add(x, z, r0, r1, life, o = {}) {
this.list.push({ x, z, r0, r1, life, age: -(o.delay ?? 0), k: o.k ?? 1, n: o.n ?? 2, gap: o.gap ?? 3, hot: o.hot ?? 0.1, glint: o.glint ?? 0, seed: (this.seq = (this.seq ?? 0) + 1) });
}
get count() {
return this.list.length;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) if ((this.list[i].age += dt) >= this.list[i].life) this.list.splice(i, 1);
}
draw(p, C, half = 0) {
for (const q of this.list) {
if (q.age < 0) continue;
const u = q.age / q.life, r = q.r0 + (q.r1 - q.r0) * (1 - Math.pow(1 - u, 2.6)), k = q.k * Math.pow(1 - u, 1.7);
ring(p, q.x, q.z * this.sy, r, this.sy, k, C, { n: q.n, gap: q.gap * (0.55 + 0.6 * u), half, hot: q.age < q.hot, glint: q.glint * k, seed: q.seed });
}
}
}
/**
* Lacy foam floating on the surface around (cx, cy), over an rx x ry patch: the crests of a noise field make
* a white net with holes, thinning out as k falls (1 thick, 0 gone). t drifts it; seed picks the pattern.
*/
function lace(p, cx, cy, rx, ry, k, C, t, seed = 0) {
if (k <= 0.01 || rx < 1) return;
const sy = ry / rx;
p.shade(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, o) => {
const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
if (d > 1) return;
const u = (x - cx) * 0.36, v = ((y - cy) / sy) * 0.36;
const n = noise2(u + seed * 7.13, v - t * 0.35, seed), m = noise2(u * 2.2 - t * 0.3, v * 2.2 + seed * 3.1, seed + 9);
const net = 1 - Math.abs(n) * 4.6 + m * 0.3, need = 1.02 - k * (1.15 - d * 0.9);
if (net < need) return;
o.c = net > need + 0.4 ? WHITE : C[6];
});
}
/**
* Mist: soft puffs with no hard edge (alpha falls off to the rim), lit on top, that swell, drift on a slowing
* push and thin away. add(x, y, vx, vy, r0, r1, life, color, a, delay); update(dt); draw(p, haze).
*/
class Mist {
constructor() {
this.list = [];
}
add(x, y, vx, vy, r0, r1, life, c, a = 0.25, delay = 0) {
this.list.push({ x, y, vx, vy, r0, r1, life, max: life, c: hex(c), a, delay });
}
get count() {
return this.list.length;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const m = this.list[i];
if (m.delay > 0) {
m.delay -= dt;
continue;
}
if ((m.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
m.vx -= m.vx * 2.4 * dt;
m.vy -= m.vy * 2.4 * dt + 7 * dt;
m.x += m.vx * dt;
m.y += m.vy * dt;
}
}
draw(p, haze) {
for (const m of this.list) {
if (m.delay > 0) continue;
const age = 1 - m.life / m.max, r = m.r0 + (m.r1 - m.r0) * (1 - Math.pow(1 - age, 2.2));
const a = m.a * Math.min(1, age / 0.12) * Math.pow(1 - age, 1.4);
if (a < 0.01) continue;
p.disc(m.x, m.y, r, m.c, (d) => a * (1 - d * d) * (1 - d * 0.5));
p.disc(m.x - r * 0.2, m.y - r * 0.32, r * 0.55, WHITE, (d) => a * 0.25 * (1 - d) * (1 - d));
if (haze) p.glow(m.x, m.y, r * 1.5, haze, (0.16 * a) / m.a * Math.min(1, m.a * 3));
}
}
}
/** A billow of churning foam: a shadowed underside, a white body, a lit cap. a < 1 dithers it away. */
function billow(p, x, y, r, C, a = 1) {
if (r < 0.9) return p.dot(x, y, C[6], a);
p.circle(x + r * 0.12, y + r * 0.2, r, C[4], a);
p.circle(x, y, r * 0.84, C[6], a);
if (r > 1.6) p.circle(x - r * 0.3, y - r * 0.32, r * 0.46, WHITE, a);
}
/** A pebble or rock: lit upper left, shaded lower right, a dark rim. ST: a 6-step stone ramp (ROCK). */
function pebble(p, x, y, r, ST) {
p.shade(x - r - 1, y - r - 1, x + r + 1, y + r + 1, (px, py, o) => {
const dx = px - x, dy = py - y, d = Math.hypot(dx * 1.1, dy);
if (d > r + 0.8) return;
const lit = (dx + dy) / Math.max(0.5, r);
o.c = d > r ? ST[0] : lit < -0.7 ? ST[5] : lit < 0.2 ? ST[4] : lit < 0.8 ? ST[3] : ST[2];
});
}
const rock = () => ROCK.map(hex);
return {WATER,ROCK,bead,Drops,ring,Ripples,lace,Mist,billow,pebble,rock};
})();
const _lib_explosions__lib_js=(function(){
const {P,PF,clamp,smooth,rand,TAU,WHITE,hex,mix,scale,rgb}=CORE;
const OUTLINE = hex("#1a1422"), SOOT = hex("#0d0a12"), SOOT2 = hex("#17121d");
/** Stone colors from one body color: a lit face, the body, a shaded face, and the dust it makes. */
function stone(c) {
c = hex(c);
return { light: mix(scale(c, 1.35), WHITE, 0.08), body: c, shade: scale(c, 0.64), dust: mix(scale(c, 1.2), rgb(150, 140, 150), 0.3) };
}
/** A 9-step fire ramp, white-hot down to smouldering (the shape of FIRE_RAMP), from an 8-step palette (dark to bright). */
const fireRamp = (F) => [F[7], F[6], F[5], F[4], F[3], F[2], F[1], mix(F[1], F[0], 0.5), F[0]];
/** One FIRE particle drawn in the fire ramp FR: a darker rim, a lit core, a tongue on top, a hot heart. */
function fireBall(p, q, FR) {
const k = q.life / q.max, age = 1 - k, n = FR.length, x = q.x, y = q.y;
const heat = Math.min(0.999, Math.pow(age, 0.62) + (q.seed % 1) * 0.1), idx = Math.min(n - 2, Math.floor(heat * (n - 1)));
const r = q.size * (0.55 + 0.45 * Math.min(1, age * 7)) * (1 - age * 0.55), c = FR[idx];
if (idx >= n - 2) return p.disc(x, y, r, c, Math.min(1, k * 3) * 0.85);
p.circle(x, y, r, FR[Math.min(n - 1, idx + (idx <= 2 ? 3 : 2))]);
p.circle(x - r * 0.16, y - r * 0.22, r * 0.78, c);
if (r > 1.6) p.circle(x, y - r * 0.9, r * 0.42, c);
if (idx <= 3 && r > 1.8) p.circle(x - r * 0.28, y - r * 0.34, r * 0.36, FR[Math.max(0, idx - 1)]);
if (idx < 6) p.glow(x, y, r * 2.4 + 2, c, 0.18 * k);
}
/** A particle system's layer ("back" or "front") with its FIRE puffs in the fire ramp FR, so a palette recolors them. */
function drawPs(p, ps, layer, FR) {
const all = ps.list, fires = [], rest = [];
for (const q of all) (q.k === P.FIRE ? fires : rest).push(q);
const back = layer === "back";
if (!back) for (const q of fires) if (q.delay <= 0 && !(q.flag & PF.BACK)) fireBall(p, q, FR);
ps.list = rest;
ps.draw(p, layer);
ps.list = all;
if (back) for (const q of fires) if (q.delay <= 0 && q.flag & PF.BACK) fireBall(p, q, FR);
}
const LIFTS = new Set([P.SMOKE, P.DUST, P.FIRE, P.EMBER, P.VAPOUR]);
/**
* An updraft column at x: smoke, dust, fire and embers below `top` and within w of the axis are carried up
* (up px/s²) and squeezed toward it; near the floor (within `low` px) they're drawn in from as far as `reach`:
* the afterwinds that feed a blast's column. k scales it all.
*/
function draft(ps, dt, { x = 0, top = -Infinity, w = 12, up = 150, squeeze = 4, pull = 0, low = 10, reach = 100, k = 1 }) {
if (k <= 0) return;
for (const q of ps.list) {
if (q.delay > 0 || !LIFTS.has(q.k) || q.y < top) continue;
const dx = q.x - x, ax = Math.abs(dx), u = ax / w;
if (u < 1) {
const f = (1 - u * u) * k;
q.vy -= up * f * dt;
q.vx -= dx * squeeze * f * dt;
}
if (pull && q.y > -low && ax > w * 0.4 && ax < reach) q.vx -= Math.sign(dx) * pull * k * (1 - ax / reach) * dt;
}
}
/** Drop particles that leave the box (local px), so nothing is drawn past the canvas. */
function cull(ps, x0, y0, x1, y1) {
const L = ps.list;
for (let i = L.length - 1; i >= 0; i--) {
const q = L[i];
if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1) L.splice(i, 1);
}
}
const SOFT = new Set([P.SMOKE, P.DUST, P.VAPOUR]);
/**
* Soft particles (smoke, dust, vapour) fade out over w px as they near the sides x0, x1 and go before they reach
* them; y1, a bottom edge, gets a thin w of 6 (keep things off it by design).
*/
function fadeEdges(ps, x0, x1, w = 30, y1 = Infinity) {
const L = ps.list;
for (let i = L.length - 1; i >= 0; i--) {
const q = L[i];
if (!SOFT.has(q.k)) continue;
const r = q.size * 1.65, e = Math.min((Math.min(q.x - x0, x1 - q.x) - r) / w, (y1 - q.y - r) / 6);
if (e <= 0) L.splice(i, 1);
else if (e < 1) q.life = Math.min(q.life, q.max * 0.42 * e);
}
}
/** A soft pool of light, an ellipse rx by ry at (x, y): light falling on the floor (keep ry small, it's perspective). */
function pool(p, x, y, rx, ry, c, k) {
if (k <= 0.004 || rx < 1 || ry < 0.5) return;
p.shade(x - rx, y - ry, x + rx, y + ry, (px, py, out) => {
const dx = (px - x) / rx, dy = (py - y) / ry, d = dx * dx + dy * dy;
if (d >= 1) return;
const f = 1 - Math.sqrt(d);
out.l = c;
out.k = f * f * k;
});
}
/** A translucent ellipse (blended, never dithered): c and a may be functions of d (0 centre .. 1 rim). */
function haze(p, x, y, rx, ry, c, a) {
if (rx < 0.5 || ry < 0.5) return;
const fc = typeof c === "function", fa = typeof a === "function";
p.each(x - rx, y - ry, x + rx, y + ry, (lx, ly, sx, sy) => {
const dx = (lx - x) / rx, dy = (ly - y) / ry, d2 = dx * dx + dy * dy;
if (d2 > 1) return;
const d = Math.sqrt(d2);
p.blendPx(sx, sy, fc ? c(d) : c, fa ? a(d) : a);
});
}
/** Heat for a scorch, from a fire ramp (bright to dark) down to cinders. */
const heatRamp = (FR) => [...FR.slice(0, 8), mix(FR[8], SOOT, 0.3), mix(FR[8], SOOT, 0.65)];
/**
* The floor under a blast: a burn that spreads out in a blink, glows white-hot and cools through the heat ramp
* HR to soot over `cool` seconds; a few cracks hold their glow twice as long. rows deep, fade 0..1.
*/
function scorch(p, HR, t, rx0, cool, fade, rows = 3) {
if (fade <= 0) return;
const rx = rx0 * Math.min(1, t / 0.08), ry = rows + 1.5, n = HR.length;
for (let y = 0; y < rows; y++)
for (let x = Math.floor(-rx); x <= Math.ceil(rx); x++) {
const dx = (x + 0.5) / rx, dy = (y + 0.5) / ry, d = Math.sqrt(dx * dx + dy * dy);
if (d > 1) continue;
const k = rand(x * 31 + y, 3), T = Math.pow(clamp(1 - t / cool), 1.4) * (1.25 - d) - k * 0.35;
const crack = k > 0.88 && d < 0.85 ? Math.pow(clamp(1 - t / (cool * 2)), 1.2) * (1.15 - d) * 0.8 : 0, H = Math.max(T, crack);
if (H > 0.06) {
const c = HR[Math.min(n - 1, Math.floor((1 - Math.min(1, H)) * (n - 1)))];
p.dot(x, y, c, fade);
if ((x & 3) === 0 || crack > T) p.glow(x + 0.5, y, 6, c, 0.18 * H * fade);
} else p.dot(x, y, d < 0.5 ? SOOT : SOOT2, (d < 0.95 - k * 0.3 ? 1 : 1 - d) * fade);
}
}
/**
* A rock (a Bits CHUNK): a lit side, a shaded side and an outline, turning as it spins. b.heat (0..1) makes
* it molten: its heart and shaded side glow through the fire ramp FR and it gives off light, cooling to stone.
*/
function rock(p, b, st, FR) {
const r = 0.6 + b.s * 0.75, fade = Math.min(1, b.life / 0.5), lx = Math.cos(b.a) * r * 0.4, ly = Math.sin(b.a) * r * 0.4, heat = b.heat ?? 0;
p.shade(b.x - r - 1, b.y - r - 1, b.x + r + 1, b.y + r + 1, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx * 1.15, dy);
if (d > r + 0.9) return;
out.a = fade;
if (d > r) return OUTLINE;
const lit = dx * lx + dy * ly;
if (heat > 0.08) {
const g = heat * (1.1 - d / (r + 0.5)) + (lit > 0.3 ? heat * 0.45 : 0);
if (g > 0.5) return FR[g > 1 ? 1 : g > 0.8 ? 2 : g > 0.62 ? 3 : 4];
if (g > 0.32) return FR[5];
}
return lit < -0.4 ? st.light : lit > 0.6 ? st.shade : st.body;
});
if (heat > 0.05) p.glow(b.x, b.y, r * 2 + 3, FR[3], 0.32 * heat * fade);
}
/**
* Light hugging the upper half of a circle of radius R at (x, y) (a dome's shock), falling off over width w.
* box [x0, y0, x1, y1] (local) keeps it inside a canvas.
*/
function glowDome(p, x, y, R, w, c, k, box = [-Infinity, -Infinity, Infinity, Infinity]) {
if (k <= 0.004 || w < 1) return;
p.shade(Math.max(box[0], x - R - w), Math.max(box[1], y - R - w), Math.min(box[2], x + R + w), Math.min(box[3], y + 0.5), (px, py, out) => {
const d = Math.abs(Math.hypot(px - x, py - y) - R) / w;
if (d >= 1) return;
out.l = c;
out.k = (1 - d) * (1 - d) * k;
});
}
/**
* A burning thing's trail: pts [{ x, y, t }] (oldest first) at time t, drawn as a ribbon that is fire near the
* head (fire ramp FR) and swells into thin smoke behind (smoke ramp SM, light to dark) over life seconds.
*/
function trail(p, pts, t, FR, SM, life = 0.5, w = 1, heat = 1) {
let lx = NaN, ly = NaN;
for (let i = pts.length - 1; i >= 0; i--) {
const q = pts[i], age = (t - q.t) / life;
if (age >= 1) break;
if (Math.hypot(q.x - lx, q.y - ly) < 1.6) continue;
lx = q.x;
ly = q.y;
const r = w * (0.7 + age * 2.6);
if (age < 0.12 * heat) p.circle(q.x, q.y - age * 6, r * 0.8, FR[age < 0.05 ? 3 : 5]);
else p.disc(q.x, q.y - age * 6, r, SM[Math.min(SM.length - 1, 1 + Math.floor(age * 3))], 0.55 * (1 - age));
}
}
/**
* Draw a particle system's GRIT as dirt in flight: fast bits stretch into short streaks (a darker tail, the bit at
* the head), slow ones are the usual 1 or 2 px chips. The rest of the system draws as usual. layer as in draw.
*/
function drawDirt(p, ps, layer) {
const all = ps.list, grit = [], rest = [];
for (const q of all) (q.k === P.GRIT ? grit : rest).push(q);
ps.list = rest;
ps.draw(p, layer);
ps.list = all;
if (layer === "back") return;
for (const q of grit) {
if (q.delay > 0) continue;
const k = q.life / q.max, sp = Math.hypot(q.vx, q.vy);
if (k < 0.25 && k * 4 < 0.5) continue;
if (sp > 140) {
const L = Math.min(5, sp * 0.012), ux = q.vx / sp, uy = q.vy / sp;
p.line(q.x - ux * L, q.y - uy * L, q.x, q.y, (u) => (u < 0.5 ? scale(q.col, 0.7) : q.col));
} else {
p.px(q.x, q.y, q.col);
if (q.size >= 2) p.px(q.x + 1, q.y, q.col), p.px(q.x, q.y + 1, scale(q.col, 0.8)), p.px(q.x + 1, q.y + 1, scale(q.col, 0.7));
}
}
}
/**
* A crater in the floor at x: a dark pit (an ellipse in perspective) with its far wall lit, dirt heaped in a lip on
* either side, and loose earth scattered round it. E: an earth ramp (dark to bright, 5+ steps); r: half-width;
* k: 0..1 how far it has opened; a: alpha (fade it out).
*/
function crater(p, E, x, r, k, a = 1) {
if (k <= 0 || a <= 0) return;
const n = E.length, rx = r * k, ry = Math.max(1.5, r * 0.17 * k);
for (let py = -1; py <= Math.ceil(ry) + 1; py++)
for (let px = Math.floor(-rx - 1); px <= Math.ceil(rx + 1); px++) {
const dx = (px + 0.5) / rx, dy = (py + 0.5 - ry * 0.35) / ry, d = Math.sqrt(dx * dx + dy * dy);
if (d > 1.08) continue;
const c = d > 0.92 ? (dy < 0 ? E[n - 2] : E[2]) : dy < -0.2 ? E[0] : dy < 0.35 ? E[1] : E[2];
p.dot(x + px, py, c, a);
}
for (const s of [-1, 1])
for (let i = 0; i < 9; i++) {
const u = i / 8, h = Math.round(Math.sin(Math.PI * u) * 2.2 * k + (rand(i, s > 0 ? 3 : 4) < 0.4 ? 1 : 0) * k);
const hx = x + s * (rx * 0.82 + u * r * 0.55);
for (let j = 0; j <= h; j++) p.dot(hx, -j, j === h ? E[n - 2] : j === h - 1 ? E[3] : E[2], a);
}
for (let i = 0; i < 26; i++) {
const s = rand(i, 7) < 0.5 ? -1 : 1, d = rx * (1.05 + rand(i, 8) * 1.4), y = Math.round(rand(i, 9) * 3) - 1;
if (rand(i, 10) < k) p.dot(x + s * d, y, rand(i, 11) < 0.5 ? E[3] : E[2], a);
}
}
/** A hemisphere of white-hot air on the floor at x, radius r: an orange rim, a hot body, a white core; k 1 → 0 as it dies. */
function dome(p, F, x, r, k) {
const e = 1.4 / r;
p.shade(x - r - 1.5, -r - 1.5, x + r + 1.5, 0.5, (px, py) => {
const d = Math.hypot(px - x, py) / r;
if (d > 1 + e) return;
return d > 1 ? F[2] : d > 0.8 ? (k > 0.45 ? F[6] : F[5]) : d > 0.5 ? (k > 0.45 ? WHITE : F[6]) : k > 0.2 ? WHITE : F[6];
});
}
/**
* A lobe of a billowing cloud, shaded like a ball. The sky lights it from the top left through the smoke ramp SM
* (light to dark); fire (0..1) burns in its heart in the fire ramp FR (bright to dark), shrinking toward the
* middle as it cools, with a darker band and a dark orange-red seam at its edge so a mass of burning lobes reads
* apart; glow (0..1) lights its underside from below in fire colors. a: opacity (smoke edges stay soft); z: -1 far
* .. 1 near (the far side sits a step darker); dark shifts the smoke down the ramp. style 1 cel-shades the smoke:
* a lit crescent on top, a mid tone, a dark underside the fire tints while it's hot.
*/
function lobe(p, x, y, r, FR, SM, fire, glow, a, z = 0, dark = 0, style = 0) {
if (r < 0.7 || a <= 0.01) return;
const n = FR.length, m = SM.length, back = z < -0.35 ? 1 : 0, rim = 1 - Math.min(0.35, 1.6 / r), seam = 1 - Math.min(0.3, 1.3 / r);
const D = (i) => SM[Math.min(m - 1, i + back + dark)], soft = 0.55 + 0.4 * (1 - Math.min(1, a));
const px = (lx, ly, sx, sy) => {
const dx = (lx - x) / r, dy = (ly - y) / r, d2 = dx * dx + dy * dy;
if (d2 > 1) return;
const d = Math.sqrt(d2), nz = Math.sqrt(1 - d2), sky = -0.5 * dx - 0.66 * dy + 0.56 * nz;
const v = fire * (1.32 - 0.78 * d) + 0.14 * sky * fire;
let c, k = 0, solid = false;
if (v > 0.44) {
let i = Math.min(n - 3, Math.max(0, Math.floor((1.3 - v) * (n - 1) * 0.78)));
if (d > seam) i = Math.min(6, Math.max(4, i + 2));
else if (d > seam - 0.22) i = Math.min(n - 3, i + 1);
c = FR[i];
k = 0.05 * fire;
solid = true;
} else if (style) {
const lam = -0.42 * dx - 0.78 * dy + 0.46 * nz;
if (lam > 0.66 && d > 0.4) c = D(0);
else if (lam > 0.16) c = D(1);
else if (lam > -0.3) c = D(2);
else {
c = D(lam < -0.64 ? 4 : 3);
const g = glow * (0.6 + 0.4 * dy);
if (g > 0.55) (c = FR[g > 0.8 ? 5 : 6]), (k = 0.08 * g);
else if (g > 0.34) c = mix(c, FR[6], 0.6);
else if (g > 0.16) c = mix(c, FR[7], 0.45);
}
} else {
const g = glow * (0.82 * dy + 0.3 * nz);
if (g > 0.45) (c = FR[g > 0.66 ? 4 : 5]), (k = 0.1 * glow);
else if (g > 0.3) c = FR[6];
else if (g > 0.2) c = FR[7];
else {
const s = sky * 0.5 + 0.5;
c = D(s > 0.8 ? 0 : s > 0.62 ? 1 : s > 0.42 ? 2 : s > 0.22 ? 3 : 4);
}
}
p.blendPx(sx, sy, c, solid || d <= rim ? a : a * soft);
if (k > 0) p.add(sx, sy, c, k);
};
if (p.sn !== 0 || p.cs !== 1) return p.each(x - r, y - r, x + r, y + r, px);
const ax = p.tx + (x - r) * p.fx, bx = p.tx + (x + r) * p.fx;
const sx0 = Math.max(p.ox, Math.floor(Math.min(ax, bx))), sx1 = Math.min(p.ox + p.w - 1, Math.ceil(Math.max(ax, bx)));
const sy0 = Math.max(p.oy, Math.floor(p.ty + y - r)), sy1 = Math.min(p.oy + p.h - 1, Math.ceil(p.ty + y + r));
for (let sy = sy0; sy <= sy1; sy++) {
const ly = sy + 0.5 - p.ty, q = (ly - y) / r;
if (q * q >= 1) continue;
const hw = r * Math.sqrt(1 - q * q), cx = p.tx + x * p.fx;
for (let sx = Math.max(sx0, Math.floor(cx - hw - 0.5)), e = Math.min(sx1, Math.ceil(cx + hw)); sx <= e; sx++) px((sx + 0.5 - p.tx) * p.fx, ly, sx, sy);
}
}
/**
* A rolling fireball. n lobes ride a vortex ring that climbs (rise px, slowing with time constant tau, then
* drifting up at drift px/s), swells (tube and ring radii grow with time constant grow) and rolls (up through
* the middle, out over the top, down the outside, back in underneath), while it cools from white-hot fire
* into smoke that glows from inside, then thins away. Seen from a little below: the near side sits lower.
* update(dt); draw(p, FR (fire ramp, bright to dark), SM (smoke ramp, light to dark), { mid }) (mid() is drawn
* between the far and near lobes: a stem going up into it); shape() its centre and radii; hot() how hot its heart
* still is; ember() how strongly its inside still glows. Options for a nuclear cap: style 1 (cel-shaded lobes),
* inner (a glow that lingers inside and draws back to the middle as it cools), hollow (the underside sits a step
* darker), fray [t0, rate, t1] with onFray(x, y, r, ux, uy) (the rim sheds small puffs late on).
*/
class Plume {
constructor(R, o = {}) {
this.o = o = {
x: 0, y: -20, rise: 100, tau: 1.2, drift: 4, tube: [8, 20], ring: [1, 18], grow: 0.9, n: 40, size: [5, 10], swell: 0.5,
spin: 2.4, spinTau: 1.6, heat: 1.15, cool: 0.45, under: 0.5, tilt: 0.2, squash: 0.7, fade: [4, 6], glow: 1, spread: 10,
style: 0, inner: false, hollow: false, fray: null, ...o,
};
this.R = R;
this.t = 0;
this.roll = 0;
this.onFray = null;
this.lobes = Array.from({ length: o.n }, (_, i) => ({
th: TAU * ((i * 0.618034 + R.range(-0.08, 0.08)) % 1), ph: (TAU * (i + R.range(-0.35, 0.35))) / o.n,
j: R.range(-0.55, 0.12), s: R.range(o.size[0], o.size[1]), h: R.range(-0.22, 0.08), dx: R.range(-1, 1), dy: R.range(-1, 0.4),
f: R.range(-0.9, 0.5), gv: R.range(0.55, 1.15),
}));
}
shape(t = this.t) {
const o = this.o, u = Math.max(0, t), g = 1 - Math.exp(-u / o.grow);
return { x: o.x, y: o.y - o.rise * (1 - Math.exp(-u / o.tau)) - o.drift * u, tube: o.tube[0] + (o.tube[1] - o.tube[0]) * g, ring: o.ring[0] + (o.ring[1] - o.ring[0]) * g, g };
}
hot(t = this.t) {
return clamp(this.o.heat - this.o.cool * t + 0.3);
}
/** How strongly the inside still glows (0..1), lingering well after the fire has gone. */
ember(t = this.t) {
return clamp((this.o.heat - this.o.cool * t + 1) / 1.1);
}
lobesAt(t) {
const o = this.o, S = this.shape(t), base = o.heat - o.cool * t, span = S.ring + S.tube || 1, list = [];
for (const q of this.lobes) {
const fade = 1 - smooth(o.fade[0] + q.f, o.fade[1] + q.f * 0.5, t), loose = Math.pow(smooth(o.fade[0] - 1.8 + q.f, o.fade[1], t), 1.5) * o.spread;
if (fade <= 0) continue;
const th = q.th - this.roll, rt = S.tube * (1 + q.j), rho = S.ring + rt * Math.cos(th), up = Math.sin(th);
const X = rho * Math.cos(q.ph), Z = rho * Math.sin(q.ph);
const heat = base + q.h - 0.18 * Math.max(0, Math.cos(th)) * clamp(t * 2) + o.under * Math.max(0, -up) * clamp(base + 0.6);
const r = q.s * (0.5 + 0.5 * S.g) * (1 + o.swell * clamp(1 - heat)) * (1 + 0.35 * (1 - fade));
list.push({ x: S.x + X + q.dx * loose, y: S.y - rt * up * o.squash + Z * o.tilt + q.dy * loose, z: Z / span, up, out: Math.cos(th), heat, q, fade, r, d: Math.hypot(X, Z) / span, c: 1 - Math.min(1, Math.abs(X) / span) });
}
return list.sort((a, b) => a.z - b.z);
}
update(dt) {
const o = this.o;
this.t += dt;
this.roll += o.spin * (0.12 + 0.88 * Math.exp(-this.t / o.spinTau)) * dt;
if (o.fray && this.onFray && this.t > o.fray[0] && this.t < (o.fray[2] ?? Infinity)) {
const S = this.shape(), k = o.fray[1] * dt * smooth(o.fray[0], o.fray[0] + 1, this.t);
for (const e of this.lobesAt(this.t)) {
if (e.out < 0.2 || !this.R.chance(k * e.fade)) continue;
const ux = e.x - S.x, uy = e.y - S.y, l = Math.hypot(ux, uy) || 1;
this.onFray(e.x + (ux / l) * e.r * 0.6, e.y + (uy / l) * e.r * 0.6, e.r, ux / l, uy / l);
}
}
}
draw(p, FR, SM, { mid } = {}) {
const o = this.o, t = this.t;
if (t >= o.fade[1] + 0.5) return;
const S = this.shape(t), base = o.heat - o.cool * t, span = S.ring + S.tube || 1, list = this.lobesAt(t), age = clamp(t / o.fade[1]);
const E = this.ember(t), reach = 0.3 + 1.15 * E;
let drawn = false;
for (const e of list) {
if (!drawn && e.z >= 0 && mid) (drawn = true), mid();
const h = e.heat, fade = e.fade, fire = clamp((h - 0.2) / 0.75);
const glow = o.inner
? E * clamp((reach - e.d) / 0.45) * (0.45 + 0.55 * Math.max(0, -e.up)) * e.q.gv * o.glow
: clamp((base + 0.45) / 0.85) * o.glow * (0.4 + 0.35 * Math.max(0, -e.up) + 0.4 * e.c) * e.q.gv;
lobe(p, e.x, e.y, e.r, FR, SM, fire, glow, fade * (0.82 + 0.18 * fire), e.z, (age > 0.72 ? 1 : 0) + (o.hollow && e.up < -0.35 ? 1 : 0), o.style);
if (fire > 0.25) p.glow(e.x, e.y, e.r * 1.25 + 2, FR[2], 0.07 * fire);
}
if (!drawn && mid) mid();
const hot = this.hot(t);
if (hot > 0) p.glow(S.x, S.y, span * 1.8 + 14, FR[3], 0.32 * hot * o.glow);
if (o.inner && E > 0.05) p.glow(S.x, S.y + S.tube * 0.3, span * (0.5 + 0.7 * E) + 8, FR[4], 0.22 * E * E);
}
}
/**
* A rising column: lobes boil up a stem from the floor into whatever sits on top, wide at the foot, swaying,
* cooling from fire to smoke and dust. update(dt, top, feed): top is the y the stem rises to, feed 0..1 how
* strongly it's still being fed (new lobes stop when it's 0, and the stem breaks up from the bottom).
* draw(p, FR, SM, fire (0..1 heat at the foot), glow (0..1 under-light)).
*/
class Column {
constructor(R, o = {}) {
this.R = R;
this.o = o = { w: 7, foot: 16, speed: 70, size: [5, 8], n: 18, sway: 2.5, fade: 0.5, style: 0, ...o };
this.t = 0;
this.lobes = [];
this.acc = 0;
}
spawn(y) {
const R = this.R, o = this.o;
this.lobes.push({ y, x: R.range(-1, 1), s: R.range(o.size[0], o.size[1]), ph: R.range(0, TAU), a: 0, v: R.range(0.8, 1.2) });
}
update(dt, top, feed) {
const o = this.o, L = Math.max(10, -top);
this.t += dt;
if (feed > 0) for (this.acc += dt * feed * o.n * (o.speed / L); this.acc > 1; this.acc--) this.spawn(-1);
for (let i = this.lobes.length - 1; i >= 0; i--) {
const b = this.lobes[i], u = clamp(-b.y / L);
b.y -= o.speed * b.v * (0.45 + 0.55 * Math.min(1, -b.y / 24)) * dt;
b.a = Math.min(1, b.a + dt * 4);
if (b.y < top || (feed <= 0 && (b.a -= dt * (2 - u)) <= 0)) this.lobes.splice(i, 1);
}
}
draw(p, top, FR, SM, fire, glow) {
const o = this.o, L = Math.max(10, -top);
const list = [...this.lobes].sort((a, b) => a.y - b.y);
for (const b of list) {
const u = clamp(-b.y / L), foot = Math.pow(1 - u, 4), w = o.w + o.foot * foot;
const x = b.x * w * 0.45 + Math.sin(this.t * 1.7 + b.ph + u * 3) * o.sway * u;
const r = b.s * (0.75 + 0.5 * foot + 0.35 * u) * Math.min(1, b.a * 1.5);
const end = 1 - smooth(0.85, 1, u);
lobe(p, x, b.y - r * 0.3 * foot, r, FR, SM, clamp(fire * (1.1 - u * 0.9)), glow * smooth(0.55, 1, u), Math.min(1, b.a) * end * 0.9, 0, u > 0.5 ? 0 : 1, o.style);
}
}
}
return {OUTLINE,stone,fireRamp,fireBall,drawPs,draft,cull,fadeEdges,pool,haze,heatRamp,scorch,rock,glowDome,trail,drawDirt,crater,dome,lobe,Plume,Column,SOOT,SOOT2};
})();
const _lib_melee__lib_js=(function(){
const {P,clamp,smooth,ease,hex,mix,scale,rgb,WHITE,TAU}=CORE;
/**
* A swing: a circle of radius R around (cx, cy), squashed to sy across its plane (1 stands up facing us, 0.16
* lies on the floor) and turned by rot, swept from angle a0 in direction dir (+1 turns clockwise on screen).
* k lifts the band into a shallow cone: a point dr inside the rim sits k * dr higher, so a level ring shows its
* near half broad and its far half thin, like a blade angled down from the hilt (keep k below sy).
* Positions along it are u, radians from a0 in the swing's direction.
*/
const swing = (o) => ({ cx: 0, cy: 0, R: 30, sy: 1, rot: 0, a0: 0, dir: 1, k: 0, ...o });
/** A swing on radius R whose arc passes through (x, y) heading along angle th, that point `at` of the way along span. */
function through(x, y, th, dir, R, span, at = 0.55, extra = {}) {
const a = th - (dir * Math.PI) / 2;
return swing({ cx: x - Math.cos(a) * R, cy: y - Math.sin(a) * R, R, sy: 1, rot: 0, a0: a - dir * span * at, dir, span, ...extra });
}
/** The screen point at plane radius r, u radians along the swing. */
function onSwing(s, r, u) {
const a = s.a0 + s.dir * u, lx = Math.cos(a) * r, ly = Math.sin(a) * r * s.sy - s.k * (s.R - r), c = Math.cos(s.rot), n = Math.sin(s.rot);
return [s.cx + lx * c - ly * n, s.cy + lx * n + ly * c];
}
/** The on-screen unit direction the swing travels at u, and the in-plane angle there (sin < 0 is the far half). */
function travel(s, u) {
const [x0, y0] = onSwing(s, s.R, u), [x1, y1] = onSwing(s, s.R, u + 0.01), l = Math.hypot(x1 - x0, y1 - y0) || 1;
return { x: x0, y: y0, dx: (x1 - x0) / l, dy: (y1 - y0) / l, a: s.a0 + s.dir * u };
}
/** The plane radius and angle under a screen point (inverts onSwing, cone included). */
function plane(s, x, y) {
const c = Math.cos(s.rot), n = Math.sin(s.rot), dx = x - s.cx, dy = y - s.cy, lx = dx * c + dy * n, ly = -dx * n + dy * c;
if (!s.k) return [Math.hypot(lx, ly / s.sy), Math.atan2(ly / s.sy, lx)];
const m = ly + s.k * s.R, A = s.sy * s.sy - s.k * s.k, B = 2 * m * s.k, Cc = lx * lx * s.sy * s.sy + m * m;
const r = (-B + Math.sqrt(B * B + 4 * A * Cc)) / (2 * A);
return [r, Math.atan2((m - s.k * r) / s.sy, lx)];
}
/**
* Shade a swing's band from u0 to u1 (u1 - u0 at most a full turn), plane radius R + pad down to R - wMax - 1.
* fn(u, r, out, a) shades each pixel: u along the swing, r its plane radius, a the in-plane angle. half: 0 the
* whole band, -1 only the far half (behind a character), 1 only the near half.
*/
function smear(p, s, u0, u1, wMax, fn, half = 0, pad = 1) {
if (u1 - u0 < 0.005) return;
const c = Math.cos(s.rot), n = Math.sin(s.rot), A = s.R + pad + 1, Bn = A * s.sy + s.k * (wMax + 2);
const hx = Math.hypot(A * c, Bn * n) + 1, hy = Math.hypot(A * n, Bn * c) + 1, rIn = s.R - wMax - 1;
const over = Math.abs(n) * A + s.k * (wMax + 2) + 2, y0 = half > 0 ? s.cy - over : s.cy - hy, y1 = half < 0 ? s.cy + over : s.cy + hy;
p.shade(s.cx - hx, y0, s.cx + hx, y1, (x, y, out) => {
const [r, a] = plane(s, x, y);
if (r > s.R + pad || r < rIn) return;
if (half && (Math.sin(a) < 0 ? -1 : 1) !== half) return;
let u = (s.dir * (a - s.a0)) % TAU;
if (u < 0) u += TAU;
while (u < u0) u += TAU;
if (u > u1) return;
return fn(u, r, out, a);
});
}
/** Dots along a swing at plane radius r from u0 to u1, every `step` px, alpha a(u) (dithered into a dotted trace). */
function trace(p, s, r, u0, u1, c, a, half = 0, step = 0.6) {
const du = step / Math.max(4, r);
for (let u = u0; u <= u1; u += du) {
const g = s.a0 + s.dir * u;
if (half && (Math.sin(g) < 0 ? -1 : 1) !== half) continue;
const [x, y] = onSwing(s, r, u), k = typeof a === "function" ? a(u) : a;
if (k > 0) p.dot(x, y, typeof c === "function" ? c(u) : c, k);
}
}
/** Glow riding a swing from u0 to u1 (light along the arc). */
function glowAlong(p, s, r, u0, u1, rad, c, k, half = 0, step = 0.35) {
for (let u = u0; u <= u1; u += step) {
const g = s.a0 + s.dir * u;
if (half && (Math.sin(g) < 0 ? -1 : 1) !== half) continue;
const [x, y] = onSwing(s, r, u), kk = typeof k === "function" ? k(u) : k;
if (kk > 0.004) p.glow(x, y, rad, c, kk);
}
}
/**
* A slash crescent along swing s (Sprite Fusion's recipe): the edge whips out over s.span radians in s.sweep s,
* holds, then the tail follows over s.trail, thinning and cooling down s.ramp (dark to bright); a dotted trace
* lingers where it passed. s: a swing plus { span, W, t0, sweep, hold, trail, ramp, hot (0..1 flashes it white),
* lens (thickest in the middle, not just behind the edge) }.
*/
function slash(p, s, t, half = 0) {
const u = t - s.t0;
if (u < 0) return;
const R = s.ramp, n = R.length, life = s.sweep + s.hold + s.trail, hot = s.hot ?? 0;
const head = ease.outExpo(clamp(u / s.sweep)), tail = smooth(s.sweep + s.hold, life, u), age = clamp(u / life);
const U = s.span * head, T = s.span * tail, W = s.W * (1 - tail * 0.55);
if (tail < 1 && U - T > 0.01) {
smear(p, s, T, U, W, (uu, r, out) => {
const v = (uu - T) / (U - T), w = W * Math.pow(Math.sin(Math.PI * Math.pow(v, s.lens ? 1 : 2.2)), s.lens ? 0.75 : 0.6);
if (w < 0.35) return;
const q = (s.R - r) / w;
if (q < 0 || q > 1) return;
const ci = (q < 0.22 && age < 0.5) || q < hot * 0.7 ? 0 : Math.round(q * (n - 1) * 0.75 + age * 2.4 - v * 0.8 + 0.4 - hot * 3);
out.c = R[n - 1 - clamp(ci, 0, n - 1)];
out.a = Math.min(1, v / (s.lens ? 0.1 : 0.4));
}, half);
glowAlong(p, s, s.R - W * 0.4, T, U, 5 + W, R[n - 3], (uu) => (0.22 + hot * 0.3) * (1 - age) * ((uu - T) / (U - T)), half, 0.3);
}
const th = 0.7 * (1 - clamp((u - s.sweep - s.hold) / (s.trail + 0.2)));
if (tail > 0.02 && th > 0) trace(p, s, s.R - 0.5, 0, T, R[2], (uu) => th * (0.4 + 0.6 * uu / s.span), half);
}
/** Where a slash's edge ends up, and which way it's travelling there. */
const slashEnd = (s) => travel({ ...s, R: s.R - s.W * 0.3 }, s.span);
/** Shavings flung off a slash's edge, outward from its circle (Sprite Fusion's slash). */
function shavings(ps, R, s, n, colors, from = 0.3) {
for (let i = 0; i < n; i++) {
const [x, y] = onSwing(s, s.R, s.span * R.range(from, 1)), ox = x - s.cx, oy = y - s.cy, l = Math.hypot(ox, oy) || 1, sp = R.range(30, 100);
ps.spawn(P.MOTE, x, y, (ox / l) * sp, Math.min(25, (oy / l) * sp) - 10, R.range(0.25, 0.55), R.pick(colors), 0.6);
}
}
/** Stone shades for rocks, grit and dust from one body color (as Sprite Fusion's explosion does). */
function stone(c) {
c = hex(c);
return { light: mix(scale(c, 1.35), WHITE, 0.08), body: c, shade: scale(c, 0.64), dust: mix(scale(c, 1.2), rgb(150, 140, 150), 0.3), dark: scale(c, 0.42) };
}
const OUTLINE = hex("#1a1422");
/** A tumbling rock (a Bits CHUNK): a lit side, a shaded side, an outline, fading at the end of its life. */
function rock(p, b, st) {
const r = 0.6 + b.s * 0.75, fade = Math.min(1, b.life / 0.5), lx = Math.cos(b.a) * r * 0.4, ly = Math.sin(b.a) * r * 0.4;
p.shade(b.x - r - 1, b.y - r - 1, b.x + r + 1, b.y + r + 1, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx * 1.15, dy);
if (d > r + 0.9) return;
const lit = dx * lx + dy * ly;
out.c = d > r ? OUTLINE : lit < -0.4 ? st.light : lit > 0.6 ? st.shade : st.body;
out.a = fade;
});
}
/**
* Jagged cracks splitting the floor from x0: each runs out along the floor's edge and zig-zags down into its
* face (y from 0 to about depth), with short forks. n cracks alternate sides (bias > 0 sends more forward).
* Returns [{ pts, at (0..1 how far out it starts), fork }]. Built once from an Rng.
*/
function cracks(R, x0, n, reach, depth = 7, bias = 0.3) {
const out = [];
for (let i = 0; i < n; i++) {
const side = R.chance(0.5 + bias * 0.5) ? 1 : -1, L = reach * R.range(0.45, 1) * (i < 2 ? 1 : 0.7), pts = [[x0 + side * R.range(0, 1.5), 0]];
let x = pts[0][0], y = 0;
while (Math.abs(x - x0) < L && y < depth) {
x += side * R.range(1.5, 3.5);
y = Math.min(depth, Math.max(0, y + R.range(-0.6, 1.6) * (Math.abs(x - x0) > 3 ? 1 : 0.3)));
pts.push([Math.round(x), Math.round(y)]);
if (R.chance(0.18) && pts.length > 3 && y < depth - 2) {
const f = [[Math.round(x), Math.round(y)]];
let fx = x, fy = y;
for (let j = R.int(1, 3); j > 0; j--) (fx += side * R.range(1, 3)), (fy += R.range(0.8, 2)), f.push([Math.round(fx), Math.round(Math.min(depth + 1, fy))]);
out.push({ pts: f, at: Math.abs(x - x0) / reach, fork: true });
}
}
out.push({ pts, at: 0, fork: false });
}
return out;
}
/**
* An impact star (after Sprite Fusion's impact): tapered spikes [{ a, len, w }] around (x, y), drawn in three
* passes (rim, body, core) with a hot disc in the middle. sc stretches, th thins.
*/
function star(p, x, y, spikes, sc, th, core, body, inner, rim) {
for (const pass of [0, 1, 2])
for (const s of spikes) {
const c = Math.cos(s.a), sn = Math.sin(s.a), L = s.len * sc;
for (let d = 0; d <= L; d += 0.5) {
const hw0 = s.w * th * (1 - d / L) * Math.min(1, 0.5 + d / 3), hw = pass === 0 ? hw0 + 0.8 : pass === 1 ? hw0 : hw0 * 0.45;
if (pass === 2 && d > L * 0.55) break;
for (let o = -hw; o <= hw; o += 0.5) p.px(x + c * d - sn * o, y + sn * d + c * o, pass === 0 ? rim : pass === 1 ? (d < L * 0.35 ? inner : body) : core);
}
}
const r = 2.4 * sc * Math.sqrt(th);
p.circle(x, y, r + 0.8, inner);
p.circle(x, y, r, core);
}
/** A thin arc flying out from (x, y): a sliver at radius r around angle a, arc radians long, dithered by k. */
function sliver(p, x, y, a, r, arc, c, k) {
const n = Math.ceil(r * arc * 2.2);
for (let j = 0; j <= n; j++) {
const u = j / n - 0.5, th = a + u * arc, w = 1.4 * (1 - Math.abs(u) * 2);
for (let o = -w * 0.5; o <= w * 0.5 + 0.01; o += 0.5) p.dot(x + Math.cos(th) * (r + o), y + Math.sin(th) * (r + o), c, k);
}
}
/** Part of a polyline: the first `len` px of it. Calls fn(x0, y0, x1, y1, d) for each piece (d: distance along). */
function along(pts, len, fn) {
let d = 0;
for (let i = 1; i < pts.length && d < len; i++) {
const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0), f = Math.min(1, (len - d) / l);
fn(x0, y0, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, d);
d += l;
}
}
return {swing,through,onSwing,travel,plane,smear,trace,glowAlong,slash,slashEnd,shavings,stone,rock,cracks,star,sliver,along};
})();
const _lib_impacts__lib_js=(function(){
const {clamp,rand,TAU,hex,mix,scale,rgb,WHITE}=CORE;
const SOOT = hex("#0d0a12");
const OUTLINE = hex("#1a1422");
const LIGHT = Math.atan2(-1, -1); // light comes from the top left
/** Stone colors from one body color: light, body, shade, dust (lighter and greyer), lip (a lit broken edge). */
function stone(c) {
c = hex(c);
return { light: mix(scale(c, 1.35), WHITE, 0.08), body: c, shade: scale(c, 0.64), dust: mix(scale(c, 1.2), rgb(150, 140, 150), 0.3), lip: mix(scale(c, 1.55), WHITE, 0.12) };
}
/**
* Spikes for a hit star: n of them round the circle, longer towards aim (fwd) and a little behind it (back).
* len and w: [min, max] base length and root half-width; jag scales every other spike (short teeth between).
*/
function spikes(R, n, aim, { len = [7, 10], w = [1.5, 2.1], fwd = 1.8, back = 0.6, jag = 1, jit = 0.18 } = {}) {
return Array.from({ length: n }, (_, i) => {
const a = aim + (i / n) * TAU + R.range(-jit, jit), cb = Math.cos(a - aim);
const L = R.range(len[0], len[1]) * (1 + fwd * Math.pow(Math.max(0, cb), 3) + back * Math.pow(Math.max(0, -cb), 3)) * (i % 2 ? jag : 1);
return { a, len: L, w: R.range(w[0], w[1]) * (i % 2 ? Math.sqrt(jag) : 1) };
});
}
/**
* A hit star: tapered spikes in three passes (a rim, a body that's paler near the root, a hot core) round a
* hot heart. sc stretches the spikes, th thins them, cols [rim, body, inner, core], a dithers it out.
*/
function star(p, x, y, list, sc, th, [rim, body, inner, core], a = 1, heart = 2.4) {
for (let pass = 0; pass < 3; pass++)
for (const s of list) {
const c = Math.cos(s.a), sn = Math.sin(s.a), L = s.len * sc;
for (let d = 0; d <= L; d += 0.5) {
if (pass === 2 && d > L * 0.55) break;
const hw0 = s.w * th * (1 - d / L) * Math.min(1, 0.5 + d / 3);
const hw = pass === 0 ? hw0 + 0.8 : pass === 1 ? hw0 : hw0 * 0.45;
const col = pass === 0 ? rim : pass === 1 ? (d < L * 0.35 ? inner : body) : core;
for (let o = -hw; o <= hw; o += 0.5) p.dot(x + c * d - sn * o, y + sn * d + c * o, col, a);
}
}
const r = heart * sc * Math.sqrt(th);
p.circle(x, y, r + 0.8, inner, a);
p.circle(x, y, r, core, a);
}
/**
* A ring that breaks into arcs: segs [{ a (centre angle), gap (0..1), dr (how fast it flies out), w (thickness
* scale, default 1) }] evenly round the ring. brk 0 draws a whole ring th thick; as brk grows each arc shrinks,
* tapers at both ends into a crescent and drifts out at its own speed. c is the outer edge's color, c2 the
* inner's; sy squashes it onto a plane; nothing is drawn below maxY (a floor).
*/
function brokenRing(p, x, y, r, th, segs, brk, c, c2 = c, k = 1, sy = 1, maxY = Infinity) {
if (r <= 0 || k <= 0) return;
const full = TAU / segs.length;
for (const s of segs) {
const span = full * (1 - s.gap * brk) + 0.02, rr = r * (1 + s.dr * brk), m = Math.max(4, Math.ceil(rr * span * 1.8));
for (let j = 0; j <= m; j++) {
const u = j / m, ang = s.a + (u - 0.5) * span, w = Math.max(0.5, th * (s.w ?? 1) * (1 - brk * Math.pow(Math.abs(2 * u - 1), 1.6)));
const ca = Math.cos(ang), sa = Math.sin(ang);
for (let o = -w / 2; o <= w / 2 + 0.01; o += 0.5) if (y + sa * (rr + o) * sy < maxY) p.dot(x + ca * (rr + o), y + sa * (rr + o) * sy, o > -0.26 ? c : c2, k);
}
}
}
function walk(R, x, y, a, L, { jit = 0.55, steer = 0.45, step = [2, 4], maxY = Infinity, d0 = 0 } = {}) {
const pts = [[x, y, d0]];
let d = 0, cur = a;
while (d < L - 0.01) {
const s = Math.min(L - d, R.range(step[0], step[1]));
cur += R.range(-jit, jit) + (a - cur) * steer;
x += Math.cos(cur) * s;
y = clamp(y + Math.sin(cur) * s, 0.5, maxY);
d += s;
pts.push([x, y, d0 + d]);
}
return pts;
}
/**
* Cracks in the floor face below (0, 0): n jagged lines, alternately left and right, mostly shallow, a few
* diving steeply, some forked. len [min, max], maxY how deep they may go, forks 0..1.
*/
function makeCracks(R, n, { len = [14, 40], dive = 0.85, maxY = 22, forks = 0.5, x0 = [1, 5] } = {}) {
const out = [];
for (let i = 0; i < n; i++) {
const side = i % 2 ? 1 : -1, dip = 0.06 + Math.pow(R.next(), 1.7) * dive, L = R.range(len[0], len[1]) * (1 - (0.5 * dip) / (dive + 0.06));
const a = side > 0 ? dip : Math.PI - dip, pts = walk(R, side * R.range(x0[0], x0[1]), R.range(0.5, 1.5), a, L, { maxY });
const c = { pts, len: L, t0: R.range(0, 0.035), kids: [] };
for (let j = 2; j < pts.length - 1; j++)
if (R.chance(forks * 0.4)) {
const [fx, fy, fd] = pts[j];
c.kids.push(walk(R, fx, fy, a + R.sign() * R.range(0.45, 1), R.range(3, 9) * (1 - (0.5 * j) / pts.length), { maxY, d0: fd, jit: 0.7, step: [1.5, 3] }));
}
out.push(c);
}
return out;
}
/**
* Draw cracks grown to g(c) px of their length. heat(d) 0..1 at distance d along a crack lights it from the
* hot ramp (bright to dark) before it cools to dark; lip is the lit lower edge; k dithers them out.
* Returns nothing; adds a glow along the hot parts.
*/
function drawCracks(p, cracks, g, heat, hot, dark, lip, k = 1) {
if (k <= 0) return;
const col = (d) => {
const h = heat(d);
return h > 0.75 ? hot[0] : h > 0.5 ? hot[1] : h > 0.3 ? hot[2] : h > 0.12 ? hot[3] : dark;
};
for (const c of cracks) {
const G = g(c);
if (G <= 0) continue;
for (const path of [c.pts, ...c.kids]) {
for (let i = 1; i < path.length; i++) {
const [x0, y0, d0] = path[i - 1], [x1, y1, d1] = path[i];
if (d0 >= G) break;
const f = d1 > G ? (G - d0) / (d1 - d0) : 1, ex = x0 + (x1 - x0) * f, ey = y0 + (y1 - y0) * f;
p.line(x0, y0 + 1, ex, ey + 1, lip, (u) => (rand(Math.round(x0 + (ex - x0) * u), Math.round(y0 + (ey - y0) * u), 5) < 0.3 ? k * 0.8 : 0));
p.line(x0, y0, ex, ey, (u) => col(d0 + (d1 - d0) * f * u), k);
const h = heat(d0);
if (h > 0.12) p.glow((x0 + ex) / 2, (y0 + ey) / 2, 4 + h * 4, hot[2], 0.22 * h * k);
}
}
}
}
/**
* A standing crescent shock front on the floor (y = 0): it leans back from a leading edge low at x, dir 1
* racing right ")", -1 left "(". h tall, w thick at its widest (thick where it meets the floor, a point at
* the top); cols [edge, body, back] bright to dark; k dithers it out.
*/
function frontCrescent(p, x, dir, h, w, cols, k = 1) {
if (h < 1 || w < 0.3 || k <= 0) return;
const ry = h * 0.8, cy = -h * 0.2, rx = Math.max(2, h * 0.55);
const x0 = dir > 0 ? x - rx - w - 1 : x - 1, x1 = dir > 0 ? x + 1 : x + rx + w + 1;
p.shade(x0, -h - 1, x1, 0, (px, py, out) => {
if (py > 0) return;
const ey = (py - cy) / ry;
if (ey <= -1 || ey >= 1) return;
const e2 = 1 - ey * ey, edge = rx * Math.sqrt(e2) - rx, wt = w * Math.pow(e2, 0.45), q = (edge - (px - x) * dir) / Math.max(0.5, wt);
if (q < 0 || q > 1) return;
out.c = q < 0.28 ? cols[0] : q < 0.62 ? cols[1] : cols[2];
out.a = k * (ey < -0.8 ? 0.7 : 1) * (q > 0.7 ? 1.25 - q * 0.8 : 1);
});
}
/**
* A soft, lumpy ring of dust round (cx, cy): radius r, w thick (lumps swell it), alpha k, translucent and lit
* on its upper side. sy squashes it onto the floor; brk 0..1 tears it into clumps as it thins; ph varies it;
* nothing is drawn below maxY; half -1 draws only the far half (above cy), 1 only the near half.
*/
function dustRing(p, cx, cy, r, w, k, c, { sy = 1, ph = 0, brk = 0, lit = 0.35, maxY = Infinity, half = 0 } = {}) {
if (k <= 0.01 || r <= 0) return;
const W = w * 1.6, lite = mix(c, WHITE, lit);
for (let y = Math.floor(cy - (r + W) * sy) - 1; y <= Math.min(maxY - 1, Math.ceil(cy + (r + W) * sy) + 1); y++)
for (let x = Math.floor(cx - r - W) - 1; x <= Math.ceil(cx + r + W) + 1; x++) {
const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / sy, d = Math.hypot(dx, dy), g = Math.atan2(dy, dx);
if ((half < 0 && dy >= 0) || (half > 0 && dy < 0)) continue;
const lumpy = 0.6 + 0.3 * Math.sin(5 * g + ph) + 0.18 * Math.sin(11 * g + ph * 2.1) + 0.12 * Math.sin(17 * g + ph * 0.7);
const wt = w * lumpy, off = Math.abs(d - r - w * 0.25 * Math.sin(7 * g + ph));
if (off >= wt) continue;
const tear = brk > 0 ? clamp((0.55 + 0.45 * Math.sin(6 * g + ph * 1.7) - brk) / 0.25) : 1;
const a = k * (1 - Math.pow(off / wt, 2)) * tear;
if (a > 0.01) p.blend(x, y, dy < 0 && d > r - wt * 0.3 ? lite : c, a);
}
}
/** A rock's outline: n vertex radii round its centre. */
const rockShape = (R, n = 6) => Array.from({ length: n }, () => R.range(0.7, 1.12));
/**
* A faceted rock tumbling at angle b.a: every facet shaded by how it faces the light, a lit top face, a dark
* outline, dithering out over its last half second. b: { x, y, a, s (1..3), life, pts }, st: stone().
*/
function rock(p, b, st) {
const r = 0.75 + b.s * 0.8, n = b.pts.length, fade = Math.min(1, b.life / 0.5), ca = Math.cos(b.a), sa = Math.sin(b.a);
p.shade(b.x - r - 2, b.y - r - 2, b.x + r + 2, b.y + r + 2, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, d = Math.hypot(u, v);
let ang = Math.atan2(v, u);
if (ang < 0) ang += TAU;
const f = (ang / TAU) * n, i = Math.floor(f) % n, w = f - Math.floor(f), edge = r * (b.pts[i] * (1 - w) + b.pts[(i + 1) % n] * w);
if (d > edge + 0.85) return;
out.a = fade;
if (d > edge) return OUTLINE;
const lit = Math.cos(((i + 0.5) / n) * TAU + b.a - LIGHT);
if (d < edge * 0.42) return lit > 0.55 ? st.light : st.body;
return lit > 0.35 ? st.light : lit < -0.4 ? st.shade : st.body;
});
}
return {SOOT,OUTLINE,stone,spikes,star,brokenRing,makeCracks,drawCracks,frontCrescent,dustRing,rockShape,rock};
})();
const _lib_scifi__lib_js=(function(){
const {Particles,P,PF,GRAVITY,hex,rand,WHITE,TAU}=CORE;
const SOFT = new Set([P.VAPOUR, P.DUST, P.SMOKE]);
const STEP = 1 / 240;
function move(q, dt, age, ground) {
switch (q.k) {
case P.FIRE:
q.vy -= 95 * dt;
q.vx += Math.sin(age * 17 + q.seed) * 30 * dt;
q.vx -= q.vx * 5 * dt;
q.vy -= q.vy * 3.2 * dt;
break;
case P.GRIT: {
q.vy += GRAVITY * dt;
q.vx -= q.vx * 0.8 * dt;
const g = ground(q.x), ny = q.y + q.vy * dt;
q.x += q.vx * dt;
if (q.vy > 0 && q.y <= g && ny >= g) {
q.y = g - 0.25;
if (q.vy > 130 && rand(q.seed * 1000, q.hops++) < 0.4) (q.vy = -q.vy * 0.25), (q.vx = q.vx * 0.5);
else (q.vx = q.vy = 0), (q.life = Math.min(q.life, 0.5));
} else q.y = ny;
return;
}
case P.SPARK: {
q.vy += GRAVITY * 0.45 * dt;
q.vx -= q.vx * 2.2 * dt;
q.vy -= q.vy * 2.2 * dt;
const g = ground(q.x), ny = q.y + q.vy * dt;
q.x += q.vx * dt;
if (q.vy > 0 && q.y <= g && ny >= g) (q.vy = -q.vy * 0.45), (q.vx *= 0.7), (q.y = g - 0.25);
else q.y = ny;
return;
}
case P.STREAK: (q.vx += q.vx * 3 * dt), (q.vy += q.vy * 3 * dt); break;
case P.FLAKE:
q.vx -= q.vx * 2.2 * dt;
q.vy -= q.vy * 2.2 * dt - 35 * dt;
q.x += Math.sin(age * 2.5 + q.seed) * 7 * dt;
break;
case P.EMBER:
q.vy += (-30 + Math.sin(age * 3 + q.seed) * 20) * dt;
q.vx += Math.cos(age * 2.3 + q.seed) * 45 * dt;
q.vx -= q.vx * 1.6 * dt;
q.vy -= q.vy * 1.6 * dt;
break;
case P.SMOKE: {
const big = q.flag & PF.BIG;
q.vy -= (big ? 23 : 16) * dt;
q.vx += Math.sin(age * 1.3 + q.seed) * 8 * dt;
q.vx -= q.vx * 1.6 * dt;
q.vy -= q.vy * 1.2 * dt;
break;
}
case P.MOTE: q.vx -= q.vx * 0.6 * dt; q.vy -= q.vy * 0.6 * dt; break;
default: {
const drag = SOFT.has(q.k) ? 4 : 1.6;
q.vx -= q.vx * drag * dt;
q.vy -= q.vy * drag * dt + 5 * dt;
}
}
q.x += q.vx * dt;
q.y += q.vy * dt;
}
/**
* Simulated particles for loops. add(born, ...Particles.spawn arguments) once, at build time, for each particle
* born `born` seconds into the period; at(t) returns a Particles holding every particle alive at t, each moved
* there from its birth by the toolkit's physics, ready for draw(p, layer). A particle born late in the period
* carries on into the next one, so the loop has no seam. opts: the Particles options (ground, sparks, haze) and
* box: [x0, y0, x1, y1], outside which particles are dropped (keeps sparks on the canvas).
*/
class Ghosts {
constructor(period, opts = {}) {
this.D = period;
this.ground = opts.ground ?? (() => Infinity);
this.box = opts.box ?? null;
this.ps = new Particles({ ground: this.ground, sparks: opts.sparks, haze: opts.haze });
this.specs = [];
}
add(born, k, x, y, vx, vy, life, col = WHITE, size = 1, flag = 0) {
const n = this.specs.length, D = this.D;
let seed = rand(n, 41) * 100;
if (k === P.STAR) {
const m = Math.ceil((8 * D) / TAU), f = (TAU * m) / D - 8;
if (f < 5) seed = f + 5 * Math.floor(rand(n, 43) * 19);
}
this.specs.push({ born: ((born % D) + D) % D, k, x, y, vx, vy, life, col: col ? hex(col) : 0, size, flag, seed });
}
get count() {
return this.specs.length;
}
/** The state of one particle `age` seconds after its birth, or null if it's gone. */
state(s, age) {
const q = { k: s.k, x: s.x, y: s.y, vx: s.vx, vy: s.vy, life: s.life, max: s.life, col: s.col, size: s.size, seed: s.seed, delay: 0, flag: s.flag, hops: 0 };
let a = 0;
while (a < age - 1e-9) {
const dt = Math.min(STEP, age - a);
move(q, dt, a, this.ground);
a += dt;
q.life -= dt;
if (q.life <= 0) {
if (q.k !== P.FIRE || !(q.flag & PF.SMOKES)) return null;
const big = q.flag & PF.BIG, L = big ? 1.3 + rand(s.seed * 7, 1) : 0.8 + rand(s.seed * 7, 1) * 0.6;
Object.assign(q, { k: P.SMOKE, vx: q.vx * 0.6, vy: q.vy * 0.6 - 6, life: L, max: L, col: 0, size: q.size * (big ? 0.85 : 0.7), flag: big ? PF.BIG : 0 });
}
}
if (this.box) {
const [x0, y0, x1, y1] = this.box;
if (q.x < x0 || q.x > x1 || q.y < y0 || q.y > y1) return null;
}
return q;
}
at(t) {
const D = this.D, list = [];
for (const s of this.specs) {
const span = s.k === P.FIRE && s.flag & PF.SMOKES ? s.life + 2.4 : s.life;
for (let age = (((t - s.born) % D) + D) % D; age < span; age += D) {
const q = this.state(s, age);
if (q) list.push(q);
}
}
this.ps.list = list;
this.ps.t = t;
return this.ps;
}
}
/** A light that flares at t0 and dies over life, as the toolkit's Lights do, for loops: k falls with life². */
function flash(p, t, t0, x, y, r, c, k, life) {
const a = t - t0;
if (a < 0 || a >= life) return;
const q = 1 - a / life;
p.glow(x, y, r * (0.55 + 0.45 * q), c, k * q * q);
}
/** Smallest positive age of an event at t0 in a loop of period D, seen at t. */
const since = (t, t0, D) => (((t - t0) % D) + D) % D;
/**
* An electric arc along a path [[x, y], ...], drawn the way Hugo strokes his bolts: a dark halo, a bright body,
* a white-hot core while it's fresh, light along it. C: [halo, body, glow]; k: 1 fresh, falling to 0; w: weight.
*/
function strokeArc(p, pts, C, k = 1, w = 1) {
const [halo, body, glow] = C;
for (const pass of [0, 1, 2])
for (let i = 1; i < pts.length; i++) {
const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.max(1, Math.hypot(bx - ax, by - ay));
for (let d = 0; d <= L; d += 0.5) {
const x = ax + ((bx - ax) * d) / L, y = ay + ((by - ay) * d) / L;
if (pass === 0) p.circle(x, y, (k > 0.6 ? 1.6 : 1.1) * w, halo);
else if (pass === 1) p.circle(x, y, (k > 0.6 ? 0.9 : 0.6) * w, body);
else if (k > 0.3) p.px(x, y, WHITE);
}
if (pass === 0 && i % 3 === 0) p.glow(ax, ay, 9 * w, glow, 0.45 * k);
}
}
return {Ghosts,flash,since,strokeArc};
})();
const _lib_holy__lib_js=(function(){
const {WHITE,TAU,clamp,smooth,luma}=CORE;
/** Holy gold, dark to bright: a plum shadow, rust, amber, gold, pale gold, cream, white. */
const GOLD = ["#3b1d2a", "#7a3a2c", "#c4652e", "#f0a040", "#ffd25e", "#fff0a0", "#fffbe0", "#ffffff"];
/** Healing green, warm: deep pine, leaf, spring green, a yellow-green highlight, cream. */
const GREEN = ["#0e2a24", "#14472f", "#1d6e3a", "#2f9a45", "#5cc654", "#a0e46c", "#dcffb4", "#ffffff"];
/** Ash: the colour of the fallen, a cool grey-violet, dark to light. */
const ASH = ["#16131c", "#26222f", "#3a3546", "#524c5e", "#6e6878", "#8c8796"];
const SHAPES = new WeakMap();
/**
* The actor's silhouette as local points, cached per mask: edge (its own rim pixels), out (the 1 px ring just
* outside it), at(x, y) (inside?), top and bottom (y of the first row and one past the last).
*/
function shapeOf(A) {
let s = SHAPES.get(A.mask);
if (s && s.x === A.x && s.y === A.y) return s;
const m = A.mask, inside = (i, j) => i >= 0 && j >= 0 && i < m.w && j < m.h && m.data[j * m.w + i] > 0;
const edge = [], out = [];
for (let j = -1; j <= m.h; j++)
for (let i = -1; i <= m.w; i++) {
const nb = inside(i - 1, j) + inside(i + 1, j) + inside(i, j - 1) + inside(i, j + 1);
if (inside(i, j)) {
if (nb < 4) edge.push([A.x + i, A.y + j]);
} else if (nb) out.push([A.x + i, A.y + j]);
}
s = { x: A.x, y: A.y, edge, out, top: A.y, bottom: A.y + m.h, at: (x, y) => inside(Math.floor(x) - A.x, Math.floor(y) - A.y) };
SHAPES.set(A.mask, s);
return s;
}
/**
* Draw the actor's own pixels recolored: fn(c, x, y) gives the new color for its pixel c at (x, y), or 0 to
* leave that pixel alone (the character shows through). a: alpha, or a function of (x, y).
*/
function recolor(p, A, fn, a = 1) {
const m = A.mask, P = A.pixels, fa = typeof a === "function";
if (!P) return;
for (let j = 0; j < m.h; j++)
for (let i = 0; i < m.w; i++) {
const c = P[j * m.w + i];
if (!c) continue;
const x = A.x + i, y = A.y + j, n = fn(c, x, y);
if (n) p.dot(x, y, n, fa ? a(x, y) : a);
}
}
/** A color mapped onto a ramp by its brightness (a tint that keeps the character's shading). */
const toneOf = (R, c, lift = 0) => R[clamp(Math.floor((luma(c) * 1.1 + lift) * R.length), 0, R.length - 1)];
/**
* A 1 px oval (a ring on a tilted plane): centre (cx, cy), radii rx, ry. c and a may be functions of the angle
* g round it (sin(g) > 0 is the near side). keep(g) picks the part to draw.
*/
function oval(p, cx, cy, rx, ry, c, a = 1, keep = null) {
if (rx < 0.5) return;
const n = Math.ceil(Math.max(rx, ry) * TAU * 1.5) + 6, fc = typeof c === "function", fa = typeof a === "function";
for (let j = 0; j < n; j++) {
const g = (j / n) * TAU;
if (keep && !keep(g)) continue;
p.dot(cx + Math.cos(g) * rx, cy + Math.sin(g) * ry, fc ? c(g) : c, fa ? a(g) : a);
}
}
const FAR = (g) => Math.sin(g) < 0;
const NEAR = (g) => Math.sin(g) >= 0;
/**
* A feather of light from its quill at (x, y) pointing along ang, len px long, with a rounded tip; the
* trailing vane, wid px wide, falls on side (1: clockwise of the shaft, -1: the other way), the leading vane
* is under half that. R: a ramp, dark to bright (6+ steps). a: alpha. hot 0..1 whitens it (a flash). A white
* shaft, a lit leading rim, a warm dark trailing edge that parts it from the next feather, a body that cools
* from cream at the quill to gold, and a tip that thins into light.
*/
function feather(p, x, y, ang, len, wid, R, a = 1, side = 1, hot = 0, quill = 0.02) {
if (len < 1.5 || a <= 0.02) return;
const n = R.length, ca = Math.cos(ang), sa = Math.sin(ang), x1 = x + ca * len, y1 = y + sa * len, pad = wid + 1.2, h = hot > 0.5;
const edge = h ? R[n - 3] : R[n - 5], lead = h ? WHITE : R[n - 2], B = h ? [WHITE, WHITE, R[n - 2]] : [R[n - 2], R[n - 3], R[n - 4]];
p.each(Math.min(x, x1) - pad, Math.min(y, y1) - pad, Math.max(x, x1) + pad, Math.max(y, y1) + pad, (px, py, sx, sy) => {
const dx = px - x, dy = py - y, u = (dx * ca + dy * sa) / len;
if (u < 0 || u > 1.05) return;
const v = (-dx * sa + dy * ca) * side, av = Math.abs(v);
const w = wid * Math.sqrt(clamp((u - quill) / 0.22)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.55) / 0.47), 2)));
const lim = v < 0 ? w * 0.42 : w, fade = u < 0.72 ? 1 : 1 - (u - 0.72) * 1.6;
if (av < 0.5 && u < 0.9) return p.put(sx, sy, u < 0.5 ? WHITE : B[0], a);
if (av > lim + 0.05 || w < 0.5) return;
if (lim - av < 1) return v > 0 ? p.put(sx, sy, u > 0.85 ? B[2] : edge, a * fade) : p.put(sx, sy, lead, a);
if (u < 0.72) return p.put(sx, sy, u < 0.38 ? B[0] : B[1], a);
p.blendPx(sx, sy, B[2], a * fade);
});
}
/**
* Loose feathers that are thrown, brake hard, then rock like a pendulum as they sink, tilting with each swing
* and sinking fastest through the bottom of it; on the floor they lie flat and fade.
* add({ x, y (centre), vx, vy, a (angle), len, wid, life, delay, back }); update(dt); draw(p, R, layer).
*/
class Feathers {
constructor(rng, floor = 0) {
this.R = rng;
this.floor = floor;
this.list = [];
}
add(f) {
const R = this.R;
this.list.push({ vx: 0, vy: 0, a: 0, len: 7, wid: 2, delay: 0, back: false, side: R.sign(), ph: R.range(0, TAU), w: R.range(3.2, 4.6), amp: R.range(6, 11), sink: R.range(14, 24), va: R.range(-9, 9), tilt: R.range(-0.35, 0.35), ...f, max: f.life, age: 0, landed: false });
}
get count() {
return this.list.length;
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const f = this.list[i];
if (f.delay > 0) {
f.delay -= dt;
continue;
}
if ((f.life -= dt) <= 0) {
this.list.splice(i, 1);
continue;
}
f.age += dt;
if (f.landed) {
f.a += (Math.round(f.a / Math.PI) * Math.PI - f.a) * Math.min(1, dt * 10);
continue;
}
f.vx -= f.vx * 3.4 * dt;
f.vy -= f.vy * 3.4 * dt;
const s = smooth(0.1, 0.6, f.age), ph = f.age * f.w + f.ph, c = Math.cos(ph);
f.x += (f.vx + Math.sin(ph) * f.amp * s * 0.9) * dt;
f.y += (f.vy + f.sink * s * (c * c * 1.5 - 0.2)) * dt;
const rest = Math.round(f.a / Math.PI) * Math.PI + f.tilt + Math.sin(ph) * 0.6;
f.a += f.va * dt * (1 - s) + (rest - f.a) * Math.min(1, dt * 5 * s);
if (f.y >= this.floor - 0.5) {
f.y = this.floor - 0.5;
f.landed = true;
f.life = Math.min(f.life, 0.6);
}
}
}
draw(p, R, layer) {
for (const f of this.list) {
if (f.delay > 0 || (layer && (f.back ? "back" : "front") !== layer)) continue;
const k = f.life / f.max, a = Math.min(1, f.life / 0.45, f.age / 0.06), ca = Math.cos(f.a), sa = Math.sin(f.a);
feather(p, f.x - (ca * f.len) / 2, f.y - (sa * f.len) / 2, f.a, f.len, f.wid, R, a, f.side, f.age < 0.06 ? 1 : 0, 0.2);
p.glow(f.x, f.y, 4 + f.len * 0.5, R[R.length - 3], 0.22 * a * (0.4 + 0.6 * k));
}
}
}
/**
* A plus sign of light centred on (x, y): arm length L (1..4) and thickness th (1 or 3): a white heart and
* spine, colored arms lit on the top and left, shaded on the bottom and right. R: a ramp, dark to bright.
*/
function plus(p, x, y, L, th, R, a = 1, glint = false) {
const n = R.length, X = Math.round(x), Y = Math.round(y), w = th > 1 ? 1 : 0;
const ins = (i, j) => (Math.abs(i) <= w && Math.abs(j) <= L) || (Math.abs(j) <= w && Math.abs(i) <= L);
for (let j = -L - 1; j <= L + 1; j++)
for (let i = -L - 1; i <= L + 1; i++) {
if (!ins(i, j)) {
if (w && (ins(i - 1, j) || ins(i + 1, j) || ins(i, j - 1) || ins(i, j + 1))) p.dot(X + i, Y + j, R[Math.max(0, n - 6)], a * 0.9);
continue;
}
let c;
if (!w) c = i === 0 && j === 0 ? WHITE : Math.abs(i) + Math.abs(j) >= L ? R[n - 3] : R[n - 2];
else if (i === 0 && j === 0) c = WHITE;
else if (i === 0 || j === 0) c = Math.abs(i) + Math.abs(j) < L ? R[n - 2] : R[n - 3];
else c = i < 0 || j < 0 ? R[n - 3] : R[n - 5];
if (glint && ((i === 0 && j === -L) || (i === -L && j === 0))) c = WHITE;
p.dot(X + i, Y + j, c, a);
}
}
return {GOLD,GREEN,ASH,shapeOf,recolor,toneOf,oval,FAR,NEAR,feather,Feathers,plus};
})();
const _lib_shadow__lib_js=(function(){
const {hex,mix,ramp,clamp,noise,WHITE,GRAVITY}=CORE;
/** Dark magic, dark to bright: void black, deep violet, a white-lilac edge. */
const VOID = ["#06040b", "#150c26", "#2a1150", "#461a84", "#6f2cc0", "#9d5cec", "#cfa6ff", "#f6eaff"];
/**
* Take the light back off every pixel in a local box where dark(x, y) is true, keeping a share keep (0..1):
* call it last, so black shapes stay black under every glow, spark and ring drawn before.
*/
function unlight(p, x0, y0, x1, y1, dark, keep = 0) {
const L = p.L, w = p.w, ox = p.ox, oy = p.oy;
p.each(x0, y0, x1, y1, (x, y, sx, sy) => {
if (!dark(x, y)) return;
const i = (sy - oy) * w + (sx - ox), d = L[i];
if (!d) return;
if (keep <= 0) L[i] = 0;
else L[i] = (255 << 24) | ((((d >>> 16) & 255) * keep) << 16) | ((((d >>> 8) & 255) * keep) << 8) | ((d & 255) * keep);
});
}
function annulus(x, y, r0, r1, fn) {
const r02 = r0 > 0 ? r0 * r0 : -1, r12 = r1 * r1;
for (let py = Math.floor(y - r1); py <= Math.ceil(y + r1); py++) {
const cy = py + 0.5, dy = cy - y, dy2 = dy * dy;
if (dy2 >= r12) continue;
const xo = Math.sqrt(r12 - dy2), xi = dy2 < r02 ? Math.sqrt(r02 - dy2) : 0;
for (let px = Math.floor(x - xo), x1 = Math.ceil(x + xo); px <= x1; px++) {
const cx = px + 0.5, dx = cx - x;
if (xi > 0 && dx > -xi && dx < xi) {
px = Math.max(px, Math.floor(x + xi) - 1);
continue;
}
const d2 = dx * dx + dy2;
if (d2 < r12 && d2 >= r02) fn(cx, cy, Math.sqrt(d2));
}
}
}
/**
* A ring from radius r - w out to r round (x, y), like p.ring (c and a may be functions of v: 0 inner to 1
* outer, and angle) but visiting only the band's own pixels, so a big thin shock ring stays cheap.
*/
function ringFast(p, x, y, r, w, c, a = 1) {
if (r <= 0) return;
const r0 = Math.max(0, r - w), fc = typeof c === "function", fa = typeof a === "function";
annulus(x, y, r0, r, (cx, cy, d) => {
const v = (d - r0) / (r - r0 || 1), ang = fc || fa ? Math.atan2(cy - y, cx - x) : 0;
p.dot(cx, cy, fc ? c(v, ang) : c, fa ? a(v, ang) : a);
});
}
/** Light hugging a circle of radius R at (x, y), falling off over w either side, only where keep(x, y). */
function ringLight(p, x, y, R, w, c, k, keep = null) {
if (w < 1 || k <= 0.004) return;
const col = hex(c);
annulus(x, y, Math.max(0, R - w), R + w, (cx, cy, d) => {
if (keep && !keep(cx, cy)) return;
const f = 1 - Math.abs(d - R) / w;
p.light(cx, cy, col, f * f * k);
});
}
/** A ring of light hugging a black disc: k at radius r0, falling to nothing at r1, and none inside r0. */
function halo(p, x, y, r0, r1, c, k) {
if (r1 <= r0 || k <= 0.004) return;
const col = hex(c), w = r1 - r0;
annulus(x, y, Math.max(0, r0), r1, (cx, cy, d) => {
const f = 1 - (d - r0) / w;
p.light(cx, cy, col, f * f * k);
});
}
/**
* A black star rasterized once: four long arms (L) and four short ones, turned rot, at (0, cy), its cells
* in a grid. { at(x, y) } says if a local point is black; draw(p, c, rim, skip) fills it and burns a rim on
* the cells just outside it (except where skip(x, y)). The arms keep a 1 px black spine to their tips.
*/
function blackStar(cy, L, rot, short = 0.46, q = 0.32) {
const R0 = Math.ceil(L) + 2, n = R0 * 2 + 1, data = new Uint8Array(n * n);
for (let j = 0; j < n; j++)
for (let i = 0; i < n; i++) {
const x = i - R0 + 0.5, y = cy + j - R0 + 0.5;
if (inStar(x, y, 0, cy, L, rot, q) || inStar(x, y, 0, cy, L * short, rot + Math.PI / 4, q)) data[j * n + i] = 1;
}
for (let a = 0; a < 4; a++)
for (let d = 0, ca = Math.cos(rot + (a * Math.PI) / 2), sa = Math.sin(rot + (a * Math.PI) / 2); d < L - 1; d += 0.5) {
const i = Math.floor(ca * d) + R0, j = Math.floor(sa * d) + R0;
data[j * n + i] = 1;
}
const at = (x, y) => {
const i = Math.floor(x) + R0, j = Math.floor(y - cy) + R0;
return i >= 0 && j >= 0 && i < n && j < n && data[j * n + i] === 1;
};
return {
R0,
at,
/** take the light off its black cells (call last, like unlight) */
unlight(p) {
const Lb = p.L, w = p.w, h = p.h, ox = p.ox, oy = p.oy;
for (let j = 0; j < n; j++)
for (let i = 0; i < n; i++) {
if (!data[j * n + i]) continue;
const x = i - R0 + 0.5, y = cy + j - R0 + 0.5, sx = p.cellX(x, y) - ox, sy = p.cellY(x, y) - oy;
if (sx >= 0 && sy >= 0 && sx < w && sy < h) Lb[sy * w + sx] = 0;
}
},
draw(p, c, rim, skip) {
for (let j = 0; j < n; j++)
for (let i = 0; i < n; i++) {
const x = i - R0 + 0.5, y = cy + j - R0 + 0.5;
if (data[j * n + i]) p.px(x, y, c);
else if (rim && !skip(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) p.px(x, y, rim);
}
},
};
}
/** Is (x, y) inside a four-point star at (cx, cy), arms L long, turned rot? q < 1 hollows the sides into thin spikes. */
function inStar(x, y, cx, cy, L, rot, q = 0.42) {
if (L <= 0) return false;
const c = Math.cos(rot), s = Math.sin(rot), dx = x - cx, dy = y - cy;
const u = Math.abs(dx * c + dy * s) / L, v = Math.abs(-dx * s + dy * c) / L;
return u < 1 && v < 1 && Math.min(u, v) <= Math.pow(0.5, 1 / q) && Math.pow(u, q) + Math.pow(v, q) <= 1;
}
/**
* Pull particles (anything with x, y, vx, vy) toward (x, y): gravity softened at r0, a swirl round it, drag
* that grows inside reach. Those that reach r0 are eaten (removed); returns how many. w(q) weighs each one
* (0 leaves it alone).
*/
function attract(list, x, y, G, reach, swirl, r0, dt, w = () => 1, vmax = Infinity) {
let eaten = 0;
for (let i = list.length - 1; i >= 0; i--) {
const q = list[i], wt = w(q);
if (!wt || q.delay > 0) continue;
const dx = x - q.x, dy = y - q.y, d2 = dx * dx + dy * dy;
if (d2 > reach * reach) continue;
const d = Math.sqrt(d2) || 1;
if (d < r0) {
list.splice(i, 1);
eaten++;
continue;
}
const a = (G / (d2 + r0 * r0)) * Math.min(1, (reach - d) / (reach * 0.25)) * wt * dt, ux = dx / d, uy = dy / d;
q.vx += (ux - uy * swirl) * a;
q.vy += (uy + ux * swirl) * a;
const drag = Math.min(0.2, (1 - d / reach) * 1.6 * dt);
q.vx -= q.vx * drag;
q.vy -= q.vy * drag;
const v = Math.hypot(q.vx, q.vy);
if (v > vmax) (q.vx *= vmax / v), (q.vy *= vmax / v);
}
return eaten;
}
/** Puff kinds: FLAME (a ball of flame cooling down a ramp), SOOT (dark smoke lit on the side facing a light). */
const PK = { FLAME: 0, SOOT: 1 };
/**
* Violet flame and dark smoke. opts: { rng, flame: ramp white-hot to burnt out, soot: [fresh, old] smoke
* colours, cap: the soot's dim lit top, rim: [hot, warm, dim] colours of its lit side, floor: (x) => y }.
* spawn(kind, x, y, vx, vy, life, size, delay, smokes): smokes turns a dying flame into soot.
* draw(p, kind, light): light = { x, y, k, reach } is what the soot's rims face (k 0 leaves them dark).
*/
class Puffs {
constructor(o) {
this.R = o.rng;
this.list = [];
this.t = 0;
this.F = ramp(o.flame);
this.soot = ramp(o.soot);
this.cap = hex(o.cap);
this.rim = ramp(o.rim);
this.floor = o.floor ?? null;
}
spawn(k, x, y, vx, vy, life, size, delay = 0, smokes = false) {
this.list.push({ k, x, y, vx, vy, life, max: life, size, delay, smokes, seed: this.R.next() * 100 });
}
get count() {
return this.list.length;
}
update(dt) {
this.t += dt;
const t = this.t;
for (let i = this.list.length - 1; i >= 0; i--) {
const q = this.list[i];
if (q.delay > 0) {
q.delay -= dt;
continue;
}
if ((q.life -= dt) <= 0) {
if (q.k === PK.FLAME && q.smokes) this.spawn(PK.SOOT, q.x, q.y - 1, q.vx * 0.5, q.vy * 0.5 - 6, this.R.range(0.9, 1.6), q.size * 1.25);
this.list.splice(i, 1);
continue;
}
if (q.k === PK.FLAME) {
q.vy -= 95 * dt;
q.vx += Math.sin(t * 17 + q.seed) * 30 * dt;
q.vx -= q.vx * 5 * dt;
q.vy -= q.vy * 3.2 * dt;
} else {
q.vy -= 18 * dt;
q.vx += Math.sin(t * 1.3 + q.seed) * 8 * dt;
q.vx -= q.vx * 1.6 * dt;
q.vy -= q.vy * 1.3 * dt;
}
q.x += q.vx * dt;
q.y += q.vy * dt;
if (this.floor && q.k === PK.SOOT) {
const f = this.floor(q.x) - q.size * 0.6;
if (q.y > f) (q.y = f), (q.vy = Math.min(0, q.vy)), (q.vx *= 1 - 2 * dt);
}
}
}
draw(p, kind, light = null) {
const F = this.F, n = F.length;
for (const q of this.list) {
if (q.delay > 0 || q.k !== kind) continue;
const k = q.life / q.max, age = 1 - k, x = q.x, y = q.y;
if (q.k === PK.FLAME) {
const heat = Math.min(0.999, Math.pow(age, 0.62) + (q.seed % 1) * 0.1), idx = Math.min(n - 2, Math.floor(heat * (n - 1)));
const r = q.size * (0.55 + 0.45 * Math.min(1, age * 7)) * (1 - age * 0.55), c = F[idx];
if (idx >= n - 3) p.disc(x, y, r, c, Math.min(1, k * 3) * 0.8);
else {
p.circle(x, y, r, F[Math.min(n - 1, idx + 2)]);
p.circle(x - r * 0.16, y - r * 0.22, r * 0.78, c);
if (r > 1.6) p.circle(x, y - r * 0.9, r * 0.42, c);
if (idx <= 3 && r > 1.8) p.circle(x - r * 0.28, y - r * 0.34, r * 0.36, F[Math.max(0, idx - 1)]);
if (idx < 6) p.glow(x, y, r * 2.4 + 2, c, 0.2 * k);
}
continue;
}
const r = q.size * (0.65 + Math.min(1, age * 2.5) * 0.45 + age * 0.45);
const a = Math.min(1, age * 10) * Math.min(1, k * 2.2) * 0.72, body = mix(this.soot[0], this.soot[1], age);
const edge = a * 0.5, core = 1 - (1 - a * 0.5) * (1 - a * 0.62);
p.disc(x, y + r * 0.06, r, body, (d) => (d < 0.72 ? core : edge));
const lk = light ? light.k : 0;
if (lk < 0.5) p.disc(x - r * 0.2, y - r * 0.32, r * 0.48, this.cap, a * 0.32 * (1 - age * 0.7) * (1 - lk * 2));
if (lk <= 0.02) continue;
const lx = light.x - x, ly = light.y - y, dl = Math.sqrt(lx * lx + ly * ly) || 1, ux = lx / dl, uy = ly / dl;
const lit = Math.min(1, light.k * clamp(1.3 - dl / light.reach)) * a;
if (lit <= 0.02) continue;
const [hot, warm, dim] = this.rim;
p.disc(x + ux * r * 0.26, y + uy * r * 0.26, r * 0.72, dim, lit * 0.55);
p.disc(x + ux * r * 0.5, y + uy * r * 0.5, r * 0.46, warm, lit * 0.5);
if (r > 3) p.disc(x + ux * r * 0.68, y + uy * r * 0.68, r * 0.24, hot, lit * 0.4);
}
}
}
/**
* An obsidian shard from core Bits ({ x, y, a, s, life }): a thin triangle pointing along its spin angle, a
* dark violet body, the long edge facing the light at (lx, ly) lit (brighter with lk), the other in shadow,
* a white glint at the tip while the light is strong. C is an 8-step palette.
*/
function shard(p, b, C, lx, ly, lk) {
const fa = Math.min(1, b.life / 0.4), ca = Math.cos(b.a), sa = Math.sin(b.a), L = Math.max(2, b.s), W = Math.max(2, L * 0.55);
const side = -sa * (lx - b.x) + ca * (ly - b.y) > 0 ? 1 : -1;
const rim = lk > 0.6 ? C[6] : lk > 0.3 ? C[5] : lk > 0.08 ? C[4] : C[3], E = L / 2 + 1.5;
p.shade(b.x - E, b.y - E, b.x + E, b.y + E, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, u = dx * ca + dy * sa, v = (-dx * sa + dy * ca) * side;
if (u < -L / 2 - 0.4 || u > L / 2 + 0.4) return;
const half = ((W / 2) * (L / 2 - u)) / L + 0.4;
if (Math.abs(v) > half) return;
out.a = fa;
if (u > L / 2 - 1.3 && lk > 0.3) return WHITE;
if (v > half - 1) return u > -L / 4 ? rim : C[Math.max(3, C.indexOf(rim) - 1)];
return v < -half + 1 ? C[1] : C[2];
});
if (lk > 0.04) p.glow(b.x, b.y, 3 + L * 0.6, C[5], 0.2 * lk * fa);
}
/**
* Ink drops: fly under gravity, land on the floor (y = floor(x)) and call onLand(x, y, speed).
* add(x, y, vx, vy, size); update(dt); draw(p, body, shine) draws a dark drop with a lit top.
*/
class Drops {
constructor(o = {}) {
this.list = [];
this.floor = o.floor ?? (() => 0);
this.onLand = o.onLand ?? null;
this.g = o.g ?? 0.8;
}
add(x, y, vx, vy, size = 1) {
this.list.push({ x, y, vx, vy, size });
}
update(dt) {
for (let i = this.list.length - 1; i >= 0; i--) {
const d = this.list[i];
d.vy += GRAVITY * this.g * dt;
d.vx -= d.vx * 0.4 * dt;
d.x += d.vx * dt;
d.y += d.vy * dt;
const f = this.floor(d.x);
if (d.vy > 0 && d.y >= f) {
this.onLand?.(d.x, f, d.vy, d.size);
this.list.splice(i, 1);
}
}
}
draw(p, body, shine) {
for (const d of this.list) {
const up = d.vy < 0;
p.px(d.x, d.y, body);
if (d.size > 1.4) p.px(d.x, d.y + (up ? 1 : -1), body);
p.px(d.x, d.y - (d.size > 1.4 && !up ? 1 : 0), shine);
}
}
}
/**
* A dark pool opened in the floor, seen at a slant (radius rx, centred on the floor at x = 0): the far lip lit,
* the near lip dark, ripples ({ x, t0, life, w }) running out across it, a sheen along the far side, a wet fringe.
*/
function floorPool(p, C, rx, t, ripples) {
if (rx < 1) return;
const ry = rx * 0.17 + 0.6;
p.shade(-rx - 3, -ry - 2, rx + 3, ry + 2, (x, y) => {
const dx = x / rx, dy = (y - 0.5) / ry, d = Math.sqrt(dx * dx + dy * dy);
if (d > 1.18) return;
if (d > 1) {
if (dy < 0 && d < 1.09) return Math.abs(dx) < 0.55 ? C[6] : Math.abs(dx) < 0.85 ? C[5] : C[4];
if (dy >= 0 && d < 1.09) return C[2];
return y > -0.5 && noise(x * 0.7, 9) > 0.15 ? C[1] : undefined;
}
for (const r of ripples) {
const age = t - r.t0, rr = age * 46 * r.w + 1, ex = x - r.x, ey = (y - 0.5) / 0.17, e = Math.sqrt(ex * ex + ey * ey) || 1;
const g = Math.sqrt(ex * ex + (ey / 0.17) ** 2) / e;
if (Math.abs(e - rr) < 0.55 * g && age < r.life) return age < r.life * 0.5 ? C[4] : C[3];
}
if (dy < -0.55 && dy > -0.85 && noise(x * 0.25 + t * 1.3, 4) > 0.2) return noise(x * 0.6 - t * 2, 6) > 0.55 ? C[5] : C[2];
if (dy < -0.35 && d > 0.72) return d > 0.9 ? C[3] : C[2];
return d > 0.86 ? C[1] : C[0];
});
}
return {VOID,unlight,ringFast,ringLight,halo,blackStar,inStar,attract,PK,Puffs,shard,Drops,floorPool};
})();
const _lib_nature__lib_js=(function(){
const {TAU,WHITE,GRAVITY,rand,clamp}=CORE;
/** Corners of an irregular stone, unit size, in angular order. */
function stoneShape(R, n = R.int(5, 7)) {
const pts = [], a0 = R.range(0, TAU), squash = R.range(0.7, 1);
for (let i = 0; i < n; i++) {
const a = a0 + ((i + R.range(-0.28, 0.28)) * TAU) / n, r = R.range(0.72, 1.12);
pts.push([Math.cos(a) * r, Math.sin(a) * r * squash]);
}
return pts;
}
const LX = -0.6, LY = -0.8;
const inPoly = (V, x, y) => {
let inside = false;
for (let i = 0, j = V.length - 1; i < V.length; j = i++) {
const [xi, yi] = V[i], [xj, yj] = V[j];
if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
}
return inside;
};
const MASK = new Uint8Array(64 * 64), FACE = new Int8Array(64 * 64), ROWS = 400, RL = new Float32Array(ROWS), RR = new Float32Array(ROWS), RU = new Float32Array(ROWS);
/**
* A faceted stone at (x, y): corners pts (from stoneShape) scaled by s and turned by a. Each wedge between
* neighbouring corners is a facet, lit by how squarely it faces the top left; edges facing the light catch a
* bright rim, a dark rim goes round the rest. S: stone ramp, dark to bright (7+ steps). alpha dithers it out.
*/
function drawRock(p, x, y, s, a, pts, S, alpha = 1, white = false) {
const n = S.length, top = n - 2, ca = Math.cos(a), sa = Math.sin(a);
if (s < 1.4) {
p.dot(x, y, S[top - 1], alpha);
p.dot(x + 1, y, S[top - 3], alpha);
return;
}
const V = pts.map(([u, v]) => [(u * ca - v * sa) * s, (u * sa + v * ca) * s]);
const ang = V.map(([vx, vy]) => Math.atan2(vy, vx));
const lit = V.map(([ax, ay], i) => {
const [bx, by] = V[(i + 1) % V.length], ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey) || 1;
let nx = ey / l, ny = -ex / l;
if (nx * (ax + bx) + ny * (ay + by) < 0) (nx = -nx), (ny = -ny);
return nx * LX + ny * LY;
});
const X0 = Math.floor(x) - Math.ceil(s * 1.25) - 1, Y0 = Math.floor(y) - Math.ceil(s * 1.25) - 1, N = Math.min(62, 2 * Math.ceil(s * 1.25) + 3);
for (let j = 0; j < N; j++)
for (let i = 0; i < N; i++) {
const dx = X0 + i + 0.5 - x, dy = Y0 + j + 0.5 - y, k = j * 64 + i;
MASK[k] = inPoly(V, dx, dy) ? 1 : 0;
if (!MASK[k]) continue;
const g = Math.atan2(dy, dx);
let f = 0;
for (let q = 0; q < ang.length; q++) {
const a0 = ang[q], a1 = ang[(q + 1) % ang.length];
let d = (g - a0) % TAU, span = (a1 - a0) % TAU;
if (d < 0) d += TAU;
if (span < 0) span += TAU;
if (d <= span) {
f = q;
break;
}
}
FACE[k] = f;
}
const at = (i, j) => i >= 0 && j >= 0 && i < N && j < N && MASK[j * 64 + i] === 1;
for (let j = -1; j <= N; j++)
for (let i = -1; i <= N; i++) {
const X = X0 + i, Y = Y0 + j;
if (!at(i, j)) {
if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) p.dot(X, Y, S[0], alpha);
continue;
}
if (white) {
p.dot(X, Y, WHITE, alpha);
continue;
}
const L = lit[FACE[j * 64 + i]], edge = !at(i - 1, j) || !at(i + 1, j) || !at(i, j - 1) || !at(i, j + 1);
let c = L > 0.55 ? S[top] : L > 0.15 ? S[top - 1] : L > -0.3 ? S[top - 2] : S[top - 3];
if (edge) c = L > 0.3 ? S[top + 1] : L < -0.2 ? S[Math.max(1, top - 4)] : c;
p.dot(X, Y, c, alpha);
}
}
/**
* A faceted stone spike standing on (x, base): h tall, w wide at the base, its tip `lean` px over. A ridge
* splits a lit left face from a shaded right face; strata step across both; notches chip the edges; a dark
* rim goes round it. sp: { notches: [{ u, side, d }], strata: [u], slope } from spikeLook(). S: stone ramp
* (8 steps). opts: { a, white, glint (0..1 height of a sweeping highlight, or -1), clip (draw only u < clip, with a
* ragged edge), half (-1 or 1: only the part left or right of the ridge), floor (draw nothing below this y),
* cracks: [[[u, v], ...], ...] with crack (0..1 of each drawn), heat (0..1: cracks glow) and glowRamp }.
*/
function drawSpike(p, x, base, h, w, lean, sp, S, opts = {}) {
if (h < 1.5) return;
const a = opts.a ?? 1, white = opts.white, glint = opts.glint ?? -1, clip = opts.clip ?? 1, floorY = opts.floor ?? Infinity;
const hw = (u, side) => {
let v = (w / 2) * Math.pow(Math.max(0, 1 - u), 0.85) + 0.3;
for (const n of sp.notches) if (n.side === side && u > n.u && u < n.u + 0.07) v -= n.d * (1 - u * 0.5);
return Math.max(0, v);
};
const half = opts.half ?? 0, Y0 = Math.floor(base - h) - 2, NR = Math.min(ROWS, Math.ceil(base) - Y0 + 2);
for (let k = 0; k < NR; k++) {
const u = (base - (Y0 + k + 0.5)) / h;
RU[k] = u;
if (u < 0 || u > 1 || Y0 + k + 0.5 > floorY) (RL[k] = Infinity), (RR[k] = -Infinity);
else (RL[k] = x + lean * u - hw(u, -1)), (RR[k] = x + lean * u + hw(u, 1));
}
const inside = (px, py) => {
const k = py - Y0, fx = px + 0.5;
if (k < 0 || k >= NR || fx < RL[k] || fx > RR[k]) return false;
if (clip < 1 && RU[k] > clip + (rand(px, 77) - 0.5) * 0.07) return false;
if (!half) return true;
const q = ((fx - RL[k]) / Math.max(0.5, RR[k] - RL[k])) * 2 - 1;
return half < 0 ? q < -0.18 : q >= -0.18;
};
const X0 = Math.floor(x - w / 2 - Math.abs(lean) - 2), X1 = Math.ceil(x + w / 2 + Math.abs(lean) + 2);
for (let py = Math.floor(base - h) - 1; py < Math.ceil(base); py++)
for (let px = X0; px <= X1; px++) {
if (!inside(px, py)) {
if (py + 0.5 <= floorY && (inside(px - 1, py) || inside(px + 1, py) || inside(px, py + 1) || (inside(px, py - 1) && py < base - 1))) p.dot(px, py, S[0], a);
continue;
}
if (white) {
p.dot(px, py, WHITE, a);
continue;
}
const k0 = py - Y0, u = RU[k0], c = x + lean * u, l = RL[k0], r = RR[k0], fx = px + 0.5;
let band = 0, st = false;
for (const s of sp.strata) {
const d = u * h - s * h - sp.slope * (fx - c);
if (d > 0) band++;
if (Math.abs(d) < 0.5) st = true;
}
const jog = (rand(band, sp.seed) - 0.5) * 0.3, q = ((fx - l) / Math.max(0.5, r - l)) * 2 - 1, qr = -0.18 + jog;
let i;
if (u > 0.93) i = q < qr + 0.3 ? 7 : 5;
else if (Math.abs(q - qr) < Math.max(0.09, 0.55 / Math.max(1, r - l))) i = 7;
else if (q < qr) i = fx - l < 1 ? 7 : q < -0.5 + jog ? 6 : 5;
else i = r - fx < 1 ? 3 : q < 0.38 + jog ? 4 : 2;
if (st && i < 7) i -= 1;
const fleck = rand(px * 7 + 3, py * 13 + 5);
if (fleck < 0.035) i = q < qr ? 7 : i - 1;
else if (fleck > 0.965) i -= 1;
if (glint >= 0 && q < qr + 0.1) {
const g = Math.abs(u - glint);
if (g < 0.035) i = 8;
else if (g < 0.07) i = Math.max(i, 7);
}
p.dot(px, py, i >= 8 ? WHITE : S[clamp(i, 0, S.length - 1)], a);
}
if (opts.cracks && opts.crack > 0)
for (const path of opts.cracks) {
const m = Math.max(1, Math.floor(path.length * opts.crack));
for (let k = 1; k < m; k++) {
const [u0, v0] = path[k - 1], [u1, v1] = path[k];
const P = ([u, v]) => [x + lean * u + v * hw(u, v < 0 ? -1 : 1), base - u * h];
const [ax, ay] = P([u0, v0]), [bx, by] = P([u1, v1]);
if (u1 > clip) break;
if (!inside(Math.floor(ax), Math.floor(ay)) || !inside(Math.floor(bx), Math.floor(by))) continue;
const hot = opts.heat ?? 0, Gl = opts.glowRamp;
if (hot > 0.05 && Gl) {
p.line(ax + 1, ay, bx + 1, by, S[0], a);
p.line(ax, ay, bx, by, hot > 0.7 ? Gl[4] : hot > 0.4 ? Gl[3] : hot > 0.2 ? Gl[2] : Gl[1], a);
if (k % 2 === 0) p.glow(bx, by, 7, Gl[2], 0.35 * hot);
} else {
p.line(ax, ay, bx, by, S[0], a);
p.dot(bx + 1, by - 1, S[6], a * 0.7);
}
}
}
}
/** The random look of one spike: notches on its edges, strata across it. */
function spikeLook(R) {
const notches = [], strata = [];
for (let i = 0, n = R.int(3, 5); i < n; i++) notches.push({ u: R.range(0.1, 0.8), side: R.sign(), d: R.range(0.8, 1.8) });
for (let i = 0, n = R.int(2, 4); i < n; i++) strata.push(R.range(0.12, 0.8));
return { notches, strata, slope: R.range(-0.25, 0.25), seed: R.int(1, 9999) };
}
/** A crack that branches up a spike: points [u (height 0..1), v (-1 left edge..1 right edge)]. */
function spikeCrack(R, u0, v0, dir) {
const pts = [[u0, v0]];
let u = u0, v = v0;
for (let i = 0; i < 9; i++) {
u += R.range(0.03, 0.08);
v += dir * R.range(0.05, 0.28) + R.range(-0.12, 0.12);
if (u > 0.95 || Math.abs(v) > 1) break;
pts.push([u, v]);
}
return pts;
}
/** A jagged floor crack from x = 0 out to side * len: points [x, y], y 0..3 into the floor. */
function floorCrack(R, side, len) {
const pts = [[0, 0]];
for (let x = 0; Math.abs(x) < len; ) {
x += side * R.range(2, 5);
pts.push([x, R.int(0, 2)]);
}
return pts;
}
/**
* A leaf len px long and wid px across at its widest, centered on (x, y), turned by ang and flipping about its
* midrib by fl (radians: edge on at pi/2, its paler underside showing past it). A pointed blade, lit along its
* upper half and shaded along the lower, a darker midrib, a stem, a dark rim. pal: [dark, shade, body, light]
* (dark to bright). alpha dithers it out.
*/
function drawLeaf(p, x, y, len, wid, ang, fl, pal, alpha = 1) {
const ca = Math.cos(ang), sa = Math.sin(ang), sq = Math.cos(fl), w = Math.max(0.55, Math.abs(sq) * wid), under = sq < 0;
const R = Math.ceil(len / 2 + 2), X = Math.round(x), Y = Math.round(y);
const inside = (i, j) => {
const u = (i + 0.5) * ca + (j + 0.5) * sa + len / 2, v = -(i + 0.5) * sa + (j + 0.5) * ca;
if (u < 0 || u > len) return 0;
const half = w * Math.pow(Math.sin((Math.PI * u) / len), 0.75);
return Math.abs(v) <= half ? (v < 0 ? 1 : 2) : 0;
};
for (let j = -R; j <= R; j++)
for (let i = -R; i <= R; i++) {
const s = inside(i, j);
if (!s) {
if (inside(i - 1, j) || inside(i + 1, j) || inside(i, j - 1) || inside(i, j + 1)) p.dot(X + i, Y + j, pal[0], alpha);
continue;
}
const u = (i + 0.5) * ca + (j + 0.5) * sa + len / 2, v = -(i + 0.5) * sa + (j + 0.5) * ca;
const rib = Math.abs(v) < 0.5 && u > len * 0.12 && u < len * 0.88 && w > 1.2;
p.dot(X + i, Y + j, rib ? pal[1] : (s === 1) !== under ? pal[3] : pal[2], alpha);
}
p.dot(X - ca * (len / 2 + 1), Y - sa * (len / 2 + 1), pal[1], alpha);
}
/**
* Droplets of liquid: arc under gravity with a little drag, drawn as a bright bead with a short tail along
* their motion, and land on the floor (onLand(d, y) in update, then they're gone). add(x, y, vx, vy, s, delay).
*/
class Drops {
constructor(ground = () => 0) {
this.list = [];
this.ground = ground;
}
add(x, y, vx, vy, s = 1, delay = 0) {
this.list.push({ x, y, vx, vy, s, delay });
}
update(dt, onLand) {
for (let i = this.list.length - 1; i >= 0; i--) {
const d = this.list[i];
if (d.delay > 0) {
d.delay -= dt;
continue;
}
const drag = 0.6 / d.s, py = d.y;
d.vy += GRAVITY * dt;
d.vx -= d.vx * drag * dt;
d.vy -= d.vy * drag * 0.5 * dt;
d.x += d.vx * dt;
d.y += d.vy * dt;
const g = this.ground(d.x);
if (d.vy > 0 && py <= g && d.y >= g) {
onLand?.(d, g);
this.list.splice(i, 1);
}
}
}
/** C: the liquid's ramp, dark to bright (5+ steps). */
draw(p, C) {
const n = C.length;
for (const d of this.list) {
if (d.delay > 0) continue;
const sp = Math.hypot(d.vx, d.vy) || 1, ux = d.vx / sp, uy = d.vy / sp, len = Math.min(5, 0.5 + sp * 0.012);
p.line(d.x - ux * len, d.y - uy * len, d.x - ux, d.y - uy, C[n - 4]);
p.px(d.x, d.y, C[n - 1]);
if (d.s > 1) p.px(d.x - ux, d.y - uy, C[n - 2]), p.px(d.x + 1, d.y, C[n - 3]);
p.glow(d.x, d.y, 3 + d.s * 1.5, C[n - 2], 0.3);
}
}
}
/** A puff of gas: a darker belly hanging low, a body, a denser core, a lit cap up and to the left (hi: a rim). */
function gasPuff(p, x, y, r, a, belly, body, cap, hi = 0) {
if (a < 0.02 || r < 0.6) return;
p.disc(x + r * 0.06, y + r * 0.28, r * 0.9, belly, a * 0.55);
p.disc(x, y, r, body, a * 0.45);
p.disc(x + r * 0.03, y - r * 0.02, r * 0.76, body, a * 0.5);
p.disc(x - r * 0.2, y - r * 0.34, r * 0.52, cap, a * 0.45);
if (hi) p.disc(x - r * 0.3, y - r * 0.55, r * 0.26, hi, a * 0.32);
}
/**
* A bubble of radius r centered at (x, y): a 1 px skin (lit c1 on its upper left, c2 elsewhere), a
* translucent belly, a white glint. dome: only the part above y (a bubble swelling on a surface).
*/
function bubble(p, x, y, r, c1, c2, fill, a = 1, dome = false) {
const R = Math.ceil(r) + 1, X = Math.round(x), Y = Math.round(y);
for (let j = -R; j <= (dome ? 0 : R); j++)
for (let i = -R; i <= R; i++) {
const d = Math.hypot(i, j);
if (d > r + 0.45) continue;
if (d > r - 0.6) p.dot(X + i, Y + j, i < 0 && j < -r * 0.2 ? c1 : c2, a);
else p.blend(X + i, Y + j, fill, 0.3 * a);
}
if (r >= 1.5) p.dot(X - Math.round(r * 0.45), Y - Math.round(r * 0.5), WHITE, a);
}
/**
* Puffs of gas with their own clock: add(t, x, y, vx, vy, r0, r1, end, rise) launches one at time t that drifts
* off its push (fading drag), rises at `rise` px/s, sways, swells from r0 to r1 and thins out by `end`. Draw
* them with draw(p, t, belly, body, cap, hi, k): layered translucent puffs, a little light on the big ones.
*/
class Gas {
constructor() {
this.list = [];
this.n = 0;
}
add(t, x, y, vx, vy, r0, r1, end, rise = 0) {
this.list.push({ x, y, vx, vy, r0, r1, t0: t, end, rise, seed: (this.n++ * 37.7) % 100 });
}
prune(t) {
for (let i = this.list.length - 1; i >= 0; i--) if (t > this.list[i].end) this.list.splice(i, 1);
}
at(q, t) {
const age = t - q.t0, e = 1 - Math.exp(-age * 2.2), sw = Math.min(1, age);
const x = q.x + (q.vx / 2.2) * e + Math.sin(t * 1.7 + q.seed) * 2.5 * sw, y = q.y + (q.vy / 2.2) * e - q.rise * age + Math.sin(t * 1.3 + q.seed * 2) * 1.5 * sw;
const u = clamp(age / Math.max(0.01, q.end - q.t0)), r = q.r0 + (q.r1 - q.r0) * (1 - Math.pow(1 - Math.min(1, age / 1.2), 3));
return { x, y, r, a: clamp(age / 0.15) * (1 - clamp((u - 0.4) / 0.6)), u };
}
draw(p, t, belly, body, cap, hi = 0, k = 1, glow = 0) {
for (const q of this.list) {
const g = this.at(q, t);
if (g.a <= 0.02) continue;
gasPuff(p, g.x, g.y, g.r, g.a * k, belly, body, cap, g.u < 0.5 ? hi : 0);
if (glow && g.r > 4) p.glow(g.x, g.y, g.r * 1.6, glow, 0.07 * g.a * k);
}
}
}
return {stoneShape,drawRock,drawSpike,spikeLook,spikeCrack,floorCrack,drawLeaf,Drops,gasPuff,bubble,Gas};
})();
const _lib_arcane__lib_js=(function(){
const {scale,clamp,bolt,luma,WHITE}=CORE;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CROSS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** The 4x4 ordered-dither threshold (0..1) of the pixel cell holding (x, y). */
const bayer = (x, y) => BAYER[((Math.floor(y) & 3) << 2) | (Math.floor(x) & 3)];
/**
* Light intensity I (0..1) to a step of ramp R (dark to bright), dithering between neighbouring steps so a
* gradient reads smooth at 1x; below lo it thins out through the dither and returns 0 (draw nothing).
*/
function tone(R, I, x, y, lo = 0.06, sharp = 0) {
const b = bayer(x, y);
if (I < lo && b > I / lo) return 0;
const n = R.length - 1, f = clamp(I) * n;
let i = Math.floor(f);
const q = sharp > 0 ? clamp((f - i - 0.5) / (1 - sharp) + 0.5) : f - i;
if (q > b) i = Math.min(n, i + 1);
return R[i];
}
/** A drifting mote at (x, y) moving (vx, vy) px/s, drawn like the sim's MOTE: bright head, darker tail, light. */
function mote(p, x, y, vx, vy, c, size = 1, k = 1, glow = 0.4) {
const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, len = Math.min(16, 0.5 + sp * 0.026) * size, a = k < 0.35 ? k / 0.35 : 1;
if (len > 1.2) p.line(x - ux * len, y - uy * len, x - ux * len * 0.35, y - uy * len * 0.35, scale(c, 0.55), a);
p.line(x - ux * len * 0.4, y - uy * len * 0.4, x, y, c, a);
if (glow > 0) p.glow(x, y, 2.5 + size, c, glow * k);
}
/** Energy rushing in, drawn like the sim's STREAK: a white tip, a colored body, a dim dotted tail. */
function streak(p, x, y, vx, vy, c, a = 1, maxLen = 7, glow = 0.4) {
const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, L = clamp(sp / 30, 1, maxLen);
for (let d = L; d >= 0; d -= 0.5) p.dot(x - ux * d, y - uy * d, d < 1 ? WHITE : d < L * 0.5 ? c : scale(c, 0.6), (d < L * 0.5 ? 1 : 1.2 - d / L) * a);
if (glow > 0) p.glow(x, y, 4, c, glow * a);
}
/**
* A crackling arc from (x0, y0) to (x1, y1): a jagged main path plus forks, as [{ pts, w }]. r is an Rng, so
* re-seed it every couple of frames for flicker.
*/
function arc(r, x0, y0, x1, y1, { jag = 0.3, forks = 1, forkLen = 0.5 } = {}) {
const L = Math.hypot(x1 - x0, y1 - y0), depth = Math.max(1, Math.min(5, Math.round(Math.log2(L / 1.5)))), main = bolt(r, x0, y0, x1, y1, { jag, depth });
const out = [{ pts: main, w: 1 }];
for (let k = 0; k < forks && main.length > 3; k++) {
if (r.next() > 0.7) continue;
const i = 1 + Math.floor(r.next() * (main.length - 2)), [x, y] = main[i], [px, py] = main[i - 1];
const a = Math.atan2(y - py, x - px) + (r.next() < 0.5 ? -1 : 1) * (0.4 + r.next() * 0.6), l = L * forkLen * (0.4 + 0.6 * r.next()) * (1 - i / main.length);
if (l > 1.5) out.push({ pts: bolt(r, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, { jag: jag * 1.1, depth: Math.max(1, depth - 2) }), w: 0.55 });
}
return out;
}
/**
* Draw arc paths the way Sprite Fusion draws its bolts: a dithered halo while it's fresh, a body beside the
* core, a white core, light along the path. cols: { core, body, halo, glow }; k: 1 fresh .. 0 gone.
*/
function drawArc(p, paths, cols, k = 1, glowK = 0.5) {
const steps = (fn) => {
for (const path of paths)
for (let i = 0; i < path.pts.length - 1; i++) {
const [ax, ay] = path.pts[i], [bx, by] = path.pts[i + 1], l = Math.max(1, Math.hypot(bx - ax, by - ay));
for (let d = 0; d <= l; d += 0.5) fn(ax + ((bx - ax) * d) / l, ay + ((by - ay) * d) / l, path, i, d === 0);
}
};
if (k > 0.45) steps((x, y, path) => { if (path.w >= 1) for (const [dx, dy] of CROSS) p.dot(x + dx * 1.5, y + dy * 1.5, cols.halo, (k - 0.45) * 1.6); });
if (k > 0.25) steps((x, y, path) => { if (path.w > 0.4) (p.dot(x + 1, y, cols.body), p.dot(x, y + 1, cols.body)); });
steps((x, y, path, i, first) => {
p.px(x, y, path.w >= 1 && k > 0.3 ? cols.core : cols.body);
if (first && i % 3 === 0) p.glow(x, y, (path.w >= 1 ? 9 : 5) * (0.5 + k * 0.5), cols.glow, glowK * k * path.w);
});
}
/**
* A ring lying on the floor (or any tilted plane): centre (cx, cy), radius r, squashed by sy, 1 px thick at
* any size. c and a may be functions of the angle g around it (sin(g) > 0 is the near side, towards the viewer).
* keep(g) picks which part to draw: (g) => Math.sin(g) < 0 is the far half, for drawBack.
*/
function floorRing(p, cx, cy, r, sy, c, a = 1, keep = null) {
if (r < 0.5) return;
const fc = typeof c === "function", fa = typeof a === "function", ry = r * sy;
p.shade(cx - r - 1, cy - ry - 1, cx + r + 1, cy + ry + 1, (x, y, o) => {
const nx = (x - cx) / r, ny = (y - cy) / Math.max(0.3, ry), d = Math.hypot(nx, ny);
if (d < 1e-6) return;
const g = Math.hypot(nx / r, ny / Math.max(0.3, ry)) / d;
if (Math.abs(d - 1) / g > 0.5) return;
const ang = Math.atan2(ny, nx);
if (keep && !keep(ang)) return;
o.c = fc ? c(ang) : c;
o.a = fa ? a(ang) : a;
});
}
const GLYPHS = [
[".#.", "#.#", ".#.", ".#.", "#.#"],
["#.#", "#.#", ".#.", "#.#", "#.#"],
["##.", "#.#", "##.", "#..", "#.."],
["#..", "#.#", "###", "#.#", "..#"],
[".##", "#..", ".#.", "..#", "##."],
["###", ".#.", "###", ".#.", ".#."],
["#.#", "###", "#.#", "..#", "..#"],
[".#.", ".##", ".#.", "##.", ".#."],
];
/**
* Rune i standing on (x, y): its bottom row sits on y, centred on x. c body color, a alpha (dithered), under an
* optional darker color drawn a pixel lower so the glyph has a little thickness.
*/
function glyph(p, i, x, y, c, a = 1, under = 0) {
const g = GLYPHS[((i % GLYPHS.length) + GLYPHS.length) % GLYPHS.length], X = Math.round(x) - 1, Y = Math.round(y) - g.length + 1;
if (under) p.sprite(g, {}, X, Y + 1, { tint: under, a });
p.sprite(g, {}, X, Y, { tint: c, a });
}
const SIGILS = [
["..#..", ".#.#.", "#.#.#", "..#..", ".###.", "..#..", ".#.#."],
["#...#", ".#.#.", "..#..", ".###.", "..#..", ".#.#.", "#...#"],
["#....", "##...", "#.#..", "#..#.", "#.#..", "##...", "#...."],
["..#..", "#.#.#", ".###.", "..#..", "..#..", ".#.#.", "#...#"],
["#.#.#", "#.#.#", "#####", "..#..", "..#..", "..#..", ".###."],
["#...#", "##.##", "#.#.#", "#...#", "#.#.#", "##.##", "#...#"],
["..#..", ".#.#.", "#...#", ".#.#.", "..#..", "..#..", "..#.."],
["#..#.", "#.#..", "##...", "#....", "##...", "#.#..", "#..#."],
];
/** Sigil i centred on (x, y) in color c, ringed by a 1 px edge in a darker color so it reads against anything. */
function sigil(p, i, x, y, c, a = 1, edge = 0) {
const g = SIGILS[((i % SIGILS.length) + SIGILS.length) % SIGILS.length], X = Math.round(x) - 2, Y = Math.round(y) - 3;
if (edge) for (const [dx, dy] of CROSS) p.sprite(g, {}, X + dx, Y + dy, { tint: edge, a });
p.sprite(g, {}, X, Y, { tint: c, a });
}
/** A character's silhouette shaded by how light each pixel is: 1 its dark outline, 2 mid, 3 light (0 empty). */
function shades(A) {
const s = new Uint8Array(A.w * A.h);
for (let i = 0; i < s.length; i++) if (A.mask.data[i]) s[i] = A.pixels ? (luma(A.pixels[i]) < 0.24 ? 1 : luma(A.pixels[i]) < 0.62 ? 2 : 3) : 2;
return s;
}
/**
* Silhouette A (an actor) squeezed to sx of its width about its middle and shifted by dx: body color on its
* pixels, edge color on its dark outline pixels. sh is shades(A). The blink's squeeze, adapted from Sprite Fusion.
*/
function squeezed(p, A, sh, sx, body, edge, a = 1, dx = 0) {
if (sx <= 0.02) return;
const cx = A.x + A.w / 2, half = A.w / 2 + 1;
for (let y = 0; y < A.h; y++)
for (let x = Math.floor(cx - half * sx); x <= Math.ceil(cx + half * sx); x++) {
const i = Math.round(cx + (x + 0.5 - cx) / sx - 0.5) - A.x, v = i < 0 || i >= A.w ? 0 : sh[y * A.w + i];
if (v) p.dot(x + dx, A.y + y, v === 1 ? edge : body, a);
}
}
return {bayer,tone,mote,streak,arc,drawArc,floorRing,GLYPHS,glyph,SIGILS,sigil,shades,squeezed};
})();
const FX={};
FX["fire/fireball"]=(function(){
const {fit,mix,hex,clamp,WHITE,TAU}=CORE;
const {noiseFor,pnoise,hotFirst,flameBlade,firePuff,smokePuff,spark,ember,drift,looped,LAYERS}=_lib_fire__lib_js;
const meta = {
name: "Fireball",
desc: "A fireball flying right: a churning white-hot head with a corona of flame, a long torn tail of flame puffs cooling into smoke, embers shed behind.",
tags: ["fire", "fireball", "projectile", "magic", "directional", "loop"],
size: [136, 56],
origin: [112, 28],
duration: 1.2,
loop: true,
fps: 30,
bg: "dark",
options: {
palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
radius: 5,
speed: 120,
seed: 5,
},
};
const D = meta.duration, NL = noiseFor(D), SMOKE1 = hex("#5b5566");
const BODY = [[30, 4.2, 0], [23, 4.4, -1.6], [22, 4.4, 1.6], [15, 4.6, 0]];
const CORONA = [[-1.3, 6, 1.1], [-1.8, 8, 1.2], [-2.3, 7, 1.1], [1.3, 6, 1.1], [1.8, 8, 1.2], [2.3, 7, 1.1]];
function head(p, H, t, R0, S, hx, hy) {
const ph = t / D;
p.shade(hx - R0 * 2.4, hy - R0 * 1.7, hx + R0 * 1.5, hy + R0 * 1.7, (x, y, out) => {
x -= hx;
y -= hy;
const d = Math.hypot(x, y), th = Math.atan2(y, x), back = Math.max(0, -Math.cos(th)), a = th / TAU;
const bump = 0.55 * pnoise(a * 9 + ph * 9, 9, S) + 0.35 * pnoise(a * 5 - ph * 10, 5, S + 1);
const rim = R0 * (1 + 0.55 * back * back) + bump;
if (d > rim) return;
const swirl = pnoise(a * 5 - ph * 10 + d * 0.45, 5, S + 2);
const h = 1 - d / rim + 0.26 * swirl + 0.1 * (1 - back);
if (rim - d < 1 && back < 0.3) return h > 0.3 ? H[3] : H[5];
return h > 0.74 ? H[0] : h > 0.58 ? H[1] : h > 0.42 ? H[2] : h > 0.27 ? H[4] : h > 0.13 ? H[5] : H[6];
});
}
function draw(p, t, o) {
const F = fit(o.palette, 9), H = hotFirst(F), S = o.seed, R0 = o.radius, V = o.speed;
const N = (rate, seed = 0, off = 0) => NL(t, rate, seed, off);
const GLOW = mix(mix(H[3], H[4], 0.5), WHITE, 0.25), SMOKE = mix(SMOKE1, H[6], 0.3), SPARKS = [H[1], H[2], H[4], H[5]], EMB = [H[1], H[2], H[4], H[6]];
const hx = N(3, S + 50) * 0.5, hy = N(2.5, S + 51) * 0.7;
const fire = [], smoke = [];
looped(t, D, 130, S + 100, (r) => {
const fl = r.range(0.22, 0.55), sm = r.chance(0.55), x = -r.range(2, 24);
return { x, y: r.range(-1, 1) * (R0 - 0.1 * -x), v: V * r.range(0.3, 0.6), vy: r.range(-16, 16), fl, sm, sl: r.range(0.25, 0.45), s: r.range(1.3, 2.9), f: r.next() * 0.5 + 0.5 * (-x / 24), life: fl + (sm ? 0.45 : 0) };
}, (q, age) => {
const ta = Math.min(age, q.fl), [wx, y, wvx, vy] = drift(0, q.y, q.v, q.vy, ta, 0, -70, 4.5, 3);
const x = q.x + wx - V * ta;
if (age < q.fl) return fire.push([age, x, y, q]);
if (!q.sm || age - q.fl > q.sl) return;
const sa = age - q.fl, [sx, sy] = drift(x, y, wvx - V, vy * 0.6 - 6, sa, V * 2, -30, 2, 1.2);
smoke.push([sa, sx, sy, q]);
});
for (const [sa, x, y, q] of smoke) smokePuff(p, x, y, 1 - sa / q.sl, q.s * 0.9, SMOKE);
fire.sort((a, b) => b[0] - a[0]);
for (const [age, x, y, q] of fire) {
const u = age / q.fl;
firePuff(p, x, y, 1 - u, q.s * (1 + 1.3 * u), q.f, H, 0.07, -0.86, -0.5);
}
BODY.forEach(([len, w, dy], i) => {
const n = (S * 5 + i) * 17, L = len * (0.82 + 0.25 * N(4, n)) * (1 + 0.3 * Math.max(0, N(2.4, n + 3)));
flameBlade(p, hx + 1, hy + dy * 0.5, -1, dy * 0.02, L, w * R0 / 5, N(3, n + 5) * 3 + dy, N, n, H, LAYERS, 0.5, 1.1 + L * 0.05);
});
CORONA.forEach(([a, len, w], i) => {
const n = (S * 5 + i + 20) * 17, L = len * (0.7 + 0.4 * (0.5 + 0.5 * N(6, n))), ox = Math.cos(a) * R0 * 0.85, oy = Math.sin(a) * R0 * 0.85;
const dx = Math.cos(a) * 0.55 - 1, dy = Math.sin(a) * 0.55, l = Math.hypot(dx, dy);
flameBlade(p, hx + ox, hy + oy, dx / l, dy / l, L, w, -Math.sign(a) * 1.5, N, n, H, LAYERS);
});
head(p, H, t, R0, S, hx, hy);
looped(t, D, 26, S + 200, (r) => ({ a: r.range(-2.4, 2.4), v: r.range(30, 70), life: r.range(0.08, 0.18) }), (q, age) => {
const ca = Math.cos(q.a), sa = Math.sin(q.a), d = R0 * 0.9 + q.v * age, x = hx + ca * d - V * 0.4 * age, y = hy + sa * d;
const k = 1 - age / q.life, L = 1 + 2 * k;
p.line(x - ca * L + V * 0.02, y - sa * L, x, y, k > 0.5 ? H[1] : H[3]);
p.glow(x, y, 3, H[2], 0.4 * k);
});
looped(t, D, 30, S + 300, (r) => ({ x: -r.range(2, 16), y: r.range(-3, 3), v: V * r.range(0.3, 0.8), vy: r.range(-20, 20), life: r.range(0.25, 0.55), big: r.chance(0.25), ph: r.range(0, 6.3) }), (q, age) => {
const [wx, y, wvx, vy] = drift(0, q.y, q.v, q.vy, age, 0, 50, 3, 2);
const x = q.x + wx - V * age, k = 1 - age / q.life;
if (q.big) ember(p, x, y, k, 2, EMB, age * 40 + q.ph);
else spark(p, x, y, wvx - V, vy, k, SPARKS);
});
const fl = 0.85 + 0.15 * N(9, S + 7);
p.glowLine(hx - 6, hy, -50, -2, 12, GLOW, 0.2 * fl);
p.glow(hx - 2, hy, 42, GLOW, 0.42 * fl);
p.glow(hx, hy, 13, H[1], 0.3 * fl);
}
return {meta,draw};
})();
FX["fire/flame-pillar"]=(function(){
const {Particles,Bits,Lights,P,PF,B,Rng,fit,band,clamp,smooth,ease,noise,rand,TAU,WHITE,hex,mix,scale,rgb}=CORE;
const {hotFirst,flameTongue,simDraw,floorLight,LAYERS}=_lib_fire__lib_js;
const meta = {
name: "Flame pillar",
desc: "The floor cracks and glows, a column of fire erupts white-hot and roars, spewing embers and shedding flame, then collapses into rolling smoke.",
tags: ["fire", "pillar", "eruption", "spell", "ground", "one-shot"],
size: [184, 256],
origin: [92, 232],
duration: 5,
loop: false,
fps: 30,
bg: "ground",
options: {
palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
stone: "#4a3f69",
height: 140,
seed: 5,
},
};
const ERUPT = 0.55, RISE = 0.12, FALL = 1.95, GONE = 2.45, SOOT = hex("#0d0a12"), OUTLINE = hex("#1a1422"), WARM = rgb(255, 176, 96);
function stone(c) {
c = hex(c);
return { light: mix(scale(c, 1.35), WHITE, 0.08), body: c, shade: scale(c, 0.64), dust: mix(scale(c, 1.2), rgb(150, 140, 150), 0.3) };
}
function rock(p, b, st) {
const r = 0.6 + b.s * 0.75, fade = Math.min(1, b.life / 0.5), lx = Math.cos(b.a) * r * 0.4, ly = Math.sin(b.a) * r * 0.4;
p.shade(b.x - r - 1, b.y - r - 1, b.x + r + 1, b.y + r + 1, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx * 1.15, dy);
if (d > r + 0.9) return;
const lit = dx * lx + dy * ly;
out.c = d > r ? OUTLINE : lit < -0.4 ? st.light : lit > 0.6 ? st.shade : st.body;
out.a = fade;
});
}
function create(o) {
const F = fit(o.palette, 9), H = hotFirst(F), HMAX = o.height, st = stone(o.stone), R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [H[1], H[2], H[4], H[5]] });
const bits = new Bits({ ground: floor }), lights = new Lights();
const GLOW = mix(mix(H[3], H[4], 0.5), WHITE, 0.25), S = o.seed * 13;
const cracks = [];
const crack = (x, y, a, len, t0, w) => {
const pts = [[x, y]];
for (let d = 0; d < len; d += 2) (a += R.range(-0.55, 0.55)), (x += Math.cos(a) * 2), (y += Math.sin(a) * 0.76), pts.push([x, y]);
cracks.push({ pts, t0, grow: R.range(0.22, 0.36), w });
return pts;
};
for (let i = 0; i < 9; i++) {
const a = (i / 9) * TAU + R.range(-0.25, 0.25), pts = crack(R.range(-1, 1), R.range(-0.3, 0.3), a, R.range(20, 40), R.range(0, 0.16), 1);
const j = 3 + R.int(0, pts.length - 6);
if (pts.length > 8) crack(pts[j][0], pts[j][1], a + R.sign() * R.range(0.5, 1), R.range(6, 14), 0.18 + R.range(0, 0.15), 0);
}
const strands = Array.from({ length: 7 }, (_, i) => ({ o: (rand(i, S, 1) - 0.5) * 1.4, w: 0.05 + rand(i, S, 2) * 0.06, f: 1 + rand(i, S, 3) * 2 }));
let t = 0, erupted = false, fell = false;
const height = (tt) => (tt < ERUPT ? 0 : tt < ERUPT + RISE ? HMAX * ease.outCubic((tt - ERUPT) / RISE) : tt < FALL ? HMAX * (1 + 0.05 * noise(tt * 3, S)) : HMAX * (1 - ease.inQuad(clamp((tt - FALL) / (GONE - FALL)))));
const width = (tt) => (tt < ERUPT ? 0 : tt < FALL ? 12 * (1 + 0.45 * Math.exp(-(tt - ERUPT) * 7)) * (0.94 + 0.06 * noise(tt * 9, S + 1)) : 12 * (1 - smooth(FALL, GONE, tt)) + 1.5 * (1 - smooth(GONE - 0.1, GONE, tt)));
const heat = (tt) => smooth(0, ERUPT, tt) * 0.75 + 0.25 * smooth(ERUPT - 0.05, ERUPT + 0.1, tt) - smooth(GONE - 0.3, meta.duration - 0.6, tt) * 1.05;
function column(p) {
const h = height(t), w0 = width(t);
if (h < 1 || w0 < 0.3) return;
if (t < FALL + 0.25) {
const k = clamp(w0 / 12), NZ = (rate, seed, off) => noise(t * rate + off, seed);
for (let i = 0; i < 5; i++) {
const n = (S + i) * 17, dx = (i - 2) * w0 * 0.4, th = (12 + 12 * (0.5 + 0.5 * noise(t * 3.3 + i, n))) * k * (i === 2 ? 1.2 : i % 4 === 0 ? 0.6 : 0.9);
flameTongue(p, dx + noise(t * 2, n + 2) * 1.5, -h + 12, th, 3.4 * k * (i % 4 === 0 ? 0.7 : 1), -dx * 0.3 + noise(t * 2.2, n + 1) * 3, NZ, n, H, LAYERS);
}
}
const lvlC = [H[0], H[1], H[2], H[3], H[4], H[5], H[6], H[7]];
for (let y = 0; y >= -h; y--) {
const v = -y / h, cx = noise(-y * 0.04 + t * 1.6, S + 2) * 1.6 * v;
const foot = 1 + 0.7 * Math.max(0, 1 - -y / 12) ** 2, top = 1 - smooth(0.82, 1, v) * 0.7;
const wl = w0 * foot * top * (1 + 0.65 * Math.max(0, noise(y * 0.2 + t * 8, S + 3)) ** 1.5), wr = w0 * foot * top * (1 + 0.65 * Math.max(0, noise(y * 0.2 + t * 8, S + 4)) ** 1.5);
const pulse = ((-y * 0.032 + t * 3.6) % 1) < 0.09 ? 1 : 0;
for (let x = Math.floor(cx - wl * 1.15); x <= Math.ceil(cx + wr * 1.15); x++) {
const dx = x + 0.5 - cx, q = Math.abs(dx) / (dx < 0 ? wl : wr);
if (q > 1.15) continue;
let lvl = q < 0.12 ? 0 : q < 0.26 ? 1 : q < 0.42 ? 2 : q < 0.56 ? 3 : q < 0.7 ? 4 : q < 0.84 ? 5 : q < 0.96 ? 6 : 7;
for (const s of strands) if (Math.abs(dx / w0 - s.o - 0.06 * Math.sin(t * s.f * 3 + s.o * 9)) < s.w) lvl = Math.max(0, lvl - 1);
lvl = Math.max(0, lvl - pulse);
if (lvl === 7 && rand(x, y, Math.floor(t * 20)) < 0.5) continue;
p.px(x, y, lvlC[lvl]);
}
if (y % 12 === 0) p.glow(cx, y, w0 * 2.4 + 8, GLOW, 0.28 * clamp(w0 / 12));
}
p.glow(0, -h * 0.45, 92, GLOW, 0.3 * clamp(w0 / 12));
}
function cracksDraw(p) {
const k = heat(t);
if (k <= -0.05) return;
for (const c of cracks) {
const n = Math.floor(c.pts.length * clamp((t - c.t0) / c.grow));
for (let i = 1; i < n; i++) {
const u = i / c.pts.length, hot = k * (1 - 0.45 * u), [x0, y0] = c.pts[i - 1], [x1, y1] = c.pts[i];
if (hot < 0) {
const a = 1 + hot * 3;
if (a > 0) p.line(x0, y0, x1, y1, SOOT, a);
continue;
}
const col = hot > 0.85 ? H[1] : hot > 0.65 ? H[2] : hot > 0.45 ? H[4] : hot > 0.25 ? H[5] : hot > 0.1 ? H[6] : H[7];
if (c.w && i < c.pts.length * 0.5 && hot > 0.2) p.line(x0, y0 + 1, x1, y1 + 1, hot > 0.6 ? H[5] : H[6]), p.line(x0, y0 - 1, x1, y1 - 1, H[7]);
p.line(x0, y0, x1, y1, col);
if (i % 2 === 0) p.glow(x1, y1, 5 + 7 * hot, GLOW, 0.3 * hot);
}
}
if (k > 0) floorLight(p, 0, 0.5, 44, 8, GLOW, 0.35 * k);
}
return {
update(dt) {
t += dt;
if (t < ERUPT && R.chance(0.6 * dt * 60 * smooth(0.15, ERUPT, t))) ps.spawn(P.FIRE, R.range(-5, 5), -1, R.range(-6, 6), -R.range(20, 45), R.range(0.15, 0.3), 0, R.range(1, 2.2));
if (t < ERUPT && R.chance(0.5 * dt * 60 * smooth(0, ERUPT, t))) {
const c = R.pick(cracks), i = R.int(0, Math.floor(c.pts.length * clamp((t - c.t0) / c.grow)) - 1);
if (i >= 0) {
const [x, y] = c.pts[i];
if (R.chance(0.5)) ps.spawn(P.FIRE, x, y - 1, R.range(-5, 5), -R.range(15, 35), R.range(0.15, 0.3), 0, R.range(0.8, 1.6));
else ps.spawn(P.EMBER, x, y - 1, R.range(-15, 15), -R.range(30, 70), R.range(0.5, 1), H[3], 1);
}
}
if (!erupted && t >= ERUPT) {
erupted = true;
lights.add(0, -40, 90, WARM, 0.7, 0.6);
lights.add(0, -8, 44, WHITE, 0.7, 0.1);
for (let i = 0; i < 70; i++) {
const a = -Math.PI / 2 + R.range(-1.1, 1.1), sp = R.range(100, 260);
ps.spawn(P.SPARK, R.range(-4, 4), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.25, 0.7));
}
for (let i = 0; i < 18; i++) bits.add({ kind: B.CHUNK, x: R.range(-6, 6), y: -2, vx: R.range(-110, 110), vy: -R.range(150, 330), g: 1, drag: 0.4, bounce: 0.3, life: R.range(1.6, 2.4), a: R.range(0, TAU), va: R.range(-16, 16), s: R.int(1, 3) });
for (let i = 0; i < 60; i++) {
const a = -Math.PI / 2 + R.range(-0.9, 0.9), sp = R.range(80, 260);
ps.spawn(P.GRIT, R.range(-5, 5), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1, 1.8), R.pick([st.light, st.body, st.body, st.shade]), R.chance(0.4) ? 2 : 1);
}
for (let i = 0; i < 14; i++) {
const s = R.sign();
ps.spawn(P.SMOKE, s * R.range(2, 10), -R.range(1, 4), s * R.range(40, 110), -R.range(2, 10), R.range(1, 1.8), st.dust, R.range(4, 7), R.range(0, 0.06), PF.BIG);
}
}
const h = height(t), w = width(t);
if (t > ERUPT && t < GONE && h > 4) {
if (R.chance(0.9 * dt * 60)) {
const s = R.sign(), y = -R.range(4, h * 0.9);
ps.spawn(P.FIRE, s * w * R.range(0.7, 1.1), y, s * R.range(15, 40), -R.range(30, 70), R.range(0.25, 0.5), 0, R.range(1.6, 3.2), 0, R.chance(0.35) ? PF.SMOKES : 0);
}
if (R.chance(0.7 * dt * 60)) ps.spawn(P.FIRE, R.range(-w, w), -h + R.range(0, 6), R.range(-20, 20), -R.range(30, 80), R.range(0.35, 0.7), 0, R.range(3, 5.5), 0, R.chance(0.6) ? PF.SMOKES | (t < FALL - 0.3 ? PF.BIG : 0) : 0);
if (t < FALL && R.chance(0.5 * dt * 60)) ps.spawn(P.EMBER, R.range(-w, w) * 0.6, -h + 4, R.range(-60, 60), -R.range(50, 110), R.range(0.7, 1.3), H[3], R.chance(0.2) ? 2 : 1);
}
if (t >= FALL && !fell) fell = true;
if (fell && t < GONE - 0.1 && R.chance(1.6 * dt * 60)) ps.spawn(P.FIRE, R.range(-w - 2, w + 2), -h - R.range(0, 8), R.range(-30, 30), -R.range(10, 50), R.range(0.4, 0.75), 0, R.range(3.5, 6.5), 0, PF.SMOKES);
bits.update(dt);
for (const b of bits.list)
if (b.rest && !b.dusted) {
b.dusted = true;
for (let i = 0; i < 3; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(8, 35), -R.range(2, 18), R.range(0.3, 0.6), st.dust, R.range(1.3, 2.6));
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
cracksDraw(p);
simDraw(p, ps, H, "back");
const k = (t - ERUPT) / 0.45;
if (k > 0 && k < 1) band(p, 0, 0.5, 84 * ease.outCubic(k), 0.18, Math.max(1, 4 * (1 - k)), 1.15 - k, [st.body, st.light, H[4], H[1]], (g) => Math.sin(g) < 0);
},
draw(p) {
column(p);
for (const b of bits.list) rock(p, b, st);
simDraw(p, ps, H, "front");
const k = (t - ERUPT) / 0.45;
if (k > 0 && k < 1) band(p, 0, 0.5, 84 * ease.outCubic(k), 0.18, Math.max(1, 4 * (1 - k)), 1.15 - k, [st.body, st.light, H[4], H[1]], (g) => Math.sin(g) >= 0, k < 0.15);
const f = (t - ERUPT) / 0.08;
if (f > 0 && f < 1) {
p.ellipse(0, -2, 16 * (1 - f * 0.3), 6, H[2]);
p.ellipse(0, -3, 11 * (1 - f * 0.3), 4, f < 0.5 ? WHITE : H[1]);
}
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["fire/fire-ring"]=(function(){
const {Particles,Lights,P,PF,Rng,fit,band,clamp,smooth,ease,noise,rand,TAU,WHITE,hex,mix,rgb,READY}=CORE;
const {hotFirst,flameTongue,simDraw,LAYERS,BACK_LAYERS}=_lib_fire__lib_js;
const meta = {
name: "Fire ring",
desc: "A white flash at the feet, then flames race outward along the floor in a ring, flaring as the front passes and burning down behind it over a smouldering scorch.",
tags: ["fire", "ring", "nova", "aoe", "spell", "ground", "one-shot"],
size: [224, 128],
origin: [112, 92],
duration: 3.9,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
reach: 92,
seed: 6,
},
};
const HIGH = { turn: 1.15, crouch: 0, fx: -7, fy: -44, bx: 8, by: -44, ffx: -5, fbx: 6 };
const SLAM = { turn: 1.15, crouch: 8, lean: 3, fx: -9, fy: -8, bx: 11, by: -8, ffx: -8, fbx: 9 };
const EASE = { turn: 1, crouch: 2, fx: -8, fy: -17, bx: 9, by: -17, ffx: -4, fbx: 5 };
const act = {
target: { x: 70 },
poses: [
[-0.32, READY],
[0.02, HIGH],
[0.27, { ...HIGH, y: -1 }],
[0.32, SLAM, "snap"],
[0.85, { ...SLAM, crouch: 7 }],
[1.5, EASE],
[2.4, READY],
[3.9, READY],
],
hits: [
{ t: 0.32, stop: 0.1, shake: 0.28, amp: 3, target: false },
{ t: 0.6, push: 1.2, straw: 10, y: -8, skin: "char" },
{ t: 3.5, push: 0, straw: 0, flash: 0, skin: null },
],
dust: [{ t: 0.32, x: 10, n: 6, dir: 1 }, { t: 0.32, x: -10, n: 6, dir: -1 }],
};
const SY = 0.2, CHARGE = 0.32, SPREAD = 0.75, SOOT = hex("#0d0a12"), SOOT2 = hex("#17121d"), WARM = rgb(255, 176, 96);
const EMBER_LAYERS = [[1, 1, 7], [0.7, 0.8, 6], [0.4, 0.55, 5]];
function create(o) {
const F = fit(o.palette, 9), H = hotFirst(F), REACH = o.reach, R = new Rng(o.seed), floor = () => 0, S = o.seed * 7;
const ps = new Particles({ rng: R, ground: floor, sparks: [H[1], H[2], H[4], H[5]] }), lights = new Lights();
const GLOW = mix(mix(H[3], H[4], 0.5), WHITE, 0.25);
const front = (t) => REACH * ease.outCubic(clamp((t - CHARGE) / SPREAD));
const reachedAt = (d) => CHARGE + SPREAD * (1 - Math.cbrt(1 - Math.min(1, d / REACH)));
const sites = [];
for (let r = 10; r <= REACH; r += 9) {
const per = TAU * Math.sqrt((r * r + (r * SY) ** 2) / 2), n = Math.max(5, Math.round(per / 8.5));
for (let k = 0; k < n; k++) {
const a = ((k + R.range(0.15, 0.85)) / n) * TAU, rr = r + R.range(-3, 3), q = Math.min(1, rr / REACH);
sites.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * SY, back: Math.sin(a) < 0, t0: reachedAt(rr) + R.range(0, 0.04), life: (0.3 + 1.0 * q * q) * R.range(0.85, 1.2), h: R.range(9, 15) * (0.6 + 0.55 * q), w: R.range(1.8, 2.7) * (0.75 + 0.3 * q), n: R.int(0, 1e5) });
}
}
sites.sort((a, b) => a.y - b.y);
let t = 0, burst = false;
const flames = (p, back) => {
const NZ = (rate, seed = 0, off = 0) => noise(t * rate + off, seed);
for (const s of sites) {
if (s.back !== back) continue;
const age = t - s.t0;
if (age < 0 || age > s.life) continue;
const u = age / s.life, rise = ease.outBack(clamp(age / 0.08), 2), fade = 1 - Math.pow(Math.max(0, (u - 0.1) / 0.9), 1.3);
const h = s.h * rise * fade * (0.85 + 0.15 * noise(t * 3.3, s.n)) * (1 + 0.5 * Math.max(0, noise(t * 2.6, s.n + 70) - 0.55));
if (h < 1) continue;
const L = u < 0.3 ? (back ? BACK_LAYERS : LAYERS) : u < 0.65 ? BACK_LAYERS : EMBER_LAYERS;
flameTongue(p, s.x, s.y, h, s.w * (0.6 + 0.4 * fade), NZ(2.2, s.n + 40) * 1.5 - s.x * 0.02, NZ, s.n, H, L);
}
};
const scorch = (p) => {
const fr = front(t), end = 1 - smooth(meta.duration - 1.2, meta.duration - 0.15, t);
if (fr < 1 || end <= 0) return;
for (let y = Math.floor(-fr * SY); y <= Math.ceil(fr * SY); y++)
for (let x = Math.floor(-fr); x <= Math.ceil(fr); x++) {
const d = Math.hypot(x + 0.5, (y + 0.5) / SY);
if (d > fr) continue;
const since = t - reachedAt(d), h = rand(x, y, S), hot = 1 - since / (1.2 + h * 0.9);
if (hot > 0 && h < 0.03 + 0.06 * hot) {
p.px(x, y, hot > 0.7 ? H[3] : hot > 0.45 ? H[4] : hot > 0.2 ? H[5] : H[6]);
p.light(x, y, H[4], 0.3 * hot);
continue;
}
p.blend(x, y, h < 0.5 ? SOOT : SOOT2, Math.min(1, since * 3) * (0.55 - (d / REACH) * 0.25) * end);
}
};
const ring = (p, back) => {
const k = (t - CHARGE) / (SPREAD + 0.1);
if (k < 0 || k >= 1) return;
band(p, 0, 0, front(t) + 1.5, SY, Math.max(1.5, 6 * (1 - k)), k < 0.75 ? 1 : (1 - k) / 0.25, [H[6], H[4], H[2], H[1]], (g) => Math.sin(g) < 0 === back, k < 0.12);
};
return {
update(dt) {
t += dt;
if (t < CHARGE - 0.05 && R.chance(0.9 * dt * 60)) {
const a = R.range(0, TAU), d = R.range(26, 54), T = R.range(0.18, 0.26), v = (d * 3) / (Math.exp(3 * T) - 1);
const x = Math.cos(a) * d, y = Math.min(-2, -6 + Math.sin(a) * d * 0.45), l = Math.hypot(x, y + 4) || 1;
ps.spawn(P.STREAK, x, y, (-x / l) * v, ((-4 - y) / l) * v, T, R.chance(0.5) ? H[2] : H[3]);
}
if (t < CHARGE && R.chance(0.5 * dt * 60 * (t / CHARGE))) ps.spawn(P.FIRE, R.range(-4, 4), -1, R.range(-8, 8), -R.range(20, 40), R.range(0.12, 0.24), 0, R.range(1, 2.2));
if (!burst && t >= CHARGE) {
burst = true;
lights.add(0, -18, 64, WARM, 0.85, 0.5);
lights.add(0, -6, 30, WHITE, 0.8, 0.08);
for (let i = 0; i < 40; i++) {
const a = R.range(0, TAU), sp = R.range(80, 220);
ps.spawn(P.SPARK, Math.cos(a) * 3, -2, Math.cos(a) * sp, Math.sin(a) * sp * 0.4 - R.range(40, 120), R.range(0.2, 0.5));
}
}
if (t > CHARGE && t < CHARGE + SPREAD + 1.2)
for (let i = 0; i < 3; i++) {
if (!R.chance(0.75 * dt * 60)) continue;
const s = R.pick(sites), age = t - s.t0;
if (age < 0 || age > s.life * 0.7) continue;
ps.spawn(P.FIRE, s.x + R.range(-1, 1), s.y - s.h * 0.6, R.range(-5, 5), -R.range(20, 40), R.range(0.2, 0.4), 0, R.range(1.2, 2.4), 0, R.chance(0.5) ? PF.SMOKES | (s.back ? PF.BACK : 0) : s.back ? PF.BACK : 0);
if (R.chance(0.12)) ps.spawn(P.EMBER, s.x, s.y - s.h * 0.5, R.range(-15, 15), -R.range(30, 70), R.range(0.6, 1.3), H[3], 1, 0, s.back ? PF.BACK : 0);
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
scorch(p);
ring(p, true);
flames(p, true);
simDraw(p, ps, H, "back");
const fr = front(t), k = t < CHARGE ? 0 : 1 - smooth(CHARGE + SPREAD, CHARGE + SPREAD + 1.4, t);
if (k > 0) for (let i = 0; i < 16; i++) p.glow(Math.cos((i / 16) * TAU) * fr, Math.sin((i / 16) * TAU) * fr * SY - 3, 16, GLOW, 0.2 * k);
},
draw(p) {
ring(p, false);
flames(p, false);
simDraw(p, ps, H, "front");
if (t < CHARGE) p.glow(0, -3, 8 + 22 * (t / CHARGE), GLOW, 0.6 * (t / CHARGE));
if (t >= CHARGE && t < CHARGE + 0.1) {
const k = 1 - (t - CHARGE) / 0.1;
p.ellipse(0, -1, 14 * (0.6 + 0.4 * k), 4, H[2]);
p.ellipse(0, -1, 9 * (0.6 + 0.4 * k), 2.6, k > 0.5 ? WHITE : H[1]);
}
const k = smooth(CHARGE - 0.05, CHARGE, t) * (1 - smooth(CHARGE + SPREAD * 0.5, CHARGE + SPREAD + 1.2, t));
if (k > 0) p.glow(0, -6, 92, GLOW, 0.3 * k);
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["fire/fire-breath"]=(function(){
const {fit,mix,hex,clamp,WHITE}=CORE;
const {noiseFor,hotFirst,flameBlade,flameTongue,firePuff,smokePuff,spark,ember,drift,looped,LAYERS,BACK_LAYERS}=_lib_fire__lib_js;
const meta = {
name: "Fire breath",
desc: "A roaring cone of fire streaming right from the mouth: white-hot at the lips, billowing out and cooling to red and smoke at its edges, sparks thrown out ahead.",
tags: ["fire", "breath", "dragon", "stream", "cone", "directional", "loop"],
size: [160, 116],
origin: [12, 72],
duration: 1.5,
loop: true,
fps: 30,
bg: "dark",
options: {
palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
spread: 0.24,
speed: 320,
seed: 6,
},
};
const D = meta.duration, NL = noiseFor(D), SMOKE1 = hex("#5b5566");
const COOL_LAYERS = [[1, 1, 7], [0.72, 0.82, 6], [0.44, 0.58, 5]];
const JET = [[42, 4.2, 0], [32, 3.8, -0.08], [30, 3.8, 0.08], [20, 4.6, 0]];
function draw(p, t, o) {
const F = fit(o.palette, 9), H = hotFirst(F), S = o.seed, A = o.spread, V = o.speed;
const N = (rate, seed = 0, off = 0) => NL(t, rate, seed, off);
const GLOW = mix(mix(H[3], H[4], 0.5), WHITE, 0.25), SMOKE = mix(SMOKE1, H[6], 0.3), SPARKS = [H[1], H[2], H[4], H[5]], EMB = [H[1], H[2], H[4], H[6]];
const roar = (tt) => 0.85 + 0.15 * NL(tt, 3, S + 1), sway = (tt) => NL(tt, 1.3, S + 2) * 0.05;
const fire = [], smoke = [];
looped(t, D, 260, S + 100, (r) => {
const e = r.range(-1, 1), fl = r.range(0.42, 0.8) * (1 - 0.3 * Math.abs(e)), sm = r.chance(0.2 + 0.4 * Math.abs(e));
return { e, sp: r.range(0.75, 1.1), fl, sm, sl: r.range(0.5, 0.85), s: r.range(3, 5.2), f: r.next(), ox: r.range(4, 10), life: fl + (sm ? 0.85 : 0) };
}, (q, age) => {
const tb = t - age, a = q.e * A + sway(tb) - 0.04, v = V * q.sp * roar(tb);
const ta = Math.min(age, q.fl), [x, y, vx, vy] = drift(q.ox, q.e * 1.5, Math.cos(a) * v, Math.sin(a) * v, ta, 0, -100, 2, 2.4);
if (age < q.fl) return fire.push([age, x, y, q]);
if (!q.sm || age - q.fl > q.sl) return;
const sa = age - q.fl, [sx, sy] = drift(x, y, vx * 0.5, vy * 0.6 - 8, sa, 0, -26, 1.8, 1.2);
smoke.push([sa, sx, sy, q]);
});
for (const [sa, x, y, q] of smoke) smokePuff(p, x, y, 1 - sa / q.sl, q.s * 1.1, SMOKE, true, 0.7);
fire.sort((a, b) => b[0] - a[0]);
for (const [age, x, y, q] of fire) {
const u = age / q.fl, edge = Math.abs(q.e), size = q.s * (0.75 + 1.6 * u);
const heat = Math.min(0.999, Math.pow(u, 1.5) * (0.85 + 0.2 * edge) + 0.3 * edge * edge);
const tear = clamp((u - 0.32) / 0.2);
firePuff(p, x, y, 1 - heat, size * (1 - 0.55 * tear), q.f, H, 0.1, -0.5, -0.86);
if (tear > 0) {
const n = Math.floor(q.f * 1e5), h = size * (1.5 + 0.5 * N(4, n)) * (1.2 - heat * 0.6) * tear;
flameTongue(p, x, y + size * 0.3, h, size * 0.5 * (1.1 - heat * 0.5), -h * 0.4 + N(2.5, n + 1) * 2, N, n, H, heat < 0.45 ? LAYERS : heat < 0.72 ? BACK_LAYERS : COOL_LAYERS);
}
}
for (let i = 0; i < 6; i++) {
const n = (S * 3 + i) * 19, side = i % 2 ? 1 : -1, d = 18 + (i >> 1) * 16 + N(2, n) * 4, L = (9 + 5 * (0.5 + 0.5 * N(5, n + 1))) * (1 - d / 120);
const ex = d, ey = side * d * A * 0.85 - d * 0.06;
flameBlade(p, ex, ey, 0.75, side * 0.45 - 0.48, L, 1.6 + L * 0.08, -side * 3, N, n, H, LAYERS);
}
looped(t, D, 70, S + 250, (r) => ({ e: r.range(-0.6, 0.6), v: r.range(330, 470), life: r.range(0.12, 0.26), l: r.range(4, 9) }), (q, age) => {
const a = q.e * A - 0.03, [x, y, vx, vy] = drift(6, q.e * 2, Math.cos(a) * q.v, Math.sin(a) * q.v, age, 0, -60, 2, 2);
const sp = Math.hypot(vx, vy), k = 1 - age / q.life, L = q.l * (sp / 400);
p.line(x - (vx / sp) * L, y - (vy / sp) * L, x, y, (u) => (u > 0.6 ? (k > 0.5 ? H[0] : H[1]) : k > 0.5 ? H[2] : H[3]));
});
JET.forEach(([len, w, a], i) => {
const n = (S * 5 + i) * 17, L = len * roar(t) * (0.85 + 0.2 * N(5, n)), aa = a + sway(t);
flameBlade(p, 0, 0, Math.cos(aa), Math.sin(aa), L, w, N(3, n + 3) * 3, N, n, H, LAYERS, 0.5, 1.5);
});
looped(t, D, 40, S + 300, (r) => ({ d: r.range(4, 60), e: r.range(-1, 1), v: r.range(140, 280), life: r.range(0.25, 0.55) }), (q, age) => {
const a = q.e * A * 1.8 - 0.12, [x, y, vx, vy] = drift(q.d, q.e * q.d * A, Math.cos(a) * q.v, Math.sin(a) * q.v - 30, age, 0, 190, 2, 2);
spark(p, x, y, vx, vy, 1 - age / q.life, SPARKS);
});
looped(t, D, 18, S + 400, (r) => ({ x: r.range(50, 100), y: r.range(-14, 6), vx: r.range(10, 40), vy: -r.range(20, 50), life: r.range(0.8, 1.4), s: r.chance(0.2) ? 2 : 1, ph: r.range(0, 6.3) }), (q, age) => {
const [x, y] = drift(q.x, q.y, q.vx, q.vy, age, 0, -30, 1.6, 1.6);
ember(p, x + 5 * (Math.sin(age * 2.3 + q.ph) - Math.sin(q.ph)), y, 1 - age / q.life, q.s, EMB, age * 40 + q.ph);
});
const k = roar(t);
p.glow(3, 0, 34 * k, GLOW, 0.75 * k);
p.glow(3, 0, 10, H[0], 0.55);
for (let d = 10; d < 126; d += 8) p.glow(d, -d * 0.1, 10 + d * 0.2, GLOW, 0.32 * k * (1 - d / 150));
p.glow(64, -12, 96, GLOW, 0.16 * k);
}
return {meta,draw};
})();
FX["lightning/lightning-strike"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,clamp,smooth,ease,rand,rng,TAU,WHITE,hex,mix}=CORE;
const {VOLT,PLASMA,SOOT,SOOT2,zigzag,bend,stroke,crackle,trace,scorch,heat}=_lib_lightning__lib_js;
const meta = {
name: "Lightning strike",
desc: "A targeted strike: a sigil charges on the floor, the scene darkens, a thick bolt slams into it, arcs race out along the cracks it splits, the channel crumbles to a scorch.",
tags: ["lightning", "electric", "strike", "spell", "target", "impact", "ground", "one-shot"],
size: [240, 264],
origin: [120, 228],
duration: 3,
loop: false,
fps: 30,
bg: "ground",
options: { palette: VOLT, sparks: PLASMA, seed: 5 },
};
const W = 120, TOP = -224, RX = 28, SY = 0.22, REACH = 52, LEAD0 = 0.48, STEPS = 9, MEET = -30;
const STROKES = [{ t: 0.76, k: 1 }, { t: 1.04, k: 0.8 }, { t: 1.26, k: 0.55 }];
const FLICK = [1, 0.72, 0.3, 0.95, 0.5, 0.8, 0.22];
const level = (a) => (a < 0 ? 0 : FLICK[Math.floor(a * 30 + 1e-4)] ?? 0);
const NIGHT = hex("#04030a"), DUST = hex("#6e6382"), ASH = hex("#5b5566"), STONE = ["#655b7a", "#4a4263", "#342d45"].map(hex);
const S1 = STROKES[0].t;
function cracks(R) {
const out = [];
const grow = (x, y, a, len, w, d, depth) => {
const pts = [[x, y, d]];
for (let s = 0; s < len; s += 1.5) {
a += R.range(-0.32, 0.32);
x += Math.cos(a) * 1.5;
y = clamp(y + Math.sin(a) * 0.45, 0, 5);
d += 1.5;
pts.push([x, y, d]);
if (depth < 2 && s > 3 && R.chance(0.09)) grow(x, y, a + R.sign() * R.range(0.5, 1.2), (len - s) * R.range(0.3, 0.6), w * 0.6, d, depth + 1);
}
out.push({ pts, w });
};
for (let i = 0; i < 6; i++) grow(R.range(-1, 1), R.range(0, 1), i % 2 ? R.range(-0.5, 0.7) : Math.PI + R.range(-0.7, 0.5), REACH * R.range(0.55, 1), 1, 0, 0);
return out;
}
function sigil(p, t, C, k, near) {
const reveal = clamp(t / 0.22), spin = t * 0.8, burnt = t > S1 ? t - S1 : -1;
if (burnt > 0.45) return;
const a0 = burnt < 0 ? 1 : burnt < 0.07 ? 1 : 1 - (burnt - 0.07) / 0.38, hot = burnt >= 0 && burnt < 0.07;
const on = (a) => Math.sin(a) >= 0 === near;
const from = (a) => Math.abs((((a - Math.PI / 2) % TAU) + TAU + Math.PI) % TAU - Math.PI) / Math.PI;
for (let i = 0; i < 22; i++) {
const a = (i / 22) * TAU + spin;
if (!on(a) || from(a) > reveal) continue;
for (const da of [0, 0.06, 0.12]) {
const x = Math.cos(a + da) * RX, y = Math.sin(a + da) * RX * SY;
p.dot(x, y, hot ? WHITE : near ? (k > 0.7 ? C[6] : C[5]) : k > 0.7 ? C[4] : C[3], a0);
if (near) p.dot(x, y + 1, hot ? C[6] : C[2], a0);
}
if (i % 3 === 0) p.glow(Math.cos(a) * RX, Math.sin(a) * RX * SY, 5, C[4], 0.3 * k * a0);
}
for (let j = 0; j < 4; j++) {
const a = spin * -0.5 + (j * TAU) / 4 + Math.PI / 4;
if (!on(a) || reveal < 1) continue;
p.line(Math.cos(a) * (RX - 5), Math.sin(a) * (RX - 5) * SY, Math.cos(a) * (RX + 5), Math.sin(a) * (RX + 5) * SY, hot ? WHITE : near ? C[6] : C[4], a0);
}
if (t > 0.3)
for (let a = 0; a < TAU; a += 0.09) {
if (!on(a)) continue;
p.dot(Math.cos(a) * 14, Math.sin(a) * 14 * SY, hot ? WHITE : near ? C[4] : C[2], a0 * clamp((t - 0.3) / 0.12));
}
if (near && burnt < 0) {
const pulse = 0.6 + 0.4 * Math.sin(t * (10 + 30 * k));
p.px(0, 0, k > 0.5 ? WHITE : C[6]);
for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) p.px(dx, dy, C[5]);
p.glow(0, -1, 10 + 10 * k, C[5], 0.3 + 0.4 * k * pulse);
}
}
function keep(b) {
const paths = [];
for (const q of b.paths) {
const pts = [];
for (const pt of q.pts) {
if (Math.abs(pt[0]) > W - 5 || pt[1] > -3 || pt[1] < TOP + 6) break;
pts.push(pt);
}
if (q.w >= 1 || pts.length > 3) paths.push({ w: q.w, pts: q.w >= 1 ? q.pts : pts });
}
return { paths };
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: o.sparks }), hot = new Particles({ rng: R, ground: floor }), lights = new Lights();
const X0 = R.range(8, 18) * (R.chance(0.5) ? 1 : -1);
const main = keep(zigzag(R, X0, TOP, 0, -1, 0.17, 0.5)), trunk = main.paths[0].pts;
const drift = (dx) => (x, y) => [x + dx * Math.sin((Math.PI * y) / TOP), y];
const bolts = [main, bend({ paths: [{ pts: trunk, w: 1 }] }, drift(1.5)), bend({ paths: [{ pts: trunk, w: 1 }] }, drift(3))];
const chan = (i) => bolts[i].paths[0].pts, last = STROKES[STROKES.length - 1], end = chan(STROKES.length - 1);
const tree = cracks(R);
const gone = end.map(([, y], i) => last.t + 0.25 + 0.75 * (0.55 * rand(o.seed, i, 5) + 0.45 * (1 - y / TOP)));
let t = 0, struck = -1;
const now = () => {
for (let i = STROKES.length - 1; i >= 0; i--) if (t >= STROKES[i].t) return { i, s: STROKES[i], a: t - STROKES[i].t, k: level(t - STROKES[i].t) * STROKES[i].k };
return null;
};
const charge = () => clamp(t / S1) ** 1.5;
const heatAt = () => (struck < 0 ? 0 : Math.max(...STROKES.slice(0, struck + 1).map((s) => s.k * Math.pow(clamp(1 - (t - s.t) / 1.6), 1.4))));
return {
update(dt) {
t += dt;
for (const [i, s] of STROKES.entries()) {
if (struck >= i || t < s.t) continue;
struck = i;
const k = s.k;
lights.add(0, -50, 120, C[4], 0.55 * k, 0.4);
lights.add(0, -3, 24, WHITE, 0.5 * k, 0.1);
for (let j = 0; j < Math.round(44 * k); j++) {
const a = -Math.PI / 2 + R.range(-1.3, 1.3), sp = R.range(110, 320) * (0.65 + 0.35 * k);
ps.spawn(P.SPARK, R.range(-1.5, 1.5), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.2, 0.55));
}
for (let j = 0; j < Math.round(12 * k); j++) {
const a = -Math.PI / 2 + R.range(-1.2, 1.2), sp = R.range(70, 220);
hot.spawn(P.SPARK, R.range(-2, 2), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.5, 1));
}
for (let j = 0; j < Math.round(5 * k); j++) hot.spawn(P.EMBER, R.range(-4, 4), -2, R.range(-25, 25), -R.range(30, 80), R.range(0.8, 1.5));
for (let j = 0; j < Math.round(18 * k); j++) {
const a = -Math.PI / 2 + R.range(-1.1, 1.1), sp = R.range(50, 190);
ps.spawn(P.GRIT, R.range(-3, 3), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1, 1.5), R.pick(STONE), R.chance(0.35) ? 2 : 1);
}
for (let j = 0; j < 8; j++) ps.spawn(P.DUST, R.range(-3, 3), -1, R.sign() * R.range(30, 110), -R.range(4, 24), R.range(0.4, 0.8), DUST, R.range(1.5, 3));
for (let j = 0; j < Math.round(4 * k); j++) ps.spawn(P.SMOKE, R.range(-8, 8), -4, R.range(-10, 10), -R.range(10, 25), R.range(1.1, 1.6), mix(ASH, C[2], 0.3), R.range(3, 6), R.range(0.05, 0.25));
}
if (struck >= 0 && t < 1.7 && R.chance(6 * dt)) ps.spawn(P.SMOKE, R.range(-8, 8), -2, R.range(-4, 4), -R.range(9, 17), R.range(1, 1.3), 0, R.range(2, 3.5));
for (let i = 0; i < gone.length - 1; i++)
if (gone[i] <= t && gone[i] > t - dt && rand(o.seed, i, 6) < 0.5) {
const [x, y] = end[i];
ps.spawn(P.MOTE, x, y, R.range(-8, 8), R.range(6, 22), R.range(0.4, 0.8), R.chance(0.5) ? C[5] : C[4], R.range(0.5, 0.9));
}
ps.update(dt);
hot.update(dt);
lights.update(dt);
},
drawBack(p) {
const dark = 0.5 * smooth(0.46, 0.66, t) * (1 - smooth(S1 - 0.01, S1 + 0.02, t));
if (dark > 0.01)
for (let y = -228; y < 36; y++)
for (let x = -W; x < W; x++) {
const d = Math.hypot(x / W, (y + 96) / 132), a = dark * (1 - smooth(0.55, 1, d));
if (a > 0.01) p.blend(x + 0.5, y + 0.5, NIGHT, a);
}
sigil(p, t, C, charge(), false);
if (struck >= 0) {
const s = now(), front = REACH * ease.outCubic(clamp((t - S1) / 0.35)), T0 = heatAt(), fade = 1 - smooth(2.3, 2.95, t);
const elec = s.a < 0.14 ? s.s.k * (1 - s.a / 0.14) : 0;
for (const br of tree)
for (const [x, y, d] of br.pts) {
if (d > front) break;
const q = d / REACH, n = rand(Math.round(x * 2), Math.round(y * 2), 9), fresh = d > front - 6 && front < REACH;
const T = T0 * (1.15 - q) * (br.w < 1 ? 0.8 : 1) - n * 0.25, c = fresh || (elec > 0.3 && n < 0.85) ? (q < 0.5 ? WHITE : C[6]) : heat(T) || SOOT2;
p.dot(x, y + 1, SOOT, fade);
p.dot(x, y, c, fade);
if (br.w >= 1 && d < 9) p.dot(x, y + 2, SOOT, fade);
if ((fresh || elec > 0.3) && (Math.round(d) & 3) === 0) p.glow(x, y, 7, C[5], 0.4);
else if (T > 0.2 && (Math.round(d) & 3) === 0) p.glow(x, y, 5, c, 0.2 * T);
}
scorch(p, 0, 0, 12, T0, fade);
if (T0 > 0) p.glow(0, -2, 34, heat(0.55), 0.3 * T0);
}
ps.draw(p, "back");
hot.draw(p, "back");
},
draw(p) {
const s = now(), f = Math.floor(t * 30 + 1e-4), k = charge();
sigil(p, t, C, k, true);
if (t > 0.15 && t < S1) {
const r = rng(o.seed, 61, f);
for (let i = 0; i < Math.round(1 + 4 * k); i++) {
const a = r.range(0, TAU), x = Math.cos(a) * RX, y = Math.sin(a) * RX * SY;
crackle(p, zigzag(r, x, y, x + r.range(-2.5, 2.5), y - r.range(4, 9) * (0.6 + k), 0.45, 0.3), 0.45 + 0.4 * k, C, 0.3);
}
p.glow(0, -2, 36, C[4], 0.12 + 0.3 * k);
}
if (t >= LEAD0 && t < S1) {
const u = clamp((t - LEAD0) / (S1 - LEAD0)), st = Math.min(STEPS, Math.floor(u * STEPS) + 1), fresh = 1 - ((u * STEPS) % 1);
const reach = TOP + (MEET - TOP) * Math.pow(st / STEPS, 1.2), prev = TOP + (MEET - TOP) * Math.pow((st - 1) / STEPS, 1.2);
for (const q of main.paths) {
const tk = q.w >= 1;
for (let i = 0; i < q.pts.length - 1; i++) {
const [ax, ay] = q.pts[i], [bx, by] = q.pts[i + 1];
if (by > reach) {
if (ay <= reach && i > 0) (p.px(ax, ay, WHITE), p.glow(ax, ay, 7, C[5], 0.5 * fresh + 0.15));
break;
}
const young = by > prev;
p.line(ax, ay, bx, by, young ? (fresh > 0.4 ? (tk ? C[6] : C[5]) : C[4]) : tk ? C[3] : C[2]);
if (i % 4 === 0 && ay > TOP + 14) p.glow(ax, ay, young ? 8 : 5, C[4], young ? 0.3 * fresh + 0.1 : 0.12);
}
}
if (t > 0.62) {
const h = -MEET * ease.outQuad((t - 0.62) / (S1 - 0.62)), r = rng(o.seed, 77, f);
const b = zigzag(r, 0, -1, r.range(-2, 2), -Math.max(3, h), 0.3, 0.3), tip = b.paths[0].pts.at(-1);
crackle(p, b, 0.85, C, 0.45);
p.px(tip[0], tip[1], WHITE);
p.glow(tip[0], tip[1], 9, C[5], 0.5);
}
}
const next = STROKES.find((q) => q.t > t);
if (next && next !== STROKES[0] && t > next.t - 0.06) {
const tr = chan(STROKES.indexOf(next)), u = (t - (next.t - 0.06)) / 0.06, i1 = Math.floor(u * tr.length);
trace(p, tr, C[3], 1);
trace(p, tr, C[6], 1, i1 - 18, i1);
for (let i = Math.max(0, i1 - 18); i < Math.min(tr.length, i1); i += 4) if (tr[i][1] > TOP + 14) p.glow(tr[i][0], tr[i][1], 9, C[4], 0.35);
} else if (s && s.k > 0) {
const hero = s.i === 0 && s.a < 1 / 30;
stroke(p, bolts[s.i], s.k, C, s.i === 0 ? 1.5 : 1.2, { hero, core: s.k > 0.6 ? (hero ? 1.2 : 0.8) : 0, minY: TOP + 14 });
const r = 4.5 * s.k;
p.circle(0, -1, r + 1.5, C[2]);
p.circle(0, -1, r + 0.5, C[5]);
p.circle(0, -1, r * 0.65, WHITE);
if (s.a < 0.07) sparkle(p, 0, -2, Math.round(12 * s.k * (1 - s.a / 0.07)), C[6], C[4], 0.25);
p.glow(0, -16, 96, C[3], 0.42 * s.k);
p.glow(0, -3, 22, C[5], 0.3 * s.k);
if (hero) p.glow(X0 * 0.5, -110, 170, C[3], 0.3);
} else if (s) {
const crumble = s.i === STROKES.length - 1, cool = clamp((s.a - 0.23) / 0.45), tr = chan(s.i);
for (let i = 0; i < tr.length - 1; i++) {
if (crumble && t >= gone[i]) continue;
const h = crumble ? 1 - clamp((t - last.t - 0.23) / (gone[i] - last.t - 0.23)) : 1 - cool;
p.line(tr[i][0], tr[i][1], tr[i + 1][0], tr[i + 1][1], h > 0.7 ? C[5] : h > 0.4 ? C[4] : h > 0.15 ? C[3] : C[2]);
if (i % 6 === 0 && h > 0.3 && tr[i][1] > TOP + 14) p.glow(tr[i][0], tr[i][1], 6, C[4], 0.15 * h);
}
}
if (s && s.a < 0.4) {
const r = rng(o.seed, 91, f), run = s.i === 0 ? REACH * ease.outCubic(clamp(s.a / 0.35)) : REACH * clamp(s.a / 0.22);
for (const br of tree) {
if (br.w < 1 || r.next() < 0.3) continue;
const i1 = br.pts.findIndex(([, , d]) => d > run), j1 = i1 < 0 ? br.pts.length : i1, j0 = Math.max(0, j1 - r.int(7, 13));
const pts = br.pts.slice(j0, j1).map(([x, y]) => [x + r.range(-0.6, 0.6), y - 1.5 - r.range(0, 2.5)]);
if (pts.length > 1) crackle(p, { paths: [{ pts, w: 1 }] }, 0.9 * (1 - s.a / 0.4) + 0.1, C, 0.35);
}
}
ps.draw(p, "front");
hot.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["lightning/thunderclap"]=(function(){
const {Particles,Lights,P,PF,Rng,fit,band,flare,sparkle,clamp,smooth,ease,rng,TAU,WHITE,hex,mix,READY}=CORE;
const {VOLT,PLASMA,zigzag,stroke,crackle,scorch}=_lib_lightning__lib_js;
const meta = {
name: "Thunderclap",
desc: "A thunderclap round the caster: a white flash, forked bolts burst out and stab the floor, a heavy shock ring tears across the ground raising dust and grit, sparks streak away.",
tags: ["lightning", "electric", "nova", "aoe", "spell", "shockwave", "one-shot"],
size: [288, 156],
origin: [144, 124],
duration: 1.9,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: { palette: VOLT, sparks: PLASMA, reach: 104, seed: 6 },
};
const WIDE = { turn: 1.15, crouch: 5, lean: -1, fx: -15, fy: -33, bx: 15, by: -33, ffx: -7, fbx: 8 };
const CLAP_ = { turn: 1.15, y: -2, crouch: 0, fx: -1, fy: -45, bx: 1, by: -45, ffx: -3, ffy: -5, fbx: 4, fby: -5 };
const act = {
onBody: true,
follow: 0,
target: { x: 104 },
poses: [
[-0.46, READY],
[-0.18, WIDE],
[0.08, { ...WIDE, crouch: 6 }],
[0.12, CLAP_, "snap"],
[0.55, { ...CLAP_, y: 0, ffy: -4, fby: -4, crouch: 1 }],
[1.05, { turn: 1, crouch: 3, fx: -10, fy: -28, bx: 11, by: -28, ffx: -4, fbx: 5 }],
[1.7, READY],
],
hits: [
{ t: 0.12, stop: 0.13, shake: 0.3, amp: 3, target: false },
{ t: 0.42, push: 2, straw: 14, y: -8, skin: "shock", shiver: 0.5 },
{ t: 1.2, push: 0, straw: 0, flash: 0, skin: null },
],
};
const CLAP = 0.12, CY = -22, BK = [1, 0.7, 0.95, 0.5, 0.8, 0.3];
const DUST = hex("#6e6382"), STONE = ["#655b7a", "#4a4263", "#342d45"].map(hex), ASH = hex("#5b5566");
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), REACH = o.reach, floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: o.sparks }), hot = new Particles({ rng: R, ground: floor }), lights = new Lights();
const bolts = Array.from({ length: 8 }, (_, i) => {
const down = i % 2 === 0, side = i % 4 < 2 ? -1 : 1, a = down ? (side > 0 ? R.range(0.35, 0.75) : Math.PI - R.range(0.35, 0.75)) : side > 0 ? -R.range(0.15, 1.2) : Math.PI + R.range(0.15, 1.2);
const L = down ? -CY / Math.sin(a) : R.range(40, 62), x1 = Math.cos(a) * L, y1 = down ? 0 : CY + Math.sin(a) * L;
return { down, x1, y1, t0: CLAP + R.range(0, 0.06) };
});
const front = (t) => (t < CLAP ? 0 : 8 + (REACH - 8) * ease.outCubic(clamp((t - CLAP) / 0.5)));
let t = 0, clapped = false;
const landed = bolts.map(() => false);
return {
update(dt) {
t += dt;
if (t < CLAP && R.chance(60 * dt)) {
const a = R.range(0, TAU), d = R.range(16, 30), T = R.range(0.07, 0.1), v = (d * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, Math.cos(a) * d, CY + Math.sin(a) * d * 0.8, -Math.cos(a) * v, -Math.sin(a) * v * 0.8, T, R.chance(0.5) ? C[6] : C[5]);
}
if (t >= CLAP && !clapped) {
clapped = true;
lights.add(0, CY - 10, 100, C[4], 0.65, 0.45);
lights.add(0, CY, 26, WHITE, 0.5, 0.07);
for (let i = 0; i < 64; i++) {
const a = R.range(0, TAU), sp = R.range(170, 380) * (Math.sin(a) > 0.4 ? 0.5 : 1);
ps.spawn(P.SPARK, Math.cos(a) * 6, CY + Math.sin(a) * 6, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.2, 0.55));
}
for (let i = 0; i < 8; i++) ps.spawn(P.SMOKE, R.range(-8, 8), CY + R.range(-6, 6), R.range(-25, 25), -R.range(10, 30), R.range(0.8, 1.3), mix(ASH, C[4], 0.3), R.range(4, 7), R.range(0.05, 0.2));
}
for (const [i, b] of bolts.entries())
if (b.down && !landed[i] && t >= b.t0) {
landed[i] = true;
lights.add(b.x1, -4, 46, C[4], 0.7, 0.25);
for (let j = 0; j < 12; j++) {
const a = -Math.PI / 2 + R.range(-1.2, 1.2), sp = R.range(70, 240);
ps.spawn(P.SPARK, b.x1, -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.2, 0.5));
}
for (let j = 0; j < 5; j++) hot.spawn(P.SPARK, b.x1 + R.range(-2, 2), -1, R.range(-80, 80), -R.range(60, 180), R.range(0.4, 0.8));
}
const fr = front(t);
if (t > CLAP && t < CLAP + 0.5)
for (const s of [-1, 1]) {
if (R.chance(70 * dt)) ps.spawn(P.SMOKE, s * fr + R.range(-3, 3), -R.range(1, 4), s * R.range(10, 40), -R.range(5, 20), R.range(0.6, 1.1), DUST, R.range(3, 6) * (1 - 0.4 * (fr / REACH)), 0, PF.BIG);
if (R.chance(50 * dt)) ps.spawn(P.GRIT, s * fr, -1, s * R.range(10, 60), -R.range(60, 180), R.range(0.8, 1.3), R.pick(STONE), R.chance(0.3) ? 2 : 1);
}
ps.update(dt);
hot.update(dt);
lights.update(dt);
},
drawBack(p) {
for (const b of bolts) if (b.down && t >= b.t0) scorch(p, b.x1, 0, 9, Math.pow(clamp(1 - (t - b.t0) / 1.1), 1.3), 1 - smooth(1.4, 1.85, t));
const u = (t - CLAP) / 0.5;
if (u > 0 && u < 1) band(p, 0, 0.5, front(t), 0.18, Math.max(2, 16 * (1 - u)), 1.25 - u, [C[1], C[2], C[4], C[6]], (g) => Math.sin(g) < 0, u < 0.15);
ps.draw(p, "back");
hot.draw(p, "back");
},
draw(p) {
const f = Math.floor(t * 30 + 1e-4), u = (t - CLAP) / 0.5, A = o.actor;
const a = t - CLAP;
if (a >= 0 && a < 0.07) p.mask(A.mask, A.x, A.y, a < 0.035 ? WHITE : C[6]);
if (a >= 0 && a < 0.2) {
const q = a / 0.2;
flare(p, 0, CY, 44 * Math.pow(1 - q, 1.4), 1 - q, C);
if (q < 0.35) p.circle(0, CY, 10 * (1 - q * 2) + 2, WHITE);
p.glow(0, CY, 44, C[5], 0.32 * (1 - q));
}
for (const [i, b] of bolts.entries()) {
const ba = Math.floor((t - b.t0) * 30 + 1e-4);
if (t < b.t0 || ba >= BK.length) continue;
const r = rng(o.seed, 3, i, ba >> 1);
stroke(p, zigzag(r, 0, CY, b.x1, b.y1, 0.25, b.down ? 0.5 : 0.8), BK[ba], C, ba === 0 ? 1 : 0.8, { hero: ba === 0 });
if (b.down) {
p.circle(b.x1, -1, 3 * BK[ba] + 1, C[5]);
p.px(b.x1, -1, WHITE);
p.glow(b.x1, -3, 20, C[5], 0.5 * BK[ba]);
} else if (ba < 2) sparkle(p, b.x1, b.y1, 4, C[6], C[4], 0.4);
}
if (u > 0 && u < 1) {
band(p, 0, 0.5, front(t), 0.18, Math.max(2, 16 * (1 - u)), 1.25 - u, [C[1], C[2], C[4], C[6]], (g) => Math.sin(g) >= 0, u < 0.15);
for (const s of [-1, 1]) p.glow(s * front(t), -3, 28, C[4], 0.45 * (1 - u));
const ua = (t - CLAP) / 0.26;
const ra = 8 + 60 * ease.outCubic(ua);
if (ua < 1) p.ring(0, CY, ra, Math.max(1, 2 * (1 - ua)), ua < 0.25 ? C[5] : ua < 0.6 ? C[4] : C[3], (v, g) => (CY + Math.sin(g) * ra > -1 ? 0 : 0.85 - 0.85 * ua));
}
if (a > 0.2 && a < 0.9) {
const r = rng(o.seed, 9, f), k = 1 - (a - 0.2) / 0.7;
if (r.next() < 0.8) {
const x0 = r.range(-14, 14), y0 = r.range(-34, -4), b = r.range(0, TAU), l = r.range(6, 13);
crackle(p, zigzag(r, x0, y0, x0 + Math.cos(b) * l, y0 + Math.sin(b) * l, 0.4, 0.3), 0.85 * k + 0.1, C, 0.35);
}
}
ps.draw(p, "front");
hot.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["lightning/zap-hit"]=(function(){
const {Particles,Lights,P,Rng,fit,clamp,smooth,rng,TAU,WHITE,hex,mix}=CORE;
const {VOLT,zigzag,stroke,crackle}=_lib_lightning__lib_js;
const meta = {
name: "Zap hit",
desc: "A contact zap: an arc snaps in from the left, the hit point overloads into a knot of tiny crackling zigzags, a fern of burn marks glows outward, sparks jink away, ozone puffs.",
tags: ["lightning", "electric", "hit", "impact", "combat", "directional", "one-shot"],
size: [144, 112],
origin: [76, 56],
duration: 0.9,
loop: false,
fps: 30,
bg: "dark",
options: { palette: VOLT, seed: 3 },
};
const SNAP = 0.05, ASH = hex("#6a6680");
function fern(R) {
const out = [];
const grow = (x, y, a, len, w, d, depth) => {
const pts = [[x, y, d]];
let side = R.sign();
for (let s = 0; s < len; s += 1.4) {
a += R.range(-0.3, 0.3);
x += Math.cos(a) * 1.4;
y += Math.sin(a) * 1.4;
d += 1.4;
pts.push([x, y, d]);
if (depth < 2 && s > 2 && R.chance(0.24)) {
side = -side;
grow(x, y, a + side * R.range(0.55, 1.05), (len - s) * R.range(0.3, 0.55), w * 0.6, d, depth + 1);
}
}
out.push({ pts, w });
};
for (let i = 0; i < 6; i++) grow(0, 0, (i / 6) * TAU + R.range(-0.35, 0.35), R.range(18, 32), 1, 0, 0);
return out;
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), ps = new Particles({ rng: R }), lights = new Lights();
const tree = fern(R), Y0 = R.range(-14, 6);
const kinked = Array.from({ length: 16 }, () => {
const a = R.range(-1.2, 1.2) + (R.chance(0.7) ? 0 : Math.PI), sp = R.range(130, 250);
return { x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: R.range(0.2, 0.36), age: -SNAP, next: R.range(0.02, 0.05), trail: [] };
});
let t = 0, hit = false;
return {
update(dt) {
t += dt;
if (!hit && t >= SNAP) {
hit = true;
lights.add(0, 0, 60, C[4], 0.7, 0.3);
lights.add(0, 0, 14, WHITE, 0.5, 0.07);
for (let i = 0; i < 3; i++) ps.spawn(P.SMOKE, R.range(-3, 5), R.range(-4, 2), R.range(-5, 8), -R.range(8, 16), R.range(0.55, 0.75), mix(ASH, C[4], 0.3), R.range(2.5, 3.8), R.range(0.08, 0.16));
}
for (const s of kinked) {
if ((s.age += dt) < 0 || s.age >= s.life) continue;
if ((s.next -= dt) <= 0) {
s.next = R.range(0.025, 0.055);
const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx) + R.sign() * R.range(0.6, 1.3);
s.vx = Math.cos(a) * sp;
s.vy = Math.sin(a) * sp;
s.trail.push([s.x, s.y]);
if (s.trail.length > 4) s.trail.shift();
}
s.vx -= s.vx * 3 * dt;
s.vy -= s.vy * 3 * dt - 140 * dt;
s.x += s.vx * dt;
s.y += s.vy * dt;
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
if (t < SNAP) return;
const cool = smooth(0.45, 0.85, t), fade = 1 - smooth(0.78, 0.88, t);
for (const br of tree)
for (let i = 1; i < br.pts.length; i++) {
const [x0, y0] = br.pts[i - 1], [x, y, d] = br.pts[i], age = t - SNAP - d / 260;
if (age < 0) break;
const k = Math.exp(-age / 0.22) - cool * 0.3, c = k > 0.75 ? WHITE : k > 0.45 ? C[6] : k > 0.25 ? C[5] : k > 0.1 ? C[4] : k > -0.05 ? C[2] : C[1];
p.line(x0, y0, x, y, c, fade);
if (br.w >= 1 && d < 9) p.line(x0 + 1, y0, x + 1, y, k > 0.45 ? C[5] : C[2], fade);
if ((i & 3) === 0 && k > 0) p.glow(x, y, 5, C[5], 0.35 * k * fade);
}
ps.draw(p, "back");
},
draw(p) {
const f = Math.floor(t * 30 + 1e-4);
if (t < 0.32) {
const r = rng(o.seed, 2, f), b = zigzag(r, -66, Y0, 0, 0, 0.22, 0.35), u = clamp(t / SNAP);
const k = t < SNAP ? 1 : t < 0.2 ? (f % 2 ? 0.7 : 1) : 0.55 * (1 - (t - 0.2) / 0.12);
stroke(p, u < 1 ? { paths: [b.paths[0]] } : b, k, C, t < SNAP + 0.034 ? 0.95 : 0.7, { upTo: u, hero: t >= SNAP && t < SNAP + 0.034 });
if (u < 1) {
const tp = b.paths[0].pts, [hx, hy] = tp[Math.floor(u * (tp.length - 1))];
p.circle(hx, hy, 2, WHITE);
p.glow(hx, hy, 14, C[5], 0.6);
}
}
if (t >= SNAP && t < 0.45) {
const a = (t - SNAP) / 0.4, r = rng(o.seed, 5, f), R0 = 8 * (1 - a * 0.6), m = Math.round(11 * (1 - a * 0.5));
for (let i = 0; i < m; i++) {
const ang = r.range(0, TAU), d0 = r.range(0.5, R0 * 0.5), ang2 = ang + r.range(-1.2, 1.2), d1 = r.range(R0 * 0.55, R0);
crackle(p, zigzag(r, Math.cos(ang) * d0, Math.sin(ang) * d0, Math.cos(ang2) * d1, Math.sin(ang2) * d1, 0.5, 0), 0.75 * (1 - a) + 0.25, C, 0.25);
}
p.circle(0, 0, 3 * (1 - a) + 1, C[5]);
p.circle(0, 0, 2 * (1 - a) + 0.5, WHITE);
p.glow(0, 0, 20, C[4], 0.55 * (1 - a));
if (t < SNAP + 0.07) p.glow(0, 0, 9, WHITE, 0.4);
}
for (const s of kinked) {
if (s.age < 0 || s.age >= s.life) continue;
const k = 1 - s.age / s.life, path = [...s.trail, [s.x, s.y]];
for (let i = 0; i < path.length - 1; i++) p.line(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], i === path.length - 2 ? (k > 0.5 ? WHITE : C[6]) : k > 0.5 ? C[5] : C[4], 0.6 + 0.4 * (i / path.length));
p.px(s.x, s.y, k > 0.4 ? WHITE : C[5]);
p.glow(s.x, s.y, 4, C[5], 0.4 * k);
}
if (t >= SNAP) p.glow(0, 0, 40 * Math.max(0, 1 - t / 0.85), C[3], 0.45 * Math.exp(-(t - SNAP) * 5) * (f % 2 ? 0.7 : 1));
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["lightning/chain-lightning"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,clamp,smooth,ease,rng,lerp,TAU,WHITE,hex,mix,READY}=CORE;
const {VOLT,PLASMA,zigzag,bowed,stroke,crackle,trace,scorch}=_lib_lightning__lib_js;
const meta = {
name: "Chain lightning",
desc: "A bolt leaps from the caster's hand through three targets in turn; each flashes, sparks and grounds itself to the floor while the arcs between them flicker, then the chain snaps.",
tags: ["lightning", "electric", "chain", "spell", "combat", "directional", "one-shot"],
size: [248, 104],
origin: [40, 82],
duration: 1.8,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: { palette: VOLT, sparks: PLASMA, seed: 3 },
};
const AIM = { ...READY, x: -6, crouch: 4, lean: 4, fx: 16, fy: -16, bx: -6, by: -23, ffx: 11, fbx: -9 };
const BACK = { ...READY, x: -6, crouch: 4, lean: -3, fx: -5, fy: -32, bx: 8, by: -24, armsFront: true, ffx: 9, fbx: -7 };
const zap = (at, t, stop = 0.03) => ({ t, at, stop, push: 1.2, straw: 6, skin: "shock", shiver: 0.7, y: -22 });
const act = {
targets: [{ x: 58 }, { x: 104 }, { x: 150 }],
poses: [
[-0.46, { ...READY, x: -6 }],
[-0.22, BACK],
[0, { ...BACK, crouch: 5 }],
[0.04, AIM, "snap"],
[0.7, { ...AIM, crouch: 3 }],
[1.35, { ...AIM, crouch: 3, fy: -18 }],
[1.8, { ...READY, x: -6 }],
],
hits: [
zap(0, 0.05),
zap(1, 0.14),
{ ...zap(2, 0.23, 0.07), shake: 0.14, amp: 1 },
{ t: 1.35, push: 0, straw: 0, flash: 0, skin: null },
],
};
const HAND = [10, -16], HOPS = [[58, -22], [104, -30], [150, -19]];
const WIND = 0.12, LEAP = 0.05, GAP = 0.075, HOLD = 0.78, BREAK = 0.16, ASH = hex("#5b5566");
const on = (i) => WIND + i * GAP + LEAP; // when link i lands on its target
const off = (i) => HOLD + i * 0.05; // when it starts to give out
function level(i, t) {
const a = t - on(i);
if (a < 0) return 0;
const hum = a < 0.1 ? [1, 0.55, 1][Math.floor(a * 30)] ?? 1 : 0.78 + 0.22 * Math.sin(t * 61 + i) * Math.sin(t * 23 + i * 2);
const b = t - off(i);
return b < 0 ? hum : b < BREAK ? hum * (1 - b / BREAK) * (Math.floor(b * 60) % 3 === 1 ? 0.5 : 1) : 0;
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: o.sparks }), hot = new Particles({ rng: R, ground: floor }), lights = new Lights();
const pts = [HAND, ...HOPS], hit = HOPS.map(() => false), popped = HOPS.map(() => false);
const ground = HOPS.map(([x]) => x + R.range(-5, 5));
let t = 0;
const shape = (i, f, salt = 0) => {
const r = rng(o.seed, 31 + salt, i, f), [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
return bowed(r, x0, y0, x1, y1, -L * r.range(0.05, 0.15), 0.2, 0.08);
};
return {
update(dt) {
t += dt;
if (t < WIND && R.chance(70 * dt)) {
const a = R.range(0, TAU), d = R.range(10, 24), T = R.range(0.06, 0.1), v = (d * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, HAND[0] + Math.cos(a) * d, HAND[1] + Math.sin(a) * d, -Math.cos(a) * v, -Math.sin(a) * v, T, R.chance(0.5) ? C[6] : C[5]);
}
for (const [i, [x, y]] of HOPS.entries()) {
if (!hit[i] && t >= on(i)) {
hit[i] = true;
const [px, py] = pts[i], dir = Math.atan2(y - py, x - px);
lights.add(x, y, 56, C[4], 0.85, 0.22);
lights.add(x, y, 16, WHITE, 0.7, 0.08);
if (i === 0) lights.add(HAND[0], HAND[1], 40, C[4], 0.6, 0.15);
for (let j = 0; j < 18; j++) {
const a = R.chance(0.6) ? dir + R.range(-1.1, 1.1) : R.range(0, TAU), sp = R.range(70, 230);
ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.15, 0.4));
}
for (let j = 0; j < 5; j++) hot.spawn(P.SPARK, x + R.range(-2, 2), y + 2, R.range(-50, 50), R.range(-60, 20), R.range(0.5, 0.9));
ps.spawn(P.STAR, x + R.range(-4, 4), y - R.range(3, 7), 0, -6, R.range(0.25, 0.4), C[6], R.range(1.5, 2.5));
for (let j = 0; j < 2; j++) ps.spawn(P.SMOKE, x + R.range(-4, 4), y + R.range(-2, 3), R.range(-6, 6), -R.range(8, 16), R.range(0.7, 1), mix(ASH, C[2], 0.35), R.range(2, 3.5), R.range(0.1, 0.25));
}
if (hit[i] && t < off(i)) {
if (R.chance(9 * dt)) {
const u = R.next(), [x0, y0] = pts[i];
ps.spawn(P.SPARK, lerp(x0, x, u), lerp(y0, y, u) - 2, R.range(-60, 60), R.range(-90, 20), R.range(0.1, 0.25));
}
if (R.chance(7 * dt)) ps.spawn(P.SPARK, ground[i], -1, R.range(-70, 70), -R.range(40, 140), R.range(0.12, 0.3));
if (R.chance(2 * dt)) hot.spawn(P.SPARK, x + R.range(-3, 3), y + 3, R.range(-30, 30), R.range(-30, 10), R.range(0.5, 0.8));
}
if (!popped[i] && t >= off(i) + BREAK) {
popped[i] = true;
for (let j = 0; j < 7; j++) {
const a = R.range(0, TAU), sp = R.range(40, 140);
ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, R.range(0.12, 0.3));
}
ps.spawn(P.SMOKE, x, y, R.range(-4, 4), -R.range(10, 16), R.range(0.55, 0.7), mix(ASH, C[2], 0.35), R.range(2.5, 3.5));
lights.add(x, y, 30, C[4], 0.5, 0.12);
}
}
ps.update(dt);
hot.update(dt);
lights.update(dt);
},
drawBack(p) {
for (const [i] of HOPS.entries()) {
const a = t - on(i);
if (a < 0) continue;
const T0 = Math.min(1, a / 0.2) * Math.pow(clamp(1 - (t - off(i)) / 0.7), 1.3) * 0.9;
scorch(p, ground[i], 0, 7, T0, 1 - smooth(1.35, 1.75, t));
}
ps.draw(p, "back");
hot.draw(p, "back");
},
draw(p) {
const f = Math.floor(t * 30 + 1e-4), f2 = f >> 1;
const kh = t < WIND ? t / WIND : level(0, t);
if (kh > 0.02) {
const r = (1.2 + 1.6 * kh + Math.sin(t * 53) * 0.4) * Math.min(1, kh * 1.5);
p.circle(HAND[0], HAND[1], r + 1.2, C[4]);
p.circle(HAND[0], HAND[1], r, C[6]);
p.circle(HAND[0], HAND[1], r * 0.5, WHITE);
p.glow(HAND[0], HAND[1], 18, C[4], 0.6 * kh);
if (t > WIND * 0.5) {
const r2 = rng(o.seed, 5, f), a = r2.range(0, TAU), d = r2.range(4, 8);
crackle(p, zigzag(r2, HAND[0], HAND[1], HAND[0] + Math.cos(a) * d, HAND[1] + Math.sin(a) * d, 0.4, 0.3), 0.6 * kh, C, 0.3);
}
}
for (const [i, [x, y]] of HOPS.entries()) {
const t0 = WIND + i * GAP, [x0, y0] = pts[i];
if (t >= t0 && t < on(i)) {
const u = ease.outQuad((t - t0) / LEAP), b = shape(i, -1), trunk = { paths: [b.paths[0]] };
stroke(p, trunk, 1, C, 0.75, { upTo: u });
const tp = b.paths[0].pts, [hx, hy] = tp[Math.min(tp.length - 1, Math.floor(u * (tp.length - 1)))];
p.circle(hx, hy, 2, WHITE);
p.glow(hx, hy, 16, C[5], 0.7);
}
const k = level(i, t);
if (k > 0) {
stroke(p, shape(i, f2), k, C, 0.75);
} else if (t >= off(i) + BREAK && t < off(i) + BREAK + 0.35) {
const g = 1 - (t - off(i) - BREAK) / 0.35, b = shape(i, Math.floor((off(i) + BREAK) * 15));
trace(p, b.paths[0].pts, g > 0.5 ? C[4] : C[2], g * 0.9);
}
const a = t - on(i);
if (a >= 0 && a < 0.09) {
const q = a / 0.09;
p.circle(x, y, 6 * (1 - q) + 1.5, C[5]);
p.circle(x, y, 5 * (1 - q), WHITE);
sparkle(p, x, y, Math.round(10 * (1 - q)), C[6], C[4], 0.6);
}
if (k > 0.05) {
const r = (2.6 + Math.sin(t * 47 + i) * 0.7) * k;
p.circle(x, y, r + 1.5, C[2]);
p.circle(x, y, r + 0.7, C[5]);
p.circle(x, y, r * 0.6, WHITE);
p.glow(x, y, 26, C[4], 0.6 * k);
p.glow(x, y, 8, C[6], 0.5 * k);
const r2 = rng(o.seed, 11, i, f);
for (let j = 0; j < (t - on(i) < 0.12 ? 2 : 1); j++) {
const a0 = r2.range(0, TAU), a1 = a0 + r2.sign() * r2.range(0.5, 1), d0 = r2.range(4, 6), d1 = r2.range(5, 8);
crackle(p, zigzag(r2, x + Math.cos(a0) * d0, y + Math.sin(a0) * d0, x + Math.cos(a1) * d1, y + Math.sin(a1) * d1, 0.35, 0), r2.range(0.45, 0.7) * k, C, 0.25);
}
if (r2.next() < 0.3 * k) {
const gx = ground[i] + r2.range(-3, 3);
crackle(p, zigzag(r2, x + r2.range(-2, 2), y + 3, gx, -0.5, 0.3, 0.35), 0.75 * k, C, 0.35);
p.glow(gx, -1, 12, C[5], 0.5 * k);
p.px(gx, -1, WHITE);
}
}
}
ps.draw(p, "front");
hot.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["ice/frost-nova"]=(function(){
const {Particles,Bits,Lights,P,B,Rng,fit,crystal,band,flare,clamp,smooth,ease,rand,TAU,WHITE,READY}=CORE;
const meta = {
name: "Frost nova",
desc: "Frost spirals into a spinning snowflake, then a wave blooms three rings of ice crystals round the caster; snow drifts, frost creeps, and the ice melts back into the floor.",
tags: ["ice", "nova", "aoe", "frost", "magic", "one-shot"],
size: [288, 192],
origin: [144, 150],
duration: 3.4,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: { palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"], reach: 104, seed: 4 },
};
const HIGH = { turn: 1.15, crouch: 0, fx: -7, fy: -44, bx: 8, by: -44, ffx: -5, fbx: 6 };
const SLAM = { turn: 1.15, crouch: 8, lean: 3, fx: -9, fy: -8, bx: 11, by: -8, ffx: -8, fbx: 9 };
const EASE = { turn: 1, crouch: 2, fx: -8, fy: -17, bx: 9, by: -17, ffx: -4, fbx: 5 };
const act = {
target: { x: 76 },
poses: [
[-0.34, READY],
[-0.04, { ...HIGH, crouch: 2, fy: -36, by: -36 }],
[0.36, HIGH],
[0.42, SLAM, "snap"],
[0.9, { ...SLAM, crouch: 7 }],
[1.9, { ...SLAM, crouch: 6 }],
[2.6, EASE],
[3.4, READY],
],
hits: [
{ t: 0.42, stop: 0.1, shake: 0.26, amp: 2, target: false },
{ t: 0.66, push: 0.9, straw: 6, y: -10, skin: "ice", shiver: 1.7 },
{ t: 2.9, push: 0.2, straw: 0, flash: 0, skin: null },
],
dust: [{ t: 0.42, x: 10, n: 5, dir: 1, c: "#d8f2ff" }, { t: 0.42, x: -10, n: 5, dir: -1, c: "#d8f2ff" }],
};
const CHARGE = 0.42, SPREAD = 0.62, HOLD = 1.95, MELT = 0.7, CORE_Y = -24;
const RINGS = [
{ q: [0.15, 0.24], h: [24, 32], w: [10, 13], n: 2, kids: 2 },
{ q: [0.36, 0.52], h: [13, 19], w: [7, 9], n: 3, kids: 1 },
{ q: [0.62, 0.9], h: [5, 10], w: [4, 6], n: 4, kids: 0 },
];
function frost(p, C, x0, x1, reach, a, edge) {
for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
const d = Math.abs(x + 0.5), q = d / reach, k = clamp((a * 1.15 - q) / 0.15);
if (k <= 0) continue;
const h = rand(x, 17), fresh = edge > 0 && d > edge - 3, tuft = h < 0.45 ? Math.round((1 + rand(x, 5) * 3) * (1 - q * 0.6)) : 0, D = (4 + rand(x, 11) * 4) * (1 - q * 0.5);
p.dot(x, 0, fresh || h < 0.25 ? WHITE : C[6], k);
for (let j = 1; j <= tuft; j++) p.dot(x, -j, j === tuft ? WHITE : C[5], k);
if (tuft > 1 && rand(x, 9) < 0.5) p.dot(x + (rand(x, 3) < 0.5 ? -1 : 1), -tuft + 1, C[6], k);
for (let j = 1; j <= D; j++) {
const v = j / D;
p.dot(x, j, rand(x * 31 + j, 7) < 0.06 ? WHITE : v < 0.25 ? C[6] : v < 0.55 ? C[5] : C[4], k * (1.1 - v) * (fresh ? 1.3 : 1));
}
}
}
function snowflake(p, C, x, y, L, spin, k) {
if (L < 0.8) return;
for (let i = 0; i < 6; i++) {
const a = spin + (i * TAU) / 6, ca = Math.cos(a), sa = Math.sin(a);
for (let d = 0; d <= L; d += 0.5) p.dot(x + ca * d, y + sa * d, d < L * 0.4 ? WHITE : C[6], k + 0.2);
if (L > 3)
for (const s of [-1, 1]) {
const bx = x + ca * L * 0.6, by = y + sa * L * 0.6, ba = a + s * 0.9;
for (let d = 0; d <= L * 0.35; d += 0.5) p.dot(bx + Math.cos(ba) * d, by + Math.sin(ba) * d, C[5], k);
}
}
p.px(x, y, WHITE);
p.glow(x, y, 10 + L * 3, C[5], 0.35 + 0.5 * k);
}
function create(o) {
const C = fit(o.palette, 8), DIM = [C[0], C[0], C[1], C[2], C[3], C[4], C[5], C[6]], REACH = o.reach;
const R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]], haze: C[5] });
const bits = new Bits({ ground: floor }), lights = new Lights();
const front = (t) => (t < CHARGE ? 0 : REACH * (1 - Math.pow(1 - clamp((t - CHARGE) / SPREAD), 3)));
const reachedAt = (d) => CHARGE + SPREAD * (1 - Math.cbrt(1 - Math.min(1, d / REACH)));
const sites = [];
for (const side of [-1, 1])
RINGS.forEach((ring, ri) => {
for (let i = 0; i < ring.n; i++) {
const q = ring.q[0] + ((ring.q[1] - ring.q[0]) * (i + R.range(0.2, 0.8))) / ring.n, h = R.range(...ring.h), w = R.range(...ring.w);
const parts = [{ dx: 0, h, w, lean: side * h * R.range(0.1, 0.28) }];
for (let k = 0; k < ring.kids; k++) {
const s = k % 2 ? -side : side, kh = h * R.range(0.4, 0.62);
parts.unshift({ dx: s * R.range(0.3, 0.5) * w, h: kh, w: w * 0.62, lean: s * kh * R.range(0.35, 0.6) });
}
sites.push({ x: side * q * REACH, d: q * REACH, h, back: (i + ri + (side > 0 ? 1 : 0)) % 2 === 1, t0: reachedAt(q * REACH) + R.range(0, 0.03), up: false, parts, phase: R.next() });
}
});
let t = 0, released = false;
const sink = (tt) => smooth(HOLD, HOLD + MELT, tt);
const drawCrystals = (p, back) => {
const m = sink(t);
for (const s of sites) {
if (!s.up || s.back !== back || m >= 1) continue;
const g = ease.outBack(clamp((t - s.t0) / 0.1), 2.6), white = t < s.t0 + 0.03, sw = (((t - s.t0) * 0.7 + s.phase * 3) % 1.6) / 0.5;
for (const q of s.parts)
crystal(p, s.x + q.dx, back ? -1 : 0, q.h * g * (1 - m), q.w * (1 - m * 0.3), q.lean * g * (1 - m), back ? DIM : C, { white, glint: sw <= 1 ? sw : -1 });
}
};
const ring = (p, back) => {
if (t < CHARGE) return;
const u = clamp((t - CHARGE) / (SPREAD + 0.15));
if (u >= 1) return;
band(p, 0, 0, front(t) + 2, 0.16, Math.max(2, 10 * Math.pow(1 - u, 0.7)), u < 0.75 ? 1 : (1 - u) / 0.25, C, (g) => Math.sin(g) < 0 === back, t - CHARGE < 0.1);
if (!back) for (const s of [-1, 1]) p.glow(s * (front(t) + 2), -2, 22, C[5], 0.55 * (1 - u));
};
return {
update(dt) {
t += dt;
if (t < CHARGE - 0.06) {
if (R.chance(0.9)) {
const a = R.range(0, TAU), D = R.range(26, 58), T = R.range(0.2, 0.3), v = (D * 3) / (Math.exp(3 * T) - 1);
const x = Math.cos(a) * D, y = Math.min(CORE_Y + Math.sin(a) * D * 0.8, -2), l = Math.hypot(x, y - CORE_Y) || 1;
ps.spawn(P.STREAK, x, y, (-x / l) * v, ((CORE_Y - y) / l) * v, T, R.chance(0.5) ? C[6] : C[5]);
}
if (R.chance(0.14)) {
const s = R.sign();
ps.spawn(P.VAPOUR, s * R.range(28, 60), -R.range(0, 2), -s * R.range(35, 70), -R.range(0, 3), R.range(0.35, 0.5), C[6], R.range(2, 3));
}
}
if (t >= CHARGE && !released) {
released = true;
lights.add(0, CORE_Y, 84, C[4], 0.8, 0.55);
lights.add(0, CORE_Y, 45, WHITE, 0.7, 0.12);
for (let i = 0; i < 22; i++) {
const a = R.range(-Math.PI, 0.25), sp = R.range(110, 280);
bits.add({ kind: B.SHARD, x: R.range(-3, 3), y: CORE_Y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.7, drag: 0.6, bounce: 0.3, life: R.range(0.9, 1.5), a: R.range(0, TAU), va: R.range(-20, 20), s: R.range(1.5, 3.5), c: R.pick([C[7], C[6], C[5]]) });
}
for (let i = 0; i < 14; i++) {
const a = R.range(-Math.PI, 0), sp = R.range(40, 160);
ps.spawn(P.FLAKE, 0, CORE_Y, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1.2, 1.8), R.chance(0.6) ? WHITE : C[6], R.range(0.5, 1.6));
}
}
const fr = front(t);
if (t > CHARGE && t < CHARGE + SPREAD)
for (const s of [-1, 1]) {
ps.spawn(P.VAPOUR, s * fr + R.range(-2, 2), -R.range(0, 5), s * R.range(15, 75), -R.range(2, 15), R.range(0.6, 1), R.chance(0.7) ? C[6] : C[5], R.range(3, 5.5) * (1 - 0.4 * (fr / REACH)));
if (R.chance(0.45)) ps.spawn(P.FLAKE, s * fr, -2, s * R.range(10, 45), -R.range(30, 85), R.range(1.1, 1.9), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.2));
}
for (const s of sites) {
if (!s.up && t >= s.t0) {
s.up = true;
for (let i = 0; i < 2 + Math.round(s.h / 8); i++) {
const a = -Math.PI / 2 + R.range(-1.3, 1.3), sp = R.range(60, 200) * (0.5 + s.h / 40);
bits.add({ kind: B.SHARD, x: s.x + R.range(-3, 3), y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.8, drag: 0.6, bounce: 0.3, life: R.range(0.9, 1.6), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.5, 3), c: R.pick([C[7], C[6], C[5]]) });
}
ps.spawn(P.VAPOUR, s.x, -1, R.range(-30, 30), -R.range(2, 8), R.range(0.5, 0.9), C[6], R.range(2.5, 4));
if (s.h > 10) ps.spawn(P.STAR, s.x + R.range(-3, 3), -R.range(4, s.h * 0.8), 0, -3, R.range(0.3, 0.6), C[6], R.range(1, 2.4));
}
}
if (t > CHARGE + 0.2 && t < HOLD + 0.2) {
if (R.chance(0.5)) {
const s = R.pick(sites);
if (s.up) ps.spawn(P.STAR, s.x + R.range(-3, 3), -R.range(2, s.h * 0.9), 0, -3, R.range(0.3, 0.6), R.chance(0.6) ? C[6] : WHITE, R.range(0.6, 2.2));
}
if (t < HOLD - 0.3 && R.chance(0.16)) ps.spawn(P.FLAKE, R.range(-1, 1) * fr, -R.range(40, 90), R.range(-5, 5), R.range(3, 10), R.range(1.1, 1.5), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.4));
}
if (t > HOLD && t < HOLD + MELT) {
if (R.chance(0.5)) {
const s = R.pick(sites);
bits.add({ kind: B.DRIP, x: s.x + R.range(-3, 3), y: -R.range(3, s.h * 0.6 * (1 - sink(t))), vy: 10, g: 0.6, life: 1, c: C[5] });
}
if (R.chance(0.25)) ps.spawn(P.VAPOUR, R.range(-1, 1) * REACH * 0.8, -R.range(0, 3), R.range(-10, 10), -R.range(6, 16), R.range(0.6, 1), C[5], R.range(3, 5));
}
ps.update(dt);
bits.update(dt);
lights.update(dt);
},
drawBack(p) {
const out = 1 - smooth(HOLD + 0.2, HOLD + MELT + 0.6, t), fr = front(t);
if (out > 0 && t > CHARGE) frost(p, C, -Math.max(12, fr + 1), Math.max(12, fr + 1), REACH, out, fr);
ring(p, true);
drawCrystals(p, true);
ps.draw(p, "back");
},
draw(p) {
ring(p, false);
drawCrystals(p, false);
if (t < CHARGE) {
const k = t / CHARGE, beat = 1 + 0.25 * Math.exp(-((t - CHARGE * 0.55) ** 2) / 0.002) + 0.3 * Math.exp(-((t - CHARGE * 0.85) ** 2) / 0.002);
snowflake(p, C, 0, CORE_Y, (2 + 5.5 * k * k) * beat, t * 4, k);
} else if (t < CHARGE + 0.22) {
const a = (t - CHARGE) / 0.22;
flare(p, 0, CORE_Y, 36 * Math.pow(1 - a, 1.5), 1 - a, C);
p.glow(0, CORE_Y, 46, WHITE, 0.6 * (1 - a));
}
if (t > CHARGE) {
const k = (1 - smooth(HOLD, HOLD + MELT + 0.3, t)) * (0.85 + 0.15 * Math.sin(t * 2.4)), fr = front(t);
for (let i = -3; i <= 3; i++) p.glow((i / 3.5) * fr, -4, 26, C[4], 0.16 * k);
}
bits.draw(p);
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["ice/ice-spikes"]=(function(){
const {Particles,Bits,Lights,P,B,Rng,fit,sparkle,clamp,smooth,seg,ease,rand,TAU,WHITE}=CORE;
const {Panes,endBy,blade,splitPoly}=_lib_ice__lib_js;
const meta = {
name: "Ice spikes",
desc: "A frost line races along the floor and clusters of jagged ice blades burst up behind it in a rising wave, glint, flash white together and shatter into toppling shards.",
tags: ["ice", "spikes", "ground", "wave", "directional", "magic", "one-shot"],
size: [264, 112],
origin: [24, 96],
duration: 3,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"], reach: 172, height: 56, seed: 3 },
};
const START = 0.04, RUN = 0.44; // the frost line runs out
const SHIMMER = 0.74; // a glint runs down the line
const TREMBLE = 1.2, FLASH = 1.36, SHATTER = 1.42; // they shiver, flash white together and break
const MELT = 1.75; // the frost goes, oldest first
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), REACH = o.reach, floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]], haze: C[5] });
const bits = new Bits({ ground: floor }), lights = new Lights();
const splinter = (x, y, vx, n) => {
for (let i = 0; i < n; i++) bits.add({ kind: B.SHARD, x: x + R.range(-2, 2), y: y - 1, vx: vx * 0.5 + R.range(-45, 45), vy: -R.range(30, 100), g: 0.8, drag: 0.6, bounce: 0.35, life: R.range(0.4, 0.75), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.2, 2.4), c: C[R.int(4, 7)] });
};
const panes = new Panes({
ground: floor,
onCrumble: (q) => {
splinter(q.x, 0, 0, 3);
ps.spawn(P.VAPOUR, q.x, -1, R.range(-12, 12), -R.range(2, 8), R.range(0.4, 0.7), C[6], R.range(1.4, 2.2));
},
onLand: (q, x, y, v) => {
if (v < 110) return;
ps.spawn(P.VAPOUR, x, y - 1, R.range(-20, 20), -R.range(2, 8), R.range(0.4, 0.7), C[6], R.range(1.4, 2.4));
splinter(x, y, q.vx, 3);
if (R.chance(0.3)) ps.spawn(P.STAR, x, y - 2, 0, -5, R.range(0.2, 0.4), WHITE, R.range(0.8, 1.6));
},
});
const front = (t) => REACH * (1 - Math.pow(1 - seg(t, START, START + RUN), 1.7));
const reachedAt = (x) => START + RUN * (1 - Math.pow(1 - clamp(x / REACH), 1 / 1.7));
const env = (q) => 0.28 + 0.72 * Math.exp(-(((q - 0.64) / 0.3) ** 2));
const clusters = [];
for (let x = 10; x < REACH - 2; x += R.range(20, 26)) {
const q = x / REACH, H = o.height * env(q) * R.range(0.88, 1.06), W = clamp(H * 0.36, 5, 14), lean = H * R.range(0.2, 0.34);
const list = [
{ dx: W * R.range(0.35, 0.6), h: H * R.range(0.5, 0.7), w: W * 0.7, lean: H * R.range(0.4, 0.6), back: true, delay: R.range(0.02, 0.05), jag: R.chance(0.5) ? R.range(0.35, 0.6) : -1 },
{ dx: 0, h: H, w: W, lean, back: false, delay: 0, jag: R.chance(0.7) ? R.range(0.32, 0.58) : -1, main: true },
];
if (H > 14) list.push({ dx: -W * R.range(0.35, 0.55), h: H * R.range(0.24, 0.4), w: W * 0.55, lean: -H * R.range(0, 0.12), back: false, delay: R.range(0.03, 0.07), jag: -1 });
clusters.push({ x, q, H, W, blades: list, main: list[1], t0: reachedAt(x) + 0.012, up: false });
}
const crest = clusters.reduce((a, c) => (c.H > a.H ? c : a), clusters[0]);
let t = 0, broke = false, trembled = false;
const pose = (c, b) => {
const g = ease.outBack(clamp((t - c.t0 - b.delay) / 0.09), 2.2), x = c.x + b.dx;
return { g, x, tx: x + b.lean * g, ty: -b.h * g, white: t - c.t0 - b.delay < 0.03 || (t >= FLASH && t < SHATTER) };
};
const drawClusters = (p) => {
if (t >= SHATTER) return;
for (const pass of [0, 1, 2])
for (const c of clusters) {
if (t < c.t0) continue;
const jx = t >= TREMBLE && t < FLASH ? ((Math.floor(t * 40) + Math.round(c.x)) % 2 ? 1 : 0) : 0;
for (const b of c.blades) {
if ((pass === 0) !== b.back || (pass === 1) !== !!b.main) continue;
const s = pose(c, b);
if (s.g <= 0) continue;
const gl = (t - SHIMMER - c.q * 0.34) / 0.2;
blade(p, s.x + jx, 0, s.tx + jx, s.ty, b.w, C, { white: s.white, jag: b.jag, dim: b.back ? 1 : 0, glint: gl >= 0 && gl <= 1 ? gl : -1 });
}
if (pass === 2) {
const pop = clamp(1 - (t - c.t0) / 0.15), wh = t >= FLASH;
p.glow(c.x + c.main.lean * 0.4, -c.H * 0.45, c.H * 0.9 + 10, C[4], (0.16 + 0.42 * pop + (wh ? 0.4 : 0)) * (0.85 + 0.15 * Math.sin(t * 3 + c.x)));
if (pop > 0) p.glow(c.x, -2, 14, WHITE, 0.55 * pop);
}
}
};
const drawFrost = (p) => {
const fr = front(t);
for (let x = -3; x <= Math.min(fr, REACH + 6); x++) {
const q = clamp(x / REACH), age = t - reachedAt(Math.max(0, x)), a = 1 - smooth(MELT + q * 0.35, MELT + q * 0.35 + 0.6, t);
if (a <= 0 || age < 0) continue;
const h = rand(x, 17), grow = smooth(0, 0.3, age), head = fr - x < 3 && fr < REACH;
p.dot(x, 0, head || age < 0.06 || h < 0.3 ? WHITE : C[6], a);
const L = h < 0.45 ? Math.round(grow * (1 + rand(x, 5) * 2.6)) : 0;
for (let j = 1; j <= L; j++) p.dot(x, -j, j === L ? WHITE : C[5], a);
if (L > 1 && rand(x, 9) < 0.5) p.dot(x + 1, -L + 1, C[6], a);
const D = grow * (2 + rand(x, 11) * 4) * (1 - q * 0.3);
for (let j = 1; j <= D; j++) p.dot(x, j, rand(x * 31 + j, 7) < 0.06 ? WHITE : j < 2 ? C[5] : j < 4 ? C[4] : C[3], a * (1.1 - j / (D + 1)));
if (head) p.dot(x, -1, WHITE);
}
if (fr < REACH && t > START) {
p.glow(fr, -2, 16, C[6], 0.6);
p.glow(fr, -1, 7, WHITE, 0.6);
}
};
const breakBlade = (c, b) => {
const s = pose(c, b), ax = s.tx - s.x, ay = s.ty, L = Math.hypot(ax, ay) || 1, nx = -ay / L, ny = ax / L, hw = b.w / 2;
const tri = [[s.x - nx * hw, -ny * hw], [s.tx, s.ty], [s.x + nx * hw, ny * hw]];
const ang = Math.atan2(ay, ax) + Math.PI / 2;
let parts = [tri];
if (b.h > 9) parts = parts.flatMap((poly) => splitPoly(poly, s.x + ax * 0.4, ay * 0.4, ang));
if (b.h > 22) parts = parts.flatMap((poly) => (poly.some(([, y]) => y < ay * 0.5) ? splitPoly(poly, s.x + ax * 0.72, ay * 0.72, ang) : [poly]));
for (const part of parts) {
let mx = 0, my = 0;
for (const [x, y] of part) (mx += x), (my += y);
(mx /= part.length), (my /= part.length);
const up = clamp(-my / 40);
panes.add({
pts: part.map(([x, y]) => [x - mx, y - my]), x: mx, y: my, vx: R.range(-25, 60), vy: -R.range(40, 130) * (0.5 + up), a: 0, va: R.range(-8, 8), f: R.range(-0.7, 0.7), vf: R.range(-6, 6),
lit: b.back ? 0.45 : 0.75, g: 0.9, drag: 0.6, bounce: 0.3, solid: true, ridge: Math.atan2(ay, ax), brittle: b.h > 30 ? 2 : 1, crumble: R.range(0.12, 0.4), life: R.range(1, 1.4),
});
}
for (let i = 0; i < 2 + b.h / 7; i++) {
const u = R.next();
bits.add({ kind: R.chance(0.15) ? B.CHUNK : B.SHARD, x: s.x + ax * u + R.range(-1.5, 1.5), y: ay * u, vx: R.range(-60, 90), vy: -R.range(60, 230), g: 0.9, drag: 0.6, bounce: 0.3, life: R.range(0.7, 1.3), a: R.range(0, TAU), va: R.range(-20, 20), s: R.range(1.2, 3.2), c: C[R.int(4, 7)], ramp: [C[1], C[3], C[4], C[6], C[7]] });
}
};
return {
update(dt) {
t += dt;
if (t - dt <= START && t > START) {
for (let i = 0; i < 4; i++) ps.spawn(P.VAPOUR, R.range(0, 6), -R.range(0, 3), R.range(10, 60), -R.range(2, 12), R.range(0.4, 0.7), C[6], R.range(2, 3.2));
lights.add(4, -4, 26, C[5], 0.6, 0.25);
}
const fr = front(t);
if (t > START && fr < REACH - 1) {
if (R.chance(0.5)) ps.spawn(P.STREAK, fr - R.range(4, 12), -R.range(1, 3), R.range(40, 80), -R.range(0, 6), R.range(0.08, 0.14), R.chance(0.5) ? C[6] : WHITE);
if (R.chance(0.3)) ps.spawn(P.FLAKE, fr, -1, R.range(10, 50), -R.range(20, 70), R.range(0.5, 0.9), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.2));
if (R.chance(0.12)) ps.spawn(P.VAPOUR, fr, -R.range(0, 3), R.range(20, 60), -R.range(2, 10), R.range(0.4, 0.7), C[6], R.range(1.6, 2.8));
}
for (const c of clusters) {
if (c.up || t < c.t0) continue;
c.up = true;
const big = c === crest, n = 3 + Math.round(c.H / 8);
for (let i = 0; i < n; i++) {
const a = -Math.PI / 2 + R.range(-1.1, 1.0), sp = R.range(60, 190) * (0.45 + c.H / 44);
bits.add({ kind: B.SHARD, x: c.x + R.range(-3, 3), y: -1, vx: Math.cos(a) * sp + 25, vy: Math.sin(a) * sp, g: 0.8, drag: 0.6, bounce: 0.3, life: R.range(0.6, 1.1), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.2, 3), c: C[R.int(5, 7)] });
}
ps.spawn(P.VAPOUR, c.x, -1, R.range(-10, 40), -R.range(2, 10), R.range(0.5, 0.9), C[6], R.range(2.2, 3.4) * (0.6 + c.H / 60));
for (let i = 0; i < 2; i++) ps.spawn(P.FLAKE, c.x + R.range(-4, 4), -R.range(2, c.H * 0.5), R.range(-20, 40), -R.range(20, 60), R.range(0.6, 1.1), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.3));
if (c.H > 16) ps.spawn(P.STAR, c.x + c.main.lean, -c.H * 0.96, 0, -4, R.range(0.3, 0.5), WHITE, R.range(1.4, 2.6), 0.08);
lights.add(c.x, -c.H * 0.4, 16 + c.H * 0.6, C[5], 0.5, 0.18);
if (big) {
lights.add(c.x, -c.H * 0.5, 54, WHITE, 0.5, 0.14);
for (let i = 0; i < 4; i++) ps.spawn(P.VAPOUR, c.x + R.range(-6, 6), -R.range(0, 4), R.range(-40, 60), -R.range(4, 16), R.range(0.6, 1), C[6], R.range(3, 4.5));
}
}
if (t > START + RUN && t < TREMBLE && R.chance(0.09)) {
const c = R.pick(clusters), b = R.pick(c.blades), s = pose(c, b), u = R.range(0.3, 0.95);
ps.spawn(P.STAR, s.x + (s.tx - s.x) * u, s.ty * u, 0, -3, R.range(0.25, 0.5), R.chance(0.6) ? WHITE : C[6], R.range(0.6, 2));
}
if (!trembled && t >= TREMBLE) {
trembled = true;
for (const c of clusters)
for (let i = 0; i < 2; i++) bits.add({ kind: B.SHARD, x: c.x + R.range(-4, 4), y: -R.range(4, c.H * 0.8), vx: R.range(-20, 20), vy: -R.range(0, 30), g: 0.8, drag: 0.5, bounce: 0.3, life: R.range(0.3, 0.6), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1, 1.8), c: C[R.int(5, 7)] });
}
if (!broke && t >= SHATTER) {
broke = true;
for (const c of clusters) {
for (const b of c.blades) breakBlade(c, b);
for (let i = 0; i < 2; i++) ps.spawn(P.VAPOUR, c.x + R.range(-6, 6), -R.range(1, 8), R.range(-30, 50), -R.range(4, 18), R.range(0.6, 1.1), C[6], R.range(2.4, 4) * (0.7 + c.H / 60));
if (R.chance(0.7)) ps.spawn(P.STAR, c.x + R.range(-6, 6), -R.range(4, c.H), R.range(-10, 10), -R.range(6, 20), R.range(0.4, 0.8), R.chance(0.5) ? WHITE : C[6], R.range(1, 2.2));
for (let i = 0; i < 2; i++) ps.spawn(P.FLAKE, c.x + R.range(-6, 6), -R.range(4, c.H), R.range(-30, 60), -R.range(30, 90), R.range(0.9, 1.5), R.chance(0.6) ? WHITE : C[6], R.range(0.5, 1.5));
lights.add(c.x, -c.H * 0.5, 22 + c.H, WHITE, 0.45, 0.12);
}
for (let i = 0; i < 5; i++) lights.add((REACH * (i + 0.5)) / 5, -18, 40, C[4], 0.4, 0.5);
}
if (broke && t < SHATTER + 0.8 && R.chance(0.1) && bits.list.length) {
const b = R.pick(bits.list);
ps.spawn(P.STAR, b.x, b.y - 1, 0, -3, R.range(0.2, 0.4), R.chance(0.5) ? WHITE : C[6], R.range(0.6, 1.5));
}
ps.update(dt);
bits.update(dt);
panes.update(dt);
lights.update(dt);
endBy(t, meta.duration, ps, bits, panes);
},
drawBack(p) {
drawFrost(p);
ps.draw(p, "back");
},
draw(p) {
drawClusters(p);
const k = (1 - smooth(MELT, MELT + 0.9, t)) * smooth(START, START + 0.3, t), fr = front(t);
for (let i = 0; i < 6; i++) p.glow((fr * (i + 0.5)) / 6, -3, 26, C[4], 0.15 * k);
if (t >= FLASH && t < SHATTER + 0.1) for (const c of clusters) sparkle(p, c.x + c.main.lean, -c.H, 6 * (1 - clamp((t - FLASH) / 0.16)), C[6], C[4], 0.4);
panes.draw(p, C);
bits.draw(p);
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["water/water-jet"]=(function(){
const {fit,cycle,tileNoise,clamp,smooth,TAU,WHITE}=CORE;
const {WATER,bead}=_lib_water__lib_js;
const meta = {
name: "Water jet",
desc: "A pressurised stream blasts right: a tight glassy rod with surges running down it that swells, roughens, bends under its weight and breaks into chunks, spray and mist.",
tags: ["water", "jet", "stream", "hose", "spray", "directional", "loop"],
size: [188, 80],
origin: [14, 32],
duration: 1,
loop: true,
fps: 30,
bg: "dark",
options: { palette: WATER, length: 118, seed: 3 },
};
const D = meta.duration, G = 520, SPEED = 260;
const drop = (x, L) => (x / L) ** 2 * 9;
const thick = (x, L) => 2.6 + 5.4 * Math.pow(x / L, 1.1);
function draw(p, t, o) {
const C = fit(o.palette, 8), ph = t / D, L = o.length, S = o.seed, T = ph * TAU;
for (let X = 0; X <= L + 3; X++) {
const x = X + 0.5, u = x / L;
if (u > 1) break;
const yc = drop(x, L), rough = smooth(0.25, 1, u), sd = ((((x - ph * SPEED * 2) % 130) + 130) % 130) - 65;
const w0 = thick(x, L) + Math.exp(-(sd * sd) / 90) * 1.4 * (1 - u * 0.5);
const up = w0 + tileNoise(x * 0.18 - ph * 30, 9, 30, 0, S + 1) * 2.2 * rough, dn = w0 + tileNoise(x * 0.18 - ph * 30, 3, 30, 0, S + 1) * 2.2 * rough;
for (let Y = Math.floor(yc - up); Y <= Math.ceil(yc + dn); Y++) {
const y = Y + 0.5, q = (y - yc) / Math.max(0.8, y < yc ? up : dn), aq = Math.abs(q);
if (aq > 1) continue;
if (u > 0.55 && tileNoise(x * 0.12 - ph * 25, (y - yc) * 0.25, 25, 0, S + 2) < -0.9 + 1.6 * smooth(0.55, 1, u)) continue;
const streak = tileNoise(x * 0.06 - ph * 40, Math.floor(y - yc + 20) * 1.7, 40, 0, S);
let lvl = aq < 0.2 ? 0 : aq < 0.48 ? 1 : aq < 0.78 ? 2 : 3;
if (streak > 0.35) lvl = Math.max(0, lvl - 1);
if (q > 0.4) lvl = Math.min(3, lvl + 1);
p.px(X, Y, [WHITE, C[6], C[5], C[4]][lvl]);
if (lvl === 0) p.light(x, y, C[5], 0.12);
}
}
const fl = 0.85 + 0.15 * Math.sin(T * 6);
p.circle(0, 0, 4.4 * fl, C[5]);
p.circle(0, 0, 3.4 * fl, C[6]);
p.circle(0, 0, 2.2 * fl, WHITE);
for (let a = 0; a < TAU; a += 0.35) p.dot(Math.cos(a + T * 2) * 5.2 * fl, Math.sin(a + T * 2) * 5.2 * fl, C[5], 0.6);
p.glow(0, 0, 24, C[5], 0.6 * fl);
p.glow(0, 0, 8, WHITE, 0.4 * fl);
for (let k = 0; k < 6; k++) {
const x = L * 0.82 + ((k * 13 + ph * SPEED) % 78), y = drop(Math.min(x, L), L) + (x > L ? ((x - L) / 60) ** 2 * 10 : 0) + Math.sin(k * 2.1) * 1.5;
if (x < L + 34) bead(p, x, y, SPEED, 40, k % 3 === 0 ? 3 : 2, C);
}
cycle(t, D, 70, S + 3, (g) => g.range(0.2, 0.42), (age, life, r) => {
const f = Math.sqrt(r.next()), x0 = L * (0.3 + 0.7 * f), y0 = drop(x0, L) + r.range(-1, 1) * thick(x0, L);
const vx = r.range(150, 270) * (0.55 + 0.45 * f), vy = r.range(-1, 1) * 110 * f + r.range(-10, 20);
const x = x0 + vx * age, y = y0 + vy * age + 0.5 * G * age * age, k = age / life;
if (x > L + 50 || y > 40 || y < -28 || (k > 0.75 && r.next() < (k - 0.75) * 4)) return;
if (r.next() < 0.45) p.px(x, y, k < 0.5 ? WHITE : C[6]);
else bead(p, x, y, vx, vy + G * age, r.next() < 0.2 ? 2 : 1, C);
});
cycle(t, D, 12, S + 4, (g) => g.range(0.7, 1), (age, life, r) => {
const k = age / life, x = L * r.range(0.7, 1) + age * r.range(20, 45), y = drop(Math.min(x, L), L) + r.range(-5, 5) + age * r.range(4, 14);
const rad = r.range(3, 5) + k * r.range(5, 9), a = r.range(0.1, 0.18) * Math.min(1, k / 0.15) * Math.pow(1 - k, 1.5);
p.disc(x, y, rad, C[6], (d) => a * (1 - d * d));
});
for (let x = 0; x < L; x += 10) p.glow(x, drop(x, L), 14 + x * 0.1, C[4], 0.26 * (1 - (x / L) * 0.5));
p.glow(L * 0.9, drop(L * 0.9, L), 26, C[5], 0.22);
}
return {meta,draw};
})();
FX["water/splash"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,clamp,smooth,ease,rand,noise,TAU,WHITE}=CORE;
const {WATER,Drops,Ripples,Mist,bead,lace,pebble,rock}=_lib_water__lib_js;
const meta = {
name: "Splash",
desc: "A stone drops into still water: a white hit, a crown that tears into droplets arcing out to plink down with rings, a jet that bounces back, foam and drifting mist.",
tags: ["water", "splash", "impact", "drop", "liquid", "one-shot"],
size: [176, 100],
origin: [88, 78],
duration: 2.5,
loop: false,
fps: 30,
bg: "ground",
options: { palette: WATER, stone: true, seed: 3 },
};
const SY = 0.22, HIT = 0.16, G = 820, FINGERS = 12, JET = 0.3, TEAR = 0.11;
const height = (u) => 19 * ease.outCubic(clamp(u / 0.09)) * (1 - ease.inQuad(clamp((u - 0.12) / 0.3)));
const foot = (u) => 3 + 7.5 * ease.outCubic(clamp(u / 0.45));
const lip = (u) => foot(u) + height(u) * 0.42 + 3 * ease.outCubic(clamp(u / 0.25));
const jetH = (u) => 26 * (ease.outCubic(clamp(u / 0.12)) - ease.inQuad(clamp((u - 0.15) / 0.28)));
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), ST = rock(), phi = R.range(0, TAU);
const ps = new Particles({ rng: R }), mist = new Mist(), lights = new Lights(), rings = new Ripples({ sy: SY });
const plinks = [], bubbles = [], spikes = Array.from({ length: FINGERS }, (_, k) => ({ a: ((k * TAU) / FINGERS + phi) % TAU, L: R.range(0.2, 0.36) }));
const drops = new Drops({
sy: SY,
g: G,
onLand: (d) => {
rings.add(d.x, d.z, 0.6, 2 + d.s * 1.8, 0.34 + d.s * 0.1, { n: 1, k: 0.95, hot: 0.06 });
plinks.push({ x: d.x, y: d.z * SY, s: d.s, age: 0 });
if (d.s > 1 && !d.small)
for (let i = 0; i < d.s; i++) {
const a = R.range(0, TAU), v = R.range(10, 34);
drops.add({ x: d.x, z: d.z, h: 0.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: R.range(55, 110), s: 1, small: true, life: 1 });
}
},
});
let t = 0;
const done = new Set(), once = (key, at) => !done.has(key) && t >= at && done.add(key);
const scallop = (a, h) => h * (0.86 + 0.14 * noise(Math.cos(a) * 2.2 + Math.sin(a) * 1.3 + phi * 3, o.seed));
function crown(p, back) {
const u = t - HIT, h = height(u);
if (u < 0 || h < 0.7) return;
const r0 = foot(u), rt = lip(u), white = u < 0.045;
const cells = new Map();
const put = (x, y, c, a, rank) => {
const X = Math.floor(x), Y = Math.floor(y), key = (Y + 4096) * 8192 + X + 4096, cur = cells.get(key);
if (!cur || rank > cur.r) cells.set(key, { x: X, y: Y, c, a, r: rank });
};
const n = Math.ceil(rt * TAU * 1.6);
for (let i = 0; i < n; i++) {
const a = (i / n) * TAU, s = Math.sin(a), c = Math.cos(a);
if (s < 0 !== back) continue;
const lane = Math.floor(((a + phi) * rt) / 2.2), streak = rand(lane, 31) < 0.3, H = scallop(a, h);
const keep = 1 - clamp((u - 0.13 - 0.14 * rand(lane, 7)) / 0.1), steps = Math.ceil(H * 1.4) + 2;
for (let k = 0; k <= steps * keep; k++) {
const v = k / steps, r = r0 + (rt - r0) * Math.pow(v, 2.2), x = c * r, y = s * r * SY - H * v;
if (white) put(x, y, WHITE, 1, 3);
else if (back) put(x, y, v > 0.72 ? (streak ? C[5] : C[4]) : streak ? C[3] : C[2], 1, 1);
else if (Math.abs(c) > 0.9) put(x, y, c < 0 ? (Math.abs(c) > 0.97 ? WHITE : C[6]) : C[4], 1, 2);
else if (v < 0.1) put(x, y, v < 0.05 ? WHITE : C[6], 1, 2);
else if (streak) put(x, y, c < -0.2 ? C[6] : C[5], 1, 1);
else put(x, y, c < 0 ? C[5] : C[4], 0.22, 0);
}
if (!white && keep >= 1) {
const x = c * rt, y = s * rt * SY - H;
put(x, y, back ? C[5] : c < 0.45 ? WHITE : C[6], 1, 3);
if (!back && c < 0.2) put(x, y + 1, C[6], 1, 2);
}
}
for (const q of cells.values()) {
if (q.r === 0) p.blend(q.x, q.y, q.c, q.a);
else p.px(q.x, q.y, q.c);
}
const reach = 1 - smooth(TEAR, TEAR + 0.1, u);
for (const f of spikes) {
if (Math.sin(f.a) < 0 !== back || reach <= 0) continue;
const H = scallop(f.a, h), L = h * f.L * reach, x0 = Math.cos(f.a) * rt, y0 = Math.sin(f.a) * rt * SY - H, x1 = x0 + Math.cos(f.a) * L * 0.45, y1 = y0 - L;
if (L >= 1) p.line(x0, y0, x1, y1, white ? WHITE : back ? C[4] : C[6]);
if (u > 0.04 && u < TEAR) bead(p, x1 - (back ? 0 : 0.5), y1 - 1, 0, -1, back ? 1 : 2, C);
if (!back && Math.sin(f.a) > 0.3) p.glow(x0, y0, 6, C[5], 0.22 * reach);
}
}
function jet(p) {
const u = t - HIT - JET, h = jetH(u);
if (u < 0 || h < 0.8) return;
const top = -h;
p.ellipse(0, 0, 5, 2.4, (d, a) => (Math.sin(a) > 0 ? null : d < 0.5 ? WHITE : Math.cos(a) < 0 ? C[6] : C[5]));
p.shade(-3, top - 2, 3, 0, (x, y, out) => {
const v = clamp((y - top) / h), w = 1.15 + 1.5 * v * v * v, q = x / w;
if (Math.abs(q) > 1) return;
out.c = q < -0.5 ? C[6] : q < 0.3 ? WHITE : q < 0.72 ? C[5] : C[4];
});
if (u < 0.12) {
p.circle(0, top - 1, 1.7, C[5]);
p.circle(-0.3, top - 1.3, 1.1, C[6]);
p.px(-1, top - 2, WHITE);
}
p.glowLine(0, -1, 0, top, 7, C[5], 0.3);
}
return {
update(dt) {
t += dt;
if (once("hit", HIT)) {
lights.add(0, -6, 52, C[5], 0.6, 0.45);
lights.add(0, -4, 16, WHITE, 0.5, 0.08);
rings.add(0, 0, 8, 56, 2.0, { n: 2, gap: 3.4, k: 1.35, hot: 0.16, glint: 1 });
rings.add(0, 0, 5, 38, 1.7, { n: 1, k: 0.9, delay: 0.14 });
for (let i = 0; i < 20; i++) {
const a = R.range(0, TAU), v = R.range(50, 125);
drops.add({ x: Math.cos(a) * 3, z: Math.sin(a) * 3, h: R.range(1, 6), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: R.range(160, 270), s: R.chance(0.25) ? 2 : 1, delay: R.range(0, 0.04) });
}
for (let i = 0; i < 9; i++) {
const s = i % 2 ? 1 : -1, x = s * R.range(4, 12);
mist.add(x, -R.range(1, 7), s * R.range(25, 70), -R.range(4, 16), R.range(2.5, 4), R.range(7, 11), R.range(0.9, 1.5), R.chance(0.5) ? C[6] : C[5], R.range(0.3, 0.42), R.range(0, 0.1));
}
}
if (once("spray", HIT + 0.04)) {
for (let i = 0; i < 20; i++) {
const a = R.range(0, TAU);
ps.spawn(P.FLAKE, Math.cos(a) * 9, Math.sin(a) * 9 * SY - R.range(6, 15), Math.cos(a) * R.range(25, 90), -R.range(30, 100), R.range(0.7, 1.3), R.chance(0.5) ? WHITE : C[6], R.range(0.6, 1.5));
}
for (let i = 0; i < 5; i++) ps.spawn(P.STAR, R.range(-13, 13), -R.range(6, 20), 0, -4, R.range(0.25, 0.55), C[6], R.range(1, 2.4), R.range(0, 0.15));
}
if (once("tear", HIT + TEAR)) {
const h = height(TEAR), rt = lip(TEAR);
for (const f of spikes) {
const a = f.a + R.range(-0.08, 0.08), v = R.range(32, 88), L = h * f.L;
drops.add({ x: Math.cos(f.a) * (rt + L * 0.45), z: Math.sin(f.a) * rt, h: h + L + 1, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: R.range(90, 190), s: R.chance(0.3) ? 3 : 2 });
}
}
const u = t - HIT;
if (u > 0.13 && u < 0.3 && R.chance(0.3)) {
const a = R.range(0, TAU), rt = lip(u), v = R.range(15, 45);
drops.add({ x: Math.cos(a) * rt, z: Math.sin(a) * rt, h: scallop(a, height(u)) * R.range(0.6, 1), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: R.range(-10, 45), s: R.chance(0.3) ? 2 : 1 });
}
if (once("fall", HIT + 0.3)) {
for (let i = 0; i < 8; i++) {
const a = R.range(0, TAU), r = lip(0.3), v = R.range(15, 40);
drops.add({ x: Math.cos(a) * r, z: Math.sin(a) * r, h: R.range(3, 7), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vh: R.range(30, 80), s: R.chance(0.4) ? 2 : 1 });
}
}
if (once("bead", HIT + JET + 0.12)) {
drops.add({ x: 0, z: 0.2, h: jetH(0.12) + 1, vx: R.range(-6, 6), vz: 0, vh: 55, s: 3 });
for (let i = 0; i < 3; i++) mist.add(R.range(-3, 3), -jetH(0.12) + R.range(2, 8), R.range(-14, 14), -R.range(4, 12), 2, R.range(4, 6), R.range(0.6, 1), C[6], 0.3);
}
if (once("slump", HIT + JET + 0.38)) {
rings.add(0, 0, 3, 30, 1.5, { n: 2, gap: 2.6, k: 0.9 });
for (let i = 0; i < 4; i++) mist.add(R.range(-6, 6), -R.range(1, 4), R.range(-30, 30), -R.range(3, 10), 2.5, R.range(6, 9), R.range(0.8, 1.2), C[5], 0.28);
}
for (const [i, at] of [[0, 0.95], [1, 1.2], [2, 1.5]])
if (once("glug" + i, HIT + at)) bubbles.push({ x: R.range(-5, 5), z: R.range(-6, 6), t0: t, r: R.range(1.3, 2.3), popped: false });
for (const b of bubbles)
if (!b.popped && t - b.t0 > 0.2) {
b.popped = true;
rings.add(b.x, b.z, 1, 7, 0.6, { n: 1, k: 0.9 });
plinks.push({ x: b.x, y: b.z * SY, s: 1, age: 0 });
for (let i = 0; i < 2; i++) drops.add({ x: b.x, z: b.z, h: 1, vx: R.range(-20, 20), vz: R.range(-10, 10), vh: R.range(50, 90), s: 1, small: true, life: 1 });
}
for (let i = plinks.length - 1; i >= 0; i--) if ((plinks[i].age += dt) > 0.14) plinks.splice(i, 1);
drops.update(dt);
rings.update(dt);
mist.update(dt);
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
const u = t - HIT;
if (u > 0 && u < 0.26) {
const r = foot(u) * 0.85 * (1 - smooth(0.12, 0.26, u));
p.ellipse(0, 0, r, r * SY + 0.6, (d, a) => (Math.sin(a) < 0 ? C[1] : C[2]));
}
rings.draw(p, C, -1);
crown(p, true);
drops.draw(p, C, "back");
},
draw(p) {
const u = t - HIT;
rings.draw(p, C, 1);
if (u > 0.2) {
const rx = 4 + 11 * ease.outCubic(clamp((u - 0.2) / 0.7)), k = smooth(0.2, 0.32, u) * (1 - smooth(0.5, 2.0, u)) * 0.9;
lace(p, 0, 0, rx, rx * SY + 0.5, k, C, t, o.seed);
}
crown(p, false);
jet(p);
for (const b of bubbles) {
const g = (t - b.t0) / 0.2;
if (g > 1) continue;
const r = b.r * ease.outBack(g), x = b.x, y = b.z * SY;
for (let a = Math.PI; a <= TAU + 0.01; a += 0.5 / Math.max(1, r)) p.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, C[6]);
p.px(x - r * 0.4, y - r * 0.6, WHITE);
p.glow(x, y - 1, 4, C[5], 0.25);
}
for (const q of plinks) {
const k = q.age / 0.14;
if (k < 0.5) p.px(q.x, q.y, WHITE);
if (q.s > 1) p.line(q.x, q.y - 1, q.x, q.y - 1 - 3 * (1 - k), k < 0.4 ? WHITE : C[6]);
p.glow(q.x, q.y, 4, C[5], 0.3 * (1 - k));
}
drops.draw(p, C, "front");
if (u >= 0 && u < 0.07) {
p.ellipse(0, 0, 10, 2.4, (d) => (d < 0.6 ? WHITE : C[6]));
sparkle(p, 0, -3, 5 * (1 - u / 0.07), C[6], C[5], 0.5);
}
if (o.stone && t < HIT) {
const v = t / HIT, y = -70 + 70 * (0.4 * v + 0.6 * v * v);
p.line(0, y - 12, 0, y - 3, ST[4], (w) => w * 0.8);
pebble(p, 0, y, 2.6, ST);
}
mist.draw(p, C[5]);
ps.draw(p);
lights.draw(p);
if (u > 0) {
p.glow(0, -2, 34, C[4], 0.2 * (1 - smooth(0, 1.6, u)));
p.glow(0, 2, 64, C[3], 0.16 * (1 - smooth(0.1, 2.1, u)));
}
},
};
}
return {meta,create};
})();
FX["explosions/big-explosion"]=(function(){
const {Particles,Bits,Lights,Blazes,P,PF,B,Rng,fit,band,flare,smooth,ease,TAU,WHITE,hex,mix}=CORE;
const {stone,fireRamp,heatRamp,drawPs,draft,cull,scorch,rock,dome,glowDome,pool,trail,Plume,Column}=_lib_explosions__lib_js;
const meta = {
name: "Big explosion",
desc: "A huge ground blast in three beats: a white dome, a rolling fireball that climbs into a mushrooming smoke column, heavy rocks, and fires left burning.",
tags: ["explosion", "fire", "smoke", "debris", "mushroom", "big", "ground", "one-shot"],
size: [360, 300],
origin: [180, 262],
duration: 7.2,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#4a1712", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], stone: "#4a3f69", seed: 11 },
};
const RAD = 30, POWER = 1.45, EARTH = 1.6;
const SM = ["#83777f", "#6e6470", "#575060", "#3f3947", "#29242f"].map(hex);
const BLASTS = [
{ t: 0, x: 0, y: -9, rad: RAD, power: POWER, main: true },
{ t: 0.13, x: -17, y: -30, rad: 17, power: 0.9 },
{ t: 0.25, x: 15, y: -46, rad: 15, power: 0.8 },
];
function create(o) {
const F = fit(o.palette, 8), FR = fireRamp(F), HR = heatRamp(FR), st = stone(o.stone), R = new Rng(o.seed), floor = () => 0, WARM = mix(F[3], F[6], 0.45);
const [W, H] = meta.size, [OX, OY] = meta.origin, X0 = -OX + 3, X1 = W - OX - 3, Y0 = -OY + 3, Y1 = H - OY - 3;
let blazes;
const ps = new Particles({ rng: R, ground: floor, sparks: [F[6], F[5], F[3], F[2]], onLand: (x, y) => blazes.add(x, y - 0.25, R.range(3, 4.4), R.range(0.7, 1.25)) });
blazes = new Blazes(ps);
const rocks = new Bits({ ground: floor }), lights = new Lights(), flashes = [], rings = [];
const plume = new Plume(R, {
x: 0, y: -34, rise: 118, tau: 1.25, drift: 4, tube: [9, 21], ring: [2, 19], grow: 1.0, n: 42, size: [6, 11], swell: 0.9,
spin: 2.6, spinTau: 1.7, heat: 1.2, cool: 0.42, under: 0.5, tilt: 0.22, squash: 0.72, fade: [4.4, 6.4], spread: 22,
});
const column = new Column(R, { w: 5, foot: 18, speed: 85, size: [7, 11], n: 28, sway: 2.5 });
const top = () => { const S = plume.shape(); return S.y + S.tube * 0.45; };
let t = 0, next = 0;
const blast = ({ x, y, rad, power, main }) => {
if (!main) flashes.push({ x, y, r: rad * 1.05, life: 0.06, max: 0.06 });
if (!main) rings.push({ x, y, r0: rad * 0.45, r1: rad * 2.7, life: 0.36, max: 0.36, thick: 3, c: F[5] }, { x, y, r0: rad * 0.3, r1: rad * 1.6, life: 0.24, max: 0.24, thick: 1.8, c: F[3] });
lights.add(x, main ? y - 24 : y, main ? 72 : rad * 3.4, WARM, 0.6 * power, 0.8);
lights.add(x, main ? y - 12 : y, main ? 44 : rad * 1.6, WHITE, 0.6, 0.1);
const down = main ? 0.25 : Math.PI; // a ground blast throws nothing into the floor
for (let i = 0; i < 5; i++) ps.spawn(P.FIRE, x + R.range(-2.5, 2.5), y + R.range(-2.5, 2.5), R.range(-20, 20), R.range(-40, -10), R.range(0.18, 0.3), 0, R.range(rad * 0.4, rad * 0.55));
for (let i = 0; i < Math.round(26 * power); i++) {
const a = main ? R.range(-Math.PI - down, down) : R.range(0, TAU), d = R.range(0, rad * 0.55), sp = R.range(40, 200) * power;
ps.spawn(P.FIRE, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * sp, Math.sin(a) * sp * 0.8 - 40, R.range(0.55, 1.15), 0, R.range(rad * 0.22, rad * 0.46), 0, R.chance(0.45) ? PF.SMOKES | PF.BIG : 0);
}
for (let i = 0; i < 5; i++) {
const a = R.range(-Math.PI, 0), d = R.range(rad * 0.1, rad * 0.5);
ps.spawn(P.SMOKE, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * 30, Math.sin(a) * 20 - 30, R.range(0.9, 1.5), hex("#221d26"), R.range(rad * 0.15, rad * 0.26), R.range(0.06, 0.2), PF.BIG);
}
for (let i = 0; i < Math.round(8 * power); i++) {
const a = R.range(-Math.PI, 0), d = R.range(0, rad * 0.7), sp = R.range(15, 90);
ps.spawn(P.SMOKE, x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - 35, R.range(1.8, 2.8), 0, R.range(rad * 0.26, rad * 0.4), R.range(0.12, 0.45), PF.BIG);
}
for (let i = 0; i < Math.round(80 * power); i++) {
const a = R.range(0, TAU), sp = R.range(170, main ? 470 : 380);
ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 70, R.range(0.2, 0.65));
}
for (let i = 0; i < Math.round(30 * power); i++) {
const a = R.range(0, TAU), sp = R.range(30, 150);
ps.spawn(P.EMBER, x + Math.cos(a) * rad * 0.4, y + Math.sin(a) * rad * 0.4, Math.cos(a) * sp, Math.sin(a) * sp - 75, R.range(1.4, 3), F[3]);
}
if (!main) return;
for (let i = 0; i < 14; i++) {
const a = -Math.PI / 2 + R.range(-1.3, 1.3), sp = R.range(160, 340);
ps.spawn(P.BRAND, x, y, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.8, 1.5));
}
for (let i = 0; i < 18; i++) {
const s = R.sign();
ps.spawn(P.SMOKE, s * R.range(0, RAD * 0.6), -R.range(1, 6), s * R.range(3, 9) * RAD, -R.range(2, 15), R.range(1.3, 2.2), st.dust, R.range(8, 12), R.range(0, 0.06), PF.BIG);
}
for (let i = 0; i < Math.round(EARTH * 12); i++)
ps.spawn(P.SMOKE, R.range(-0.3, 0.3) * RAD, -R.range(2, RAD * 0.6), R.range(-15, 15), -R.range(60, 190) * EARTH * 0.6, R.range(1.6, 2.6), st.dust, R.range(8, 12), R.range(0, 0.15), PF.BIG);
for (let i = 0; i < Math.round(EARTH * RAD * 4); i++) {
const u = R.range(-1, 1), a = -Math.PI / 2 + u * 0.55, sp = R.range(5, 15) * RAD * (1 - 0.45 * Math.abs(u));
ps.spawn(P.GRIT, u * 0.25 * RAD, -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1.4, 2.4), R.pick([st.light, st.body, st.body, st.shade]), R.chance(0.45) ? 2 : 1);
}
for (let i = 0; i < 26; i++) {
const big = i < 10, hot = R.chance(0.45), sx = R.sign();
rocks.add({ kind: B.CHUNK, x: R.range(-0.4, 0.4) * RAD, y: -4, vx: sx * R.range(30, big ? 120 : 150), vy: -R.range(big ? 280 : 320, big ? 480 : 560), g: 1, drag: 0.3, bounce: 0.3, life: R.range(3.6, 5), a: R.range(0, TAU), va: R.range(-14, 14), s: big ? R.range(2.6, 3.8) : R.range(1.2, 2.4), heat: hot ? R.range(0.6, 1) : 0 });
}
};
return {
update(dt) {
t += dt;
while (next < BLASTS.length && t >= BLASTS[next].t) blast(BLASTS[next++]);
if (t > 0.08) plume.update(dt);
const S = plume.shape(), k = 1 - smooth(2.2, 3.1, t);
if (t > 0.2 && t < 3.1) {
if (R.chance(8 * k * dt)) ps.spawn(P.SMOKE, R.range(-10, 10), -R.range(1, 6), R.range(-8, 8), -R.range(40, 80), R.range(1.5, 2.3), st.dust, R.range(5, 8), 0, PF.BIG);
if (t < 1.5 && R.chance(16 * dt)) ps.spawn(P.FIRE, R.range(-6, 6), -R.range(4, 14), R.range(-10, 10), -R.range(90, 150), R.range(0.5, 0.8), 0, R.range(4, 7.5), 0, R.chance(0.5) ? PF.SMOKES | PF.BIG : 0);
if (t > 0.45 && R.chance(12 * k * dt)) {
const s = R.sign();
ps.spawn(P.SMOKE, s * R.range(40, 120), -R.range(1, 4), -s * R.range(10, 30), -R.range(0, 5), R.range(1.3, 1.9), st.dust, R.range(3.5, 5.5), 0, PF.BIG);
}
}
if (t > 0.3 && t < 3 && R.chance(10 * plume.hot() * dt)) {
const a = R.range(0, TAU);
ps.spawn(P.EMBER, S.x + Math.cos(a) * (S.ring + S.tube), S.y + Math.sin(a) * S.tube * 0.5, Math.cos(a) * R.range(40, 90), -R.range(10, 60), R.range(1.2, 2.4), F[3]);
}
if (t > 1.4 && t < 4.6 && R.chance(7 * dt)) ps.spawn(P.FLAKE, S.x + R.range(-1, 1) * (S.ring + S.tube), S.y + S.tube * 0.6, R.range(-6, 6), R.range(0, 10), R.range(2, 3), R.pick([SM[1], SM[2], F[2]]), R.range(0.6, 1.2));
column.update(dt, top(), t > 0.22 && t < 2.5 ? 1 : 0);
draft(ps, dt, { x: 0, top: S.y + S.tube * 0.4, w: 9 + 7 * Math.min(1, t), up: 170, pull: 130, low: 12, reach: 130, k: 1 - smooth(2.5, 3.8, t) });
for (const a of [flashes, rings]) for (let i = a.length - 1; i >= 0; i--) if ((a[i].life -= dt) <= 0) a.splice(i, 1);
for (const b of rocks.list) b.pvy = b.vy;
rocks.update(dt);
for (let i = rocks.list.length - 1; i >= 0; i--) {
const b = rocks.list[i];
if (b.x < X0 + 4 || b.x > X1 - 4) {
rocks.list.splice(i, 1);
continue;
}
if (b.heat > 0) {
b.heat = Math.max(0, b.heat - dt * 0.3);
if (!b.rest && b.heat > 0.25) {
(b.pts ??= []).push({ x: b.x, y: b.y, t });
if (R.chance(14 * dt)) ps.spawn(P.FIRE, b.x, b.y, b.vx * 0.1, b.vy * 0.1 - 8, R.range(0.16, 0.3), 0, R.range(1.2, 2.2));
} else if (b.rest && R.chance(3 * b.heat * dt)) ps.spawn(P.SMOKE, b.x, b.y - 1, R.range(-3, 3), -R.range(5, 12), R.range(0.8, 1.4), 0, R.range(1.6, 2.6));
}
const landed = (b.pvy > 0 && b.vy <= 0) || (b.rest && !b.dusted);
if (landed && b.pvy > 60) {
for (let j = 0; j < 2 + Math.round(b.s); j++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(10, 50), -R.range(2, 20), R.range(0.3, 0.7), st.dust, R.range(1.3, 1 + b.s));
if (b.heat > 0.5 && !b.dusted) blazes.add(b.x, -0.25, R.range(1.2, 2.2), 0.45);
}
if (b.rest) b.dusted = true;
if (b.pts) while (b.pts.length && t - b.pts[0].t > 0.45) b.pts.shift();
}
blazes.update(dt);
ps.update(dt);
cull(ps, X0, Y0, X1, Y1);
lights.update(dt);
},
drawBack(p) {
scorch(p, HR, t, 52, 3.4, 1 - smooth(meta.duration - 1.6, meta.duration - 0.3, t), 3);
const k = t / 0.6;
if (k < 1) band(p, 0, 0.5, 132 * ease.outCubic(k), 0.16, Math.max(1, 6 * (1 - k)), 1.15 - k, [st.body, st.light, F[3], F[6]], (g) => Math.sin(g) < 0);
drawPs(p, ps, "back", FR);
column.draw(p, top(), FR, SM, 1 - t / 1.4, plume.hot());
plume.draw(p, FR, SM);
blazes.drawBack(p);
},
draw(p) {
const k = t / 0.6;
if (k < 1) band(p, 0, 0.5, 132 * ease.outCubic(k), 0.16, Math.max(1, 6 * (1 - k)), 1.15 - k, [st.body, st.light, F[3], F[6]], (g) => Math.sin(g) >= 0);
if (t < 0.04) {
dome(p, F, 0, 44, 1);
p.glow(0, -30, 68, WHITE, 0.6);
} else if (t < 0.11) dome(p, F, 0, 38 - (t - 0.04) * 120, 1 - (t - 0.04) / 0.07);
for (const b of rocks.list) {
if (b.pts) trail(p, b.pts, t, FR, SM, 0.45, 0.6 + b.s * 0.3, b.heat);
rock(p, b, st, FR);
}
drawPs(p, ps, "front", FR);
if (t < 0.24) flare(p, 0, -14, 70 * Math.pow(1 - t / 0.24, 1.4), 1 - t / 0.24, F);
if (t < 0.5) {
const u = t / 0.5, r = 34 + 80 * ease.outCubic(u);
p.ring(0, 0, r, Math.max(1, 3 * (1 - u) + 0.5), u < 0.3 ? F[6] : u < 0.6 ? F[5] : F[3], (v, a) => (Math.sin(a) > 0 ? 0 : Math.min(1, (1 - u) * 1.6)));
glowDome(p, 0, 0, r, 6, F[4], 0.35 * (1 - u));
}
for (const f of flashes) {
const k2 = f.life / f.max, r = f.r * (0.8 + 0.2 * k2);
p.circle(f.x, f.y, r + 1.2, F[2]);
p.circle(f.x, f.y, r, k2 > 0.45 ? F[6] : F[5]);
p.circle(f.x, f.y, r * 0.6, k2 > 0.45 ? WHITE : F[6]);
}
for (const r of rings) {
const k2 = r.life / r.max, e = 1 - Math.pow(k2, 3);
p.ring(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, Math.max(1, r.thick * k2 + 0.4), r.c, Math.min(1, k2 * 1.6));
}
const hot = plume.hot(), flash = Math.max(0, 1 - t / 0.9);
pool(p, 0, 1, 150, 22, F[3], 0.24 * hot + 0.5 * flash * flash);
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["explosions/small-explosion"]=(function(){
const {Particles,Bits,Lights,Blazes,P,PF,B,Rng,fit,band,clamp,smooth,ease,rand,TAU,WHITE,hex,mix,scale,rgb}=CORE;
const meta = {
name: "Explosion",
desc: "A ground blast: a white flash and shock rings, fire that cools into a rolling smoke column, sparks, burning brands that land and keep burning, tumbling rocks and a glowing scorch.",
tags: ["explosion", "fire", "smoke", "debris", "impact", "one-shot"],
size: [300, 240],
origin: [150, 196],
duration: 5.4,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#4a1712", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], stone: "#4a3f69", size: 1, seed: 7 },
};
const SOOT = hex("#0d0a12"), SOOT2 = hex("#17121d"), OUTLINE = hex("#1a1422"), WARM = rgb(255, 176, 96);
function stone(c) {
c = hex(c);
return { light: mix(scale(c, 1.35), WHITE, 0.08), body: c, shade: scale(c, 0.64), dust: mix(scale(c, 1.2), rgb(150, 140, 150), 0.3) };
}
function scorch(p, F, t, rx0, cool, fade) {
if (fade <= 0) return;
const rx = rx0 * Math.min(1, t / 0.08), ry = 4, heat = [...F].reverse();
for (let y = 0; y <= 2; y++)
for (let x = Math.floor(-rx); x <= Math.ceil(rx); x++) {
const dx = (x + 0.5) / rx, dy = (y + 0.5) / ry, d = Math.sqrt(dx * dx + dy * dy);
if (d > 1) continue;
const k = rand(x * 31 + y, 3), T = Math.pow(clamp(1 - t / cool), 1.4) * (1.25 - d) - k * 0.35;
if (T > 0.06) {
const c = heat[Math.min(heat.length - 1, Math.floor((1 - Math.min(1, T)) * (heat.length - 1)))];
p.dot(x, y, c, fade);
if ((x & 3) === 0) p.glow(x + 0.5, y, 6, c, 0.18 * T * fade);
} else p.dot(x, y, d < 0.5 ? SOOT : SOOT2, (d < 0.95 - k * 0.3 ? 1 : 1 - d) * fade);
}
}
function rock(p, b, st) {
const r = 0.6 + b.s * 0.75, fade = Math.min(1, b.life / 0.5), lx = Math.cos(b.a) * r * 0.4, ly = Math.sin(b.a) * r * 0.4;
p.shade(b.x - r - 1, b.y - r - 1, b.x + r + 1, b.y + r + 1, (x, y, out) => {
const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx * 1.15, dy);
if (d > r + 0.9) return;
const lit = dx * lx + dy * ly;
out.c = d > r ? OUTLINE : lit < -0.4 ? st.light : lit > 0.6 ? st.shade : st.body;
out.a = fade;
});
}
function create(o) {
const F = fit(o.palette, 8), S = o.size, RAD = 18 * S, POWER = 0.9 * Math.pow(S, 0.8), EARTH = 1.6, st = stone(o.stone);
const R = new Rng(o.seed), floor = () => 0;
let blazes;
const ps = new Particles({ rng: R, ground: floor, sparks: [F[6], F[5], F[3], F[2]], onLand: (x, y) => blazes.add(x, y - 0.25, R.range(0.9, 1.5), R.range(0.55, 0.85)) });
blazes = new Blazes(ps);
const rocks = new Bits({ ground: floor }), lights = new Lights(), flashes = [], rings = [];
const Y = -RAD * 0.3;
let t = 0;
flashes.push({ r: RAD * 1.05, life: 0.06, max: 0.06 });
rings.push({ r0: RAD * 0.45, r1: RAD * 2.7, life: 0.34, max: 0.34, thick: 3, c: F[5] }, { r0: RAD * 0.3, r1: RAD * 1.6, life: 0.22, max: 0.22, thick: 1.8, c: F[3] });
lights.add(0, Y, RAD * 3.4, WARM, 0.6 * POWER, 0.7);
lights.add(0, Y, RAD * 1.6, WHITE, 0.6, 0.08);
for (let i = 0; i < 5; i++) ps.spawn(P.FIRE, R.range(-2.5, 2.5), Y + R.range(-2.5, 2.5), R.range(-20, 20), R.range(-40, -10), R.range(0.18, 0.3), 0, R.range(RAD * 0.4, RAD * 0.55));
for (let i = 0; i < Math.round(28 * POWER); i++) {
const a = R.range(0, TAU), d = R.range(0, RAD * 0.55), sp = R.range(40, 210) * POWER;
ps.spawn(P.FIRE, Math.cos(a) * d, Y + Math.sin(a) * d, Math.cos(a) * sp, Math.sin(a) * sp * 0.8 - 40, R.range(0.55, 1.15), 0, R.range(RAD * 0.22, RAD * 0.46), 0, R.chance(0.45) ? PF.SMOKES | PF.BIG : 0);
}
for (let i = 0; i < 5; i++) {
const a = R.range(0, TAU), d = R.range(RAD * 0.1, RAD * 0.5);
ps.spawn(P.SMOKE, Math.cos(a) * d, Y + Math.sin(a) * d, Math.cos(a) * 30, Math.sin(a) * 20 - 30, R.range(0.9, 1.5), rgb(34, 29, 38), R.range(RAD * 0.15, RAD * 0.26), R.range(0.06, 0.2), PF.BIG);
}
for (let i = 0; i < 5; i++) ps.spawn(P.FIRE, R.range(-RAD * 0.25, RAD * 0.25), Y, R.range(-12, 12), R.range(-180, -100), R.range(0.8, 1.3), 0, R.range(RAD * 0.24, RAD * 0.36), R.range(0, 0.1), R.chance(0.6) ? PF.SMOKES | PF.BIG : 0);
for (let i = 0; i < Math.round(10 * POWER); i++) {
const a = R.range(0, TAU), d = R.range(0, RAD * 0.7), sp = R.range(15, 100);
ps.spawn(P.SMOKE, Math.cos(a) * d, Y + Math.sin(a) * d, Math.cos(a) * sp, Math.sin(a) * sp * 0.6 - 35, R.range(1.8, 2.8), 0, R.range(RAD * 0.26, RAD * 0.44), R.range(0.12, 0.45), PF.BIG);
}
for (let i = 0; i < Math.round(80 * POWER); i++) {
const a = R.range(0, TAU), sp = R.range(140, 380) * POWER;
ps.spawn(P.SPARK, 0, Y, Math.cos(a) * sp, Math.sin(a) * sp - 70, R.range(0.18, 0.6));
}
for (let i = 0; i < Math.round(40 * POWER); i++) {
const a = R.range(0, TAU), sp = R.range(30, 150);
ps.spawn(P.EMBER, Math.cos(a) * RAD * 0.4, Y + Math.sin(a) * RAD * 0.4, Math.cos(a) * sp, Math.sin(a) * sp - 75, R.range(1.2, 2.6), F[3]);
}
for (let i = 0; i < Math.round(R.range(9, 14) * Math.max(0, POWER - 0.55)); i++) {
const a = -Math.PI / 2 + R.range(-1.35, 1.35), sp = R.range(170, 330);
ps.spawn(P.BRAND, 0, Y, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.7, 1.3));
}
for (let i = 0; i < Math.round(RAD * 0.5); i++) {
const s = R.sign();
ps.spawn(P.SMOKE, s * R.range(0, RAD * 0.6), -R.range(1, 5 + RAD * 0.04), s * R.range(3, 9.5) * RAD, -R.range(2, 15), R.range(1.1, 2.0), st.dust, R.range(4, 7) + RAD / 6, R.range(0, 0.06), PF.BIG);
}
for (let i = 0; i < 26 * Math.min(1.5, S); i++)
rocks.add({ kind: B.CHUNK, x: R.range(-0.4, 0.4) * RAD, y: -3, vx: R.range(-9, 9) * RAD * 0.25, vy: -R.range(7, 16) * RAD * 0.9, g: 1, drag: 0.4, bounce: 0.3, life: R.range(1.8, 2.6), a: R.range(0, TAU), va: R.range(-16, 16), s: R.int(1, 3) });
for (let i = 0; i < Math.round(EARTH * RAD * 4); i++) {
const u = R.range(-1, 1), a = -Math.PI / 2 + u * 0.5, sp = R.range(5, 15) * RAD * (1 - 0.45 * Math.abs(u));
ps.spawn(P.GRIT, u * 0.25 * RAD, -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1.2, 2.2), R.pick([st.light, st.body, st.body, st.shade]), R.chance(0.45) ? 2 : 1);
}
for (let i = 0; i < Math.round(EARTH * 12); i++)
ps.spawn(P.SMOKE, R.range(-0.3, 0.3) * RAD, -R.range(2, RAD * 0.6), R.range(-15, 15), -R.range(60, 190) * EARTH * 0.6, R.range(1.6, 2.6), st.dust, R.range(5, 9) * Math.sqrt(S) + RAD / 7, R.range(0, 0.15), PF.BIG);
return {
update(dt) {
t += dt;
for (const a of [flashes, rings]) for (let i = a.length - 1; i >= 0; i--) if ((a[i].life -= dt) <= 0) a.splice(i, 1);
rocks.update(dt);
for (const b of rocks.list)
if (b.rest && !b.dusted) {
b.dusted = true;
for (let i = 0; i < 3; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(10, 55) * 0.6, -R.range(2, 22), R.range(0.3, 0.65), st.dust, R.range(1.3, 2.8));
}
blazes.update(dt);
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
scorch(p, F, t, 22 * S, 1.2 + RAD / 14, 1 - smooth(meta.duration - 1.2, meta.duration - 0.2, t));
ps.draw(p, "back");
blazes.drawBack(p);
const k = t / 0.5;
if (k < 1) band(p, 0, 0.5, 80 * S * ease.outCubic(k), 0.16, Math.max(1, (2 + RAD / 9) * (1 - k)), 1.15 - k, [st.body, st.light, F[3], F[6]], (g) => Math.sin(g) < 0);
},
draw(p) {
const k = t / 0.5;
if (k < 1) band(p, 0, 0.5, 80 * S * ease.outCubic(k), 0.16, Math.max(1, (2 + RAD / 9) * (1 - k)), 1.15 - k, [st.body, st.light, F[3], F[6]], (g) => Math.sin(g) >= 0);
for (const b of rocks.list) rock(p, b, st);
ps.draw(p, "front");
for (const f of flashes) {
const k2 = f.life / f.max, r = f.r * (0.8 + 0.2 * k2);
p.circle(0, Y, r + 1.2, F[2]);
p.circle(0, Y, r, k2 > 0.45 ? F[6] : F[5]);
p.circle(0, Y, r * 0.6, k2 > 0.45 ? WHITE : F[6]);
}
for (const r of rings) {
const k2 = r.life / r.max, e = 1 - Math.pow(k2, 3);
p.ring(0, Y, r.r0 + (r.r1 - r.r0) * e, Math.max(1, r.thick * k2 + 0.4), r.c, Math.min(1, k2 * 1.6));
}
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["explosions/plasma-explosion"]=(function(){
const {Particles,Lights,P,Rng,rng,fit,band,bolt,forks,flare,sparkle,clamp,smooth,ease,noise,TAU,WHITE}=CORE;
const {cull}=_lib_explosions__lib_js;
const meta = {
name: "Plasma explosion",
desc: "A blue-violet energy blast with no smoke: a white flash, a ball of plasma swelling into a thinning shell, shock rings in and out of depth, lightning arcs crackling off it.",
tags: ["explosion", "plasma", "energy", "electric", "magic", "sci-fi", "one-shot"],
size: [224, 200],
origin: [112, 100],
duration: 1.7,
loop: false,
fps: 30,
bg: "dark",
options: {
palette: ["#0a0828", "#1a1c6e", "#2c3cc0", "#4a7cf0", "#7cc0ff", "#c8ecff", "#ffffff"],
accent: ["#1c0a30", "#4a1a8c", "#8a3ce0", "#c48cff", "#f0d8ff"],
seed: 7,
},
};
const BALL = 0.55;
function create(o) {
const C = fit(o.palette, 7), V = fit(o.accent, 5), R = new Rng(o.seed);
const ps = new Particles({ rng: R, sparks: [C[6], C[5], C[4], V[3]] }), lights = new Lights();
lights.add(0, 0, 96, C[4], 1, 0.6);
lights.add(0, 0, 40, WHITE, 0.9, 0.1);
lights.add(0, 0, 70, V[2], 0.5, 1.1);
for (let i = 0; i < 46; i++) {
const a = R.range(0, TAU), sp = R.range(140, 360);
ps.spawn(P.MOTE, Math.cos(a) * 4, Math.sin(a) * 4, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.2, 0.42), R.pick([C[6], C[5], C[4], V[3]]), R.range(0.7, 1.1));
}
for (let i = 0; i < 26; i++) {
const a = R.range(0, TAU), sp = R.range(40, 140);
ps.spawn(P.FLAKE, Math.cos(a) * 10, Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.8, 1.5), R.pick([C[5], V[3], V[4]]), R.range(0.6, 1.6));
}
let t = 0;
return {
update(dt) {
t += dt;
if (t > 0.12 && t < 0.9 && R.chance(30 * dt)) {
const a = R.range(0, TAU), r = shell(t);
ps.spawn(P.STAR, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * R.range(10, 40), Math.sin(a) * R.range(10, 40), R.range(0.3, 0.6), R.chance(0.5) ? C[5] : V[4], R.range(0.5, 1.8));
}
ps.update(dt);
cull(ps, -meta.origin[0] + 3, -meta.origin[1] + 3, meta.size[0] - meta.origin[0] - 3, meta.size[1] - meta.origin[1] - 3);
lights.update(dt);
},
drawBack(p) {
tilted(p, t, C, V, true);
},
draw(p) {
if (t < BALL) {
const u = t / BALL, r = shell(t), hollow = smooth(0.35, 1, u), boil = Math.floor(t * 20);
p.shade(-r - 3, -r - 3, r + 3, r + 3, (x, y, out) => {
const d = Math.hypot(x, y), a = Math.atan2(y, x), edge = r * (1 + 0.1 * noise(a * 3 + boil * 0.7, 3));
if (d > edge) return;
const v = d / edge;
if (v < hollow * 0.92) return;
const n = noise(a * 4 + d * 0.25 + boil * 0.5, 5), w = v + n * 0.14, fil = Math.abs(Math.sin(a * 5 + d * 0.32 - t * 14 + n * 2.5)) < 0.1;
out.k = 0.25 * (1 - u);
if (v > 0.9) return V[2];
if (fil && v > 0.3) return u < 0.5 ? WHITE : C[5];
return w < 0.32 - u * 0.25 ? WHITE : w < 0.52 ? C[5] : w < 0.72 ? C[4] : w < 0.86 ? (u < 0.5 ? C[3] : V[3]) : V[2];
});
p.glow(0, 0, r * 1.6 + 6, C[4], 0.6 * (1 - u));
}
if (t < 0.07) p.circle(0, 0, 9 - t * 60, WHITE);
if (t < 0.25) flare(p, 0, 0, 52 * Math.pow(1 - t / 0.25, 1.3), 1 - t / 0.25, C);
const u1 = t / 0.42;
if (u1 < 1) {
p.ring(0, 0, 8 + 84 * ease.outCubic(u1), Math.max(1, 3 * (1 - u1)), u1 < 0.25 ? WHITE : C[5], 1.15 - u1);
p.glowRing(0, 0, 8 + 84 * ease.outCubic(u1), 5, C[4], 0.35 * (1 - u1));
}
const u2 = (t - 0.06) / 0.6;
if (u2 > 0 && u2 < 1) p.ring(0, 0, 6 + 60 * ease.outCubic(u2), Math.max(1, 2 * (1 - u2)), V[3], 1.1 - u2);
const left = 1 - smooth(0.15, 0.85, t), strike = Math.floor(t * 18);
if (left > 0) {
const r = rng(o.seed, strike, 17), n = 2 + Math.round(4 * left);
for (let i = 0; i < n; i++) {
const a = r.range(0, TAU), L = r.range(26, 58) * (0.45 + 0.55 * left), path = bolt(r, 0, 0, Math.cos(a) * L, Math.sin(a) * L, { jag: 0.28, depth: 4 });
arc(p, path, C, V, 0.8 * left);
if (r.chance(0.5)) for (const f of forks(r, path, { count: 1, len: 14, jag: 0.35 })) arc(p, f, C, V, 0.5 * left);
}
const rs = shell(t);
for (let i = 0; i < 3; i++) {
const a = r.range(0, TAU), b = a + r.range(0.3, 0.6);
arc(p, bolt(r, Math.cos(a) * rs, Math.sin(a) * rs, Math.cos(b) * rs, Math.sin(b) * rs, { jag: 0.4, depth: 3 }), C, V, 0.6 * left);
}
}
tilted(p, t, C, V, false);
ps.draw(p);
lights.draw(p);
},
};
}
function shell(t) {
return 5 + 30 * ease.outCubic(clamp(t / BALL));
}
function tilted(p, t, C, V, back) {
const u = (t - 0.03) / 0.5;
if (u <= 0 || u >= 1) return;
band(p, 0, 4, 12 + 86 * ease.outCubic(u), 0.28, Math.max(1, 4 * (1 - u)), 1.15 - u, [V[1], V[2], C[4], C[5]], (g) => (Math.sin(g) < 0) === back, u < 0.15);
}
function arc(p, path, C, V, k) {
if (k <= 0.05) return;
for (let i = 1; i < path.length; i++) {
const [ax, ay] = path[i - 1], [bx, by] = path[i];
p.glowLine(ax, ay, bx, by, 5, V[2], 0.18 * k);
p.line(ax + 1, ay, bx + 1, by, C[4], k * 0.8);
p.line(ax, ay, bx, by, i < path.length * 0.6 ? WHITE : C[5], Math.min(1, k * 1.4));
}
}
return {meta,create};
})();
FX["explosions/smoke-bomb"]=(function(){
const {Particles,Lights,P,Rng,fit,flare,clamp,smooth,TAU,WHITE,hex}=CORE;
const {lobe,cull,fadeEdges,pool,OUTLINE}=_lib_explosions__lib_js;
const meta = {
name: "Smoke bomb",
desc: "A round canister clinks down, fuse sparking, and pops: thick grey-violet smoke gushes out, rolls along the floor, billows into a cloud that hides all, then thins to wisps.",
tags: ["smoke", "smoke-bomb", "ninja", "vanish", "escape", "ground", "one-shot"],
size: [260, 176],
origin: [130, 156],
duration: 5,
loop: false,
fps: 30,
bg: "ground",
options: {
palette: ["#0e0b14", "#1e1828", "#30283e", "#463c58", "#62567a", "#867a9e", "#aea4c4"],
canister: ["#16121e", "#2a2434", "#443c52", "#686078", "#9c94ac"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
seed: 3,
},
};
const POP = 0.95, R0 = 4, BAND = [hex("#3a1418"), hex("#7a2a24"), hex("#b84a34")];
const GRIT = [hex("#5a4f6b"), hex("#3e3650"), hex("#776c88")];
function step(c, dt, hit) {
if (c.rest) return;
c.vy += 900 * dt;
c.x += c.vx * dt;
c.y += c.vy * dt;
if (c.y >= -R0 && c.vy > 0) {
c.y = -R0;
if (c.vy > 80) {
hit?.(c.x, c.vy);
c.vy = -c.vy * 0.38;
c.vx *= 0.78;
} else c.vy = 0;
}
if (c.vy === 0 && c.y >= -R0 - 0.01) {
c.vx -= c.vx * 3 * dt;
if (Math.abs(c.vx) < 2) (c.vx = 0), (c.rest = true);
}
c.a += (c.vy === 0 ? c.vx / R0 : c.va) * dt;
}
function create(o) {
const C = fit(o.palette, 7), K = fit(o.canister, 5), R = new Rng(o.seed), floor = () => 0;
const SM = [C[5], C[4], C[3], C[2], C[1]];
const [W, H] = meta.size, [OX, OY] = meta.origin, X0 = -OX + 3, X1 = W - OX - 3, Y0 = -OY + 3, Y1 = H - OY - 3;
const ps = new Particles({ rng: R, ground: floor, sparks: o.sparks }), lights = new Lights();
const start = { x: -70, y: -60, vx: 125, vy: -80, va: 7, a: 0, rest: false };
const sim = { ...start };
for (let i = 0; i < 2400 && !sim.rest; i++) step(sim, 1 / 240);
const can = { ...start, x: start.x - sim.x };
const N = 52, lobes = Array.from({ length: N }, (_, i) => {
const kind = [0, 0, 1, 1, 2, 3][i % 6], side = R.sign();
const ang = kind === 0 || kind === 3 ? (side > 0 ? -R.range(0, 0.25) : Math.PI + R.range(0, 0.25)) : -Math.PI / 2 + R.range(-0.6, 0.6);
const sp = [R.range(70, 170), R.range(0, 25), R.range(45, 95), R.range(20, 60)][kind];
const r1 = [R.range(12, 17), R.range(16, 22), R.range(13, 18), R.range(14, 19)][kind];
const t0 = kind === 3 ? POP + R.range(0.45, 1.5) : POP + 0.6 * Math.pow(i / (N - 1), 1.6) + R.range(0, 0.03);
return { kind, t0, vx: Math.cos(ang) * sp, vh: -Math.sin(ang) * sp, d: R.range(-1, 1), r0: R.range(5, 8), r1, f: R.range(-0.45, 0.4), wob: R.range(0, TAU), on: false, x: 0, h: 0, age: 0 };
});
let t = 0, popped = false;
const fuseTip = () => [can.x + Math.sin(can.a) * (R0 + 2.5), can.y - Math.cos(can.a) * (R0 + 2.5)];
const radius = (b) => (b.r0 + (b.r1 - b.r0) * (1 - Math.exp(-b.age / 0.28))) * (1 + 0.05 * Math.sin(t * 3 + b.wob)) * (1 + 0.35 * thin(b));
const thin = (b) => smooth(2.5 + b.f, 3.9 + b.f * 0.6, t);
return {
update(dt) {
t += dt;
step(can, dt, (x, sp) => {
for (let i = 0; i < 3; i++) ps.spawn(P.SPARK, x, -1, R.range(-70, 70), -R.range(40, 110), R.range(0.06, 0.14));
for (let i = 0; i < 3; i++) ps.spawn(P.DUST, x + R.range(-2, 2), -0.5, R.sign() * R.range(10, 40), -R.range(4, 14), R.range(0.3, 0.55), GRIT[2], R.range(1.4, 2.4));
});
if (t < POP) {
const [fx, fy] = fuseTip(), hurry = smooth(POP - 0.4, POP, t);
if (R.chance((26 + 50 * hurry) * dt)) ps.spawn(P.SPARK, fx, fy, R.range(-50, 50), -R.range(30, 100), R.range(0.08, 0.18));
if (R.chance(8 * dt)) ps.spawn(P.VAPOUR, fx, fy - 1, R.range(-4, 4), -R.range(10, 18), R.range(0.5, 0.8), C[5], R.range(1, 1.8));
} else if (!popped) {
popped = true;
lights.add(can.x, -9, 64, C[6], 0.75, 0.22);
lights.add(can.x, -5, 22, WHITE, 0.7, 0.06);
for (let i = 0; i < 30; i++) {
const a = R.range(-Math.PI - 0.35, 0.35), sp = R.range(120, 300);
ps.spawn(P.SPARK, can.x, -5, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.15, 0.4));
}
for (let i = 0; i < 26; i++) {
const u = R.range(-1, 1), a = -Math.PI / 2 + u * 0.9, sp = R.range(80, 220) * (1 - 0.35 * Math.abs(u));
ps.spawn(P.GRIT, can.x + u * 4, -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.9, 1.6), R.pick(GRIT), R.chance(0.35) ? 2 : 1);
}
Object.assign(can, { vy: -95, vx: R.range(-25, 25), va: R.sign() * 9, rest: false });
}
const wind = 6 * smooth(1.8, 3.2, t);
for (const b of lobes) {
if (!b.on) {
if (t < b.t0) continue;
(b.on = true), (b.x = can.x + R.range(-2, 2)), (b.h = 1);
}
b.age += dt;
b.vx -= b.vx * 2.4 * dt;
b.vh += [14 * smooth(0.7, 1.6, b.age), 3 + 9 * smooth(0.8, 1.8, b.age), 6 + 12 * smooth(0.3, 1.4, b.age), 10 * smooth(0.8, 1.6, b.age)][b.kind] * dt;
b.vh -= b.vh * 1.6 * dt;
b.x += (b.vx + wind) * dt;
b.h = Math.max(0, b.h + b.vh * dt);
const k = thin(b);
if (k > 0.12 && k < 0.85 && R.chance(1.8 * dt)) {
const r = radius(b), life = Math.min(R.range(1, 1.6), meta.duration - 0.15 - t);
if (life > 0.3) ps.spawn(P.VAPOUR, b.x + R.range(-r, r) * 0.5, -(b.h + r * 1.4), wind + R.range(-6, 10), -R.range(8, 20), life, C[4], r * R.range(0.3, 0.45));
}
}
if (t > POP + 0.5 && t < 4.1 && R.chance(4 * dt)) ps.spawn(P.VAPOUR, can.x, can.y - 3, R.range(-3, 3), -R.range(8, 16), R.range(0.6, 0.9), C[4], R.range(1.5, 2.5));
ps.update(dt);
cull(ps, X0, Y0, X1, Y1);
fadeEdges(ps, X0, X1, 20, Y1);
lights.update(dt);
},
drawBack(p) {
ps.draw(p, "back");
clouds(p, true);
},
draw(p) {
const fade = 1 - smooth(4.3, 4.8, t);
if (fade > 0) drawCanister(p, K, can, t < POP, fade);
if (t < POP) {
const [fx, fy] = fuseTip();
p.px(fx, fy, Math.sin(t * 50) > 0 ? WHITE : hex(o.sparks[1]));
p.glow(fx, fy, 6, hex(o.sparks[2]), 0.45 + 0.2 * Math.sin(t * 37));
}
clouds(p, false);
ps.draw(p, "front");
const u = t - POP;
if (u >= 0 && u < 0.067) {
p.circle(can.x, -5, 6.5, C[5]);
p.circle(can.x, -5, 4.5, WHITE);
}
if (u >= 0 && u < 0.16) flare(p, can.x, -5, 22 * (1 - u / 0.16), 1 - u / 0.16, [C[3], C[4], C[5], C[6]]);
if (u >= 0 && u < 0.35) pool(p, can.x, 1, 50, 8, C[6], 0.5 * (1 - u / 0.35));
lights.draw(p);
},
};
function clouds(p, back) {
const on = lobes.filter((b) => b.on);
if (!on.length) return;
let top = 0;
for (const b of on) top = Math.min(top, -(b.h + radius(b) * 1.92));
for (const b of on.filter((b) => b.d < -0.35 === back).sort((a, b) => a.d - b.d)) {
const r = radius(b), y = -(b.h + r * 0.92) + b.d * 2.5, k = thin(b);
const a = Math.min(1, b.age / 0.05) * Math.pow(1 - k, 1.4) * 0.97 * (1 - smooth(-OY + 34, -OY + 6, y - r));
if (a <= 0.01) continue;
const shade = (y - top) / Math.max(20, -top) > 0.55 ? 1 : 0;
lobe(p, b.x, y, r, SM, SM, 0, 0, a, b.d, Math.min(2, shade + (k > 0.6 ? 1 : 0)), 1);
}
}
}
function drawCanister(p, K, c, live, a) {
const ca = Math.cos(c.a), sa = Math.sin(c.a);
p.shade(c.x - R0 - 2, c.y - R0 - 2, c.x + R0 + 2, c.y + R0 + 2, (px, py, out) => {
const dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy);
if (d > R0 + 1) return;
out.a = a;
if (d > R0) return OUTLINE;
const v = -dx * sa + dy * ca, lit = -(dx * 0.6 + dy * 0.8) / R0;
if (Math.abs(v) < 0.9) return BAND[lit > 0.3 ? 2 : lit > -0.4 ? 1 : 0];
if (d < R0 * 0.5 && lit > 0.45) return K[4];
return K[lit > 0.5 ? 3 : lit > 0 ? 2 : lit > -0.5 ? 1 : 0];
});
const cx = c.x + sa * R0, cy = c.y - ca * R0;
if (live) p.line(cx, cy, cx + sa * 2.5, cy - ca * 2.5, hex("#8a6a48"), a);
else p.dot(cx, cy, K[0], a);
}
return {meta,create};
})();
FX["melee/sword-slash"]=(function(){
const {Particles,P,Rng,fit,sparkle,clamp,smooth,ease,TAU,READY}=CORE;
const meta = {
name: "Sword slash",
desc: "A tilted crescent whips round in two frames, cools from white to deep blue as it trails off, glints at the tip and throws sparks.",
tags: ["melee", "slash", "sword", "combat", "directional", "one-shot"],
size: [136, 104],
origin: [44, 92],
duration: 0.75,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#b8c9e8", "#e8f1ff", "#ffffff"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
radius: 42,
seed: 2,
},
};
const GUARD = { ...READY, weapon: "sword", fx: 12, fy: -21, sa: -0.85 };
const WIND = { ...GUARD, x: -8, crouch: 4, lean: -4, fx: -7, fy: -35, sa: -2.65, bx: 9, by: -25, armsFront: true, ffx: 9, fbx: -8 };
const CUT = { ...GUARD, x: 0, crouch: 2, lean: 3, fx: 16, fy: -37, sa: -1.45, bx: -7, by: -24, ffx: 11, fbx: -10, ghost: 1 };
const DOWN = { ...GUARD, x: 2, crouch: 5, lean: 5, fx: 20, fy: -21, sa: 0.62, bx: -9, by: -24, ffx: 13, fbx: -10, toeB: true };
const act = {
target: { x: 58 },
poses: [
[-0.55, { ...GUARD, x: -8 }],
[-0.3, WIND],
[-0.08, { ...WIND, crouch: 5, lean: -5 }],
[0, CUT, "snap"],
[0.06, DOWN, "snap"],
[0.3, { ...DOWN, x: 3, crouch: 6 }],
[0.58, { ...GUARD, x: 1, crouch: 3, fx: 15, fy: -21, sa: 0.1, bx: -5, by: -21, ffx: 9, fbx: -7 }],
[0.86, { ...GUARD, x: -8 }],
],
hits: [{ t: 0.06, stop: 0.14, shake: 0.18, amp: 2, push: 2.8, straw: 18 }],
dust: [{ t: 0.06, x: 16, n: 7, dir: 1 }, { t: 0.06, x: -11, n: 4, dir: -1 }],
};
function onArc(s, r, a) {
const lx = Math.cos(a) * r, ly = Math.sin(a) * r * s.sy, c = Math.cos(s.rot), n = Math.sin(s.rot);
return [s.cx + lx * c - ly * n, s.cy + lx * n + ly * c];
}
function crescent(p, s, ta, L, W, age) {
if (Math.abs(L) < 0.02 || W < 0.3) return;
const R = s.ramp, n = R.length, dir = Math.sign(L), span = Math.abs(L), c = Math.cos(s.rot), sn = Math.sin(s.rot), B = s.R + 2;
p.shade(s.cx - B, s.cy - B, s.cx + B, s.cy + B, (x, y, out) => {
const dx = x - s.cx, dy = y - s.cy, lx = dx * c + dy * sn, ly = (-dx * sn + dy * c) / s.sy, r = Math.hypot(lx, ly);
if (r > s.R + 0.5 || r < s.R - W - 1) return;
let u = (dir * (Math.atan2(ly, lx) - ta)) % TAU;
if (u < 0) u += TAU;
if (u > span) return;
const v = u / span, w = W * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6);
if (w < 0.35) return;
const q = (s.R - r) / w;
if (q < 0 || q > 1) return;
const ci = q < 0.22 && age < 0.5 ? 0 : Math.round(q * (n - 1) * 0.75 + age * 2.4 - v * 0.8 + 0.4);
out.c = R[n - 1 - clamp(ci, 0, n - 1)];
out.a = Math.min(1, v / 0.4);
});
for (let u = 0; u <= span; u += 0.3) {
const [x, y] = onArc(s, s.R - W * 0.4, ta + dir * u);
p.glow(x, y, 5 + W, R[n - 3], 0.22 * (1 - age) * (u / span));
}
}
function drawSlash(p, s, t) {
const u = t - s.t0;
if (u < 0) return;
const span = s.a1 - s.a0, head = ease.outExpo(clamp(u / s.sweep)), tail = smooth(s.sweep + s.hold, s.sweep + s.hold + s.trail, u);
const age = clamp(u / (s.sweep + s.hold + s.trail));
if (tail < 1) crescent(p, s, s.a0 + span * tail, span * (head - tail), s.W * (1 - tail * 0.55), age);
const th = 0.7 * (1 - clamp((u - s.sweep - s.hold) / (s.trail + 0.2)));
if (tail > 0.02 && th > 0)
for (let k = 0; k <= tail; k += 0.6 / (Math.abs(span) * s.R)) {
const [x, y] = onArc(s, s.R - 0.5, s.a0 + span * k);
p.dot(x, y, s.ramp[1], th * (0.4 + 0.6 * k));
}
}
function tipOf(s) {
const [x, y] = onArc(s, s.R - s.W * 0.3, s.a1), [x2, y2] = onArc(s, s.R - s.W * 0.3, s.a1 + Math.sign(s.a1 - s.a0) * 0.05);
const l = Math.hypot(x2 - x, y2 - y) || 1;
return { x, y, dx: (x2 - x) / l, dy: (y2 - y) / l };
}
function create(o) {
const C = fit(o.palette, 7), Rg = new Rng(o.seed), ps = new Particles({ rng: Rg, ground: () => 0, sparks: o.sparks });
const R0 = o.radius, a0 = -2.55, a1 = 0.95;
const A = { cx: 6, cy: -26, R: R0, sy: 0.6, rot: -0.38, a0, a1, W: 12, t0: 0, sweep: 0.06, hold: 0.06, trail: 0.24, ramp: C };
const E = { ...A, R: R0 * (33 / 42), W: R0 * (4.5 / 42), a0: a0 + (a1 - a0) * 0.1, a1: a1 - (a1 - a0) * (0.15 / 3.5), t0: 0.017, hold: 0.03, trail: 0.2, ramp: C.slice(0, 6) };
const tip = tipOf(A);
let t = 0, landed = false;
return {
update(dt) {
t += dt;
if (!landed && t >= A.sweep) {
landed = true;
for (let i = 0; i < 10; i++) {
const a = Math.atan2(tip.dy, tip.dx) + Rg.range(-0.5, 0.5), sp = Rg.range(150, 400);
ps.spawn(P.SPARK, tip.x, tip.y, Math.cos(a) * sp, Math.sin(a) * sp, Rg.range(0.12, 0.35));
}
for (let i = 0; i < 16; i++) {
const a = a0 + (a1 - a0) * Rg.range(0.3, 1), [x, y] = onArc(A, A.R, a);
const ox = x - A.cx, oy = y - A.cy, l = Math.hypot(ox, oy) || 1, sp = Rg.range(30, 100);
ps.spawn(P.MOTE, x, y, (ox / l) * sp, (oy / l) * sp - 10, Rg.range(0.25, 0.55), C[4 + Rg.int(0, 1)], 0.6);
}
}
ps.update(dt);
},
draw(p) {
drawSlash(p, E, t);
drawSlash(p, A, t);
const g = t - A.sweep * 0.6;
if (g > 0 && g < 0.22) sparkle(p, tip.x, tip.y, 9 * ease.outBack(Math.min(1, g / 0.05)) * (1 - g / 0.22), C[5], C[3], 0.6);
if (t < 0.3) {
const [x, y] = onArc(A, A.R - 4, A.a0 + (A.a1 - A.a0) * ease.outExpo(clamp(t / A.sweep)));
p.glow(x, y, 40, C[3], 0.5 * (1 - t / 0.3));
}
ps.draw(p);
},
};
}
return {meta,create};
})();
FX["melee/double-slash"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,flare,clamp,ease,WHITE,READY}=CORE;
const {through,slash,slashEnd,shavings,sliver}=_lib_melee__lib_js;
const meta = {
name: "Double slash",
desc: "A down cut, then an up cut that crosses it: the moment the X closes both strokes flash white, the crossing bursts with light and sparks, and a dotted X lingers.",
tags: ["melee", "slash", "combo", "sword", "cross", "combat", "directional", "one-shot"],
size: [164, 108],
origin: [44, 92],
duration: 0.8,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#2a0a22", "#5e1238", "#a01f4e", "#e0386a", "#ff86a6", "#ffd2dd", "#ffffff"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
seed: 6,
},
};
const STANCE = { ...READY, weapon: "sword", fx: 12, fy: -21, sa: -0.85 };
const HIGH = { ...STANCE, x: -7, crouch: 4, lean: -4, fx: -7, fy: -35, sa: -2.65, bx: 9, by: -25, armsFront: true, ffx: 9, fbx: -8 };
const LOW = { ...STANCE, x: 3, crouch: 6, lean: 6, fx: 22, fy: -20, sa: 0.62, bx: -8, by: -24, ffx: 13, fbx: -10, toeB: true };
const act = {
target: { x: 62 },
poses: [
[-0.42, { ...STANCE, x: -7 }],
[-0.18, HIGH],
[-0.04, { ...HIGH, crouch: 5 }],
[0, { ...STANCE, x: 0, crouch: 2, lean: 3, fx: 16, fy: -37, sa: -1.45, bx: -7, by: -24, ffx: 11, fbx: -9, ghost: 1 }, "snap"],
[0.06, LOW, "snap"],
[0.14, { ...LOW, x: 4, crouch: 6, lean: 5, fx: 20, fy: -17, sa: 0.85, ghost: 1 }],
[0.17, { ...LOW, x: 5, crouch: 3, lean: 5, fx: 22, fy: -28, sa: 0.1, by: -18, toeB: true, ghost: 1 }, "snap"],
[0.21, { ...LOW, x: 6, crouch: 1, lean: 6, fx: 19, fy: -37, sa: -0.95, by: -18, ffx: 13, fby: -6 }, "snap"],
[0.5, { ...LOW, x: 6, crouch: 3, lean: 3, fx: 18, fy: -36, sa: -1.05, by: -19, ffx: 12 }],
[0.92, { ...STANCE, x: -7 }],
],
hits: [
{ t: 0.06, stop: 0.05, shake: 0.08, amp: 1, push: 1.4, straw: 8 },
{ t: 0.16, stop: 0.14, shake: 0.2, amp: 2, push: 2.8, straw: 18, y: -28 },
],
dust: [{ t: 0.06, x: 16, n: 5, dir: 1 }, { t: 0.17, x: -8, n: 4, dir: -1 }],
};
const UP = 0.14; // the second cut starts
const R0 = 62;
const cut = (x, y, th, dir, span, extra) => through(x, y, th, dir, R0, span, 0.55, extra);
function create(o) {
const C = fit(o.palette, 7), Rg = new Rng(o.seed), ps = new Particles({ rng: Rg, ground: () => 0, sparks: o.sparks }), lights = new Lights();
const X = 34, Y = -23;
const down = cut(X, Y, 0.72, 1, 0.84, { W: 10, t0: 0, sweep: 0.06, hold: 0.07, trail: 0.24, ramp: C, lens: true });
const up = cut(X, Y, -0.66, -1, 0.84, { W: 11, t0: UP, sweep: 0.06, hold: 0.06, trail: 0.26, ramp: C, lens: true });
const ends = [slashEnd(down), slashEnd(up)], slivers = [-2.4, -1.1, 0.2, 1.6].map((a) => ({ a: a + Rg.range(-0.2, 0.2), r: Rg.range(5, 8), v: Rg.range(70, 120), arc: Rg.range(0.4, 0.7) }));
const CLOSE = UP + 0.012;
let t = 0, cut1 = false, cut2 = false, closed = false;
return {
update(dt) {
t += dt;
if (!cut1 && t >= down.sweep) {
cut1 = true;
shavings(ps, Rg, down, 10, [C[4], C[5]]);
for (let i = 0; i < 6; i++) {
const a = Math.atan2(ends[0].dy, ends[0].dx) + Rg.range(-0.5, 0.5), sp = Rg.range(120, 300);
ps.spawn(P.SPARK, ends[0].x, ends[0].y, Math.cos(a) * sp, Math.sin(a) * sp, Rg.range(0.12, 0.3));
}
}
if (!closed && t >= CLOSE) {
closed = true;
lights.add(X, Y, 56, C[3], 0.45, 0.4);
lights.add(X, Y, 18, WHITE, 0.6, 0.08);
for (let i = 0; i < 18; i++) {
const a = Rg.range(-Math.PI, Math.PI) * 0.8, sp = Rg.range(140, 360);
ps.spawn(P.SPARK, X, Y, Math.cos(a) * sp, Math.sin(a) * sp - 40, Rg.range(0.14, 0.4));
}
for (let i = 0; i < 5; i++) ps.spawn(P.STAR, X + Rg.range(-14, 14), Y + Rg.range(-12, 12), 0, -4, Rg.range(0.2, 0.4), Rg.chance(0.5) ? C[5] : WHITE, Rg.range(1, 2.2), Rg.range(0.05, 0.2));
}
if (!cut2 && t >= UP + up.sweep) {
cut2 = true;
shavings(ps, Rg, up, 12, [C[4], C[5]]);
}
ps.update(dt);
lights.update(dt);
},
draw(p) {
const flash = t >= CLOSE && t < CLOSE + 0.07 ? 1 : 0;
down.hot = up.hot = flash;
slash(p, down, t);
slash(p, up, t);
for (const [s, e] of [[down, ends[0]], [up, ends[1]]]) {
const g = t - s.t0 - s.sweep * 0.6;
if (g > 0 && g < 0.2) sparkle(p, e.x, e.y, 7 * ease.outBack(Math.min(1, g / 0.05)) * (1 - g / 0.2), C[5], C[3], 0.5);
}
const q = t - CLOSE;
if (q >= 0 && q < 0.26) {
const k = q / 0.26;
flare(p, X, Y, 22 * Math.pow(1 - k, 1.4), 1 - k, C);
p.glow(X, Y, 34, C[4], 0.35 * (1 - k));
}
if (q >= 0.03 && q < 0.15) {
const k = (q - 0.03) / 0.12;
for (const s of slivers) sliver(p, X, Y, s.a, s.r + s.v * (q - 0.03), s.arc * (1 - 0.4 * k), k < 0.4 ? C[6] : k < 0.7 ? C[5] : C[4], 1 - k);
}
for (const s of [down, up]) {
const u = t - s.t0;
if (u <= 0 || u >= 0.25) continue;
const e = slashEnd({ ...s, span: s.span * ease.outExpo(clamp(u / s.sweep)) });
p.glow(e.x, e.y, 40, C[3], 0.5 * (1 - u / 0.25));
}
ps.draw(p);
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["melee/heavy-cleave"]=(function(){
const {Particles,Bits,Lights,P,PF,B,Rng,fit,sparkle,band,clamp,smooth,ease,rand,TAU,WHITE,READY}=CORE;
const {swing,onSwing,smear,trace,glowAlong,stone,rock,cracks,star,sliver,along}=_lib_melee__lib_js;
const meta = {
name: "Heavy cleave",
desc: "A glint over the head, then a thick ember arc accelerates over the top into the floor: a white slam, glowing cracks, dust rolling both ways, grit and rising embers.",
tags: ["melee", "slash", "cleave", "axe", "heavy", "ground", "fire", "combat", "directional", "one-shot"],
size: [208, 116],
origin: [68, 96],
duration: 1.9,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#2a0c10", "#5c1414", "#a3241a", "#e0481c", "#ff8a2a", "#ffc23d", "#fff0a0", "#ffffff"],
stone: "#4a3f69",
seed: 5,
},
};
const REST_ = { ...READY, weapon: "greatsword", two: true, sa: -1, fx: 11, fy: -21 };
const OVER = { ...REST_, x: -4, crouch: 2, lean: -2, fx: 1, fy: -42, sa: -2.45, ffx: 8, fbx: -7 };
const FLOOR = { ...REST_, x: 0, crouch: 7, lean: 6, fx: 17, fy: -21, sa: 0.72, ffx: 11, fbx: -10, toeB: true };
const act = {
target: { x: 66 },
poses: [
[-0.42, { ...REST_, x: -4 }],
[-0.3, { ...REST_, x: -3, crouch: 4, fx: 13, fy: -29, sa: -1.3 }],
[-0.12, { ...OVER, crouch: 4 }],
[0.2, { ...OVER, crouch: 3 }],
[0.27, { ...REST_, x: -1, y: -2, crouch: 0, lean: 2, fx: 11, fy: -42, sa: -1.45, ffx: 10, ghost: 1 }, "snap"],
[0.31, { ...REST_, x: 0, y: -1, crouch: 3, lean: 4, fx: 18, fy: -33, sa: -0.45, ffx: 12, ghost: 1 }, "snap"],
[0.335, FLOOR, "snap"],
[0.85, { ...FLOOR, crouch: 6, lean: 5 }],
[1.3, { ...REST_, x: -2, crouch: 4, lean: 2, fx: 15, fy: -23, sa: 0.1 }],
[1.7, { ...REST_, x: -4 }],
],
hits: [{ t: 0.335, stop: 0.2, shake: 0.34, amp: 3, push: 3.2, straw: 28, y: -8 }],
dust: [{ t: 0.335, x: 18, n: 8, dir: 1 }, { t: 0.335, x: -12, n: 5, dir: -1 }],
};
const RAISE = 0.2; // the glint over the head
const SWING = 0.135; // the arc accelerates over the top
const HIT = RAISE + SWING;
const HOLD = 0.05, TRAIL = 0.22;
const head = (t) => ease.inQuad(clamp((t - RAISE) / SWING)); // fraction of the arc the edge has made
const passedAt = (f) => RAISE + SWING * Math.sqrt(clamp(f)); // when the edge passed fraction f
function create(o) {
const C = fit(o.palette, 8), n = C.length, R = new Rng(o.seed), st = stone(o.stone), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[6], C[5], C[4], C[3]] }), bits = new Bits({ ground: floor }), lights = new Lights();
const A = swing({ cx: 3, cy: -22, R: 37, sy: 0.88, rot: 0.32, a0: -2.45, dir: 1 });
let U1 = 0;
while (onSwing(A, A.R, U1)[1] < -0.5 && U1 < 4) U1 += 0.005;
const E = { ...A, R: A.R * 0.76 }, W = 16, WE = 5;
const [X] = onSwing(A, A.R - 2, U1), GLINT = onSwing(A, A.R - 3, 0);
const lines = cracks(R, X, 4, 40, 7, 0.4);
const spikes = [-Math.PI, -2.7, -2.15, -1.62, -1.05, -0.45, 0].map((a, i) => ({ a: a + R.range(-0.08, 0.08), len: (i === 0 || i === 6 ? 20 : i === 3 ? 15 : 9) + R.range(0, 4), w: 1.6 + R.range(0, 0.6) }));
const shards = [-2.5, -1.9, -1.2, -0.6].map((a) => ({ a: a + R.range(-0.15, 0.15), r: 8 + R.range(0, 3), v: R.range(80, 130), arc: R.range(0.35, 0.6) }));
let t = 0, hit = false;
const arc = (p, s, w0, lag, rim) => {
const tt = t - lag, U = U1 * head(tt), T = U1 * smooth(HIT + HOLD, HIT + HOLD + TRAIL, tt);
if (U < 0.02 || T >= U - 0.02) return;
const gone = smooth(HIT + HOLD, HIT + HOLD + TRAIL, tt), shrink = 1 - 0.75 * gone;
smear(p, s, T, U, w0, (u, r, out) => {
const age = Math.max(0, tt - passedAt(u / U1)), v = (u - T) / (U - T);
const w = w0 * shrink * Math.pow(Math.sin(Math.PI * Math.pow(v, 2.2)), 0.6);
if (w < 0.4) return;
const q = (s.R - r) / w;
if (q < 0 || q > 1) return;
const ci = rim && q < 0.22 && age < 0.12 ? 0 : Math.round(q * (n - 1) * 0.62 + age * 7 + Math.max(0, tt - HIT) * 10 - v * 0.8 + (rim ? 0.7 : 1.7));
out.c = C[n - 1 - clamp(ci, 0, n - 1)];
out.a = Math.min(1, v / 0.35) * (1.2 - gone);
});
if (rim) glowAlong(p, s, s.R - w0 * 0.4, T, U, 7 + w0 * 0.5, C[4], (u) => 0.26 * Math.exp(-Math.max(0, tt - passedAt(u / U1)) / 0.2) * ((u - T) / (U - T)));
};
return {
update(dt) {
t += dt;
if (t < RAISE - 0.04 && R.chance(0.35)) {
const a = R.range(0, TAU), D = R.range(14, 26), T = R.range(0.14, 0.2), v = (D * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, GLINT[0] + Math.cos(a) * D, GLINT[1] + Math.sin(a) * D, -Math.cos(a) * v, -Math.sin(a) * v, T, R.chance(0.5) ? C[5] : C[4]);
}
if (t > RAISE && t < HIT && R.chance(0.7)) {
const u = U1 * head(t) * R.range(0.6, 1), [x, y] = onSwing(A, A.R - R.range(0, 6), u);
ps.spawn(P.EMBER, x, y, R.range(-20, 20), R.range(-40, -10), R.range(0.5, 1.1), C[4], R.range(1, 2));
}
if (!hit && t >= HIT) {
hit = true;
lights.add(X, -6, 26, WHITE, 0.9, 0.1);
lights.add(X, -12, 64, C[4], 0.5, 0.8);
for (let i = 0; i < 26; i++) {
const a = -Math.PI / 2 + R.range(-1.2, 1.35), sp = R.range(140, 360);
ps.spawn(P.SPARK, X, -1, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.15, 0.5));
}
for (let i = 0; i < 20; i++) {
const s = i % 2 ? -1 : 1;
ps.spawn(P.SMOKE, X + s * R.range(0, 8), -R.range(2, 6), s * R.range(45, 135), -R.range(2, 12), R.range(1.0, 1.45), st.dust, R.range(5, 8.5), R.range(0, 0.07), PF.BIG);
}
for (let i = 0; i < 4; i++) ps.spawn(P.SMOKE, X + R.range(-4, 4), -R.range(3, 8), R.range(-15, 15), -R.range(40, 90), R.range(1.0, 1.45), st.dust, R.range(4, 6.5), R.range(0.02, 0.1), PF.BIG);
for (let i = 0; i < 8; i++) ps.spawn(P.DUST, X + R.range(-4, 4), -R.range(1, 4), R.range(-60, 60), -R.range(8, 30), R.range(0.35, 0.7), st.dust, R.range(2, 3.5));
for (let i = 0; i < 44; i++) {
const a = -Math.PI / 2 + R.range(-0.7, 1.0), sp = R.range(60, 230);
ps.spawn(P.GRIT, X + R.range(-3, 3), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1.0, 1.5), R.pick([st.light, st.body, st.body, st.shade]), R.chance(0.35) ? 2 : 1);
}
for (let i = 0; i < 6; i++)
bits.add({ kind: B.CHUNK, x: X + R.range(-3, 3), y: -2, vx: R.range(-50, 110), vy: -R.range(120, 260), g: 1, drag: 0.4, bounce: 0.3, life: R.range(1.15, 1.5), a: R.range(0, TAU), va: R.range(-14, 14), s: R.int(1, 2) });
for (let i = 0; i < 16; i++) ps.spawn(P.EMBER, X + R.range(-8, 8), -R.range(1, 6), R.range(-50, 60), -R.range(30, 110), R.range(0.7, 1.5), C[4], R.range(1, 2));
}
if (hit && t < HIT + 0.6 && R.chance(0.12)) {
const c = R.pick(lines), pt = R.pick(c.pts);
ps.spawn(P.EMBER, pt[0], pt[1] - 1, R.range(-12, 12), -R.range(20, 50), R.range(0.5, 0.9), C[4], 1);
}
bits.update(dt);
for (const b of bits.list)
if (b.rest && !b.dusted) {
b.dusted = true;
for (let i = 0; i < 2; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(8, 30), -R.range(2, 12), R.range(0.3, 0.6), st.dust, R.range(1.3, 2.4));
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
const q = t - HIT;
if (q >= 0) {
const fade = 1 - smooth(1.0, 1.5, q);
for (let y = 0; y <= 2; y++)
for (let x = -9; x <= 9; x++) {
const d = Math.hypot((x + 0.5) / 9, (y + 0.5) / 3.5);
if (d > 1) continue;
const T = Math.pow(clamp(1 - q / 0.8), 1.4) * (1.2 - d) - rand(x, y, 3) * 0.3;
if (T > 0.08) p.dot(X + x, y, C[clamp(Math.round(T * 9), 1, 7)], fade);
else p.dot(X + x, y, d < 0.5 ? st.dark : st.shade, (d < 0.9 - rand(x, y, 9) * 0.3 ? 1 : 1 - d) * fade);
}
const k = q / 0.45;
if (k < 1) band(p, X, 0.5, 6 + 46 * ease.outCubic(k), 0.16, Math.max(1, 3 * (1 - k)), 1.15 - k, [st.body, st.light, C[4], C[6]], (g) => Math.sin(g) < 0);
}
ps.draw(p, "back");
},
draw(p) {
const q = t - HIT;
if (t < RAISE + 0.03) {
const g = ease.outBack(clamp(t / 0.1)) * (1 + 0.15 * Math.sin(t * 60)) * (t > RAISE ? 1 - (t - RAISE) / 0.03 : 1);
sparkle(p, GLINT[0], GLINT[1], 1 + 7 * g, C[6], C[4], 0.5);
p.glow(GLINT[0], GLINT[1], 22, C[4], 0.3 * g);
}
if (q >= 0) {
const heat = Math.pow(clamp(1 - q / 1.2), 1.2), fade = 1 - smooth(1.15, 1.5, q);
for (const c of lines) {
const reach = 40 * ease.outCubic(clamp((q - c.at * 0.1) / 0.13)) * (c.fork ? 0.3 : 1);
if (reach <= 0) continue;
along(c.pts, reach, (x0, y0, x1, y1, d) => {
const h = heat * (1 - d / 46) - (c.fork ? 0.12 : 0), col = h > 0.72 ? WHITE : h > 0.08 ? C[clamp(Math.round(h * 8), 1, 6)] : st.dark;
if (y1 > 0.5) p.line(x0 + 1, y0, x1 + 1, y1, st.dark, fade);
p.line(x0, y0, x1, y1, col, fade);
if (h > 0.25 && (d | 0) % 6 < 2) p.glow(x1, y1, 6, C[4], 0.2 * h * fade);
});
}
if (heat > 0) p.glow(X, -2, 34, C[4], 0.32 * heat * fade);
const k = q / 0.45;
if (k < 1) band(p, X, 0.5, 6 + 46 * ease.outCubic(k), 0.16, Math.max(1, 3 * (1 - k)), 1.15 - k, [st.body, st.light, C[4], C[6]], (g) => Math.sin(g) >= 0);
}
arc(p, E, WE, 0.02, false);
arc(p, A, W, 0, true);
const tail = U1 * smooth(HIT + HOLD, HIT + HOLD + TRAIL, t), th = 0.8 * (1 - clamp((t - HIT - HOLD) / (TRAIL + 0.25)));
if (tail > 0.02 && th > 0) trace(p, A, A.R - 0.5, 0, tail, C[3], (u) => th * (0.4 + 0.6 * u / U1));
if (t > RAISE && t < HIT + 0.05) {
const [x, y] = onSwing(A, A.R - 5, U1 * head(t));
p.glow(x, y, 40, C[4], 0.5);
}
if (q >= 0 && q < 0.035) star(p, X, -1, spikes, 1, 1, WHITE, C[6], C[7], C[5]);
else if (q >= 0.035 && q < 0.07) star(p, X, -1, spikes, 1.25, 0.55, C[7], C[6], C[6], C[4]);
if (q >= 0.05 && q < 0.16) {
const k = (q - 0.05) / 0.11;
for (const s of shards) sliver(p, X, -1, s.a, s.r + s.v * (q - 0.05), s.arc * (1 - 0.4 * k), k < 0.4 ? C[6] : k < 0.7 ? C[5] : C[4], 1 - k);
}
if (q >= 0 && q < 0.2) {
const pop = Math.exp(-q / 0.05);
p.glow(X, -6, 30, C[5], 0.8 * pop);
p.glow(X, -2, 10, WHITE, 0.7 * pop);
}
for (const b of bits.list) rock(p, b, st);
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["melee/claw-swipe"]=(function(){
const {Particles,Bits,Lights,P,B,Rng,fit,sparkle,clamp,smooth,ease,READY}=CORE;
const {through,onSwing,travel,smear,trace,glowAlong}=_lib_melee__lib_js;
const meta = {
name: "Claw swipe",
desc: "Three claw marks rake down one after another, white-hot, cooling through orange to red, then close up from both ends and leave a dotted scar, with hot flecks and drips.",
tags: ["melee", "claw", "swipe", "beast", "scratch", "combat", "directional", "one-shot"],
size: [128, 96],
origin: [36, 84],
duration: 0.9,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#2a0808", "#5c0f12", "#a51d1d", "#e2401f", "#ff8a2a", "#ffd166", "#fff3c4", "#ffffff"],
sparks: ["#fff3c4", "#ffd166", "#ff8a2a", "#c42a1a"],
seed: 8,
},
};
const READY_ = { ...READY, weapon: "claw", offWeapon: "claw", sa: -0.4, sb: -0.9, crouch: 5, lean: 3, fx: 14, fy: -21, bx: 8, by: -25, ffx: 9, fbx: -8 };
const HIGH = { ...READY_, x: -6, crouch: 4, lean: -3, fx: 3, fy: -41, sa: -1.4, bx: 7, by: -18, sb: -0.3, ffx: 10 };
const act = {
target: { x: 58 },
poses: [
[-0.46, { ...READY_, x: -6 }],
[-0.2, HIGH],
[-0.05, { ...HIGH, crouch: 5 }],
[0, { ...READY_, x: 0, crouch: 3, lean: 4, fx: 19, fy: -36, sa: -0.9, bx: -7, by: -24, ghost: 1 }, "snap"],
[0.05, { ...READY_, x: 2, crouch: 5, lean: 6, fx: 23, fy: -24, sa: 0.5, bx: -7, by: -24, ffx: 13, fbx: -10, toeB: true }, "snap"],
[0.1, { ...READY_, x: 3, crouch: 7, lean: 7, fx: 22, fy: -12, sa: 1.2, bx: -7, by: -24, ffx: 13, fbx: -10, toeB: true }, "snap"],
[0.42, { ...READY_, x: 3, crouch: 6, lean: 5, fx: 21, fy: -13, sa: 1.1, bx: -6, by: -22, ffx: 13, fbx: -10 }],
[0.9, { ...READY_, x: -6 }],
],
hits: [
{ t: 0.04, stop: 0.03, push: 0.9, straw: 5, y: -30, flash: 0.03 },
{ t: 0.08, stop: 0.03, push: 0.9, straw: 5, y: -26, flash: 0.03 },
{ t: 0.12, stop: 0.08, shake: 0.14, amp: 2, push: 1.4, straw: 9, y: -18 },
],
dust: [{ t: 0.1, x: 12, n: 6, dir: 1 }],
};
const RAKE = 0.05; // each mark tears open
const STAGGER = 0.04;
const CLOSE0 = 0.16, CLOSE = 0.3; // then closes up from both ends
function create(o) {
const C = fit(o.palette, 8), n = C.length, Rg = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: Rg, ground: floor, sparks: o.sparks }), drips = new Bits({ ground: floor }), lights = new Lights();
const marks = [0, 1, 2].map((i) => {
const s = through(31 + i * 8, -23 + i * 2, 1.84, 1, 40, 0.84 - i * 0.05, 0.5);
return { s, t0: i * STAGGER, W: 4.2 - i * 0.4, open: false, end: travel(s, s.span) };
});
let t = 0;
const heatAt = (m) => clamp(1 - (t - m.t0) / 0.42);
return {
update(dt) {
t += dt;
for (const m of marks) {
if (!m.open && t >= m.t0 + RAKE * 0.7) {
m.open = true;
lights.add(m.end.x, m.end.y - 6, 34, C[4], 0.45, 0.3);
for (let i = 0; i < 7; i++) {
const a = Math.atan2(m.end.dy, m.end.dx) + Rg.range(-0.5, 0.5), sp = Rg.range(110, 260);
ps.spawn(P.SPARK, m.end.x, m.end.y, Math.cos(a) * sp, Math.sin(a) * sp, Rg.range(0.12, 0.32));
}
for (let i = 0; i < 5; i++) {
const [x, y] = onSwing(m.s, m.s.R, m.s.span * Rg.range(0.15, 0.9));
ps.spawn(P.MOTE, x, y, Rg.range(-60, -10), Rg.range(-30, 30), Rg.range(0.2, 0.4), Rg.chance(0.5) ? C[5] : C[4], 0.5);
}
for (let i = 0; i < 2; i++) {
const [x, y] = onSwing(m.s, m.s.R - 1, m.s.span * Rg.range(0.35, 0.75));
drips.add({ kind: B.DRIP, x, y, vx: Rg.range(-8, 8), vy: Rg.range(10, 40), g: 0.55, life: 1.2, c: C[3] });
}
}
}
drips.update(dt);
ps.update(dt);
lights.update(dt);
},
draw(p) {
for (const m of marks) {
const u = t - m.t0;
if (u < 0) continue;
const S = m.s.span, head = S * ease.outExpo(clamp(u / RAKE)), c = smooth(CLOSE0, CLOSE0 + CLOSE, u), lo = (S / 2) * c, hi = Math.min(head, S - (S / 2) * c);
const heat = heatAt(m);
if (hi - lo > 0.02) {
smear(p, m.s, lo, hi, m.W, (uu, r, out) => {
const v = uu / S, w = m.W * Math.pow(Math.sin(Math.PI * v), 1.15) * (1 - 0.55 * c), off = Math.abs(r - (m.s.R - m.W / 2)) / (w / 2 + 0.01);
if (w < 0.5 || off > 1) return;
const ci = Math.round((1 - heat) * 5.2 + off * 1.6 + (head < S ? (S - uu) / S : 0) * 0.5);
out.c = C[n - 1 - clamp(ci, 0, n - 2)];
}, 0, 2);
glowAlong(p, m.s, m.s.R - m.W / 2, lo, hi, 11, C[4], 0.42 * heat * heat, 0, 0.2);
}
const k = 0.8 * (1 - clamp((u - CLOSE0 - CLOSE * 0.5) / 0.4));
if (c > 0.05 && k > 0) {
trace(p, m.s, m.s.R - m.W / 2, 0.04 * S, lo, C[2], k);
trace(p, m.s, m.s.R - m.W / 2, S - lo, 0.96 * S, C[2], k);
}
const g = u - RAKE * 0.4;
if (g > 0 && g < 0.16) sparkle(p, m.end.x, m.end.y, 5 * ease.outBack(Math.min(1, g / 0.04)) * (1 - g / 0.16), C[6], C[4], 0.4);
}
drips.draw(p);
ps.draw(p);
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["melee/hammer-smash"]=(function(){
const {Particles,Bits,Lights,P,PF,B,Rng,fit,band,clamp,smooth,ease,rand,hex,TAU,WHITE,READY}=CORE;
const {swing,onSwing,smear,stone,rock,cracks,along}=_lib_melee__lib_js;
const meta = {
name: "Hammer smash",
desc: "A hammer drops in front in a wedge of motion: a white slam with rays, a dome of force, a dent with cracks, rocks thrown up that bounce and settle, and dust.",
tags: ["melee", "smash", "hammer", "heavy", "ground", "shockwave", "debris", "combat", "directional", "one-shot"],
size: [208, 112],
origin: [80, 92],
duration: 2.0,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#141834", "#242c5c", "#38479a", "#5a72d0", "#8fa8f0", "#c4d4ff", "#eef3ff", "#ffffff"],
stone: "#4a3f69",
seed: 9,
},
};
const REST_ = { ...READY, weapon: "hammer", two: true, sa: 0.62, fx: 11, fy: -21, crouch: 3 };
const TOP = { ...REST_, x: -3, crouch: 0, lean: -3, fx: 3, fy: -41, sa: -2.1, ffx: 8, ffy: -8, fbx: -5, toeB: true };
const SLAM = { ...REST_, x: -1, crouch: 7, lean: 6, fx: 14, fy: -19, sa: 0.62, ffx: 11, fbx: -10 };
const act = {
target: { x: 66 },
poses: [
[-0.72, { ...REST_, x: -3 }],
[-0.44, { ...REST_, x: -3, crouch: 5, lean: -1, fx: 16, fy: -28, sa: -0.9 }],
[-0.2, TOP],
[-0.03, { ...TOP, y: -2 }],
[0.06, { ...REST_, x: 0, y: -3, crouch: -1, lean: 2, fx: 13, fy: -41, sa: -1.2, ffx: 11, ffy: -8, ghost: 1 }, "snap"],
[0.11, { ...REST_, x: 0, y: -1, crouch: 3, lean: 5, fx: 19, fy: -30, sa: -0.15, ffx: 13, ghost: 1 }, "snap"],
[0.15, SLAM, "snap"],
[0.62, { ...SLAM, crouch: 6, lean: 5 }],
[1.02, { ...REST_, x: -2, crouch: 5, lean: 2, fx: 14, fy: -24, sa: 0.3 }],
[1.4, { ...REST_, x: -3 }],
],
hits: [{ t: 0.15, stop: 0.2, shake: 0.34, amp: 3, push: 3, straw: 26, y: -8 }],
dust: [{ t: 0.15, x: 10, n: 8 }, { t: 0.15, x: -12, n: 5, dir: -1 }],
};
const SOOT = hex("#0d0a12"), HOT = ["#fff3a6", "#ffc23d", "#ff8a2a", "#c9281f"].map(hex);
const DROP = 0.15; // the hammer comes over and down, gathering speed
const head = (t) => {
const x = clamp((t + 0.03) / (DROP + 0.03));
return 0.28 * x + 0.72 * x * x;
};
function create(o) {
const C = fit(o.palette, 8), n = C.length, R = new Rng(o.seed), st = stone(o.stone), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor }), bits = new Bits({ ground: floor }), chips = new Bits({ ground: floor }), lights = new Lights();
const A = swing({ cx: 5, cy: -25, R: 32, sy: 1, rot: 0, a0: -2.25, dir: 1 });
let U1 = 0;
while (onSwing(A, A.R, U1)[1] < -0.5 && U1 < 4) U1 += 0.005;
const HW = 13, [X] = onSwing(A, A.R - HW / 2, U1);
const lines = cracks(R, X, 5, 24, 6, 0);
const rays = [-0.95, -0.6, -0.3, -0.05, 0.22, 0.5, 0.85].map((d, i) => ({ a: -Math.PI / 2 + d + R.range(-0.06, 0.06), L: (i === 3 ? 34 : i === 2 || i === 4 ? 26 : i === 1 || i === 5 ? 18 : 12) * R.range(0.9, 1.1) }));
let t = 0, hit = false;
const Rm = A.R - HW / 2;
const wedge = (p) => {
const h = head(t), U = U1 * h, after = smooth(DROP, DROP + 0.07, t), lagU = Math.max(0, U - (0.3 + 1.05 * h)), T = lagU + (U - lagU) * after * 0.8;
if (U - T < 0.03 || after >= 1) return;
const len = (U - T) * Rm;
smear(p, A, T, U, HW + 1, (u, r, out) => {
const lead = (U - u) * Rm, f = lead / len, w = HW * (lead < 3 ? 1 : Math.pow(1 - (lead - 3) / Math.max(1, len - 3), 0.85)) * (1 - after * 0.5);
const off = (r - Rm) / (w / 2 + 0.01);
if (w < 0.6 || Math.abs(off) > 1) return;
let ci = lead < 2 ? 0 : Math.round(1 + f * 3.4 + Math.abs(off) * 1.4 - (off > 0.55 ? 1 : 0) + after * 3);
if (ci > n - 3) return;
out.c = C[n - 1 - Math.max(0, ci)];
});
if (after < 0.6)
for (const [dr, l0, L] of [[-HW / 2 - 2, 3, 26], [-HW / 2 - 5, 9, 16], [HW / 2 + 2, 2, 30], [HW / 2 + 5, 8, 18], [-1, len + 2, 14], [3, len + 4, 9]]) {
const r = Rm + dr;
for (let d = l0; d < l0 + L * (1 - after); d += 0.5) {
const u = U - d / r, k = (d - l0) / L;
if (u < 0) break;
p.dot(...onSwing(A, r, u), k < 0.25 ? C[6] : k < 0.6 ? C[5] : C[4], (1 - k) * (1 - after));
}
}
const [hx, hy] = onSwing(A, Rm, U);
p.glow(hx, hy, 34, C[4], 0.5 * (1 - smooth(DROP - 0.03, DROP, t)));
};
return {
update(dt) {
t += dt;
if (!hit && t >= DROP) {
hit = true;
lights.add(X, -5, 16, WHITE, 0.35, 0.08);
lights.add(X, -10, 64, C[4], 0.42, 0.6);
for (let i = 0; i < 15; i++) {
const s = R.sign();
bits.add({ kind: B.CHUNK, x: X + s * R.range(0, 5), y: -2, vx: s * R.range(20, 105), vy: -R.range(110, 300), g: 1, drag: 0.35, bounce: 0.38, life: R.range(1.25, 1.65), a: R.range(0, TAU), va: R.range(-16, 16), s: R.pick([1, 1, 2, 2, 3]) });
}
for (let i = 0; i < 11; i++) {
const a = -Math.PI / 2 + R.range(-1.2, 1.2), sp = R.range(90, 230);
chips.add({ kind: B.SHARD, x: X + R.range(-4, 4), y: -2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.9, drag: 0.5, bounce: 0.35, life: R.range(0.9, 1.5), s: 1 });
}
for (let i = 0; i < 40; i++) {
const a = -Math.PI / 2 + R.range(-1.1, 1.1), sp = R.range(50, 210);
ps.spawn(P.GRIT, X + R.range(-4, 4), -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.9, 1.5), R.pick([st.light, st.body, st.body, st.shade]), R.chance(0.4) ? 2 : 1);
}
for (let i = 0; i < 14; i++) {
const s = i % 2 ? -1 : 1, sp = R.range(120, 260);
ps.spawn(P.MOTE, X + s * 6, -R.range(1, 4), s * sp, -R.range(0, 30), R.range(0.18, 0.34), R.chance(0.5) ? C[6] : C[5], 0.8, R.range(0.02, 0.05));
}
for (let i = 0; i < 24; i++) {
const a = -Math.PI / 2 + R.range(-1.4, 1.4), sp = R.range(150, 380);
ps.spawn(P.SPARK, X + Math.cos(a) * 6, -2 + Math.sin(a) * 4, Math.cos(a) * sp, Math.sin(a) * sp - 30, R.range(0.12, 0.42), 0, 1, R.range(0.035, 0.08));
}
for (let i = 0; i < 20; i++) {
const s = i % 2 ? -1 : 1;
ps.spawn(P.SMOKE, X + s * R.range(2, 10), -R.range(2, 7), s * R.range(40, 125), -R.range(2, 14), R.range(0.95, 1.5), st.dust, R.range(6, 9), R.range(0.02, 0.08), PF.BIG);
}
for (let i = 0; i < 7; i++) ps.spawn(P.SMOKE, X + R.range(-6, 6), -R.range(3, 9), R.range(-20, 20), -R.range(30, 80), R.range(1.0, 1.4), st.dust, R.range(5, 7.5), R.range(0.04, 0.14), PF.BIG);
for (let i = 0; i < 8; i++) ps.spawn(P.DUST, X + R.range(-6, 6), -R.range(1, 4), R.range(-70, 70), -R.range(8, 30), R.range(0.35, 0.7), st.dust, R.range(2, 3.5));
}
bits.update(dt);
chips.update(dt);
if (hit && t > DROP + 0.4 && t < DROP + 1.2 && R.chance(0.08)) {
const b = R.pick(bits.list);
if (b && b.rest) ps.spawn(P.STAR, b.x + R.range(-1, 1), b.y - 1.5 - b.s, 0, -2, R.range(0.25, 0.45), R.chance(0.5) ? HOT[0] : WHITE, R.range(0.6, 1.6));
}
for (const b of bits.list)
if (b.rest && !b.dusted) {
b.dusted = true;
for (let i = 0; i < 3; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(8, 35), -R.range(2, 14), R.range(0.3, 0.6), st.dust, R.range(1.3, 2.6));
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
const q = t - DROP;
if (q >= 0) {
const fade = 1 - smooth(1.3, 1.7, q);
for (let x = -11; x <= 11; x++) {
const u = x / 10, d = Math.abs(x) > 10 ? 0 : Math.round(3.2 * (1 - u * u) + (rand(x, 4) - 0.5) * 0.8);
for (let y = 0; y < d; y++) p.dot(X + x, y, y === 0 ? SOOT : st.dark, fade);
if (d > 0) p.dot(X + x, d, Math.abs(x) < 7 ? st.light : st.body, fade);
if (Math.abs(x) >= 8) p.dot(X + x, -1, Math.abs(x) >= 10 ? st.body : st.light, fade);
if (Math.abs(x) === 9 && rand(x, 7) < 0.7) p.dot(X + x, -2, st.body, fade);
}
const k = q / 0.5;
if (k < 1) band(p, X, 0.5, 6 + 50 * ease.outCubic(k), 0.16, Math.max(1, 2 * (1 - k)), 1.15 - k, [st.body, C[3], C[5], C[7]], (g) => Math.sin(g) < 0);
}
ps.draw(p, "back");
},
draw(p) {
const q = t - DROP;
wedge(p);
if (q >= 0) {
const fade = 1 - smooth(1.3, 1.7, q);
for (const c of lines) {
const reach = 30 * ease.outCubic(clamp((q - c.at * 0.06) / 0.08)) * (c.fork ? 0.3 : 1);
if (reach > 0)
along(c.pts, reach, (x0, y0, x1, y1) => {
if (q >= 0.12) p.line(x0, y0 + 3, x1, y1 + 3, st.shade, fade);
p.line(x0, y0 + 2, x1, y1 + 2, q < 0.05 ? WHITE : q < 0.12 ? C[5] : SOOT, fade);
});
}
const k = q / 0.5;
if (k < 1) band(p, X, 0.5, 6 + 50 * ease.outCubic(k), 0.16, Math.max(1, 2 * (1 - k)), 1.15 - k, [st.body, C[3], C[5], C[7]], (g) => Math.sin(g) >= 0);
const d = (q - 0.045) / 0.4;
if (d >= 0 && d < 1) {
const r = 12 + 30 * ease.outCubic(d), th = Math.max(1, 3.6 * Math.pow(1 - d, 0.8)), a = d < 0.6 ? 1 : (1 - d) / 0.4;
p.shade(X - r - 1, -r - 1, X + r + 1, 0, (x, y, out) => {
const e = r - Math.hypot(x - X, y);
if (e < 0 || e > th || y > -0.5) return;
const v = e / th;
out.c = d < 0.1 ? (v < 0.6 ? WHITE : C[6]) : v < 0.34 ? (d < 0.45 ? WHITE : C[6]) : v < 0.67 ? C[5] : C[4];
out.a = a;
});
for (let i = 0; i < 7; i++) {
const g = -Math.PI * (0.08 + (i / 6) * 0.84);
p.glow(X + Math.cos(g) * r, Math.sin(g) * r, 14, C[4], 0.36 * (1 - d));
}
}
if (q < 0.2)
for (const ry of rays) {
const d1 = ry.L * ease.outCubic(Math.min(1, q / 0.05)), d0 = ry.L * smooth(0.04, 0.2, q), ca = Math.cos(ry.a), sa = Math.sin(ry.a);
if (d1 - d0 < 1) continue;
p.line(X + ca * (2 + d0), -1 + sa * (2 + d0), X + ca * d1, -1 + sa * d1, (u) => (u < 0.5 ? WHITE : u < 0.8 ? C[6] : C[5]));
p.glowLine(X + ca * d0, -1 + sa * d0, X + ca * d1, -1 + sa * d1, 4, C[5], 0.18 * (1 - q / 0.2));
}
if (q < 0.07) {
const hot = q < 0.035, rx = hot ? 16 : 12, ry = hot ? 3 : 2;
p.ellipse(X, 0, rx + 2, ry + 1, hot ? C[6] : C[5]);
p.ellipse(X, 0, rx, ry, hot ? WHITE : C[7]);
}
if (q < 0.2) {
const pop = Math.exp(-q / 0.05);
p.glow(X, -5, 26, C[5], 0.3 * pop);
}
p.glow(X, -1, 16, HOT[2], 0.28 * Math.exp(-q / 0.35));
}
for (const b of bits.list) rock(p, b, st);
for (const b of chips.list) {
const k = b.life / b.max, c = k > 0.7 ? HOT[0] : k > 0.45 ? HOT[1] : k > 0.25 ? HOT[2] : HOT[3];
p.dot(b.x, b.y, c, Math.min(1, k * 4));
if (!b.rest) p.dot(b.x - b.vx * 0.012, b.y - b.vy * 0.012, HOT[3], Math.min(1, k * 4));
p.glow(b.x, b.y, 4, c, 0.35 * k);
}
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["melee/spin-slash"]=(function(){
const {Particles,Lights,P,PF,Rng,fit,sparkle,clamp,smooth,ease,rand,TAU,WHITE,READY}=CORE;
const {swing,onSwing,travel,smear,trace,glowAlong}=_lib_melee__lib_js;
const meta = {
name: "Spin slash",
desc: "The blade whirls once round the waist on a tilted plane, behind the body and back in front; the closed ring flares white, dissolves into a dotted trace and throws sparks.",
tags: ["melee", "slash", "spin", "sword", "aoe", "combat", "one-shot"],
size: [208, 104],
origin: [104, 84],
duration: 0.8,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#16224a", "#1f4a86", "#2a7fc0", "#48b8ec", "#9fe2ff", "#e2f7ff", "#ffffff"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
radius: 46,
seed: 3,
},
};
const STANCE = { ...READY, weapon: "sword", fx: 12, fy: -21, sa: -0.85 };
const WOUND = { ...STANCE, crouch: 6, lean: -2, yaw: 1.1, fx: 13, fy: -20, sa: 0.3, bx: 6, by: -24, ffx: 8, fbx: -8 };
const WIDE = { ...STANCE, crouch: 5, lean: 3, fx: 21, fy: -21, sa: 0.05, bx: -9, by: -23, ffx: 11, fbx: -11 };
const act = {
target: { x: 60 },
poses: [
[-0.46, STANCE],
[-0.2, WOUND],
[-0.02, { ...WOUND, crouch: 7, yaw: 1.3 }],
[0, { ...WIDE, sa: -0.1, ghost: 1 }, "snap"],
[0.05, { ...WIDE, yaw: -1.57, ghost: 1 }, "snap"],
[0.09, { ...WIDE, yaw: -3.14, ghost: 1 }, "snap"],
[0.13, { ...WIDE, yaw: -4.71, ghost: 1 }, "snap"],
[0.17, WIDE, "snap"],
[0.56, { ...WIDE, crouch: 4, lean: 2 }],
[0.92, STANCE],
],
hits: [{ t: 0.17, stop: 0.12, shake: 0.16, amp: 2, push: 2.4, straw: 16 }],
dust: [{ t: 0, x: 0, n: 6 }, { t: 0.17, x: 12, n: 6, dir: 1 }],
};
const SW = 0.17; // the edge goes once round
const FLARE = 0.3; // the closed ring flares and dissolves
const turn = (t) => 1 - Math.pow(1 - clamp(t / SW), 1.6); // fraction of the turn the edge has made
const passedAt = (f) => SW * (1 - Math.pow(1 - clamp(f), 1 / 1.6)); // when the edge passed fraction f
function create(o) {
const C = fit(o.palette, 7), n = C.length, Rg = new Rng(o.seed), R0 = o.radius;
const ps = new Particles({ rng: Rg, ground: () => 0, sparks: o.sparks }), lights = new Lights();
const A = swing({ cx: 0, cy: -17, R: R0, sy: 0.27, rot: -0.1, a0: 0.5, dir: -1, k: 0.15 });
const E = { ...A, R: R0 * 0.8, k: 0.1 };
const W = 16, WE = 5;
const DIM = [C[0], C[0], C[1], C[2], C[3], C[4], C[5]];
let t = 0, closed = false, lastU = 0;
const body = (p, s, w0, lag, half, rim) => {
const U = TAU * turn(t - lag), ramp = half < 0 ? DIM : C;
if (U < 0.02 || t - lag > SW + 0.02) return;
smear(p, s, 0, U, w0, (u, r, out) => {
const age = t - lag - passedAt(u / TAU), lead = U - u;
const w = w0 * Math.pow(clamp(lead / 0.85), 0.5) * (0.3 + 0.7 * Math.exp(-age / 0.075)) * Math.pow(clamp(u / 1.3), 0.7);
if (w < 0.45) return;
const q = (s.R - r) / w;
if (q < 0 || q > 1) return;
const ci = rim && q < 0.26 && age < 0.06 ? 0 : Math.round(q * (n - 1) * 0.7 + age * 13 + (rim ? 0.4 : 1.4));
out.c = ramp[n - 1 - clamp(ci, 0, n - 1)];
out.a = Math.min(1, u / 1.1 + 0.2);
}, half);
};
const ring = (p, half) => {
body(p, E, WE, 0.025, half, false);
body(p, A, W, 0, half, true);
if (t < SW + 0.04) glowAlong(p, A, A.R - 5, 0, TAU * turn(t), 14, C[3], (u) => (half < 0 ? 0.2 : 0.3) * Math.exp(-(t - passedAt(u / TAU)) / 0.08), half);
if (t < SW) return;
const f = (t - SW) / FLARE, ramp = half < 0 ? DIM : C;
if (f < 1) {
const R = A.R + 6 * ease.outCubic(f), th = f < 0.13 ? 9 : Math.max(1, 6 * Math.pow(1 - f, 1.5) + 0.5), S = { ...A, R };
const step = f < 0.13 ? 6 : f < 0.3 ? 5 : f < 0.55 ? 4 : 3;
smear(p, S, 0, TAU, th, (u, r, out) => {
const q = (R - r) / th;
if (q < 0 || q > 1) return;
out.c = f < 0.13 ? (q < 0.6 ? WHITE : ramp[5]) : q < 0.45 ? ramp[step] : ramp[step - 1];
out.a = f < 0.4 ? 1 : 1.3 - f;
}, half);
glowAlong(p, S, R - 2, 0, TAU, 14, C[4], 0.32 * (1 - f) * (1 - f), half);
}
const k = 1 - clamp((t - SW - 0.06) / 0.4);
if (k > 0) trace(p, A, A.R - 0.5, 0, TAU, ramp[4], (u) => clamp(k * 1.5 - rand(Math.floor(u * 30), 5) * 0.8) * 0.95, half);
};
return {
update(dt) {
t += dt;
const U = TAU * turn(t);
if (t < SW) {
for (let u = lastU; u < U; u += 0.3) {
const tr = travel(A, u), ox = tr.x - A.cx, oy = tr.y - A.cy, l = Math.hypot(ox, oy) || 1, sp = Rg.range(40, 120);
ps.spawn(P.MOTE, tr.x, tr.y, tr.dx * sp + (ox / l) * sp * 0.35, tr.dy * sp * 0.6 - Rg.range(5, 30), Rg.range(0.22, 0.45), C[4 + Rg.int(0, 1)], 0.55, 0, Math.sin(tr.a) < 0 ? PF.BACK : 0);
}
lastU = U;
}
if (!closed && t >= SW) {
closed = true;
lights.add(A.cx, A.cy + 4, 90, C[3], 0.4, 0.4);
const end = travel(A, TAU);
for (let i = 0; i < 9; i++) {
const a = Math.atan2(end.dy, end.dx) + Rg.range(-0.45, 0.35), sp = Rg.range(160, 360);
ps.spawn(P.SPARK, end.x, end.y, Math.cos(a) * sp, Math.sin(a) * sp - Rg.range(20, 70), Rg.range(0.14, 0.36));
}
for (let i = 0; i < 16; i++) {
const u = Rg.range(0, TAU), tr = travel(A, u), sp = Rg.range(110, 260);
ps.spawn(P.SPARK, tr.x, tr.y, tr.dx * sp, tr.dy * sp - Rg.range(20, 80), Rg.range(0.12, 0.32), 0, 1, 0, Math.sin(tr.a) < 0 ? PF.BACK : 0);
}
for (let i = 0; i < 6; i++) {
const u = Rg.range(0, TAU), [x, y] = onSwing(A, A.R + Rg.range(-1, 3), u);
ps.spawn(P.STAR, x, y, 0, -Rg.range(2, 8), Rg.range(0.25, 0.5), Rg.chance(0.5) ? C[5] : WHITE, Rg.range(1.2, 2.6), Rg.range(0.04, 0.16), Math.sin(A.a0 + A.dir * u) < 0 ? PF.BACK : 0);
}
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
ring(p, -1);
ps.draw(p, "back");
},
draw(p) {
ring(p, 1);
if (t < 0.06) {
const [x, y] = onSwing(A, A.R - 3, 0);
sparkle(p, x, y, 7 * (1 - t / 0.06), C[5], C[3], 0.5);
}
const g = t - SW * 0.85, tip = onSwing(A, A.R - 3, TAU);
if (g > 0 && g < 0.24) sparkle(p, tip[0], tip[1], 10 * ease.outBack(Math.min(1, g / 0.05)) * (1 - g / 0.24), C[5], C[3], 0.6);
if (t < SW + 0.05) {
const U = TAU * turn(t), [x, y] = onSwing(A, A.R - 5, U), far = Math.sin(A.a0 + A.dir * U) < 0;
p.glow(x, y, far ? 26 : 38, C[3], (far ? 0.3 : 0.5) * (1 - smooth(SW - 0.04, SW + 0.05, t)));
}
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["impacts/crit-hit"]=(function(){
const {Particles,Bits,Lights,P,B,Rng,fit,clamp,smooth,ease,TAU,WHITE}=CORE;
const {spikes,star,brokenRing}=_lib_impacts__lib_js;
const meta = {
name: "Critical hit",
desc: "A critical hit: a jagged starburst slams in white and overshoots, a ring breaks into flying arcs, sparks streak off, shards tumble to the floor under a big flare.",
tags: ["impact", "hit", "crit", "critical", "combat", "directional", "one-shot"],
size: [216, 136],
origin: [84, 106],
duration: 0.9,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#2a0510", "#5c0a1c", "#a3142a", "#e0302c", "#ff7a2a", "#ffc23d", "#fff09a", "#ffffff"], height: 26, aim: 0.12, seed: 3 },
};
const KEYS = [
[0, 1, 1, 1, [6, 7, 7, 7]],
[0.025, 1.3, 1, 1, [2, 5, 6, 7]],
[0.058, 1.05, 0.72, 1, [2, 4, 5, 6]],
[0.092, 1.22, 0.3, 1, [1, 2, 3, 4]],
[0.125],
];
function flare(p, x, y, L, k, C) {
for (const [dx, dy, len] of [[1, 0, L], [0, 1, L * 0.45], [0.7, 0.7, L * 0.16], [0.7, -0.7, L * 0.16]])
for (const s of [-1, 1])
for (let d = 1; d <= len; d++) {
const u = d / len, a = u < 0.7 ? 1 : k * (1.6 - u);
p.dot(x + s * dx * d, y + s * dy * d, u < 0.35 ? WHITE : u < 0.7 ? C[6] : C[5], a);
if (dy === 0 && u < 0.42) for (const e of [-1, 1]) p.dot(x + s * d, y + e, u < 0.2 ? C[6] : C[5], u < 0.3 ? 1 : k);
}
p.glowLine(x - L, y, x + L, y, 6, C[6], 0.5 * k);
p.glowLine(x, y - L * 0.45, x, y + L * 0.45, 4, C[6], 0.3 * k);
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), X = 0, Y = -o.height, A = o.aim, floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[3]] });
const bits = new Bits({ ground: floor }), lights = new Lights();
const sp = spikes(R, 14, A, { len: [11, 15], w: [1.8, 2.5], fwd: 1.4, back: 0.6, jag: 0.5 });
[...sp].sort((a, b) => b.len - a.len).slice(0, 2).forEach((s) => (s.len *= 1.3));
const segs = Array.from({ length: 7 }, (_, i) => {
const a = A + (i / 7) * TAU;
return { a, gap: R.range(0.55, 0.85), dr: R.range(0.08, 0.4) + 0.15 * Math.max(0, Math.cos(a - A)), w: 0.7 + 0.5 * Math.max(0, Math.cos(a - A)) };
});
lights.add(X, Y, 84, C[5], 0.6, 0.5);
lights.add(X, Y, 30, WHITE, 0.7, 0.1);
lights.add(X, -4, 44, C[4], 0.3, 0.45);
for (let i = 0; i < 36; i++) {
const back = R.chance(0.22), a = (back ? A + Math.PI : A) + R.range(-1, 1) * (back ? 0.6 : 0.8), v = R.range(170, 430) * (back ? 0.6 : 1);
ps.spawn(P.SPARK, X, Y, Math.cos(a) * v, Math.sin(a) * v - 50, R.range(0.15, 0.5), WHITE, 1, R.chance(0.3) ? R.range(0, 0.04) : 0);
}
for (let i = 0; i < 10; i++) {
const a = A + R.range(-1, 1) * 1.1 - 0.35, v = R.range(110, 280);
bits.add({ kind: B.SHARD, x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 0.8, drag: 0.7, bounce: 0.35, life: R.range(0.55, 0.85), a: R.range(0, TAU), va: R.range(-25, 25), s: R.range(2, 4.5), c: R.pick([C[7], C[6], C[6], C[5]]) });
}
for (let i = 0; i < 12; i++) {
const a = A - Math.PI / 2 + R.range(-1.4, 1.4), v = R.range(35, 110);
ps.spawn(P.MOTE, X + Math.cos(a) * 4, Y + Math.sin(a) * 4, Math.cos(a) * v, Math.sin(a) * v - 15, R.range(0.35, 0.7), R.pick([C[6], C[5], C[5]]), 0.6, R.range(0, 0.05));
}
for (let i = 0; i < 5; i++) {
const a = R.range(0, TAU), d = R.range(14, 34);
ps.spawn(P.STAR, X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, 0, -4, R.range(0.22, 0.38), R.chance(0.5) ? C[6] : WHITE, R.range(1.6, 3), R.range(0.08, 0.32));
}
let t = 0;
return {
update(dt) {
t += dt;
ps.update(dt);
bits.update(dt);
lights.update(dt);
},
draw(p) {
const u = clamp((t - 0.03) / 0.37);
if (t >= 0.03 && u < 1) {
const r = 10 + 30 * ease.outCubic(u), brk = smooth(0.12, 0.6, u), th = Math.max(1, 3.6 * Math.pow(1 - u, 1.2));
const i = u < 0.12 ? 7 : u < 0.3 ? 6 : u < 0.5 ? 5 : u < 0.75 ? 4 : 3;
brokenRing(p, X, Y, r, th, segs, brk, C[i], C[Math.max(2, i - 2)], u < 0.6 ? 1 : (1 - u) / 0.4, 1, 0);
if (u < 0.6) p.glowRing(X, Y, r, 6, C[5], 0.35 * Math.pow(1 - u / 0.6, 2));
}
bits.draw(p);
ps.draw(p);
const f = (t - 0.04) / 0.28;
if (f > 0 && f < 1) {
flare(p, X, Y, 64 * Math.pow(1 - f, 1.3), 1 - f, C);
p.glow(X, Y, 56, C[5], 0.4 * (1 - f));
}
for (let i = 0; i < KEYS.length - 1; i++)
if (t >= KEYS[i][0] && t < KEYS[i + 1][0]) {
const [, sc, th, a, cols] = KEYS[i];
star(p, X, Y, sp, sc, th, cols.map((j) => C[j]), a, 2.6);
}
const pop = Math.exp(-t / 0.05);
if (pop > 0.02) {
p.glow(X, Y, 44, C[5], 0.4 * pop);
p.glow(X, Y, 12, WHITE, 0.6 * pop);
}
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["impacts/ground-slam"]=(function(){
const {Particles,Bits,Lights,P,PF,B,Rng,fit,band,clamp,smooth,ease,TAU,WHITE,mix}=CORE;
const {stone,star,makeCracks,drawCracks,frontCrescent,rock,rockShape,SOOT}=_lib_impacts__lib_js;
const meta = {
name: "Ground slam",
desc: "Something lands hard: the floor flashes and cracks, two crescent shock waves race out along it, a dust wave and a tall dust cloud rise, rocks erupt, bounce and settle.",
tags: ["impact", "ground", "slam", "shockwave", "quake", "rocks", "dust", "one-shot"],
size: [288, 208],
origin: [144, 164],
duration: 3.2,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#2a1712", "#5e2c1c", "#a4502a", "#e8893a", "#ffc764", "#fff0b4", "#ffffff"], stone: "#4a3f69", reach: 104, seed: 5 },
};
const WAVE = 0.6; // seconds for the shock fronts to run out
function crater(p, st, hot, C, k) {
for (let x = -12; x <= 11; x++) {
const q = Math.abs(x + 0.5) / 12, dep = Math.round(2.6 * (1 - q * q));
if (q < 0.84) {
for (let y = 0; y < dep; y++) p.dot(x, y, SOOT, k);
p.dot(x, dep, hot > 0.5 ? C[5] : hot > 0.2 ? C[4] : st.lip, k);
} else {
p.dot(x, -1, q > 0.93 ? st.light : st.lip, k);
if (q < 0.9) p.dot(x, -2, st.light, k * 0.8);
}
}
}
function create(o) {
const C = fit(o.palette, 7), st = stone(o.stone), REACH = o.reach, R = new Rng(o.seed), floor = () => 0, D = meta.duration;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[6], C[5], C[4], C[3]] });
const bits = new Bits({ ground: floor }), lights = new Lights(), HOT = [WHITE, C[5], C[4], C[3]];
const dustLit = mix(st.dust, WHITE, 0.2), cracks = makeCracks(R, 10, { len: [22, 58], dive: 0.55, maxY: 22, forks: 0.7, x0: [2, 9] });
const front = (t) => 7 + (REACH - 7) * ease.outCubic(clamp((t - 0.015) / WAVE));
const heat = (t) => Math.pow(clamp(1 - t / 0.8), 1.4);
const crest = (u) => [6 + 28 * Math.pow(1 - u, 0.75), 1.5 + 5 * Math.pow(1 - u, 0.9)]; // a front's height and thickness
const burst = [
{ a: -0.07, len: R.range(34, 40), w: 1.9 }, { a: Math.PI + 0.07, len: R.range(34, 40), w: 1.9 },
{ a: -0.42 + R.range(-0.08, 0.08), len: R.range(15, 20), w: 1.5 }, { a: -Math.PI + 0.42 + R.range(-0.08, 0.08), len: R.range(15, 20), w: 1.5 },
{ a: -Math.PI / 2 + R.range(-0.15, 0.15), len: R.range(18, 24), w: 1.7 },
{ a: -1.05 + R.range(-0.1, 0.1), len: R.range(10, 14), w: 1.2 }, { a: -Math.PI + 1.05 + R.range(-0.1, 0.1), len: R.range(10, 14), w: 1.2 },
];
const embers = [];
for (const c of cracks)
for (const [x, y, d] of c.pts) if (d > 3 && d < 32 && R.chance(0.25)) embers.push({ x, y, d, life: R.range(0.8, 2.2), ph: R.range(0, TAU) });
lights.add(0, -12, 96, C[4], 0.6, 0.6);
lights.add(0, -4, 50, WHITE, 0.9, 0.14);
for (let i = 0; i < 56; i++) {
const low = i < 14, s = R.sign(), a = low ? (s > 0 ? -R.range(0.04, 0.6) : Math.PI + R.range(0.04, 0.6)) : -Math.PI / 2 + R.range(-1.15, 1.15);
const sp = low ? R.range(150, 380) : R.range(200, 500);
ps.spawn(P.SPARK, R.range(-4, 4), -1, Math.cos(a) * sp, Math.sin(a) * sp, low ? R.range(0.2, 0.5) : R.range(0.25, 0.65), WHITE, 1, low ? 0 : R.range(0, 0.05));
}
for (let i = 0; i < 20; i++) {
const s = i < 3 ? 4 : R.int(1, 3), a = -Math.PI / 2 + R.range(-0.5, 0.5), sp = s > 3 ? R.range(110, 190) : R.range(170, 380) * (s > 2 ? 0.8 : 1);
bits.add({ kind: B.CHUNK, x: R.range(-7, 7), y: -2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 1, drag: 0.4, bounce: 0.38, life: R.range(1.9, 2.7), a: R.range(0, TAU), va: R.range(-14, 14), s, pts: rockShape(R), pvy: 0 });
}
for (let i = 0; i < 110; i++) {
const u = R.range(-1, 1), a = -Math.PI / 2 + u * 0.65, sp = R.range(110, 380) * (1 - 0.35 * Math.abs(u));
ps.spawn(P.GRIT, u * 6, -1, Math.cos(a) * sp, Math.sin(a) * sp, R.range(1, 2.2), R.pick([st.light, st.body, st.body, st.shade, st.shade, st.lip]), R.chance(0.35) ? 2 : 1);
}
for (let i = 0; i < 28; i++) {
const core = i < 14, s = R.sign();
ps.spawn(P.SMOKE, core ? R.range(-5, 5) : s * R.range(4, 12), -R.range(2, 10), core ? R.range(-12, 12) : s * R.range(14, 38), -R.range(50, 130) * (core ? 1 : R.range(0.3, 0.6)), R.range(1.9, 2.7), R.chance(0.35) ? dustLit : st.dust, core ? R.range(4.5, 9) : R.range(4, 7.5), R.range(0.02, 0.22), PF.BIG);
}
for (let i = 0; i < 10; i++) {
const s = R.sign();
ps.spawn(P.SMOKE, s * R.range(2, 14), -R.range(2, 6), s * R.range(20, 70), -R.range(4, 20), R.range(1.4, 2.3), st.dust, R.range(6, 9), R.range(0, 0.08), PF.BIG);
}
for (let i = 0; i < 26; i++)
ps.spawn(P.FLAKE, R.range(-22, 22), -R.range(14, 80), R.range(-12, 12), R.range(-10, 4), R.range(1.2, 2), R.chance(0.5) ? st.lip : dustLit, R.range(0.5, 1.2), R.range(0.25, 1));
let t = 0;
const acc = [R.next(), R.next()];
const ring = (p, back) => {
const u = clamp((t - 0.015) / (WAVE + 0.1));
if (t < 0.015 || u >= 0.9) return;
band(p, 0, 0.5, front(t) + 1, 0.16, Math.max(1, 4 * Math.pow(1 - u, 0.8)), u < 0.55 ? 1.1 : (0.9 - u) / 0.35,
u < 0.35 ? [C[3], C[4], C[5], C[6]] : [st.body, st.light, C[4], C[5]], (g) => Math.sin(g) < 0 === back, t < 0.09);
};
const fronts = (p) => {
const u = clamp((t - 0.03) / (WAVE + 0.16));
if (t < 0.03 || u >= 1) return;
const fr = front(t), [h, w] = crest(u), k = u < 0.7 ? 1 : (1 - u) / 0.3;
const cols = u < 0.14 ? [WHITE, C[6], C[5]] : u < 0.34 ? [C[6], C[5], C[4]] : u < 0.55 ? [C[5], C[4], st.lip] : [st.lip, st.light, st.dust];
for (const s of [-1, 1]) {
frontCrescent(p, s * fr, s, h, w, cols, k);
p.glow(s * fr, -h * 0.3, 8 + h * 0.7, C[4], 0.5 * (1 - u) * k);
}
};
return {
update(dt) {
t += dt;
const u = clamp((t - 0.015) / WAVE);
if (u > 0 && u < 1) {
const fr = front(t), [h] = crest(u);
for (let k = 0; k < 2; k++) {
const s = k ? 1 : -1;
for (acc[k] += dt * 120 * (1 - u * 0.7); acc[k] > 1; acc[k]--) {
ps.spawn(P.SMOKE, s * (fr - R.range(1, 7)), -R.range(0.5, 3), s * R.range(15, 70) * (1 - u), -R.range(2, 12), R.range(1, 2.1), R.chance(0.3) ? dustLit : st.dust, R.range(2.5, 6.5) * (1 - 0.4 * u), 0, PF.BIG);
if (R.chance(0.5)) ps.spawn(P.DUST, s * (fr - R.range(0, 3)), -R.range(0.3, 0.9) * h, s * R.range(-15, 25), -R.range(8, 35), R.range(0.3, 0.6), R.chance(0.5) ? dustLit : st.dust, R.range(1.2, 2.4));
if (R.chance(0.4)) ps.spawn(P.GRIT, s * fr, -1, s * R.range(10, 60), -R.range(40, 140) * (1 - u), R.range(0.5, 1), R.pick([st.light, st.body, st.lip]), 1);
if (u < 0.45 && R.chance(0.2)) ps.spawn(P.SPARK, s * fr, -1, s * R.range(60, 200), -R.range(30, 160), R.range(0.12, 0.3));
}
}
}
for (const b of bits.list) b.pvy = b.vy;
bits.update(dt);
for (const b of bits.list)
if (b.pvy > 70 && b.vy <= 0) {
const n = b.pvy > 200 ? 3 : 2;
for (let i = 0; i < n; i++) ps.spawn(P.DUST, b.x + R.range(-1.5, 1.5), -0.5, R.sign() * R.range(8, 35), -R.range(2, 16), R.range(0.3, 0.65), st.dust, R.range(1.3, 2.4) * (0.7 + b.s * 0.25));
b.pvy = 0;
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
const fade = 1 - smooth(D - 0.9, D - 0.15, t), H = heat(t);
if (t > 0.02) crater(p, st, H, C, fade);
drawCracks(p, cracks, (c) => c.len * ease.outCubic(clamp((t - c.t0) / 0.1)), (d) => H * clamp(1.2 - d / 40), HOT, SOOT, st.light, fade);
for (const e of embers) {
const k = 1 - (t - 0.1) / e.life;
if (t < 0.1 || k <= 0) continue;
const f = 0.6 + 0.4 * Math.sin(t * 23 + e.ph);
p.px(e.x, e.y, k * f > 0.55 ? C[5] : k * f > 0.25 ? C[4] : C[3]);
p.glow(e.x, e.y, 4, C[4], 0.35 * k * f);
}
ring(p, true);
ps.draw(p, "back");
},
draw(p) {
ring(p, false);
fronts(p);
for (const b of bits.list) rock(p, b, st);
ps.draw(p, "front");
if (t < 0.035) {
p.ellipse(0, 0, 30, 4.5, (d) => (d > 0.8 ? C[4] : d > 0.5 ? C[6] : WHITE));
star(p, 0, -1, burst, 1, 1, [C[4], C[6], WHITE, WHITE]);
} else if (t < 0.07) star(p, 0, -1, burst, 1.25, 0.5, [C[3], C[5], C[6], WHITE]);
if (t < 0.14) p.glowLine(-80, 0, 80, 0, 10, C[5], 0.55 * (1 - t / 0.14));
const H = heat(t);
if (H > 0) p.glow(0, 1, 46, C[4], 0.35 * H);
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["impacts/parry"]=(function(){
const {Particles,Lights,P,Rng,fit,clamp,smooth,ease,TAU,WHITE}=CORE;
const {star,brokenRing}=_lib_impacts__lib_js;
const meta = {
name: "Parry",
desc: "Two blades clash: their edges flash in an X, a white four-point star rings out, a ring breaks into arcs and a fan of gold sparks sprays up and rains down.",
tags: ["impact", "parry", "block", "clash", "sword", "metal", "sparks", "one-shot"],
size: [200, 112],
origin: [100, 96],
duration: 1,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#2a1a08", "#6a4410", "#b07a1a", "#e8b030", "#ffe066", "#fff6c4", "#ffffff"], height: 30, seed: 11 },
};
function create(o) {
const C = fit(o.palette, 7), R = new Rng(o.seed), X = 0, Y = -o.height, floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [C[4], C[4], C[3], C[2]] });
const lights = new Lights();
const sp = [];
for (let i = 0; i < 8; i++) sp.push({ a: (i * Math.PI) / 4 + R.range(-0.04, 0.04), len: i % 2 ? R.range(6, 8) : i % 4 === 0 ? R.range(19, 22) : R.range(14, 17), w: i % 2 ? 1.2 : 2.2 });
const segs = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * TAU + R.range(-0.1, 0.1), gap: R.range(0.55, 0.8), dr: R.range(0.1, 0.35) }));
const edges = [-0.62 + R.range(-0.08, 0.08), Math.PI + 0.62 + R.range(-0.08, 0.08)];
lights.add(X, Y, 60, C[4], 0.65, 0.4);
lights.add(X, Y, 22, WHITE, 0.8, 0.08);
for (let i = 0; i < 24; i++) {
const s = i % 2 ? 1 : -1, a = -Math.PI / 2 + s * R.range(0.3, 1.3), v = R.range(130, 290);
ps.spawn(P.SPARK, X + s * R.range(1, 3), Y, Math.cos(a) * v, Math.sin(a) * v, R.range(0.45, 0.85), WHITE, 1, i > 17 ? R.range(0.02, 0.07) : 0);
}
for (let i = 0; i < 8; i++) {
const a = R.range(0, TAU), v = R.range(40, 110);
ps.spawn(P.MOTE, X, Y, Math.cos(a) * v, Math.sin(a) * v - 20, R.range(0.3, 0.55), R.pick([C[5], C[6]]), 0.6, R.range(0, 0.04));
}
for (let i = 0; i < 3; i++) {
const a = R.range(0, TAU), d = R.range(12, 26);
ps.spawn(P.STAR, X + Math.cos(a) * d, Y + Math.sin(a) * d, 0, -3, R.range(0.22, 0.34), WHITE, R.range(1.6, 2.6), R.range(0.1, 0.3));
}
let t = 0;
return {
update(dt) {
t += dt;
ps.update(dt);
lights.update(dt);
},
draw(p) {
const u = (t - 0.03) / 0.36;
if (u >= 0 && u < 1) {
const r = 8 + 24 * ease.outCubic(u), brk = smooth(0.15, 0.6, u), i = u < 0.15 ? 6 : u < 0.35 ? 5 : u < 0.6 ? 4 : 3;
brokenRing(p, X, Y, r, Math.max(1, 2.6 * Math.pow(1 - u, 1.2)), segs, brk, C[i], C[Math.max(2, i - 2)], u < 0.6 ? 1 : (1 - u) / 0.4, 1, 0);
if (u < 0.5) p.glowRing(X, Y, r, 5, C[4], 0.3 * (1 - u / 0.5));
}
ps.draw(p);
if (t < 0.058)
for (const a of edges) {
const ca = Math.cos(a), sa = Math.sin(a), L = t < 0.025 ? 26 : 32, k = t < 0.025 ? 1 : 0.6;
for (let d = -L; d <= L; d += 0.5) {
const q = Math.abs(d) / L;
p.dot(X + ca * d, Y + sa * d, q < 0.4 ? WHITE : q < 0.75 ? C[5] : C[4], q < 0.6 ? 1 : k * (1.3 - q));
}
p.glowLine(X - ca * L, Y - sa * L, X + ca * L, Y + sa * L, 4, C[5], 0.35 * k);
}
if (t < 0.025) star(p, X, Y, sp, 1, 1, [C[4], WHITE, WHITE, WHITE], 1, 2.6);
else if (t < 0.058) star(p, X, Y, sp, 1.25, 0.65, [C[2], C[5], C[6], WHITE], 1, 2.6);
else if (t < 0.092) star(p, X, Y, sp, 1.4, 0.3, [C[2], C[4], C[5], C[6]], 1, 2);
const pop = Math.exp(-t / 0.05);
if (pop > 0.02) {
p.glow(X, Y, 30, C[4], 0.5 * pop);
p.glow(X, Y, 10, WHITE, 0.4 * pop);
}
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["impacts/shield-block"]=(function(){
const {Particles,Lights,P,Rng,fit,clamp,smooth,rand,TAU,WHITE,READY}=CORE;
const {star,spikes}=_lib_impacts__lib_js;
const meta = {
name: "Shield block",
desc: "A blow is caught on a half-dome of energy in front of the character: its diamond lattice flashes, a ripple runs over it, sparks glance off, then it blinks out cell by cell.",
tags: ["impact", "block", "shield", "barrier", "energy", "ripple", "actor", "one-shot"],
size: [148, 104],
origin: [40, 88],
duration: 1.1,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
seed: 12,
},
};
const BRACE = { ...READY, crouch: 4, lean: 2, fx: 13, fy: -28, bx: 6, by: -21, ffx: 9, fbx: -9 };
const act = {
poses: [
[-0.36, READY],
[-0.1, BRACE],
[0, { ...BRACE, x: -3, crouch: 6, lean: -2, fx: 10, fy: -26 }, "snap"],
[0.18, { ...BRACE, x: -4, crouch: 5, lean: 0 }],
[0.65, { ...BRACE, x: -3 }],
[1.1, { ...READY, x: 0 }],
],
hits: [{ t: 0.005, stop: 0.09, shake: 0.2, amp: 2 }],
dust: [{ t: 0.01, x: -10, n: 6, dir: -1 }],
};
const CX = 3, RX = 28, RY = 44, GRID = 3.4; // the dome's flat face, its depth and height, lattice density
const HIT = { lon: 1.18, lat: 0.5 }, GONE = 0.5; // where the blow lands; when the dome starts to blink out
const onDome = (lon, lat) => [CX + RX * Math.cos(lat) * Math.sin(lon), -RY * Math.sin(lat)];
function create(o) {
const C = fit(o.palette, 8), S = fit(o.sparks, 4), R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: S });
const lights = new Lights();
const [hx, hy] = onDome(HIT.lon, HIT.lat), sp = spikes(R, 8, 0.2, { len: [5, 8], w: [1.4, 1.9], fwd: 1.2, back: 0.3 });
lights.add(hx, hy, 40, S[1], 0.7, 0.2);
lights.add(hx, hy, 12, WHITE, 0.7, 0.06);
const nA = Math.atan2(-Math.sin(HIT.lat) / RY, (Math.cos(HIT.lat) * Math.sin(HIT.lon)) / RX); // the outward normal, roughly
for (let i = 0; i < 14; i++) {
const a = nA + R.range(-1.2, 0.9), v = R.range(130, 300);
ps.spawn(P.SPARK, hx + 1, hy, Math.cos(a) * v, Math.sin(a) * v - 30, R.range(0.15, 0.42), WHITE, 1, i > 10 ? R.range(0.01, 0.04) : 0);
}
let t = 0;
const dome = (p, back) => {
const fade = 1 - smooth(GONE + 0.35, GONE + 0.55, t);
if (fade <= 0) return;
for (let y = -RY - 1; y < 0; y++)
for (let x = CX; x <= CX + RX + 1; x++) {
const u = (x + 0.5 - CX) / RX, v = -(y + 0.5) / RY, q = u * u + v * v;
if (q > 1 || u < 0 || v < 0) continue;
const z = Math.sqrt(1 - q) * (back ? -1 : 1), lon = Math.atan2(u, z), lat = Math.asin(clamp(v));
const a = (lon + lat) * GRID, b = (lon - lat) * GRID, fa = a - Math.floor(a), fb = b - Math.floor(b);
const cell = rand(Math.floor(a), Math.floor(b), 31), line = Math.min(fa, 1 - fa, fb, 1 - fb) < 0.13;
const gone = GONE + cell * 0.35;
if (t > gone) continue;
const d = Math.acos(clamp(Math.cos(lat) * Math.cos(HIT.lat) * Math.cos(lon - HIT.lon) + Math.sin(lat) * Math.sin(HIT.lat), -1, 1));
let hit = 0;
for (const [t0, k0] of [[0, 1], [0.12, 0.55]]) {
const k = t - t0, front = k * 3.6;
if (k < 0 || k > 0.55) continue;
if (Math.abs(d - front) < 0.2) hit = Math.max(hit, k0 * (1 - k / 0.55));
else if (d < front) hit = Math.max(hit, 0.3 * k0 * (1 - k / 0.55));
}
const rim = 1 - Math.abs(z), flash = t < 0.05, blink = t > gone - 0.06, sheen = Math.abs(((lat * 0.8 - lon * 0.3 - t * 1.6) % 1 + 1) % 1 - 0.5) < 0.05;
if (back) {
if (line) p.dot(x, y, C[3], 0.5 * fade);
continue;
}
if (q > 0.9) p.dot(x, y, flash || hit > 0.5 ? WHITE : C[6], fade);
else if (line) p.dot(x, y, flash || blink || hit > 0.5 ? WHITE : hit > 0.2 || sheen ? C[6] : rim > 0.7 ? C[5] : rim > 0.35 ? C[4] : C[3], fade);
else p.blend(x, y, flash || hit > 0.35 ? C[6] : C[3], fade * Math.min(0.85, (flash ? 0.35 : 0.1 + 0.25 * rim * rim) + hit * 0.65));
if (((x * 7 + y * 3) & 15) === 0) p.light(x, y, C[4], 0.15 + 0.5 * hit);
}
};
return {
update(dt) {
t += dt;
if (t > GONE && t < GONE + 0.38 && R.chance(0.5)) {
const lon = R.range(0, Math.PI / 2), lat = R.range(0.05, 1.4), [x, y] = onDome(lon, lat);
ps.spawn(P.STAR, x, y, R.range(-10, 10), -R.range(10, 40), R.range(0.2, 0.36), R.chance(0.5) ? C[6] : C[5], R.range(0.6, 1.4));
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
dome(p, true);
},
draw(p) {
dome(p, false);
const fade = 1 - smooth(GONE + 0.3, GONE + 0.55, t);
if (fade > 0) for (let x = CX; x <= CX + RX; x++) p.dot(x, 0, t < 0.05 ? WHITE : C[5], fade * (0.6 + 0.4 * ((x - CX) / RX)));
if (t < 0.03) star(p, hx, hy, sp, 1, 1, [S[3], S[0], S[1], WHITE], 1, 2);
else if (t < 0.06) star(p, hx, hy, sp, 1.25, 0.55, [S[3], S[1], S[2], S[0]], 1, 2);
ps.draw(p);
p.glow(CX + RX * 0.5, -RY * 0.45, RY * 0.9, C[4], 0.2 * (1 - smooth(GONE, GONE + 0.55, t)) + 0.35 * Math.exp(-t / 0.08));
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["scifi/emp-blast"]=(function(){
const {Particles,Lights,P,Rng,fit,bolt,sparkle,band,clamp,smooth,lerp,ease,rand,hex,mix,TAU,WHITE}=CORE;
const {strokeArc}=_lib_scifi__lib_js;
const meta = {
name: "EMP blast",
desc: "A disc charge ticks, pops white, and a bubble of rolling scanlines swells out with arcs crawling its skin; it strobes, tears and shorts out into falling dead pixels.",
tags: ["scifi", "emp", "pulse", "shockwave", "electric", "grenade", "glitch", "one-shot"],
size: [152, 116],
origin: [76, 84],
duration: 3.2,
loop: false,
fps: 30,
bg: "ground",
options: {
palette: ["#0d0820", "#1c1658", "#2d2aa0", "#3f55e8", "#5a8eff", "#9cc4ff", "#dceaff", "#ffffff"],
fringe: "#ff5ad8",
radius: 56,
seed: 33,
},
};
const POP = 0.42, GROW = 0.32, STROBE = 1.25, BREAK = 1.58;
function create(o) {
const C = fit(o.palette, 8), F = hex(o.fringe), RM = o.radius, R = new Rng(o.seed);
const ps = new Particles({ rng: R, ground: () => 0, sparks: [WHITE, C[6], C[5], C[4]], haze: C[5] }), lights = new Lights();
const arcs = [], dead = [];
let t = 0, popped = false, broke = false, nextArc = 0, star = [], starAt = -1;
const radius = () => (t < POP ? 0 : RM * (0.12 + 0.88 * ease.outExpo(clamp((t - POP) / GROW))) * (1 + 0.04 * clamp((t - POP - GROW) / 0.8)));
const off = () => t > STROBE && t < BREAK && rand(o.seed, Math.floor(t * 30)) < 0.2 + 0.5 * ((t - STROBE) / (BREAK - STROBE));
const charge = (p) => {
if (t >= POP) return;
const k = t / POP, r = 1 + 3.2 * k * k, tick = Math.sin(TAU * (2 * t + 10 * t * t)) > 0;
p.circle(0, -7, r + 1, C[4]);
p.circle(0, -7, r, tick ? WHITE : C[6]);
const f = Math.floor(t * 30), rr = new Rng(o.seed * 97 + f);
for (let i = 0; i < 1 + Math.floor(k * 3); i++) {
const a = rr.range(0, TAU), l = r + 2 + rr.range(2, 6) * k;
strokeArc(p, bolt(rr, Math.cos(a) * r, -7 + Math.sin(a) * r, Math.cos(a) * l, -7 + Math.sin(a) * l, { jag: 0.4, depth: 2 }), [C[2], C[5], C[4]], 0.7, 0.5);
}
p.glow(0, -7, 8 + 16 * k, C[4], 0.4 + 0.5 * k * (tick ? 1 : 0.6));
};
const bubble = (p, near) => {
const r = radius();
if (r <= 1 || t >= BREAK || off()) return;
const age = t - POP, slot = Math.floor(t * 30), roll = age * 40, ry = r * 0.16;
const tears = new Map();
for (let i = 0; i < 2 + (t > STROBE ? 4 : 0); i++) tears.set(Math.floor(-rand(o.seed, slot, i) * r), (rand(o.seed, slot, i, 1) < 0.5 ? -1 : 1) * (2 + Math.floor(rand(o.seed, slot, i, 2) * 4)));
for (let y = Math.floor(-r); y <= Math.ceil(ry); y++) {
const shift = tears.get(y) ?? 0;
for (let x = Math.floor(-r); x <= Math.ceil(r); x++) {
const sx = x - shift, d = Math.hypot(sx + 0.5, y < 0 ? y + 0.5 : 0) / r;
if (d > 1) {
if (near && y < 0 && d < 1 + 1.4 / r && (x + y) % 2 === 0) p.px(x, y, F);
continue;
}
if (y >= 0) {
const e = Math.hypot((sx + 0.5) / r, (y + 0.5) / ry);
if (e > 1 || e < 0.92 || (y > 0) !== near) continue;
p.px(x, y, e > 0.97 ? C[6] : C[4]);
continue;
}
if (!near) continue;
const rim = d ** 6, line = ((((y - roll) % 4) + 4) % 4) < 1, band = ((((y - roll * 0.5) % 22) + 22) % 22) < 4;
if (d > 0.965) p.px(x, y, shift ? WHITE : -y > r * 0.55 && sx < 0 ? WHITE : C[6]);
else if (d > 0.93) p.px(x, y, C[4]);
else if (shift) p.px(x, y, Math.abs(sx) > r * 0.8 ? F : (x & 1) ? C[6] : C[5]);
else p.blend(x + 0.5, y + 0.5, line && band ? C[6] : line ? C[5] : band ? C[4] : C[3], 0.06 + 0.42 * rim + (line ? 0.14 + 0.24 * rim : 0) + (band ? 0.16 : 0));
}
if (shift && near) p.glowLine(-r, y, r, y, 4, C[5], 0.3);
}
if (near) {
for (let a = 0.15; a < Math.PI - 0.1; a += 0.35) p.glow(Math.cos(a) * r, -Math.sin(a) * r, 8, C[4], 0.12);
for (let i = 0; i < 3; i++) {
const k = rand(o.seed, slot, i, 7);
if (k > 0.5) continue;
const a = rand(o.seed, slot, i, 8) * Math.PI, d = rand(o.seed, slot, i, 9) * r * 0.85, bx = Math.round(Math.cos(a) * d), by = Math.round(-Math.sin(a) * d);
p.rect(bx, by, 2 + Math.floor(k * 8), 1 + Math.floor(k * 4), k < 0.2 ? WHITE : C[5]);
}
}
};
return {
update(dt) {
t += dt;
if (t < POP - 0.05 && R.chance(0.6)) {
const a = R.range(-Math.PI, 0), D = R.range(16, 40), T = R.range(0.14, 0.22), v = (D * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, Math.cos(a) * D, -5 + Math.sin(a) * D * 0.7, -Math.cos(a) * v, -Math.sin(a) * v * 0.7, T, R.chance(0.5) ? C[6] : C[5]);
}
const sa = t - POP, sf = Math.floor(t * 30);
if (sa >= 0 && sa < 0.26 && sf !== starAt) {
starAt = sf;
const len = sa < 0.05 ? ease.outBack(sa / 0.05, 2) : 1 - (sa - 0.05) / 0.26;
star = [];
for (let i = 0; i < 7; i++) {
const a = -Math.PI + (i / 6) * Math.PI + rand(o.seed, i, 3) * 0.3 - 0.15 + R.range(-0.1, 0.1), L = (20 + 16 * rand(o.seed, i, 5)) * Math.max(0.15, len);
star.push(bolt(R, 0, -7, Math.cos(a) * L, Math.min(-1, -7 + Math.sin(a) * L), { jag: 0.28, depth: 4 }));
}
}
if (sa >= 0.26) star = [];
if (t >= POP && !popped) {
popped = true;
for (let i = 0; i < 16; i++) {
const a = R.range(-Math.PI, 0), sp = R.range(50, 150);
ps.spawn(P.MOTE, 0, -7, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.3, 0.6), R.pick([WHITE, C[6], C[5]]), 0.8);
}
lights.add(0, -20, 72, C[4], 0.9, 0.5);
lights.add(0, -7, 30, WHITE, 0.9, 0.12);
for (let i = 0; i < 60; i++) {
const a = R.range(-Math.PI, 0), sp = R.range(90, 220);
ps.spawn(P.SPARK, 0, -7, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.2, 0.6));
}
for (let i = 0; i < 6; i++) ps.spawn(P.SMOKE, R.range(-3, 3), -4, R.range(-12, 12), -R.range(10, 24), R.range(1, 1.6), hex("#3c3a52"), R.range(2.5, 4), R.range(0.05, 0.3));
}
if (popped && !broke && t >= nextArc) {
nextArc = t + (t > STROBE ? R.range(0.02, 0.05) : R.range(0.05, 0.11));
const r = radius(), a0 = R.range(0.1, Math.PI - 0.1), a1 = a0 + R.sign() * R.range(0.25, 0.6), rr = r * R.range(0.92, 1);
arcs.push({ t, pts: bolt(R, Math.cos(a0) * rr, -Math.sin(a0) * rr, Math.cos(a1) * rr, -Math.max(0.05, Math.sin(a1)) * rr, { jag: 0.3, depth: 4 }), life: R.range(0.05, 0.1) });
if (R.chance(0.35)) ps.spawn(P.SPARK, Math.cos(a1) * rr, -Math.max(0.05, Math.sin(a1)) * rr, R.range(-80, 80), R.range(-90, 10), R.range(0.15, 0.3));
}
if (t >= BREAK && !broke) {
broke = true;
const r = radius();
lights.add(0, -r * 0.4, r * 1.3, C[5], 0.8, 0.3);
for (let i = 0; i < 70; i++) {
const a = R.range(0.05, Math.PI - 0.05), d = r * R.range(0.6, 1);
dead.push({ x: Math.cos(a) * d, y: -Math.sin(a) * d, vx: Math.cos(a) * R.range(5, 25), vy: -R.range(0, 20), life: R.range(0.4, 1), max: 1, s: R.chance(0.3) ? 2 : 1, c: R.pick([WHITE, C[6], C[5], C[4]]), ph: R.range(0, 9) });
}
for (let i = 0; i < 6; i++) {
const a0 = R.range(0.1, Math.PI - 0.1), a1 = a0 + R.range(-0.5, 0.5);
arcs.push({ t, pts: bolt(R, Math.cos(a0) * r, -Math.sin(a0) * r, Math.cos(a1) * r * 0.6, -Math.max(0.05, Math.sin(a1)) * r * 0.6, { jag: 0.35, depth: 4 }), life: 0.1 });
}
for (let i = 0; i < 8; i++) ps.spawn(P.SMOKE, R.range(-3, 3), -4, R.range(-6, 6), -R.range(8, 18), R.range(0.8, 1.2), hex("#2f2c3c"), R.range(2, 3.4), R.range(0, 0.35));
}
if (broke && t < meta.duration - 0.8 && R.chance(0.05)) ps.spawn(P.SPARK, R.range(-3, 3), -3, R.range(-60, 60), -R.range(40, 120), R.range(0.15, 0.3));
for (let i = arcs.length - 1; i >= 0; i--) if (t - arcs[i].t > arcs[i].life) arcs.splice(i, 1);
for (let i = dead.length - 1; i >= 0; i--) {
const d = dead[i];
if ((d.life -= dt) <= 0) dead.splice(i, 1);
d.vy += 60 * dt;
d.x += d.vx * dt;
d.y = Math.min(-1, d.y + d.vy * dt);
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
bubble(p, false);
ps.draw(p, "back");
},
draw(p) {
charge(p);
bubble(p, true);
const a = t - POP;
if (a >= 0 && a < 0.06) {
p.circle(0, -7, 12 * (1 - a / 0.06) + 3, C[6]);
p.circle(0, -7, 9 * (1 - a / 0.06) + 1, WHITE);
}
if (a >= 0 && a < 0.4) {
const k = a / 0.4, rr = 6 + (RM + 14) * ease.outCubic(k);
band(p, 0, 0, rr, 0.16, Math.max(1, 3 * (1 - k)), 1.2 - k, [C[3], C[5], C[6], WHITE], () => true, k < 0.3);
}
if (a >= 0 && a < 0.16) sparkle(p, 0, -7, 10 * (1 - a / 0.16), C[6], C[5], 0.6);
for (const b of star) strokeArc(p, b, [C[3], C[6], C[5]], 1 - (t - POP) / 0.3, 1.3);
for (const c of arcs) strokeArc(p, c.pts, [C[2], C[5], C[4]], 1 - (t - c.t) / (c.life + 0.03), 0.8);
for (const d of dead) {
if (Math.sin(t * 40 + d.ph) < -0.3 && d.life < 0.6) continue;
p.rect(d.x, d.y, d.s, d.s, d.life > 0.5 ? d.c : C[3]);
}
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["scifi/force-field"]=(function(){
const {P,Rng,fit,sparkle,band,bolt,forks,clamp,smooth,rand,hex,TAU,WHITE,READY}=CORE;
const {Ghosts,flash,since}=_lib_scifi__lib_js;
const meta = {
name: "Force field",
desc: "A glassy dome of hex plates over the hero: plates glint, tracers from the right slam into it, a ripple and cracks of light race across, sparks glance off.",
tags: ["scifi", "shield", "barrier", "dome", "hex", "hit", "defense", "loop"],
size: [184, 104],
origin: [76, 84],
duration: 2.4,
loop: true,
fps: 30,
bg: "ground",
actor: 2,
options: {
palette: ["#0b1030", "#152a63", "#1d4f9e", "#2582d2", "#36b9ee", "#8ae8ff", "#d4fbff", "#ffffff"],
sparks: ["#fff3a6", "#ffe26b", "#ff8a2a", "#f2561d"],
radius: 44,
seed: 5,
},
};
const HOLD = { turn: 1, crouch: 3, lean: 1, fx: -9, fy: -38, bx: 10, by: -38, ffx: -5, fbx: 6 };
const HIT_ = { ...HOLD, x: -2, crouch: 5, lean: -3 };
const act = {
poses: [
[0, HOLD],
[0.42, HOLD],
[0.42, HIT_, "snap"],
[0.7, { ...HOLD, x: -1 }],
[1.1, HOLD],
[1.5, HOLD],
[1.5, { ...HIT_, crouch: 4, lean: -2 }, "snap"],
[1.75, HOLD],
[2.4, HOLD],
],
hits: [{ t: 0.42, stop: 0.07, shake: 0.16, amp: 2 }, { t: 1.5, stop: 0.03, shake: 0.08, amp: 1 }],
};
const S3 = Math.sqrt(3), SA = 0.13, CA = Math.sqrt(1 - SA * SA); // we look down on the dome a little
const G = 6.3, KY = 1.12; // hex plates per radian of longitude, and their stretch in latitude
const SHOTS = [
{ t: 0.42, lon: 0.66, lat: 0.62, big: true },
{ t: 1.5, lon: 0.95, lat: 0.26, big: false },
].map((s) => ({ ...s, N: [Math.cos(s.lat) * Math.sin(s.lon), Math.sin(s.lat), Math.cos(s.lat) * Math.cos(s.lon)] }));
function cell(gx, gy) {
const fq = (S3 / 3) * gx - gy / 3, fr = (2 / 3) * gy, fs = -fq - fr;
let q = Math.round(fq), r = Math.round(fr);
const s = Math.round(fs), dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s - fs);
if (dq > dr && dq > ds) q = -r - s;
else if (dr > ds) r = -q - s;
const hx = S3 * (q + r / 2), hy = 1.5 * r, dx = gx - hx, dy = gy - hy, ax = Math.abs(dx);
const e = Math.max(ax, Math.abs(ax / 2 + (dy * S3) / 2), Math.abs(ax / 2 - (dy * S3) / 2)) / (S3 / 2);
const k = Math.round((Math.atan2(dy, dx) - Math.PI / 6) / (Math.PI / 3)), ca = Math.PI / 6 + (k * Math.PI) / 3;
return { q, r, hx, hy, e, corner: Math.hypot(dx - Math.cos(ca), dy - Math.sin(ca)) };
}
function project(R, lon, lat) {
const X = Math.cos(lat) * Math.sin(lon), Y = Math.sin(lat), Z = Math.cos(lat) * Math.cos(lon);
return [R * X, -R * (Y * CA - Z * SA), Y * SA + Z * CA];
}
const shells = new Map();
function shell(R) {
let g = shells.get(R);
if (g) return g;
const near = [], far = [], N = Math.ceil(R) + 1, W = 2 * N + 1, ids = [new Map(), new Map()];
for (let y = -N; y <= Math.ceil(R * SA) + 1; y++)
for (let x = -N; x <= N; x++) {
const u = (x + 0.5) / R, vy = -(y + 0.5) / R, q = u * u + vy * vy;
if (q > 1) continue;
const vz = Math.sqrt(1 - q);
for (const s of [1, -1]) {
const Y = vy * CA + s * vz * SA, Z = -vy * SA + s * vz * CA;
if (Y < 0) continue;
const lon = Math.atan2(u, Z), lat = Math.asin(Math.min(1, Y)), c = cell(lon * G, lat * G * KY), id = c.q * 1000 + c.r;
(s > 0 ? near : far).push({ x, y, X: u, Y, Z, lon, lat, q: c.q, r: c.r, id, e: c.e, corner: c.corner, rim: 1 - vz, sil: (1 - Math.sqrt(q)) * R });
ids[s > 0 ? 0 : 1].set((y + N) * W + x + N, id);
}
}
[near, far].forEach((list, i) => {
const at = (x, y) => ids[i].get((y + N) * W + x + N);
for (const q of list) {
const r = at(q.x + 1, q.y), d = at(q.x, q.y + 1), l = at(q.x - 1, q.y), u = at(q.x, q.y - 1);
q.seam = (r !== undefined && r !== q.id) || (d !== undefined && d !== q.id);
q.bevel = !q.seam && ((l !== undefined && l !== q.id) || (u !== undefined && u !== q.id));
}
});
shells.set(R, (g = { near, far }));
return g;
}
const crackCache = new Map();
function cracks(R, seed, s) {
const key = `${R}:${seed}`;
if (crackCache.has(key)) return crackCache.get(key);
const rn = new Rng(seed * 13 + 5), out = [];
const toScreen = (path, u0, u1) => {
const pts = [];
for (let i = 0; i < path.length; i++) {
const [lon, lat] = path[i];
if (lat < 0.03 || lat > 1.52 || Math.abs(lon) > 1.5) break;
pts.push([...project(R, lon, lat), u0 + ((u1 - u0) * i) / (path.length - 1)]);
}
return pts;
};
for (let i = 0; i < 5; i++) {
const a = (i / 5) * TAU + rn.range(-0.35, 0.35), L = rn.range(0.42, 0.8);
const path = bolt(rn, s.lon, s.lat, s.lon + (Math.cos(a) * L) / Math.cos(s.lat), s.lat + Math.sin(a) * L, { jag: 0.2, depth: 4 });
out.push(toScreen(path, 0, 1));
for (const f of forks(rn, path, { count: rn.int(0, 2), len: L * 0.5, jag: 0.25, spread: 0.9 })) {
const j = path.findIndex((q) => q[0] === f[0][0] && q[1] === f[0][1]), u0 = Math.max(0, j) / (path.length - 1);
out.push(toScreen(f, u0, u0 + 0.5));
}
}
crackCache.set(key, out);
return out;
}
const ghostCache = new Map();
function ghosts(o, C, R) {
const key = `${R}:${o.seed}:${o.sparks.join()}:${o.palette.join()}`;
if (ghostCache.has(key)) return ghostCache.get(key);
const W = meta.size[0] - meta.origin[0], rn = new Rng(o.seed), D = meta.duration;
const g = new Ghosts(D, { ground: () => 0, sparks: o.sparks, box: [-70, -80, W - 6, 14] });
for (const s of SHOTS) {
const [hx, hy] = project(R, s.lon, s.lat), n = s.big ? 1 : 0.55;
for (let i = 0; i < 24 * n; i++) {
const a = (s.big ? -0.9 : -0.55) + rn.range(-0.7, 0.65), sp = rn.range(100, 280) * (0.7 + 0.3 * n);
g.add(s.t + rn.range(0, 0.02), P.SPARK, hx, hy, Math.cos(a) * sp, Math.sin(a) * sp - 30, rn.range(0.25, 0.75));
}
for (let i = 0; i < 7 * n; i++) {
const a = -0.9 + rn.range(-1.2, 1.2), sp = rn.range(30, 90);
g.add(s.t + rn.range(0, 0.05), P.MOTE, hx, hy, Math.cos(a) * sp, Math.sin(a) * sp - 15, rn.range(0.3, 0.6), rn.pick([C[5], C[6], C[4]]), 0.7);
}
for (let i = 0; i < 3 * n; i++) g.add(s.t + 0.04 + i * 0.07, P.STAR, hx + rn.range(-6, 6), hy + rn.range(-5, 5), 0, -4, rn.range(0.3, 0.5), C[6], rn.range(1, 2));
for (let i = 0; i < 3 * n; i++) g.add(s.t + 0.03 + i * 0.04, P.SMOKE, hx + 2 + rn.range(-2, 2), hy - 1, rn.range(8, 22), rn.range(-14, -4), rn.range(0.9, 1.3), hex("#5b5f78"), rn.range(2.2, 3.4));
}
for (let r = 0; r < 12; r++)
for (let q = -14; q <= 14; q++) {
if (!glints(o.seed, q, r)) continue;
const lon = (S3 * (q + r / 2)) / G, lat = (1.5 * r) / (G * KY), [x, y, f] = project(R, lon, lat);
if (f < 0.25 || lat < 0.15 || lat > 1.45 || Math.abs(lon) > 1.3) continue;
g.add(glintAt(o.seed, q, r) + 0.03, P.STAR, x, y, 0, -3, 0.4, C[6], 1.4 + rand(q, r, 9));
}
ghostCache.set(key, g);
return g;
}
const glints = (S, q, r) => rand(S, q, r, 3) < 0.2;
const glintAt = (S, q, r) => {
const g = rand(S, q, r) * 1.7;
return g < 1.4 ? 1 + g : g - 1.4;
};
function drawShell(p, t, o, C, near) {
const R = o.radius, D = meta.duration, S = o.seed, ph = t / D, { near: N, far: F } = shell(R);
const ages = SHOTS.map((s) => since(t, s.t, D));
const sk = clamp((ph - 0.72) / 0.26), scanLat = -0.2 + sk * 2, scanK = Math.sin(Math.PI * sk);
for (const q of near ? N : F) {
const ff = q.rim * q.rim;
let rp = 0, hot = 0;
for (let i = 0; i < SHOTS.length; i++) {
const s = SHOTS[i], age = ages[i];
if (age >= 1) continue;
const d = Math.acos(clamp(q.X * s.N[0] + q.Y * s.N[1] + q.Z * s.N[2], -1, 1)), f = 0.06 + 3.1 * age, k = (1 - age) * (s.big ? 1 : 0.7);
rp = Math.max(rp, Math.exp(-(((d - f) / 0.15) ** 2)) * k, d < f ? 0.22 * k * k * (1 - d / f) : 0);
const hr = s.big ? 0.3 : 0.17;
if (age < 0.55 && d < hr) hot = Math.max(hot, age < 0.07 && d < hr * 0.75 ? 2 : (1 - age / 0.55) ** 1.5 * (1.1 - (0.6 * d) / hr));
}
let gl = 0;
if (glints(S, q.q, q.r)) {
const a = since(t, glintAt(S, q.q, q.r), D);
if (a < 0.45) gl = 1 - a / 0.45;
}
const sc = scanK * Math.exp(-(((q.lat - scanLat) / 0.09) ** 2));
if (!near) {
if (q.seam) p.blend(q.x + 0.5, q.y + 0.5, rp > 0.3 ? C[5] : C[3], clamp(0.18 + 0.25 * ff + 0.6 * rp + 0.3 * sc));
else p.blend(q.x + 0.5, q.y + 0.5, C[2], 0.04 + 0.06 * ff + 0.15 * rp);
continue;
}
if (q.sil < 1.15) {
const lit = -q.X * 0.55 + q.Y * 0.85;
p.px(q.x, q.y, rp > 0.4 || lit > 0.8 ? WHITE : lit > 0.3 ? C[6] : C[5]);
p.light(q.x, q.y, C[4], 0.3);
continue;
}
if (hot >= 2) {
p.px(q.x, q.y, q.seam ? C[6] : WHITE);
continue;
}
if (q.seam) {
const I = 0.12 + 0.5 * ff + 0.08 * Math.sin(q.lon * 2.3 + q.lat * 3 - ph * TAU) + (q.corner < 0.32 ? 0.18 : 0) + 0.9 * gl + 0.7 * sc + 1.3 * rp + hot;
const c = gl > 0.6 || rp > 0.55 || hot > 0.5 ? WHITE : I > 0.8 ? C[6] : I > 0.55 ? C[5] : C[4];
if (I > 0.36) p.px(q.x, q.y, c);
else p.blend(q.x + 0.5, q.y + 0.5, c, 0.3 + I);
p.light(q.x, q.y, C[4], 0.04 + 0.08 * I);
} else {
const a = 0.05 + 0.34 * ff * q.rim + 0.1 * q.e ** 4 + (q.bevel ? 0.12 + 0.2 * ff : 0) + 0.35 * gl + 0.1 * sc + 0.3 * rp + 0.6 * hot;
const c = hot > 0.6 ? WHITE : hot > 0.3 || gl > 0.5 ? C[6] : rp > 0.4 || q.bevel ? C[5] : ff > 0.5 ? C[4] : C[3];
p.blend(q.x + 0.5, q.y + 0.5, c, clamp(a));
if (rp > 0.1 || hot > 0 || gl > 0) p.light(q.x, q.y, C[4], 0.06 * (rp + hot + gl));
}
}
}
function drawFoot(p, t, C, R, near) {
const D = meta.duration, keep = (g) => (Math.sin(g) >= 0) === near;
band(p, 0, 0, R + 1, SA, 2, 1, [C[1], C[3], C[5], C[6]], keep);
for (let i = 0; i < 10; i++) {
const g = (i / 10) * TAU + 0.31;
if (!keep(g)) continue;
const x = Math.cos(g) * (R - 0.5), y = Math.sin(g) * R * SA, k = 0.5 + 0.5 * Math.cos(TAU * (2 * (t / D) - i / 10));
p.px(x - 1, y, C[2]);
p.px(x + 1, y, C[2]);
p.px(x, y, k > 0.6 ? WHITE : C[5]);
p.glow(x, y, 6 + 4 * k, C[4], (near ? 0.25 : 0.15) * (0.4 + k));
}
}
function drawBack(p, t, o) {
const C = fit(o.palette, 8), R = o.radius;
for (let x = -R; x <= R; x += R / 3) p.glow(x, -1, 22, C[3], 0.1);
drawFoot(p, t, C, R, false);
drawShell(p, t, o, C, false);
}
function draw(p, t, o) {
const C = fit(o.palette, 8), SP = fit(o.sparks, 4), R = o.radius, D = meta.duration, W = meta.size[0] - meta.origin[0];
drawShell(p, t, o, C, true);
drawFoot(p, t, C, R, true);
for (const s of SHOTS) {
const age = since(t, s.t, D), [hx, hy] = project(R, s.lon, s.lat), n = s.big ? 1 : 0.6;
if (s.big && age < 0.9) {
const fade = 1 - smooth(0.35, 0.9, age), reach = clamp(age / 0.09);
for (const pass of [0, 1])
for (const c of cracks(R, o.seed, s))
for (let i = 1; i < c.length; i++) {
const [x0, y0, f0] = c[i - 1], [x1, y1, f1, u] = c[i];
if (u > reach || f0 < 0.05 || f1 < 0.05) continue;
const k = fade * (1.2 - u * 0.4);
if (pass === 0) {
if (age < 0.32) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.line(x0 + ox, y0 + oy, x1 + ox, y1 + oy, age < 0.12 ? C[6] : C[5], k * (1 - age / 0.32));
continue;
}
p.line(x0, y0, x1, y1, age < 0.12 + u * 0.08 ? WHITE : age < 0.3 + u * 0.1 ? C[6] : C[5], k);
if (i % 3 === 0) p.glow(x1, y1, 6, C[4], 0.35 * fade * (1 - u * 0.5));
}
}
const tk = (t - (s.t - 0.1)) / 0.1;
if (tk >= 0 && tk < 1) {
const sx = W - 3, sy = hy - 12, L = Math.hypot(sx - hx, sy - hy), at = (d) => [sx + ((hx - sx) * Math.max(0, d)) / L, sy + ((hy - sy) * Math.max(0, d)) / L];
const h = L * tk, [x, y] = at(h), [x2, y2] = at(h - 2), [x7, y7] = at(h - 7), [x16, y16] = at(h - 16);
p.line(x16, y16, x7, y7, SP[3]);
p.line(x7, y7, x2, y2, SP[1]);
p.line(x2, y2, x, y, SP[0]);
p.px(x, y, WHITE);
p.glow(x, y, 9, SP[1], 0.55);
}
if (age < 0.14) sparkle(p, hx, hy, (7 * (1 - age / 0.14) + 1) * n, C[6], C[5], 0.4);
flash(p, t, s.t, hx, hy, 56 * n, C[4], 0.45, 0.45);
flash(p, t, s.t, hx, hy, 12, WHITE, 0.5 * n, 0.08);
flash(p, t, s.t, hx + 3, hy, 22, SP[1], 0.4 * n, 0.15);
}
const a0 = since(t, SHOTS[0].t, D);
p.glow(0, -R * 0.45, R * 1.3, C[3], 0.11 + 0.1 * Math.max(0, 1 - a0 * 2));
ghosts(o, C, R).at(t).draw(p);
}
return {meta,drawBack,draw};
})();
FX["holy/heal-aoe"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,flare,band,clamp,smooth,seg,ease,rand,TAU,WHITE}=CORE;
const {GREEN,plus,oval}=_lib_holy__lib_js;
const meta = {
name: "Healing ring",
desc: "A seed of green light sinks into the floor and a soft ring rolls out from it; the floor glows where it passes and plus signs sprout and float up.",
tags: ["holy", "heal", "aoe", "ring", "plus", "ground", "one-shot"],
size: [256, 136],
origin: [128, 104],
duration: 2.9,
loop: false,
fps: 30,
bg: "ground",
options: { palette: GREEN, reach: 104, seed: 6 },
};
const SY = 0.2, SEED = 0.3, ROLL = 1.0;
function create(o) {
const C = fit(o.palette, 8), REACH = o.reach, R = new Rng(o.seed);
const ps = new Particles({ rng: R, ground: () => 0, sparks: [WHITE, C[6], C[5], C[4]] });
const lights = new Lights();
const front = (tt) => (tt < SEED ? 0 : REACH * ease.outCubic(seg(tt, SEED, SEED + ROLL)));
const passed = (d) => SEED + ROLL * (1 - Math.cbrt(1 - Math.min(0.999, d / REACH)));
const sites = Array.from({ length: 26 }, (_, i) => {
const a = R.range(0, TAU), d = REACH * Math.sqrt(R.range(0.04, 0.92)), big = i % 5 < 2;
return { x: Math.cos(a) * d, z: Math.sin(a) * d, t0: passed(d) + R.range(0, 0.06), rise: R.range(18, 34), life: R.range(0.9, 1.3), sway: R.range(0, TAU), L: big ? 3 + (i % 5 === 0 ? 1 : 0) : i % 5 === 2 ? 1 : 2, thick: big ? 3 : 1, popped: false };
});
const riders = Array.from({ length: 14 }, (_, i) => ({ a: (i / 14) * TAU + R.range(-0.2, 0.2), w: R.range(0.6, 1.1) * (i % 2 ? 1 : -1) }));
let t = 0, released = false;
function wash(p) {
const fr = front(t);
if (fr < 2 || t > 2.6) return;
p.shade(-fr - 1, -fr * SY - 1, fr + 1, fr * SY + 1, (x, y, out) => {
const d = Math.hypot(x, y / SY);
if (d > fr) return;
const age = t - passed(d), k = Math.exp(-age / 0.35) * smooth(fr, fr - 6, d) * (1 - smooth(1.4, 1.9, t));
if (k < 0.04) return;
out.l = C[4];
out.k = 0.32 * k;
});
}
function ring(p, back) {
if (t < SEED) return;
const u = seg(t, SEED, SEED + ROLL + 0.25), fr = front(t), k = u < 0.7 ? 1 : (1 - u) / 0.3;
if (k <= 0) return;
const keep = back ? (g) => Math.sin(g) < 0 : (g) => Math.sin(g) >= 0;
band(p, 0, 0, fr, SY, Math.max(2, 7 * (1 - u * 0.7)), k, C.slice(2), keep, t < SEED + 0.08);
oval(p, 0, 0, fr + 1, (fr + 1) * SY, (g) => (Math.sin(g) > 0.3 ? WHITE : C[6]), k * (back ? 0.7 : 1), keep);
for (let j = 0, n = Math.ceil(fr * 0.9); j < n; j++) {
const g = (j / n) * TAU, near = Math.sin(g) >= 0;
if (near === back || rand(j, Math.floor(t * 20)) > 0.45) continue;
const x = Math.cos(g) * fr, y = Math.sin(g) * fr * SY, h = (1 + rand(j, 7) * 4) * k * (near ? 1 : 0.6);
for (let i = 1; i <= h; i++) p.dot(x, y - i, i > h - 1 ? WHITE : C[6], k * (1.2 - i / (h + 1)));
}
for (const r of riders) {
const g = r.a + r.w * (t - SEED) * 2.2, near = Math.sin(g) >= 0;
if (near === back) continue;
const x = Math.cos(g) * fr, y = Math.sin(g) * fr * SY;
if (near) sparkle(p, x, y - 1, 2 + (Math.sin(t * 9 + r.a * 5) > 0.3 ? 1 : 0), WHITE, C[6], 0.35 * k);
else p.dot(x, y, C[6], k);
}
if (!back) for (let i = 0; i < 8; i++) {
const g = (i / 8) * TAU;
p.glow(Math.cos(g) * fr, Math.sin(g) * fr * SY - 2, 16, C[4], 0.22 * k);
}
}
function sprouts(p, back) {
for (const s of sites) {
const a = t - s.t0;
if (a < 0 || a > s.life || s.z < 0 !== back) continue;
const u = a / s.life, h = s.rise * ease.outCubic(u), x = s.x + Math.sin(a * 4 + s.sway) * 1.5 * u, y = s.z * SY - 2 - h;
const pop = ease.outBack(clamp(a / 0.12), 2.6), end = s.life - 0.15, L = Math.max(1, Math.round(s.L * pop - (back ? 1 : 0)));
if (a < 0.04) sparkle(p, x, y, 3, WHITE, C[6], 0.5);
else if (a < end) plus(p, x, y, L, back && L < 3 ? 1 : s.thick, back ? C.slice(0, 7) : C, back ? 0.8 : 1, !back && Math.sin(a * 12 + s.sway * 3) > 0.8);
else {
const v = (a - end) / 0.15;
for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.dot(x + dx * (2 + v * 5), y + dy * (2 + v * 5) - v * 2, v < 0.4 ? WHITE : C[6], 1 - v);
}
if (u < 0.5) for (let j = 1; j < h * (1 - u * 2); j += 1.5) p.dot(s.x, s.z * SY - 2 - h + j + 3, C[5], (1 - j / h) * (1 - u * 2) * (back ? 0.5 : 0.8));
p.glow(x, y, 7 + L * 2, C[5], (back ? 0.2 : 0.34) * (a < end ? 1 : 1 - (a - end) / 0.15));
}
}
return {
update(dt) {
t += dt;
if (t < SEED - 0.04 && R.chance(0.7)) {
const a = R.range(0, TAU), D = R.range(24, 48), x = Math.cos(a) * D, y = Math.sin(a) * D * SY - R.range(1, 8);
const T = R.range(0.16, 0.24), l = Math.hypot(x, y + 3) || 1, v = (l * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, x, y, (-x / l) * v, ((-3 - y) / l) * v, T, R.chance(0.5) ? C[6] : C[5]);
}
if (!released && t >= SEED) {
released = true;
lights.add(0, -16, 76, C[5], 0.85, 0.55);
lights.add(0, -6, 28, WHITE, 0.8, 0.12);
for (let i = 0; i < 10; i++) ps.spawn(P.MOTE, R.range(-2, 2), -R.range(2, 10), R.range(-25, 25), -R.range(80, 170), R.range(0.3, 0.6), R.chance(0.5) ? WHITE : C[6], R.range(0.6, 1));
for (let i = 0; i < 16; i++) {
const a = R.range(Math.PI * 1.05, Math.PI * 1.95), sp = R.range(40, 120);
ps.spawn(P.STAR, 0, -3, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.4, 0.8), R.chance(0.5) ? WHITE : C[6], R.range(0.6, 2));
}
}
for (const s of sites)
if (!s.popped && t >= s.t0) {
s.popped = true;
for (let i = 0; i < 3; i++) ps.spawn(P.STAR, s.x + R.range(-3, 3), s.z * SY - 1, R.range(-10, 10), -R.range(15, 40), R.range(0.3, 0.6), R.chance(0.5) ? WHITE : C[6], R.range(0.5, 1.2), 0, s.z < 0 ? 4 : 0);
}
if (t > SEED + 0.1 && t < 1.9 && R.chance(0.35)) {
const fr = front(t), a = R.range(0, TAU), d = fr * Math.sqrt(R.next());
ps.spawn(P.EMBER, Math.cos(a) * d, Math.sin(a) * d * SY - 1, R.range(-5, 5), -R.range(10, 30), R.range(0.5, 1), C[5], 1, 0, Math.sin(a) < 0 ? 4 : 0);
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
wash(p);
ring(p, true);
sprouts(p, true);
ps.draw(p, "back");
},
draw(p) {
ring(p, false);
if (t < SEED) {
const k = t / SEED;
sparkle(p, 0, -3, 2 + 4 * k * k, WHITE, C[6], 0.3 + 0.4 * k);
p.glow(0, -3, 10 + 16 * k, C[4], 0.5 * k);
} else if (t < SEED + 0.2) flare(p, 0, -3, 22 * Math.pow(1 - (t - SEED) / 0.2, 1.5), 1 - (t - SEED) / 0.2, C.slice(3));
const g = seg(t, SEED, SEED + 0.5);
if (g > 0 && g < 1) {
const top = -4 - 46 * ease.outCubic(Math.min(1, g * 2.2)) - 10 * g, bot = -2 - 50 * ease.inQuad(seg(g, 0.35, 1)), w = 1 + 2.4 * (1 - g);
if (bot - top > 2) {
p.beam(0, bot, 0, top, w * 2, (u, v) => (v < 0.45 ? WHITE : u > 0.8 ? C[5] : C[6]));
p.glowLine(0, bot, 0, top, 12, C[5], 0.55 * (1 - g));
sparkle(p, 0, top, 4 * (1 - g) + 1, WHITE, C[6], 0.5 * (1 - g));
}
}
sprouts(p, false);
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["shadow/dark-explosion"]=(function(){
const {Particles,Bits,P,B,Rng,fit,sparkle,band,clamp,smooth,ease,noise,hex,TAU,WHITE,mix}=CORE;
const {VOID,Puffs,PK,halo,ringLight,ringFast,unlight,blackStar,attract,shard}=_lib_shadow__lib_js;
const meta = {
name: "Dark explosion",
desc: "Motes swirl into a pulsing core, a black star cuts across a violet-white flash, and a black sphere burns at the rim, throws lit shards and smoke, then collapses.",
tags: ["shadow", "explosion", "void", "dark", "magic", "impact", "one-shot"],
size: [280, 248],
origin: [140, 206],
duration: 3.8,
loop: false,
fps: 30,
bg: "ground",
options: { palette: VOID, seed: 6 },
};
const Y = -54, RS = 16, REL = 0.52, BURN = 1.62, POP = 1.84, SMOKE = hex("#5d5468");
function sphere(p, C, r, t, heat) {
if (r < 0.6) return;
const E = r + 12 * heat + 2;
p.shade(-E, Y - E, E, Y + E, (x, y, out) => {
const dx = x, dy = y - Y, d = Math.sqrt(dx * dx + dy * dy);
if (d > E) return;
if (d < r - 0.5) {
const e = r - d, ang = Math.atan2(dy, dx);
if (e < 1.4 && Math.cos(ang - 0.8) > 0.55) return C[2];
if (r > 8 && (dx + r * 0.45) ** 2 + (dy + r * 0.45) ** 2 < 1.6) return C[3];
return C[0];
}
const e = d - (r - 0.5);
if (e < 1) {
out.c = Math.sin(Math.atan2(dy, dx) * 7 + t * 9) > -0.6 ? WHITE : C[7];
out.k = 0.4;
return;
}
const ang = Math.atan2(dy + e * 0.6, dx), top = Math.max(0, -Math.sin(ang));
const a1 = ang - t * 0.9, a2 = ang + t * 1.7;
const i1 = Math.round((a1 * 9) / TAU), i2 = Math.round((a2 * 15) / TAU);
const T1 = Math.pow(0.5 + 0.5 * Math.cos(a1 * 9), 3) * (0.55 + 0.45 * noise(t * 7 + i1 * 3.7, 1));
const T2 = Math.pow(0.5 + 0.5 * Math.cos(a2 * 15), 4) * (0.5 + 0.5 * noise(t * 11 + i2 * 5.1, 2));
const h = heat * (0.3 + 0.95 * top) * (1.5 + 12 * Math.max(0, T1) + 6 * Math.max(0, T2));
if (e > h + 1) return;
const u = (e - 1) / h;
out.c = u < 0.18 ? WHITE : u < 0.4 ? C[7] : u < 0.62 ? C[6] : u < 0.84 ? C[5] : C[4];
out.a = u < 0.8 ? 1 : (1 - u) * 5;
if (u < 0.6 && ((Math.floor(x) + Math.floor(y)) & 1) === 0) out.k = 0.25 * (1 - u);
});
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), floor = () => 0;
const ps = new Particles({ rng: R, ground: floor, sparks: [WHITE, C[7], C[6], C[5]] });
const embers = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]] });
const puffs = new Puffs({
rng: R,
flame: [WHITE, C[7], C[6], C[5], C[5], C[4], C[4], C[3], C[2]],
soot: [mix(mix(C[3], C[1], 0.3), SMOKE, 0.45), mix(C[1], SMOKE, 0.3)],
cap: mix(mix(C[4], C[2], 0.5), SMOKE, 0.4),
rim: [C[6], C[5], C[4]],
floor,
});
const bits = new Bits({ ground: floor }), lights = [], rings = [];
let t = 0, released = false, collapsing = false, popped = false, acc = 0, dustAcc = 0, flick = 1;
const coreR = (tt) => (tt < REL - 0.07 ? 1.5 + 5 * ease.inQuad(tt / REL) : 1);
const sphereR = (tt) => {
if (tt < REL) return 0;
if (tt < BURN) return RS * ease.outBack(clamp((tt - REL) / 0.14), 2.4) * (1 + 0.06 * smooth(REL + 0.3, BURN, tt) + 0.02 * Math.sin(tt * 11));
if (tt < POP) return RS * 1.08 * (1 - ease.inQuad((tt - BURN) / (POP - BURN)));
return 0;
};
const starL = (tt) => (tt < REL || tt > REL + 0.26 ? 0 : 60 * (1 - ease.inQuad(clamp((tt - REL - 0.05) / 0.21))));
const starRot = (tt) => 0.32 + (tt - REL) * 2.2;
const burning = (tt) => (tt < REL ? clamp(tt / REL) * 0.7 : tt < BURN ? 1 : tt < POP ? 1.2 : Math.max(0, 1 - (tt - POP) / 0.35));
const light = (x, y, r, c, k, life) => lights.push({ x, y, r, c, k, life, max: life });
const rim = (a, r) => [Math.cos(a) * r, Y + Math.sin(a) * r];
function release() {
light(0, Y, 100, C[4], 1.25, 0.85);
light(0, Y, 86, mix(C[6], WHITE, 0.5), 1.3, 0.22);
rings.push({ r0: RS, r1: 104, life: 0.46, max: 0.46, th: 3.6, hot: true, delay: 0 });
rings.push({ r0: RS * 0.8, r1: 62, life: 0.3, max: 0.3, th: 1.6, hot: true, delay: 0.02 });
rings.push({ r0: RS, r1: 124, life: 0.62, max: 0.62, th: 1.2, hot: false, delay: 0.07 });
for (let i = 0; i < 34; i++) {
const big = i < 20, a = R.range(0, TAU), [x, y] = rim(a, RS * 0.7), sp = big ? R.range(80, 170) : R.range(130, 220);
bits.add({ kind: B.SHARD, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - R.range(40, 110), g: 0.75, drag: big ? 1.3 : 1.7, bounce: 0.35, life: R.range(1.6, 2.6), a: R.range(0, TAU), va: R.range(-16, 16), s: big ? R.range(6, 11) : R.range(3, 4.5) });
}
for (let i = 0; i < 84; i++) {
const a = R.range(0, TAU), [x, y] = rim(a, RS * 0.8), sp = R.range(120, 235);
ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 50, R.range(0.2, 0.7));
}
for (let i = 0; i < 28; i++) {
const a = R.range(0, TAU), [x, y] = rim(a, RS * 0.9), sp = R.range(30, 130);
embers.spawn(P.EMBER, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(1.3, 2.5));
}
for (let i = 0; i < 24; i++) {
const a = R.range(0, TAU), [x, y] = rim(a, RS * 0.9), sp = R.range(15, 70);
puffs.spawn(PK.SOOT, x, y, Math.cos(a) * sp, Math.sin(a) * sp * 0.8 - 14, R.range(2, 2.8), R.range(7, 12), R.range(0.02, 0.3));
}
for (let i = 0; i < 12; i++) {
const s = i % 2 ? 1 : -1;
puffs.spawn(PK.SOOT, s * R.range(10, 40), -R.range(2, 5), s * R.range(50, 120), -R.range(0, 10), R.range(1.6, 2.4), R.range(5, 9), R.range(0.08, 0.2));
}
for (let i = 0; i < 10; i++) {
const a = -Math.PI / 2 + R.range(-1.6, 1.6), [x, y] = rim(a, RS), sp = R.range(30, 80);
puffs.spawn(PK.FLAME, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, R.range(0.3, 0.6), R.range(2, 3.6), 0, R.chance(0.5));
}
ps.list.length = 0;
puffs.list = puffs.list.filter((q) => q.delay > 0);
}
function pop() {
light(0, Y, 56, WHITE, 0.9, 0.18);
light(0, Y, 120, C[5], 0.8, 0.5);
rings.push({ r0: 2, r1: 40, life: 0.28, max: 0.28, th: 2, hot: true, delay: 0 });
for (let i = 0; i < 26; i++) {
const a = R.range(0, TAU), sp = R.range(120, 250);
ps.spawn(P.SPARK, 0, Y, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.2, 0.6));
}
for (let i = 0; i < 14; i++) {
const a = R.range(0, TAU), sp = R.range(20, 90);
embers.spawn(P.EMBER, 0, Y, Math.cos(a) * sp, Math.sin(a) * sp - 30, R.range(0.9, 1.6));
}
for (let i = 0; i < 10; i++) {
const a = R.range(0, TAU), sp = R.range(20, 70);
puffs.spawn(PK.SOOT, Math.cos(a) * 3, Y + Math.sin(a) * 3, Math.cos(a) * sp, Math.sin(a) * sp - 15, R.range(1.1, 1.7), R.range(3, 6), R.range(0, 0.08));
}
for (const q of [...embers.list, ...puffs.list]) {
const dx = q.x, dy = q.y - Y, d = Math.hypot(dx, dy) || 1, f = 90 * Math.max(0, 1 - d / 70);
q.vx += (dx / d) * f;
q.vy += (dy / d) * f - f * 0.3;
}
for (let i = 0; i < 12; i++)
puffs.spawn(PK.SOOT, R.range(-6, 6), Y + R.range(-4, 6), R.range(-10, 10), -R.range(20, 55), R.range(1.3, 1.8), R.range(7, 12), R.range(0.02, 0.2));
}
return {
update(dt) {
t += dt;
flick = 0.88 + 0.12 * Math.sin(t * 37) * Math.sin(t * 23);
if (t < REL - 0.06) {
const k = t / REL;
for (acc += dt * (90 + 150 * k); acc > 1; acc--) {
const a = R.range(0, TAU), D = R.range(36, 84), x = Math.cos(a) * D, y = Math.min(-3, Y + Math.sin(a) * D), vt = R.range(50, 110), vi = R.range(10, 40);
ps.spawn(P.MOTE, x, y, -Math.sin(a) * vt - Math.cos(a) * vi, Math.cos(a) * vt - Math.sin(a) * vi, 0.9, R.pick([WHITE, C[6], C[6], C[5]]), R.range(0.7, 1.2));
}
if (R.chance(0.75)) {
const a = R.range(0, TAU), D = R.range(28, 70), T = R.range(0.18, 0.28), v = (D * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, Math.cos(a) * D, Y + Math.sin(a) * D, -Math.cos(a) * v, -Math.sin(a) * v, T, R.chance(0.5) ? C[7] : C[6]);
}
if (t < REL - 0.2 && R.chance(0.16)) {
const a = R.range(0, TAU), D = R.range(34, 60);
puffs.spawn(PK.SOOT, Math.cos(a) * D, Y + Math.sin(a) * D, -Math.sin(a) * 40, Math.cos(a) * 40, R.range(0.6, 0.9), R.range(3, 6));
}
attract(ps.list, 0, Y, 2.2e6 * (0.3 + k), 110, 0.55, 2.5, dt, (q) => (q.k === P.MOTE ? 1 : 0), 420);
attract(puffs.list, 0, Y, 1.2e6 * (0.3 + k), 90, 0.7, 4, dt, () => 1, 160);
}
if (t >= REL && !released) {
released = true;
release();
}
if (released && t < BURN) {
const sr = sphereR(t);
for (acc += dt * 34; acc > 1; acc--) {
const a = -Math.PI / 2 + R.gauss() * 1.1, [x, y] = rim(a, sr + 1), sp = R.range(10, 35);
puffs.spawn(PK.FLAME, x, y, Math.cos(a) * sp, Math.sin(a) * sp - R.range(10, 30), R.range(0.25, 0.45), R.range(1.2, 2.2), 0, R.chance(0.2));
}
if (R.chance(dt * 10)) {
const a = -Math.PI / 2 + R.range(-1.4, 1.4), [x, y] = rim(a, sr * 0.9);
puffs.spawn(PK.SOOT, x, y, Math.cos(a) * 20, -R.range(15, 35), R.range(1.2, 1.7), R.range(5, 9));
}
if (R.chance(dt * 8)) {
const a = R.range(0, TAU), [x, y] = rim(a, sr), sp = R.range(110, 200);
ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.2, 0.5));
}
if (R.chance(dt * 7)) {
const a = -Math.PI / 2 + R.range(-1.2, 1.2), [x, y] = rim(a, sr);
embers.spawn(P.EMBER, x, y, Math.cos(a) * 30, -R.range(20, 50), R.range(0.9, 1.6));
}
}
if (t >= BURN && !collapsing) {
collapsing = true;
for (let i = 0; i < 14; i++) {
const a = R.range(0, TAU), D = R.range(26, 48), T = R.range(0.14, 0.2), v = (D * 3) / (Math.exp(3 * T) - 1);
ps.spawn(P.STREAK, Math.cos(a) * D, Y + Math.sin(a) * D, -Math.cos(a) * v, -Math.sin(a) * v, T, R.chance(0.5) ? WHITE : C[6]);
}
}
if (collapsing && !popped) {
attract(puffs.list, 0, Y, 1.4e6, 64, 0.6, 3, dt, (q) => (q.k === PK.FLAME ? 1 : 0.35), 200);
}
if (t >= POP && !popped) {
popped = true;
pop();
}
for (const r of rings) {
if (r.delay > 0 || !r.hot || r.th < 3) continue;
const rr = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(r.life / r.max, 3)), rf = rr > -Y ? Math.sqrt(rr * rr - Y * Y) : 0;
if (rf > 0)
for (dustAcc += dt * 60; dustAcc > 1; dustAcc--) {
const s = R.sign();
ps.spawn(P.DUST, s * rf + R.range(-2, 2), -R.range(1, 3), s * R.range(20, 50), -R.range(4, 14), R.range(0.4, 0.8), mix(C[2], C[3], R.next()), R.range(1.5, 3));
}
}
for (const a of [lights, rings])
for (let i = a.length - 1; i >= 0; i--) {
const q = a[i];
if (q.delay > 0) q.delay -= dt;
else if ((q.life -= dt) <= 0) a.splice(i, 1);
}
bits.update(dt);
for (const b of bits.list) {
if (b.rest && !b.flat) {
b.flat = true;
b.a = Math.round(b.a / Math.PI) * Math.PI + R.range(-0.2, 0.2);
b.y = -1;
}
if (b.life < 0.45 && !b.wisp) {
b.wisp = true;
puffs.spawn(PK.SOOT, b.x, b.y - 1, R.range(-4, 4), -R.range(8, 16), R.range(0.6, 0.9), R.range(1.4, 2.4));
}
}
puffs.update(dt);
ps.update(dt);
embers.update(dt);
},
drawBack(p) {
const k = burning(t);
for (const r of rings) floorRing(p, C, r, true);
puffs.draw(p, PK.SOOT, { x: 0, y: Y, k: k * flick, reach: 84 });
ps.draw(p, "back");
if (k > 0) p.glow(0, -3, 74, C[4], 0.24 * Math.min(1, k) * flick);
},
draw(p) {
const sr = sphereR(t), k = burning(t), L = starL(t);
for (const r of rings) floorRing(p, C, r, false);
let cr = 0;
if (t < REL) {
const q = t / REL, ring = 3 + 74 * (1 - ease.inQuad(q));
const beat = 1 + 0.3 * Math.exp(-((t - REL * 0.5) ** 2) / 0.0015) + 0.4 * Math.exp(-((t - REL * 0.8) ** 2) / 0.0015);
cr = coreR(t) * beat;
ringFast(p, 0, Y, ring, 1, q > 0.7 ? C[6] : C[5], 0.2 + 0.7 * q);
if (t > REL - 0.07) p.circle(0, Y, 1.6, WHITE);
else sphere(p, C, cr, t, 0.3 + 0.3 * q);
halo(p, 0, Y, cr, cr + 14 + 30 * q, C[5], (0.45 + 0.7 * q) * beat);
p.glow(0, Y, 60 + 30 * q, C[4], 0.12 + 0.3 * q);
}
const fu = (t - REL) / 0.12;
if (fu >= 0 && fu < 1) {
const r = 36 * (1 - 0.3 * fu);
p.circle(0, Y, r + 1.5, C[5], 1.2 - fu);
p.circle(0, Y, r, fu < 0.35 ? WHITE : C[6], 1.1 - fu);
if (fu < 0.6) p.circle(0, Y, r * 0.62, WHITE);
}
for (const r of rings) {
if (r.delay > 0) continue;
const q = r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - q * q * q), th = Math.max(1, r.th * q + 0.4);
ringFast(p, 0, Y, rr, th, (v) => (r.hot ? (v > 0.6 ? WHITE : v > 0.3 ? C[6] : C[5]) : v > 0.5 ? C[5] : C[4]), (v, g) => (Y + Math.sin(g) * rr > 0.5 ? 0 : Math.min(1, q * 1.6)));
if (r.hot) ringLight(p, 0, Y, rr, 4, C[5], 0.4 * q, (x, y) => y < 0.5);
}
sphere(p, C, sr, t, t < BURN ? 1 : 1 + 0.5 * clamp((t - BURN) / (POP - BURN)));
const star = L > 0 ? blackStar(Y, L, starRot(t), 0.5, 0.4) : null;
if (star) {
const age = t - REL, fr = age < 0.12 ? 36 * (1 - 0.3 * (age / 0.12)) + 1.5 : 0, cut = Math.max(fr, sr);
star.draw(p, C[0], age < 0.1 ? C[5] : C[4], (x, y) => x * x + (y - Y) ** 2 < cut * cut);
}
puffs.draw(p, PK.FLAME);
for (const b of bits.list) shard(p, b, C, 0, Y, Math.min(1, k) * 0.9);
ps.draw(p, "front");
embers.draw(p, "front");
const pu = (t - POP) / 0.2;
if (pu >= 0 && pu < 1) sparkle(p, 0, Y, 12 * (1 - pu), C[6], C[5], 0.7 * (1 - pu));
for (const l of lights) {
const q = l.life / l.max;
p.glow(l.x, l.y, l.r * (0.55 + 0.45 * q), l.c, l.k * q * q);
}
if (sr > 1) {
halo(p, 0, Y, sr - 0.5, sr + 16, C[6], 0.5 * flick * Math.min(1, k));
p.glow(0, Y, sr + 54, C[4], 0.5 * flick * Math.min(1, k));
}
const B0 = Math.max(sr, cr) + 1;
if (B0 > 2) unlight(p, -B0, Y - B0, B0, Y + B0, (x, y) => x * x + (y - Y) ** 2 < (Math.max(sr, cr) - 0.5) ** 2);
if (star) star.unlight(p);
},
};
}
function floorRing(p, C, r, back) {
if (r.delay > 0 || !r.hot || r.th < 3) return;
const q = r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - q * q * q);
if (rr <= -Y) return;
const rf = Math.sqrt(rr * rr - Y * Y);
band(p, 0, 0.5, rf, 0.16, Math.max(1, 3 * q), Math.min(1, q * 1.5), [C[3], C[4], C[5], C[6]], (g) => (Math.sin(g) < 0) === back);
if (!back) for (const s of [-1, 1]) p.glow(s * rf, -2, 16, C[5], 0.4 * q);
}
return {meta,create};
})();
FX["nature/acid-splash"]=(function(){
const {Particles,Lights,P,Rng,fit,sparkle,clamp,smooth,ease,noise,rand,TAU,WHITE,mix,hex}=CORE;
const {Drops}=_lib_nature__lib_js;
const meta = {
name: "Acid splash",
desc: "A gob of acid bursts into a crown and spatters; it eats a glowing, smoking pit into the floor and boils down into it, spitting bright beads, pale steam curling off.",
tags: ["nature", "acid", "poison", "splash", "liquid", "ground", "one-shot"],
size: [184, 116],
origin: [92, 100],
duration: 2.8,
loop: false,
fps: 30,
bg: "ground",
options: { palette: ["#0e140a", "#1c3010", "#2c5214", "#457e18", "#6aae1c", "#a0dc2a", "#dcff6a", "#f8ffd0"], seed: 6 },
};
const HIT = 0.3, Y0 = -62, V0 = 60, SPREAD = 0.4, DRY = 0.7, GONE = 2.2, W = 30, PIT = 5;
function wisp(p, q, t, col) {
const age = t - q.t0, u = age / q.life;
if (u < 0 || u >= 1) return;
const head = q.rise * age, tail = Math.max(0, head - q.len), fade = smooth(0, 0.15, u) * (1 - smooth(0.4, 1, u));
for (let h = tail; h <= head; h += 0.5) {
const s = (h - tail) / Math.max(1, head - tail), x = q.x + q.amp * Math.sin(h * q.k + q.ph) * (0.2 + s) + q.drift * age;
p.blend(x, q.y - h, col, fade * Math.sin(Math.PI * s) * 0.42);
}
}
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), floor = () => 0;
const SCORCH = mix(C[0], hex("#140f0c"), 0.6), BURNT = mix(C[1], hex("#2a1a10"), 0.6), STEAM = mix(C[7], hex("#e8ece6"), 0.75);
const ps = new Particles({ rng: R, ground: floor, sparks: [C[7], C[6], C[5], C[4]] });
const drops = new Drops(floor), lights = new Lights(), stains = [], wisps = [], pops = [];
const spikes = Array.from({ length: 13 }, (_, i) => ({ a: (i / 13) * TAU + R.range(-0.18, 0.18), h: R.range(4, 10), r: R.range(0.85, 1.12), shed: false }));
const rag = Array.from({ length: 80 }, (_, i) => rand(i, o.seed, 5) - 0.5);
let t = 0, hit = false;
const pw = () => W * ease.outCubic(clamp((t - HIT) / SPREAD)) * 1.02;
const pitD = () => PIT * ease.outCubic(clamp((t - HIT) / 1.1));
const depth = (x) => {
const w = pw(), d = Math.abs(x) / Math.max(1, w);
return d >= 1 ? -1 : pitD() * Math.sqrt(1 - d * d) + rag[(Math.round(x) + 200) % 80] * 0.9;
};
const level = () => (t < HIT ? 0 : -1.6 + (PIT + 1.6) * ease.inQuad(smooth(DRY, GONE, t)));
const width = () => {
const L = level(), w = pw();
return L <= 0 ? w : w * Math.sqrt(Math.max(0, 1 - (L / Math.max(0.1, pitD())) ** 2));
};
const heat = () => smooth(HIT, HIT + 0.3, t) * (1 - smooth(GONE - 0.3, GONE + 0.25, t));
const gobY = () => Y0 + V0 * t + 0.5 * 950 * t * t;
const crownR = () => 4 + 11 * ease.outCubic(clamp((t - HIT) / 0.16));
const crownH = () => 5 * Math.sin(Math.PI * clamp((t - HIT) / 0.26));
const spikeK = () => {
const u = clamp((t - HIT - 0.015) / 0.26);
return Math.sin(Math.PI * Math.pow(u, 0.6));
};
const tipOf = (s) => {
const r = crownR() * s.r, h = crownH(), sn = Math.sin(s.a), sh = s.h * spikeK();
const bx = Math.cos(s.a) * r, by = sn * r * 0.3 - h * (0.75 + 0.25 * Math.abs(sn));
return [bx, by, bx + Math.cos(s.a) * sh * 0.55, by - sh];
};
const steam = (x, y, big) => wisps.push({ x, y, t0: t, life: Math.min(R.range(0.5, 0.9) * (big ? 1.3 : 1), meta.duration - 0.05 - t), rise: R.range(22, 32), len: R.range(5, 10) * (big ? 1.4 : 1), amp: R.range(1, 2.5), k: R.range(0.35, 0.6), ph: R.range(0, TAU), drift: R.range(-4, 4) });
const crown = (p, back) => {
if (t < HIT || t > HIT + 0.27) return;
const r = crownR(), h = crownH(), ry = r * 0.3;
for (let x = Math.floor(-r); x <= Math.ceil(r); x++) {
const c = (x + 0.5) / r;
if (Math.abs(c) > 1) continue;
const e = Math.sqrt(1 - c * c), yb = (back ? -ry : ry) * e, hh = h * (0.75 + 0.25 * e);
for (let y = Math.floor(yb - hh); y <= Math.round(yb); y++) {
const rim = y === Math.floor(yb - hh);
if (rim) p.px(x, y, back ? C[5] : c < 0.1 ? C[7] : C[6]);
else p.blend(x, y, C[(c < -0.25 ? 5 : c > 0.45 ? 3 : 4) - (back ? 1 : 0)], back ? 0.55 : 0.7);
}
}
for (const s of spikes) {
if (Math.sin(s.a) < 0 !== back) continue;
const [bx, by, tx, ty] = tipOf(s);
p.line(bx, by, tx, ty, back ? C[4] : C[6]);
p.line(bx + 1, by, (bx + tx) / 2 + 0.5, (by + ty) / 2, back ? C[3] : C[5]);
if (!s.shed) p.px(tx, ty - 1, back ? C[5] : C[7]), p.px(tx + 1, ty - 1, C[5]);
}
};
return {
update(dt) {
t += dt;
const f = Math.min(1, dt * 120), w = width();
if (!hit && t >= HIT) {
hit = true;
lights.add(0, -4, 28, WHITE, 0.6, 0.08);
lights.add(0, -10, 56, C[5], 0.5, 0.6);
for (let i = 0; i < 26; i++) {
const a = -Math.PI / 2 + R.range(-1.35, 1.35), sp = R.range(60, 250);
drops.add(R.range(-3, 3), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.chance(0.3) ? 2 : 1);
}
for (let i = 0; i < 10; i++) {
const a = -Math.PI / 2 + R.range(-1.2, 1.2), sp = R.range(120, 260);
ps.spawn(P.SPARK, 0, -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.12, 0.3));
}
for (let i = 0; i < 5; i++) steam(R.range(-10, 10), -R.range(2, 6), true);
}
if (hit)
for (const s of spikes)
if (!s.shed && t > HIT + 0.09) {
s.shed = true;
const [, , tx, ty] = tipOf(s);
drops.add(tx, ty - 1, Math.cos(s.a) * R.range(30, 80), -R.range(50, 130), R.chance(0.4) ? 2 : 1);
}
drops.update(dt, (d) => {
if (Math.abs(d.x) > pw()) stains.push({ x: d.x, t0: t, w: d.s * 0.8 + R.range(0.3, 1.2) });
if (t < GONE) steam(d.x, -1, false);
});
const lv = level(), w2 = width();
if (t > HIT + 0.15 && t < GONE && w2 > 2) {
if (R.chance(0.3 * f)) {
const x = R.range(-0.85, 0.85) * w2, y = Math.min(lv, depth(x)) - 1;
pops.push({ x, y, t0: t });
for (let j = 0; j < R.int(1, 3); j++) drops.add(x, Math.min(y - 1, -1), R.range(-40, 40), -R.range(50, 110), 1);
}
if (R.chance(0.14 * f)) steam(R.range(-0.9, 0.9) * w2, Math.min(lv, 0) - 1, R.chance(0.25));
}
if (t > GONE - 0.2 && t < meta.duration - 0.5 && R.chance(0.08 * f)) steam(R.range(-0.7, 0.7) * pw(), 0, false);
for (let i = pops.length - 1; i >= 0; i--) if (t - pops[i].t0 > 0.1) pops.splice(i, 1);
for (let i = wisps.length - 1; i >= 0; i--) if (t - wisps[i].t0 > wisps[i].life) wisps.splice(i, 1);
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
const fade = 1 - smooth(meta.duration - 0.6, meta.duration - 0.08, t), hk = heat(), w = pw(), lv = level();
for (const s of stains) {
const age = t - s.t0, k = 1 - smooth(1, 1.8, age), c = age < 0.15 ? C[7] : age < 0.5 ? C[6] : age < 0.9 ? C[4] : BURNT;
for (let x = Math.floor(s.x - s.w); x <= Math.ceil(s.x + s.w); x++) p.dot(x, 0, Math.abs(x - s.x) < s.w * 0.5 ? SCORCH : c, k * fade);
if (age < 0.5) p.glow(s.x, -1, 5, C[5], 0.3 * (1 - age / 0.5));
}
crown(p, true);
if (t > HIT && w > 1) {
for (let x = Math.floor(-w) - 1; x <= Math.ceil(w) + 1; x++) {
const dp = depth(x + 0.5);
if (dp < 0) continue;
const bottom = Math.max(0, Math.round(dp)), edge = Math.abs(x + 0.5) / w > 0.88;
for (let y = 0; y <= bottom; y++) p.dot(x, y, y === bottom ? (hk > 0.5 ? C[6] : hk > 0.15 ? C[4] : BURNT) : SCORCH, fade);
p.dot(x, bottom + 1, hk > 0.5 ? C[5] : hk > 0.15 ? C[3] : SCORCH, fade * 0.8);
if (edge) p.dot(x, -1, hk > 0.4 ? C[7] : hk > 0.1 ? C[5] : BURNT, fade);
}
for (const sd of [-1, 1]) p.glow(sd * w, -1, 8, C[6], 0.45 * hk);
if (t < GONE)
for (let x = Math.floor(-w); x <= Math.ceil(w); x++) {
const dp = depth(x + 0.5);
if (dp < 0) continue;
const d = Math.abs(x + 0.5) / w, dome = lv < 0 ? Math.round(lv * Math.sqrt(Math.max(0, 1 - d * d))) : Math.round(lv), bottom = Math.round(dp);
if (dome > bottom) continue;
const n = noise(x * 0.25 - t * 2.4, 3) + noise(x * 0.1 + t * 1.4, 5) * 0.6;
for (let y = dome; y <= bottom; y++) p.px(x, y, y === dome ? (n > 0.7 ? C[7] : C[6]) : y === dome + 1 ? (n > 0.2 ? C[5] : C[4]) : y >= bottom ? C[3] : C[4]);
}
p.glow(0, -6, w * 1.4 + 10, C[4], 0.3 * hk * (0.85 + 0.15 * Math.sin(t * 9)));
p.glow(0, 1, w * 0.9, C[6], 0.2 * hk);
}
ps.draw(p, "back");
},
draw(p) {
if (t < HIT) {
const y = gobY(), v = V0 + 950 * t, st = 1 + v * 0.0022, rx = 2.6 / Math.sqrt(st), ry = 2.8 * st;
p.shade(-rx - 1, y - ry - 4, rx + 1, y + ry + 1, (x, yy, out) => {
const dx = x / rx, dy = (yy - y) / ry, tail = dy < 0 && Math.abs(x) < rx * (1 + dy * 0.9) + 0.4 && dy > -1.7;
const d = dx * dx + dy * dy;
if (d > 1.25 && !tail) return;
out.c = d > 1 && !tail ? C[2] : dx < -0.2 && dy < -0.1 ? C[7] : dy > 0.45 ? C[4] : C[5];
});
p.px(-1, y - ry * 0.3, WHITE);
for (let i = 1; i <= 3; i++) p.dot(0, y - ry - 2 - i * 4, C[5], 1 - i * 0.25);
p.glow(0, y, 10, C[5], 0.45);
}
crown(p, false);
const e = t - HIT;
if (e >= 0 && e < 0.07) {
const k = 1 - e / 0.07;
p.ellipse(0, -2, 6 + 6 * (1 - k), 2.5, k > 0.5 ? WHITE : C[7]);
sparkle(p, 0, -4, 8 * k, C[7], C[6], 0.6);
}
for (const q of pops) {
const k = (t - q.t0) / 0.1;
p.px(q.x, q.y, WHITE);
for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) p.dot(q.x + dx * (1 + k * 2), q.y + dy * (1 + k * 2), C[7], 1 - k);
p.glow(q.x, q.y, 4, C[6], 0.4 * (1 - k));
}
for (const q of wisps) wisp(p, q, t, STEAM);
drops.draw(p, C);
ps.draw(p, "front");
lights.draw(p);
},
};
}
return {meta,create};
})();
FX["arcane/blink-out"]=(function(){
const {Particles,Lights,P,Rng,PAL,fit,band,flare,sparkle,clamp,ease,rand,TAU,WHITE,READY}=CORE;
const {shades,squeezed}=_lib_arcane__lib_js;
const OUT = 0.32, SQUEEZE = 0.12, COLLAPSE = 0.08, POP = OUT + SQUEEZE + COLLAPSE;
const meta = {
name: "Blink out",
desc: "The caster crackles with gathering light, flashes white, squeezes into a line of light that collapses and pops away in sparks.",
tags: ["arcane", "blink", "teleport", "vanish", "movement", "magic", "one-shot"],
size: [136, 96],
origin: [68, 80],
duration: 1.6,
loop: false,
fps: 30,
bg: "ground",
actor: 2,
options: { palette: PAL.arcane, seed: 11 },
};
const IN = { turn: 1, crouch: 4, fx: -2, fy: -25, bx: 2, by: -25, armsFront: true, ffx: 0, fbx: 2 };
const act = {
onBody: true,
poses: [
[-0.36, READY],
[-0.1, IN],
[0.2, { ...IN, crouch: 5 }],
[0.32, { ...IN, crouch: 0 }, "snap"],
[1.6, { ...IN, crouch: 0 }],
],
};
/** The stand-in character is hidden from the flash on: the effect draws it from then. */
const actorAlpha = (t) => (t < OUT ? 1 : 0);
function create(o) {
const C = fit(o.palette, 8), R = new Rng(o.seed), A = o.actor, sh = shades(A);
const ps = new Particles({ rng: R, ground: () => 0, sparks: [WHITE, C[6], C[5], C[4]] }), lights = new Lights();
const mx = A.x + A.w / 2, my = A.y + A.h * 0.55, COLS = [WHITE, C[6], C[6], C[5], C[4]];
const inside = (x, y) => x >= 0 && y >= 0 && x < A.w && y < A.h && A.mask.data[y * A.w + x];
let t = 0, out = false, popped = false;
return {
update(dt) {
t += dt;
if (t < OUT - 0.04 && R.chance(0.7)) {
const a = R.range(0, TAU), D = R.range(22, 44), T = R.range(0.12, 0.18), v = (D * 3) / (Math.exp(3 * T) - 1);
const x = mx + Math.cos(a) * D, y = Math.min(-2, my + Math.sin(a) * D), l = Math.hypot(x - mx, y - my) || 1;
ps.spawn(P.STREAK, x, y, ((mx - x) / l) * v, ((my - y) / l) * v, T, R.chance(0.5) ? C[6] : C[5]);
}
if (!out && t >= OUT) {
out = true;
lights.add(mx, my - 6, 54, C[5], 0.9, 0.3);
lights.add(mx, my, 26, WHITE, 0.8, 0.1);
}
if (!popped && t >= POP) {
popped = true;
lights.add(mx, my - 6, 58, C[5], 0.9, 0.35);
lights.add(mx, my, 24, WHITE, 0.9, 0.08);
for (let i = 0; i < 110; i++) {
const y = A.y + R.range(2, A.h - 2), s = R.sign();
ps.spawn(P.EMBER, mx + R.range(-1, 1), y, s * R.range(25, 105), R.range(-70, 10), R.range(0.5, 0.95), R.pick(COLS), R.chance(0.3) ? 2 : 1);
}
for (let i = 0; i < 18; i++) {
const a = R.range(0, TAU), sp = R.range(80, 240);
ps.spawn(P.SPARK, mx, my, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.2, 0.5));
}
for (let i = 0; i < 14; i++) {
const a = R.range(0, TAU), sp = R.range(20, 110);
ps.spawn(i % 2 ? P.STAR : P.MOTE, mx, my, Math.cos(a) * sp, Math.sin(a) * sp * 0.8 - 20, R.range(0.4, 0.9), R.pick([WHITE, C[6], C[5]]), R.range(0.8, 1.8));
}
}
ps.update(dt);
lights.update(dt);
},
drawBack(p) {
if (t > POP && t < POP + 0.6) {
const k = 0.5 * (1 - (t - POP) / 0.6);
for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (sh[y * A.w + x]) p.blend(A.x + x, A.y + y, sh[y * A.w + x] === 1 ? C[3] : C[4], k);
}
const k = (t - POP) / 0.5;
if (k >= 0 && k < 1) band(p, 0, 0, 4 + 30 * ease.outCubic(k), 0.2, Math.max(1, 3 * (1 - k)), 1.15 - k, [C[3], C[5], C[6], WHITE], (g) => Math.sin(g) < 0, k < 0.25);
if (t < POP + 0.3) p.glow(0, -1, 26, C[5], 0.3 * (t < OUT ? t / OUT : 1 - clamp((t - POP) / 0.3)));
},
draw(p) {
const f = Math.floor(t * 30);
if (t < OUT) {
const k = t / OUT;
for (let y = 0; y < A.h; y++)
for (let x = 0; x < A.w; x++) {
if (inside(x, y)) {
p.light(A.x + x, A.y + y, C[6], k * k * (sh[y * A.w + x] === 1 ? 0.3 : 0.75));
} else if ((inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) && rand(x, y, f) < 0.25 + 0.65 * k)
p.px(A.x + x, A.y + y, k > 0.6 && rand(x, y, 7) < 0.5 ? WHITE : C[6]);
}
p.glow(mx, my, 30, C[5], 0.5 * k);
} else if (t < OUT + 0.05) {
squeezed(p, A, sh, 1, WHITE, C[6]);
p.glow(mx, my, 40, C[5], 0.8);
} else if (t < OUT + SQUEEZE) {
const q = ease.inCubic((t - OUT - 0.05) / (SQUEEZE - 0.05));
squeezed(p, A, sh, 1 - q, WHITE, C[6]);
p.glow(mx, my, 34, C[5], 0.8);
} else if (t < POP) {
const q = (t - OUT - SQUEEZE) / COLLAPSE, hh = (A.h / 2 + 2) * (1 - ease.inQuad(q));
for (let y = -hh - 3; y <= hh + 3; y++) p.dot(mx, my + y, Math.abs(y) < hh ? WHITE : C[6], Math.abs(y) < hh ? 1 : 0.7);
if (hh > 4) for (let y = -hh * 0.7; y <= hh * 0.7; y++) (p.dot(mx - 1, my + y, C[5], 0.6), p.dot(mx + 1, my + y, C[5], 0.6));
p.glow(mx, my, 30, C[5], 0.9);
p.glow(mx, my, 8, WHITE, 0.5);
}
if (t >= POP && t < POP + 0.22) {
const q = (t - POP) / 0.22;
flare(p, mx, my, 22 * Math.pow(1 - q, 1.5) + 2, 1 - q, C);
if (q < 0.3) p.circle(mx, my, 4 * (1 - q / 0.3) + 1, WHITE);
}
const k = (t - POP) / 0.5;
if (k >= 0 && k < 1) band(p, 0, 0, 4 + 30 * ease.outCubic(k), 0.2, Math.max(1, 3 * (1 - k)), 1.15 - k, [C[3], C[5], C[6], WHITE], (g) => Math.sin(g) >= 0, k < 0.25);
if (t > POP && t < POP + 0.3) sparkle(p, mx, my - 1, 3, C[6], C[5], 0.3 * (1 - (t - POP) / 0.3));
ps.draw(p);
lights.draw(p);
},
};
}
return {meta,create};
})();

G.PIXELFX={createFrame:CORE.createFrame,clearFrame:CORE.clearFrame,createFx:CORE.createFx,composite:CORE.composite,FX,FX_IDS:Object.keys(FX)};
})(typeof window!=="undefined"?window:globalThis);
