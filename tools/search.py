"""검색용 대표 주소, 한국어·영어 짝, 사이트맵."""
from pathlib import Path

SITE = "https://chokyusong.github.io/"


def url(path):
    return SITE + ("" if path == "index.html" else path)


def links(path, english=False):
    """path는 한국어판 주소."""
    ko, en = url(path), url(path.replace(".html", "-en.html"))
    return "\n".join([f'<link rel="canonical" href="{en if english else ko}">',
                      f'<link rel="alternate" hreflang="ko" href="{ko}">',
                      f'<link rel="alternate" hreflang="en" href="{en}">',
                      f'<link rel="alternate" hreflang="x-default" href="{ko}">'])


def write_sitemap(root, paths):
    rows = "".join(f"  <url><loc>{url(p)}</loc></url>\n" for p in paths)
    text = ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "</urlset>\n")
    (Path(root) / "sitemap.xml").write_text(text, encoding="utf-8", newline="\n")
