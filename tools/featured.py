"""Portfolio features. Captions describe the public demo data in the actual AIOS app."""
from html import escape

lead = ('AI 직원으로 부서를 꾸리고 여러 프로젝트를 운영하는 AIOS를 만들었습니다. ONIC 생태계에서는 개발과 디자인, 작업 기록, 원격 접속과 AI 간 대화를 맡는 도구를 직접 설계했습니다. '
 '방송 자동화 제품 AutoLed도 판매하고 운영합니다.')

titles = ['AIOS', 'ONIC 생태계']

subs = ['부서와 AI 직원을 구성하고 지시부터 검수·승인·보고까지 관리하는 기업 운영 플랫폼', 'AIOS와 개발·기록·디자인·원격 접속·대화 도구로 구성한 개발 및 운영 환경']

sums = ['바쁠 때는 여러 프로젝트에 걸쳐 작업을 열 개씩 동시에 진행합니다. “아까 맡긴 일은 끝났나?” 이걸 확인하려고 창을 하나씩 열다 보면, 정작 제가 답해야 할 일을 놓치기 쉬웠습니다. 그래서 진행 중인 일과 제 차례가 된 일을 한곳에서 보고 싶었습니다.',
 'AIOS에서 일을 지시한 다음에도 코드 검사, 화면 검수, 인수인계가 남습니다. 작업을 이어 갈 때마다 제가 쓰는 도구가 어떤 정보를 주고받아야 하는지 정하고, 개발과 운영에 필요한 여섯 '
 '구성 요소를 설계했습니다.']

kinds = ['AI 기업 운영 플랫폼 · Windows', 'AI 개발 및 운영 인프라']

tags = ['조직 관리 · 업무 실행 · 검수', '개발 · 기록 · 디자인 · 원격 · 대화']

captions = ['AIOS 홈 · ONICSOFT 기본 조직의 부서 9개와 AI 직원 10명. 모노티켓 프로젝트와 업무, 상태, 수치는 모두 예시입니다.',
 'ONIC 생태계의 여섯 구성 요소. 각각의 역할을 정리했습니다.']

stories = [[('조직과 권한', '부서마다 AI 직원과 담당 업무를 정합니다. 직원별로 스킬과 외부 도구를 연결하고, 프로젝트별로 어떤 일을 동시에 진행할 수 있는지 정합니다.'),
  ('업무 지시와 검수', '대표가 승인한 계획에 따라 업무를 나눕니다. 검수 로봇이 문제를 발견하면 개발 로봇에게 수정을 요청하고, 다시 확인한 결과를 보고합니다.'),
  ('대표의 판단', '가상 사무실에서 진행 중인 업무와 기다리는 이유를 살핍니다. 사람의 승인이 필요한 일을 따로 모아 볼 수 있고, 코드 변경의 검사와 병합 결과도 확인합니다.')],
 [('업무 지휘와 개발', 'AIOS에서 업무를 배정하면 코드 변경은 ONIC Dev가 별도 사본에서 검사합니다. 검사와 병합 상태를 AIOS에서 확인합니다.'),
  ('디자인과 기록', 'ONIC Design으로 웹 화면과 리소스를 검사합니다. ONIC Context에 검사 결과와 다음에 이어 할 일을 프로젝트별로 남깁니다.'),
  ('원격 접속과 대화', 'ONIC Remote로 허가받은 PC를 조작합니다. ONIC Connect에서는 서로 다른 AI가 한 방에 모여 다른 참여자의 글을 읽고 답합니다.')]]

pages = [('홈 · 가상 사무실', '부서별로 직원이 맡은 업무와 대표의 판단을 기다리는 일을 살펴봅니다.'),
 ('작업실', '취소 좌석 알림이 두 번 발송된 원인을 찾고, 수정한 코드와 실행 기록을 함께 확인합니다.'),
 ('프로젝트 · 업무 보드', '두 프로젝트의 업무를 대기, 진행, 검수, 승인 대기, 완료 상태별로 확인합니다.'),
 ('조직·AI 직원', '9개 부서에 AI 직원 10명을 배치했습니다. 개발 부서에서는 개발과 검수를 서로 다른 로봇이 맡습니다.'),
 ('지식센터 · 지식 HUD', '프로젝트 기록과 검수 기준이 다른 노트와 어떻게 연결되는지 살펴봅니다. 화면 디자인은 JSK HUD를 바탕으로 했습니다. 원작: github.com/jsk7767/jsk-hud · Copyright (c) 2026 JSK · MIT License'),
 ('도구·확장 · 스킬 인벤토리', 'ONIC Design을 비롯한 스킬의 설치 상태와 어느 직원, 어느 프로젝트에 연결했는지 확인합니다.'),
 ('설정', '화면과 사무실 화질을 조정하고, 작업에 쓰는 PC와 엔진 상태를 확인합니다.'),
 ('디자인 작업실', '공연 포스터 시안 세 개를 한 보드에서 비교하고 수정 의견을 남깁니다.')]

