# 조규송 포트폴리오

GitHub Pages로 올린 개인 포트폴리오 사이트. 방문자에게는 빌드 없는 정적 HTML이고, 페이지는 `tools/build.py`가 만든다.

## 구조

- `index.html` 첫 화면, `work/<slug>.html` 작업 상세, `-en.html` 영문판, `print.html` 인쇄판(검색 제외)
- `assets/css/site.css`, `assets/js/site.js` 디자인과 움직임(GSAP, ScrollTrigger, Lenis)
- `assets/img/<slug>/` 작업별 실제 화면(webp), `assets/print/` 인쇄판용 작은 그림
- `assets/cho-kyusong-portfolio.pdf` 인쇄판을 찍은 PDF
- `works/astra/` ASTRA 움직이는 시안(상세 페이지 안에서 직접 조작)
- `tools/activity.py` 첫 화면 "개발 활동" 그래프, `tools/activity.json` 날짜별 커밋 수. `.github/workflows/activity.yml`이 매일 00:23(한국 시간)쯤 `tools/update_activity.py`로 다시 세어 첫 화면(그래프와 현황판)을 고쳐 올린다(저장소 비밀값 `ACTIVITY_TOKEN`이 없으면 건너뛴다). 손으로 갱신할 때는 로그인된 `gh`로 `tools/update_activity.py --recent`를 돌리고 빌드한다(현황판의 프로젝트별 커밋 수는 이때 바뀌지 않는다)
- `tools/board.py` 첫 화면 "개발 현황판" 창. 보여 줄 프로젝트의 이름, 기술 스택, 공개·운영 중 표시는 여기서 손으로 고친다. 새 저장소는 저절로 나타나지 않는다. 커밋은 기본 브랜치만 세고, 다른 브랜치도 세려면 `BRANCHES`에 적는다(`--recent`는 이 브랜치를 세지 않는다)
- `tools/build.py` 글과 그림 목록(PROJECTS) → 페이지, `tools/build_print.py` 인쇄판, `tools/build_resume.py` 이력서(한글), `tools/resume_en.py` 영문 이력서 자료(같은 틀), `tools/make_pdf.py` PDF 세 개(포트폴리오·이력서·영문 이력서)

## 고치는 법

HTML 생성에는 Python 3, Pillow, lxml이 필요하다. PDF는 Playwright와 Chrome으로 만든다. AIOS와 ONIC 생태계의 본문과 화면 설명은 tools/featured.py에서 관리한다. 영문은 tools/en.json에서 원문과 번역을 함께 수정한다. 번역이 빠지면 빌드에 누락된 문장이 나온다. 앱 캡처는 원래 화면을 유지하고 영문 설명만 따로 붙인다.

```bash
py -3 tools/build.py
```

```bash
py -3 tools/make_pdf.py
```

글은 `tools/build.py`의 PROJECTS를 고치고 다시 만든다. 만든 HTML을 직접 고치지 않는다. 작업 분류(AI 시스템·프로그램·업무 자동화·서버·웹 서비스·홈페이지·모션그래픽)와 순서는 같은 파일의 CATS 한 곳에서 정한다(첫 화면 카드, 작업 목록 탭, PDF 목차가 같이 바뀐다).

## 지금 상태

- 2026-11-04 공개, 2026-11-16 전면 개편(작업별 상세 페이지, 움직임, 인쇄용 PDF). 주소 https://chokyusong.github.io/ (저장소 `Chokyusong.github.io`, Pages는 `main` 브랜치 루트).
- 연락처는 회사 카카오톡 채널과 개인 이메일.

## 미리보기

```bash
py -3 -m http.server 8792 --directory .
```

## 쓰는 원칙

- 비공개 저장소는 "무엇을 만들었고 어떤 결과가 났는지"만 쓴다. 감지·연결 방식 같은 핵심 로직, 서버 주소·키, 고객 정보는 쓰지 않는다.
- 그림은 실제 화면이고 예시 데이터로 찍은 것만 쓴다(홈페이지 구축 사례에 공개된 그림과 같은 것). AI로 만든 그림은 캡션에 밝힌다.
- 숫자는 저장소 기록과 README에 있는 것만 쓴다(2026-11-15 기준).
- PANDAWA는 이름도 쓰지 않는다. 관리자 화면처럼 여러 서비스가 한 화면에 나오는 그림은 올리기 전에 그 이름이 없는지 본다(로그인 서버 그림은 그 메뉴와 카드를 지운 판).
- CCTV는 관제(지켜보기)만, bighand는 "후원 데이터 집계 서버"로만 소개한다. 수집 방식과 후원자 정보, 대시보드 화면은 쓰지 않는다.
- 이력서(`resume.html`·`resume-en.html`, `tools/build_resume.py`·`tools/resume_en.py`) 공개판에는 전화번호, 학력, 전 회사 이름을 넣지 않는다. 그 셋이 든 지원용 판은 저장소 밖에서만 만든다.
- 직무 이름은 `build_resume.py`의 `RESUME["title"]` 한 곳에서 정하고 첫 화면·인쇄판이 따라 쓴다. 한글판 숫자·사실을 바꾸면 `resume_en.py`도 같이 고친다.
- 첫 화면·작업 상세·이력서와 영어판은 검색에 연다(대표 2027-01-01). 대표 주소와 한국어·영어 짝은 사이트맵은 `tools/search.py`가 만든다. 인쇄판(`print.html`)과 손님 홈페이지 사본(`works/`)은 noindex, PDF는 `robots.txt`로 막아 둔다.
- GitHub 링크(프로필·저장소)는 사이트·이력서·인쇄판 어디에도 넣지 않는다(대표 2026-11-16 "깃허브 링크는 빼"). 기술 이름으로 GitHub Actions 등을 적는 것은 괜찮다.
- 개발 활동 그래프는 날짜별 커밋 합계만 쓴다. 저장소 이름과 커밋 내용은 `activity.json`에도 넣지 않는다.
- 개발 현황판의 비공개 저장소는 이름 대신 하는 일로 적고, 파일에는 GitHub 저장소 번호만 쓴다. 실제 저장소·제품 이름을 쓰지 않는다.
- 그만둔 작업은 "개발 중"으로 두지 않고 뺀다.

© 2026 조규송. 그림과 글의 무단 재사용을 허용하지 않습니다.
