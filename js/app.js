(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var DATA = null;
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var kb = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : Math.round(n / 1024) + " KB"; };
  var TIER_ORDER = ["S", "M", "L", "XL"];

  function rangeAll(batches) {
    var nums = [];
    batches.forEach(function (b) { b.ids.forEach(function (i) { nums.push(parseInt(i.slice(1), 10)); }); });
    if (!nums.length) return "--";
    nums.sort(function (a, b) { return a - b; });
    var p = function (n) { return "c" + String(n).padStart(3, "0"); };
    return p(nums[0]) + "–" + p(nums[nums.length - 1]);
  }

  function card(b) {
    var tiers = Object.keys(b.tiers).sort(function (a, c) {
      return (TIER_ORDER.indexOf(a) + 99) % 99 - (TIER_ORDER.indexOf(c) + 99) % 99;
    }).map(function (t) { return '<span class="tier">' + esc(t) + ' <i>×' + b.tiers[t] + "</i></span>"; }).join("");
    var shown = b.monsters.slice(0, 6);
    var mons = shown.map(function (m) {
      return '<li title="' + esc(m.id + " " + m.name_zh + " " + m.name_en + (m.attack ? " · " + m.attack : "")) + '"><code>' + esc(m.id) +
        "</code><span>" + esc(m.name_zh) + "</span><em>" + esc(m.name_en) + "</em></li>";
    }).join("");
    var rest = b.monsters.length - shown.length;
    var notes = (b.notes || []).map(function (n) { return '<p class="note">※ ' + esc(n) + "</p>"; }).join("");
    var w = b.thumb_size ? b.thumb_size[0] : 720, h = b.thumb_size ? b.thumb_size[1] : 1120;
    return '<article class="card" data-batch="' + esc(b.id) + '">' +
      '<a class="thumb" href="#batch=' + esc(b.id) + '" aria-label="交互预览第 ' + esc(b.id) + ' 批">' +
      '<span class="badge">BATCH ' + esc(b.id) + "</span>" +
      '<img src="' + esc(b.contact_thumb) + '" alt="第 ' + esc(b.id) + ' 批总览图" width="' + w + '" height="' + h + '" loading="lazy" decoding="async">' +
      '<span class="play-chip">▶ 交互预览</span></a>' +
      '<div class="body">' +
      '<div class="row1"><h3 class="bno">第 ' + esc(b.id) + ' 批<small>' + esc(kb(b.viewer_bytes)) + ' · 单文件离线</small></h3>' +
      '<span class="count">' + b.count + " 只</span></div>" +
      '<div class="range"><b>ID</b>' + esc(b.id_range) + "</div>" +
      '<div class="tiers">' + tiers + "</div>" +
      '<ul class="mons">' + mons + "</ul>" +
      (rest > 0 ? '<div class="more">+ 另外 ' + rest + " 只，进入预览查看全部</div>" : "") + notes +
      '<div class="actions">' +
      '<a class="btn primary" href="#batch=' + esc(b.id) + '" data-preview="' + esc(b.id) + '">▶ 交互预览</a>' +
      '<a class="btn" href="' + esc(b.viewer) + '" target="_blank" rel="noopener" data-open="' + esc(b.id) + '">↗ 独立打开</a>' +
      '<a class="btn ghost" href="' + esc(b.contact_sheet) + '" target="_blank" rel="noopener" title="总览图原图">总览图</a>' +
      "</div></div></article>";
  }

  function renderHub() {
    var bs = DATA.batches;
    $("statBatches").textContent = bs.length;
    $("statMonsters").textContent = DATA.total_monsters;
    $("statRange").textContent = rangeAll(bs);
    $("grid").innerHTML = bs.map(card).join("");
    if (DATA.generated_at) $("genAt").textContent = "SYNC " + DATA.generated_at.replace("T", " ");
    $("vtabs").innerHTML = bs.map(function (b) {
      return '<a class="vtab" role="tab" href="#batch=' + esc(b.id) + '" data-tab="' + esc(b.id) + '">' + esc(b.id) + "<small>" + b.count + "</small></a>";
    }).join("");
  }

  function batchFromHash() {
    var m = /(?:^|[#&])batch=(\d+)/.exec(location.hash);
    if (!m) return null;
    var id = m[1].padStart(2, "0");
    for (var i = 0; i < DATA.batches.length; i++) if (DATA.batches[i].id === id) return DATA.batches[i];
    return null;
  }

  var current = null;
  function route() {
    if (!DATA) return;
    var b = batchFromHash();
    var frame = $("frame");
    if (!b) {
      current = null;
      document.body.classList.remove("in-viewer");
      $("viewer").hidden = true; $("hub").hidden = false;
      frame.removeAttribute("src");
      document.title = DATA.project;
      return;
    }
    $("hub").hidden = true; $("viewer").hidden = false;
    document.body.classList.add("in-viewer");
    if (current !== b.id) {
      current = b.id;
      $("vloading").hidden = false;
      frame.style.visibility = "hidden";
      frame.src = b.viewer;
    }
    $("openNew").href = b.viewer;
    $("vmeta").textContent = b.count + " 只 · " + b.id_range;
    document.title = "第 " + b.id + " 批 · " + DATA.project;
    [].forEach.call(document.querySelectorAll(".vtab"), function (t) {
      var on = t.getAttribute("data-tab") === b.id;
      t.setAttribute("aria-selected", on ? "true" : "false");
      if (on && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "center" });
    });
  }

  $("frame").addEventListener("load", function () {
    if (!this.getAttribute("src")) return;
    $("vloading").hidden = true; this.style.visibility = "visible";
    try { this.contentWindow.focus(); } catch (e) {}
  });
  $("backBtn").addEventListener("click", function (e) {
    e.preventDefault();
    history.pushState(null, "", location.pathname + location.search);
    route();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && current) $("backBtn").click();
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);

  fetch("./batches.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("batches.json HTTP " + r.status); return r.json(); })
    .then(function (d) { DATA = d; window.MONSTERS = d; renderHub(); route(); document.body.setAttribute("data-ready", "1"); })
    .catch(function (e) { var el = $("loadErr"); el.hidden = false; el.textContent = "数据加载失败：" + e.message; });
})();
