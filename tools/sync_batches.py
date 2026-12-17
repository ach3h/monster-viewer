#!/usr/bin/env python3
"""增量导入「废土锈蚀机械怪物」批次到角色预览站。

扫描 SOURCE/batch_*，只纳入「已完整生成」的批次：同时具备
  cyber-monsters-batch*-viewer.html、manifest.json、contact_sheet.png，
且 HTML 以 </html> 结尾、manifest 可解析、三个文件在最近 --settle 秒内没有被改动
（防止把正在生成的半成品同步进来）。批次号可以不连续。

产物（相对站点根目录）：
  batches/batch_XX/viewer.html             交互 HTML 原样复制
  batches/batch_XX/contact_sheet.webp      总览图 WebP 原图
  batches/batch_XX/contact_sheet_thumb.webp 卡片缩略图
  batches.json                             由各批 manifest.json 生成

保留目录：脚本只写 batches/batch_XX/ 与 batches.json，从不删除文件；
站点根目录下的 battle/（宏大战场混战演示，battle/index.html）等其他内容不会被改动或删除。

用法：
  python3 tools/sync_batches.py                 # 同步所有已完整的批次
  python3 tools/sync_batches.py --only 05,06    # 只同步指定批次（其余保留在 batches.json 里）
  python3 tools/sync_batches.py --dry-run       # 只打印扫描结果
"""
import argparse, glob, hashlib, json, os, re, shutil, sys, time
from datetime import datetime, timezone

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SOURCE = "/workspace/cyber-monsters-stack"
PRESERVE = ("battle",)  # 站点根目录下由人工维护、同步时绝不触碰的目录
THUMB_W = 720
FULL_MAX_W = 1800


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def id_runs(ids):
    """['c000','c001','c003'] -> 'c000–c001 · c003'（如实反映不连续编号）"""
    nums = sorted(int(i[1:]) for i in ids if re.fullmatch(r"c\d+", i))
    runs, start, prev = [], None, None
    for n in nums:
        if start is None:
            start = prev = n
        elif n == prev + 1:
            prev = n
        else:
            runs.append((start, prev)); start = prev = n
    if start is not None:
        runs.append((start, prev))
    fmt = lambda n: f"c{n:03d}"
    return " · ".join(fmt(a) if a == b else f"{fmt(a)}–{fmt(b)}" for a, b in runs)


def normalize_monster(x):
    return {
        "id": x["id"],
        "name_zh": x.get("name_zh") or x.get("zh") or "",
        "name_en": x.get("name_en") or x.get("en") or "",
        "tier": x.get("tier") or x.get("size_class") or "",
        "layers": x.get("layers"),
        "voxels": x.get("voxels"),
        **({"attack": x["attack"]} if x.get("attack") else {}),
    }


def check_batch(d, settle):
    """返回 (info, None) 或 (None, 原因)"""
    htmls = sorted(glob.glob(os.path.join(d, "cyber-monsters-batch*-viewer.html")))
    man = os.path.join(d, "manifest.json")
    sheet = os.path.join(d, "contact_sheet.png")
    missing = [n for n, ok in (("viewer.html", bool(htmls)), ("manifest.json", os.path.isfile(man)), ("contact_sheet.png", os.path.isfile(sheet))) if not ok]
    if missing:
        return None, "缺少 " + "、".join(missing)
    html = htmls[0]
    newest = max(os.path.getmtime(p) for p in (html, man, sheet))
    if time.time() - newest < settle:
        return None, f"文件 {int(time.time() - newest)} 秒前刚改动，可能仍在生成"
    with open(html, "rb") as f:
        f.seek(max(0, os.path.getsize(html) - 64))
        if b"</html>" not in f.read().lower():
            return None, "HTML 不完整（未以 </html> 结尾）"
    try:
        m = json.load(open(man, encoding="utf-8"))
    except Exception as e:
        return None, f"manifest.json 解析失败：{e}"
    lst = m.get("monsters") or m.get("models")
    if not isinstance(lst, list) or not lst:
        return None, "manifest.json 中没有 monsters/models 列表"
    return {"html": html, "manifest": m, "list": lst, "sheet": sheet}, None