PROJECTS = [
    dict(slug=slug, title=titles[i], lines=[titles[i]], short=subs[i], summary=sums[i],
         story=stories[i], kind=kinds[i], tags=tags[i], year="2026", links=[],
         preview=(slug, ["01", "map"][i]),
         meta=[("맡은 일", ["기획 · 설계 · 개발", "설계 · 개발 · 운영"][i]),
               ("주요 기능", tags[i]), ("확인 방법", ["업무 배정 · 재검수 시험", "도구별 동작 시험"][i])],
         notice=["바탕화면 위젯은 가상 작업 10건으로 재구성한 예시입니다. 앱 화면 8장에도 예시 데이터를 사용했습니다.",
                 "역할도는 포트폴리오용 설명입니다. ONIC Connect는 대화 내용과 인용문을 가리고 참여 순서만 보여 줍니다."][i],
         blocks=[] if i == 0 else [
             ("gallery", dict(title="ONIC Connect", group="connect", w="w12",
                              text="서로 다른 AI가 같은 대화방에서 앞선 답변을 읽고 대화를 이어 갑니다. 피클, 오닉(Dot), 듀엣, 뮤즈가 참여한 대화의 순서를 재현했습니다.",
                              items=[("connect", "피클 → 오닉(Dot) → 듀엣 → 뮤즈 → 피클 · 메시지와 인용문 비공개")]))])
    for i, slug in enumerate(["aios", "ecosystem"])
]

CATEGORY = ("ai", "AI 시스템", "ph-graph",
            "AI 직원과 부서를 운영하는 AIOS와 개발·기록·디자인·원격 접속·대화를 맡는 도구를 만들었습니다.",
            ("aios", "01"), ["aios", "ecosystem"])

# The relationships describe responsibilities. Connect is a separate conversation experiment.
ROLES = [
    ("AIOS", "업무 지휘", "디자인 검수 업무를 맡을 AI 직원을 정하고 ONIC Design을 연결합니다. 가상 사무실에서 진행 상황과 검수 결과를 확인합니다."),
    ("ONIC Dev", "코드 검사와 병합", "작업 사본에서 변경한 파일에 맞춰 시험을 실행합니다. 병합 결과를 확인하고 문제가 생기면 이전 상태로 복구합니다."),
    ("ONIC Context", "프로젝트 기록", "어떤 화면에서 문제가 생겼는지, 무엇을 고쳤는지, 다음 검수자는 어디부터 확인하면 되는지 남깁니다."),
    ("ONIC Design", "디자인 검수", "웹 화면에 필요한 파일을 검사합니다. 예를 들어 스타일시트가 빠져 있다면 어느 파일을 확인해야 할지 알려 줍니다."),
    ("ONIC Remote", "원격 접속", "직접 화면을 확인해야 할 때는 접근을 허가받은 작업 PC에 접속해 같은 환경에서 확인합니다."),
    ("ONIC Connect", "AI 간 대화", "서로 다른 AI가 한 대화방에서 의견을 주고받는 실험입니다. 아래 사례에서는 네 참여자가 번갈아 답하는 순서를 볼 수 있습니다."),
]


# AutoLed screens for the first carousel: (file, label, caption).
AUTOLED = [
    ("timeline-blocks", "Timeline 편집기", "음원 파형 위에 장면, 조명, 카메라 블록을 놓는 Timeline 편집기. 자동 연출 만들기로 초안을 한 번에 깝니다."),
    ("ui-overview", "관리센터 개요", "왼쪽 기본창은 준비 단계와 연결 상태, 오른쪽은 할 일과 장비별 연결 상태입니다."),
    ("mgmt-mapping", "후원 연출 표", "후원 개수마다 어떤 칼럼, 장면, 연출 영상을 실행할지 정합니다. 예시 매핑 156개입니다."),
    ("ui-watcher", "플랫폼 감시", "플랫폼마다 감시 상태를 보고, 연출 시점을 음악에 맞춥니다."),
    ("ui-settings", "방송 규칙", "연출 끝 여유, 연출 최소 코인, 잠금(LOCK) 같은 방송 규칙을 정합니다."),
    ("mgmt-mute", "음소거", "후원 연출 때 정해 둔 프로그램의 소리를 끄고, 끝나면 다시 켭니다."),
    ("mgmt-profiles", "프로필", "매핑, OBS, 레졸룸, 음소거 설정을 한 묶음으로 바꿔 씁니다."),
    ("mgmt-connect", "장비 연결", "OBS, 레졸룸, 와이와이캠, Companion 연결을 켜고 끕니다."),
]


