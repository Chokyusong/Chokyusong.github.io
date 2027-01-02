# -*- coding: utf-8 -*-
"""첫 화면의 "개발 현황판" 창.

ITEMS가 보여 줄 프로젝트다. 이 저장소는 공개라서 비공개 저장소의 이름을 적지 않고 GitHub 저장소 번호로만 가리킨다.
이름은 무엇을 하는 작업인지로 쓴다(실제 저장소·제품 이름은 쓰지 않는다. 대표 2027-01-02).
새 저장소는 저절로 나타나지 않는다. 커밋 수는 tools/update_activity.py가 매일 activity.json의 board에 다시 센다.
"""
from datetime import date, timedelta
from html import escape

RECENT = 14  # 이 날수 안에 커밋이 있으면 "진행 중"
KIND = {"F": ("프론트엔드", "Frontend"), "B": ("백엔드", "Backend"), "D": ("DB", "DB"), "I": ("인프라", "Infra"), "G": ("게임", "Game")}
PUBLIC, RUNNING = "public", "running"

# (저장소 번호들, 한글 이름, 영문 이름, 기술, 표시)
ITEMS = [
    ((1282155056,), "AI 직원 운영 플랫폼", "AI workforce platform", "F React · TypeScript · Tauri(Rust)|B Python · FastAPI|D SQLite"),
    ((1480793155,), "AI 개발 자동화 도구", "AI development automation tool", "B Python · JavaScript"),
    ((1511951450,), "과학 교육용 웹사이트", "Science education website", "F TypeScript · three.js · Vite|I Cloudflare · GitHub Actions", RUNNING),
    ((1341794000,), "회사 홈페이지", "Company website", "F Next.js · React · TypeScript", RUNNING),
    ((1510184498,), "Agents 단체 대화방", "Group chat for AI agents", "B Cloudflare Workers · TypeScript|D D1 · KV|I Cloudflare"),
    ((1513116540,), "자체 게임 엔진", "Custom game engine", "G Rust · Bevy · Rapier"),
    ((1513116436,), "진화 달리기 게임", "Evolution running game", "G Rust · 자체 엔진"),
    ((1496076724,), "원격 PC 제어 프로그램", "Remote PC control", "F React · TypeScript|B Rust · Tokio|I Linux · systemd"),
    ((1426871841,), "엔터테인먼트 주간 정산 프로그램", "Weekly settlement app for entertainment companies", "F React · Tauri · PySide6|B Python|D SQLite|I Inno Setup"),
    ((1481203651,), "AI 작업 기록 · 인수인계 도구", "AI work log and handoff tool", "B Python"),
    ((1331354773,), "로그인 · 라이선스 서버", "Login and license server", "F HTML · Jinja|B Python · FastAPI|D SQLite|I Nginx · systemd", RUNNING),
    ((1510462442,), "마트 전단 자동 제작 프로그램", "Automatic supermarket flyer maker", "F React · TypeScript|B Python · FastAPI|D SQLite"),
    ((1447263836,), "엔터테인먼트 회사 홈페이지", "Entertainment company website", "F Next.js · React · TypeScript|B Cloudflare Workers|D D1 · R2|I Cloudflare", RUNNING),
    ((1515112326,), "영상 보정 · 검수 편집기", "Video retouching and review editor", "F TypeScript · Tauri|B Rust"),
    ((1480898752,), "방송 카메라 효과 프로그램", "Camera effects for live streams", "F Electron · JavaScript"),
    ((1069559540,), "방송 자동화 프로그램", "Broadcast automation app", "F CustomTkinter|B Python|I GitHub Actions · Inno Setup", RUNNING),
    ((1339526380,), "방송 통합 관제 프로그램", "Live stream monitoring app", "F CustomTkinter|B Python|D SQLite|I Linux · systemd"),
    ((1459828514,), "바이럴 마케팅 AI 에이전트", "Viral marketing AI agent", "B Python · FastAPI · Playwright|D SQLite", PUBLIC),
    ((1406893304,), "후원 데이터 집계 서버", "Donation data server", "F HTML · JavaScript|B Python|D SQLite|I Linux · systemd · GitHub Actions", RUNNING),
    ((1403121630,), "눈 쌓기 협동 게임", "Co-op snow building game", "G Unreal Engine 5 · C++"),
    ((1494401158, 1494419674, 1494413641, 1494413654, 1494418268, 1494413728, 1494414805, 1494413699, 1494421350, 1494413649, 1494460388), "가상 브랜드 홈페이지 10종", "10 concept brand websites", "F Next.js · React · TypeScript|I Cloudflare"),
    ((1444625855,), "납품 거래장부 프로그램", "Delivery ledger app", "F HTML · JavaScript|B Python · Excel 연동|D SQLite|I Inno Setup"),
    ((1279821133,), "PDF 문서 변환 프로그램", "PDF document converter", "F PySide6|B Python|I GitHub Actions", PUBLIC),
]
# 작업이 기본 브랜치에 합쳐지지 않는 저장소는 이 브랜치의 커밋도 센다(브랜치가 없어지면 건너뛴다)
BRANCHES = {1515112326: "work"}
KO_EN = {"자체 엔진": "Custom engine", "Excel 연동": "Excel"}


def key(ids):
    return str(ids[0])


def repo_ids():
    return {i: key(ids) for ids, *_ in ITEMS for i in ids}