def build_entry(num, info, outdir):
    m, lst, html = info["manifest"], info["list"], info["html"]
    monsters = [normalize_monster(x) for x in lst]
    ids = [x["id"] for x in monsters]
    os.makedirs(outdir, exist_ok=True)
    dst_html = os.path.join(outdir, "viewer.html")
    copied = not (os.path.exists(dst_html) and sha(dst_html) == sha(html))
    if copied:
        shutil.copyfile(html, dst_html)
    im = Image.open(info["sheet"])
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    full = im if im.width <= FULL_MAX_W else im.resize((FULL_MAX_W, round(im.height * FULL_MAX_W / im.width)), Image.LANCZOS)
    full.save(os.path.join(outdir, "contact_sheet.webp"), "WEBP", quality=84, method=6)
    th = im.resize((THUMB_W, round(im.height * THUMB_W / im.width)), Image.LANCZOS)
    th.save(os.path.join(outdir, "contact_sheet_thumb.webp"), "WEBP", quality=80, method=6)
    title = ""
    with open(html, encoding="utf-8", errors="replace") as f:
        mt = re.search(r"<title>(.*?)</title>", f.read(4096), re.S)
        if mt:
            title = mt.group(1).strip()
    tiers = {}
    for x in monsters:
        tiers[x["tier"] or "?"] = tiers.get(x["tier"] or "?", 0) + 1
    rel = f"./batches/batch_{num}"
    entry = {
        "id": num,
        "title": title,
        "count": len(monsters),
        "id_range": id_runs(ids),
        "ids": ids,
        "tiers": tiers,
        "voxels": sum(x["voxels"] or 0 for x in monsters),
        "palette": m.get("palette", ""),
        "viewer": f"{rel}/viewer.html",
        "viewer_bytes": os.path.getsize(dst_html),
        "contact_sheet": f"{rel}/contact_sheet.webp",
        "contact_thumb": f"{rel}/contact_sheet_thumb.webp",
        "thumb_size": [th.width, th.height],
        "source_sheet_size": [im.width, im.height],
        "notes": [str(s) for s in (m.get("skipped") or [])],
        "monsters": monsters,
        "source_sha256": sha(html)[:16],
        "source_sheet_sha256": sha(info["sheet"])[:16],
    }
    if isinstance(m.get("count"), int) and m["count"] != len(monsters):
        entry["notes"].append(f"manifest.count={m['count']} 与列表长度 {len(monsters)} 不一致")
    return entry, copied


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE)
    ap.add_argument("--only", default="", help="逗号分隔的批次号，如 05,06")
    ap.add_argument("--settle", type=int, default=20, help="文件需静置的秒数")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    only = {s.strip().zfill(2) for s in a.only.split(",") if s.strip()}

    out_json = os.path.join(ROOT, "batches.json")
    existing = {}
    if os.path.exists(out_json):
        existing = {b["id"]: b for b in json.load(open(out_json, encoding="utf-8")).get("batches", [])}

    found, skipped = {}, []
    for d in sorted(glob.glob(os.path.join(a.source, "batch_*"))):
        mm = re.fullmatch(r"batch_(\d+)", os.path.basename(d))
        if not mm or not os.path.isdir(d):
            continue
        num = mm.group(1).zfill(2)
        if only and num not in only:
            continue
        info, why = check_batch(d, a.settle)
        if info:
            found[num] = info
        else:
            skipped.append((num, why))

    for num, why in skipped:
        print(f"  跳过 batch_{num}：{why}")
    if a.dry_run:
        print("可同步：", ", ".join(sorted(found)) or "无")
        return 0

    batches = dict(existing)
    preserved = [p for p in PRESERVE if os.path.exists(os.path.join(ROOT, p))]
    for num in sorted(found):
        entry, copied = build_entry(num, found[num], os.path.join(ROOT, "batches", f"batch_{num}"))
        status = "新增" if num not in existing else ("更新" if copied or existing[num].get("source_sha256") != entry["source_sha256"] or existing[num].get("source_sheet_sha256") not in (None, entry["source_sheet_sha256"]) else "未变")
        batches[num] = entry
        print(f"  batch_{num}: {status} · {entry['count']} 只 · {entry['id_range']} · HTML {entry['viewer_bytes']/1024:.1f} KB")

    ordered = [batches[k] for k in sorted(batches, key=int)]
    all_ids = [i for b in ordered for i in b["ids"]]
    dup = sorted({i for i in all_ids if all_ids.count(i) > 1})
    data = {
        "project": "废土锈蚀机械怪物 · 角色预览",
        "project_en": "Wasteland Rust Monsters · Sprite-Stacking Viewer",
        "generated_at": datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds"),
        "total_batches": len(ordered),
        "total_monsters": len(all_ids),
        "duplicate_ids": dup,
        "batches": ordered,
    }
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"batches.json：{len(ordered)} 批 · {len(all_ids)} 只" + (f" · 重复编号 {dup}" if dup else ""))
    for p in preserved:
        assert os.path.exists(os.path.join(ROOT, p)), f"保留目录 {p}/ 丢失"
        print(f"保留目录 {p}/ 未改动")
    return 0


if __name__ == "__main__":
    sys.exit(main())
