#!/usr/bin/env python3
"""从第一集 PNG 生成 WebP。需要 Pillow：python3 -m pip install Pillow
用法（在项目根目录）：python3 tools/make-webp.py
更换漫画 PNG 后重新运行此脚本。原图不会被修改。
"""
import os
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("缺少 Pillow，请运行：python3 -m pip install Pillow")

folder = Path(__file__).resolve().parent.parent / "comic" / "ep01"
before = after = 0
failed = False

for number in range(1, 13):
    src = folder / f"ep01_{number:02d}.png"
    dst = src.with_suffix(".webp")
    if not src.is_file():
        print(f"跳过：找不到 {src.name}", file=sys.stderr)
        failed = True
        continue
    temp = None
    try:
        with Image.open(src) as original:
            image = ImageOps.exif_transpose(original)
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA" if "transparency" in image.info else "RGB")
            fd, temp = tempfile.mkstemp(prefix=".webp-", suffix=".tmp", dir=folder)
            os.close(fd)
            image.save(temp, "WEBP", quality=80, method=6)
        os.chmod(temp, 0o644)
        os.replace(temp, dst)
        temp = None
        before += src.stat().st_size
        after += dst.stat().st_size
        print(f"{src.name} -> {dst.name}: {src.stat().st_size:,} -> {dst.stat().st_size:,} 字节")
    except Exception as error:
        print(f"转换失败：{src.name}: {error}", file=sys.stderr)
        failed = True
    finally:
        if temp and os.path.exists(temp):
            os.unlink(temp)

print(f"总计：{before:,} -> {after:,} 字节")
sys.exit(1 if failed else 0)
