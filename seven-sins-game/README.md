# 七宗罪 · 漫剧阅读页

纯静态页面，入口 `index.html`。本地预览：`python3 -m http.server 8000`，也可以直接双击打开。

## 改字幕
- 字幕只改 `story/ep01-captions.json`（一条 caption 里用 `\n` 分行）。
- 改完运行 `python3 tools/build-panels.py`，重新生成 `comic/ep01/panels.js`。
- `panels.js` 是自动生成的，**不要手改**，下次生成会被覆盖。
- 检查两边是否一致：`python3 tools/build-panels.py --check`。
- 图片替代文字取自 `story/ep01-storyboard.md` 每格的画面说明，改了分镜也要重新运行一次。

## 换漫画图
替换 `comic/ep01/ep01_NN.png` 后运行 `python3 tools/make-webp.py`，重新生成 WebP。
