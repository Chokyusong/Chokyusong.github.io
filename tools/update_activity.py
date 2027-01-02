# -*- coding: utf-8 -*-
"""날짜별 커밋 수를 처음부터 다시 세어 activity.json에 쓴다.

    ACTIVITY_TOKEN=... python tools/update_activity.py   전체를 다시 센다
    python tools/update_activity.py --recent             로그인된 gh로 최근 14일만 다시 센다

토큰은 모든 저장소의 Contents 읽기 권한만 있으면 된다. 저장소 이름은 출력하지 않는다
(이 저장소의 Actions 기록은 누구나 볼 수 있다). 어제까지 끝난 날만 센다(한국 시간).
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import date, datetime, timedelta, timezone

import board
from activity import PATH

OWNER = "Chokyusong"
KST = timezone(timedelta(hours=9))
API = "https://api.github.com"


def get(path, **params):
    """한 쪽을 읽는다. 빈 저장소(409)는 빈 목록이다."""
    req = urllib.request.Request(f"{API}{path}?{urllib.parse.urlencode(params)}", headers={
        "Authorization": "Bearer " + os.environ["ACTIVITY_TOKEN"],
        "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
    for wait in (5, 20, 60, None):
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            if e.code == 409:
                return []
            if e.code == 401:
                sys.exit("토큰이 만료됐거나 잘못됐습니다. ACTIVITY_TOKEN을 새로 넣어 주세요.")
            if wait is None or (e.code < 500 and e.code not in (403, 429)):
                sys.exit(f"GitHub 응답 오류 {e.code}")
        except (urllib.error.URLError, TimeoutError):
            if wait is None:
                sys.exit("GitHub에 연결하지 못했습니다.")
        time.sleep(wait)


def pages(path, **params):
    page = 1
    while True:
        items = get(path, per_page=100, page=page, **params)
        yield from items
        if len(items) < 100:
            return
        page += 1


def count(start, asof):
    """(start부터 asof까지 한국 날짜별 커밋 수, start보다 앞선 커밋 수, 현황판 프로젝트별 합계).

    여러 저장소에 있는 같은 커밋은 한 번만 센다.
    """
    seen, days, earlier = set(), Counter(), 0
    keys, projects = board.repo_ids(), {}
    for repo in list(pages("/user/repos", affiliation="owner")):
        if repo["fork"]:
            continue
        path, extra = f"/repos/{repo['full_name']}", board.BRANCHES.get(repo["id"])
        commits = list(pages(path + "/commits", author=OWNER))
        if extra and any(b["name"] == extra for b in pages(path + "/branches")):
            commits += pages(path + "/commits", author=OWNER, sha=extra)
        for c in commits:
            if c["sha"] in seen:
                continue
            seen.add(c["sha"])
            when = datetime.fromisoformat(c["commit"]["author"]["date"].replace("Z", "+00:00"))
            day = when.astimezone(KST).date().isoformat()
            if day > asof:
                continue
            if repo["id"] in keys:
                projects.setdefault(keys[repo["id"]], Counter())[day] += 1
            if day < start:
                earlier += 1
            else:
                days[day] += 1
    return dict(sorted(days.items())), earlier, {k: board.summarize(d, asof) for k, d in projects.items()}


def search(page, start, asof):
    """gh로 커밋 검색 한 쪽을 읽는다. 검색은 1분에 몇 번만 되므로 막히면 기다린다."""
    q = f"author:{OWNER} user:{OWNER} author-date:{start}T00:00:00+09:00..{asof}T23:59:59+09:00"
    cmd = ["gh", "api", "-X", "GET", "search/commits", "-f", "q=" + q, "-f", "sort=author-date",
           "-f", "per_page=100", "-f", f"page={page}"]
    for wait in (30, 60, 60, None):
        res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
        if res.returncode == 0:
            return json.loads(res.stdout)
        if wait is None or "rate limit" not in res.stderr:
            sys.exit("커밋 검색 실패: " + res.stderr[:200])
        time.sleep(wait)


def count_recent(start, asof):
    """검색은 한 번에 1,000건까지만 보여 주므로 하루씩 센다."""
    days, day = {}, date.fromisoformat(start)
    while day.isoformat() <= asof:
        key, shas, page = day.isoformat(), set(), 1
        while True:
            res = search(page, key, key)
            if res["incomplete_results"]:
                sys.exit("커밋 검색이 끝까지 되지 않았습니다. 사이트는 바꾸지 않았습니다.")
            shas |= {c["sha"] for c in res["items"]}
            if page * 100 >= res["total_count"]:
                break
            page += 1
        if shas:
            days[key] = len(shas)
        day += timedelta(1)
    return days


def main():
    old = json.loads(PATH.read_text(encoding="utf-8"))
    asof = (datetime.now(KST).date() - timedelta(1)).isoformat()
    if "--recent" in sys.argv:
        since = (date.fromisoformat(asof) - timedelta(13)).isoformat()
        since = max(old["start"], min(since, old["asof"]))  # 며칠 쉬었으면 그날부터 이어서 센다
        days = {d: n for d, n in old["days"].items() if d < since} | count_recent(since, asof)
        earlier, projects = old["earlier"], {}  # 현황판의 프로젝트별 수는 전체를 셀 때만 바뀐다
    else:
        days, earlier, projects = count(old["start"], asof)
    before, after = sum(old["days"].values()), sum(days.values())
    print(f"{asof} 기준 {after:,}건 (이전 {before:,}건)")
    if after < before * 0.9:
        sys.exit("커밋 수가 10% 넘게 줄었습니다. 토큰이 모든 저장소를 읽을 수 있는지 확인해 주세요. 사이트는 바꾸지 않았습니다.")
    PATH.write_text(json.dumps({"asof": asof, "start": old["start"], "earlier": earlier,
                                "board": old["board"] | projects, "days": days}, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
