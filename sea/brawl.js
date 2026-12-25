(() => {
  'use strict';

  const { W, H, renderOcean } = window.SeaOcean;
  const ELEV = 22.0;
  const SIN_E = Math.sin((ELEV * Math.PI) / 180);
  const STEP = 0.85;
  const OUTLINE = [20, 13, 10];

  const UNIT_DEFS = [
    // Team 0 (左队)
    {
      cid: 'c137', name: '锈壳巨鲸', file: 'c137_hd_v2_strip.png', team: 0,
      x: 118, y: 146, ax: 78, ay: 20, w: 0.24, ph: 0.2,
      s: 1.05, sub: 0.10, maxHp: 250, dmg: 26, cd: 2.35, shot: 'cannon',
    },
    {
      cid: 'c107', name: '软管章', file: 'c107_hd_v2_strip.png', team: 0,
      x: 184, y: 206, ax: 72, ay: 16, w: -0.27, ph: 1.3,
      s: 0.72, sub: 0.30, maxHp: 170, dmg: 18, cd: 1.95, shot: 'ink',
    },
    {
      cid: 'c076', name: '潜帽鱼人', file: 'c076_hd_v2_strip.png', team: 0,
      x: 84, y: 222, ax: 64, ay: 14, w: 0.33, ph: 2.2,
      s: 0.66, sub: 0.30, maxHp: 145, dmg: 14, cd: 1.65, shot: 'cannon',
    },
    {
      cid: 'c056', name: '铁桶龟', file: 'c056_drumturtle_hd_v2_strip.png', team: 0,
      x: 164, y: 88, ax: 72, ay: 14, w: 0.23, ph: 0.7,
      s: 0.72, sub: 0.14, maxHp: 205, dmg: 23, cd: 2.50, shot: 'cannon',
    },
    // Team 1 (右队)
    {
      cid: 'c010', name: '锈钳蟹', file: 'c010_hd_v2_strip.png', team: 1,
      x: 368, y: 118, ax: 72, ay: 16, w: -0.25, ph: 1.9,
      s: 0.76, sub: 0.12, maxHp: 205, dmg: 23, cd: 2.30, shot: 'cannon',
    },
    {
      cid: 'c104', name: '锚链鬼', file: 'c104_hd_v2_strip.png', team: 1,
      x: 318, y: 192, ax: 70, ay: 16, w: 0.26, ph: 2.8,
      s: 0.70, sub: 0.26, maxHp: 175, dmg: 19, cd: 2.05, shot: 'ink',
    },
    {
      cid: 'c050', name: '管口鳗', file: 'c050_hd_v2_strip.png', team: 1,
      x: 406, y: 204, ax: 66, ay: 16, w: 0.32, ph: 0.4,
      s: 0.68, sub: 0.32, maxHp: 155, dmg: 15, cd: 1.65, shot: 'cannon',
    },
    {
      cid: 'c035', name: '独臂矿蟹', file: 'c035_hd_v2_strip.png', team: 1,
      x: 392, y: 66, ax: 68, ay: 14, w: -0.28, ph: 3.3,
      s: 0.70, sub: 0.12, maxHp: 195, dmg: 20, cd: 2.15, shot: 'cannon',
    },
  ];

  // Exact v12 wake & bow foam styles by body type
  const WAKE_STYLE = {
    c137: { len: 4.4, wid: 0.42, wmin: 8.0, hole: 0.10, fleck: false, bow: 'heavy', spread: 0.35, hull: 2 },
    c056: { len: 1.6, wid: 0.46, wmin: 7.0, hole: 0.16, fleck: false, bow: 'wide', spread: 1.15, hull: 2 },
    c010: { len: 1.5, wid: 0.44, wmin: 6.4, hole: 0.18, fleck: false, bow: 'wide', spread: 1.05, hull: 1 },
    c035: { len: 1.5, wid: 0.36, wmin: 5.0, hole: 0.20, fleck: false, bow: 'wide', spread: 0.95, hull: 1 },
    c076: { len: 1.1, wid: 0.06, wmin: 1.2, hole: 0.42, fleck: true, bow: 'small', spread: 0.15, hull: 0 },
    c050: { len: 3.2, wid: 0.07, wmin: 1.4, hole: 0.36, fleck: true, bow: 'narrow', spread: 0.10, hull: 0 },
    c107: { len: 2.2, wid: 0.18, wmin: 2.6, hole: 0.28, fleck: false, bow: 'mid', spread: 0.45, hull: 1 },
    c104: { len: 2.4, wid: 0.15, wmin: 2.3, hole: 0.30, fleck: false, bow: 'mid', spread: 0.40, hull: 1 },
    mid:  { len: 2.2, wid: 0.16, wmin: 2.4, hole: 0.28, fleck: false, bow: 'mid', spread: 0.45, hull: 1 },
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function vnoise(x, y, seed) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    let fx = x - x0;
    let fy = y - y0;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const hsh = (ix, iy) => {
      const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const a = hsh(x0, y0);
    const b = hsh(x0 + 1, y0);
    const c = hsh(x0, y0 + 1);
    const d = hsh(x0 + 1, y0 + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }

  function putPx(px, x, y, r, g, b) {
    const X = Math.round(x);
    const Y = Math.round(y);
    if (X < 0 || X >= W || Y < 0 || Y >= H) return;
    const p = (Y * W + X) * 4;
    px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = 255;
  }

  function blendPx(px, x, y, r, g, b, a) {
    const X = Math.round(x);
    const Y = Math.round(y);
    if (X < 0 || X >= W || Y < 0 || Y >= H || a <= 0) return;
    const aa = a > 1 ? 1 : a;
    const ia = 1 - aa;
    const p = (Y * W + X) * 4;
    px[p] = px[p] * ia + r * aa;
    px[p + 1] = px[p + 1] * ia + g * aa;
    px[p + 2] = px[p + 2] * ia + b * aa;
  }

  function liftAt(h, x, y) {
    const xi = clamp(Math.floor(x), 0, W - 1);
    const yi = clamp(Math.floor(y), 0, H - 1);
    return h[yi * W + xi];
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Failed to load ' + url));
      im.src = url;
    });
  }

  function bakeSprite(stripImg, yawDeg, scale) {
    const t = stripImg.height;
    const n = Math.floor(stripImg.width / t);
    const cw = Math.floor(t * 1.7);
    const ch = Math.floor(t * SIN_E * 1.6 + n * STEP + 18);
    const baseY = ch - Math.floor(t * SIN_E * 0.7) - 8;

    const c1 = document.createElement('canvas');
    c1.width = cw;
    c1.height = ch;
    const ctx1 = c1.getContext('2d', { willReadFrequently: true });
    ctx1.imageSmoothingEnabled = false;

    const th = (yawDeg * Math.PI) / 180;
    const half = t / 2;
    for (let z = 0; z < n; z++) {
      ctx1.save();
      ctx1.translate(cw / 2, baseY - z * STEP);
      ctx1.scale(1, SIN_E);
      ctx1.rotate(th);
      ctx1.drawImage(stripImg, z * t, 0, t, t, -half, -half, t, t);
      ctx1.restore();
    }

    const raw = ctx1.getImageData(0, 0, cw, ch).data;
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
    for (let y = 0; y < ch; y++) {
      const row = y * cw;
      for (let x = 0; x < cw; x++) {
        if (raw[(row + x) * 4 + 3] > 0) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(cw - 1, x1 + 1);
    y1 = Math.min(ch - 1, y1 + 1);
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;

    const sw = Math.max(1, Math.round(bw * scale));
    const sh = Math.max(1, Math.round(bh * scale));
    const c2 = document.createElement('canvas');
    c2.width = sw + 2;
    c2.height = sh + 2;
    const ctx2 = c2.getContext('2d', { willReadFrequently: true });
    ctx2.imageSmoothingEnabled = true;
    ctx2.imageSmoothingQuality = 'high';
    ctx2.drawImage(c1, x0, y0, bw, bh, 1, 1, sw, sh);

    const w = sw + 2;
    const h = sh + 2;
    const imgData = ctx2.getImageData(0, 0, w, h);
    const d = imgData.data;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] > 110) {
        d[i * 4 + 3] = 255;
        mask[i] = 1;
      } else {
        d[i * 4 + 3] = 0;
      }
    }
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const idx = row + x;
        if (mask[idx]) continue;
        const nb =
          (y > 0 && mask[idx - w]) ||
          (y < h - 1 && mask[idx + w]) ||
          (x > 0 && mask[idx - 1]) ||
          (x < w - 1 && mask[idx + 1]);
        if (nb) {
          const p = idx * 4;
          d[p] = OUTLINE[0];
          d[p + 1] = OUTLINE[1];
          d[p + 2] = OUTLINE[2];
          d[p + 3] = 255;
        }
      }
    }

    const opaque = [];
    const hullEdges = [];
    let frontRight = { i: w - 1, j: Math.floor(h * 0.7) };
    let frontLeft = { i: 0, j: Math.floor(h * 0.7) };
    let maxRight = -1;
    let minLeft = w + 1;
    const jStartBow = Math.floor(h * 0.40);
    const jStartHull = Math.floor(h * 0.22);

    const finalMask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (d[i * 4 + 3] > 0) finalMask[i] = 1;
    }

    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (let j = 0; j < h; j++) {
      const row = j * w;
      for (let i = 0; i < w; i++) {
        const idx = row + i;
        if (!finalMask[idx]) continue;
        const p = idx * 4;
        opaque.push(i, j, d[p], d[p + 1], d[p + 2]);
        if (j >= jStartBow) {
          if (i > maxRight) { maxRight = i; frontRight = { i, j }; }
          if (i < minLeft) { minLeft = i; frontLeft = { i, j }; }
        }
        if (j >= jStartHull) {
          for (let di = 0; di < 4; di++) {
            const dj = dirs[di][0], dx = dirs[di][1];
            const jj = j + dj, ii = i + dx;
            if (jj >= 0 && jj < h && ii >= 0 && ii < w && finalMask[jj * w + ii]) continue;
            if (dj < 0 && j < h * 0.62) continue;
            if ((i * 3 + j * 5) % 7 === 0) continue;
            hullEdges.push(i, j, dx, dj);
          }
        }
      }
    }

    return {
      w,
      h,
      bodyLen: Math.max(w, h) * 0.62,
      opaque: new Int16Array(opaque),
      hullEdges: new Int16Array(hullEdges),
      frontRight,
      frontLeft,
    };
  }

  const wakeAlpha = new Float32Array(W * H);
  const wakeBright = new Float32Array(W * H);

  function drawWakeScreen(px, u, h, night) {
    const sp = Math.hypot(u.vx, u.vy);
    const spd = Math.min(1.0, sp / 7.0);
    if (spd < 0.15 || u.trail.length < 4) return;
    const spr = u.curSpr;
    const L = spr.bodyLen;
    const stern = spr.w * 0.36;
    const h0 = Math.atan2(u.vy, u.vx);
    const tintR = night ? 0.55 : 1.0;
    const tintG = night ? 0.66 : 1.0;
    const tintB = night ? 0.82 : 1.0;

    const style = WAKE_STYLE[u.cid] || WAKE_STYLE.mid;
    const target = style.len * L;

    const pts = [];
    for (let k = u.trail.length - 1; k >= 0; k--) {
      const pt = u.trail[k];
      const psp = Math.hypot(pt.vx, pt.vy) || 1e-3;
      const dx = pt.vx / psp;
      const dy = pt.vy / psp;
      let dth = Math.atan2(dy, dx) - h0;
      dth = ((dth + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      if (pts.length > 0 && (Math.abs(dth) > 0.78 || psp < Math.max(1.0, 0.28 * sp))) break;
      const sy0 = pt.y - liftAt(h, pt.x, pt.y);
      const sx = pt.x - dx * stern;
      const sy = sy0 - dy * stern * 0.55 + spr.h * 0.20;
      pts.push({ sx, sy, dx, dy });
    }
    if (pts.length < 3) return;

    const dist = [0];
    for (let i = 1; i < pts.length; i++) {
      dist.push(dist[i - 1] + Math.hypot(pts[i].sx - pts[i - 1].sx, pts[i].sy - pts[i - 1].sy));
    }
    const totalD = dist[dist.length - 1];
    if (totalD < 3) return;

    const endD = Math.min(target, totalD);
    const samples = [];
    let segIdx = 0;
    const stepD = 1.6;
    for (let d = 0; d <= endD; d += stepD) {
      while (segIdx < pts.length - 2 && dist[segIdx + 1] < d) segIdx++;
      const span = dist[segIdx + 1] - dist[segIdx];
      const f = span < 1e-6 ? 0 : (d - dist[segIdx]) / span;
      const p0 = pts[segIdx], p1 = pts[segIdx + 1];
      samples.push({
        sx: p0.sx + (p1.sx - p0.sx) * f,
        sy: p0.sy + (p1.sy - p0.sy) * f,
        dx: p0.dx + (p1.dx - p0.dx) * f,
        dy: p0.dy + (p1.dy - p0.dy) * f,
        dd: d,
      });
    }
    if (samples.length === 0) return;

    let minX = W, maxX = 0, minY = H, maxY = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      if (s.sx < minX) minX = s.sx;
      if (s.sx > maxX) maxX = s.sx;
      if (s.sy < minY) minY = s.sy;
      if (s.sy > maxY) maxY = s.sy;
    }
    const pad = Math.floor(L * 0.52) + 6;
    const x0 = Math.max(0, Math.floor(minX - pad));
    const x1 = Math.min(W - 1, Math.ceil(maxX + pad));
    const y0 = Math.max(0, Math.floor(minY - pad));
    const y1 = Math.min(H - 1, Math.ceil(maxY + pad));

    const half0 = Math.max(style.wmin, L * style.wid);
    const maxHalf = half0 * (0.80 + style.spread) * 1.6 + 2.5;
    const maxHalfSq = maxHalf * maxHalf;
    const seed = u.ph * 5.0 + 1.7;

    for (let Y = y0; Y <= y1; Y++) {
      const row = Y * W;
      for (let X = x0; X <= x1; X++) wakeAlpha[row + X] = 0;
    }

    for (let Y = y0; Y <= y1; Y++) {
      const row = Y * W;
      for (let X = x0; X <= x1; X++) {
        let best = 1e9;
        let bd = 0;
        let bacross = 0;
        for (let si = 0; si < samples.length; si++) {
          const s = samples[si];
          const ox = X - s.sx;
          const oy = (Y - s.sy) * 1.3889;
          const q = ox * ox + oy * oy;
          if (q < best) {
            best = q;
            bd = s.dd;
            bacross = ox * (-s.dy) + oy * s.dx;
          }
        }
        if (best > maxHalfSq) continue;
        const distp = Math.sqrt(best);
        const g = bd / target;
        const side = bacross >= 0 ? 1.0 : -1.0;
        const nEdge = vnoise(bd * 0.16, side * 1.7, seed);
        const nEdge2 = vnoise(bd * 0.07 + 2.0, side * 0.8, seed + 4);
        const half = half0 * (0.80 + style.spread * g) * (0.55 + 0.85 * nEdge) * (0.75 + 0.5 * nEdge2);
        if (distp > half + 1.6) continue;
        const nTex = vnoise(X * 0.22, Y * 0.26, seed + 8);
        const nBig = vnoise(X * 0.09, Y * 0.11, seed + 11);
        if (distp > half * 0.78 && nTex < 0.42) continue;
        if (g > 0.35 && nBig < style.hole + 0.25 * g && nTex < 0.55) continue;
        if (g > 0.75 && nTex < 0.48) continue;
        if (style.fleck && nTex < 0.38 && g > 0.12) continue;

        const fade = Math.pow(Math.max(0, 1 - g), 0.55) * spd;
        const edge = distp / Math.max(half, 0.8);
        let a = fade * (edge < 0.75 ? 0.96 : 0.70);
        if (g < 0.2) a = Math.min(1.0, a * 1.1);
        const clump = 0.55 * nTex + 0.45 * nBig;
        let b;
        if (g < 0.30) b = 0.88 + 0.12 * clump;
        else if (g < 0.65) b = 0.55 + 0.45 * clump;
        else b = 0.30 + 0.50 * clump;
        if (clump > 0.62) b = Math.min(1.0, b + 0.18);

        const idx = row + X;
        if (a > wakeAlpha[idx]) {
          wakeAlpha[idx] = a;
          wakeBright[idx] = b;
        }
      }
    }

    for (let Y = y0; Y <= y1; Y++) {
      const row = Y * W;
      for (let X = x0; X <= x1; X++) {
        const idx = row + X;
        const a = wakeAlpha[idx];
        if (a <= 0.06) continue;
        const b = wakeBright[idx];
        const cr = (186 + 60 * b) * tintR;
        const cg = (228 + 25 * b) * tintG;
        const cb = (228 + 23 * b) * tintB;
        const aa = a > 1 ? 1 : a;
        const ia = 1 - aa;
        const p = idx * 4;
        px[p] = px[p] * ia + cr * aa;
        px[p + 1] = px[p + 1] * ia + cg * aa;
        px[p + 2] = px[p + 2] * ia + cb * aa;
      }
    }
  }

  function drawBowFoam(px, u, h, night) {
    const sp = Math.hypot(u.vx, u.vy);
    const spd = Math.min(1.0, sp / 7.0);
    if (spd < 0.15) return;
    const spr = u.curSpr;
    const dx = u.vx / sp;
    const dy = u.vy / sp;
    const style = WAKE_STYLE[u.cid] || WAKE_STYLE.mid;
    const kind = style.bow;
    const lift = liftAt(h, u.x, u.y);
    const x0 = u.x - spr.w / 2;
    const y0 = u.y - spr.h - lift;
    const nose = dx >= 0 ? spr.frontRight : spr.frontLeft;
    const fwd = dx >= 0 ? 1.0 : -1.0;
    const bx = x0 + nose.i;
    const by = y0 + nose.j + 1;

    const tintR = night ? 0.55 : 1.0;
    const tintG = night ? 0.66 : 1.0;
    const tintB = night ? 0.82 : 1.0;
    const wR = 248 * tintR, wG = 254 * tintG, wB = 252 * tintB;
    const pR = 200 * tintR, pG = 236 * tintG, pB = 234 * tintB;
    const seed = u.ph * 3.1 + 2.2;
    const L = spr.bodyLen;
    const sx = -dy * 0.15;
    const sy = dx * 0.62;

    function blob(cx, cy, rx, ry, r, g, b, a) {
      const yMin = Math.floor(cy - ry - 2);
      const yMax = Math.ceil(cy + ry + 2);
      const xMin = Math.floor(cx - rx - 2);
      const xMax = Math.ceil(cx + rx + 2);
      const irx = 1 / Math.max(rx, 0.6);
      const iry = 1 / Math.max(ry, 0.6);
      for (let Y = yMin; Y <= yMax; Y++) {
        if (Y < 0 || Y >= H) continue;
        const ny = (Y - cy) * iry;
        for (let X = xMin; X <= xMax; X++) {
          if (X < 0 || X >= W) continue;
          const nx = (X - cx) * irx;
          const rad = Math.hypot(nx, ny);
          const nv = vnoise(X * 0.28, Y * 0.34, seed);
          if (rad > 0.68 + 0.46 * nv) continue;
          blendPx(px, X, Y, r, g, b, a);
        }
      }
    }

    function ahead(dist, side, rx, ry, isWhite, a) {
      const cx = bx + fwd * dist + sx * side;
      const cy = by + dy * dist * 0.4 + sy * side;
      if (isWhite) blob(cx, cy, rx, ry, wR, wG, wB, a * spd);
      else blob(cx, cy, rx, ry, pR, pG, pB, a * spd);
    }

    if (kind === 'heavy') {
      ahead(L * 0.16, 0, L * 0.24, L * 0.15, true, 0.97);
      ahead(L * 0.34, 0, L * 0.16, L * 0.10, true, 0.88);
      ahead(L * 0.12, L * 0.24, L * 0.14, L * 0.09, true, 0.90);
      ahead(L * 0.12, -L * 0.24, L * 0.14, L * 0.09, true, 0.90);
      ahead(L * 0.04, L * 0.30, L * 0.07, L * 0.045, false, 0.62);
      ahead(L * 0.04, -L * 0.30, L * 0.07, L * 0.045, false, 0.62);
    } else if (kind === 'wide') {
      ahead(L * 0.10, 0, L * 0.12, L * 0.08, true, 0.92);
      ahead(L * 0.08, L * 0.28, L * 0.18, L * 0.10, true, 0.94);
      ahead(L * 0.08, -L * 0.28, L * 0.18, L * 0.10, true, 0.94);
      ahead(L * 0.02, L * 0.34, L * 0.08, L * 0.045, false, 0.66);
      ahead(L * 0.02, -L * 0.34, L * 0.08, L * 0.045, false, 0.66);
    } else if (kind === 'small') {
      ahead(3.2, 0, 3.4, 2.2, true, 0.94);
      ahead(5.0, 0.6, 1.3, 0.9, false, 0.55);
    } else if (kind === 'narrow') {
      ahead(L * 0.12, 0, L * 0.14, L * 0.055, true, 0.94);
      ahead(L * 0.18, 0, L * 0.055, L * 0.028, true, 0.70);
      ahead(L * 0.28, 0, L * 0.03, L * 0.018, false, 0.45);
    } else {
      ahead(L * 0.12, 0, L * 0.16, L * 0.10, true, 0.94);
      ahead(L * 0.16, 0, L * 0.06, L * 0.04, false, 0.62);
      ahead(L * 0.05, L * 0.12, L * 0.055, L * 0.035, false, 0.58);
      ahead(L * 0.05, -L * 0.12, L * 0.055, L * 0.035, false, 0.58);
    }
  }

  function hullFoam(px, spr, x, yBottom, lift, night, thick) {
    const x0 = Math.round(x - spr.w / 2);
    const y0 = Math.round(yBottom - spr.h - lift);
    const tintR = night ? 0.55 : 1.0;
    const tintG = night ? 0.66 : 1.0;
    const tintB = night ? 0.82 : 1.0;
    const cR = 232 * tintR, cG = 250 * tintG, cB = 248 * tintB;
    const pR = 186 * tintR, pG = 230 * tintG, pB = 230 * tintB;
    const edges = spr.hullEdges;
    for (let k = 0; k < edges.length; k += 4) {
      const i = edges[k], j = edges[k + 1], di = edges[k + 2], dj = edges[k + 3];
      if (thick <= 0 && (i + j) % 3 === 0) continue;
      const X = x0 + i + di;
      const Y = y0 + j + dj;
      blendPx(px, X, Y, cR, cG, cB, thick ? 0.95 : 0.70);
      if (thick >= 1 && (i + 2 * j) % 4 !== 0) {
        blendPx(px, X + di * 2, Y + dj * 2 + (dj >= 0 ? 1 : 0), pR, pG, pB, 0.55);
      }
      if (thick >= 2 && (i + j) % 2 === 0) {
        blendPx(px, X + di * 3, Y + dj * 3 + (dj >= 0 ? 1 : 0), pR, pG, pB, 0.45);
      }
      if (dj >= 0 && thick >= 1 && (i * 2 + j) % 5 === 0) {
        blendPx(px, X + di, Y + 2, cR, cG, cB, 0.70);
      }
    }
  }

  function blitLift(px, spr, x, yBottom, h, src, waterRgb, sub, lift, gyUnit, hitFlash, sinkFrac) {
    const hh = spr.h;
    const x0 = Math.round(x - spr.w / 2);
    const sinkDrop = sinkFrac * hh * 0.78;
    const y0 = Math.round(yBottom - hh - lift + sinkDrop);
    const waterline = Math.round(yBottom - lift - hh * (sub + sinkFrac * 0.45));
    const maxYCut = Math.round(yBottom - lift + 2);
    const op = spr.opaque;
    const jThresh = hh * 0.25;

    for (let k = 0; k < op.length; k += 5) {
      const i = op[k], j = op[k + 1];
      const X = x0 + i;
      const Y = y0 + j;
      if (X < 0 || X >= W || Y < 0 || Y >= H) continue;
      if (sinkFrac > 0 && Y > maxYCut) continue;

      const idx = Y * W + X;
      const gsrc = src[idx];
      if (gsrc > gyUnit + 3 && h[gsrc * W + X] > 3 && j > jThresh) continue;

      let r = op[k + 2], g = op[k + 3], b = op[k + 4];
      if (hitFlash > 0) {
        const hf = Math.min(0.65, hitFlash * 4.5);
        r = r + (255 - r) * hf;
        g = g + (245 - g) * hf;
        b = b + (220 - b) * hf;
      }
      if (Y >= waterline) {
        const wy = Y + 2 < H ? Y + 2 : H - 1;
        const wo = (wy * W + X) * 3;
        r = (r * 0.62 + waterRgb[wo] * 0.38) * 0.75;
        g = (g * 0.62 + waterRgb[wo + 1] * 0.38) * 0.95;
        b = (b * 0.62 + waterRgb[wo + 2] * 0.38) * 1.00;
      }
      const p = idx * 4;
      px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = 255;
    }
  }

  function drawHpBar(px, x, y, frac, team) {
    const w = 18;
    const x0 = Math.round(x - w / 2);
    const y0 = Math.round(y);
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < 3; j++) putPx(px, x0 + i, y0 + j, 20, 13, 10);
    }
    const fill = Math.max(0, Math.round((w - 2) * frac));
    const r = team === 0 ? 90 : 226;
    const g = team === 0 ? 210 : 80;
    const b = team === 0 ? 110 : 60;
    for (let i = 0; i < fill; i++) putPx(px, x0 + 1 + i, y0 + 1, r, g, b);
  }

  const sprites = {};
  let units = [];
  let shots = [];
  let splashes = [];
  let night = false;
  let simTime = 0;
  let roundTime = 0;
  let roundNum = 0;
  let waveBlocks = 0;
  let winner = null;
  let fps = 60;

  const canvas = document.getElementById('seaCanvas');
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(W, H);
  const elLoading = document.getElementById('loadingOverlay');
  const elLoadingText = document.getElementById('loadingText');
  const elVictory = document.getElementById('victoryOverlay');
  const elVictoryTitle = document.getElementById('victoryTitle');
  const elVictorySummary = document.getElementById('victorySummary');
  const elAliveLeft = document.getElementById('aliveLeft');
  const elAliveRight = document.getElementById('aliveRight');
  const elWaveBlocks = document.getElementById('waveBlockCount');
  const elBtnMode = document.getElementById('btnMode');
  const elBtnRestart = document.getElementById('btnRestart');
  const elBtnVictoryRestart = document.getElementById('btnVictoryRestart');
  const elRosterLeft = document.getElementById('rosterLeft');
  const elRosterRight = document.getElementById('rosterRight');

  function yawKey(u, vx) {
    if (u.team === 0) return vx >= 0 ? 'right' : 'left';
    return vx <= 0 ? 'left' : 'right';
  }

  function buildRosterDom() {
    elRosterLeft.innerHTML = '';
    elRosterRight.innerHTML = '';
    for (const u of units) {
      const chip = document.createElement('div');
      chip.className = 'unit-chip';
      chip.innerHTML = '<span>' + u.name + '</span><span class="bar"><span class="fill"></span></span>';
      u.chipEl = chip;
      u.fillEl = chip.querySelector('.fill');
      (u.team === 0 ? elRosterLeft : elRosterRight).appendChild(chip);
    }
  }

  function updateHud() {
    let lAlive = 0, rAlive = 0;
    for (const u of units) {
      const frac = Math.max(0, u.hp / u.maxHp);
      if (u.alive) {
        if (u.team === 0) lAlive++;
        else rAlive++;
      }
      if (u.chipEl) {
        u.chipEl.classList.toggle('dead', !u.alive);
        u.fillEl.style.width = Math.round(frac * 100) + '%';
      }
    }
    elAliveLeft.textContent = lAlive + '/4';
    elAliveRight.textContent = rAlive + '/4';
    elWaveBlocks.textContent = String(waveBlocks);
  }

  function initRound() {
    roundNum++;
    roundTime = 0;
    waveBlocks = 0;
    winner = null;
    shots = [];
    splashes = [];
    elVictory.hidden = true;

    units = UNIT_DEFS.map((def, idx) => {
      const a0 = def.ph;
      const x0 = def.x + def.ax * Math.cos(a0);
      const y0 = def.y + def.ay * Math.sin(a0);
      const vx0 = -def.ax * def.w * Math.sin(a0);
      const vy0 = def.ay * def.w * Math.cos(a0);
      const u = {
        ...def,
        idx,
        x: x0,
        y: y0,
        vx: vx0,
        vy: vy0,
        hp: def.maxHp,
        alive: true,
        sinking: 0,
        hitFlash: 0,
        fireTimer: 0.45 + (idx % 4) * 0.38,
        trailTimer: 0,
        trail: [],
        curSpr: sprites[def.cid][yawKey(def, vx0)],
        chipEl: null,
        fillEl: null,
      };
      for (let k = 75; k >= 0; k--) {
        const tt = -k * 0.04;
        const a = def.w * tt + def.ph;
        u.trail.push({
          x: def.x + def.ax * Math.cos(a),
          y: def.y + def.ay * Math.sin(a),
          vx: -def.ax * def.w * Math.sin(a),
          vy: def.ay * def.w * Math.cos(a),
        });
      }
      return u;
    });

    buildRosterDom();
    updateHud();
  }

  function spawnSplash(x, y, kind, count) {
    const particles = [];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.70);
      const spd = 12 + Math.random() * (kind === 'wave' ? 32 : 22);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 8,
        vy: Math.sin(ang) * spd - (kind === 'wave' ? 8 : 4),
      });
    }
    splashes.push({
      x,
      y,
      kind,
      age: 0,
      maxAge: kind === 'wave' ? 0.58 : kind === 'sink' ? 0.75 : 0.36,
      particles,
    });
  }

  function stepSimulation(dt, h) {
    simTime += dt;
    roundTime += dt;

    for (const u of units) {
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);

      if (!u.alive) {
        if (u.sinking < 1) {
          u.sinking = Math.min(1, u.sinking + dt / 0.95);
          if (Math.random() < dt * 8) {
            spawnSplash(u.x + (Math.random() - 0.5) * 18, u.y - 4, 'sink', 3);
          }
        }
        continue;
      }

      const a = u.w * roundTime + u.ph;
      const centerPull = Math.min(26, roundTime * 0.7);
      const orbX = (u.team === 0 ? UNIT_DEFS[u.idx].x + centerPull : UNIT_DEFS[u.idx].x - centerPull) + u.ax * Math.cos(a);
      const orbY = UNIT_DEFS[u.idx].y + u.ay * Math.sin(a);
      let desVx = -u.ax * u.w * Math.sin(a) + (orbX - u.x) * 0.65;
      let desVy = u.ay * u.w * Math.cos(a) + (orbY - u.y) * 0.65;

      for (const o of units) {
        if (o === u || !o.alive) continue;
        const dx = u.x - o.x;
        const dy = (u.y - o.y) * 1.4;
        const dist = Math.hypot(dx, dy);
        const minD = 34;
        if (dist > 0.1 && dist < minD) {
          const push = ((minD - dist) / minD) * 24;
          desVx += (dx / dist) * push;
          desVy += (dy / dist) * push * 0.6;
        }
      }

      const blend = Math.min(1, dt * 3.5);
      u.vx += (desVx - u.vx) * blend;
      u.vy += (desVy - u.vy) * blend;

      const sp = Math.hypot(u.vx, u.vy);
      if (sp < 10) {
        const s = 10 / (sp || 1);
        u.vx *= s;
        u.vy *= s;
      } else if (sp > 34) {
        const s = 34 / sp;
        u.vx *= s;
        u.vy *= s;
      }

      u.x = clamp(u.x + u.vx * dt, 34, W - 34);
      u.y = clamp(u.y + u.vy * dt, 54, H - 20);
      u.curSpr = sprites[u.cid][yawKey(u, u.vx)];

      u.trailTimer += dt;
      if (u.trailTimer >= 0.035) {
        u.trailTimer = 0;
        u.trail.push({ x: u.x, y: u.y, vx: u.vx, vy: u.vy });
        if (u.trail.length > 150) u.trail.shift();
      }

      if (!winner) {
        u.fireTimer -= dt;
        if (u.fireTimer <= 0) {
          const enemies = units.filter((e) => e.alive && e.team !== u.team);
          if (enemies.length > 0) {
            enemies.sort((e1, e2) => Math.hypot(e1.x - u.x, e1.y - u.y) - Math.hypot(e2.x - u.x, e2.y - u.y));
            const target = enemies.length > 1 && Math.random() < 0.35 ? enemies[1] : enemies[0];
            const dist = Math.hypot(target.x - u.x, target.y - u.y);
            const dur = clamp(0.85 + dist / 260, 0.95, 1.75);
            const lift = liftAt(h, u.x, u.y);
            shots.push({
              team: u.team,
              kind: u.shot,
              dmg: u.dmg,
              x0: u.x,
              y0: u.y - 16 - lift * 0.4,
              target,
              tx: target.x,
              ty: target.y - 12,
              t: 0,
              dur,
              arcH: 20 + Math.random() * 10,
            });
            u.fireTimer = u.cd * (0.85 + Math.random() * 0.30);
          }
        }
      }
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.t += dt;
      const u = s.t / s.dur;
      if (s.target.alive) {
        s.tx = s.target.x;
        s.ty = s.target.y - 12;
      }
      const x = s.x0 + (s.tx - s.x0) * Math.min(1, u);
      const y = s.y0 + (s.ty - s.y0) * Math.min(1, u);
      const arc = Math.sin(Math.min(1, u) * Math.PI) * s.arcH;
      const sy = y - arc;

      const wh = liftAt(h, x, y);
      if (u > 0.08 && u < 0.94 && arc < wh * 0.9 + 2 && wh > 8) {
        waveBlocks++;
        spawnSplash(x, y - wh * 0.72, 'wave', 12);
        shots.splice(i, 1);
        updateHud();
        continue;
      }

      if (u >= 1) {
        if (s.target.alive) {
          s.target.hp = Math.max(0, s.target.hp - s.dmg);
          s.target.hitFlash = 0.15;
          spawnSplash(s.tx, s.ty - liftAt(h, s.tx, s.ty), s.kind === 'ink' ? 'ink' : 'hit', 8);
          if (s.target.hp <= 0) {
            s.target.alive = false;
            spawnSplash(s.target.x, s.target.y - 6, 'sink', 14);
          }
          updateHud();
        } else {
          spawnSplash(x, y, 'wave', 5);
        }
        shots.splice(i, 1);
      } else {
        s.x = x;
        s.y = y;
        s.sy = sy;
      }
    }

    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        splashes.splice(i, 1);
        continue;
      }
      for (const p of sp.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 68 * dt;
      }
    }

    if (!winner) {
      const lAlive = units.some((u) => u.team === 0 && u.alive);
      const rAlive = units.some((u) => u.team === 1 && u.alive);
      if (!lAlive || !rAlive) {
        winner = lAlive ? 0 : 1;
        elVictoryTitle.textContent = winner === 0 ? '左队获胜 · 深海巨鲸阵营' : '右队获胜 · 锈钳舰队';
        elVictorySummary.textContent = '本波用时 ' + roundTime.toFixed(1) + ' 秒 · 浪头共挡下 ' + waveBlocks + ' 发炮弹';
        elVictory.hidden = false;
      }
    }
  }

  function drawShotsAndSplashes(px, night) {
    const tintR = night ? 0.62 : 1.0;
    const tintG = night ? 0.72 : 1.0;
    const tintB = night ? 0.86 : 1.0;

    for (const s of shots) {
      if (s.x === undefined) continue;
      const sx = clamp(Math.round(s.x), 0, W - 1);
      const syw = clamp(Math.round(s.y), 0, H - 1);
      const sp = (syw * W + sx) * 4;
      px[sp] *= 0.55; px[sp + 1] *= 0.55; px[sp + 2] *= 0.55;
      if (sx + 1 < W) {
        px[sp + 4] *= 0.65; px[sp + 5] *= 0.65; px[sp + 6] *= 0.65;
      }

      const xi = Math.round(s.x);
      const yi = Math.round(s.sy);
      const isCannon = s.kind === 'cannon';
      const cr = isCannon ? 48 : 88;
      const cg = isCannon ? 42 : 44;
      const cb = isCannon ? 38 : 118;

      for (const [dx, dy] of [[-1, 0], [0, -1], [2, 1], [1, 2], [-1, 1], [1, -1], [2, 0], [0, 2]]) {
        putPx(px, xi + dx, yi + dy, 20, 13, 10);
      }
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        putPx(px, xi + dx, yi + dy, cr, cg, cb);
      }
      putPx(px, xi, yi, isCannon ? 245 : 186, isCannon ? 186 : 120, isCannon ? 96 : 230);
    }

    for (const sp of splashes) {
      const f = sp.age / sp.maxAge;
      const alpha = Math.max(0, 1 - f * f);
      if (sp.kind === 'wave') {
        // High-contrast wave-block geyser + expanding foam ring so wave interception is unmistakable
        const r = 3.5 + f * 11;
        for (let a = 0; a < 20; a++) {
          const th = (a / 20) * Math.PI * 2;
          const rx = sp.x + Math.cos(th) * r;
          const ry = sp.y + Math.sin(th) * r * 0.52;
          blendPx(px, rx, ry + 1, 14 * tintR, 68 * tintG, 118 * tintB, alpha * 0.55);
          blendPx(px, rx, ry, 240 * tintR, 253 * tintG, 251 * tintB, alpha * 0.92);
        }
        // Upward water column rising above the crest
        if (f < 0.72) {
          const crA = (1 - f / 0.72) * 0.98;
          const colH = Math.round(6 + Math.sin((f / 0.72) * Math.PI) * 9);
          for (let cy = 0; cy <= colH; cy++) {
            const halfW = cy < 3 ? 2 : cy < colH - 2 ? 1 : 0;
            for (let cx = -halfW; cx <= halfW; cx++) {
              blendPx(px, sp.x + cx, sp.y - cy, 250 * tintR, 255 * tintG, 253 * tintB, crA);
            }
            // subtle cyan-blue rim on outer edge of geyser so it pops even on white crest foam
            blendPx(px, sp.x - halfW - 1, sp.y - cy, 28 * tintR, 118 * tintG, 168 * tintB, crA * 0.65);
            blendPx(px, sp.x + halfW + 1, sp.y - cy, 28 * tintR, 118 * tintG, 168 * tintB, crA * 0.65);
          }
        }
        for (const p of sp.particles) {
          blendPx(px, p.x, p.y + 1, 20 * tintR, 92 * tintG, 142 * tintB, alpha * 0.55);
          blendPx(px, p.x, p.y, 248 * tintR, 254 * tintG, 252 * tintB, alpha);
          blendPx(px, p.x + 1, p.y, 206 * tintR, 242 * tintG, 240 * tintB, alpha * 0.75);
        }
      } else if (sp.kind === 'hit') {
        for (const p of sp.particles) {
          blendPx(px, p.x, p.y, 255, 196, 84, alpha);
          blendPx(px, p.x, p.y + 1, 236, 98, 46, alpha * 0.8);
        }
      } else if (sp.kind === 'ink') {
        for (const p of sp.particles) {
          blendPx(px, p.x, p.y, 146, 78, 196, alpha);
          blendPx(px, p.x + 1, p.y, 76, 38, 108, alpha * 0.8);
        }
      } else {
        for (const p of sp.particles) {
          blendPx(px, p.x, p.y, 236 * tintR, 252 * tintG, 250 * tintB, alpha * 0.85);
        }
      }
    }
  }

  function renderFrame(dt) {
    const oc = renderOcean(simTime, night);
    stepSimulation(dt, oc.h);

    const px = oc.pixels;

    for (const u of units) {
      if (!u.alive && u.sinking >= 1) continue;
      drawWakeScreen(px, u, oc.h, night);
    }

    const order = units
      .filter((u) => u.alive || u.sinking < 1)
      .sort((a, b) => a.y - b.y);

    for (const u of order) {
      const lift = liftAt(oc.h, u.x, u.y);
      const bob = 1.4 * Math.sin(simTime * 2.4 + u.ph);
      const style = WAKE_STYLE[u.cid] || WAKE_STYLE.mid;
      blitLift(px, u.curSpr, u.x, u.y, oc.h, oc.src, oc.waterRgb, u.sub, bob + lift, u.y, u.hitFlash, u.sinking);
      if (u.alive) {
        hullFoam(px, u.curSpr, u.x, u.y, bob + lift, night, style.hull);
        drawBowFoam(px, u, oc.h, night);
      }
    }

    drawShotsAndSplashes(px, night);

    for (const u of units) {
      if (!u.alive) continue;
      const lift = liftAt(oc.h, u.x, u.y);
      drawHpBar(px, u.x, u.y - lift - u.curSpr.h - 6, u.hp / u.maxHp, u.team);
    }

    imgData.data.set(px);
    ctx.putImageData(imgData, 0, 0);
  }

  function setNight(val) {
    night = !!val;
    elBtnMode.setAttribute('aria-pressed', night ? 'true' : 'false');
    elBtnMode.textContent = night ? '☾ 夜晚' : '☀ 白天';
  }

  elBtnMode.addEventListener('click', () => setNight(!night));
  elBtnRestart.addEventListener('click', () => initRound());
  elBtnVictoryRestart.addEventListener('click', () => initRound());

  window.__SEA_BRAWL__ = {
    getState: () => ({
      ready: units.length === 8,
      night,
      roundNum,
      roundTime,
      waveBlocks,
      winner,
      fps: Math.round(fps),
      shots: shots.length,
      splashes: splashes.length,
      units: units.map((u) => ({
        cid: u.cid,
        name: u.name,
        team: u.team,
        hp: u.hp,
        maxHp: u.maxHp,
        alive: u.alive,
        x: Math.round(u.x),
        y: Math.round(u.y),
      })),
    }),
    setNight,
    restart: () => initRound(),
  };

  async function boot() {
    try {
      let loaded = 0;
      const tasks = UNIT_DEFS.map(async (def) => {
        const im = await loadImage('../batches/v2/' + def.file);
        const yawR = def.team === 0 ? 25 : 20;
        const yawL = def.team === 0 ? 150 : 200;
        sprites[def.cid] = {
          right: bakeSprite(im, yawR, def.s),
          left: bakeSprite(im, yawL, def.s),
        };
        loaded++;
        elLoadingText.textContent = '正在加载并烘焙海上怪物切片 (' + loaded + '/' + UNIT_DEFS.length + ')…';
      });
      await Promise.all(tasks);
      initRound();
      elLoading.hidden = true;

      let lastTs = performance.now();
      function loop(ts) {
        const rawDt = (ts - lastTs) / 1000;
        lastTs = ts;
        const dt = Math.min(0.05, Math.max(0.001, rawDt));
        if (rawDt > 0.001) fps = fps * 0.9 + (1 / rawDt) * 0.1;
        renderFrame(dt);
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    } catch (err) {
      elLoadingText.textContent = '加载失败：' + (err && err.message ? err.message : String(err));
      console.error(err);
    }
  }

  boot();
})();
