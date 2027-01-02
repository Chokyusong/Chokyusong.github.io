# -*- coding: utf-8 -*-
"""첫 화면의 개발 활동 그래프.

activity.json에는 날짜별 커밋 수(한국 시간)와 현황판(board.py) 프로젝트별 합계만 있다. 저장소 이름과 커밋 내용은 넣지 않는다.
earlier는 그래프가 시작하는 날(start)보다 앞선 커밋 수다. 총 커밋 수에는 이것도 더한다.
세는 법: 내 GitHub 저장소 전체(비공개 포함)의 기본 브랜치에서 내가 쓴 커밋.
tools/update_activity.py가 매일 다시 센다(.github/workflows/activity.yml).
"""
import json
from datetime import date, timedelta
from pathlib import Path

import board

PATH = Path(__file__).with_name("activity.json")
STEPS = (1, 10, 30, 60)  # 칸 밝기 네 단계가 시작하는 하루 커밋 수
WEEKS = 53  # 그래프에 그리는 최대 주 수. 총 커밋 수와 일수는 처음부터 센다
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def month_columns(first, end):
    """(열 번호, 달) 목록. 첫 칸의 달 이름은 바로 뒤 달 이름과 겹치지 않을 때만 쓴다."""
    out = []
    for i in range((end - first).days + 1):
        day = first + timedelta(i)
        if day.day == 1:
            out.append((i // 7 + 1, day.month))
    if not out or out[0][0] > 3:
        out.insert(0, (1, first.month))
    return out


def render(data=None):
    """(그래프 HTML, 그 안의 문장 번역)을 돌려준다. 날마다 바뀌는 문장이라 en.json에 두지 않는다."""
    data = data or json.loads(PATH.read_text(encoding="utf-8"))
    days = data["days"]
    start, end = date.fromisoformat(data["start"]), date.fromisoformat(data["asof"])
    assert start.weekday() == 0, "그래프는 월요일에 시작해야 한다"
    this_week = end - timedelta(end.weekday())
    first = max(start, this_week - timedelta(weeks=WEEKS - 1))
    weeks = (this_week - first).days // 7 + 1

    cells = []
    for i in range((end - first).days + 1):
        key = (first + timedelta(i)).isoformat()
        n = days.get(key, 0)
        cells.append(f'<i class="l{sum(n >= s for s in STEPS)}" data-d="{key}" data-n="{n}"></i>')
    months = "".join(f'<span style="grid-column:{col}">{m}월</span>'
                     for col, m in month_columns(first, end))
    totals = {}
    for key, n in sorted(days.items()):
        totals[key[:7]] = totals.get(key[:7], 0) + n

    panel, panel_english = board.render(data, "".join(cells), months, weeks)
    since = "2024년 2월부터 남긴 기록"
    asof = f"{end.year}년 {end.month}월 {end.day}일 기준. 비공개 저장소를 포함한 내 GitHub 저장소의 커밋 수입니다."
    english = {
        since: "Since February 2024",
        asof: f"As of {end:%B} {end.day}, {end.year}. Commits across my GitHub repositories, including private ones.",
    }
    english.update({f"{m}월": name for m, name in enumerate(MONTHS, 1)})
    english.update(panel_english)
    rows = ""
    for key, n in totals.items():
        y, m = map(int, key.split("-"))
        label = f"{y}년 {m}월"
        english[label] = f"{date(y, m, 1):%B %Y}"
        rows += f"<tr><th>{label}</th><td>{n:,}</td></tr>"
    return f"""<div class="activity" data-activity data-reveal>
    <div class="activity-sum">
      <h3 class="h-3">개발 활동</h3>
      <p class="activity-num">{sum(days.values()) + data["earlier"]:,}<small>커밋</small></p>
      <p class="stat-label">{since}</p>
      <p><button class="btn btn-ghost" type="button" data-board-open aria-haspopup="dialog">개발 현황판 보기<i class="ph ph-arrow-up-right" aria-hidden="true"></i></button></p>
    </div>
    <div class="activity-map">
      <div class="activity-grid" style="--weeks:{weeks}" aria-hidden="true">
        <div class="activity-months">{months}</div>
        <div class="activity-days"><span>월</span><span>수</span><span>금</span></div>
        <div class="activity-cells">{"".join(cells)}</div>
      </div>
      <div class="activity-foot"><p>{asof}</p>
      <p class="activity-key" aria-hidden="true">적음<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>많음</p></div>
      <table class="sr"><caption>월별 커밋 수</caption><tbody>{rows}</tbody></table>
      <div class="activity-tip" aria-hidden="true"></div>
    </div>
  </div>
  {panel}""", english
