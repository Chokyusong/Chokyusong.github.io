"""첫 페이지의 작은 자리에 쓰는 줄인 그림을 만든다. 원본 화면이나 대표 그림을 바꾸면 다시 돌린다.

py -3 tools/make_thumbs.py
"""
from pathlib import Path

from PIL import Image

from build import CATS, PROJECTS

IMG = Path(__file__).resolve().parents[1] / "assets" / "img"


def shrink(source, target, width):
    with Image.open(source) as im:
        im = im.convert("RGB")
        width = min(width, im.width)
        im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(target, "WEBP", quality=82, method=6)


def main():
    (IMG / "home").mkdir(exist_ok=True)
    pictures = {p["preview"] for p in PROJECTS if p.get("preview")} | {c[4] for c in CATS if c[4]} | {("ecosystem", "map-en")}
    for slug, name in sorted(pictures):
        shrink(IMG / slug / f"{name}.webp", IMG / "home" / f"{slug}-{name}.webp", 960)
    for i in range(1, 9):
        shrink(IMG / f"aios/{i:02}.webp", IMG / f"aios/{i:02}-m.webp", 1280)


if __name__ == "__main__":
    main()
