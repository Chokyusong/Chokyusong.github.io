"""첫 화면과 작업 카드에 쓰는 작은 그림을 만든다. 원본 화면을 바꾸면 다시 돌린다.

py -3 tools/make_thumbs.py
"""
from pathlib import Path

from PIL import Image

IMG = Path(__file__).resolve().parents[1] / "assets" / "img"
WIDTHS = (480, 960, 1440)
# 작업 → 대표 화면
SOURCES = {
    "aios": "aios/01.webp", "ecosystem": "ecosystem/map.webp", "autoled": "autoled/ui-timeline.webp",
    "viral-agent": "viral-agent/dashboard.webp", "cctv": "cctv/cover.webp", "pdf2obsidian": "pdf2obsidian/gui.webp",
    "enter-payroll": "enter-payroll/cover.webp", "ledger": "ledger/07-app-overview.webp",
    "login-server": "login-server/dashboard.webp", "onicsoft-homepage": "onicsoft-homepage/cover-pc.webp",
    "astra": "astra/home-pc.webp",
}


def shrink(source, target, width):
    with Image.open(source) as im:
        im = im.convert("RGB")
        width = min(width, im.width)
        im.resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(target, "WEBP", quality=80, method=6)


def main():
    (IMG / "home").mkdir(exist_ok=True)
    for slug, source in SOURCES.items():
        for width in WIDTHS:
            shrink(IMG / source, IMG / "home" / f"{slug}-{width}.webp", width)
    shrink(IMG / "ecosystem/map-en.webp", IMG / "home/ecosystem-en-960.webp", 960)
    for i in range(1, 9):
        shrink(IMG / f"aios/{i:02}.webp", IMG / f"aios/{i:02}-m.webp", 1280)


if __name__ == "__main__":
    main()
