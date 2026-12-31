#!/usr/bin/env python3
"""由 story/ep01-captions.json 生成 comic/ep01/panels.js。
字幕唯一来源是 story/ep01-captions.json；caption 里的换行（\\n）显示为分行。
图片替代文字（alt）取自 story/ep01-storyboard.md 每格的画面说明（去掉台词），找不到时用「第 N 格」。
用法：python3 tools/build-panels.py          重新生成
      python3 tools/build-panels.py --check  只检查两边是否一致（不一致退出码 1）
"""
import json, sys, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "story/ep01-captions.json"
out = root / "comic/ep01/panels.js"
data = json.loads(src.read_text(encoding="utf-8"))
def scenes():
    sb = root / "story/ep01-storyboard.md"
    res = {}
    if not sb.exists(): return res
    for line in sb.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^(\d+)\.\s*[^｜]*｜(.*)$", line)
        if not m: continue
        t = re.sub(r"(?:系统金字|系统字|李瑞丽(?:（[^）]*）)?)?：「[^」]*」[。！]?", "。", m.group(2))
        t = re.split(r"旁白：|李瑞丽(?:（[^）]*）)?：", t)[0]
        t = re.sub(r"（本集完）|系统金字：|系统字：", "", t)
        t = re.sub(r"[：，、\s]*。+", "。", t).strip("：，、。 ") + "。"
        res[int(m.group(1))] = t
    return res
sc = scenes()
panels = [{"src": p["src"],
           "alt": f"第 {p['panel']} 格：{sc[p['panel']]}" if sc.get(p["panel"]) else f"第 {p['panel']} 格",
           "captions": [l for l in p.get("caption", "").split("\n") if l.strip()]}
          for p in sorted(data, key=lambda p: p["panel"])]
text = ("// 自动生成，请勿手改。字幕请改 story/ep01-captions.json，然后运行 python3 tools/build-panels.py。\n"
        "window.EP01_PANELS = " + json.dumps(panels, ensure_ascii=False, indent=2) + ";\n")
if "--check" in sys.argv:
    ok = out.exists() and out.read_text(encoding="utf-8") == text
    print("一致" if ok else "不一致：请运行 python3 tools/build-panels.py"); sys.exit(0 if ok else 1)
out.write_text(text, encoding="utf-8"); print(f"已生成 {out.relative_to(root)}（{len(panels)} 格）")
