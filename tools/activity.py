# -*- coding: utf-8 -*-
"""첫 화면의 개발 활동 그래프.

activity.json에는 날짜별 커밋 수(한국 시간)만 있다. 저장소 이름과 커밋 내용은 넣지 않는다.
세는 법: 내 GitHub 저장소 전체(비공개 포함)의 기본 브랜치에서 내가 쓴 커밋.
"""
import json
from datetime import date, timedelta
from pathlib import Path

DATA = json.loads(Path(__file__).with_name("activity.json").read_text(encoding="utf-8"))
STEPS = (1, 10, 30, 60)  # 칸 밝기 네 단계가 시작하는 하루 커밋 수


def render():
    days = DATA["days"]
    start, end = date.fromisoformat(DATA["start"]), date.fromisoformat(DATA["asof"])
    assert start.weekday() == 0, "그래프는 월요일에 시작해야 한다"
    cells, months, totals = [], [], {}
    for i in range((end - start).days + 1):
        day = start + timedelta(i)
        n = days.get(day.isoformat(), 0)
        level = sum(n >= s for s in STEPS)
        cells.append(f'<i class="l{level}" data-d="{day.isoformat()}" data-n="{n}"></i>')
        if i == 0 or day.day == 1:
            months.append(f'<span style="grid-column:{i // 7 + 1}">{day.month}월</span>')
        totals[day.month] = totals.get(day.month, 0) + n
    weeks = (end - start).days // 7 + 1
    rows = "".join(f"<tr><th>{m}월</th><td>{n:,}</td></tr>" for m, n in totals.items())
    return f"""<div class="activity" data-activity data-reveal>
    <div class="activity-sum">
      <h3 class="h-3">개발 활동</h3>
      <p class="activity-num">{sum(totals.values()):,}<small>커밋</small></p>
      <p class="stat-label">{start.year}년 {start.month}월부터 {len(days)}일 동안 남긴 기록</p>
    </div>
    <div class="activity-map">
      <div class="activity-grid" style="--weeks:{weeks}" aria-hidden="true">
        <div class="activity-months">{"".join(months)}</div>
        <div class="activity-days"><span>월</span><span>수</span><span>금</span></div>
        <div class="activity-cells">{"".join(cells)}</div>
      </div>
      <div class="activity-foot"><p>{end.year}년 {end.month}월 {end.day}일 기준. 비공개 저장소를 포함한 내 GitHub 저장소의 커밋 수입니다.</p>
      <p class="activity-key" aria-hidden="true">적음<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>많음</p></div>
      <table class="sr"><caption>월별 커밋 수</caption><tbody>{rows}</tbody></table>
      <div class="activity-tip" aria-hidden="true"></div>
    </div>
  </div>"""