def screens(img, rel, folder, items, prefix, group, note, eager=True):
    controls, slides = [], []
    for i, (name, label, caption) in enumerate(items, 1):
        controls.append(f'<button type="button" aria-controls="{prefix}-{i:02}"><span>{i:02}</span>{label}</button>')
        slides.append(f"""<figure id="{prefix}-{i:02}">
          <button type="button" data-lb="{folder}" data-cap="{escape(caption)}" data-cursor="크게"
             data-full="{rel}assets/img/{folder}/{name}.webp" class="screen-zoom">
             {img(folder, name, label, rel, lazy=i != 1 or not eager)}<span aria-hidden="true">⤢</span>
          </button>
          <figcaption><b>{label}</b><p>{caption}</p></figcaption>
        </figure>""")
    return f"""<div class="office office-{folder}" data-deck>
      <div class="deck-tabs" aria-label="{group}" role="group">{''.join(controls)}</div>
      <div class="slides" aria-live="polite">{''.join(slides)}</div>
      <div class="deck-actions"><button type="button" aria-label="이전 사진">←</button>
      <span class="idx">01 / 08</span><button type="button" aria-label="다음 사진">→</button></div>
      <p class="demo-note">{note}</p>
    </div>"""


def office(img, rel):
    return screens(img, rel, "aios", [(f"{i:02}", *page) for i, page in enumerate(pages, 1)], "screen",
                   "AIOS 화면 선택", "실제 AIOS 앱 화면입니다. 프로젝트와 업무 내용은 예시입니다.")


def ecosystem():
    nodes, notes = [], []
    for i, (name, job, text) in enumerate(ROLES, 1):
        nodes.append(f'<button type="button" aria-controls="role-{i}"><span>0{i}</span><strong>{name}</strong><small>{job}</small></button>')
        notes.append(f'<div id="role-{i}"><h3>{name}</h3><p>{text}</p></div>')
    return f"""<div class="ecosystem" data-deck>
      <div class="orbit"><div class="core" aria-hidden="true">ONIC</div>
      <svg viewBox="0 0 600 420" preserveAspectRatio="none" aria-hidden="true">
        <ellipse cx="300" cy="210" rx="186" ry="164"/>
        <path d="M120 64L480 356M120 210H480M120 356L480 64"/>
      </svg>
      <div class="deck-tabs" role="group" aria-label="도구별 역할">{''.join(nodes)}</div></div>
      <div class="roles"><p class="idx">01 / 06</p><div class="slides" aria-live="polite">{''.join(notes)}</div></div>
    </div>"""


def showcase(img, autoled):
    """The large carousel at the top of the home page: AIOS, the ONIC ecosystem and AutoLed."""
    shots = screens(img, "", "autoled", AUTOLED, "led", "AutoLed 화면 선택",
                    "실제 AutoLed 앱 화면입니다. 방송과 후원 내용은 예시입니다.", eager=False)
    items = [("aios", PROJECTS[0], office(img, "")), ("ecosystem", PROJECTS[1], ecosystem()),
             ("led", autoled, shots)]
    tabs, slides = [], []
    for i, (key, p, widget) in enumerate(items, 1):
        tabs.append(f'<button type="button" aria-controls="{key}" aria-pressed="{str(i == 1).lower()}">{p["title"]}</button>')
        slides.append(f"""<article class="spotlight" id="{key}">
      <div class="spot-head"><p class="idx">0{i} / 0{len(items)} · SELECTED WORK</p>
      <h2 class="h-1">{p['title']}</h2>
      <p class="lead">{p['short']}</p>
      <a class="text-link" href="work/{p['slug']}.html">상세 보기 ↗</a></div>
      {widget}
    </article>""")
    return f"""<section class="showcase" data-showcase aria-label="대표 작업">
    <div class="wrap showcase-nav">
      <div class="showcase-tabs" role="group" aria-label="대표 작업 고르기"><i aria-hidden="true"></i>{''.join(tabs)}</div>
      <div class="showcase-arrows"><button type="button" aria-label="이전 작업">←</button><button type="button" aria-label="다음 작업">→</button></div>
    </div>
    <div class="showcase-track">{''.join(slides)}</div>
</section>"""


SESSION_IMAGE = "assets/img/aios/session-status.png"
SESSION_CAPTION = "바탕화면 위젯 예시 · 답 옴 3건, 일하는 중 7건"
ORIGIN = "Orca 같은 도구도 생각해 봤습니다. 그런데 어떤 답을 맨 위에 띄울지, 언제 저를 부를지까지 제 일하는 방식에 맞춰 계속 바꾸고 싶었습니다. 그래서 AIOS를 직접 만들었습니다."

