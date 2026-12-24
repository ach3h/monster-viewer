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

  // ---------- 第四批飞行兵种（hd24–hd27）：离地切片 + 独立地面阴影 + idle_0/1 悬停浮动 ----------
  var FLY_IDLE_T = 0.45;   // 悬停每帧时长（idle_0 / idle_1 交替）
  var DIVE_T = 0.3;        // hd26 俯冲每帧时长（dive_0 下压 / dive_1 穿过 / dive_2 拉起）
  var SHIMGS = {};
  function isFlying(h) { return !!(h && h.flying); }
  function idleBob(t) { return (Math.floor(t / FLY_IDLE_T) % 2) ? "idle_1" : "idle_0"; }
  function divePose(t) { return "dive_" + (Math.floor(t / DIVE_T) % 3); }
  function shadowImg(src) {
    if (!src) return null;
    if (!SHIMGS[src]) { var im = new Image(); im.src = src; SHIMGS[src] = im; im.onload = function () { drawCards(); }; }
    var im2 = SHIMGS[src];
    return im2.complete && im2.naturalWidth ? im2 : null;
  }
  // 飞行单位地面阴影：美术独立阴影图（1× 像素，按 S 放大、最近邻），画在地面 z=0 锚点；图未就绪时退回按 rx/ry 画椭圆
  function drawFlyShadow(g, gs, gx, gy, S) {
    if (!gs) return;
    var im = shadowImg(gs.src);
    if (im) {
      var w = Math.max(1, Math.round(im.naturalWidth * S)), hh = Math.max(1, Math.round(im.naturalHeight * S));
      g.imageSmoothingEnabled = false;
      g.drawImage(im, Math.round(gx - w / 2), Math.round(gy - hh / 2), w, hh);
    } else {
      g.fillStyle = "rgba(20,13,10," + ((gs.alpha || 140) / 255).toFixed(3) + ")";
      g.beginPath(); g.ellipse(Math.round(gx), Math.round(gy), Math.max(1, (gs.rx_1x || 10) * S), Math.max(1, (gs.ry_1x || 4) * S), 0, 0, TAU); g.fill();
    }
  }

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
      var thumb = ready(h) ? (isFlying(h) ? '' : '<span class="floor"></span>') + '<canvas></canvas>' : '<div class="wip-ph"><div class="sil">?</div><b>制作中</b></div>';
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
      return { h: h, el: el, canvas: el.querySelector("canvas"), layers: null, src: null, fl: {} };
    });
    // 卡片缩略图：加载待机切片，按方式 B 烘焙
    cards.forEach(function (c) {
      if (!ready(c.h) || !c.canvas) return;
      var src = (c.h.strips && (c.h.strips.idle || c.h.strips.idle_0 || c.h.strips.walk_0));
      if (!src) return;
      c.src = src;
      loadStrip(src).then(function (L) { c.layers = L; drawCard(c); }).catch(function (e) { console.warn(e); });
      // 飞行单位：卡片待机也做悬停浮动，加载 idle_0 / idle_1
      if (isFlying(c.h)) ["idle_0", "idle_1"].forEach(function (p) {
        var s2 = c.h.strips[p]; if (!s2) return;
        loadStrip(s2).then(function (L) { c.fl[p] = { src: s2, L: L }; drawCard(c); }).catch(function (e) { console.warn(e); });
      });
    });
  }

  var CARD_ELEV = 22, CARD_T = 0, cardBob = -1;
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
    var src = c.src, L = c.layers;
    if (isFlying(c.h)) {
      var fp = c.fl[idleBob(CARD_T)];
      if (fp) { src = fp.src; L = fp.L; }
    }
    var e = getBaked(src, L, CARD_ELEV, S, dirOf(yaw), c.h.mode_b_scale || HB.SCALE, HB.K);
    var X = Math.round(w / 2 - e.oxc), Y = Math.round(h * 0.8 - e.oyc);
    // 飞行单位：地面阴影画在 z=0 锚点（oyc），单位本身保持切片里的离地高度
    if (isFlying(c.h)) drawFlyShadow(g, c.h.ground_shadow, w / 2, h * 0.8, S);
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
    if (D.act === "dive") return divePose(D.diveT || 0);
    if (D.act === "attack") {
      if (isFlying(h) && h.strips && h.strips.dive_0) {
        // hd26：攻击即俯冲，按 dive_0 下压 → dive_1 穿过 → dive_2 拉起 → 回到悬停
        if (!D.attacking) return idleBob(D.t);
        var ivd = h.attack_interval_sec || 1, ph0 = (D.atkT % ivd) / ivd;
        return ph0 < 0.75 ? "dive_" + Math.min(2, Math.floor(ph0 / 0.25)) : idleBob(D.t);
      }
      if (D.attacking) { var iv = h.attack_interval_sec || 1; var ph = (D.atkT % iv) / iv; return ph < 0.5 ? "atk_0" : "atk_1"; }
      return "atk_0";
    }
    if (isFlying(h) && D.layers.idle_0) return idleBob(D.t);
    return D.layers.idle ? "idle" : "walk_0";
  }
  function poseSrc(h, p) {
    var s = h.strips || {};
    return s[p] || (p === "idle" ? s.walk_0 : null) || s.walk_0 || s.idle || s.idle_0;
  }
  function layerOf(map, p) { return map[p] || map.walk_0 || map.idle || map.idle_0; }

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

  function hasComp() { return !!(D.h && D.h.companion && D.comp); }
  function humanPos() { if (hasComp()) return D.mon ? [-36, -2] : [-14, -4]; return D.mon ? [-26, 0] : [0, 0]; }
  function compPos() { return D.mon ? [-17, 7] : [12, 6]; }
  function monPos() { return D.mon && hasComp() ? [30, 0] : [24, 0]; }
  function targetPos() {
    if (D.mon) { var m = monPos(); return [m[0] - 12, m[1]]; }
    if (hasComp()) { var c = compPos(); return [c[0] + 3, c[1] + 34]; }
    return [0, 42];
  }
  // 仆从动作：跟随主人动作；攻击时仆从比主人稍晚半拍挥砍
  function compPose() {
    var p = curPose();
    if (D.h.companion && D.h.companion.flying) {
      // 飞行伴随颅骨：跟随主人动作；主人俯冲/攻击时用自身攻击帧，待机悬停浮动
      if (p.indexOf("dive_") === 0 || p.indexOf("atk_") === 0) return p.indexOf("atk_") === 0 ? p : (Math.floor((D.diveT || D.atkT || 0) / 0.2) % 2 ? "atk_1" : "atk_0");
      if (p.indexOf("idle") === 0) return D.comp && D.comp.idle_0 ? idleBob(D.t + FLY_IDLE_T * 0.5) : p;
      return p;
    }
    if (D.act === "attack" && D.attacking) { var iv = D.h.attack_interval_sec || 1; var ph = ((D.atkT + iv * 0.15) % iv) / iv; return ph < 0.5 ? "atk_0" : "atk_1"; }
    return p;
  }
  function compSrc(p) { var s = D.h.companion.strips || {}; return s[p] || (p === "idle" ? s.walk_0 : null) || s.walk_0 || s.idle || s.idle_0; }

  function drawDetail() {
    var g = ctx, W = D.W, H = D.H;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    var h = D.h; if (!h) return;
    D.camYaw = 0;
    D.cx = W / 2; D.cy = H * (D.mon ? 0.8 : 0.72);
    if (!ready(h)) { drawGround(g); return; }
    drawGround(g);
    var hp = humanPos();
    var S0 = D.S * D.zoom;
    var items = [];
    // 怪物参照
    if (D.mon && D.monLayers) {
      var mp = monPos(), mref = DATA.scale_ref_monster;
      shadow(g, mp[0], mp[1], 30 * mref.mode_b_scale, 26 * mref.mode_b_scale);
      items.push({ y: proj(mp[0], mp[1], 0)[1], kind: "mon" });
    }
    if (isFlying(h)) { var gq = proj(hp[0], hp[1], 0); drawFlyShadow(g, h.ground_shadow, gq[0], gq[1], S0); }
    else shadow(g, hp[0], hp[1], 11, 8);
    items.push({ y: proj(hp[0], hp[1], 0)[1], kind: "human" });
    if (hasComp()) {
      var cp0 = compPos();
      if (h.companion.flying) { var cq0 = proj(cp0[0], cp0[1], 0); drawFlyShadow(g, h.companion.ground_shadow, cq0[0], cq0[1], S0); }
      else shadow(g, cp0[0], cp0[1], 10, 8);
      items.push({ y: proj(cp0[0], cp0[1], 0)[1], kind: "comp" });
    }
    items.sort(function (a, b) { return a.y - b.y; });
    var eb = Math.round(D.elev);
    var S = D.S * D.zoom;
    // 飞行常驻特效层（画在单位之下）：hd24 旋翼下淡气流圈、hd25 平台底蓝白悬浮光
    if (isFlying(h)) drawFlyAmbient(g, h, hp, curPose(), S);
    items.forEach(function (it) {
      g.imageSmoothingEnabled = false;
      if (it.kind === "human") {
        var p = curPose(), L = layerOf(D.layers, p), src = D.layers[p] ? poseSrc(h, p) : poseSrc(h, D.layers.walk_0 ? "walk_0" : D.layers.idle ? "idle" : "idle_0");
        if (!L) return;
        // 人物朝向：模型正面 +Y；屏幕上的朝向 = 人物自身朝向 + 视角
        var e = getBaked(src, L, eb, S, dirOf(D.yaw), h.mode_b_scale || HB.SCALE, HB.K);
        var q = proj(hp[0], hp[1], 0);
        g.drawImage(e.c, Math.round(q[0] - e.oxc), Math.round(q[1] - e.oyc));
      } else if (it.kind === "comp") {
        var cpp = compPos(), cpose = compPose(), CL = layerOf(D.comp, cpose), csrc = D.comp[cpose] ? compSrc(cpose) : compSrc(D.comp.walk_0 ? "walk_0" : D.comp.idle ? "idle" : "idle_0");
        if (!CL) return;
        var e3 = getBaked(csrc, CL, eb, S, dirOf(D.yaw), D.h.companion.mode_b_scale || HB.SCALE, HB.K);
        var q3 = proj(cpp[0], cpp[1], 0);
        g.drawImage(e3.c, Math.round(q3[0] - e3.oxc), Math.round(q3[1] - e3.oyc));
      } else {
        var mp = monPos(), mref = DATA.scale_ref_monster;
        var e2 = getBaked(mref.strip, D.monLayers, eb, S, dirOf(D.yaw + Math.PI), mref.mode_b_scale, 1);
        var q2 = proj(mp[0], mp[1], 0);
        g.drawImage(e2.c, Math.round(q2[0] - e2.oxc), Math.round(q2[1] - e2.oyc));
      }
    });
    if (isFlying(h)) drawHoverRef(g, h, hp);
    if (D.mon && D.monLayers) {
      var mref2 = DATA.scale_ref_monster, mp2 = monPos();
      g.font = "7px monospace"; g.textAlign = "center";
      var a1 = proj(hp[0], hp[1], 0), a2 = proj(mp2[0], mp2[1], 0);
      g.fillStyle = "rgba(255,176,32,.85)"; g.fillText(h.short_id + " · 0.38×", a1[0], a1[1] + (isFlying(h) ? 20 : 12));
      g.fillText(mref2.id + " " + mref2.name_zh + " · " + mref2.mode_b_scale + "×", a2[0], a2[1] + 12);
    }
    drawFx(g);
  }

  // 当前姿态的离地层数（animations/manifest.json 的逐帧 hover_layers）
  function hoverOf(h, p) {
    var m = h.pose_hover_layers || {};
    return m[p] != null ? m[p] : (h.hover_layers || 0);
  }
  // 模型层 -> 世界 z（proj 的 z 单位为 1× 体素；层高像素 = S·cos(elev)·K·hs）
  function layerZ(layers, hs) { return layers * HB.K * hs * Math.cos(D.elev * Math.PI / 180) / Math.cos(D.elev * Math.PI / 180); }
  function groundEllipse(g, x, y, rx, ry, col, alpha, fill) {
    var p = proj(x, y, 0), sE = Math.max(.35, Math.sin(D.elev * Math.PI / 180));
    g.save(); g.globalAlpha = alpha;
    g.beginPath(); g.ellipse(p[0], p[1], Math.max(1, rx * p[2]), Math.max(1, ry * p[2] * sE / 0.375 * 0.375), 0, 0, TAU);
    if (fill) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.lineWidth = Math.max(1, 1 * p[2]); g.stroke(); }
    g.restore();
  }
  // 飞行常驻特效（单位之下）
  function drawFlyAmbient(g, h, hp, pose, S) {
    var v = h.colors || {}, hs = h.mode_b_scale || HB.SCALE;
    var hv = hoverOf(h, pose);
    if (h.vfx_type === "aerial_cyan_carbine_tracers") {
      // hd24：旋翼下方淡淡青白气流圈（随悬停高度略变）
      var z = Math.max(2, hv - 3) * HB.K * hs;
      var c = proj(hp[0], hp[1], z), t = D.t;
      g.save(); g.globalCompositeOperation = "lighter";
      for (var i = 0; i < 2; i++) {
        var rr = 11 + i * 4 + Math.sin(t * 3 + i) * 1.2;
        g.globalAlpha = 0.22 - i * 0.08; g.strokeStyle = i ? v.secondary : v.main; g.lineWidth = Math.max(1, 1.1 * c[2]);
        g.beginPath(); g.ellipse(c[0], c[1], rr * c[2], rr * c[2] * 0.38, 0, 0, TAU); g.stroke();
      }
      g.restore(); g.globalAlpha = 1;
    } else if (h.vfx_type === "grav_autocannon_barrage") {
      // hd25：平台底部常驻蓝白悬浮光（secondary #66D9FF）
      var zb = Math.max(1, hv - 2) * HB.K * hs;
      var c2 = proj(hp[0], hp[1], zb), pulse = 0.8 + 0.2 * Math.sin(D.t * 4);
      g.save(); g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.28 * pulse; g.fillStyle = v.secondary; g.beginPath(); g.ellipse(c2[0], c2[1], 13 * c2[2], 5.2 * c2[2], 0, 0, TAU); g.fill();
      g.globalAlpha = 0.5 * pulse; g.fillStyle = v.secondary; g.beginPath(); g.ellipse(c2[0], c2[1], 8.5 * c2[2], 3.4 * c2[2], 0, 0, TAU); g.fill();
      g.globalAlpha = 0.55 * pulse; g.fillStyle = v.core; g.beginPath(); g.ellipse(c2[0], c2[1], 4 * c2[2], 1.6 * c2[2], 0, 0, TAU); g.fill();
      // 向下的淡光柱
      var gb = proj(hp[0], hp[1], 0.5);
      g.globalAlpha = 0.12 * pulse; g.fillStyle = v.secondary;
      g.beginPath(); g.moveTo(c2[0] - 7 * c2[2], c2[1]); g.lineTo(c2[0] + 7 * c2[2], c2[1]); g.lineTo(gb[0] + 10 * gb[2], gb[1]); g.lineTo(gb[0] - 10 * gb[2], gb[1]); g.closePath(); g.fill();
      g.restore(); g.globalAlpha = 1;
    }
  }
  // 离地高度参照：地面锚点到机身底部的竖向虚线 + 离地层数标注
  function drawHoverRef(g, h, hp) {
    var hs = h.mode_b_scale || HB.SCALE, pose = curPose();
    var hv = hoverOf(h, pose);
    var ox = -17;
    var a = proj(hp[0] + ox, hp[1], 0), b = proj(hp[0] + ox, hp[1], hv * HB.K * hs);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = "rgba(120,210,255,.75)"; g.lineWidth = 1; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(Math.round(a[0]) + .5, Math.round(a[1])); g.lineTo(Math.round(b[0]) + .5, Math.round(b[1])); g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.moveTo(a[0] - 3, Math.round(a[1]) + .5); g.lineTo(a[0] + 3, Math.round(a[1]) + .5); g.stroke();
    g.beginPath(); g.moveTo(b[0] - 3, Math.round(b[1]) + .5); g.lineTo(b[0] + 3, Math.round(b[1]) + .5); g.stroke();
    // 地面锚点小十字
    var g0 = proj(hp[0], hp[1], 0);
    g.strokeStyle = "rgba(120,210,255,.45)";
    g.beginPath(); g.moveTo(g0[0] - 2, Math.round(g0[1]) + .5); g.lineTo(g0[0] + 2, Math.round(g0[1]) + .5); g.stroke();
    g.font = "7px monospace"; g.textAlign = "right"; g.fillStyle = "rgba(150,225,255,.92)";
    var lbl = "离地 " + hv + " 层";
    if (pose.indexOf("dive_") === 0) lbl += "（" + ["下压", "穿过", "拉起"][+pose.slice(5)] + "）";
    var lw = g.measureText(lbl).width;
    if (a[0] - 5 - lw < 3) { g.textAlign = "left"; g.fillText(lbl, a[0] + 6, b[1] - 4); }
    else g.fillText(lbl, a[0] - 5, (a[1] + b[1]) / 2 + 3);
    if (hasComp() && h.companion.flying) {
      var cp = compPos(), ch = hoverOf(h.companion, compPose());
      var q = proj(cp[0] + 9, cp[1], ch * HB.K * hs * 0.5);
      var cl = "颅骨离地 " + ch + " 层", cw = g.measureText(cl).width;
      if (q[0] + 2 + cw > D.W - 3) { g.textAlign = "center"; g.fillText(cl, proj(cp[0], cp[1], 0)[0], proj(cp[0], cp[1], 0)[1] + 12); }
      else { g.textAlign = "left"; g.fillText(cl, q[0] + 2, q[1]); }
    }
    g.restore();
  }

  // ---------- 攻击与特效 ----------
  function startAttack(auto) {
    var h = D.h; if (!h || !ready(h)) return;
    D.act = "attack"; D.attacking = true; D.atkT = 0; D.nextAtk = 0; D.autoLoop = auto !== false && $("autoAtk").checked;
    if (h.vfx_type === "winged_dive_x_slash") { D.yaw = Math.atan2(targetPos()[0] - humanPos()[0], targetPos()[1] - humanPos()[1]); }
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
    } else if (FLY_FX[kind]) {
      fireFly(kind, hp, fx, T, v, life);
    } else if (NEW_FX[kind]) {
      fireNew(kind, hp, fx, mx, my, mz, T, v, life);
    } else {
      // 规范之外的未知类型：记录警告，并用该兵种主色画一个区别于其他类型的标记，便于发现缺画法
      if (!D.unknownWarned) D.unknownWarned = {};
      if (!D.unknownWarned[kind]) { D.unknownWarned[kind] = 1; console.warn("未实装的特效类型：" + kind); }
      D.unknownFx = (D.unknownFx || 0) + 1;
      D.fx.push({ kind: "generic", x: T.x, y: T.y, z: T.z, t: 0, life: life, v: v });
    }
    D.fireCount = (D.fireCount || 0) + 1;
  }
  // ---- human_vfx_spec v2.0 新增的 16 种特效 ----
  var NEW_FX = {
    jump_impact_chainaxe_arc: 1, crimson_dual_saw_cross: 1, golden_command_ripple: 1, cone_flamethrower_stream: 1,
    cold_white_sniper_tracer: 1, parabolic_rocket_blast: 1, healing_emerald_crosses: 1, electric_arc_hex_shield: 1,
    heavy_maul_earthshatter: 1, dark_crimson_flail_whip: 1, silver_twin_backstab_x: 1, mortar_high_arc_shell: 1,
    white_hot_melta_beam: 1, plasma_orb_ring_burst: 1, sacred_rune_ring_debuff: 1, servitor_sparks_signal: 1
  };
  function fireNew(kind, hp, fx, mx, my, mz, T, v, life) {
    var seed = Math.random() * 100, n = D.shotN;
    var base = { kind: kind, fx: fx[0], fy: fx[1], t: 0, v: v, seed: seed, n: n, tx: T.x, ty: T.y, tz: T.z };
    var add = function (o) { for (var k in base) if (!(k in o)) o[k] = base[k]; D.fx.push(o); };
    var dist = Math.hypot(T.x - mx, T.y - my);
    if (kind === "jump_impact_chainaxe_arc") {
      add({ x: hp[0], y: hp[1], life: Math.max(life, 0.3) });
    } else if (kind === "crimson_dual_saw_cross" || kind === "silver_twin_backstab_x") {
      add({ x: hp[0] + fx[0] * 12, y: hp[1] + fx[1] * 12, life: Math.max(life, 0.2), flip: n % 2 });
    } else if (kind === "dark_crimson_flail_whip") {
      add({ x: hp[0], y: hp[1], life: Math.max(life, 0.2), flip: n % 2 });
    } else if (kind === "golden_command_ripple" || kind === "sacred_rune_ring_debuff") {
      add({ x: hp[0], y: hp[1], life: Math.max(life, 0.45) });
    } else if (kind === "healing_emerald_crosses") {
      add({ x: hp[0], y: hp[1], life: Math.max(life, 0.6) });
    } else if (kind === "heavy_maul_earthshatter") {
      add({ x: hp[0] + fx[0] * 11, y: hp[1] + fx[1] * 11, life: Math.max(life, 0.4) });
    } else if (kind === "cone_flamethrower_stream") {
      add({ x: mx, y: my, z: 11, life: Math.max(life, 0.25) });
    } else if (kind === "cold_white_sniper_tracer") {
      add({ x: mx, y: my, z: 13, life: Math.max(life, 0.25) });
    } else if (kind === "white_hot_melta_beam") {
      add({ x: mx, y: my, z: 12, life: Math.max(life, 0.25) });
    } else if (kind === "electric_arc_hex_shield") {
      add({ x: mx, y: my, z: 12, life: Math.max(life, 0.3) });
    } else if (kind === "servitor_sparks_signal") {
      var cp = hasComp() ? compPos() : [hp[0] + 14, hp[1] + 6];
      add({ x: hp[0], y: hp[1], life: Math.max(life, 0.3), cx: cp[0], cy: cp[1] });
    } else if (kind === "parabolic_rocket_blast" || kind === "mortar_high_arc_shell" || kind === "plasma_orb_ring_burst") {
      var tt = kind === "mortar_high_arc_shell" ? 0.7 : kind === "parabolic_rocket_blast" ? 0.5 : 0.38;
      var z0 = kind === "mortar_high_arc_shell" ? 16 : 13;
      D.projs.push({ kind: kind, x0: mx, y0: my, z0: z0, x1: T.x, y1: T.y, z1: 2, u: 0, T: tt, v: v, n: n,
        arc: kind === "mortar_high_arc_shell" ? 34 : kind === "parabolic_rocket_blast" ? 12 : 0, seed: seed });
      if (kind !== "mortar_high_arc_shell") D.fx.push({ kind: "new_muzzle", sub: kind, x: mx, y: my, z: z0, t: 0, life: 0.1, v: v });
    }
  }

  // ---- human_vfx_spec v3.0 新增的第四批飞行兵种特效 ----
  var FLY_FX = { aerial_cyan_carbine_tracers: 1, grav_autocannon_barrage: 1, winged_dive_x_slash: 1, laser_target_designation: 1 };
  function fireFly(kind, hp, fx, T, v, life) {
    var h = D.h, hs = h.mode_b_scale || HB.SCALE, n = D.shotN, seed = Math.random() * 100;
    var hv = hoverOf(h, curPose());
    var base = { kind: kind, fx: fx[0], fy: fx[1], t: 0, v: v, seed: seed, n: n, tx: T.x, ty: T.y, tz: T.z, hx: hp[0], hy: hp[1] };
    var add = function (o) { for (var k in base) if (!(k in o)) o[k] = base[k]; D.fx.push(o); };
    if (kind === "aerial_cyan_carbine_tracers") {
      // 从空中斜向下的短促青蓝曳光
      add({ x: hp[0] + fx[0] * 6, y: hp[1] + fx[1] * 6, z: (hv + 26) * HB.K * hs, tz: 13, life: Math.max(life, 0.24) });
    } else if (kind === "grav_autocannon_barrage") {
      // 密集黄白曳光向下扫：每发 3 条曳光，落点随发数左右扫动
      var sweep = Math.sin(n * 0.9) * 6;
      add({ x: hp[0] + fx[0] * 12, y: hp[1] + fx[1] * 12, z: (hv + 16) * HB.K * hs, life: Math.max(life, 0.16), sweep: sweep });
    } else if (kind === "winged_dive_x_slash") {
      add({ x: hp[0], y: hp[1], z: (h.hover_layers || 14) * HB.K * hs, life: Math.max(life, 0.6) });
    } else if (kind === "laser_target_designation") {
      var cp = hasComp() ? compPos() : null;
      add({ x: hp[0] + fx[0] * 7, y: hp[1] + fx[1] * 7, z: (hv + 8) * HB.K * hs, life: Math.max(life, 1.2), cx: cp ? cp[0] : null, cy: cp ? cp[1] : null,
        cz: cp ? (hoverOf(h.companion, "idle_0") + 6) * HB.K * hs : 0 });
    }
  }
  function projZ(p, u) { return lerp(p.z0, p.z1, u) + (p.arc ? Math.sin(Math.PI * u) * p.arc : 0); }

  function updCombat(dt) {
    var h = D.h; if (!h || !ready(h)) return;
    if (D.act === "dive") {
      var prevC = Math.floor((D.diveT || 0) / (DIVE_T * 3));
      D.diveT = (D.diveT || 0) + dt;
      var cyc2 = Math.floor(D.diveT / (DIVE_T * 3));
      // 每次俯冲穿过（进入 dive_1）时放出俯冲特效
      var f0 = (D.diveT % (DIVE_T * 3)) / DIVE_T;
      if (h.vfx_type === "winged_dive_x_slash" && ((cyc2 !== prevC) || (D.diveFxCyc !== cyc2 && f0 >= 1))) {
        if (f0 >= 1 || cyc2 !== prevC) { fire(); D.diveFxCyc = cyc2; }
      }
    }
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
      if (p.u >= 1) {
        if (p.kind === "parabolic_rocket_blast") D.fx.push({ kind: "blast", sub: p.kind, x: p.x1, y: p.y1, z: 2, t: 0, life: 0.42, v: p.v, seed: p.seed });
        else if (p.kind === "mortar_high_arc_shell") D.fx.push({ kind: "blast", sub: p.kind, x: p.x1, y: p.y1, z: 2, t: 0, life: 0.5, v: p.v, seed: p.seed });
        else if (p.kind === "plasma_orb_ring_burst") D.fx.push({ kind: "plasma_ring", x: p.x1, y: p.y1, z: 8, t: 0, life: 0.3, v: p.v });
        else D.fx.push({ kind: "impact", sub: p.kind, x: p.x1, y: p.y1, z: p.z1, t: 0, life: p.kind === "neon_purple_twin_pulse" ? 0.15 : 0.14, v: p.v });
        continue;
      }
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
      var x = lerp(p.x0, p.x1, p.u), y = lerp(p.y0, p.y1, p.u), z = projZ(p, p.u);
      var head = P(x, y, z), S = head[2];
      var trail = function (back, n) { var pts = []; for (var q = 0; q <= n; q++) { var uu = back + (p.u - back) * q / n; pts.push(P(lerp(p.x0, p.x1, uu), lerp(p.y0, p.y1, uu), projZ(p, uu))); } return pts; };
      if (p.kind === "parabolic_rocket_blast") {
        var tp1 = trail(Math.max(0, p.u - 0.45), 8);
        for (var q1 = 0; q1 < tp1.length - 1; q1++) { var fq = q1 / tp1.length; g.globalAlpha = 0.25 + 0.6 * fq; dot(tp1[q1], q1 % 2 ? "#8a8078" : "#b8ada2", (1.2 + fq * 1.2) * S); }
        g.globalAlpha = 1;
        var bk1 = Math.max(0, p.u - 0.08); var tl1 = P(lerp(p.x0, p.x1, bk1), lerp(p.y0, p.y1, bk1), projZ(p, bk1));
        line(tl1, head, v.secondary, 2.2 * S); dot(head, v.main, 3 * S); dot(head, v.core, 1.4 * S);
      } else if (p.kind === "mortar_high_arc_shell") {
        var tp2 = trail(Math.max(0, p.u - 0.3), 6);
        for (var q2 = 0; q2 < tp2.length - 1; q2++) { g.globalAlpha = 0.35; dot(tp2[q2], v.secondary, 1.3 * S); }
        g.globalAlpha = 1; dot(head, "#3a3430", 3.2 * S); dot(head, v.main, 1.8 * S);
      } else if (p.kind === "plasma_orb_ring_burst") {
        var bk3 = Math.max(0, p.u - 0.28);
        var tl3 = P(lerp(p.x0, p.x1, bk3), lerp(p.y0, p.y1, bk3), projZ(p, bk3));
        var md3 = P(lerp(p.x0, p.x1, (bk3 + p.u) / 2), lerp(p.y0, p.y1, (bk3 + p.u) / 2), projZ(p, (bk3 + p.u) / 2));
        g.globalAlpha = 0.6; line(tl3, md3, v.main, 1.4 * S); g.globalAlpha = 0.9; line(md3, head, v.secondary, 2.2 * S); g.globalAlpha = 1;
        g.fillStyle = v.main; g.beginPath(); g.arc(head[0], head[1], Math.max(2, 3 * S), 0, TAU); g.fill();
        g.fillStyle = v.secondary; g.beginPath(); g.arc(head[0], head[1], Math.max(1.4, 2 * S), 0, TAU); g.fill();
        dot(head, v.core, 1.6 * S);
      } else if (p.kind === "gold_gatling_tracer_stream") {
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
      } else if (f.kind === "jump_impact_chainaxe_arc") {
        // hd08：落地冲击环 + 链锯斧劈砍弧
        var S10 = P(f.x, f.y, 0)[2], ang10 = Math.atan2(f.fy, f.fx);
        var rr10 = 4 + pr * 12, pts10 = [];
        for (var i10 = 0; i10 <= 28; i10++) { var a10 = i10 / 28 * TAU; pts10.push(P(f.x + Math.cos(a10) * rr10, f.y + Math.sin(a10) * rr10, 0.5)); }
        g.globalAlpha = Math.max(0, 1 - pr * 1.1); poly(pts10, v.main, 1.6 * S10); poly(pts10, v.secondary, 0.8 * S10); g.globalAlpha = 1;
        if (pr < 0.35) { var c10 = P(f.x, f.y, 0.5); g.fillStyle = v.core; g.beginPath(); g.ellipse(c10[0], c10[1], 3 * S10, 1.5 * S10, 0, 0, TAU); g.fill(); }
        var cx10 = f.x + f.fx * 7, cy10 = f.y + f.fy * 7;
        g.globalAlpha = Math.max(0, 1 - pr * 0.9);
        poly(arcPts(cx10, cy10, 10, ang10 + 0.5, 1.1, 9, 13, 1.2), v.main, 2.2 * S10);
        poly(arcPts(cx10, cy10, 10, ang10 + 0.5, 0.9, 8, 11, 0), v.secondary, 1.1 * S10);
        poly(arcPts(cx10, cy10, 10, ang10 + 0.5, 0.45, 8.2, 5, 0), v.core, 1 * S10);
        for (var k10 = 0; k10 < 5; k10++) { var aa = ang10 + (rnd2(f.seed, k10) - .5) * 2, rrr = 10 + rnd2(k10, f.seed) * 5 + pr * 4; dot(P(cx10 + Math.cos(aa) * rrr, cy10 + Math.sin(aa) * rrr, 6 + pr * 6), k10 % 2 ? v.secondary : v.main, 1.1 * S10); }
        g.globalAlpha = 1;
      } else if (f.kind === "crimson_dual_saw_cross") {
        // hd09：左右交替的双道锯齿斩（交叉）
        var S11 = P(f.x, f.y, 9)[2], ang11 = Math.atan2(f.fy, f.fx);
        var order = f.flip ? [1, 0] : [0, 1];
        for (var s11 = 0; s11 < 2; s11++) {
          var idx = order[s11], t0 = s11 * 0.25, lp = (pr - t0) / 0.75;
          if (lp < 0) continue;
          var dir = idx ? -1 : 1;
          var a0 = ang11 + dir * 0.9, a1 = ang11 - dir * 0.9;
          var prog = Math.min(1, lp * 1.8);
          var pts11 = [], N11 = 14;
          for (var k11 = 0; k11 <= N11 * prog; k11++) {
            var t = k11 / N11; var px = -9 + 18 * t, py = dir * (7 - 14 * t);
            var serr = (k11 % 2 ? 1 : -1) * 0.9;
            var wx = f.x + Math.cos(ang11) * (py + 4) - Math.sin(ang11) * (px + serr * 0.6);
            var wy = f.y + Math.sin(ang11) * (py + 4) + Math.cos(ang11) * (px + serr * 0.6);
            pts11.push(P(wx, wy, 10 + dir * 0));
          }
          g.globalAlpha = Math.max(0, 1 - Math.max(0, lp - 0.4) / 0.6);
          poly(pts11, v.main, 2.2 * S11); poly(pts11, v.secondary, 1.1 * S11);
          if (pts11.length > 2) poly(pts11.slice(Math.floor(pts11.length * 0.3), Math.ceil(pts11.length * 0.7)), v.core, 0.8 * S11);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "silver_twin_backstab_x") {
        // hd18：两道交错的银白细刃光
        var S12 = P(f.x, f.y, 9)[2], ang12 = Math.atan2(f.fy, f.fx);
        for (var s12 = 0; s12 < 2; s12++) {
          var dir2 = s12 ? -1 : 1, t02 = s12 * 0.2, lp2 = (pr - t02) / 0.8;
          if (lp2 < 0) continue;
          var prog2 = Math.min(1, lp2 * 2), pts12 = [];
          for (var k12 = 0; k12 <= 10 * prog2; k12++) {
            var t2 = k12 / 10, px2 = -8 + 16 * t2, py2 = dir2 * (7 - 14 * t2);
            pts12.push(P(f.x + Math.cos(ang12) * (py2 + 3) - Math.sin(ang12) * px2, f.y + Math.sin(ang12) * (py2 + 3) + Math.cos(ang12) * px2, 10));
          }
          g.globalAlpha = Math.max(0, 1 - Math.max(0, lp2 - 0.35) / 0.65);
          g.globalAlpha *= 0.5; poly(pts12, v.secondary, 3 * S12); g.globalAlpha *= 2;
          poly(pts12, v.main, 1.3 * S12);
          if (prog2 >= 1 && pts12.length) dot(pts12[pts12.length - 1], v.core, 1.6 * S12);
          g.globalAlpha = 1;
        }
        if (pr > 0.3 && pr < 0.7) { var cc = P(f.x + f.fx * 3, f.y + f.fy * 3, 10); dot(cc, v.core, 2.2 * S12); }
      } else if (f.kind === "dark_crimson_flail_whip") {
        // hd17：短促的暗红抽打轨迹
        var S13 = P(f.x, f.y, 8)[2], ang13 = Math.atan2(f.fy, f.fx) + (f.flip ? -0.4 : 0.4);
        var pts13 = [], prog13 = Math.min(1, pr * 2.2);
        for (var k13 = 0; k13 <= 16 * prog13; k13++) {
          var t3 = k13 / 16, a3 = ang13 - 1.3 + 2.2 * t3, r3 = 8 + 6 * Math.sin(Math.PI * t3) - 2 * t3;
          pts13.push(P(f.x + Math.cos(a3) * r3, f.y + Math.sin(a3) * r3, 7 + 4 * Math.sin(Math.PI * t3)));
        }
        g.globalAlpha = Math.max(0, 1 - Math.max(0, pr - 0.45) / 0.55);
        poly(pts13, v.main, 2.4 * S13); poly(pts13, v.secondary, 1.1 * S13);
        if (pts13.length) { var tip = pts13[pts13.length - 1]; dot(tip, v.core, 1.8 * S13); for (var k13b = 0; k13b < 3; k13b++) dot([tip[0] + (rnd2(f.seed, k13b) - .5) * 6 * S13, tip[1] + (rnd2(k13b, f.seed) - .5) * 6 * S13], v.secondary, 1 * S13); }
        g.globalAlpha = 1;
      } else if (f.kind === "golden_command_ripple") {
        // hd10：金色号令波纹 + 光环范围内脚下金色小标记
        var S14 = P(f.x, f.y, 0)[2];
        for (var w14 = 0; w14 < 2; w14++) {
          var pp = pr - w14 * 0.25; if (pp < 0) continue;
          var rr14 = 3 + pp * 22, pts14 = [];
          for (var i14 = 0; i14 <= 32; i14++) { var a14 = i14 / 32 * TAU; pts14.push(P(f.x + Math.cos(a14) * rr14, f.y + Math.sin(a14) * rr14, 0.5)); }
          g.globalAlpha = Math.max(0, 1 - pp * 1.2); poly(pts14, w14 ? v.secondary : v.main, 1.4 * S14); g.globalAlpha = 1;
        }
        for (var m14 = 0; m14 < 5; m14++) {
          var am = m14 / 5 * TAU + 0.4, rm = 17, mx14 = f.x + Math.cos(am) * rm, my14 = f.y + Math.sin(am) * rm;
          var blink = (Math.floor(f.t * 12) + m14) % 2 ? 1 : 0.6;
          g.globalAlpha = Math.max(0, 1 - pr) * blink;
          var mk = [];
          for (var j14 = 0; j14 <= 10; j14++) { var aj = j14 / 10 * TAU; mk.push(P(mx14 + Math.cos(aj) * 2.2, my14 + Math.sin(aj) * 2.2, 0.4)); }
          poly(mk, v.main, 1 * S14); dot(P(mx14, my14, 0.4), v.core, 1 * S14);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "sacred_rune_ring_debuff") {
        // hd22：圣金符文圆环从脚下扩散 + 目标身上灰色减速标记（沙漏）
        var S15 = P(f.x, f.y, 0)[2];
        for (var w15 = 0; w15 < 2; w15++) {
          var pq = pr - w15 * 0.2; if (pq < 0) continue;
          var rr15 = 4 + pq * 16, pts15 = [];
          for (var i15 = 0; i15 <= 36; i15++) { var a15 = i15 / 36 * TAU; pts15.push(P(f.x + Math.cos(a15) * rr15, f.y + Math.sin(a15) * rr15, 0.5)); }
          g.globalAlpha = Math.max(0, 1 - pq); poly(pts15, v.main, 1.3 * S15); g.globalAlpha = 1;
        }
        var rg = 4 + pr * 16;
        g.globalAlpha = Math.max(0, 1 - pr);
        for (var r15 = 0; r15 < 8; r15++) {
          var ar = r15 / 8 * TAU + pr * 1.5, rx = f.x + Math.cos(ar) * rg, ry = f.y + Math.sin(ar) * rg, q15 = P(rx, ry, 0.6);
          var sz = 1.3 * S15;
          line([q15[0] - sz, q15[1]], [q15[0] + sz, q15[1]], v.core, 1); line([q15[0], q15[1] - sz], [q15[0], q15[1] + sz], v.core, 1);
          if (r15 % 2) dot([q15[0] + sz, q15[1] - sz], v.main, 1);
        }
        g.globalAlpha = 1;
        if (pr > 0.25) {
          var hz = P(f.tx, f.ty, f.tz + 12 + (pr - 0.25) * 4), hs = 3 * S15;
          g.globalAlpha = Math.min(1, (pr - 0.25) * 5) * Math.max(0, 1 - Math.max(0, pr - 0.75) / 0.25);
          line([hz[0] - hs, hz[1] - hs], [hz[0] + hs, hz[1] - hs], v.secondary, 1.2 * S15);
          line([hz[0] - hs, hz[1] + hs], [hz[0] + hs, hz[1] + hs], v.secondary, 1.2 * S15);
          line([hz[0] - hs, hz[1] - hs], [hz[0] + hs, hz[1] + hs], v.secondary, 1.1 * S15);
          line([hz[0] + hs, hz[1] - hs], [hz[0] - hs, hz[1] + hs], v.secondary, 1.1 * S15);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "healing_emerald_crosses") {
        // hd14：脚下绿色圆环 + 上升的绿色十字光点
        var S16 = P(f.x, f.y, 0)[2];
        var pts16 = [];
        for (var i16 = 0; i16 <= 28; i16++) { var a16 = i16 / 28 * TAU; pts16.push(P(f.x + Math.cos(a16) * 10, f.y + Math.sin(a16) * 10, 0.5)); }
        g.globalAlpha = Math.max(0.2, 1 - pr * 0.8) * (0.75 + 0.25 * Math.sin(f.t * 20)); poly(pts16, v.main, 1.3 * S16); g.globalAlpha = 1;
        for (var k16 = 0; k16 < 6; k16++) {
          var ph = pr * 1.3 - k16 * 0.08; if (ph < 0 || ph > 1) continue;
          var a17 = k16 * 2.4 + f.seed, r17 = 4 + (k16 % 3) * 3;
          var q16 = P(f.x + Math.cos(a17) * r17, f.y + Math.sin(a17) * r17, 3 + ph * 22);
          var cs = (1.6 + (k16 % 2) * 0.6) * S16;
          g.globalAlpha = Math.max(0, 1 - ph * 0.9);
          g.fillStyle = k16 % 2 ? v.secondary : v.main;
          g.fillRect(Math.round(q16[0] - cs * 1.5), Math.round(q16[1] - cs / 2), Math.round(cs * 3), Math.max(1, Math.round(cs)));
          g.fillRect(Math.round(q16[0] - cs / 2), Math.round(q16[1] - cs * 1.5), Math.max(1, Math.round(cs)), Math.round(cs * 3));
          g.globalAlpha = 1;
        }
      } else if (f.kind === "heavy_maul_earthshatter") {
        // hd16：落点厚重土黄冲击波 + 碎石块
        var S17 = P(f.x, f.y, 0)[2];
        var rr17 = 3 + pr * 15, pts17 = [];
        for (var i17 = 0; i17 <= 30; i17++) { var a17b = i17 / 30 * TAU; var wob = 1 + ((i17 % 3) - 1) * 0.06; pts17.push(P(f.x + Math.cos(a17b) * rr17 * wob, f.y + Math.sin(a17b) * rr17 * wob, 0.5)); }
        g.globalAlpha = Math.max(0, 1 - pr * 0.9);
        poly(pts17, v.secondary, 3.2 * S17); poly(pts17, v.main, 1.8 * S17); g.globalAlpha = 1;
        if (pr < 0.3) { var c17 = P(f.x, f.y, 0.5); g.fillStyle = v.core; g.beginPath(); g.ellipse(c17[0], c17[1], 4 * S17, 2 * S17, 0, 0, TAU); g.fill(); }
        for (var k17 = 0; k17 < 9; k17++) {
          var a18 = k17 / 9 * TAU + rnd2(f.seed, k17), sp = 6 + rnd2(k17, f.seed) * 10;
          var dxr = Math.cos(a18) * (4 + sp * pr), dyr = Math.sin(a18) * (4 + sp * pr);
          var zr = Math.max(0, 14 * pr * (1.2 - pr * 1.1) * (0.6 + rnd2(f.seed, k17 + 9)));
          var q17 = P(f.x + dxr, f.y + dyr, zr + 1);
          g.globalAlpha = Math.max(0, 1 - pr * 0.8);
          var bs = (1.4 + rnd2(k17, f.seed + 3) * 1.4) * S17;
          g.fillStyle = k17 % 3 === 0 ? v.secondary : k17 % 3 === 1 ? v.main : "#6e5a3a";
          g.fillRect(Math.round(q17[0] - bs / 2), Math.round(q17[1] - bs / 2), Math.max(1, Math.round(bs)), Math.max(1, Math.round(bs * 0.8)));
          g.globalAlpha = 1;
        }
      } else if (f.kind === "cone_flamethrower_stream") {
        // hd11：扇形火焰，末端转黑烟
        var S18 = P(f.x, f.y, f.z)[2], ang18 = Math.atan2(f.fy, f.fx);
        var len = 24, flick = 0.85 + 0.15 * Math.sin(f.t * 40);
        g.globalAlpha = Math.min(1, pr * 6) * Math.max(0, 1 - Math.max(0, pr - 0.7) / 0.3);
        for (var k18 = 0; k18 < 46; k18++) {
          var t4 = rnd2(f.seed + Math.floor(f.t * 24), k18), u4 = rnd2(k18, f.seed);
          var d4 = 2 + t4 * len * flick, spread = (rnd2(k18 + 7, f.seed) - .5) * (1.5 + t4 * 11);
          var px4 = f.x + Math.cos(ang18) * d4 - Math.sin(ang18) * spread, py4 = f.y + Math.sin(ang18) * d4 + Math.cos(ang18) * spread;
          var q18 = P(px4, py4, f.z - 2 + t4 * 2 + u4 * 2);
          var col;
          if (t4 > 0.82) col = (Math.floor(f.t * 20) + k18) % 2 ? "#3a3430" : "#524e4a";
          else if (t4 > 0.55) col = v.secondary;
          else if (t4 < 0.2) col = v.core;
          else col = v.main;
          dot(q18, col, (1.1 + t4 * 1.7) * S18);
        }
        g.globalAlpha = 1;
      } else if (f.kind === "cold_white_sniper_tracer") {
        // hd12：细长亮白弹道线，命中处大爆点
        var A19 = P(f.x, f.y, f.z), B19 = P(f.tx, f.ty, f.tz), S19 = A19[2];
        if (pr < 0.55) {
          g.globalAlpha = 1 - pr / 0.55 * 0.5;
          g.globalAlpha *= 0.5; line(A19, B19, v.secondary, 2.6 * S19); g.globalAlpha *= 2;
          line(A19, B19, v.main, 1 * S19); line(A19, B19, v.core, 0.6 * S19);
          dot(A19, v.secondary, 2 * S19); g.globalAlpha = 1;
        }
        var bp = pr / 1.0, rb = (2 + bp * 6) * S19;
        g.globalAlpha = Math.max(0, 1 - bp * 0.9);
        for (var k19 = 0; k19 < 4; k19++) { var a19 = k19 * Math.PI / 2 + Math.PI / 4 * (k19 % 2); }
        line([B19[0] - rb, B19[1]], [B19[0] + rb, B19[1]], v.main, 1.2 * S19); line([B19[0], B19[1] - rb], [B19[0], B19[1] + rb], v.main, 1.2 * S19);
        var rd = rb * 0.6;
        line([B19[0] - rd, B19[1] - rd], [B19[0] + rd, B19[1] + rd], v.secondary, 1 * S19); line([B19[0] + rd, B19[1] - rd], [B19[0] - rd, B19[1] + rd], v.secondary, 1 * S19);
        dot(B19, v.core, (3 - bp * 1.5) * S19);
        for (var k19b = 0; k19b < 6; k19b++) { var a19b = k19b * 1.05 + f.seed; dot([B19[0] + Math.cos(a19b) * rb * 1.2, B19[1] + Math.sin(a19b) * rb * 0.9], v.secondary, 1 * S19); }
        g.globalAlpha = 1;
      } else if (f.kind === "white_hot_melta_beam") {
        // hd20：短而粗的白热光束，末端融化成亮黄滴落
        var A20 = P(f.x, f.y, f.z), bx = f.x + f.fx * 24, by = f.y + f.fy * 24;
        var B20 = P(bx, by, f.z - 1), S20 = A20[2];
        g.globalAlpha = Math.min(1, pr * 8) * Math.max(0, 1 - Math.max(0, pr - 0.6) / 0.4);
        g.globalAlpha *= 0.45; line(A20, B20, v.secondary, 6 * S20); g.globalAlpha /= 0.45;
        line(A20, B20, v.main, 3.6 * S20); line(A20, B20, v.core, 1.6 * S20);
        dot(A20, v.core, 2.4 * S20);
        g.globalAlpha = 1;
        for (var k20 = 0; k20 < 5; k20++) {
          var dph = pr * 1.2 - k20 * 0.06; if (dph < 0) continue;
          var off = (rnd2(f.seed, k20) - .5) * 6;
          var q20 = P(bx + f.fx * dph * 3 - f.fy * off, by + f.fy * dph * 3 + f.fx * off, Math.max(0.5, f.z - 1 - dph * 12));
          g.globalAlpha = Math.max(0, 1 - dph * 0.8);
          dot(q20, k20 % 2 ? v.secondary : v.main, 1.4 * S20);
          g.globalAlpha = 1;
        }
        if (pr < 0.6) { var rr20 = (3 + pr * 5) * S20; g.globalAlpha = 1 - pr; line([B20[0] - rr20, B20[1]], [B20[0] + rr20, B20[1]], v.main, 1 * S20); line([B20[0], B20[1] - rr20 * .7], [B20[0], B20[1] + rr20 * .7], v.core, 1 * S20); g.globalAlpha = 1; }
      } else if (f.kind === "electric_arc_hex_shield") {
        // hd15：蓝白电弧 + 半透明蓝色六边形护盾
        var S21 = P(f.x, f.y, f.z)[2];
        var hexX = f.tx, hexY = f.ty;
        if (pr < 0.7) {
          var pts21 = [P(f.x, f.y, f.z)], segs = 7;
          for (var k21 = 1; k21 < segs; k21++) {
            var t5 = k21 / segs, jit = (k21 % 2 ? 1 : -1) * (1.5 + 2 * rnd2(f.seed + Math.floor(f.t * 30), k21));
            pts21.push(P(lerp(f.x, hexX, t5) - f.fy * jit, lerp(f.y, hexY, t5) + f.fx * jit, lerp(f.z, 9, t5) + jit * 0.5));
          }
          pts21.push(P(hexX, hexY, 9));
          g.globalAlpha = 0.5; poly(pts21, v.main, 3 * S21); g.globalAlpha = 1;
          poly(pts21, v.secondary, 1.5 * S21); poly(pts21, v.core, 0.7 * S21);
        }
        var hp2 = Math.max(0, (pr - 0.15) / 0.85);
        var rh = 7 + hp2 * 1.5, hx = [];
        for (var i21 = 0; i21 <= 6; i21++) { var a21 = i21 / 6 * TAU + Math.PI / 6; hx.push(P(hexX + Math.cos(a21) * rh, hexY + Math.sin(a21) * rh, 9 + Math.sin(a21) * rh * 0.9)); }
        g.globalAlpha = 0.22 * (1 - hp2 * 0.6);
        g.fillStyle = v.main; g.beginPath(); hx.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
        g.globalAlpha = Math.max(0.2, 1 - hp2 * 0.7);
        poly(hx, v.secondary, 1.2 * S21); g.globalAlpha = 1;
      } else if (f.kind === "servitor_sparks_signal") {
        // hd23：主人头顶信号波纹 + 仆从武器的锈橙火花
        var S22 = P(f.x, f.y, 0)[2];
        for (var w22 = 0; w22 < 3; w22++) {
          var pw = pr * 1.4 - w22 * 0.22; if (pw < 0 || pw > 1) continue;
          var cz = 27 + w22 * 0, rw = 2 + pw * 7, arc22 = [];
          var top = P(f.x, f.y, cz);
          g.globalAlpha = Math.max(0, 1 - pw);
          g.strokeStyle = w22 % 2 ? v.secondary : v.main; g.lineWidth = Math.max(1, 1.1 * S22);
          g.beginPath(); g.ellipse(top[0], top[1] - pw * 3 * S22, rw * S22, rw * 0.45 * S22, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
          g.globalAlpha = 1;
        }
        var sx22 = f.cx + f.fx * 6, sy22 = f.cy + f.fy * 6;
        for (var k22 = 0; k22 < 10; k22++) {
          var dph2 = pr * 1.3 - (k22 % 3) * 0.05; if (dph2 < 0) continue;
          var a22 = Math.atan2(f.fy, f.fx) + (rnd2(f.seed, k22) - .5) * 1.8, sp22 = 4 + rnd2(k22, f.seed) * 10;
          var q22 = P(sx22 + Math.cos(a22) * sp22 * dph2, sy22 + Math.sin(a22) * sp22 * dph2, Math.max(0.5, 9 + (rnd2(f.seed, k22 + 5) - .3) * 10 * dph2 - 8 * dph2 * dph2));
          g.globalAlpha = Math.max(0, 1 - dph2 * 0.8);
          dot(q22, k22 % 3 === 0 ? v.core : k22 % 3 === 1 ? v.main : v.secondary, (k22 % 2 ? 1.1 : 1.6) * S22);
          g.globalAlpha = 1;
        }
        if (pr < 0.35) { var sw = P(sx22, sy22, 9); dot(sw, v.core, 2.2 * S22); }
      } else if (f.kind === "blast") {
        // hd13 / hd19 落点爆炸
        var B23 = P(f.x, f.y, 1), S23 = B23[2], mortar = f.sub === "mortar_high_arc_shell";
        var rb2 = (mortar ? 4 : 5) + pr * (mortar ? 8 : 11);
        if (pr < 0.45) {
          var fb = P(f.x, f.y, 4 + pr * 8);
          g.fillStyle = v.main; g.beginPath(); g.arc(fb[0], fb[1], (mortar ? 4 : 6) * S23 * (1 - pr), 0, TAU); g.fill();
          g.fillStyle = v.secondary; g.beginPath(); g.arc(fb[0], fb[1], (mortar ? 2.6 : 4) * S23 * (1 - pr), 0, TAU); g.fill();
          dot(fb, v.core, 3 * S23 * (1 - pr * 1.5));
        }
        var ring23 = [];
        for (var i23 = 0; i23 <= 26; i23++) { var a23 = i23 / 26 * TAU; ring23.push(P(f.x + Math.cos(a23) * rb2, f.y + Math.sin(a23) * rb2, 0.5)); }
        g.globalAlpha = Math.max(0, 1 - pr * 1.1); poly(ring23, mortar ? v.main : v.secondary, 1.4 * S23); g.globalAlpha = 1;
        for (var k23 = 0; k23 < 12; k23++) {
          var a24 = k23 / 12 * TAU + rnd2(f.seed, k23), rr = rb2 * (0.4 + 0.6 * rnd2(k23, f.seed));
          var zz = 2 + pr * (mortar ? 16 : 12) * (0.5 + rnd2(f.seed, k23 + 2));
          var q23 = P(f.x + Math.cos(a24) * rr * (mortar ? 0.7 : 1), f.y + Math.sin(a24) * rr * (mortar ? 0.7 : 1), zz);
          g.globalAlpha = Math.max(0, 1 - pr);
          var smoke = mortar ? (k23 % 3 !== 0) : (k23 % 4 === 0);
          dot(q23, smoke ? (k23 % 2 ? "#3a3430" : "#524e4a") : (k23 % 2 ? v.main : v.secondary), (smoke ? 2.6 : 1.4) * S23);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "plasma_ring") {
        // hd21：命中炸成蓝色圆环
        var B24 = P(f.x, f.y, f.z), S24 = B24[2], rp = (2 + pr * 9) * S24;
        g.globalAlpha = Math.max(0, 1 - pr * 0.9);
        g.strokeStyle = v.main; g.lineWidth = Math.max(1, 1.8 * S24); g.beginPath(); g.arc(B24[0], B24[1], rp, 0, TAU); g.stroke();
        g.strokeStyle = v.secondary; g.lineWidth = Math.max(1, 0.8 * S24); g.beginPath(); g.arc(B24[0], B24[1], rp * 0.6, 0, TAU); g.stroke();
        if (pr < 0.4) dot(B24, v.core, 3 * S24 * (1 - pr * 2));
        g.globalAlpha = 1;
      } else if (f.kind === "new_muzzle") {
        var A25 = P(f.x, f.y, f.z); dot(A25, f.v.core, 2.4 * A25[2]); dot(A25, f.v.secondary, 1.4 * A25[2]);
      } else if (f.kind === "aerial_cyan_carbine_tracers") {
        // hd24：青蓝斜向下短曳光（短线段沿斜线飞向目标）+ 命中小火花
        var A30 = P(f.x, f.y, f.z), B30 = P(f.tx, f.ty, f.tz), S30 = A30[2];
        var nx30 = -f.fy, ny30 = f.fx;
        if (pr < 0.62) {
          for (var k30 = -1; k30 <= 1; k30++) {
            var dly = (k30 + 1) * 0.08;
            var hd = clamp((pr - dly) / 0.34, 0, 1), tl = clamp(hd - 0.22, 0, 1);
            if (hd <= 0 || hd - tl < 0.03) continue;
            var ox30 = nx30 * k30 * 1.6, oy30 = ny30 * k30 * 1.6;
            var p0 = P(lerp(f.x, f.tx, tl) + ox30, lerp(f.y, f.ty, tl) + oy30, lerp(f.z, f.tz, tl));
            var p1 = P(lerp(f.x, f.tx, hd) + ox30, lerp(f.y, f.ty, hd) + oy30, lerp(f.z, f.tz, hd));
            g.globalAlpha = 0.5; line(p0, p1, v.secondary, 3 * S30); g.globalAlpha = 1;
            line(p0, p1, v.main, 1.8 * S30);
            line([lerp(p0[0], p1[0], .4), lerp(p0[1], p1[1], .4)], p1, v.core, 0.9 * S30);
          }
        }
        if (pr > 0.3) {
          var ip = (pr - 0.3) / 0.7;
          g.globalAlpha = Math.max(0, 1 - ip);
          for (var s30 = 0; s30 < 7; s30++) {
            var a30 = rnd2(f.seed, s30) * TAU, d30 = (2 + rnd2(s30, f.seed) * 6) * ip;
            var q30 = [B30[0] + Math.cos(a30) * d30 * S30, B30[1] + Math.sin(a30) * d30 * S30];
            dot(q30, s30 % 3 === 0 ? v.core : s30 % 3 === 1 ? v.main : v.secondary, (s30 % 2 ? 1.1 : 1.7) * S30);
          }
          if (ip < 0.45) { dot(B30, v.core, 3 * S30); }
          g.globalAlpha = 1;
        }
      } else if (f.kind === "grav_autocannon_barrage") {
        // hd25：黄白密集曳光向下扫
        var A31 = P(f.x, f.y, f.z), S31 = A31[2];
        var px31 = -f.fy, py31 = f.fx;
        for (var k31 = -1; k31 <= 1; k31++) {
          var txx = f.tx + px31 * (f.sweep + k31 * 3.2) + (rnd2(f.seed, k31 + 2) - .5) * 2, tyy = f.ty + py31 * (f.sweep + k31 * 3.2) + (rnd2(k31 + 3, f.seed) - .5) * 2;
          var B31 = P(txx, tyy, 6 + k31 * 3);
          var ddx = B31[0] - A31[0], ddy = B31[1] - A31[1];
          var ph31 = clamp(pr * 1.6 - (k31 + 1) * 0.08, 0, 1), tl31 = Math.max(0, ph31 - 0.38);
          if (ph31 <= 0) continue;
          var q0 = [A31[0] + ddx * tl31, A31[1] + ddy * tl31], q1 = [A31[0] + ddx * ph31, A31[1] + ddy * ph31];
          g.globalAlpha = Math.max(0.2, 1 - pr * 0.6);
          line(q0, q1, v.main, 1.7 * S31); line([lerp(q0[0], q1[0], .45), lerp(q0[1], q1[1], .45)], q1, v.core, 0.8 * S31);
          if (ph31 >= 1) { dot(B31, v.core, 2.2 * S31); dot(B31, v.main, 3.4 * S31 * 0.6); }
        }
        g.globalAlpha = 1;
      } else if (f.kind === "winged_dive_x_slash") {
        // hd26：俯冲路径两道紫红残影 + 穿过怪物时 X 形斩光
        var hs32 = (D.h && D.h.mode_b_scale) || HB.SCALE;
        var zTop = (17 + 22) * HB.K * hs32, zMid = 12, zUp = (17 + 18) * HB.K * hs32;
        var sx0 = f.hx - f.fx * 4, sy0 = f.hy - f.fy * 4;
        var ex = f.tx + f.fx * 16, ey = f.ty + f.fy * 16;
        var path = function (u, side) {
          var x = lerp(sx0, ex, u) - f.fy * side, y = lerp(sy0, ey, u) + f.fx * side;
          var z = u < 0.55 ? lerp(zTop, zMid, u / 0.55) : lerp(zMid, zUp, (u - 0.55) / 0.45);
          return P(x, y, z);
        };
        var S32 = P(f.tx, f.ty, 0)[2];
        var reach = clamp(pr / 0.45, 0, 1);
        var fade = pr < 0.7 ? 1 : Math.max(0, 1 - (pr - 0.7) / 0.3);
        [[-3.5, v.main, 2.4], [3.5, v.secondary, 1.8]].forEach(function (tr) {
          var pts = [], n32 = 14;
          for (var i = 0; i <= n32; i++) pts.push(path(reach * i / n32, tr[0]));
          g.globalAlpha = 0.75 * fade; poly(pts, tr[1], tr[2] * S32);
          g.globalAlpha = 0.5 * fade; if (pts.length > 4) poly(pts.slice(Math.floor(pts.length * 0.6)), v.core, 0.7 * S32);
        });
        g.globalAlpha = 1;
        if (pr > 0.38) {
          var xp = (pr - 0.38) / 0.62, C = P(f.tx, f.ty, zMid + 2);
          var grow = Math.min(1, xp * 4), rx = (5 + 9 * grow) * S32, ry = (6 + 10 * grow) * S32;
          g.globalAlpha = Math.max(0, 1 - xp * 0.9);
          line([C[0] - rx, C[1] - ry], [C[0] + rx, C[1] + ry], v.main, 3.2 * S32);
          line([C[0] - rx, C[1] - ry], [C[0] + rx, C[1] + ry], v.core, 1.1 * S32);
          line([C[0] - rx, C[1] + ry], [C[0] + rx, C[1] - ry], v.secondary, 3.2 * S32);
          line([C[0] - rx, C[1] + ry], [C[0] + rx, C[1] - ry], v.core, 1.1 * S32);
          if (xp < 0.3) dot(C, v.core, 4 * S32);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "laser_target_designation") {
        // hd27：细红色激光线锁定怪物 + 怪物头顶红色菱形标记 + 标记期间弱激光脉冲
        var A33 = P(f.x, f.y, f.z), B33 = P(f.tx, f.ty, f.tz), S33 = A33[2];
        var on = Math.min(1, pr * 8), fade33 = pr < 0.85 ? 1 : Math.max(0, 1 - (pr - 0.85) / 0.15);
        g.globalAlpha = 0.35 * fade33; line(A33, B33, v.secondary, 2.4 * S33);
        g.globalAlpha = 0.95 * fade33 * on; line(A33, B33, v.main, 1 * S33);
        g.globalAlpha = 0.9 * fade33 * on; line(A33, B33, v.core, 0.5 * S33);
        if (f.cx != null) {
          var C33 = P(f.cx, f.cy, f.cz);
          g.globalAlpha = 0.55 * fade33 * on; line(C33, B33, v.secondary, 0.8 * S33);
        }
        dot(B33, v.core, 1.8 * S33);
        // 标记期间偶尔射出弱激光脉冲
        var cyc = (f.t % 0.5) / 0.5;
        if (pr > 0.15 && pr < 0.85 && cyc < 0.25) {
          g.globalAlpha = 0.8 * (1 - cyc / 0.25); line(A33, B33, v.secondary, 2 * S33); line(A33, B33, v.core, 1 * S33);
        }
        g.globalAlpha = 1;
        if (pr > 0.1) {
          var mp33 = pr < 0.85 ? 1 : fade33;
          var bob = Math.sin(f.t * 6) * 1.2;
          var tzTop = D.mon && D.monLayers ? 50 : 40;
          var Dm = P(f.tx, f.ty, tzTop + bob), rw = 5.5 * S33, rh = 7.5 * S33;
          var dia = [[Dm[0], Dm[1] - rh], [Dm[0] + rw, Dm[1]], [Dm[0], Dm[1] + rh], [Dm[0] - rw, Dm[1]], [Dm[0], Dm[1] - rh]];
          g.globalAlpha = 0.28 * mp33; g.fillStyle = v.main; g.beginPath(); dia.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
          g.globalAlpha = 0.95 * mp33; poly(dia, v.main, 1.3 * S33);
          g.globalAlpha = 0.9 * mp33;
          line([Dm[0], Dm[1] - rh - 3 * S33], [Dm[0], Dm[1] - rh - 1 * S33], v.core, 1 * S33);
          line([Dm[0], Dm[1] + rh + 1 * S33], [Dm[0], Dm[1] + rh + 3 * S33], v.core, 1 * S33);
          line([Dm[0] - rw - 3 * S33, Dm[1]], [Dm[0] - rw - 1 * S33, Dm[1]], v.core, 1 * S33);
          line([Dm[0] + rw + 1 * S33, Dm[1]], [Dm[0] + rw + 3 * S33, Dm[1]], v.core, 1 * S33);
          dot(Dm, v.core, 1.6 * S33);
          g.globalAlpha = 1;
        }
      } else if (f.kind === "generic") {
        var B9 = P(f.x, f.y, f.z), S9 = B9[2]; g.globalAlpha = 1 - pr; dot(B9, v.main, (3 + pr * 4) * S9); g.globalAlpha = 1;
      }
    }
    g.restore(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }

  // ---------- 详情 UI ----------
  function syncActSeg() {
    var h = D.h, fly = isFlying(h);
    document.querySelectorAll("#actSeg button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.act === D.act));
      if (b.dataset.act === "walk") b.textContent = fly ? "空中平移" : "走路";
      if (b.dataset.act === "dive") b.hidden = !(h && h.strips && h.strips.dive_0);
    });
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
    if (h.companion) rows.splice(2, 0, ["伴随单位", esc(h.companion.name_zh) + "（" + esc(h.companion.name_en) + "）· 独立切片，随主人动作" + (h.companion.flying ? "，离地 " + h.companion.hover_layers + " 层" : "")]);
    if (isFlying(h) && h.hover_layers != null) rows.splice(h.companion ? 3 : 2, 0, ["离地高度", "离地 " + h.hover_layers + " 层（模型底部以下为空层）· 脚下地面独立阴影" + (h.strips && h.strips.dive_0 ? " · 俯冲时最低 8 层" : "")]);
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
    D.layers = {}; D.loaded = false; D.comp = null;
    $("hub").hidden = true; $("detail").hidden = false; document.body.classList.add("in-detail");
    fillInfo(h); syncActSeg(); syncViewCtrls();
    resizeStage();
    var tok = ++D.loadTok;
    if (ready(h)) {
      $("stageLoading").hidden = false;
      var poses = ["idle", "idle_0", "idle_1", "walk_0", "walk_1", "atk_0", "atk_1", "dive_0", "dive_1", "dive_2"];
      Promise.all(poses.map(function (p) {
        var src = h.strips && h.strips[p];
        if (!src) return Promise.resolve(null);
        return loadStrip(src).then(function (L) { return [p, L]; }).catch(function () { return null; });
      })).then(function (res) {
        if (tok !== D.loadTok) return;
        res.forEach(function (r) { if (r) D.layers[r[0]] = r[1]; });
        D.loaded = true;
        if (!h.companion) { $("stageLoading").hidden = true; prewarm(); return; }
        Promise.all(["idle", "idle_0", "idle_1", "walk_0", "walk_1", "atk_0", "atk_1"].map(function (p) {
          var src = h.companion.strips && h.companion.strips[p];
          if (!src) return Promise.resolve(null);
          return loadStrip(src).then(function (L) { return [p, L]; }).catch(function () { return null; });
        })).then(function (res2) {
          if (tok !== D.loadTok) return;
          var c = {}; res2.forEach(function (r) { if (r) c[r[0]] = r[1]; });
          D.comp = c; $("stageLoading").hidden = true; prewarm();
        });
      });
    } else $("stageLoading").hidden = true;
    window.scrollTo(0, 0);
  }
  // 预热：分帧烘焙当前小人全部动作 × 32 朝向，避免旋转/切动作时卡顿
  function prewarm() {
    var h = D.h; if (!h || !ready(h)) return;
    var eb = Math.round(D.elev), S = D.S * D.zoom, list = [];
    ["idle", "idle_0", "idle_1", "walk_0", "walk_1", "atk_0", "atk_1", "dive_0", "dive_1", "dive_2"].forEach(function (p) { if (D.layers[p]) for (var d = 0; d < HB.NDIR; d++) list.push([p, d]); });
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
      if (D.act === "dive") {
        D.diveT = 0;
        var tp = targetPos(), hp = humanPos(); D.yaw = Math.atan2(tp[0] - hp[0], tp[1] - hp[1]);
      }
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
      var fly = isFlying(D.h);
    $("stageTag").textContent = "MODE B · " + (D.h.mode_b_scale || 0.38) + "× · ELEV " + Math.round(D.elev) + "° · " + ({ idle: fly ? "待机·悬停浮动" : "待机", walk: fly ? "空中平移" : "走路", attack: "攻击", dive: "俯冲" }[D.act] || D.act) + (fly && D.h.hover_layers != null ? " · 离地 " + hoverOf(D.h, curPose()) + " 层" : "");
    }
    if ($("hub") && !$("hub").hidden) {
      CARD_T += dt;
      var b = Math.floor(CARD_T / FLY_IDLE_T) % 2;
      if (b !== cardBob) { cardBob = b; cards.forEach(function (c) { if (isFlying(c.h) && !c.el.hidden) drawCard(c); }); }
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
      window.__humans = { D: D, LIST: LIST, filter: filter, cards: cards, bakeSize: function () { return BAKE.size; }, fire: function () { startAttack(true); }, curPose: curPose, setAct: function (a) { D.act = a; D.attacking = false; if (a === "dive") D.diveT = 0; syncActSeg(); } };
    })
    .catch(function (e) { var p = $("loadErr"); p.hidden = false; p.textContent = "数据加载失败：" + e.message; });
})();
