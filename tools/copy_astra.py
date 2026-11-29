# -*- coding: utf-8 -*-
"""ASTRA 손님 홈페이지 완성 파일(out/)을 포트폴리오 works/astra/로 옮긴다.

사용: py -3 tools/copy_astra.py [ASTRA 저장소의 out 폴더]
- 주소를 /works/astra/ 아래로 바꾼다(실제 사이트는 도메인 맨 위에서 돈다).
- 검색에 잡히지 않게 막고(noindex), 지원 양식은 실제로 보내지 않으며, 네이버 지도는 불러오지 않는다(손님 요금).
- 실제 사이트 전용 파일(검색 등록·주소 옮김·보안 머리글·소유 확인)은 빼고 옮긴다.
옛 사본은 지우고 새로 만든다. 만든 뒤 화면 확인은 tools/check_astra.py.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else r"E:\Projects\손님홈페이지\site-astra-ent\out"
DST = os.path.join(ROOT, "works", "astra")
P = "/works/astra"
PAGES = "about|mcn|brand|entertainment|media|partners|contact|privacy"
SKIP = {"_headers", "_redirects", "robots.txt", "sitemap.xml", "llms.txt"}
TEXT = (".html", ".js", ".css", ".json", ".webmanifest", ".svg")

BANNER = ('<a href="/work/astra.html" target="_top" style="position:fixed;left:16px;bottom:16px;z-index:2147483000;'
          'background:rgba(10,10,10,.82);color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:9px 14px;border-radius:999px;'
          'border:1px solid rgba(255,255,255,.25);text-decoration:none;backdrop-filter:blur(6px);max-width:calc(100vw - 112px)" '
          'class="portfolio-copy-note">포트폴리오용 사본 · 양식 접수 안 됨 · 돌아가기</a>')
NOTE = "포트폴리오용 사본이라 실제로 접수되지 않습니다. 실제 지원은 astracp.kr에서 해 주세요."


def fix_paths(t):
    # 따옴표·괄호·쉼표·공백 바로 뒤의 /_next/, /assets/ 와 아이콘 파일
    t = re.sub(r"(?<=[\"'(`,\s=])/(_next|assets)/", P + r"/\1/", t)
    t = re.sub(r"(?<=[\"'(])/(favicon\.ico|favicon\.svg|apple-touch-icon\.png|icon-512\.png)", P + r"/\1", t)
    # 쪽 주소
    t = re.sub(r"(?<=[\"'`])/(%s)/" % PAGES, P + r"/\1/", t)
    t = re.sub(r'href="/(#[^"]*)?"', lambda m: 'href="%s/%s"' % (P, m.group(1) or ""), t)
    return t


def fix_html(t):
    t = re.sub(r'<meta name="naver-site-verification"[^>]*>', "", t)
    t = re.sub(r'<meta name="robots"[^>]*>', "", t)
    t = t.replace("<head>", '<head><meta name="robots" content="noindex, nofollow">', 1)
    t = t.replace("</body>", BANNER + "</body>", 1)
    return t


def main():
    if not os.path.isfile(os.path.join(SRC, "index.html")):
        sys.exit("완성 파일이 없습니다: " + SRC)
    if os.path.isdir(DST):
        shutil.rmtree(DST)
    n = 0
    for dp, dns, fns in os.walk(SRC):
        rel = os.path.relpath(dp, SRC)
        for fn in fns:
            if rel == "." and (fn in SKIP or re.fullmatch(r"[0-9a-f]{32}\.txt", fn)):
                continue
            s = os.path.join(dp, fn)
            d = os.path.join(DST, rel, fn)
            os.makedirs(os.path.dirname(d), exist_ok=True)
            if fn.endswith(TEXT):
                t = open(s, encoding="utf-8").read()
                t = fix_paths(t)
                if fn.endswith(".html"):
                    t = fix_html(t)
                if fn == "form-send.js":
                    k = "window.sendForm = function (f, kind, done) {"
                    assert k in t, "form-send.js 모양이 바뀌었습니다"
                    t = t.replace(k, k + " say(f, '%s'); return;" % NOTE)
                if fn.startswith("about-") and fn.endswith(".js"):
                    k = "if (NMAP.asked || location.protocol === 'file:') return;"
                    if k in t:
                        t = t.replace(k, "return; // 포트폴리오 사본: 네이버 지도를 부르지 않는다(손님 요금)")
                if fn == "site-menu.js":
                    t = t.replace("a.getAttribute('href').replace(/[?#].*$/, '')",
                                  "a.getAttribute('href').replace('%s', '').replace(/[?#].*$/, '')" % P)
                open(d, "w", encoding="utf-8", newline="").write(t)
            else:
                shutil.copy2(s, d)
            n += 1
    print("옮긴 파일", n, "개 →", DST)


if __name__ == "__main__":
    main()
