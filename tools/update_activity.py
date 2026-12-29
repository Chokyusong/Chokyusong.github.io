# -*- coding: utf-8 -*-
"""날짜별 커밋 수를 처음부터 다시 세어 activity.json에 쓴다.

    ACTIVITY_TOKEN=... python tools/update_activity.py

토큰은 모든 저장소의 Contents 읽기 권한만 있으면 된다. 저장소 이름은 출력하지 않는다
(이 저장소의 Actions 기록은 누구나 볼 수 있다). 어제까지 끝난 날만 센다(한국 시간).
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from datetime import datetime, timedelta, timezone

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
    """start부터 asof까지(한국 날짜) 날짜별 커밋 수. 여러 저장소에 있는 같은 커밋은 한 번만 센다."""
    seen, days = set(), Counter()
    for repo in list(pages("/user/repos", affiliation="owner")):
        if repo["fork"]:
            continue
        for c in pages(f"/repos/{repo['full_name']}/commits", author=OWNER, since=f"{start}T00:00:00+09:00"):
            if c["sha"] in seen:
                continue
            seen.add(c["sha"])
            when = datetime.fromisoformat(c["commit"]["author"]["date"].replace("Z", "+00:00"))
            day = when.astimezone(KST).date().isoformat()
            if start <= day <= asof:
                days[day] += 1
    return dict(sorted(days.items()))


def main():
    old = json.loads(PATH.read_text(encoding="utf-8"))
    asof = (datetime.now(KST).date() - timedelta(1)).isoformat()
    days = count(old["start"], asof)
    before, after = sum(old["days"].values()), sum(days.values())
    print(f"{asof} 기준 {after:,}건 (이전 {before:,}건)")
    if after < before * 0.9:
        sys.exit("커밋 수가 10% 넘게 줄었습니다. 토큰이 모든 저장소를 읽을 수 있는지 확인해 주세요. 사이트는 바꾸지 않았습니다.")
    PATH.write_text(json.dumps({"asof": asof, "start": old["start"], "days": days}, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
