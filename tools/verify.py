#!/usr/bin/env python3
"""本地验证：起临时静态服务，用 Playwright 在桌面 1440x900 与手机 390x844 下实测总览页与每一批的内嵌预览。

用法：python3 tools/verify.py [--out /workspace/monster-viewer-release] [--prefix local]
      python3 tools/verify.py --url https://achlab.top/monsters --prefix live   # 测线上
退出码 0 = 全部通过。
"""
import argparse, functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIEWPORTS = {"desktop": {"width": 1440, "height": 900}, "mobile": {"width": 390, "height": 844}}
MOBILE_UA = ("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 "
             "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
INIT = "window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message||e)));addEventListener('unhandledrejection',e=>__errs.push('rej:'+String(e.reason)));"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def check_imgs(pg):
    return pg.evaluate("[...document.images].map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}))")


CANVAS_JS = """() => [...document.querySelectorAll('canvas')].filter(c => c.offsetParent !== null && c.width > 0 && c.height > 0).map(c => {
  const b = c.getBoundingClientRect(), p = c.parentElement.getBoundingClientRect();
  const sx = b.width / c.width, sy = b.height / c.height;
  return {id: c.id, px: [c.width, c.height], css: [+b.width.toFixed(2), +b.height.toFixed(2)],
          aspect_px: +(c.width / c.height).toFixed(4), aspect_css: +(b.width / b.height).toFixed(4),
          sx: +sx.toFixed(4), sy: +sy.toFixed(4),
          inside: b.left >= p.left - 1 && b.right <= p.right + 1 && b.top >= p.top - 1 && b.bottom <= p.bottom + 1};
})"""


def canvas_ok(cs):
    return bool(cs) and all(abs(c["sx"] - c["sy"]) < 0.01 and abs(c["aspect_px"] - c["aspect_css"]) / c["aspect_px"] < 0.01
                            and abs(c["sx"] - round(c["sx"])) < 0.01 and round(c["sx"]) >= 1 and c["inside"] for c in cs)


def check_battle(ctx, base, name, out, prefix, cons, perr, bad):
    """宏大战场混战演示 ./battle/：200、加载完成、canvas 有画面、1:1 无变形、0 报错"""
    c0, p0, b0 = len(cons), len(perr), len(bad)
    pg = ctx.new_page()
    pg.on("console", lambda m: cons.append(f"[battle {m.type}] {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: perr.append("battle: " + str(e)))
    pg.on("response", lambda r: bad.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    resp = pg.goto(base + "/battle/", wait_until="load")
    r = {"status": resp.status if resp else None}
    pg.wait_for_function("getComputedStyle(document.getElementById('loading')).display === 'none'", timeout=60000)
    time.sleep(4)  # 让混战跑几秒
    r["title"] = pg.title()
    r["load_failed"] = "加载失败" in pg.inner_text("#loading")
    r["canvas"] = pg.evaluate(CANVAS_JS)
    r["canvas_ok"] = canvas_ok(r["canvas"])
    # 画面非空：采样像素的颜色种类
    r["distinct_colors"] = pg.evaluate("""() => { const c = [...document.querySelectorAll('canvas')].find(x => x.offsetParent !== null);
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] << 16 | d[i+1] << 8 | d[i+2]); return s.size; }""")
    r["errs"] = pg.evaluate("window.__errs")
    pg.screenshot(path=os.path.join(out, f"{prefix}-{name}-battle.png"))
    r["console_errors"], r["page_errors"], r["bad_responses"] = cons[c0:], perr[p0:], bad[b0:]
    r["ok"] = (r["status"] == 200 and not r["load_failed"] and r["canvas_ok"] and r["distinct_colors"] > 50
               and not r["errs"] and not r["console_errors"] and not r["page_errors"] and not r["bad_responses"])
    pg.close()
    return r


def run_viewport(browser, base, name, vp, data, out, prefix):
    ctx = browser.new_context(viewport=vp, device_scale_factor=1 if name == "desktop" else 2,
                              is_mobile=name == "mobile", has_touch=name == "mobile",
                              user_agent=MOBILE_UA if name == "mobile" else None)
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    cons, perr, bad, viewer_status = [], [], [], {}
    pg.on("console", lambda m: cons.append(f"[{m.type}] {m.text} @ {m.location.get('url','')}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: perr.append(str(e)))
    def on_resp(r):
        if r.status >= 400:
            bad.append(f"{r.status} {r.url}")
        if r.url.endswith("/viewer.html"):
            viewer_status[r.url.split("/batches/")[-1]] = r.status
    pg.on("response", on_resp)
    pg.on("requestfailed", lambda r: bad.append(f"FAILED {r.url} {r.failure}"))

    res = {"viewport": vp}
    pg.goto(base + "/", wait_until="networkidle")
    pg.wait_for_selector("body[data-ready='1'] .card")
    pg.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager')")
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); time.sleep(0.8)
    pg.evaluate("window.scrollTo(0, 0)"); time.sleep(0.3)
    pg.wait_for_function("[...document.images].every(i => i.complete)", timeout=20000)
    imgs = check_imgs(pg)
    hub = {
        "cards": pg.locator(".card").count(),
        "card_ids": pg.evaluate("[...document.querySelectorAll('.card')].map(c => c.dataset.batch)"),
        "stat_batches": pg.inner_text("#statBatches"),
        "stat_monsters": pg.inner_text("#statMonsters"),
        "stat_range": pg.inner_text("#statRange"),
        "card_counts": pg.evaluate("[...document.querySelectorAll('.card .count')].map(e => e.textContent)"),
        "card_ranges": pg.evaluate("[...document.querySelectorAll('.card .range')].map(e => e.textContent.replace(/^ID/,''))"),
        "imgs_total": len(imgs),
        "imgs_broken": [i["src"] for i in imgs if not i["ok"]],
        "columns": pg.evaluate("getComputedStyle(document.getElementById('grid')).gridTemplateColumns.split(' ').length"),
        "h_overflow": pg.evaluate("document.documentElement.scrollWidth > innerWidth"),
        "last_card": pg.evaluate("""() => {
          const g = document.getElementById('grid').getBoundingClientRect();
          const cs = [...document.querySelectorAll('.card')]; const c = cs[cs.length-1].getBoundingClientRect();
          const prev = cs.length > 1 ? cs[cs.length-2].getBoundingClientRect() : c;
          return {n: cs.length, width: Math.round(c.width), grid_width: Math.round(g.width), left: Math.round(c.left - g.left),
                  height: Math.round(c.height), prev_height: Math.round(prev.height)};
        }"""),
        "battle_href": pg.get_attribute("#battleLink", "href") if pg.locator("#battleLink").count() else None,
        "open_hrefs": pg.evaluate("[...document.querySelectorAll('[data-open]')].map(a => a.getAttribute('href'))"),
    }
    exp = [b["id"] for b in data["batches"]]
    hub["ok"] = (hub["cards"] == len(exp) and hub["card_ids"] == exp and not hub["imgs_broken"]
                 and hub["stat_batches"] == str(len(exp)) and hub["stat_monsters"] == str(data["total_monsters"])
                 and hub["columns"] == (2 if name == "desktop" else 1) and not hub["h_overflow"]
                 and all(h.startswith("./batches/") for h in hub["open_hrefs"])
                 and (hub["battle_href"] == "./battle/" or not os.path.exists(os.path.join(ROOT, "battle"))))
    lc = hub["last_card"]
    if name == "desktop" and lc["n"] % 2 == 1:
        hub["last_card"]["full_row"] = abs(lc["width"] - lc["grid_width"]) <= 2 and lc["left"] == 0
        hub["last_card"]["not_taller_than_neighbor"] = lc["height"] <= lc["prev_height"] + 2
        hub["ok"] = hub["ok"] and hub["last_card"]["full_row"] and hub["last_card"]["not_taller_than_neighbor"]
    res["hub"] = hub
    pg.screenshot(path=os.path.join(out, f"{prefix}-{name}-hub.png"), full_page=True)

    views = []
    for i, b in enumerate(data["batches"]):
        c0, p0 = len(cons), len(perr)
        if i == 0:
            pg.click(f'.card[data-batch="{b["id"]}"] [data-preview]')   # 卡片入口
        else:
            pg.click(f'.vtab[data-tab="{b["id"]}"]')                    # 顶部切换条
        pg.wait_for_function(f"location.hash === '#batch={b['id']}'")
        pg.wait_for_function("document.getElementById('vloading').hidden", timeout=30000)
        fr = pg.frame_locator("#frame")
        frame = pg.frame(url=lambda u, bid=b["id"]: u.endswith(f"/batch_{bid}/viewer.html"))
        time.sleep(1.5)  # 让观察器跑几帧动画
        v = {"id": b["id"], "status": viewer_status.get(f"batch_{b['id']}/viewer.html")}
        v["frame_title"] = frame.title() if frame else None
        v["frame_canvases"] = frame.evaluate("document.querySelectorAll('canvas').length") if frame else 0
        v["frame_errs"] = frame.evaluate("window.__errs") if frame else ["no frame"]
        # canvas 1:1 check: CSS box aspect == backing-store aspect, same integer scale on x/y, fully inside its container
        v["canvas"] = frame.evaluate("""() => [...document.querySelectorAll('canvas')].filter(c => c.offsetParent !== null && c.width > 0 && c.height > 0).map(c => {
          const b = c.getBoundingClientRect(), p = c.parentElement.getBoundingClientRect();
          const sx = b.width / c.width, sy = b.height / c.height;
          return {id: c.id, px: [c.width, c.height], css: [+b.width.toFixed(2), +b.height.toFixed(2)],
                  aspect_px: +(c.width / c.height).toFixed(4), aspect_css: +(b.width / b.height).toFixed(4),
                  sx: +sx.toFixed(4), sy: +sy.toFixed(4),
                  inside: b.left >= p.left - 1 && b.right <= p.right + 1 && b.top >= p.top - 1 && b.bottom <= p.bottom + 1};
        })""") if frame else []
        v["canvas_ok"] = bool(v["canvas"]) and all(abs(c["sx"] - c["sy"]) < 0.01 and abs(c["aspect_px"] - c["aspect_css"]) / c["aspect_px"] < 0.01
                                                    and abs(c["sx"] - round(c["sx"])) < 0.01 and round(c["sx"]) >= 1 and c["inside"] for c in v["canvas"])
        v["selected_tab"] = pg.evaluate("document.querySelector('.vtab[aria-selected=true]')?.dataset.tab")
        v["open_new"] = pg.get_attribute("#openNew", "href")
        v["layout"] = pg.evaluate("""() => {
          const bar = document.querySelector('.vbar').getBoundingClientRect();
          const f = document.getElementById('frame').getBoundingClientRect();
          const se = document.scrollingElement;
          return {bar_h: Math.round(bar.height), frame_top: Math.round(f.top), frame_bottom: Math.round(f.bottom),
                  frame_w: Math.round(f.width), vh: innerHeight, vw: innerWidth,
                  outer_scroll: se.scrollHeight > innerHeight + 1 || se.scrollWidth > innerWidth + 1};
        }""")
        L = v["layout"]
        v["console_errors"] = cons[c0:]
        v["page_errors"] = perr[p0:]
        v["ok"] = (v["status"] == 200 and v["frame_canvases"] > 0 and v["canvas_ok"] and not v["frame_errs"] and not v["console_errors"]
                   and not v["page_errors"] and v["selected_tab"] == b["id"] and v["open_new"] == b["viewer"]
                   and abs(L["frame_top"] - L["bar_h"]) <= 2 and abs(L["frame_bottom"] - L["vh"]) <= 1
                   and L["frame_w"] == L["vw"] and not L["outer_scroll"])
        if name == "desktop" and b["id"] == data["batches"][0]["id"]:
            pg.screenshot(path=os.path.join(out, f"{prefix}-desktop-viewer.png"))
        if name == "mobile" and b["id"] == data["batches"][0]["id"]:
            pg.screenshot(path=os.path.join(out, f"{prefix}-mobile-viewer.png"))
        views.append(v)
    res["viewers"] = views

    pg.click("#backBtn")
    pg.wait_for_selector("#hub:not([hidden]) .card")
    res["back_to_hub"] = {"ok": pg.locator(".card").count() == len(exp) and pg.evaluate("location.hash") == ""
                          and pg.evaluate("!document.getElementById('frame').getAttribute('src')")}
    # 直接带 hash 深链打开
    p2 = ctx.new_page()
    p2.on("console", lambda m: cons.append(f"[deep-link {m.type}] {m.text}") if m.type == "error" else None)
    p2.on("pageerror", lambda e: perr.append("deep-link: " + str(e)))
    p2.on("response", lambda r: bad.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    p2.goto(base + "/#batch=" + exp[-1], wait_until="load")
    p2.wait_for_function("document.getElementById('vloading').hidden", timeout=30000)
    res["deep_link"] = {"url": "/#batch=" + exp[-1], "ok": p2.evaluate("document.querySelector('.vtab[aria-selected=true]')?.dataset.tab") == exp[-1]
                        and p2.evaluate("document.getElementById('hub').hidden")}
    time.sleep(0.8)
    p2.close()
    if os.path.exists(os.path.join(ROOT, "battle", "index.html")):
        res["battle"] = check_battle(ctx, base, name, out, prefix, cons, perr, bad)
    res["console_errors"], res["page_errors"], res["bad_responses"] = cons, perr, bad
    res["pass"] = (hub["ok"] and all(v["ok"] for v in views) and res["back_to_hub"]["ok"] and res["deep_link"]["ok"]
                   and res.get("battle", {"ok": True})["ok"]
                   and not cons and not perr and not bad)
    ctx.close()
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/workspace/monster-viewer-release")
    ap.add_argument("--prefix", default="local")
    ap.add_argument("--url", default="", help="测线上地址（如 https://achlab.top/monsters），不起本地服务")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    data = json.load(open(os.path.join(ROOT, "batches.json"), encoding="utf-8"))
    httpd = None if a.url else serve()
    base = a.url.rstrip("/") if a.url else f"http://127.0.0.1:{httpd.server_address[1]}"
    report = {"base": base, "batches": [b["id"] for b in data["batches"]], "total_monsters": data["total_monsters"],
              "time": time.strftime("%Y-%m-%d %H:%M:%S %z")}
    try:
        with sync_playwright() as p:
            exe = next((x for x in ("/usr/bin/google-chrome", "/usr/bin/chromium") if os.path.exists(x)), None)
            br = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
            for name, vp in VIEWPORTS.items():
                report[name] = run_viewport(br, base, name, vp, data, a.out, a.prefix)
            br.close()
    finally:
        if httpd:
            httpd.shutdown(); httpd.server_close()
    report["server_closed"] = httpd is not None
    report["pass"] = all(report[n]["pass"] for n in VIEWPORTS)
    with open(os.path.join(a.out, f"{a.prefix}-verify.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    for n in VIEWPORTS:
        r = report[n]
        print(f"{n}: pass={r['pass']} cards={r['hub']['cards']} imgs={r['hub']['imgs_total']} broken={len(r['hub']['imgs_broken'])} "
              f"viewers_ok={sum(v['ok'] for v in r['viewers'])}/{len(r['viewers'])} console={len(r['console_errors'])} "
              f"pageerr={len(r['page_errors'])} bad={len(r['bad_responses'])}")
    print("PASS" if report["pass"] else "FAIL")
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