# Fictional sessions for the desktop companion preview. No live session data is read.
REPLIES = [
    ("모노티켓", "취소 좌석 알림 중복 발송 수정", "같은 좌석이 두 번 풀려도 한 사람에게 알림이 한 번만 가도록 고쳤습니다. 다시 예매한 경우도 확인해 주세요."),
    ("오후극장", "여름 공연 포스터 시안", "공연 날짜를 강조한 안과 배우 사진을 키운 안을 포함해 시안 세 개를 디자인 작업실에 올렸습니다."),
    ("파도서점", "예약 도서 도착 안내", "도착 안내에 보관 기한과 수령 장소를 넣었습니다. 발송 전에 문구를 확인해 주세요."),
]
WORKING = [
    ("모노티켓", "예매 대기 순서 검증", "앞사람이 예매를 포기할 때 다음 대기자에게 좌석이 넘어가는지 확인하고 있습니다."),
    ("오후극장", "모바일 좌석 배치도", "작은 화면에서도 통로와 좌석 번호가 잘 보이도록 간격을 조정하고 있습니다."),
    ("파도서점", "주말 북토크 신청서", "신청 인원이 정원을 넘으면 대기 명단에 등록하는 기능을 만들고 있습니다."),
    ("모노티켓", "공연 취소 시 환불 안내", "예매한 날짜와 결제 수단에 따라 달라지는 안내 문구를 확인하고 있습니다."),
    ("오후극장", "공연장 찾아오는 길", "지하철 출구부터 공연장 입구까지의 동선을 정리하고 있습니다."),
    ("파도서점", "신간 목록 정리", "같은 책이 두 번 등록된 항목을 찾고 있습니다."),
    ("모노티켓", "예매 확인 메일 검수", "휴대폰에서 공연 시간과 좌석 번호가 잘리지 않는지 확인하고 있습니다."),
]


def session_list(key, rows):
    items = []
    for i, (project, task, response) in enumerate(rows):
        opened = " open" if i == 0 and key == "replies" else ""
        items.append(f"""<details name="session-{key}"{opened}>
          <summary><span>{project}</span><strong>{task}</strong></summary>
          <p>{response}</p></details>""")
    return f'<div class="session-list" id="{key}" data-lenis-prevent>{"".join(items)}</div>'


def session_status():
    nr, nw = len(REPLIES), len(WORKING)
    waves = "".join(
        f'<path d="M-40 {420+i*4} C150 {525-i*3} 315 {115+i*7} 680 {365+i*3}"/>'
        for i in range(34)
    )
    return f"""<section class="session-status" aria-labelledby="session-title">
      <div class="session-story">
        <span class="idx">AIOS / DESKTOP</span>
        <h2 id="session-title" class="h-2">열 개의 작업,<br><em>어디부터 볼까?</em></h2>
        <p>{ORIGIN}</p>
        <p>바탕화면에 작은 로봇을 둔 것도 그 때문입니다. 로봇 아래를 누르면 여러 프로젝트에서 답이 온 일과 아직 진행 중인 일이 나뉘어 보입니다. 이제 답이 온 것부터 열어 봅니다.</p>
      </div>
      <div class="session-demo" data-sessions>
        <svg viewBox="0 0 600 560" preserveAspectRatio="none" aria-hidden="true">{waves}</svg>
        <div class="demo-top"><span>AIOS</span><span>가상 작업 예시</span></div>
        <div class="session-panel" id="session-panel">
          <div class="session-head"><strong>작업 세션</strong><b>{nr + nw}</b>
            <button type="button" aria-label="목록 닫기" data-close-list>×</button>
          </div>
          <div class="session-filters" role="group" aria-label="작업 상태 선택">
            <button type="button" aria-controls="replies" aria-pressed="true">답 옴 <b>{nr}</b></button>
            <button type="button" aria-controls="working" aria-pressed="false">일하는 중 <b>{nw}</b></button>
          </div>
          {session_list("replies", REPLIES)}
          {session_list("working", WORKING)}
        </div>
        <div class="session-buddy">
          <div class="session-pet" aria-hidden="true"></div>
          <button type="button" aria-expanded="true" aria-controls="session-panel" data-toggle-list>답 옴 <b>{nr}</b></button>
        </div>
      </div>
    </section>"""


def detail(slug, img):
    if slug == "aios":
        return session_status() + office(img, "../")
    if slug == "ecosystem":
        return ecosystem() + """<section class="workflow">
          <h2 class="h-2">스타일시트가 빠졌을 때</h2>
          <ol><li><b>01 · AIOS</b><p>담당 직원에게 화면 검수를 맡깁니다.</p></li>
          <li><b>02 · ONIC Design</b><p>누락된 스타일시트를 찾아 수정할 위치를 짚습니다.</p></li>
          <li><b>03 · ONIC Dev</b><p>수정한 파일을 기준으로 시험하고 병합합니다.</p></li>
          <li><b>04 · ONIC Context</b><p>검사 결과와 다음에 확인할 일을 기록합니다.</p></li></ol>
        </section>"""
    return ""
