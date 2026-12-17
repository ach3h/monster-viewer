# 废土锈蚀机械怪物 · 角色预览

原创「废土锈蚀机械怪物（Sprite-Stacking 版）」的批次交互预览站。纯静态，所有内容都由 `batches.json` 驱动。所有路径都是相对路径，放在 `https://achlab.top/monsters/` 或其他任意子路径下都能用。

## 结构

```
index.html                 总览页 + 内嵌预览（#batch=01 进入预览，顶部批次切换条）
css/style.css              暗色工业风样式（桌面两列 / 手机单列）
js/app.js                  读取 batches.json 渲染卡片、hash 路由、iframe 预览
batches.json               由 tools/sync_batches.py 生成，请勿手改
batches/batch_XX/
  viewer.html              该批单文件离线交互 HTML（原样复制）
  contact_sheet.webp       总览图原图（WebP）
  contact_sheet_thumb.webp 卡片缩略图（宽 720）
battle/index.html          宏大战场混战演示（32 种 3D 怪物自动混战，单文件离线；人工维护，同步脚本不会改动或删除）
tools/sync_batches.py      增量导入脚本
tools/verify.py            本地 Playwright 验证（桌面 1440×900 + 手机 390×844）
.nojekyll
```

## 增量导入新批次

源目录默认 `/workspace/cyber-monsters-stack/batch_*`。只有同时具备 `cyber-monsters-batch*-viewer.html`、`manifest.json`、`contact_sheet.png`、HTML 完整（以 `</html>` 结尾）、并且 20 秒内没再改动的批次才会被纳入。批次号可以不连续，已导入的批次会保留，内容没变的批次只会重新生成图片。

```bash
python3 tools/sync_batches.py --dry-run     # 看哪些批次可同步
python3 tools/sync_batches.py               # 同步所有已完整的批次
python3 tools/sync_batches.py --only 09     # 只同步指定批次
python3 tools/verify.py                     # 本地验证（加 --url https://achlab.top/monsters --prefix live 测线上），报告和截图写到 /workspace/monster-viewer-release/
```

依赖：Python 3 + Pillow；验证需要 Playwright（优先使用 /usr/bin/google-chrome）。

## 宏大战场混战演示（battle/）

`battle/index.html` 复制自 `/workspace/cyber-monsters-stack/grand_battle/wasteland-grand-battle-demo.html`，部署后访问 https://achlab.top/monsters/battle/ 。
它不归 `sync_batches.py` 管：脚本只写 `batches/` 和 `batches.json`，不会删除 `battle/`。源文件更新后手动重新复制即可：

```bash
cp /workspace/cyber-monsters-stack/grand_battle/wasteland-grand-battle-demo.html battle/index.html
```

## 部署（需用户确认后再执行）

建议目标：阿里云 `/var/www/games/monsters/`（对应 https://achlab.top/monsters/），GitHub 仓库 `ach3h/monster-viewer`（可选 GitHub Pages）。只需上传站点文件：

```bash
tar czf - index.html batches.json .nojekyll css js batches battle | \
  ssh -i /home/box/.ssh/aliyun_deploy_ed25519 admin@43.108.10.135 'mkdir -p /var/www/games/monsters && tar xzf - -C /var/www/games/monsters'
```

部署后检查首页与各批 `viewer.html` 返回 HTTP 200，并在浏览器里确认无报错。
