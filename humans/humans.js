/* 小人展示页：数据 humans.json 驱动；渲染沿用混战演示的方式 B（0.38×、统一 1× 像素网格 + 1px 深色描边、多朝向预烘焙） */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var TAU = Math.PI * 2;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var mkC = function (w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

  var DATA = null, LIST = [], BY = {};
  var BATCH = {}, ROLE = {};
  var filter = { batch: "all", role: "all" };

  // ---------- 方式 B 参数（与 battle/index.html 一致） ----------
  var HB = {
    SCALE: 0.38,
    K: 0.85 / Math.cos(22 * Math.PI / 180), // 层步进校准：22° 时 0.85 px/层（人物再乘 0.38）
    NDIR: 32,                               // 展示页用 32 朝向，旋转更顺滑
    OUTL: [0x14, 0x0d, 0x0a]
  };
  HB.DIRS_STEP = TAU / HB.NDIR;

  function loadImg(src) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("load " + src)); }; im.src = src; }); }

  var LAYERS = {}; // key -> promise of {L,t,n,top}
  function loadStrip(src) {
    if (LAYERS[src]) return LAYERS[src];
    LAYERS[src] = loadImg(src).then(function (im) {
      var cv = mkC(im.width, im.height), g = cv.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, im.width, im.height).data, t = im.height, n = Math.floor(im.width / t);
      var L = [], top = 0;
      for (var z = 0; z < n; z++) {
        var a = new Uint8Array(t * t * 4), any = 0;
        for (var y = 0; y < t; y++) for (var x = 0; x < t; x++) {
          var si = (y * im.width + z * t + x) * 4;
          if (d[si + 3] > 0) { var di = (y * t + x) * 4; a[di] = d[si]; a[di + 1] = d[si + 1]; a[di + 2] = d[si + 2]; a[di + 3] = d[si + 3]; any = 1; }
        }
        if (any) top = z; L.push(a);
      }
      return { L: L, t: t, n: n, top: top };
    });
    return LAYERS[src];
  }

  // 方式 B 光栅化：正交投影（地面 sin(elev)、层高 cos(elev)），水平缩放 hs，逐像素最近邻采样到 1× 网格，再加 1px 外描边
  function raster(src, th, elev, S, hs, kv) {
    var t = src.t, L = src.L, top = src.top;
    var sE = Math.sin(elev), cE = Math.cos(elev);
    var u = S * hs;               // 1× 像素 / 体素（水平）
    var zpx = S * cE * kv * hs;   // 1× 像素 / 层
    var ct = Math.cos(th), st = Math.sin(th);
    var hw = t / 2, hh = t / 2;
    var foot = t * Math.SQRT2 * sE * u, hz = (top + 1) * zpx;
    var W = Math.ceil(t * Math.SQRT2 * u) + 6, H = Math.ceil(foot + hz) + 8;
    var oxc = Math.round(W / 2), oyc = Math.round(H - foot / 2 - 4);
    var img = new ImageData(W, H), out = img.data;
    var reps = Math.max(1, Math.ceil(zpx - 1e-6));
    for (var z = 0; z <= top; z++) {
      var lay = L[z];
      for (var j = 0; j < reps; j++) {
        var dyUp = zpx * (z + (reps > 1 ? (j + 0.5) / reps : 0.5));
        for (var Y = 0; Y < H; Y++) {
          var py = (Y + 0.5 - oyc) + dyUp, yv = py / sE;
          for (var X = 0; X < W; X++) {
            var dx = X + 0.5 - oxc;
            var sx = (dx * ct + yv * st) / u + hw, sy = (-dx * st + yv * ct) / u + hh;
            var ix = Math.floor(sx), iy = Math.floor(sy); if (ix < 0 || iy < 0 || ix >= t || iy >= t) continue;
            var si = (iy * t + ix) * 4; if (lay[si + 3] === 0) continue;
            var di = (Y * W + X) * 4; out[di] = lay[si]; out[di + 1] = lay[si + 1]; out[di + 2] = lay[si + 2]; out[di + 3] = 255;
          }
        }
      }
    }
    var a = new Uint8Array(W * H), i;
    for (i = 0; i < W * H; i++) a[i] = out[i * 4 + 3] > 0 ? 1 : 0;
    for (var Y2 = 0; Y2 < H; Y2++) for (var X2 = 0; X2 < W; X2++) {
      i = Y2 * W + X2; if (a[i]) continue;
      if ((X2 > 0 && a[i - 1]) || (X2 < W - 1 && a[i + 1]) || (Y2 > 0 && a[i - W]) || (Y2 < H - 1 && a[i + W])) { var q = i * 4; out[q] = HB.OUTL[0]; out[q + 1] = HB.OUTL[1]; out[q + 2] = HB.OUTL[2]; out[q + 3] = 255; }
    }
    var c = mkC(W, H); c.getContext("2d").putImageData(img, 0, 0);
    return { c: c, oxc: oxc, oyc: oyc, W: W, H: H };
  }

  // ---------- 预烘焙缓存：key = 切片|仰角|比例|朝向 ----------
  var BAKE = new Map();
  function bakeKey(src, eb, S, d, hs, kv) { return src + "|" + eb + "|" + S.toFixed(3) + "|" + d + "|" + hs + "|" + kv.toFixed(3); }
  function getBaked(srcKey, layers, eb, S, d, hs, kv) {
    var k = bakeKey(srcKey, eb, S, d, hs, kv);
    var e = BAKE.get(k);
    if (e) return e;
    e = raster(layers, d * HB.DIRS_STEP, eb * Math.PI / 180, S, hs, kv);
    BAKE.set(k, e);
    if (BAKE.size > 6000) { var n = 1500; for (var kk of BAKE.keys()) { BAKE.delete(kk); if (--n <= 0) break; } }
    return e;
  }
  function dirOf(th) { return ((Math.round(th / HB.DIRS_STEP) % HB.NDIR) + HB.NDIR) % HB.NDIR; }

  // ================= 总览 =================
  var cards = []; // {h, canvas, ctx, layers, t}
  function ready(h) { return h.status === "ready"; }

  function buildFilters() {
    var bc = $("batchChips"), rc = $("roleChips");
    var mk = function (kind, id, label, n) {
      return '<button type="button" class="chip" data-kind="' + kind + '" data-id="' + id + '" aria-pressed="false">' + esc(label) + "<small>" + n + "</small></button>";
    };
    var cnt = function (f) { return LIST.filter(f).length; };
    bc.innerHTML = mk("batch", "all", "全部", LIST.length) + DATA.batches.map(function (b) { return mk("batch", b.id, b.name_zh, cnt(function (h) { return h.batch === b.id; })); }).join("");
    rc.innerHTML = mk("role", "all", "全部", LIST.length) + DATA.roles.map(function (r) { return mk("role", r.id, r.name_zh, cnt(function (h) { return h.role === r.id; })); }).join("");
    $("filters").addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      filter[b.dataset.kind] = b.dataset.id; applyFilter();
    });
  }

  function applyFilter() {
    document.querySelectorAll(".chip").forEach(function (c) {
      c.setAttribute("aria-pressed", String(filter[c.dataset.kind] === c.dataset.id));
    });
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (filter.batch === "all" || c.h.batch === filter.batch) && (filter.role === "all" || c.h.role === filter.role);
      c.el.hidden = !ok; if (ok) shown++;
    });
    var rdy = cards.filter(function (c) { return !c.el.hidden && ready(c.h); }).length;
    $("fcount").textContent = "显示 " + shown + " / " + LIST.length + " 人 · 已完成 " + rdy + " · 制作中 " + (shown - rdy);
    $("empty").hidden = shown > 0;
  }

  function buildGrid() {
    var g = $("grid");
    g.innerHTML = LIST.map(function (h) {
      var st = ready(h) ? '<span class="hst ready">已完成</span>' : '<span class="hst wip">制作中</span>';
      var thumb = ready(h) ? '<span class="floor"></span><canvas></canvas>' : '<div class="wip-ph"><div class="sil">?</div><b>制作中</b></div>';
      var col = h.colors && h.colors.main;
      return '<a class="hcard' + (ready(h) ? "" : " wip") + '" href="#/' + esc(h.short_id) + '" data-id="' + esc(h.id) + '">' +
        '<div class="hthumb"><span class="hid">' + esc(h.short_id) + "</span>" + st + thumb + "</div>" +
        '<div class="hbody"><p class="hname">' + esc(h.name_zh) + '</p><p class="hen">' + esc(h.name_en) + "</p>" +
        '<div class="hmeta"><span class="tag role">' + esc(h.role_zh) + '</span><span class="tag">' + esc(BATCH[h.batch]) + "</span>" +
        (col ? '<span class="tag vfx" title="' + esc(h.vfx_name_zh) + '"><i style="background:' + esc(col) + ";color:" + esc(col) + '"></i>' + esc(h.vfx_name_zh) + "</span>" : "") +
        "</div></div></a>";
    }).join("");
    cards = LIST.map(function (h) {
      var el = g.querySelector('[data-id="' + h.id + '"]');
      return { h: h, el: el, canvas: el.querySelector("canvas"), layers: null, src: null };
    });
    // 卡片缩略图：加载待机切片，按方式 B 烘焙
    cards.forEach(function (c) {
      if (!ready(c.h) || !c.canvas) return;
      var src = (c.h.strips && (c.h.strips.idle || c.h.strips.walk_0));
      if (!src) return;
      c.src = src;
      loadStrip(src).then(function (L) { c.layers = L; drawCard(c); }).catch(function (e) { console.warn(e); });
    });
  }

  var CARD_ELEV = 22;
  function drawCard(c) {
    if (!c.layers || !c.canvas) return;
    var box = c.canvas.getBoundingClientRect();
    if (!box.width) return;
    var px = box.width >= 170 ? 3 : 2;
    var w = Math.max(2, Math.floor(box.width / px)), h = Math.max(2, Math.floor(box.height / px));
    if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; }
    var g = c.canvas.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h);
    var S = clamp(Math.min(w, h) / 50, 0.8, 3.2);
    var yaw = c.yaw == null ? -0.55 : c.yaw;
    var e = getBaked(c.src, c.layers, CARD_ELEV, S, dirOf(yaw), c.h.mode_b_scale || HB.SCALE, HB.K);
    var X = Math.round(w / 2 - e.oxc), Y = Math.round(h * 0.8 - e.oyc);
    g.drawImage(e.c, X, Y);
  }
  function drawCards() { cards.forEach(function (c) { if (!c.el.hidden) drawCard(c); }); }

  // ================= 详情 =================
  var D = {
    h: null, idx: -1, yaw: -0.55, elev: 22, zoom: 1, auto: false, act: "idle", t: 0,
    layers: {}, loaded: false, loadTok: 0,
    attacking: false, atkT: 0, nextAtk: 0, shotN: 0, fx: [], projs: [], lastFire: -1,
    mon: false, monLayers: null, S: 2, PX: 3, W: 0, H: 0
  };
  var cv = $("cv"), ctx = cv.getContext("2d");

  function curPose() {
    var h = D.h;
    if (D.act === "walk") return (Math.floor(D.t / 0.2) % 2) ? "walk_1" : "walk_0";
    if (D.act === "attack") {
      if (D.attacking) { var iv = h.attack_interval_sec || 1; var ph = (D.atkT % iv) / iv; return ph < 0.5 ? "atk_0" : "atk_1"; }
      return "atk_0";
    }
    return D.layers.idle ? "idle" : "walk_0";
  }
  function poseSrc(h, p) {
    var s = h.strips || {};
    return s[p] || (p === "idle" ? s.walk_0 : null) || s.walk_0 || s.idle;
  }

  function resizeStage() {
    var r = $("stage").getBoundingClientRect();
    var W = Math.max(2, Math.floor(r.width)), H = Math.max(2, Math.floor(r.height));
    D.PX = Math.min(W, H) >= 520 ? 3 : 2;
    D.W = Math.max(1, Math.floor(W / D.PX)); D.H = Math.max(1, Math.floor(H / D.PX));
    if (cv.width !== D.W || cv.height !== D.H) { cv.width = D.W; cv.height = D.H; }
    cv.style.width = D.W * D.PX + "px"; cv.style.height = D.H * D.PX + "px";
    cv.style.left = Math.floor((W - D.W * D.PX) / 2) + "px"; cv.style.top = Math.floor((H - D.H * D.PX) / 2) + "px";
    ctx.imageSmoothingEnabled = false;
    var base = Math.min(D.W / 64, D.H / 62);
    D.S = clamp(base * (D.mon ? 0.58 : 1), 0.6, 6);
  }

  // 投影：世界坐标（体素单位，1 单位 = S 个 1× 像素水平）
  function proj(x, y, z) {
    var c = Math.cos(D.camYaw), s = Math.sin(D.camYaw), sE = Math.sin(D.elev * Math.PI / 180), cE = Math.cos(D.elev * Math.PI / 180);
    var rx = x * c - y * s, ry = x * s + y * c;
    var S = D.S * D.zoom;
    return [D.cx + rx * S, D.cy + ry * S * sE - z * S * cE, S];
  }

  function drawGround(g) {
    var S = D.S * D.zoom, sE = Math.sin(D.elev * Math.PI / 180);
    // 地面网格
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = "rgba(181,88,31,.13)"; g.lineWidth = 1;
    var step = 10, R = 60;
    for (var k = -R; k <= R; k += step) {
      var a = proj(k, -R, 0), b = proj(k, R, 0), c = proj(-R, k, 0), d = proj(R, k, 0);
      g.beginPath(); g.moveTo(Math.round(a[0]) + .5, Math.round(a[1]) + .5); g.lineTo(Math.round(b[0]) + .5, Math.round(b[1]) + .5); g.stroke();
      g.beginPath(); g.moveTo(Math.round(c[0]) + .5, Math.round(c[1]) + .5); g.lineTo(Math.round(d[0]) + .5, Math.round(d[1]) + .5); g.stroke();
    }
    g.restore();
  }
  function shadow(g, x, y, rx, ry) {
    var p = proj(x, y, 0);
    g.fillStyle = "rgba(10,6,4,.42)"; g.beginPath(); g.ellipse(Math.round(p[0]), Math.round(p[1]) + 1, rx * p[2], ry * p[2] * Math.max(.35, Math.sin(D.elev * Math.PI / 180)), 0, 0, TAU); g.fill();
  }

  function humanPos() { return D.mon ? [-26, 0] : [0, 0]; }
  function monPos() { return [24, 0]; }
  function targetPos() { var m = monPos(); return D.mon ? [m[0] - 12, m[1]] : [0, 42]; }

  function drawDetail() {
    var g = ctx, W = D.W, H = D.H;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    var h = D.h; if (!h) return;
    D.camYaw = 0;
    D.cx = W / 2; D.cy = H * (D.mon ? 0.8 : 0.72);
    if (!ready(h)) { drawGround(g); return; }
    drawGround(g);
    var hp = humanPos();
    var items = [];
    // 怪物参照
    if (D.mon && D.monLayers) {
      var mp = monPos(), mref = DATA.scale_ref_monster;
      shadow(g, mp[0], mp[1], 30 * mref.mode_b_scale, 26 * mref.mode_b_scale);
      items.push({ y: proj(mp[0], mp[1], 0)[1], kind: "mon" });
    }
    shadow(g, hp[0], hp[1], 11, 8);
    items.push({ y: proj(hp[0], hp[1], 0)[1], kind: "human" });
    items.sort(function (a, b) { return a.y - b.y; });
    var eb = Math.round(D.elev);
    var S = D.S * D.zoom;
    items.forEach(function (it) {
      g.imageSmoothingEnabled = false;
      if (it.kind === "human") {
        var p = curPose(), src = poseSrc(h, p), L = D.layers[p] || D.layers.walk_0 || D.layers.idle;
        if (!L) return;
        // 人物朝向：模型正面 +Y；屏幕上的朝向 = 人物自身朝向 + 视角
        var e = getBaked(src, L, eb, S, dirOf(D.yaw), h.mode_b_scale || HB.SCALE, HB.K);
        var q = proj(hp[0], hp[1], 0);
        g.drawImage(e.c, Math.round(q[0] - e.oxc), Math.round(q[1] - e.oyc));
      } else {
        var mp = monPos(), mref = DATA.scale_ref_monster;
        var e2 = getBaked(mref.strip, D.monLayers, eb, S, dirOf(D.yaw + Math.PI), mref.mode_b_scale, 1);
        var q2 = proj(mp[0], mp[1], 0);
        g.drawImage(e2.c, Math.round(q2[0] - e2.oxc), Math.round(q2[1] - e2.oyc));
      }
    });
    if (D.mon && D.monLayers) {
      var mref2 = DATA.scale_ref_monster, mp2 = monPos();
      g.font = "7px monospace"; g.textAlign = "center";
      var a1 = proj(hp[0], hp[1], 0), a2 = proj(mp2[0], mp2[1], 0);
      g.fillStyle = "rgba(255,176,32,.85)"; g.fillText(h.short_id + " · 0.38×", a1[0], a1[1] + 12);
      g.fillText(mref2.id + " " + mref2.name_zh + " · " + mref2.mode_b_scale + "×", a2[0], a2[1] + 12);
    }
    drawFx(g);
  }

  // ---------- 攻击与特效 ----------
  function startAttack(auto) {
    var h = D.h; if (!h || !ready(h)) return;
    D.act = "attack"; D.attacking = true; D.atkT = 0; D.nextAtk = 0; D.autoLoop = auto !== false && $("autoAtk").checked;
    syncActSeg();
  }
  function fire() {
    var h = D.h, hp = humanPos(), tp = targetPos(), v = h.colors || {};
    var kind = h.vfx_type, life = (h.vfx_duration_frames || 2) / 12;
    D.shotN++;
    var fx = [Math.sin(D.yaw), Math.cos(D.yaw)]; // 人物正面 +Y 经 yaw 旋转
    // 攻击朝向：指向目标
    var dx = tp[0] - hp[0], dy = tp[1] - hp[1], dd = Math.hypot(dx, dy) || 1; fx = [dx / dd, dy / dd];
    var mz = 12, ranged = h.role === "ranged";
    var mx = hp[0] + fx[0] * 7, my = hp[1] + fx[1] * 7;
    var T = { x: tp[0], y: tp[1], z: 12 };
    if (kind === "blazing_chainsword_slash" || kind === "emerald_plasma_sweep") {
      D.fx.push({ kind: kind, x: hp[0], y: hp[1], fx: fx[0], fy: fx[1], t: 0, life: life, v: v, seed: Math.random() * 100 });
    } else if (kind === "ice_thunder_hammer_shockwave") {
      D.fx.push({ kind: kind, x: hp[0] + fx[0] * 9, y: hp[1] + fx[1] * 9, tx: T.x, ty: T.y, tz: T.z, t: 0, life: Math.max(life, 0.25), v: v, seed: Math.random() * 100 });
    } else if (kind === "red_lasgun_beam") {
      D.fx.push({ kind: kind, x: mx, y: my, z: mz, tx: T.x, ty: T.y, tz: T.z, t: 0, life: life, v: v });
    } else if (kind === "gold_gatling_tracer_stream" || kind === "neon_purple_twin_pulse") {
      var side = kind === "neon_purple_twin_pulse" ? (D.shotN % 2 ? 1 : -1) * 2 : 0;
      var sx = mx - fx[1] * side, sy = my + fx[0] * side;
      var dist = Math.hypot(T.x - sx, T.y - sy);
      D.projs.push({ kind: kind, x0: sx, y0: sy, z0: mz, x1: T.x + (Math.random() - .5) * 5, y1: T.y + (Math.random() - .5) * 5, z1: T.z + (Math.random() - .5) * 4, u: 0, T: Math.max(0.08, dist / (kind === "gold_gatling_tracer_stream" ? 520 : 420) * 3.2), v: v, n: D.shotN });
      D.fx.push({ kind: kind === "gold_gatling_tracer_stream" ? "gatling_muzzle" : "twin_muzzle", x: sx, y: sy, z: mz, fx: fx[0], fy: fx[1], t: 0, life: 0.08, v: v });
    } else {
      // 未实装的特效类型（新小人后续扩展）：通用主色闪光
      D.fx.push({ kind: "generic", x: T.x, y: T.y, z: T.z, t: 0, life: life, v: v });
    }
    D.fireCount = (D.fireCount || 0) + 1;
  }
  function updCombat(dt) {
    var h = D.h; if (!h || !ready(h)) return;
    if (D.act === "attack" && D.attacking) {
      D.atkT += dt;
      var iv = h.attack_interval_sec || 1;
      while (D.atkT >= D.nextAtk) {
        fire(); D.nextAtk += iv;
        if (!D.autoLoop) { D.attacking = false; break; }
      }
    } else if (D.act !== "attack") { D.attacking = false; }
    var j = 0;
    for (var i = 0; i < D.fx.length; i++) { var f = D.fx[i]; f.t += dt; if (f.t < f.life) D.fx[j++] = f; }
    D.fx.length = j;
    j = 0;
    for (var k = 0; k < D.projs.length; k++) {
      var p = D.projs[k]; p.u += dt / p.T;
      if (p.u >= 1) { D.fx.push({ kind: "impact", sub: p.kind, x: p.x1, y: p.y1, z: p.z1, t: 0, life: p.kind === "neon_purple_twin_pulse" ? 0.15 : 0.14, v: p.v }); continue; }
      D.projs[j++] = p;
    }
    D.projs.length = j;
  }

  function drawFx(g) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
    var P = function (x, y, z) { return proj(x, y, z); };
    var line = function (a, b, col, w) { if (!a || !b) return; g.strokeStyle = col; g.lineWidth = Math.max(1, w); g.beginPath(); g.moveTo(Math.round(a[0]) + .5, Math.round(a[1]) + .5); g.lineTo(Math.round(b[0]) + .5, Math.round(b[1]) + .5); g.stroke(); };
    var poly = function (pts, col, w) { for (var i = 0; i < pts.length - 1; i++) line(pts[i], pts[i + 1], col, w); };
    var dot = function (p, col, sz) { if (!p) return; g.fillStyle = col; var q = Math.max(1, Math.round(sz)); g.fillRect(Math.round(p[0] - q / 2), Math.round(p[1] - q / 2), q, q); };
    var rnd2 = function (a, b) { var x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
    var arcPts = function (cx, cy, z, ang, half, r, n, serr) {
      var pts = [];
      for (var k = 0; k < n; k++) { var t = k / (n - 1); var a = ang - half + 2 * half * t; var rr = r + (serr ? ((k % 2 === 0 ? 1 : -1) * serr * (0.3 + 0.7 * Math.sin(Math.PI * t))) : 0); pts.push(P(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z)); }
      return pts;
    };
    for (var pi = 0; pi < D.projs.length; pi++) {
      var p = D.projs[pi], v = p.v;
      var x = lerp(p.x0, p.x1, p.u), y = lerp(p.y0, p.y1, p.u), z = lerp(p.z0, p.z1, p.u);
      var head = P(x, y, z), S = head[2];
      if (p.kind === "gold_gatling_tracer_stream") {
        var back = Math.max(0, p.u - 0.16);
        var tail = P(lerp(p.x0, p.x1, back), lerp(p.y0, p.y1, back), lerp(p.z0, p.z1, back));
        var mid = P(lerp(p.x0, p.x1, (back + p.u) / 2), lerp(p.y0, p.y1, (back + p.u) / 2), lerp(p.z0, p.z1, (back + p.u) / 2));
        g.globalAlpha = 0.9; line(tail, mid, v.secondary, 1.4 * S); line(mid, head, v.main, 1.4 * S); g.globalAlpha = 1; dot(head, v.core, 1.8 * S);
      } else {
        var back2 = Math.max(0, p.u - 0.22);
        var tail2 = P(lerp(p.x0, p.x1, back2), lerp(p.y0, p.y1, back2), lerp(p.z0, p.z1, back2));
        g.globalAlpha = 0.9; line(tail2, head, v.main, 1.3 * S); g.globalAlpha = 1;
        g.fillStyle = v.secondary; g.beginPath(); g.arc(head[0], head[1], Math.max(1.5, 1.8 * S), 0, TAU); g.fill(); dot(head, v.core, 1.2 * S);
      }
    }
    for (var fi = 0; fi < D.fx.length; fi++) {
      var f = D.fx[fi], v = f.v, pr = f.t / f.life, age = f.t * 12;
      if (f.kind === "blazing_chainsword_slash") {
        var cx = f.x + f.fx * 6, cy = f.y + f.fy * 6, ang = Math.atan2(f.fy, f.fx) + 0.55;
        var ref = P(cx, cy, 9), S = ref[2];
        if (age < 1) {
          poly(arcPts(cx, cy, 9, ang, 1.15, 9.5 * .8, 13, 1.6), v.main, 2 * S);
          poly(arcPts(cx, cy, 9, ang, .95, 8 * .8, 11, 0), v.secondary, 1.2 * S);
          poly(arcPts(cx, cy, 9, ang, .5, 8.2 * .8, 5, 0), v.core, 1.1 * S);
          for (var k = 0; k < 6; k++) { var a = ang + (rnd2(f.seed, k) - .5) * 2.2, r = 10.5 + rnd2(k, f.seed) * 4.5; dot(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9 + (k % 3)), k % 2 ? v.secondary : v.core, 1.1 * S); }
        } else {
          g.globalAlpha = Math.max(0, 1 - (age - 1)); poly(arcPts(cx, cy, 9, ang + .35, .9, 10.5 * .8, 11, 1.2), v.main, 1.2 * S);
          for (var k2 = 0; k2 < 4; k2++) { var a2 = ang + (rnd2(f.seed + 3, k2) - .5) * 2.2, r2 = 11 + rnd2(k2, f.seed + 1) * 6; dot(P(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2, 8), v.secondary, 1.1 * S); }
          g.globalAlpha = 1;
        }
      } else if (f.kind === "emerald_plasma_sweep") {
        var ang3 = Math.atan2(f.fy, f.fx), ref3 = P(f.x, f.y, 9), S3 = ref3[2];
        if (age < 1) {
          g.globalAlpha = .55; poly(arcPts(f.x, f.y, 9, ang3, 1.45, 14, 15, 0), v.main, 4 * S3); g.globalAlpha = 1;
          poly(arcPts(f.x, f.y, 9, ang3, 1.45, 14, 15, 0), v.main, 2 * S3);
          poly(arcPts(f.x, f.y, 9, ang3, 1.2, 12, 13, 0), v.secondary, 1.2 * S3);
          poly(arcPts(f.x, f.y, 9, ang3, .6, 12.4, 7, 0), v.core, 1.1 * S3);
        } else {
          g.globalAlpha = Math.max(0, 1 - (age - 1)); poly(arcPts(f.x, f.y, 9, ang3 + .35, 1.2, 15.5, 13, 0), v.main, 1.3 * S3);
          for (var k3 = 0; k3 < 5; k3++) { var a3 = ang3 + (rnd2(f.seed, k3) - .5) * 2.8, r3 = 10 + rnd2(k3, f.seed) * 7; dot(P(f.x + Math.cos(a3) * r3, f.y + Math.sin(a3) * r3, 8), v.secondary, 1.1 * S3); }
          g.globalAlpha = 1;
        }
      } else if (f.kind === "ice_thunder_hammer_shockwave") {
        var ref4 = P(f.x, f.y, .5), S4 = ref4[2];
        var rx = 5 + age * 4 + pr * 2, pts = [];
        for (var i4 = 0; i4 <= 26; i4++) { var a4 = i4 / 26 * TAU; pts.push(P(f.x + Math.cos(a4) * rx, f.y + Math.sin(a4) * rx, .5)); }
        g.globalAlpha = Math.max(.15, 1 - pr * .8); poly(pts, v.secondary, 3 * S4); poly(pts, age < 2 ? v.main : v.secondary, 1.4 * S4); g.globalAlpha = 1;
        if (age < 1) { g.fillStyle = v.core; g.beginPath(); g.ellipse(ref4[0], ref4[1], 3 * S4, 1.5 * S4, 0, 0, TAU); g.fill(); }
        if (age <= 1.5) {
          var nb = age < 1 ? 3 : 2;
          for (var b = 0; b < nb; b++) {
            var x0 = f.x + (b - 1) * 4, y0 = f.y, pts2 = [P(x0, y0, 2)];
            for (var k4 = 1; k4 < 5; k4++) { var t4 = k4 / 5, jit = (k4 % 2 ? 3 : -3) * (.6 + .4 * rnd2(f.seed + b * 7 + Math.floor(f.t * 30), k4)); pts2.push(P(lerp(x0, f.tx, t4) + jit, lerp(y0, f.ty, t4), lerp(2, f.tz, t4))); }
            pts2.push(P(f.tx, f.ty, f.tz));
            poly(pts2, b ? v.secondary : v.main, 1.3 * S4); if (age < 1) poly(pts2.slice(1, -1), v.core, 1 * S4);
          }
          var TT = P(f.tx, f.ty, f.tz);
          line([TT[0] - 3 * S4, TT[1]], [TT[0] + 3 * S4, TT[1]], v.core, 1.2 * S4); line([TT[0], TT[1] - 3 * S4], [TT[0], TT[1] + 3 * S4], v.main, 1.2 * S4);
        }
      } else if (f.kind === "red_lasgun_beam") {
        var A = P(f.x, f.y, f.z), B = P(f.tx, f.ty, f.tz), S5 = A[2];
        if (age < 1) {
          g.globalAlpha = .6; line(A, B, v.secondary, 3.2 * S5); g.globalAlpha = 1; line(A, B, v.main, 2 * S5); line(A, B, v.core, 1 * S5);
          var r5 = 3 * S5; line([B[0] - r5, B[1]], [B[0] + r5, B[1]], v.core, 1.2 * S5); line([B[0], B[1] - r5], [B[0], B[1] + r5], v.core, 1.2 * S5);
          [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (s) { dot([B[0] + s[0] * S5, B[1] + s[1] * S5], v.secondary, 1 * S5); });
          dot(A, v.secondary, 2.4 * S5);
        } else { g.globalAlpha = Math.max(0, 1 - (age - 1)); line(A, B, v.main, 1.1 * S5); dot(B, v.secondary, 1.2 * S5); g.globalAlpha = 1; }
      } else if (f.kind === "gatling_muzzle") {
        var A6 = P(f.x, f.y, f.z), S6 = A6[2], F = P(f.x + f.fx * 2, f.y + f.fy * 2, f.z) || A6;
        line([F[0] - 2.5 * S6, F[1]], [F[0] + 2.5 * S6, F[1]], v.secondary, 1.2 * S6); line([F[0], F[1] - 2.5 * S6], [F[0], F[1] + 2.5 * S6], v.secondary, 1.2 * S6);
        dot(F, v.main, 2.6 * S6); dot(F, v.core, 1.2 * S6);
      } else if (f.kind === "twin_muzzle") {
        var A7 = P(f.x, f.y, f.z); dot(A7, v.secondary, 2 * A7[2]);
      } else if (f.kind === "impact") {
        var B8 = P(f.x, f.y, f.z), S8 = B8[2];
        if (f.sub === "neon_purple_twin_pulse") {
          var r8 = (3 + pr * 1.5) * S8; g.globalAlpha = 1 - pr * .6;
          line([B8[0] - r8, B8[1]], [B8[0], B8[1] - r8], v.main, 1.2 * S8); line([B8[0], B8[1] - r8], [B8[0] + r8, B8[1]], v.main, 1.2 * S8);
          line([B8[0] + r8, B8[1]], [B8[0], B8[1] + r8], v.main, 1.2 * S8); line([B8[0], B8[1] + r8], [B8[0] - r8, B8[1]], v.main, 1.2 * S8);
          line([B8[0] - 2 * S8, B8[1]], [B8[0] + 2 * S8, B8[1]], v.secondary, 1.1 * S8); line([B8[0], B8[1] - 2 * S8], [B8[0], B8[1] + 2 * S8], v.secondary, 1.1 * S8);
          dot(B8, v.core, 1.3 * S8); g.globalAlpha = 1;
        } else {
          g.globalAlpha = 1 - pr;
          for (var k8 = 0; k8 < 4; k8++) { var a8 = k8 * 1.9 + f.x; dot([B8[0] + Math.cos(a8) * (2 + pr * 4) * S8, B8[1] + Math.sin(a8) * (2 + pr * 4) * S8], k8 % 2 ? v.main : v.secondary, 1.1 * S8); }
          line([B8[0] - 2.5 * S8, B8[1]], [B8[0] + 2.5 * S8, B8[1]], v.main, 1.1 * S8); dot(B8, v.core, 1.4 * S8); g.globalAlpha = 1;
        }
      } else if (f.kind === "generic") {
        var B9 = P(f.x, f.y, f.z), S9 = B9[2]; g.globalAlpha = 1 - pr; dot(B9, v.main, (3 + pr * 4) * S9); g.globalAlpha = 1;
      }
    }
    g.restore(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }

  // ---------- 详情 UI ----------
  function syncActSeg() {
    document.querySelectorAll("#actSeg button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.act === D.act)); });
  }
  function syncViewCtrls() {
    $("elev").value = String(Math.round(D.elev)); $("elevVal").textContent = Math.round(D.elev) + "°";
    $("zoom").value = String(D.zoom); $("zoomVal").textContent = D.zoom.toFixed(1) + "×";
    $("autoRot").setAttribute("aria-pressed", String(D.auto));
  }

  function fillInfo(h) {
    $("dtitle").textContent = h.short_id + " · " + h.name_zh + (ready(h) ? "" : " · 制作中");
    $("pId").textContent = h.short_id + " // " + BATCH[h.batch];
    $("pName").textContent = h.name_zh;
    $("pEn").textContent = h.name_en;
    $("pTags").innerHTML = '<span class="tag role">' + esc(h.role_zh) + '</span><span class="tag">' + esc(BATCH[h.batch]) + "</span>" +
      (ready(h) ? '<span class="hst ready" style="position:static">已完成</span>' : '<span class="hst wip" style="position:static">制作中</span>');
    var c = h.colors || {};
    var sw = function (col) { return col ? '<span class="swatch" style="background:' + esc(col) + '"></span>' + esc(col) : "--"; };
    var rows = [
      ["定位", esc(h.role_zh)],
      ["武器", esc(h.weapon_zh || "--")],
      ["战斗定位", '<span class="desc">' + esc(h.desc_zh || "") + "</span>", true],
      ["攻击间隔", h.attack_interval_sec != null ? h.attack_interval_sec.toFixed(2) + " s" + (h.tempo_label ? "（" + esc(h.tempo_label) + "）" : "") : "--"],
      ["攻击特效", esc(h.vfx_name_zh || "--") + (ready(h) ? "" : "（建议方向）")],
      ["特效主色", sw(c.main) + (h.color_name_zh ? "（" + esc(h.color_name_zh) + "）" : "")],
      ["辅色 / 亮芯", sw(c.secondary) + " / " + sw(c.core)],
      ["数值来源", '<span class="desc">' + esc(h.vfx_source || "") + "</span>", true],
      ["渲染", "方式 B · " + (h.mode_b_scale || 0.38) + "× · 32 朝向预烘焙 · 1px 描边"]
    ];
    $("info").innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd" + (r[2] ? ' class="desc"' : "") + ">" + r[1] + "</dd>"; }).join("");
    $("ctrlReady").hidden = !ready(h);
    $("ctrlWip").hidden = ready(h);
    $("wipOverlay").hidden = ready(h);
    $("stageHint").hidden = !ready(h);
    $("stageTag").textContent = "MODE B · " + (h.mode_b_scale || 0.38) + "× · ELEV " + Math.round(D.elev) + "°";
    if (c.main) $("atkBtn").style.setProperty("--atkc", c.main);
    $("strip").innerHTML = LIST.map(function (x, i) {
      return '<button type="button" class="sc' + (ready(x) ? "" : " wip") + '" data-i="' + i + '" aria-current="' + (i === D.idx) + '" title="' + esc(x.name_zh) + '">' + esc(x.short_id) + (ready(x) ? "" : " ·制作中") + "</button>";
    }).join("");
    var cur = $("strip").querySelector('[aria-current="true"]'); if (cur) cur.scrollIntoView({ block: "nearest", inline: "center" });
  }

  function openDetail(h) {
    D.idx = LIST.indexOf(h); D.h = h;
    D.act = "idle"; D.attacking = false; D.fx = []; D.projs = []; D.shotN = 0; D.t = 0;
    D.layers = {}; D.loaded = false;
    $("hub").hidden = true; $("detail").hidden = false; document.body.classList.add("in-detail");
    fillInfo(h); syncActSeg(); syncViewCtrls();
    resizeStage();
    var tok = ++D.loadTok;
    if (ready(h)) {
      $("stageLoading").hidden = false;
      var poses = ["idle", "walk_0", "walk_1", "atk_0", "atk_1"];
      Promise.all(poses.map(function (p) {
        var src = h.strips && h.strips[p];
        if (!src) return Promise.resolve(null);
        return loadStrip(src).then(function (L) { return [p, L]; }).catch(function () { return null; });
      })).then(function (res) {
        if (tok !== D.loadTok) return;
        res.forEach(function (r) { if (r) D.layers[r[0]] = r[1]; });
        D.loaded = true; $("stageLoading").hidden = true;
        prewarm();
      });
    } else $("stageLoading").hidden = true;
    window.scrollTo(0, 0);
  }
  // 预热：分帧烘焙当前小人全部动作 × 32 朝向，避免旋转/切动作时卡顿
  function prewarm() {
    var h = D.h; if (!h || !ready(h)) return;
    var eb = Math.round(D.elev), S = D.S * D.zoom, list = [];
    ["idle", "walk_0", "walk_1", "atk_0", "atk_1"].forEach(function (p) { if (D.layers[p]) for (var d = 0; d < HB.NDIR; d++) list.push([p, d]); });
    var i = 0, tok = D.loadTok;
    (function step() {
      if (tok !== D.loadTok || eb !== Math.round(D.elev)) return;
      var t0 = performance.now();
      while (i < list.length && performance.now() - t0 < 6) { var it = list[i++]; getBaked(poseSrc(h, it[0]), D.layers[it[0]], eb, S, it[1], h.mode_b_scale || HB.SCALE, HB.K); }
      if (i < list.length) requestAnimationFrame(step);
    })();
  }

  function closeDetail() {
    $("detail").hidden = true; $("hub").hidden = false; document.body.classList.remove("in-detail");
    D.h = null; D.loadTok++;
    drawCards();
  }
  function goIdx(i) {
    var n = LIST.length; i = ((i % n) + n) % n;
    location.hash = "#/" + LIST[i].short_id;
  }

  function route() {
    var m = /^#\/?([A-Za-z0-9_]+)/.exec(location.hash || "");
    if (!m) { if (!$("detail").hidden) closeDetail(); return; }
    var key = m[1].toLowerCase();
    var h = LIST.find(function (x) { return x.short_id.toLowerCase() === key || x.id.toLowerCase() === key; });
    if (!h) { location.replace("#"); return; }
    openDetail(h);
  }

  // ---------- 交互 ----------
  function bindDetail() {
    $("backBtn").addEventListener("click", function (e) { e.preventDefault(); location.hash = ""; });
    $("prevBtn").addEventListener("click", function () { goIdx(D.idx - 1); });
    $("nextBtn").addEventListener("click", function () { goIdx(D.idx + 1); });
    $("strip").addEventListener("click", function (e) { var b = e.target.closest(".sc"); if (b) goIdx(+b.dataset.i); });
    $("actSeg").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      D.act = b.dataset.act; D.attacking = false;
      if (D.act !== "attack") { /* 保留残影自然消散 */ }
      syncActSeg();
    });
    $("atkBtn").addEventListener("click", function () { startAttack(true); });
    $("rotL").addEventListener("click", function () { D.yaw -= Math.PI / 8; });
    $("rotR").addEventListener("click", function () { D.yaw += Math.PI / 8; });
    $("autoRot").addEventListener("click", function () { D.auto = !D.auto; syncViewCtrls(); });
    $("resetView").addEventListener("click", function () { D.yaw = -0.55; D.elev = 22; D.zoom = 1; syncViewCtrls(); prewarm(); });
    $("elev").addEventListener("input", function () { D.elev = +$("elev").value; syncViewCtrls(); });
    $("elev").addEventListener("change", function () { prewarm(); });
    $("zoom").addEventListener("input", function () { D.zoom = +$("zoom").value; syncViewCtrls(); });
    $("zoom").addEventListener("change", function () { prewarm(); });
    $("monRef").addEventListener("change", function () {
      D.mon = $("monRef").checked; resizeStage();
      if (D.mon && !D.monLayers) loadStrip(DATA.scale_ref_monster.strip).then(function (L) { D.monLayers = L; }).catch(function (e) { console.warn(e); });
    });
    // 拖动旋转 / 上下调俯仰
    var drag = null;
    cv.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, yaw: D.yaw, elev: D.elev, moved: false }; cv.setPointerCapture(e.pointerId); cv.classList.add("drag"); });
    cv.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      D.yaw = drag.yaw + dx * 0.012;
      D.elev = clamp(drag.elev + dy * 0.15, 12, 76);
      syncViewCtrls();
    });
    var end = function () { if (drag && drag.moved) prewarm(); drag = null; cv.classList.remove("drag"); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    cv.addEventListener("wheel", function (e) { e.preventDefault(); D.zoom = clamp(D.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 2.2); D.zoom = Math.round(D.zoom * 10) / 10; syncViewCtrls(); }, { passive: false });
    window.addEventListener("keydown", function (e) {
      if ($("detail").hidden) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.key !== "Escape") return;
      if (e.key === "ArrowLeft") { e.shiftKey ? goIdx(D.idx - 1) : (D.yaw -= Math.PI / 8); }
      else if (e.key === "ArrowRight") { e.shiftKey ? goIdx(D.idx + 1) : (D.yaw += Math.PI / 8); }
      else if (e.key === "Escape") location.hash = "";
      else if (e.key === " ") { e.preventDefault(); startAttack(true); }
    });
    window.addEventListener("resize", function () { resizeStage(); drawCards(); if (D.h) prewarm(); });
  }

  // ---------- 主循环 ----------
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (D.h && !$("detail").hidden) {
      D.t += dt;
      if (D.auto) D.yaw += dt * 0.6;
      updCombat(dt);
      drawDetail();
      $("stageTag").textContent = "MODE B · " + (D.h.mode_b_scale || 0.38) + "× · ELEV " + Math.round(D.elev) + "° · " + ({ idle: "待机", walk: "走路", attack: "攻击" }[D.act]);
    }
    requestAnimationFrame(loop);
  }

  // ---------- 启动 ----------
  fetch("./humans.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("humans.json " + r.status); return r.json(); })
    .then(function (j) {
      DATA = j; LIST = j.humans.slice();
      LIST.forEach(function (h) { BY[h.id] = h; });
      j.batches.forEach(function (b) { BATCH[b.id] = b.name_zh; });
      j.roles.forEach(function (r) { ROLE[r.id] = r.name_zh; });
      if (j.render && j.render.dirs) { HB.NDIR = j.render.dirs; HB.DIRS_STEP = TAU / HB.NDIR; }
      $("statAll").textContent = LIST.length;
      $("statReady").textContent = LIST.filter(ready).length;
      $("statWip").textContent = LIST.filter(function (h) { return !ready(h); }).length;
      buildFilters(); buildGrid(); applyFilter();
      bindDetail();
      window.addEventListener("hashchange", route);
      route();
      requestAnimationFrame(function () { drawCards(); });
      requestAnimationFrame(loop);
      // 调试钩子（供本地验证）
      window.__humans = { D: D, LIST: LIST, filter: filter, cards: cards, bakeSize: function () { return BAKE.size; }, fire: function () { startAttack(true); } };
    })
    .catch(function (e) { var p = $("loadErr"); p.hidden = false; p.textContent = "数据加载失败：" + e.message; });
})();
