(() => {
  'use strict';

  const W = 480;
  const H = 270;
  const N = W * H;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function sstep(e0, e1, x) {
    let t = (x - e0) / (e1 - e0);
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  }

  function smoothNoiseGrid(rng, w, h, cellx, celly) {
    const gw = Math.floor(w / cellx) + 3;
    const gh = Math.floor(h / celly) + 3;
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = rng();
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const gy = y / celly;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const row0 = y0 * gw;
      const row1 = (y0 + 1) * gw;
      const outRow = y * w;
      for (let x = 0; x < w; x++) {
        const gx = x / cellx;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const a = g[row0 + x0];
        const b = g[row0 + x0 + 1];
        const c = g[row1 + x0];
        const d = g[row1 + x0 + 1];
        out[outRow + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
      }
    }
    return out;
  }

  function norm01(arr) {
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    const inv = 1 / (mx - mn + 1e-6);
    const out = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i++) out[i] = (arr[i] - mn) * inv;
    return out;
  }

  // Deterministic noise tables matching ocean11.py
  const rng = mulberry32(5);
  const dn1 = smoothNoiseGrid(rng, W, H, 90, 90);
  const dn2 = smoothNoiseGrid(rng, W, H, 45, 45);
  const DEEPN_RAW = new Float32Array(N);
  for (let i = 0; i < N; i++) DEEPN_RAW[i] = dn1[i] * 0.7 + dn2[i] * 0.3;
  const DEEPN = norm01(DEEPN_RAW);

  const CN1 = smoothNoiseGrid(rng, W, H, 20, 20);
  const CN2 = smoothNoiseGrid(rng, W, H, 11, 11);
  const CN3 = smoothNoiseGrid(rng, W, H, 6, 6);
  const REEFN = norm01(smoothNoiseGrid(rng, W, H, 38, 38));
  const GRAIN = new Float32Array(N);
  for (let i = 0; i < N; i++) GRAIN[i] = rng();
  const FOAMN = smoothNoiseGrid(rng, W, H, 3, 3);
  const FOAMN2 = smoothNoiseGrid(rng, W, H, 7, 7);
  const FOAMN3 = smoothNoiseGrid(rng, W, H, 14, 14);

  const sr = mulberry32(77);
  const FLOW1_H = H + 46;
  const FLOW2_H = H + 30;
  const FLOW3_H = H + 12;
  const TONG_H = H + 14;
  const CLUMP1_H = H + 6;
  const CLUMP2_H = H + 4;
  const CURL_H = H + 5;

  const FLOW1 = smoothNoiseGrid(sr, W, FLOW1_H, 5, 46);
  const FLOW2 = smoothNoiseGrid(sr, W, FLOW2_H, 11, 30);
  const FLOW3 = smoothNoiseGrid(sr, W, FLOW3_H, 3, 12);
  const TONG = smoothNoiseGrid(sr, W, TONG_H, 9, 14);
  const SLOWN1 = smoothNoiseGrid(sr, W, H, 34, 34);
  const SLOWN2 = smoothNoiseGrid(sr, W, H, 22, 22);
  const CLUMP1 = smoothNoiseGrid(sr, W, CLUMP1_H, 13, 6);
  const CLUMP2 = smoothNoiseGrid(sr, W, CLUMP2_H, 6, 4);
  const CURL = smoothNoiseGrid(sr, W, CURL_H, 5, 5);

  function blin(n, X, Y) {
    const x0f = Math.floor(X);
    const y0f = Math.floor(Y);
    const fx = X - x0f;
    const fy = Y - y0f;
    const x0 = ((x0f % W) + W) % W;
    const y0 = ((y0f % H) + H) % H;
    const x1 = x0 + 1 < W ? x0 + 1 : 0;
    const y1 = y0 + 1 < H ? y0 + 1 : 0;
    const r0 = y0 * W;
    const r1 = y1 * W;
    return (
      n[r0 + x0] * (1 - fx) * (1 - fy) +
      n[r0 + x1] * fx * (1 - fy) +
      n[r1 + x0] * (1 - fx) * fy +
      n[r1 + x1] * fx * fy
    );
  }

  function sampVal(n, nh, x, y, drift) {
    const mod = nh - 1;
    let yi = Math.floor(y - drift) % mod;
    if (yi < 0) yi += mod;
    return n[yi * W + x];
  }

  // ---------- Pre-bake static base water + seabed (sand shelves, rocks, coral, wrecks) ----------
  const STATIC_BASE = new Float32Array(N * 3);
  const SHALLOW_CAUSTIC = new Float32Array(N);

  function stampRgb(buf, x, y, r, g, b, a) {
    const X = Math.round(x);
    const Y = Math.round(y);
    if (X < 0 || X >= W || Y < 0 || Y >= H) return;
    const o = (Y * W + X) * 3;
    const ia = 1 - a;
    buf[o] = buf[o] * ia + r * a;
    buf[o + 1] = buf[o + 1] * ia + g * a;
    buf[o + 2] = buf[o + 2] * ia + b * a;
  }

  function ellipseRgb(buf, cx, cy, rx, ry, r, g, b, a) {
    const y0 = Math.floor(cy - ry) - 1;
    const y1 = Math.ceil(cy + ry) + 1;
    const x0 = Math.floor(cx - rx) - 1;
    const x1 = Math.ceil(cx + rx) + 1;
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) / ry;
      const dy2 = dy * dy;
      if (dy2 > 1) continue;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        if (dx * dx + dy2 <= 1) stampRgb(buf, x, y, r, g, b, a);
      }
    }
  }

  (function buildStaticSeabed() {
    const stops = [
      [0.0, [62, 184, 190]],
      [0.38, [34, 160, 184]],
      [0.58, [22, 146, 180]],
      [0.78, [9, 96, 152]],
      [1.0, [6, 76, 136]],
    ];
    const depRaw = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      const yf = 0.10 * (y / H);
      const row = y * W;
      for (let x = 0; x < W; x++) {
        depRaw[row + x] = DEEPN[row + x] + yf;
      }
    }
    const dep = norm01(depRaw);

    for (let i = 0; i < N; i++) {
      const d = dep[i];
      let r = 6, g = 76, b = 136;
      for (let s = 0; s < stops.length - 1; s++) {
        const a0 = stops[s][0], a1 = stops[s + 1][0];
        if (d >= a0 && d <= a1) {
          const k = (d - a0) / (a1 - a0);
          const c0 = stops[s][1], c1 = stops[s + 1][1];
          r = c0[0] + (c1[0] - c0[0]) * k;
          g = c0[1] + (c1[1] - c0[1]) * k;
          b = c0[2] + (c1[2] - c0[2]) * k;
          break;
        }
      }
      // Faint submerged reef shadows
      const reef = sstep(0.70, 0.86, REEFN[i]) * 0.20;
      const o = i * 3;
      STATIC_BASE[o] = r * (1 - reef) + 10 * reef;
      STATIC_BASE[o + 1] = g * (1 - reef) + 96 * reef;
      STATIC_BASE[o + 2] = b * (1 - reef) + 120 * reef;
      const shallow = 1.0 - sstep(0.35, 0.85, d);
      SHALLOW_CAUSTIC[i] = 0.10 + 0.26 * shallow;
    }

    // Irregular sand shelves
    const shelves = [
      [78, 52, 62, 30],
      [268, 214, 78, 34],
      [408, 78, 52, 26],
      [168, 156, 40, 20],
      [40, 200, 36, 18],
    ];
    for (const [cx, cy, rx, ry] of shelves) {
      for (let y = 0; y < H; y++) {
        const dy = (y - cy) / ry;
        const dy2 = dy * dy;
        const row = y * W;
        for (let x = 0; x < W; x++) {
          const dx = (x - cx) / rx;
          const dist = Math.sqrt(dx * dx + dy2);
          if (dist > 1.4) continue;
          const idx = row + x;
          const n1 = REEFN[idx];
          const edge = dist + (n1 - 0.5) * 0.55;
          const m = clamp(1.0 - sstep(0.55, 1.05, edge), 0, 1);
          if (m <= 0) continue;
          const o = idx * 3;
          const am = 0.42 * m;
          STATIC_BASE[o] = STATIC_BASE[o] * (1 - am) + 150 * am;
          STATIC_BASE[o + 1] = STATIC_BASE[o + 1] * (1 - am) + 206 * am;
          STATIC_BASE[o + 2] = STATIC_BASE[o + 2] * (1 - am) + 168 * am;
          const inner = clamp(1.0 - sstep(0.15, 0.62, edge), 0, 1);
          if (inner > 0) {
            const ai = 0.28 * inner;
            STATIC_BASE[o] = STATIC_BASE[o] * (1 - ai) + 188 * ai;
            STATIC_BASE[o + 1] = STATIC_BASE[o + 1] * (1 - ai) + 222 * ai;
            STATIC_BASE[o + 2] = STATIC_BASE[o + 2] * (1 - ai) + 176 * ai;
          }
          if (m > 0.35 && n1 > 0.62) {
            STATIC_BASE[o] = STATIC_BASE[o] * 0.82 + 120 * 0.18;
            STATIC_BASE[o + 1] = STATIC_BASE[o + 1] * 0.82 + 176 * 0.18;
            STATIC_BASE[o + 2] = STATIC_BASE[o + 2] * 0.82 + 150 * 0.18;
          }
        }
      }
    }

    // Rock clusters around reefs
    const rocks = [
      [46, 78, 8, 5], [58, 86, 6, 4], [38, 88, 5, 3],
      [300, 196, 7, 5], [314, 204, 5, 3], [292, 206, 4, 3],
      [392, 58, 7, 5], [404, 66, 5, 3],
      [150, 142, 6, 4], [162, 150, 4, 3],
      [430, 168, 6, 4], [96, 214, 5, 3],
      [230, 40, 6, 4], [242, 46, 4, 3],
    ];
    for (const [cx, cy, rx, ry] of rocks) {
      const a = 0.62;
      ellipseRgb(STATIC_BASE, cx + 1, cy + 1, rx, ry, 8, 52, 78, a * 0.7);
      ellipseRgb(STATIC_BASE, cx, cy, rx, ry, 22, 86, 104, a);
      ellipseRgb(STATIC_BASE, cx - rx * 0.25, cy - ry * 0.3, rx * 0.5, ry * 0.4, 78, 146, 142, a * 0.55);
    }

    // Coral groups
    const branches = [
      [[0, 0], [0, -2], [0, -4], [-1, -6], [-1, -8], [0, -10]],
      [[0, -3], [-2, -4], [-3, -6], [-5, -7], [-6, -9]],
      [[0, -3], [2, -4], [4, -6], [5, -8], [6, -9]],
      [[0, -5], [-2, -6], [-4, -5], [-6, -6]],
      [[0, -6], [2, -7], [4, -7], [6, -6]],
      [[0, -1], [-2, -1], [-4, -2], [-6, -2]],
      [[1, -1], [3, -1], [5, -2], [7, -1]],
    ];
    const tips = [[0, -10], [-6, -9], [6, -9], [-6, -6], [7, -6]];
    function drawCoral(cx, cy, col, scale) {
      const dr = Math.max(0, col[0] - 28), dg = Math.max(0, col[1] - 28), db = Math.max(0, col[2] - 28);
      const lr = Math.min(255, col[0] + 42), lg = Math.min(255, col[1] + 42), lb = Math.min(255, col[2] + 42);
      for (const br of branches) {
        for (const [dx, dy] of br) {
          const x = cx + dx * scale;
          const y = cy + dy * scale;
          stampRgb(STATIC_BASE, x, y, col[0], col[1], col[2], 0.78);
          stampRgb(STATIC_BASE, x + 1, y, col[0], col[1], col[2], 0.78);
          stampRgb(STATIC_BASE, x, y + 1, col[0], col[1], col[2], 0.78);
          stampRgb(STATIC_BASE, x + 1, y + 1, col[0], col[1], col[2], 0.78);
          stampRgb(STATIC_BASE, x + 2, y + 1, dr, dg, db, 0.4);
        }
      }
      for (const [dx, dy] of tips) {
        stampRgb(STATIC_BASE, cx + dx * scale, cy + dy * scale, lr, lg, lb, 0.7);
        stampRgb(STATIC_BASE, cx + dx * scale + 1, cy + dy * scale, lr, lg, lb, 0.45);
      }
    }

    const coralGroups = [
      [70, 64, [[0, 0, [36, 168, 112]], [10, 6, [186, 104, 72]], [-8, 8, [72, 132, 176]], [6, -6, [48, 140, 96]]]],
      [286, 208, [[0, 0, [46, 138, 106]], [12, 4, [146, 96, 66]], [-10, 6, [90, 80, 132]], [4, 10, [40, 124, 100]]]],
      [400, 70, [[0, 0, [44, 130, 102]], [9, 5, [140, 86, 78]], [-7, 4, [70, 116, 136]]]],
      [156, 150, [[0, 0, [52, 126, 112]], [8, 4, [132, 94, 74]]]],
      [28, 188, [[0, 0, [60, 124, 96]], [8, -3, [120, 90, 80]]]],
      [236, 36, [[0, 0, [48, 128, 108]], [7, 5, [130, 90, 72]]]],
    ];
    for (const [gx, gy, items] of coralGroups) {
      for (const [dx, dy, col] of items) drawCoral(gx + dx, gy + dy, col, 1.55);
    }

    // Sunken wrecks
    function drawWreck(hx, hy, length, tilt, mast) {
      for (let i = 0; i < length; i++) {
        const x = hx + i;
        const y = hy + tilt * i;
        let half = (i > 2 && i < length - 3) ? 5 : 3;
        if (i < 3 || i > length - 4) half = 2;
        for (let k = -half; k <= half; k++) {
          let sr, sg, sb;
          if (k <= 0) { sr = 118; sg = 96; sb = 64; }
          else if (k < half - 1) { sr = 86; sg = 70; sb = 50; }
          else { sr = 58; sg = 48; sb = 38; }
          stampRgb(STATIC_BASE, x, y + k, sr, sg, sb, 0.78);
        }
        if (i % 4 === 0) {
          for (let k = -half + 1; k < half; k++) {
            stampRgb(STATIC_BASE, x, y + k, 132, 110, 74, 0.28);
          }
        }
        if (i % 6 === 2) {
          stampRgb(STATIC_BASE, x, y - half - 1, 96, 78, 54, 0.6);
        }
      }
      if (mast) {
        const mx = hx + length * 0.42;
        const my = hy + tilt * length * 0.42;
        for (let k = 0; k < 18; k++) {
          stampRgb(STATIC_BASE, mx + k * 0.12, my - 3 - k, 74, 60, 44, 0.8);
          stampRgb(STATIC_BASE, mx + 1 + k * 0.12, my - 3 - k, 52, 42, 32, 0.45);
        }
        for (let k = -7; k <= 7; k++) {
          stampRgb(STATIC_BASE, mx + 2 + k, my - 13 + k * 0.18, 88, 72, 52, 0.72);
        }
        for (let k = 0; k < 5; k++) {
          for (let j = 0; j < 3; j++) {
            if ((k + j) % 3 === 0) continue;
            stampRgb(STATIC_BASE, mx + 3 + k, my - 12 + j, 150, 150, 132, 0.35);
          }
        }
      }
    }
    drawWreck(318, 176, 34, 0.22, true);
    drawWreck(214, 48, 22, -0.18, true);
    drawWreck(40, 168, 16, 0.3, false);
  })();

  const FISH_SCHOOLS = [
    [130, 112, 1, 5], [196, 88, -1, 4], [360, 228, 1, 6], [64, 220, -1, 4],
    [430, 36, 1, 4], [250, 132, -1, 5], [180, 240, 1, 3],
  ];

  // ---------- Infinite random diagonal wave schedule ----------
  const waveRng = mulberry32(2026);
  const WAVES = [];
  let nextWaveT = -7.5; // First wave already crossing on load

  function ensureWaves(t) {
    while (nextWaveT < t + 25) {
      const sign = waveRng() < 0.8 ? 1 : -1;
      const ang = (50 + waveRng() * 35) * sign;
      const rad = ang * Math.PI / 180;
      WAVES.push({
        t0: nextWaveT,
        nx: Math.cos(rad),
        ny: Math.sin(rad),
        speed: 26 + waveRng() * 12,
        Lb: 88 + waveRng() * 28,
        Lf: 52 + waveRng() * 16,
        height: 36 + waveRng() * 10,
        off: -60 + waveRng() * 120,
        bendAmp: 5 + waveRng() * 9,
        bendF: 0.010 + waveRng() * 0.012,
        ph: waveRng() * 6.283185,
        cw: 10 + waveRng() * 4,
      });
      nextWaveT += 9.5 + waveRng() * 4.5;
    }
    // Prune waves long past the screen
    while (WAVES.length > 0 && (t - WAVES[0].t0) * WAVES[0].speed > 960) {
      WAVES.shift();
    }
  }

  // ---------- Preallocated per-frame buffers (zero GC) ----------
  const baseBuf = new Float32Array(N * 3);
  const gimg = new Float32Array(N * 3);
  const img = new Float32Array(N * 3);
  const pixels = new Uint8ClampedArray(N * 4);

  const fH = new Float32Array(N);
  const fBack = new Float32Array(N);
  const fFace = new Float32Array(N);
  const fU = new Float32Array(N);
  const fWid = new Float32Array(N);
  const fWash = new Float32Array(N);

  const src = new Int32Array(N);
  const filled = new Uint8Array(N);
  const prevS = new Int32Array(W);

  const candS = new Uint8Array(N);
  const candTmp = new Uint8Array(N);
  const lipRaw = new Uint8Array(N);
  const lipMask = new Uint8Array(N);
  const lipBody = new Uint8Array(N);
  const sLast = new Int32Array(W);

  function renderOcean(t, night) {
    ensureWaves(t);

    // 1. Dynamic base water + caustics + fish schools
    const s1x = ((Math.floor(t * 1.6) % W) + W) % W;
    const s2x = ((Math.floor(-t * 1.1) % W) + W) % W;
    const s2y = ((Math.floor(t * 0.6) % H) + H) % H;
    const s3x = ((Math.floor(t * 2.0) % W) + W) % W;
    const s3y = ((Math.floor(-t * 0.9) % H) + H) % H;

    for (let y = 0; y < H; y++) {
      const row = y * W;
      const y2 = (y - s2y + H) % H;
      const y3 = (y - s3y + H) % H;
      const r2 = y2 * W;
      const r3 = y3 * W;
      const ySw = y * 0.035 - t * 0.7;
      const ySt1 = y * 0.16 + t * 0.25;
      const ySt2 = -y * 0.02 + 1.7;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        const o = idx * 3;
        const sw = Math.sin(x * 0.02 + ySw) * 3.0;
        let r = STATIC_BASE[o] + sw;
        let g = STATIC_BASE[o + 1] + sw;
        let b = STATIC_BASE[o + 2] + sw;

        // Caustic web
        const x1 = (x - s1x + W) % W;
        const x2 = (x - s2x + W) % W;
        const x3 = (x - s3x + W) % W;
        const rc =
          (1 - Math.abs(2 * CN1[row + x1] - 1)) * 0.45 +
          (1 - Math.abs(2 * CN2[r2 + x2] - 1)) * 0.35 +
          (1 - Math.abs(2 * CN3[r3 + x3] - 1)) * 0.20;
        if (rc > 0.885) {
          const a = sstep(0.885, 0.95, rc) * SHALLOW_CAUSTIC[idx];
          const ia = 1 - a;
          r = r * ia + 170 * a;
          g = g * ia + 232 * a;
          b = b * ia + 226 * a;
        }

        // Faint diagonal streaks
        const st = Math.sin(x * 0.055 + ySt1) * Math.sin(x * 0.013 + ySt2);
        if (st > 0.80) {
          const sm = sstep(0.80, 0.97, st) * 0.13;
          const ism = 1 - sm;
          r = r * ism + 150 * sm;
          g = g * ism + 214 * sm;
          b = b * ism + 222 * sm;
        }

        baseBuf[o] = r;
        baseBuf[o + 1] = g;
        baseBuf[o + 2] = b;
      }
    }

    // Fish schools
    for (let i = 0; i < FISH_SCHOOLS.length; i++) {
      const [fx, fy, d, count] = FISH_SCHOOLS[i];
      const ox = Math.sin(t * 0.32 + i) * 12;
      const oy = Math.cos(t * 0.24 + i * 1.4) * 4;
      for (let j = 0; j < count; j++) {
        const x = fx + ox + d * (j % 3) * 6 + Math.floor(j / 3) * 4;
        const y = fy + oy + (j % 2) * 3 + Math.floor(j / 3) * 5;
        for (let k = 0; k < 4; k++) stampRgb(baseBuf, x + d * k, y, 18, 62, 86, 0.5);
        stampRgb(baseBuf, x - d, y - 1, 18, 62, 86, 0.42);
        stampRgb(baseBuf, x - d, y + 1, 18, 62, 86, 0.42);
      }
    }

    // 2. Wave fields
    fH.fill(0);
    fBack.fill(0);
    fFace.fill(0);
    fU.fill(0);
    fWid.fill(1);
    fWash.fill(0);

    const activeWaves = [];
    for (let wi = 0; wi < WAVES.length; wi++) {
      const wv = WAVES[wi];
      const travel = (t - wv.t0) * wv.speed;
      if (travel < 0 || travel > 900) continue;
      const life = Math.min(1.0, travel / 60.0) * Math.min(1.0, (900 - travel) / 80.0);
      const pos = -190 + travel + wv.off * 0.2;
      activeWaves.push({ wv, life, pos });
    }

    for (let ai = 0; ai < activeWaves.length; ai++) {
      const { wv, life, pos } = activeWaves[ai];
      const nx = wv.nx, ny = wv.ny;
      const invLb = 1 / wv.Lb, invLf = 1 / wv.Lf;
      const HhLife = wv.height * life;
      const Lf = wv.Lf;
      const bAmp = wv.bendAmp, bF = wv.bendF, ph = wv.ph, cw = wv.cw;
      const tBend = t * 0.4;
      for (let y = 0; y < H; y++) {
        const row = y * W;
        const yNy = y * ny - pos;
        const yNx = y * nx;
        for (let x = 0; x < W; x++) {
          const along = -x * ny + yNx;
          const bend = bAmp * Math.sin(along * bF + ph) + 0.35 * bAmp * Math.sin(along * bF * 2.3 - tBend);
          const d = x * nx + yNy + bend;
          let back = 0, face = 0, hh = 0;
          if (d < 0) {
            const b = 1 + d * invLb;
            if (b > 0) {
              back = b * Math.sqrt(b); // b ** 1.5
              hh = back * HhLife;
            }
          } else {
            const f = 1 - d * invLf;
            if (f > 0) {
              face = f;
              hh = Math.pow(f, 0.8) * HhLife;
            } else if (d < Lf + 58) {
              const ws = (1 - (d - Lf) / 58) * life;
              const idx = row + x;
              if (ws > fWash[idx]) fWash[idx] = ws;
            }
          }
          if (hh > 0 || back > 0 || face > 0) {
            const idx = row + x;
            if (hh > fH[idx]) {
              fH[idx] = hh;
              fU[idx] = d;
              fWid[idx] = cw;
            }
            const bl = back * life;
            if (bl > fBack[idx]) fBack[idx] = bl;
            const fl = face * life;
            if (fl > fFace[idx]) fFace[idx] = fl;
          }
        }
      }
    }

    // 3. Ground color (back slope cyan gradient + flowing water lines + dark blue front face)
    for (let y = 0; y < H; y++) {
      const row = y * W;
      const ySin = 5.0 * Math.sin(y * 0.045 + t * 0.3);
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        const o = idx * 3;
        let r = baseBuf[o], g = baseBuf[o + 1], b = baseBuf[o + 2];

        const bk = fBack[idx] > 1 ? 1 : fBack[idx];
        if (bk > 0.002) {
          const kk = Math.pow(sstep(0, 1, bk), 1.25);
          const wxa = (SLOWN1[idx] - 0.5) * 26.0;
          const wya = (SLOWN2[idx] - 0.5) * 22.0;
          const sw1 = blin(SLOWN1, x * 0.9 + wxa * 0.4 + t * 1.2, y * 0.9 + wya * 0.4 - t * 0.6);
          const sw2 = blin(SLOWN2, x * 1.3 - t * 0.8, y * 1.3 + t * 0.5);
          const und = (sw1 - 0.5) * 0.7 + (sw2 - 0.5) * 0.5;
          const tone = clamp(kk + und * 0.24 * sstep(0.05, 0.5, bk) * (1 - 0.3 * kk), 0, 1);
          const tr = 70 + 68 * tone;
          const tg = 196 + 30 * tone;
          const tb = 200 + 20 * tone;
          const a = 0.78 * Math.pow(sstep(0, 0.92, bk), 1.05);
          const ia = 1 - a;
          r = r * ia + tr * a;
          g = g * ia + tg * a;
          b = b * ia + tb * a;

          // Flowing water lines on back slope
          if (bk > 0.04) {
            const wx = (blin(SLOWN2, x * 0.8 + t * 0.5, y * 0.8) - 0.5) * 34.0 + ySin;
            const wy = (blin(SLOWN1, x * 0.8, y * 0.8 - t * 0.4) - 0.5) * 30.0;
            const r1 = 1 - Math.abs(2 * blin(CN1, x + wx + t * 1.4, y + wy) - 1);
            const r2 = 1 - Math.abs(2 * blin(CN2, x + wx * 0.8 - t * 1.0, y + wy * 0.8 + t * 0.5) - 1);
            const r3 = 1 - Math.abs(2 * blin(CN3, x + wx * 0.6 + t * 1.8, y + wy * 0.6 - t * 0.7) - 1);
            const web = r1 * 0.55 + r2 * 0.30 + r3 * 0.15;
            const line = sstep(0.70, 0.90, web);
            const brk = sstep(0.30, 0.62, blin(SLOWN2, x * 0.7 + wx * 0.3 + t * 0.6, y * 0.7 + 11));
            const zone = sstep(0.04, 0.45, bk) * (0.55 + 0.45 * kk);
            if (line > 0) {
              const la = line * (0.35 + 0.65 * brk) * zone * 0.62;
              const ila = 1 - la;
              r = r * ila + 196 * la;
              g = g * ila + 240 * la;
              b = b * ila + 234 * la;
            }
            const dk = sstep(0.80, 0.96, 1 - web) * brk * zone * 0.10;
            if (dk > 0) {
              const idk = 1 - dk;
              r = r * idk + 30 * dk;
              g = g * idk + 140 * dk;
              b = b * idk + 170 * dk;
            }
          }
        }

        const ff = fFace[idx] > 1 ? 1 : fFace[idx];
        if (ff > 0.01) {
          const k = 1 - ff;
          let fr, fg, fb;
          if (k < 0.5) {
            const kk = k * 2;
            fr = 26 + (8 - 26) * kk;
            fg = 112 + (66 - 112) * kk;
            fb = 160 + (128 - 160) * kk;
          } else {
            const kk = (k - 0.5) * 2;
            fr = 8 + (2 - 8) * kk;
            fg = 66 + (32 - 66) * kk;
            fb = 128 + (82 - 128) * kk;
          }
          r = r * 0.06 + fr * 0.94;
          g = g * 0.06 + fg * 0.94;
          b = b * 0.06 + fb * 0.94;
        }

        gimg[o] = r;
        gimg[o + 1] = g;
        gimg[o + 2] = b;
      }
    }

    // 4. Vertical parallax projection: project(h) -> src[y*W + x]
    filled.fill(0);
    src.fill(0);
    for (let yg = 0; yg < H; yg++) {
      const row = yg * W;
      for (let x = 0; x < W; x++) {
        const s = Math.round(yg - fH[row + x]);
        if (yg > 0) {
          const p = prevS[x];
          let lo = (p < s ? p : s) + 1;
          let hi = p > s ? p : s;
          if (lo < 0) lo = 0;
          if (hi >= H) hi = H - 1;
          for (let r = lo; r <= hi; r++) {
            const idx = r * W + x;
            src[idx] = yg;
            filled[idx] = 1;
          }
        }
        if (s >= 0 && s < H) {
          const idx = s * W + x;
          src[idx] = yg;
          filled[idx] = 1;
        }
        prevS[x] = s;
      }
    }
    for (let y = 1; y < H; y++) {
      const row = y * W;
      const prow = (y - 1) * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        if (!filled[idx]) {
          const ns = src[prow + x] + 1;
          src[idx] = ns < H ? ns : H - 1;
          filled[idx] = 1;
        }
      }
    }

    // Forward-project crest candidate mask (lift_mask)
    candTmp.fill(0);
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        const hh = fH[idx];
        if (hh > 2.0) {
          const ug = fU[idx];
          const cw = fWid[idx];
          if (ug > -cw * 1.6 && ug < cw * 2.2) {
            const s = Math.round(y - hh);
            if (s >= 0 && s < H) candTmp[s * W + x] = 1;
          }
        }
      }
    }
    // Fill 1px vertical gaps in candS
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        candS[idx] = candTmp[idx] || (y > 0 && y < H - 1 && candTmp[idx - W] && candTmp[idx + W]) ? 1 : 0;
      }
    }

    // 5. Screen-space ocean shading (face streaks, foam tongues, smooth foot blend, lip mask)
    lipRaw.fill(0);
    const dFlow1 = t * 6.0, dFlow2 = t * 4.0, dFlow3 = t * 9.0;
    const dCurl2 = t * 2.0, dTong = t * 5.0, dCurl7 = t * 7.0, dCurl3 = t * 3.0;

    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        const gIdx = src[idx] * W + x;
        const o = idx * 3;
        const go = gIdx * 3;
        let r = gimg[go], g = gimg[go + 1], b = gimg[go + 2];

        const hs = fH[gIdx];
        const ff = fFace[gIdx];
        const fmask = ff > 0.03 && hs > 1.0;

        if (fmask) {
          const f1 = sampVal(FLOW1, FLOW1_H, x, y, dFlow1);
          const f2 = sampVal(FLOW2, FLOW2_H, x, y, dFlow2);
          const f3 = sampVal(FLOW3, FLOW3_H, x, y, dFlow3);
          const flow = f1 * 0.5 + f2 * 0.35 + f3 * 0.15;
          const brk = sampVal(CURL, CURL_H, x, y, dCurl2);

          if (flow > 0.62 && brk > 0.35) {
            r = r * 0.74 + 40 * 0.26; g = g * 0.74 + 128 * 0.26; b = b * 0.74 + 178 * 0.26;
          }
          if (flow > 0.72 && brk > 0.42) {
            r = r * 0.70 + 78 * 0.30; g = g * 0.70 + 166 * 0.30; b = b * 0.70 + 200 * 0.30;
          }
          if (flow > 0.82 && brk > 0.50) {
            r = r * 0.76 + 120 * 0.24; g = g * 0.76 + 196 * 0.24; b = b * 0.76 + 214 * 0.24;
          }
          if (flow < 0.32 && brk < 0.62) {
            r = r * 0.74 + 2 * 0.26; g = g * 0.74 + 30 * 0.26; b = b * 0.74 + 78 * 0.26;
          }

          const tg = sampVal(TONG, TONG_H, x, y, dTong);
          const tg2 = sampVal(CURL, CURL_H, x, y, dCurl7);
          const tsel = tg * 0.65 + tg2 * 0.35;
          if (tsel > 0.56) {
            const reach = clamp((tsel - 0.52) * 1.6, 0, 1) * 0.42 + 0.03;
            if (ff > 1 - reach) {
              r = r * 0.20 + 130 * 0.80; g = g * 0.20 + 204 * 0.80; b = b * 0.20 + 216 * 0.80;
              if (ff > 1 - reach * 0.55 && f3 > 0.42) {
                r = 196; g = 236; b = 234;
              }
              if (ff > 1 - reach * 0.25 && f3 > 0.50) {
                r = 228; g = 248; b = 246;
              }
            }
          }
        }

        // Smooth foot blend + wash
        const seaR = baseBuf[go], seaG = baseBuf[go + 1], seaB = baseBuf[go + 2];
        const footR = seaR * 0.40 + 8 * 0.60;
        const footG = seaG * 0.40 + 78 * 0.60;
        const footB = seaB * 0.40 + 132 * 0.60;
        if (ff > 0) {
          const keep = sstep(0, 0.58, ff);
          const ik = 1 - keep;
          r = r * keep + footR * ik;
          g = g * keep + footG * ik;
          b = b * keep + footB * ik;
        } else {
          const ws = fWash[gIdx];
          if (ws > 0.001) {
            const aOut = Math.pow(ws, 1.25);
            const ia = 1 - aOut;
            r = footR * aOut + seaR * ia;
            g = footG * aOut + seaG * ia;
            b = footB * aOut + seaB * ia;
          }
        }

        img[o] = r;
        img[o + 1] = g;
        img[o + 2] = b;

        // Crest foam candidate
        if (candS[idx]) {
          const c1 = sampVal(CLUMP1, CLUMP1_H, x, y, 0);
          const c2 = sampVal(CLUMP2, CLUMP2_H, x, y, 0);
          const c3 = sampVal(CURL, CURL_H, x, y, dCurl3);
          const cw = fWid[gIdx];
          const ug = fU[gIdx];
          const backEdge = -cw * 0.75 + (c1 - 0.5) * 7.0 + (c2 - 0.5) * 3.0;
          const clump = clamp((c1 * 0.55 + c3 * 0.45 - 0.42) * 2.2, 0, 1);
          const frontEdge = cw * 0.45 + (c2 - 0.5) * 5.0 + clump * cw * 0.9;
          if (ug > backEdge && ug < frontEdge) {
            lipRaw[idx] = 1;
          }
        }
      }
    }

    // Dilate lip by 1px with c2 condition, then render bubbly/lacy crest foam + spray + flecks
    lipBody.fill(0);
    const dBub = t * 2.4, dBub2 = t * 1.3, dCell = t * 1.8, dLace = -t * 0.9;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        let isLip = lipRaw[idx];
        if (!isLip && candS[idx]) {
          const nb =
            (y > 0 && lipRaw[idx - W]) ||
            (y < H - 1 && lipRaw[idx + W]) ||
            (x > 0 && lipRaw[idx - 1]) ||
            (x < W - 1 && lipRaw[idx + 1]);
          if (nb) {
            const c2 = sampVal(CLUMP2, CLUMP2_H, x, y, 0);
            if (c2 > 0.35) {
              const gIdx = src[idx] * W + x;
              const c1 = sampVal(CLUMP1, CLUMP1_H, x, y, 0);
              const c3 = sampVal(CURL, CURL_H, x, y, dCurl3);
              const cw = fWid[gIdx];
              const ug = fU[gIdx];
              const backEdge = -cw * 0.75 + (c1 - 0.5) * 7.0 + (c2 - 0.5) * 3.0;
              const clump = clamp((c1 * 0.55 + c3 * 0.45 - 0.42) * 2.2, 0, 1);
              const frontEdge = cw * 0.45 + (c2 - 0.5) * 5.0 + clump * cw * 0.9;
              if (ug > backEdge - 1 && ug < frontEdge + 1) isLip = 1;
            }
          }
        }
        lipMask[idx] = isLip;
      }
    }

    for (let y = 0; y < H; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        const o = idx * 3;
        const gIdx = src[idx] * W + x;
        const hs = fH[gIdx];
        const ff = fFace[gIdx];
        const fmask = ff > 0.03 && hs > 1.0;

        if (lipMask[idx]) {
          const bub = sampVal(FOAMN, H, x, y, dBub);
          const bub2 = sampVal(FOAMN2, H, x, y, dBub2);
          const cell = sampVal(CURL, CURL_H, x, y, dCell);
          const lace = sampVal(FOAMN3, H, x, y, dLace);
          const hole = (bub < 0.36 && cell < 0.50) || (bub2 < 0.30 && lace < 0.42);
          let r, g, b;
          if (!hole) {
            lipBody[idx] = 1;
            if (bub > 0.70 && cell > 0.42) { r = 252; g = 255; b = 254; }
            else if (bub > 0.55) { r = 244; g = 254; b = 252; }
            else { r = 232; g = 250; b = 248; }
          } else {
            if (lace > 0.55) { r = 206; g = 238; b = 236; }
            else { r = 186; g = 230; b = 228; }
          }
          if (Math.abs(bub - 0.48) < 0.05 && cell > 0.36) { r = 250; g = 255; b = 253; }
          else if (bub < 0.44 && bub > 0.38 && cell > 0.40) { r = 176; g = 226; b = 226; }
          img[o] = r; img[o + 1] = g; img[o + 2] = b;
        } else {
          // Shadow & spill just below lip on face
          const isBelow =
            fmask &&
            ((y >= 1 && lipMask[idx - W]) ||
              (y >= 2 && lipMask[idx - 2 * W]) ||
              (y >= 3 && lipMask[idx - 3 * W]));
          if (isBelow) {
            img[o] = img[o] * 0.65 + 2 * 0.35;
            img[o + 1] = img[o + 1] * 0.65 + 34 * 0.35;
            img[o + 2] = img[o + 2] * 0.65 + 84 * 0.35;
            const gr = GRAIN[idx];
            const bub = sampVal(FOAMN, H, x, y, dBub);
            const cell = sampVal(CURL, CURL_H, x, y, dCell);
            if (gr > 0.86 || (bub > 0.62 && cell > 0.55)) {
              img[o] = 226; img[o + 1] = 248; img[o + 2] = 246;
            }
          } else if (fmask && ff > 0.35 && ff < 0.92 && GRAIN[idx] > 0.978) {
            const bub2 = sampVal(FOAMN2, H, x, y, dBub2);
            if (bub2 > 0.5) {
              img[o] = 214; img[o + 1] = 242; img[o + 2] = 240;
            }
          } else if (candS[idx] && hs > 1.5) {
            const cw = fWid[gIdx];
            const ug = fU[gIdx];
            const c1 = sampVal(CLUMP1, CLUMP1_H, x, y, 0);
            const c2 = sampVal(CLUMP2, CLUMP2_H, x, y, 0);
            const backEdge = -cw * 0.75 + (c1 - 0.5) * 7.0 + (c2 - 0.5) * 3.0;
            if (ug < backEdge && ug > backEdge - cw * 1.8) {
              const gr = GRAIN[idx];
              if (gr > 0.965 && sampVal(FOAMN2, H, x, y, dBub2) > 0.42) {
                img[o] = 236; img[o + 1] = 252; img[o + 2] = 250;
              } else if (gr > 0.945 && gr <= 0.965 && sampVal(CURL, CURL_H, x, y, dCell) > 0.5) {
                img[o] = img[o] * 0.3 + 190 * 0.7;
                img[o + 1] = img[o + 1] * 0.3 + 232 * 0.7;
                img[o + 2] = img[o + 2] * 0.3 + 230 * 0.7;
              }
            }
          }
        }
      }
    }

    // 6. Continue wave below bottom edge when bottom row is lifted
    let anyExtra = false;
    const lastRow = (H - 1) * W;
    for (let x = 0; x < W; x++) {
      const sl = Math.round((H - 1) - fH[lastRow + x]);
      sLast[x] = sl;
      if (sl < H - 1) anyExtra = true;
    }
    if (anyExtra && activeWaves.length > 0) {
      for (let x = 0; x < W; x++) {
        const sl = sLast[x];
        if (sl >= H - 1) continue;
        const bo = (lastRow + x) * 3;
        const sr0 = baseBuf[bo], sg0 = baseBuf[bo + 1], sb0 = baseBuf[bo + 2];
        const footR = sr0 * 0.40 + 8 * 0.60;
        const footG = sg0 * 0.40 + 78 * 0.60;
        const footB = sb0 * 0.40 + 132 * 0.60;
        for (let y = Math.max(0, sl + 1); y < H; y++) {
          const vy = (H - 1) + (y - sl);
          let bh = 0, bBack = 0, bFace = 0, bU = 0, bWid = 1, bWash = 0;
          for (let ai = 0; ai < activeWaves.length; ai++) {
            const { wv, life, pos } = activeWaves[ai];
            const along = -x * wv.ny + vy * wv.nx;
            const bend = wv.bendAmp * Math.sin(along * wv.bendF + wv.ph) + 0.35 * wv.bendAmp * Math.sin(along * wv.bendF * 2.3 - t * 0.4);
            const d = x * wv.nx + vy * wv.ny + bend - pos;
            let back = 0, face = 0, hh = 0;
            if (d < 0) {
              const bv = 1 + d / wv.Lb;
              if (bv > 0) { back = bv * Math.sqrt(bv); hh = back * wv.height * life; }
            } else {
              const fv = 1 - d / wv.Lf;
              if (fv > 0) { face = fv; hh = Math.pow(fv, 0.8) * wv.height * life; }
              else if (d < wv.Lf + 58) {
                const ws = (1 - (d - wv.Lf) / 58) * life;
                if (ws > bWash) bWash = ws;
              }
            }
            if (hh > bh) { bh = hh; bU = d; bWid = wv.cw; }
            if (back * life > bBack) bBack = back * life;
            if (face * life > bFace) bFace = face * life;
          }
          let r = sr0, g = sg0, b = sb0;
          if (bBack > 0.002) {
            const bk = bBack > 1 ? 1 : bBack;
            const kk = Math.pow(sstep(0, 1, bk), 1.25);
            const aa = 0.78 * Math.pow(sstep(0, 0.92, bk), 1.05);
            const ia = 1 - aa;
            r = r * ia + (70 + 68 * kk) * aa;
            g = g * ia + (196 + 30 * kk) * aa;
            b = b * ia + (200 + 20 * kk) * aa;
          }
          if (bFace > 0.01) {
            const ff = bFace > 1 ? 1 : bFace;
            const k = 1 - ff;
            let fr, fg, fb;
            if (k < 0.5) {
              const kk = k * 2;
              fr = 26 + (8 - 26) * kk; fg = 112 + (66 - 112) * kk; fb = 160 + (128 - 160) * kk;
            } else {
              const kk = (k - 0.5) * 2;
              fr = 8 + (2 - 8) * kk; fg = 66 + (32 - 66) * kk; fb = 128 + (82 - 128) * kk;
            }
            r = r * 0.06 + fr * 0.94; g = g * 0.06 + fg * 0.94; b = b * 0.06 + fb * 0.94;
          }
          if (bFace > 0) {
            const keep = sstep(0, 0.58, bFace > 1 ? 1 : bFace);
            const ik = 1 - keep;
            r = r * keep + footR * ik; g = g * keep + footG * ik; b = b * keep + footB * ik;
          } else if (bWash > 0.001) {
            const aOut = Math.pow(bWash, 1.25);
            const ia = 1 - aOut;
            r = footR * aOut + sr0 * ia; g = footG * aOut + sg0 * ia; b = footB * aOut + sb0 * ia;
          }
          if (bh > 2.0 && bU > -bWid * 0.75 && bU < bWid * 0.55) {
            const bn = FOAMN[(vy % (H - 1)) * W + x];
            if (bn >= 0.42) { r = 226; g = 246; b = 244; }
          }
          const o = (y * W + x) * 3;
          img[o] = r; img[o + 1] = g; img[o + 2] = b;
        }
      }
    }

    // 7. Night mode + diagonal rain, then pack into Uint8ClampedArray RGBA
    if (night) {
      const tRain = t * 170.0;
      for (let y = 0; y < H; y++) {
        const row = y * W;
        for (let x = 0; x < W; x++) {
          const idx = row + x;
          const o = idx * 3;
          let r = img[o] * 0.24 + 2;
          let g = img[o + 1] * 0.33 + 5;
          let b = img[o + 2] * 0.50 + 14;
          if (lipBody[idx]) {
            r = r * 0.35 + 170 * 0.65;
            g = g * 0.35 + 196 * 0.65;
            b = b * 0.35 + 214 * 0.65;
          }
          // Diagonal rain (add_rain)
          const v = x - y * 0.45;
          const vc = v / 9.0;
          const cid = Math.floor(vc);
          const fv = vc - cid;
          if (fv < 0.12) {
            const s = Math.sin(cid * 12.9898) * 43758.5453;
            const jit = s - Math.floor(s);
            if (jit > 0.25) {
              const u = x * 0.45 + y;
              let seg = (u + tRain + jit * 37.0) % 26.0;
              if (seg < 0) seg += 26.0;
              if (seg < 13.0) {
                r = r * 0.58 + 176 * 0.42;
                g = g * 0.58 + 200 * 0.42;
                b = b * 0.58 + 228 * 0.42;
              }
            }
          }
          img[o] = r; img[o + 1] = g; img[o + 2] = b;
          const p = idx * 4;
          pixels[p] = r; pixels[p + 1] = g; pixels[p + 2] = b; pixels[p + 3] = 255;
        }
      }
    } else {
      for (let i = 0; i < N; i++) {
        const o = i * 3;
        const p = i * 4;
        pixels[p] = img[o];
        pixels[p + 1] = img[o + 1];
        pixels[p + 2] = img[o + 2];
        pixels[p + 3] = 255;
      }
    }

    return { W, H, pixels, h: fH, src, waterRgb: img };
  }

  window.SeaOcean = { W, H, renderOcean };
})();
