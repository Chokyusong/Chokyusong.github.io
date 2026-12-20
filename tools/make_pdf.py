# -*- coding: utf-8 -*-
"""print.html(포트폴리오)과 resume.html·resume-en.html(이력서)을 A4 PDF로 찍는다. 창 없이(headless) 돌린다.

    py -3 tools/make_pdf.py
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
JOBS = [("print.html", ROOT / "assets" / "cho-kyusong-portfolio.pdf", "조규송 · AI Builder · chokyusong.github.io"),
        ("resume.html", ROOT / "assets" / "cho-kyusong-resume.pdf", "조규송 이력서 · chokyusong.github.io"),
        ("resume-en.html", ROOT / "assets" / "cho-kyusong-resume-en.pdf", "Cho Kyusong · Resume · chokyusong.github.io")]


def foot(label):
    return ('<div style="width:100%;font-size:7pt;color:#8a929b;padding:0 14mm;display:flex;justify-content:space-between;'
            f'font-family:sans-serif"><span>{label}</span>'
            '<span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>')


def render_sessions(browser):
    """Print the same fictional desktop demo that appears in the HTML case study."""
    page = browser.new_page(viewport={"width": 1440, "height": 960}, device_scale_factor=2, reduced_motion="reduce")
    page.route("https://**/*", lambda route: route.abort())
    page.goto((ROOT / "work/aios.html").as_uri(), wait_until="load")
    page.evaluate("document.fonts.ready")
    demo = page.locator("[data-sessions]")
    demo.evaluate("el => { el.style.width = '462px'; el.style.justifySelf = 'center' }")
    demo.screenshot(path=str(ROOT / "assets/img/aios/session-status.png"), animations="disabled")
    page.close()


def render(browser, src, out, label):
    if pathlib.Path(src).name == "print.html":
        render_sessions(browser)
    page = browser.new_page()
    page.goto(pathlib.Path(src).resolve().as_uri(), wait_until="networkidle")
    page.emulate_media(media="print")
    page.evaluate("document.fonts.ready")
    # Keep the local checkout path out of the shareable resumes.
    page.evaluate("""() => {
      for (const link of document.querySelectorAll('a[href^="work/"]')) {
        link.href = new URL(link.getAttribute("href"), "https://chokyusong.github.io/").href;
      }
    }""")
    if page.evaluate("Array.from(document.images).some(img => !img.naturalWidth)"):
        raise ValueError(f"Missing image in {src}")
    page.pdf(path=str(out), scale=0.9 if pathlib.Path(src).name == "print.html" else 1,
             format="A4", print_background=True, prefer_css_page_size=True,
             display_header_footer=True, header_template="<span></span>", footer_template=foot(label))
    page.close()
    print(pathlib.Path(out).name, round(os.path.getsize(out) / 1024 / 1024, 2), "MB")


if __name__ == "__main__":
    jobs = [sys.argv[1:]] if len(sys.argv) == 4 else [(ROOT / name, out, label) for name, out, label in JOBS]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, channel="chrome")
        for job in jobs:
            render(browser, *job)
        browser.close()
