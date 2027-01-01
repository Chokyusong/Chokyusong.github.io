"""Build English counterparts without depending on a browser or a translation service."""
import json
import re
from pathlib import Path
from lxml import html

TEXT = json.loads(Path(__file__).with_name("en.json").read_text(encoding="utf-8"))
KOREAN = re.compile("[가-힣]")
MISSING = set()


def translate(value):
    if not value or not KOREAN.search(value):
        return value
    key = value.strip()
    if key not in TEXT:
        MISSING.add(key)
        return value
    return value.replace(key, TEXT[key])


def render(source, filename):
    root = html.fromstring(source)
    root.set("lang", "en")
    for el in root.iter():
        if not isinstance(el.tag, str) or el.tag in ("script", "style"):
            continue
        el.text = translate(el.text)
        el.tail = translate(el.tail)
        if el.tag in ("b", "strong", "em") and el.tail:
            el.tail = re.sub(r"^ +([.,])", r"\1", el.tail)
        for name, value in el.items():
            el.set(name, translate(value).replace("/ecosystem/map.webp", "/ecosystem/map-en.webp"))
        if el.tag != "a":
            continue
        url = el.get("href", "")
        if el.get("class") == "lang-switch":
            el.set("href", filename)
            el.set("hreflang", "ko")
            el.set("aria-label", "한국어")
            el.text = "KO"
        elif url == "resume-en.html":
            el.set("href", "resume.html")
            el.set("lang", "ko")
            el.text = "이력서 (한국어)"
        elif re.fullmatch(r"(?:\.\./|work/)?[\w-]+\.html(?:#.*)?", url):
            el.set("href", url.replace(".html", "-en.html"))
        elif url.endswith("portfolio.pdf") and el.text == "PDF":
            el.text = "PDF (KO)"
    for link in root.xpath("//link[@rel='canonical']"):
        link.set("href", root.xpath("//link[@rel='alternate'][@hreflang='en']/@href")[0])
    for title in root.xpath("//h1[@class='case-title']//span[not(*)]"):
        if title.text == "Websites":
            title.text = "Website"
    result = html.tostring(root, encoding="unicode", doctype="<!doctype html>")
    return result.replace("viewbox=", "viewBox=").replace("preserveaspectratio=", "preserveAspectRatio=")
