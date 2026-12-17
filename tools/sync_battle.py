#!/usr/bin/env python3
"""把「宏大战场混战演示」复制到 battle/index.html。

源：/workspace/cyber-monsters-stack/grand_battle/wasteland-grand-battle-demo.html
唯一改动：若源文件没有 <link rel="icon">，在 <head> 里补一个内联 data: 图标，
避免浏览器去请求站点根目录的 /favicon.ico 产生 404（其余内容逐字节保持不变）。

用法：python3 tools/sync_battle.py [--source PATH]
"""
import argparse, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT = "/workspace/cyber-monsters-stack/grand_battle/wasteland-grand-battle-demo.html"
ICON = ('<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22%3E'
        '%3Crect width=%2216%22 height=%2216%22 rx=%223%22 fill=%22%23241c16%22/%3E%3Crect x=%223%22 y=%224%22 width=%2210%22 height=%228%22 fill=%22%23b5581f%22/%3E'
        '%3Crect x=%225%22 y=%226%22 width=%222%22 height=%222%22 fill=%22%23ffd21a%22/%3E%3Crect x=%229%22 y=%226%22 width=%222%22 height=%222%22 fill=%22%23ffd21a%22/%3E%3C/svg%3E">')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT)
    a = ap.parse_args()
    src = open(a.source, encoding="utf-8").read()
    out = src
    injected = False
    if not re.search(r'<link[^>]+rel=["\']?(?:shortcut )?icon', src, re.I):
        out, n = re.subn(r"(<head[^>]*>)", r"\1\n" + ICON.replace("\\", "\\\\"), src, count=1, flags=re.I)
        injected = n == 1
    os.makedirs(os.path.join(ROOT, "battle"), exist_ok=True)
    dst = os.path.join(ROOT, "battle", "index.html")
    with open(dst, "w", encoding="utf-8", newline="") as f:
        f.write(out)
    sha = lambda b: hashlib.sha256(b.encode("utf-8")).hexdigest()[:16]
    print(f"battle/index.html ← {a.source}")
    print(f"  源 {len(src.encode())} B sha {sha(src)} · 输出 {os.path.getsize(dst)} B · 补图标 {'是' if injected else '否'}")
    # 除图标外与源一致
    assert (out.replace("\n" + ICON, "", 1) if injected else out) == src
    return 0


if __name__ == "__main__":
    sys.exit(main())