def summarize(days, asof):
    """저장소 하나(또는 묶음)의 날짜별 커밋 수를 현황판에 쓸 네 값으로 줄인다."""
    since = (date.fromisoformat(asof) - timedelta(RECENT - 1)).isoformat()
    return {"commits": sum(days.values()), "recent": sum(n for d, n in days.items() if d >= since),
            "first": min(days)[:7], "last": max(days)[:7]}


def render(data, cells, months, weeks):
    """(현황판 HTML, 그 안의 문장 번역). 그래프 칸은 활동 그래프와 같은 것을 쓴다."""
    asof, days = date.fromisoformat(data["asof"]), data["days"]
    total = sum(days.values()) + data["earlier"]
    since = (asof - timedelta(RECENT - 1)).isoformat()
    english, groups = {}, ([], [])
    for ids, name, en, stack, *flags in ITEMS:
        english[name] = en
        c = data["board"][key(ids)]
        groups[not c["recent"]].append((c, name, stack, flags))
    groups[0].sort(key=lambda r: (-r[0]["recent"], -r[0]["commits"]))
    groups[1].sort(key=lambda r: (r[0]["last"], r[0]["commits"]), reverse=True)

    def row(c, name, stack, flags):
        first, last = c["first"].replace("-", "."), c["last"].replace("-", ".")
        status = ('<span class="board-state on">운영 중</span>' if RUNNING in flags
                  else '<span class="board-state">개발 중</span>' if c["recent"] else "")
        period = f"{first} ~" if c["recent"] or RUNNING in flags else first if first == last else f"{first} – {last}"
        tags = ""
        for part in stack.split("|"):
            ko, en = KIND[part[0]]
            words = part[2:]
            english[ko] = en
            if any(k in words for k in KO_EN):
                english[words] = words
                for k, v in KO_EN.items():
                    english[words] = english[words].replace(k, v)
            tags += f"<span><b>{ko}</b><i>{escape(words)}</i></span>"
        if c["recent"]:
            note = f"+{c['recent']:,} · 최근 2주"
            english[note] = f"+{c['recent']:,} · last 2 weeks"
        else:
            note = "커밋"
        return (f'<li><div class="board-name"><h4>{escape(name)}</h4><p><span class="board-tag{" open" if PUBLIC in flags else ""}">'
                f'{"공개" if PUBLIC in flags else "비공개"}</span>{status}<span>{period}</span></p></div>'
                f'<div class="board-stack">{tags}</div><p class="board-count"><b>{c["commits"]:,}</b><small>{note}</small></p></li>')

    def section(title, note, rows):
        return (f'<section><div class="board-head"><h3 class="h-3">{title}<em>{len(rows)}</em></h3><p>{note}</p></div>'
                f'<ol>{"".join(row(*r) for r in rows)}</ol></section>') if rows else ""

    when = f"{asof.year}년 {asof.month}월 {asof.day}일 기준"
    english.update({
        when: f"As of {asof:%B} {asof.day}, {asof.year}", "개발 현황판": "Development board", "개발 현황판 보기": "Open the development board", "닫기": "Close",
        "최근 2주 안에 작업": "Active in the last 2 weeks", "소개하는 프로젝트": "Projects listed",
        "전체 커밋 · 2024년 2월부터": "Total commits since February 2024", "최근 2주 커밋": "Commits in the last 2 weeks",
        "작업 기록": "Activity", "하루에 남긴 커밋이 많을수록 밝게": "Brighter means more commits that day",
        "진행 중": "In progress", "최근 2주 안에 커밋한 것": "Committed to in the last 2 weeks",
        "이전 작업": "Earlier work", "최근 2주 동안 커밋이 없는 것": "No commits in the last 2 weeks",
        "운영 중": "Live", "개발 중": "In development", "공개": "Public", "비공개": "Private", "커밋": "commits",
        "비공개 저장소는 이름 대신 하는 일로 적었습니다. 전체 커밋 수에는 목록에 없는 작업도 들어 있습니다.":
            "Private repositories are described by what they do, not by name. Total commits include work not listed here.",
    })
    recent = sum(n for d, n in days.items() if d >= since)
    figures = [(len(groups[0]), "최근 2주 안에 작업"), (len(ITEMS), "소개하는 프로젝트"),
               (total, "전체 커밋 · 2024년 2월부터"), (recent, "최근 2주 커밋")]
    stats = "".join(f"<div><b>{n:,}</b><span>{label}</span></div>" for n, label in figures)
    return f"""<dialog class="board" id="board" aria-labelledby="board-title">
  <div class="board-bar"><div class="wrap"><h2 id="board-title">개발 현황판</h2><span>{when}</span><button type="button" data-board-close>닫기</button></div></div>
  <div class="wrap board-body">
    <div class="board-stats">{stats}</div>
    <section><div class="board-head"><h3 class="h-3">작업 기록</h3><p>하루에 남긴 커밋이 많을수록 밝게</p></div>
      <div data-activity><div class="activity-map">
        <div class="activity-grid" style="--weeks:{weeks}" aria-hidden="true">
          <div class="activity-months">{months}</div>
          <div class="activity-days"><span>월</span><span>수</span><span>금</span></div>
          <div class="activity-cells">{cells}</div>
        </div><div class="activity-tip" aria-hidden="true"></div></div></div></section>
    {section("진행 중", "최근 2주 안에 커밋한 것", groups[0])}
    {section("이전 작업", "최근 2주 동안 커밋이 없는 것", groups[1])}
    <p class="board-note">비공개 저장소는 이름 대신 하는 일로 적었습니다. 전체 커밋 수에는 목록에 없는 작업도 들어 있습니다.</p>
  </div>
</dialog>""", english
