"""Regression checks on the static files that GitHub Pages publishes."""
from datetime import date, timedelta
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit, unquote
import unittest
from unittest import mock

import activity
import board
import update_activity

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, name):
        super().__init__()
        self.path = ROOT / name
        self.elements = []
        self.feed(self.path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))

    def by_class(self, name):
        return [a for _, a in self.elements if name in a.get("class", "").split()]


class Portfolio(unittest.TestCase):
    def test_local_files(self):
        for path in [*ROOT.glob("*.html"), *(ROOT / "work").glob("*.html")]:
            page = Page(path)
            with self.subTest(page=path.name):
                blocked = any(a.get("name") == "robots" and "noindex" in a["content"]
                              for tag, a in page.elements if tag == "meta")
                self.assertEqual(blocked, path.name == "print.html")
                for _, attrs in page.elements:
                    for key in ("src", "href", "poster", "data-full"):
                        value = attrs.get(key)
                        if not value:
                            continue
                        link = urlsplit(value)
                        self.assertNotEqual(link.scheme, "file")
                        if link.scheme or link.netloc or not link.path:
                            continue
                        base = ROOT if link.path.startswith("/") else path.parent
                        target = (base / unquote(link.path).lstrip("/")).resolve()
                        self.assertTrue(target.is_relative_to(ROOT), value)
                        if target.is_dir():
                            target /= "index.html"
                        self.assertTrue(target.is_file(), value)
        for name in ("portfolio", "resume", "resume-en"):
            with (ROOT / "assets" / f"cho-kyusong-{name}.pdf").open("rb") as pdf:
                self.assertEqual(pdf.read(5), b"%PDF-")
                pdf.seek(-64, 2)
                self.assertIn(b"%%EOF", pdf.read())

    def test_search(self):
        site = "https://chokyusong.github.io/"
        urls = re.findall("<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text(encoding="utf-8"))
        public = [p.relative_to(ROOT).as_posix() for p in [*ROOT.glob("*.html"), *(ROOT / "work").glob("*.html")]
                  if p.name != "print.html"]
        self.assertEqual(sorted(urls), sorted(site + ("" if p == "index.html" else p) for p in public))
        for name in public:
            links = [a for tag, a in Page(name).elements if tag == "link"]
            korean = name.replace("-en.html", ".html")
            ko, en = site + ("" if korean == "index.html" else korean), site + korean.replace(".html", "-en.html")
            with self.subTest(page=name):
                self.assertEqual([a["href"] for a in links if a["rel"] == "canonical"], [en if name.endswith("-en.html") else ko])
                self.assertEqual({a["hreflang"]: a["href"] for a in links if "hreflang" in a}, {"ko": ko, "en": en, "x-default": ko})
        for path in (ROOT / "works").rglob("*.html"):
            self.assertIn('content="noindex, nofollow"', path.read_text(encoding="utf-8"))
        self.assertIn(f"Sitemap: {site}sitemap.xml", (ROOT / "robots.txt").read_text(encoding="utf-8"))

    def test_navigation(self):
        for lang, suffix, other in (("ko", "", "-en"), ("en", "-en", "")):
            home = Page(f"index{suffix}.html")
            self.assertEqual(home.by_class("lang-switch")[0]["href"], f"index{other}.html")
            self.assertEqual(home.by_class("hero-canvas")[0]["data-word"], "BUILD")
            rows = [a["href"] for a in home.by_class("work-row")]
            self.assertEqual(rows[:2], [f"work/{i}{suffix}.html" for i in ("aios", "ecosystem")])
            self.assertGreaterEqual(len(set(rows)), 14)
            self.assertEqual(len(set(rows)), len(rows))
            for i, name in enumerate(rows):
                page = Page(name)
                self.assertTrue(any(tag == "html" and a.get("lang") == lang for tag, a in page.elements))
                self.assertEqual(page.by_class("next")[0]["href"], Path(rows[(i + 1) % len(rows)]).name)
                slug = page.path.stem.removesuffix(suffix)
                self.assertEqual(page.by_class("lang-switch")[0]["href"], f"{slug}{other}.html")
            resume = Page(f"resume{suffix}.html")
            self.assertIn(rows[0], [a.get("href") for _, a in resume.elements])

    def test_aios_demo(self):
        for filename in ("work/aios.html", "work/aios-en.html"):
            page = Page(filename)
            shots = [a["data-full"] for _, a in page.elements if a.get("data-lb") == "aios"]
            self.assertEqual(shots, [f"../assets/img/aios/{i:02}.webp" for i in range(1, 9)])
            sessions = [a.get("name") for tag, a in page.elements if tag == "details"]
            self.assertEqual(sessions.count("session-replies"), 3)
            self.assertEqual(sessions.count("session-working"), 7)
            self.assertEqual(len(page.by_class("session-pet")), 1)
        self.assertTrue((ROOT / "assets/img/aios/buddy.webp").is_file())

    def test_activity(self):
        # 해가 바뀌고 1년이 넘어도 총계는 처음부터, 그래프는 최근 53주만 보인다
        days = {(date(2026, 5, 4) + timedelta(i)).isoformat(): 1 for i in range(600)}
        quiet = {"commits": 3, "recent": 0, "first": "2026-05", "last": "2026-06"}
        board_data = {board.key(ids): dict(quiet) for ids, *_ in board.ITEMS}
        board_data[board.key(board.ITEMS[0][0])] = {"commits": 9, "recent": 4, "first": "2026-05", "last": "2027-12"}
        page, english = activity.render({"start": "2026-05-04", "asof": max(days), "days": days,
                                         "earlier": 5, "board": board_data})
        self.assertIn("605<small>", page)
        self.assertIn("--weeks:53", page)
        self.assertLessEqual(page.count("data-d="), 2 * 53 * 7)  # 첫 화면과 현황판에 하나씩
        self.assertGreater(page.count("data-d="), 2 * 52 * 7)
        self.assertIn("진행 중<em>1</em>", page)
        self.assertIn(f"이전 작업<em>{len(board.ITEMS) - 1}</em>", page)
        self.assertIn("As of December 24, 2027.", " ".join(english.values()))

    def test_count_commits(self):
        def commit(sha, when):
            return {"sha": sha, "commit": {"author": {"date": when}}}
        edge = [commit("old", "2026-05-03T14:59:59Z"), commit("a", "2026-12-27T15:00:00Z"), commit("b", "2026-12-28T14:59:59Z"),
                commit("c", "2026-12-28T15:00:00Z")]
        many = [commit(str(i), "2026-06-01T00:00:00Z") for i in range(150)]
        repos = [{"id": n, "full_name": n, "fork": n == "fork"} for n in ("one", "copy", "many", "fork", "empty")]
        data = {"/user/repos": repos, "/repos/one/commits": edge, "/repos/copy/commits": edge[:2],
                "/repos/many/commits": many, "/repos/empty/commits": [],
                "/repos/one/branches": [{"name": "work"}], "/repos/copy/branches": [{"name": "main"}]}
        work = edge[:2] + [commit("w", "2026-12-20T00:00:00Z")]  # 기본 브랜치와 겹치는 커밋은 한 번만 센다
        fake = lambda path, page, per_page, sha=None, **_: (work if sha else data[path])[(page - 1) * per_page:page * per_page]
        with mock.patch.object(update_activity, "get", fake), \
                mock.patch.object(board, "repo_ids", lambda: {"one": "x", "many": "x"}), \
                mock.patch.object(board, "BRANCHES", {"one": "work", "copy": "work"}):
            days, earlier, projects = update_activity.count("2026-05-04", "2026-12-28")
        self.assertEqual(days, {"2026-06-01": 150, "2026-12-20": 1, "2026-12-28": 2})
        self.assertEqual(earlier, 1)
        self.assertEqual(projects, {"x": {"commits": 154, "recent": 3, "first": "2026-05", "last": "2026-12"}})


if __name__ == "__main__":
    unittest.main()
