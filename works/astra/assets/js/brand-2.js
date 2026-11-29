// 화면 동작. 실제 사이트로 옮길 때는 이 코드를 별도 파일로 뺀다(보안 규칙 script-src 'self').
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var anim = function (el, kf, o) { return el && el.animate ? el.animate(kf, o) : null; };
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var hero = $('.hero');
  // 첫 화면 영상 파일: 세로 화면(휴대폰)은 brand-hero-m.mp4(세로 9:16), 가로 화면은 brand-hero.mp4(16:9)
  var HERO_PORTRAIT = '(max-aspect-ratio: 4/5)';
  // 파일은 쪽의 영상 자리(brand.hero.video, 작업 지시서 021)에서 읽는다: 세로 화면은 data-src-m(있으면), 나머지는 data-src. 손님이 바꾸면 data-src-m이 빠져 한 파일이 모든 화면에 나온다
  var heroEl = document.querySelector('.hero-vid');
  var heroSrc = function () { var m = heroEl && heroEl.getAttribute('data-src-m'); var d = (heroEl && heroEl.getAttribute('data-src')) || '/works/astra/assets/img/brand-hero.mp4'; return (m && window.matchMedia && matchMedia(HERO_PORTRAIT).matches) ? m : d; };
  // 첫 화면 글자 색(PC·휴대폰): 큰 글과 소개 글 뒤에 깔린 영상 부분의 밝기를 각각 재서 글 전체를 진한 색 ↔ 흰색 한 가지로 바꾼다(대표 11-17).
  // 평균 밝기가 아니라 글자 뒤에서 어두운 곳(밝기 0.35 아래)과 밝은 곳(0.65 위) 중 어느 쪽이 넓은지로 정한다(검은 가방이 글 절반을 덮으면 평균은 밝아도 진한 글이 묻힌다).
  // 오락가락해도 깜빡이지 않게 어두운 쪽이 10%p 넘게 넓어야 흰색, 밝은 쪽이 10%p 넘게 넓어야 진한 색으로 돌아간다
  var heroInk = function (vid) {
    var cv = document.createElement('canvas'); cv.width = 48; cv.height = 16;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    var parts = [{ el: $('.hero-words'), cls: 'words-light', light: false }, { el: $('.hero-copy h1'), cls: 'lead-light', light: false }];
    var set = function (p, v) { if (v !== p.light) { p.light = v; hero.classList.toggle(p.cls, v); } };
    // 화면 위 자리(r)에 깔린 영상 부분에서 (어두운 칸 비율 - 밝은 칸 비율), -1~1. 영상은 화면을 꽉 채우게 늘어나 있으므로 영상 안의 위치로 바꿔 잰다
    var lum = function (r, box) {
      var vw = vid.videoWidth, vh = vid.videoHeight, k = Math.max(box.width / vw, box.height / vh);
      var op = getComputedStyle(vid).objectPosition.split(' '), px = (parseFloat(op[0]) || 0) / 100, py = (parseFloat(op[1]) || 0) / 100;
      var ox = box.left + (box.width - vw * k) * px, oy = box.top + (box.height - vh * k) * py;
      var sx = Math.max(0, (r.left - ox) / k), sy = Math.max(0, (r.top - oy) / k);
      var sw = Math.min(vw - sx, r.width / k), sh = Math.min(vh - sy, r.height / k);
      if (sw < 2 || sh < 2) return null;
      var d;
      try { cx.drawImage(vid, sx, sy, sw, sh, 0, 0, 48, 16); d = cx.getImageData(0, 0, 48, 16).data; } catch (e) { return null; }
      var dark = 0, bright = 0, n = d.length / 4;
      for (var i = 0; i < d.length; i += 4) { var y = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; if (y < 0.35) dark++; else if (y > 0.65) bright++; }
      return (dark - bright) / n;
    };
    return function () {
      if (document.hidden || !cx || vid.readyState < 2 || !vid.videoWidth) return;
      var box = vid.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      parts.forEach(function (p) {
        var v = lum(p.el.getBoundingClientRect(), box);
        if (v === null) return;
        p.el.setAttribute('data-ink', v.toFixed(2));
        set(p, p.light ? v > -0.1 : v > 0.1);
      });
    };
  };
  var deck = false; // PC에서 한 화면씩 넘기는 방식이 켜져 있는가

  // 솔잎 별: 한 점에서 위로 퍼지는 선. 단계가 갈수록 선이 는다.
  $$('.burst').forEach(function (svg) {
    var n = Number(svg.getAttribute('data-rays'));
    var ns = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * (i + 0.5)) / n, r = i % 2 ? 68 : 54;
      var l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', (Math.cos(a) * 7).toFixed(2));
      l.setAttribute('y1', (-Math.sin(a) * 7).toFixed(2));
      l.setAttribute('x2', (Math.cos(a) * r).toFixed(2));
      l.setAttribute('y2', (-Math.sin(a) * r).toFixed(2));
      l.style.transitionDelay = (i * 22) + 'ms';
      svg.appendChild(l);
    }
    var c = document.createElementNS(ns, 'circle');
    c.setAttribute('r', '2.5');
    svg.appendChild(c);
  });

  // 구역 제목: 아래에서 올라오게 하려고 한 겹 감싼다(한 화면씩 넘길 때만 쓰인다)
  $$('.scene .section-title:not(.reveal-title)').forEach(function (t) {
    var outer = document.createElement('span'), inner = document.createElement('span');
    outer.className = 'mask';
    inner.textContent = t.textContent;
    outer.appendChild(inner);
    t.textContent = '';
    t.appendChild(outer);
  });

  // 메뉴
  // 메뉴: 삼선을 누르면 화면 전체를 덮고, ×·Esc·메뉴 항목·넓은 화면 전환으로 닫는다. 열린 동안 뒤쪽은 스크롤되지 않는다
  var menuButton = $('.menu-button'), panel = $('#menu-panel'), menuClose = $('.menu-close');
  function setMenu(open, back) {
    if (panel.hidden === !open) return;
    panel.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    root.classList.toggle('menu-open', open);
    if (open) {
      if (!reduce) {
        // 판이 위에서 내려오고, 항목이 한 줄씩 아래에서 떠오르고, 아래쪽 묶음이 뒤따른다. ×는 반 바퀴 돌며 나타난다
        anim(panel, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 560, easing: EASE });
        $$('.menu-list a', panel).forEach(function (a, i) {
          anim(a.querySelector('.menu-en'), [{ transform: 'translateY(110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 160 + i * 55, fill: 'backwards', easing: EASE });
          anim(a, [{ borderBottomColor: 'rgba(255,255,255,0)' }, { borderBottomColor: 'rgba(255,255,255,0.12)' }], { duration: 600, delay: 160 + i * 55, fill: 'backwards', easing: EASE });
          [a.querySelector('.menu-no'), a.querySelector('.menu-ko')].forEach(function (el) {
            anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 320 + i * 55, fill: 'backwards', easing: EASE });
          });
        });
        anim($('.menu-foot', panel), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 620, fill: 'backwards', easing: EASE });
        anim(menuClose, [{ transform: 'rotate(-90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 200, fill: 'backwards', easing: EASE });
      }
      menuClose.focus();
    } else if (back) menuButton.focus();
  }
  menuButton.addEventListener('click', function () { setMenu(true); });
  menuClose.addEventListener('click', function () { setMenu(false, true); });
  panel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  panel.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false, true); return; }
    if (e.key !== 'Tab') return;
    var items = $$('button, a', panel), first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.matchMedia('(max-width: 900px)').addEventListener('change', function (e) { if (!e.matches) setMenu(false); });

  // 하는 일: 이름을 고르면(마우스를 올리거나 누르면) 사진과 설명이 바뀐다
  var tabs = $$('.svc-tab');
  var panelOf = function (t) { return $('#' + t.getAttribute('aria-controls')); };
  var current = null, prevTimer = 0, hoverTimer = 0;
  function wipe(tab) {
    // 새 사진이 앞 사진 위로 왼쪽에서 닦이듯 나타난다
    // 화이트·골드: 액자(흰 여백·금색 테두리)는 그대로 두고 사진만 닦이듯 바뀌며, 액자 그림자가 한 번 옅어졌다 돌아온다
    if (!reduce) {
      var ph = $('.svc-photo', panelOf(tab));
      // 앞 사진이 있으면 닦이는 동안 새 액자 바탕을 비워 앞 사진이 그대로 보이게 한다
      if ($('.svc-panel.prev')) { ph.style.background = 'transparent'; clearTimeout(ph._bg); ph._bg = setTimeout(function () { ph.style.background = ''; }, 680); }
      anim($('img', ph) || ph, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 620, easing: EASE });
      anim(ph, [{ '--sf': 1 }, { '--sf': 0.25, offset: 0.36 }, { '--sf': 1 }], { duration: 700, easing: 'ease-in-out' });
      if (root.classList.contains('deck')) {
        // 닦이는 사진의 가장자리를 금빛 빛줄기가 따라간다
        var sw = $('.sweep', ph);
        if (sw) anim(sw, [{ transform: 'translateX(-110%)', opacity: 1 }, { transform: 'translateX(' + (100 / 0.16 - 60).toFixed(0) + '%)', opacity: 1, offset: 0.92 }, { transform: 'translateX(' + (100 / 0.16).toFixed(0) + '%)', opacity: 0 }], { duration: 640, easing: EASE });
        $$('.svc-body h3, .svc-body p', panelOf(tab)).forEach(function (el, k) {
          anim(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 140 + k * 90, easing: EASE, fill: 'backwards' });
        });
      }
    }
  }
  function pick(tab, instant) {
    if (tab === current) return;
    var old = current;
    current = tab;
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-expanded', String(on));
      t.tabIndex = on ? 0 : -1;
      panelOf(t).classList.toggle('on', on);
      panelOf(t).classList.toggle('prev', t === old && !instant);
    });
    clearTimeout(prevTimer);
    if (instant) return;
    if (old) wipe(tab);
    prevTimer = setTimeout(function () { tabs.forEach(function (t) { panelOf(t).classList.toggle('prev', false); }); }, 660);
  }
  // 휴대폰·작은 창(펼치는 목록): 누른 서비스 이름이 머리말 바로 아래에 오도록 맞춘다.
  // 위에 펼쳐져 있던 서비스가 접히면서 누른 이름이 화면 위로 밀려 올라가는 것을 막는다(대표 2026-11-11)
  var narrowList = window.matchMedia('(max-width: 900px)'), pressed = null;
  function alignTab(t) {
    if (!narrowList.matches) return;
    var hh = (document.querySelector('.site-header') || { offsetHeight: 0 }).offsetHeight;
    var y = t.getBoundingClientRect().top + window.scrollY - hh;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (t, i) {
    // 누를 때는 손가락·마우스를 뗄 때(click) 바꾼다. 누르는 순간 초점이 와서 먼저 바뀌면 위 목록이 접혀
    // 손을 뗄 자리가 다른 요소가 되고 click이 사라진다. 키보드로 초점이 올 때는 바로 바꾼다
    t.addEventListener('pointerdown', function () { pressed = t; });
    t.addEventListener('click', function () { pressed = null; clearTimeout(hoverTimer); pick(t); alignTab(t); });
    t.addEventListener('focus', function () { if (pressed !== t) pick(t); });
    // 마우스가 스쳐 지나갈 때는 바꾸지 않고, 잠깐 머물렀을 때만 바꾼다
    t.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { pick(t); }, 110);
    });
    t.addEventListener('pointerleave', function () { clearTimeout(hoverTimer); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      tabs[(i + d + tabs.length) % tabs.length].focus();
    });
  });
  pick(tabs[0]);
  // 하는 일 사진마다 빛줄기 층을 하나씩 붙인다(한 화면씩 넘길 때만 보인다)
  $$('.svc-photo').forEach(function (ph) {
    ['sweep'].forEach(function (c) { var i = document.createElement('i'); i.className = c; i.setAttribute('aria-hidden', 'true'); ph.appendChild(i); });
  });

  // 작업 사진: 올려 두거나 고른 사진이 넓어진다(한 화면씩 넘길 때만 모양이 달라진다)
  var works = $$('.work');
  function openWork(w) { works.forEach(function (x) { x.classList.toggle('open', x === w); }); }
  works.forEach(function (w) {
    w.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') openWork(w); });
    w.addEventListener('focus', function () { openWork(w); });
    w.addEventListener('click', function () { openWork(w); });
  });
  openWork(works[0]);

  // 소개 문장: 낱말로 나눈다(차례로 밝아진다)
  var statement = $('.statement');
  var words = [];
  statement.textContent.split(' ').forEach(function (w, i, all) {
    if (i === 0) statement.textContent = '';
    var s = document.createElement('span');
    s.className = 'word';
    s.textContent = w;
    statement.appendChild(s);
    if (i < all.length - 1) statement.appendChild(document.createTextNode(' '));
    words.push(s);
  });

  // 스크롤하는 화면(휴대폰, 작은 창)에서의 움직임
  var steps = $$('.step'), stepsBox = $('.steps'), fill = $('.steps-fill');
  var frames = $$('.work-frame');
  var fx = false; // 스크롤 반응 세 가지를 쓰는가(움직임 줄이기 설정이 아닐 때 켠다)
  // 소개 제목 조명(스크롤하는 화면): 제목이 화면에 올라오면 빛이 왼쪽에서 오른쪽으로 한 번 훑고(PC 소개에 들어올 때와 같은 1.7초),
  // 그 뒤로는 PC에서 마우스를 놓아 둔 것처럼 제목 위를 천천히 떠돈다. 제목이 화면 아래로 빠졌다 다시 올라오면 또 훑는다
  var mSwept = false, mSweepAt = 0, mLamp = null;
  var flowTitle = $('.reveal-title'), flowCta = $('.cta'), touchX = -1;
  // 화이트·골드: 스크롤하는 화면에서 소개 구역을 덮는 어둠(조명이 켜지며 걷힌다)과 문의 구역에 남는 빛(조명이 꺼지며 줄어든다)
  var introSec = $('.intro'), procSec = $('.process'), mDark = document.createElement('div'), mLight = document.createElement('div'), mLevel = -1;
  mDark.className = 'm-dark'; mDark.setAttribute('aria-hidden', 'true'); introSec.insertBefore(mDark, introSec.firstChild);
  mLight.className = 'm-light'; mLight.setAttribute('aria-hidden', 'true'); flowCta.insertBefore(mLight, flowCta.firstChild);
  var sm = function (t, a, b) { var x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  function setLight(on) { root.classList.toggle('lt-wh', on); }
  function onScroll() {
    if (deck) return;
    var vh = window.innerHeight;
    if (fx) {
      // 소개 제목: 화면 아래 92%에서 46%까지 올라오는 동안 왼쪽부터 흰 글자로 채워진다
      var tr = flowTitle.getBoundingClientRect();
      if (tr.top > vh) { mSwept = false; mSweepAt = 0; }
      else if (!mSwept && tr.top < vh * 0.8) { mSwept = true; mSweepAt = performance.now(); }
      // 작업 사진: 사진 가운데가 화면의 18%~82% 높이에 있으면 색이 돌아온다
      frames.forEach(function (f) {
        var r = f.getBoundingClientRect(), c = r.top + r.height / 2;
        f.parentNode.classList.toggle('lit', c > vh * 0.18 && c < vh * 0.82);
      });
      // 소개 구역: 위쪽이 화면 높이의 70%까지 올라오면 PC와 같은 조명 장치가 1.5초 동안 켜진다
      // (주 조명 → 보조광 → 천장 네 대가 깜빡 켜지고 흰빛이 화면을 덮었다 걷히면 흰 소개가 드러난다).
      // 다시 위로 올라가 소개가 화면 아래로 내려가면 어두워져 있다가, 다시 내려오면 또 켜진다
      var ir = introSec.getBoundingClientRect();
      var pi = (vh * 0.92 - ir.top) / (vh * 0.52);
      if (mLevel < 0) { mLevel = pi >= 0.42 ? 1 : 0; mDark.style.opacity = mLevel ? '0' : '1'; }
      else if (mLevel === 0 && pi >= 0.42) { mLevel = 1; playRig(1.5, drawOnM(), function () {}); }
      else if (mLevel === 1 && pi < 0.02) { mLevel = 0; rigRun = null; rigReset(); mDark.style.opacity = '1'; }
      // 문의 구역(암실): 위쪽이 화면 맨 아래에서 40% 높이까지 올라오는 동안 천장 줄 → 보조광이 꺼지고,
      // 마지막 빛이 위쪽 가장자리의 손가락 자리(없으면 가운데)에 둥글게 남았다 사라진다
      var cr = flowCta.getBoundingClientRect();
      var q = Math.max(0, Math.min(1, (vh - cr.top) / (vh * 0.6)));
      var cx = touchX >= 0 ? Math.max(0, Math.min(cr.width, touchX - cr.left)) : cr.width / 2;
      var diag = Math.sqrt(Math.pow(Math.max(cx, cr.width - cx), 2) + cr.height * cr.height);
      var la = (1 - 0.3 * sm(q, 0, 0.3) - 0.25 * sm(q, 0.3, 0.55)) * (1 - sm(q, 0.8, 0.97));
      var lr = diag * 2.6 + (cr.width * 0.22 - diag * 2.6) * sm(q, 0.45, 0.8);
      mLight.style.setProperty('--a', la.toFixed(3));
      mLight.style.setProperty('--r', lr.toFixed(0) + 'px');
      mLight.style.setProperty('--cx', cx.toFixed(0) + 'px');
    }
    // 머리말: 흰 구역(소개~과정) 위에 있으면 흰 판으로
    var hh = $('.site-header').offsetHeight;
    setLight(procSec.getBoundingClientRect().bottom > hh / 2); // 첫 화면(밝은 영상)부터 과정까지 흰 판, 문의만 검은 판
    // 소개 문장: 화면 아래 85%에서 45%까지 올라오는 동안 낱말이 차례로 밝아진다
    var sr = statement.getBoundingClientRect();
    var p = (vh * 0.85 - sr.top) / (vh * 0.4 + sr.height);
    words.forEach(function (w, i) { w.style.opacity = reduce || p * words.length > i ? 1 : 0.18; });
    // 작업 사진: 틀 안에서 사진이 천천히 따로 움직인다
    if (!reduce) frames.forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var k = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      f.firstElementChild.style.transform = 'translateY(' + (-7 + k * -6.5).toFixed(2) + '%)';
    });
    // 과정: 구역을 지나가는 만큼 선이 차오르고 단계가 켜진다
    var pr = stepsBox.getBoundingClientRect();
    var q = Math.max(0, Math.min(1, (vh * 0.8 - pr.top) / (vh * 0.5)));
    fill.style.transform = 'scaleX(' + q.toFixed(3) + ')';
    steps.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var on = reduce || (window.innerWidth > 900 ? q > (i + 0.2) / steps.length : r.top < vh * 0.8);
      s.classList.toggle('on', on);
    });
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // 아래 표시: 스크롤하는 화면에서는 소개로 내려가고, 한 화면씩 넘길 때는 다음 화면으로 간다
  $('.scroll-hint').addEventListener('click', function () {
    if (deck) step(1); else $('#page-content').scrollIntoView({ block: 'start' });
  });

  // ── 한 화면씩 넘기기 ─────────────────────────────────────────────────────
  var scenes = $$('.scene');
  var END = scenes.length - 1;
  var INTRO = scenes.indexOf($('.intro')), SVC = scenes.indexOf($('.services')), WORK = scenes.indexOf($('.works')), PROC = scenes.indexOf($('.process'));
  var cur = 0, leaving = -1, busy = false, pending = -1, holdUntil = 0, timers = [], fillAnim = null, sweepAt = 0;
  var mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.6, at: 0 };
  var title = $('.reveal-title');
  var MOVE = 900, MOVE_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

  var indexNav = $('.deck-index');
  var indexButtons = scenes.map(function (s, i) {
    var b = document.createElement('button'), sp = document.createElement('span');
    b.type = 'button';
    sp.textContent = s.getAttribute('data-name');
    b.appendChild(sp);
    b.setAttribute('aria-label', s.getAttribute('data-name') + ' 화면으로 이동');
    b.addEventListener('click', function () { ask(i); });
    indexNav.appendChild(b);
    return b;
  });

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  // 머리말, 이동 표시, 연기 화면을 지금 장면에 맞춘다
  function setChrome(n) {
    indexButtons.forEach(function (b, i) { b.setAttribute('aria-current', String(i === n)); });
  }
  // 화이트·골드: 첫 화면과 문의는 암실, 그 사이는 흰 촬영장. 연기는 문의(암실)에서만 다른 화면 위에 돈다
  var DARK = function (n) { return n === 0 || n === END; };
  var shadowT0 = 0; // 이때부터 0.45초 동안 그림자가 길고 옅은 상태에서 제자리로 내려앉는다

  // ── 조명 장치: 넘김 1→2 "조명이 켜진다"(1.7초), 4→5 "조명이 꺼진다"(1.45초)와 되돌아가기 ──
  var rig = $('.rig'), RG = {};
  ['dim', 'white', 'shade', 'left', 'dark'].forEach(function (k) { RG[k] = $('.rig-' + k, rig); });
  RG.wk = $('.rig-wash.k', rig); RG.wf = $('.rig-wash.f', rig); RG.bk = $('.rig-box.k', rig); RG.bf = $('.rig-box.f', rig);
  RG.box = $('.rig-bars', rig); RG.bars = $$('.rig-bars i', rig);
  var rigRun = null;
  // 조명 한 대가 켜지는 밝기: 30% → 0.05초 → 10% → 0.06초 → 100%(예열되며 깜빡 한 번)
  function flick(t, a) { return t < a ? 0 : t < a + 0.05 ? 0.3 : t < a + 0.11 ? 0.1 : 0.1 + 0.9 * sm(t, a + 0.11, a + 0.24); }
  function op(el, v) { el.style.opacity = Math.max(0, Math.min(1, v)).toFixed(3); }
  function place(el, x, y, sc) { el.style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px) scale(' + sc.toFixed(3) + ')'; }
  function hole(r, x, y) {
    RG.dark.classList.toggle('zero', r < 2);
    RG.dark.style.setProperty('--r', Math.max(r, 2).toFixed(0) + 'px');
    RG.dark.style.setProperty('--x', x.toFixed(0) + 'px');
    RG.dark.style.setProperty('--y', y.toFixed(0) + 'px');
  }
  function rigReset() {
    rigRun = null;
    rig.classList.remove('on');
    $$('*', rig).forEach(function (el) { el.style.opacity = ''; el.style.transform = ''; });
    RG.dark.classList.remove('zero');
    RG.box.classList.remove('dim');
  }
  function playRig(sec, draw, done) {
    var id = {}, t0 = performance.now();
    rigRun = id;
    rig.classList.add('on');
    (function tick(now) {
      if (rigRun !== id) return;
      var t = Math.max(0, (now - t0) / 1000);
      draw(Math.min(t, sec));
      if (t < sec) requestAnimationFrame(tick); else { rigReset(); done(); }
    })(t0);
  }
  // 1 → 2: 휠 → 살짝 어두워짐(스위치 직전의 숨) → 주 조명(오른쪽 위 소프트박스) → 보조광(왼쪽) → 천장 네 대 → 흰 호리존이 드러나며 조명 모양은 위로 빠짐
  function drawOn(from, to) {
    var W = window.innerWidth, H = window.innerHeight, swapped = false;
    to.style.opacity = '0'; to.style.zIndex = '3';
    return function (t) {
      op(RG.dim, t < 0.12 ? 0.22 * sm(t, 0, 0.1) : 0.22 * (1 - sm(t, 0.12, 0.2)));
      var k = flick(t, 0.15), f = flick(t, 0.40), up = sm(t, 0.85, 1.35);
      op(RG.wk, 0.95 * k * (1 - sm(t, 0.85, 1.2))); place(RG.wk, W * 0.86, H * 0.24, 0.4 + 0.95 * sm(t, 0.15, 0.85));
      op(RG.wf, 0.85 * f * (1 - sm(t, 0.85, 1.2))); place(RG.wf, W * 0.05, H * 0.46, 0.35 + 0.8 * sm(t, 0.40, 0.85));
      op(RG.bk, k * (1 - up)); op(RG.bf, f * (1 - up));
      var lift = 'translateY(' + (-70 * up).toFixed(1) + 'px)';
      RG.bk.style.transform = RG.bf.style.transform = RG.box.style.transform = lift;
      RG.bars.forEach(function (el, i) { op(el, flick(t, 0.62 + i * 0.07) * (1 - up)); });
      op(RG.white, sm(t, 0.6, 0.85) * (1 - sm(t, 0.88, 1.3)));
      from.style.filter = 'brightness(' + (1 + 1.8 * sm(t, 0.15, 0.75)).toFixed(3) + ') contrast(' + (1 - 0.35 * sm(t, 0.15, 0.75)).toFixed(3) + ')';
      if (t >= 0.85 && !swapped) { swapped = true; from.style.opacity = '0'; to.style.opacity = '1'; }
      if (swapped) to.style.transform = 'translateY(' + (3 * (1 - sm(t, 0.85, 1.45))).toFixed(3) + '%)';
    };
  }
  // 휴대폰·작은 창: drawOn과 같은 순서로 켜고, 장면을 바꾸는 대신 흰빛이 덮은 사이에 소개의 어둠을 걷는다
  function drawOnM() {
    var W = window.innerWidth, H = window.innerHeight, swapped = false;
    return function (t) {
      op(RG.dim, t < 0.12 ? 0.22 * sm(t, 0, 0.1) : 0.22 * (1 - sm(t, 0.12, 0.2)));
      var k = flick(t, 0.15), f = flick(t, 0.40), up = sm(t, 0.85, 1.35);
      op(RG.wk, 0.95 * k * (1 - sm(t, 0.85, 1.2))); place(RG.wk, W * 0.84, H * 0.22, 0.4 + 0.95 * sm(t, 0.15, 0.85));
      op(RG.wf, 0.85 * f * (1 - sm(t, 0.85, 1.2))); place(RG.wf, W * 0.06, H * 0.5, 0.35 + 0.8 * sm(t, 0.40, 0.85));
      op(RG.bk, k * (1 - up)); op(RG.bf, f * (1 - up));
      var lift = 'translateY(' + (-70 * up).toFixed(1) + 'px)';
      RG.bk.style.transform = RG.bf.style.transform = RG.box.style.transform = lift;
      RG.bars.forEach(function (el, i) { op(el, flick(t, 0.62 + i * 0.07) * (1 - up)); });
      op(RG.white, sm(t, 0.6, 0.85) * (1 - sm(t, 0.88, 1.4)));
      if (t >= 0.85 && !swapped) { swapped = true; mDark.style.opacity = '0'; }
    };
  }
  // 휴대폰·작은 창: 맨 위 첫 화면에서 아래로 넘기면(손가락·휠) PC처럼 조명이 켜지며 소개로 한 번에 넘어간다(대표 11-14).
  // 흰빛이 화면을 덮은 사이(0.85초)에 소개 맨 위로 옮긴다. 그 뒤로는 평소처럼 스크롤한다(첫 화면 말고는 한 번에 넘기지 않는다)
  var mJump = false, jumpY = -1;
  function atHeroTop() {
    return !deck && fx && !mJump && !root.classList.contains('menu-open') && window.scrollY < Math.max(40, hero.offsetHeight * 0.3);
  }
  function titleLight(now) {
    requestAnimationFrame(titleLight);
    if (deck || !fx) return;
    var tr = flowTitle.getBoundingClientRect(), vh = window.innerHeight, W = window.innerWidth;
    if (tr.bottom < 0 || tr.top > vh) return;
    var tx, ty, k, u = mSweepAt ? (now - mSweepAt) / 1700 : -1;
    if (u < 0) { tx = -W * 0.6; ty = tr.height * 0.5; k = 1; }
    else if (u <= 1) { var e = u * u * (3 - 2 * u); tx = -W * 0.3 + (tr.width + W * 0.6) * e; ty = tr.height * 0.5; k = 0.3; }
    else { var q = (now - mSweepAt) / 1000; tx = tr.width * (0.5 + 0.45 * Math.sin(q * 0.5 + 2.2)); ty = tr.height * (0.5 + 0.3 * Math.sin(q * 0.8)); k = 0.04; }
    if (!mLamp) mLamp = { x: tx, y: ty };
    mLamp.x += (tx - mLamp.x) * k; mLamp.y += (ty - mLamp.y) * k;
    flowTitle.style.setProperty('--lx', mLamp.x.toFixed(1) + 'px');
    flowTitle.style.setProperty('--ly', mLamp.y.toFixed(1) + 'px');
    flowTitle.style.setProperty('--lr', Math.round(Math.max(170, W * 0.5)) + 'px');
  }
  requestAnimationFrame(titleLight);
  function jumpIntro() {
    mJump = true;
    mLevel = 1; // 스크롤로 켜지는 조명은 다시 틀지 않는다
    var draw = drawOnM(), moved = false, hdr = $('.site-header');
    playRig(1.5, function (t) {
      draw(t);
      // 첫 화면 사진이 조명을 받아 하얗게 날아간다(PC 넘김과 같은 값)
      hero.style.filter = t < 0.85 ? 'brightness(' + (1 + 1.8 * sm(t, 0.15, 0.75)).toFixed(3) + ') contrast(' + (1 - 0.35 * sm(t, 0.15, 0.75)).toFixed(3) + ')' : '';
      if (t >= 0.85 && !moved) {
        moved = true;
        // 소개 제목은 빛이 꺼진 채로 옮기고, 흰빛이 걷히기 시작하면 빛이 왼쪽에서 오른쪽으로 훑는다
        mSwept = true; mSweepAt = performance.now() + 150; mLamp = null;
        var y = introSec.getBoundingClientRect().top + window.scrollY - (hdr ? hdr.offsetHeight : 0);
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      }
    }, function () { hero.style.filter = ''; mJump = false; });
  }
  window.addEventListener('touchstart', function (e) { jumpY = e.touches.length === 1 ? e.touches[0].clientY : -1; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (mJump) { e.preventDefault(); return; }
    if (jumpY < 0 || !atHeroTop()) return;
    if (jumpY - e.touches[0].clientY > 14) { e.preventDefault(); jumpY = -1; jumpIntro(); }
  }, { passive: false });
  window.addEventListener('wheel', function (e) {
    if (deck || e.ctrlKey) return;
    if (mJump) { e.preventDefault(); return; }
    if (e.deltaY > 0 && atHeroTop()) { e.preventDefault(); jumpIntro(); }
  }, { passive: false });
  // 2 → 1: 천장 줄 → 보조광 → 주 조명 순서로 꺼지고, 주 조명은 잔광을 남겼다 사그라든다(0.9초)
  function drawOnBack(from, to) {
    var W = window.innerWidth, H = window.innerHeight;
    from.style.zIndex = '3'; to.style.opacity = '1';
    place(RG.wk, W * 0.86, H * 0.24, 1.35); place(RG.wf, W * 0.05, H * 0.46, 1.15);
    return function (t) {
      from.style.opacity = (1 - sm(t, 0.04, 0.3)).toFixed(3);
      RG.bars.forEach(function (el, i) { var a = (3 - i) * 0.05; op(el, 1 - sm(t, a, a + 0.08)); });
      var f = 1 - sm(t, 0.3, 0.4), k = t < 0.48 ? 1 : 0.3 * (1 - sm(t, 0.6, 0.88)) + 0.7 * (1 - sm(t, 0.48, 0.55));
      op(RG.wf, 0.85 * f); op(RG.bf, f);
      op(RG.wk, 0.95 * k); op(RG.bk, k);
      to.style.filter = 'brightness(' + (1 + 1.8 * (1 - sm(t, 0.2, 0.85))).toFixed(3) + ') contrast(' + (1 - 0.35 * (1 - sm(t, 0.2, 0.85))).toFixed(3) + ')';
    };
  }
  // 4 → 5: 천장 줄이 오른쪽부터 꺼짐 → 보조광 꺼짐 → 주 조명 하나가 마우스 자리만 비춤 → 잔광이 사그라들고 어둠(1.45초)
  function drawOff(from, to) {
    var W = window.innerWidth, H = window.innerHeight, x = mouse.x, y = mouse.y, swapped = false;
    var far = Math.sqrt(Math.pow(Math.max(x, W - x), 2) + Math.pow(Math.max(y, H - y), 2)) * 2.3;
    RG.box.classList.add('dim');
    to.style.opacity = '0'; to.style.zIndex = '3';
    to.style.setProperty('--gx', x.toFixed(0) + 'px'); to.style.setProperty('--gy', y.toFixed(0) + 'px');
    return function (t) {
      RG.bars.forEach(function (el, i) { var a = (3 - i) * 0.07; op(el, 1 - sm(t, a, a + 0.06)); });
      op(RG.shade, 0.9 * sm(t, 0, 0.35));
      op(RG.left, sm(t, 0.3, 0.5));
      op(RG.dark, sm(t, 0.45, 0.6));
      hole(t < 0.95 ? far + (W * 0.17 - far) * sm(t, 0.5, 0.92) : W * 0.17 * (1 - sm(t, 0.95, 1.15)), x, y);
      if (t >= 1.15 && !swapped) { swapped = true; from.style.opacity = '0'; to.style.opacity = '1'; }
      if (swapped) op(RG.dark, 1 - sm(t, 1.15, 1.45));
    };
  }
  // 5 → 4: 마우스 자리에서 주 조명이 켜지고 → 보조광 → 천장 줄 순서로 켜진다(1.0초)
  function drawOffBack(from, to) {
    var W = window.innerWidth, H = window.innerHeight, x = mouse.x, y = mouse.y;
    var far = Math.sqrt(Math.pow(Math.max(x, W - x), 2) + Math.pow(Math.max(y, H - y), 2)) * 2.3;
    RG.box.classList.add('dim');
    from.style.opacity = '0'; to.style.opacity = '1'; to.style.zIndex = '3';
    return function (t) {
      op(RG.dark, 1 - sm(t, 0.72, 0.92));
      hole(W * 0.17 * flick(t, 0.04) + (far - W * 0.17) * sm(t, 0.3, 0.75), x, y);
      op(RG.left, 1 - flick(t, 0.32));
      op(RG.shade, 0.9 * (1 - sm(t, 0.55, 0.85)));
      RG.bars.forEach(function (el, i) { op(el, flick(t, 0.52 + i * 0.06) * (1 - sm(t, 0.82, 1.0))); });
    };
  }

  // 장면에 들어왔을 때 한 번 펼쳐지는 움직임
  function enter(n) {
    scenes[n].classList.add('in');
    if (n === INTRO) {
      sweepAt = performance.now() + 200; // 조명이 제목을 한 번 훑고 지나간다
      // 화이트·골드: 금색 윤곽선 제목이 왼쪽부터 그려진다(0.65초). 그림자·바닥 반사까지 보이게 위아래는 넉넉히 둔다
      if (deck) anim(title, [{ clipPath: 'inset(-30% 100% -120% 0)' }, { clipPath: 'inset(-30% 0 -120% 0)' }], { duration: 650, delay: 160, easing: EASE, fill: 'backwards' });
      words.forEach(function (w, k) { later(function () { w.style.opacity = 1; }, 620 + k * 130); });
    }
    if (n === SVC) wipe(current);
    if (n === PROC) {
      steps.forEach(function (s, k) { later(function () { s.classList.add('on'); }, 480 + k * 360); });
      fillAnim = anim(fill, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 360 * steps.length, delay: 380, easing: 'linear', fill: 'both' });
      later(function () { stepsBox.classList.add('done'); }, 480 + steps.length * 360 + 500);
    }
  }
  // 장면을 떠난 뒤 처음 상태로 돌린다(다시 들어오면 또 펼쳐진다)
  function reset(n) {
    scenes[n].classList.remove('in');
    if (n === INTRO) words.forEach(function (w) { w.style.opacity = 0.18; });
    if (n === PROC) {
      steps.forEach(function (s) { s.classList.remove('on'); });
      stepsBox.classList.remove('done');
      if (fillAnim) { fillAnim.cancel(); fillAnim = null; }
      fill.style.transform = 'scaleX(0)';
    }
  }

  // 하는 일의 설명 높이를 다섯 개 중 가장 긴 것에 맞춘다(서비스를 넘길 때 사진 크기가 달라지지 않게)
  function measure() {
    if (!deck) return;
    var box = scenes[SVC], m = 0;
    box.style.setProperty('--body-h', '0px');
    $$('.svc-body', box).forEach(function (b) { m = Math.max(m, b.offsetHeight); });
    box.style.setProperty('--body-h', m + 'px');
  }

  function goTo(n) {
    if (!deck || busy || n === cur || n < 0 || n > END) return;
    var fromIdx = cur, from = scenes[fromIdx], to = scenes[n], fwd = n > fromIdx;
    var ae = document.activeElement;
    if (ae && from.contains(ae)) ae.blur();
    busy = true; leaving = fromIdx; cur = n;
    clearTimers();
    // 하는 일은 위에서 오면 첫 서비스, 아래에서 올라오면 마지막 서비스부터 보인다
    if (n === SVC && !(document.activeElement && to.contains(document.activeElement))) pick(tabs[fwd ? 0 : tabs.length - 1], true);
    to.classList.remove('in');
    to.style.opacity = '1';
    var anims = [], dur = MOVE, enterAt = 360, lightAt = 0, hazeAt = 0, rigSec = 0, draw = null;
    var dFrom = DARK(fromIdx), dTo = DARK(n);
    if (dFrom !== dTo) {
      // 암실 ↔ 흰 촬영장: 조명이 켜지거나 꺼진다
      if (fromIdx === 0) { rigSec = 1.7; lightAt = 550; enterAt = 700; draw = drawOn(from, to); shadowT0 = performance.now() + 1250; }
      else if (n === 0) { rigSec = 0.9; lightAt = 450; enterAt = 300; draw = drawOnBack(from, to); }
      else if (n === END) { rigSec = 1.45; lightAt = 950; enterAt = 800; hazeAt = 1150; draw = drawOff(from, to); }
      else { rigSec = 1.0; lightAt = 300; enterAt = 400; draw = drawOffBack(from, to); shadowT0 = performance.now() + 620; }
      dur = rigSec * 1000;
    } else if (!dFrom) {
      // 흰 화면끼리: 다음 판이 아래에서 올라와 덮고, 지금 화면은 어두워지는 대신 그림자가 짧아지며(조명이 위로 빠짐) 밀려 올라간다
      var up = fwd ? to : from, down = fwd ? from : to;
      up.style.zIndex = '3';
      up.classList.add('sheet');
      anims.push(anim(up, fwd ? [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
      anims.push(anim(down, fwd ? [{ transform: 'translateY(0)', '--sk': 1 }, { transform: 'translateY(-16%)', '--sk': 0.15 }] : [{ transform: 'translateY(-16%)', '--sk': 0.15 }, { transform: 'translateY(0)', '--sk': 1 }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
    } else if (fwd) {
      // 암실끼리(첫 화면 ↔ 문의, 이동 표시·Home·End로): 다음 화면이 아래에서 올라와 덮고, 지금 화면은 조금 밀려 올라가며 어두워진다
      to.style.zIndex = '3';
      anims.push(anim(to, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
      anims.push(anim(from, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-16%)', opacity: 0.3 }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
    } else {
      from.style.zIndex = '3';
      anims.push(anim(from, [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
      anims.push(anim(to, [{ transform: 'translateY(-16%)', opacity: 0.3 }, { transform: 'translateY(0)', opacity: 1 }], { duration: dur, easing: MOVE_EASE, fill: 'both' }));
    }
    setChrome(n);
    // 머리말은 화면이 하얘지는(어두워지는) 때에 맞춰 바꾸고, 연기는 문의 암실이 드러난 뒤에 돌아온다
    setTimeout(function () { if (deck && cur === n) setLight(n !== END); }, lightAt);
    if (n !== END) root.classList.remove('haze-on');
    else setTimeout(function () { if (deck && cur === END) root.classList.add('haze-on'); }, hazeAt);
    setTimeout(function () { if (deck && cur === n) enter(n); }, enterAt);
    var finished = false;
    var done = function () {
      if (finished) return;
      finished = true;
      if (rigSec) rigReset();
      if (!deck) return;
      from.classList.remove('current');
      to.classList.add('current');
      anims.forEach(function (a) { if (a) a.cancel(); });
      from.style.opacity = from.style.zIndex = to.style.opacity = to.style.zIndex = '';
      from.style.filter = to.style.filter = from.style.transform = to.style.transform = '';
      from.classList.remove('sheet'); to.classList.remove('sheet');
      reset(fromIdx);
      busy = false; leaving = -1;
      var p = pending;
      pending = -1;
      if (p >= 0 && p !== cur) goTo(p);
    };
    if (draw) playRig(rigSec, draw, done);
    if (anims[0]) anims[0].onfinish = done;
    setTimeout(done, dur + (draw ? 400 : 80));
  }
  // 누르거나 초점이 옮겨 와서 가야 할 때: 넘어가는 중이면 끝난 뒤에 간다
  function ask(n) { if (busy) pending = n; else goTo(n); }
  // 휠·키보드 한 번: 하는 일에서는 서비스를 하나씩 넘기고, 끝에 닿으면 다음 화면으로 간다
  function step(d) {
    if (!deck || busy || performance.now() < holdUntil) return;
    if (cur === SVC) {
      var i = tabs.indexOf(current) + d;
      if (i >= 0 && i < tabs.length) { pick(tabs[i]); holdUntil = performance.now() + 640; return; }
    }
    goTo(cur + d);
  }

  function startDeck() {
    var mid = window.innerHeight / 2, best = 0;
    scenes.forEach(function (s, i) { if (s.getBoundingClientRect().top <= mid) best = i; });
    deck = true; cur = best; busy = false; leaving = -1; pending = -1;
    root.classList.add('deck');
    window.scrollTo(0, 0);
    frames.forEach(function (f) { f.firstElementChild.style.transform = ''; f.parentNode.classList.toggle('lit', false); });
    words.forEach(function (w) { w.style.opacity = 0.18; });
    steps.forEach(function (s) { s.classList.remove('on'); });
    fill.style.transform = 'scaleX(0)';
    scenes.forEach(function (s, i) { s.classList.toggle('current', i === cur); s.classList.remove('in'); });
    setChrome(cur);
    setLight(cur !== END);
    root.classList.toggle('haze-on', cur === END);
    measure();
    enter(cur);
  }
  function stopDeck() {
    deck = false; busy = false; leaving = -1; pending = -1;
    clearTimers();
    if (fillAnim) { fillAnim.cancel(); fillAnim = null; }
    stepsBox.classList.remove('done');
    scenes.forEach(function (s) {
      if (s.getAnimations) s.getAnimations().forEach(function (a) { a.cancel(); });
      s.classList.remove('current', 'in');
      s.style.opacity = s.style.zIndex = '';
    });
    if (rigRun) rigReset();
    scenes.forEach(function (s) { s.style.filter = s.style.transform = ''; s.classList.remove('sheet'); });
    root.classList.remove('deck', 'on-light', 'haze-on');
    window.scrollTo(0, scenes[cur].getBoundingClientRect().top + window.pageYOffset - (cur ? $('.site-header').offsetHeight : 0));
    onScroll();
  }

  // 움직임 줄이기: 첫 화면 영상은 재생하지 않고 첫 장면에 멈춰 둔다(아래 효과 코드는 돌지 않는다)
  if (reduce) { var still = $('.hero-vid'); if (still) { still.src = heroSrc(); var stillInk = heroInk(still); still.addEventListener('loadeddata', stillInk); } return; }

  // 스크롤하는 화면의 반응 세 가지를 켠다(소개 제목 채워지기, 작업 사진 색 돌아오기, 문의 구역 빛 번지기)
  fx = true;
  root.classList.add('fx');
  window.addEventListener('touchstart', function (e) { if (e.touches.length) touchX = e.touches[0].clientX; }, { passive: true });
  onScroll();

  // 첫 화면 글자: 한 줄씩 아래에서 올라와 자리를 잡는다 (글자 굵기 움직임은 홈 ASTRA에만 쓴다)
  $$('.hero-words .line > span').forEach(function (el, i) {
    anim(el, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 1200, delay: 200 + i * 150, fill: 'backwards', easing: EASE });
  });
  [$('.hero h1'), $('.hero-actions')].forEach(function (el, i) {
    anim(el, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 850 + i * 140, fill: 'backwards', easing: EASE });
  });
  anim($('.wheel-dot'), [{ transform: 'translateY(0)', opacity: 1, offset: 0 }, { transform: 'translateY(15px)', opacity: 0, offset: 0.7 }, { transform: 'translateY(15px)', opacity: 0, offset: 1 }], { duration: 1600, iterations: Infinity, easing: 'ease-in-out' });
  anim($('.arrow'), [{ transform: 'translateY(-6px) rotate(45deg)' }, { transform: 'translateY(8px) rotate(45deg)' }], { duration: 1100, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });

  // 흐르는 띠: 한 묶음을 복사해 끊김 없이 흐르게 한다. 마우스를 올리면 느려진다.
  var track = $('.band-track'), set = $('.band-set');
  track.appendChild(set.cloneNode(true));
  track.appendChild(set.cloneNode(true));
  var flow = anim(track, [{ transform: 'translateX(0)' }, { transform: 'translateX(-33.3333%)' }], { duration: 26000, iterations: Infinity, easing: 'linear' });
  if (flow) {
    track.addEventListener('pointerenter', function () { flow.playbackRate = 0.25; });
    track.addEventListener('pointerleave', function () { flow.playbackRate = 1; });
  }

  // 버튼이 마우스 쪽으로 살짝 끌려온다(마우스가 있는 기기에서만)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.magnet').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () {
        anim(b, [{ transform: b.style.transform || 'none' }, { transform: 'none' }], { duration: 500, easing: EASE });
        b.style.transform = '';
      });
    });
  }

  // 한 화면씩 넘기기를 켜는 조건: 넓고 높이가 충분하고 마우스를 쓰는 화면
  var mq = window.matchMedia('(min-width: 1100px) and (min-height: 620px) and (hover: hover) and (pointer: fine)');
  function applyMode() { if (mq.matches !== deck) { if (mq.matches) startDeck(); else stopDeck(); } }
  if (mq.addEventListener) mq.addEventListener('change', applyMode); else if (mq.addListener) mq.addListener(applyMode);
  applyMode();
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(measure, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  // 휠: 한 번 굴리면 한 화면. 터치패드의 관성으로 이어지는 약한 신호는 한 번으로 친다
  var lastWheelAt = 0, lastAbs = 0;
  window.addEventListener('wheel', function (e) {
    if (!deck || e.ctrlKey) return;
    e.preventDefault();
    var now = performance.now(), abs = Math.abs(e.deltaY);
    var tail = now - lastWheelAt < 90 && abs <= lastAbs * 1.15;
    lastWheelAt = now; lastAbs = abs;
    if (tail || abs < 4) return;
    step(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  // 키보드: 아래·위 화살표, Page Down·Up, 스페이스, Home·End
  document.addEventListener('keydown', function (e) {
    if (!deck || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, onTab = t.classList && t.classList.contains('svc-tab'), free = t === document.body || t === root;
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || t.isContentEditable;
    if (typing) return;
    var k = e.key, d = 0;
    if (k === 'PageDown' || (k === 'ArrowDown' && !onTab) || (k === ' ' && !e.shiftKey && free)) d = 1;
    else if (k === 'PageUp' || (k === 'ArrowUp' && !onTab) || (k === ' ' && e.shiftKey && free)) d = -1;
    else if (k === 'Home') { e.preventDefault(); ask(0); return; }
    else if (k === 'End') { e.preventDefault(); ask(END); return; }
    if (d) { e.preventDefault(); step(d); }
  });
  // 터치 화면이 달린 노트북: 위아래로 쓸면 넘어간다
  var touchY = null;
  window.addEventListener('touchstart', function (e) { touchY = deck ? e.touches[0].clientY : null; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!deck || touchY === null) return;
    var dy = touchY - e.changedTouches[0].clientY;
    touchY = null;
    if (Math.abs(dy) > 48) step(dy > 0 ? 1 : -1);
  }, { passive: true });
  // Tab으로 다른 장면의 버튼에 초점이 가면 그 장면으로 넘어간다
  document.addEventListener('focusin', function (e) {
    if (!deck || !e.target.closest) return;
    var s = e.target.closest('.scene');
    var i = s ? scenes.indexOf(s) : -1;
    if (i >= 0 && i !== cur) ask(i);
  });
  // 쪽 안의 바로가기(작업 보기, 문의)는 그 장면으로 넘어간다
  document.addEventListener('click', function (e) {
    if (!deck || !e.target.closest) return;
    var a = e.target.closest('a[href^="#"]');
    var id = a ? a.getAttribute('href').slice(1) : '';
    var s = id ? document.getElementById(id) : null;
    var i = s && s.closest('.scene') ? scenes.indexOf(s.closest('.scene')) : -1;
    if (i < 0) return;
    e.preventDefault();
    ask(i);
  });

  // 마우스 자리 = 촬영 조명. 마우스가 쉬면 혼자 천천히 돈다
  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); }, { passive: true });
  // 하는 일 사진 안의 조명 자리(마우스 위치, 사진 안 비율)
  window.addEventListener('pointermove', function (e) {
    var f = e.target && e.target.closest ? e.target.closest('.svc-photo') : null;
    if (!f) return;
    var rc = f.getBoundingClientRect();
    f.style.setProperty('--mx', ((e.clientX - rc.left) / rc.width * 100).toFixed(1) + '%');
    f.style.setProperty('--my', ((e.clientY - rc.top) / rc.height * 100).toFixed(1) + '%');
  }, { passive: true });
  root.addEventListener('mouseleave', function () { mouse.at = 0; });
  var lamp = { x: window.innerWidth * 0.55, y: window.innerHeight * 0.5 };

  // WebGL 준비: 삼각형 하나에 조각 셰이더를 그린다
  function makeGL(cv, fs) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;
    var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, 'a');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return { gl: gl, U: function (n) { return gl.getUniformLocation(pr, n); } };
  }
  var NOISE = [
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float fbm(vec2 p){ return 0.5 * noise(p) + 0.26 * noise(p * 2.03 + 7.1) + 0.14 * noise(p * 4.01 + 3.3) + 0.07 * noise(p * 8.07 + 1.9) + 0.03 * noise(p * 16.1 + 5.4); }'
  ].join('\n');

  // 첫 화면 사진: 연기, 먼지, 조명 숨쉬기, 마우스를 따라오는 조명
  var HERO_IMG = ''; // 첫 화면은 이제 영상이라 쓰지 않는다
  var HERO_FS = [
    'precision highp float;',
    'uniform sampler2D img;',
    'uniform vec2 res, focus, lamp, c0;',
    'uniform float asp, t, top, zb;',
    NOISE,
    'float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
    'void main(){',
    '  vec2 st = gl_FragCoord.xy / res; st.y = 1.0 - st.y;',
    '  float ra = res.x / res.y;',
    // top: 사진이 시작하는 높이(머리말 아래). 그 위는 사진 없이 연기만 비친다
    '  vec2 sp = vec2(st.x, (st.y - top) / (1.0 - top));',
    '  float rb = ra / (1.0 - top);',
    '  vec2 uv = sp;',
    '  if (rb > asp) { float f = asp / rb; uv.y = focus.y * (1.0 - f) + sp.y * f; }',
    '  else { float f = rb / asp; uv.x = focus.x * (1.0 - f) + sp.x * f; }',
    '  uv = (uv - c0) / (zb + 0.022 * sin(t * 0.11)) + c0;',
    '  vec3 c = texture2D(img, uv).rgb * smoothstep(-0.05, 0.0, uv.y);',
    // 밝은 흰 스튜디오 영상을 조명이 꺼진 암실처럼: 색을 70% 빼고 어둡게(흰 벽 밝기 약 0.29). 마우스 조명이 닿는 곳만 원래 밝기 가까이 드러난다
    '  c = mix(vec3(lum(c)), c, 0.3); c = pow(c, vec3(1.25)) * 0.36;',
    '  float l = lum(c);',
    '  vec2 A = vec2(asp, 1.0);',
    '  float dL = length((uv - vec2(0.885, 0.17)) * A);',
    '  vec2 q = uv * A * 2.1;',
    '  vec2 drift = vec2(t * 0.05, t * 0.04);',
    '  vec2 warp = vec2(fbm(q * 1.2 + vec2(0.0, t * 0.05)), fbm(q * 1.2 + vec2(5.2, t * 0.045))) - 0.5;',
    '  vec2 warp2 = vec2(fbm(q * 2.4 + 3.0 * warp + vec2(1.7, t * 0.07)), fbm(q * 2.4 + 3.0 * warp + vec2(8.3, t * 0.06))) - 0.5;',
    '  float n = fbm(q + drift + 2.0 * warp + 0.9 * warp2);',
    '  float smoke = smoothstep(0.26, 0.86, n);',
    '  smoke *= 0.55 + 0.9 * fbm(q * 3.1 + drift * 1.7 + 2.0 * warp2 + 4.4);',
    '  float glow = exp(-dL * 1.15) + 0.14 * smoothstep(0.2, 0.9, uv.x);',
    '  c += vec3(smoke * glow) * 0.5 * (0.3 + 0.7 * smoothstep(0.0, 0.2, l));',
    '  c *= 1.0 + 0.08 * sin(t * 0.6) * exp(-dL * 3.0);',
    '  float dM = length((st - lamp) * vec2(ra, 1.0));',
    '  float pool = exp(-dM * dM * 7.5);',
    '  c += (c * 1.1 + vec3(0.03 + 0.2 * smoke)) * pool;',
    '  float lit = exp(-dL * 2.0) + pool;',
    '  for (float i = 1.0; i < 4.0; i += 1.0) {',
    '    vec2 v = uv * A * 6.0 * (0.7 + i * 0.4) + vec2(sin(t * 0.11 + i) * 0.4 + i * 3.1, -t * 0.045 * (0.6 + i * 0.3));',
    '    vec2 cell = floor(v);',
    '    float k = hash(cell + i * 11.0);',
    '    if (k > 0.66) {',
    '      vec2 ce = 0.5 + 0.35 * vec2(sin(k * 50.0), cos(k * 83.0));',
    '      float d = length(fract(v) - ce);',
    '      float fade = 0.5 + 0.5 * sin(t * (0.4 + k) + k * 40.0);',
    '      c += vec3(smoothstep(0.04, 0.0, d)) * fade * 0.42 * lit;',
    '    }',
    '  }',
    '  c += (hash(gl_FragCoord.xy + fract(t) * 91.7) - 0.5) * 0.05;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');
  // 다른 화면 위에 겹치는 연기: 검은 바탕은 그대로 두고 밝은 부분만 더한다(화면 합성 screen)
  var HAZE_FS = [
    'precision highp float;',
    'uniform vec2 res, lamp;',
    'uniform float t;',
    NOISE,
    'void main(){',
    '  vec2 st = gl_FragCoord.xy / res; st.y = 1.0 - st.y;',
    '  float ra = res.x / res.y;',
    '  vec2 q = vec2(st.x * ra, st.y) * 1.7;',
    '  vec2 drift = vec2(t * 0.04, -t * 0.028);',
    '  vec2 warp = vec2(fbm(q * 1.2 + vec2(0.0, t * 0.05)), fbm(q * 1.2 + vec2(5.2, t * 0.045))) - 0.5;',
    '  float n = fbm(q + drift + 2.2 * warp);',
    '  float smoke = smoothstep(0.24, 0.86, n);',
    '  float d = length((st - lamp) * vec2(ra, 1.0));',
    '  float pool = exp(-d * d * 5.0);',
    '  float v = smoke * (0.03 + 0.17 * pool) + 0.02 * pool;',
    '  v += (hash(gl_FragCoord.xy + fract(t) * 91.7) - 0.5) * 0.012;',
    '  gl_FragColor = vec4(vec3(max(v, 0.0)), 1.0);',
    '}'
  ].join('\n');

  // 흰 화면의 공기(곱하기 합성): 1 = 그대로, 1보다 작으면 그만큼 어둡게·물들게
  var AIR_FS = [
    'precision highp float;',
    'uniform vec2 res, lamp;',
    'uniform float t;',
    NOISE,
    'void main(){',
    '  vec2 st = gl_FragCoord.xy / res; st.y = 1.0 - st.y;',
    '  float ra = res.x / res.y;',
    '  vec2 A = vec2(ra, 1.0);',
    '  vec2 q = st * A * 1.6;',
    '  vec2 drift = vec2(t * 0.035, -t * 0.022);',
    '  vec2 warp = vec2(fbm(q * 1.1 + vec2(0.0, t * 0.04)), fbm(q * 1.1 + vec2(5.2, t * 0.036))) - 0.5;',
    '  float n = fbm(q + drift + 2.4 * warp);',
    '  float smoke = smoothstep(0.30, 0.88, n);',
    '  float d = length((st - lamp) * A);',
    '  float pool = exp(-d * d * 6.0);',
    // 천장 쪽(마우스 위 왼쪽 높은 곳)에서 마우스로 내려오는 빛기둥
    '  vec2 src = vec2(lamp.x * 0.55 + 0.12, -0.25);',
    '  vec2 ab = (lamp - src) * A, ap = (st - src) * A;',
    '  float h = clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0);',
    '  float wid = 0.05 + 0.20 * h;',
    '  float beam = exp(-pow(length(ap - ab * h) / wid, 2.0)) * smoothstep(0.0, 0.5, h);',
    '  float lit = clamp(pool + 0.55 * beam, 0.0, 1.0);',
    // 조명 밖: 연무가 옅은 회색으로 흐른다. 조명 안: 연무가 빛을 받아 따뜻한 금빛으로 물든다
    '  vec3 m = vec3(1.0) - vec3(0.050, 0.050, 0.046) * smoke * (1.0 - lit);',
    '  m *= mix(vec3(1.0), vec3(0.985, 0.955, 0.885), smoke * lit * 0.95 + 0.25 * pool);',
    // 점(먼지·알갱이)은 넣지 않는다(대표 11-14 "점박이 빼")
    '  gl_FragColor = vec4(m, 1.0);',
    '}'
  ].join('\n');
  var heroCv = $('.hero-gl'), hazeCv = $('.haze'), airCv = $('.air');
  var H = null /* 첫 화면 연기·조명 효과는 뺌(대표 11-14) */, Z = makeGL(hazeCv, HAZE_FS), G = reduce ? null : makeGL(airCv, AIR_FS), airUntil = 0;
  if (G) { G.res = G.U('res'); G.t = G.U('t'); G.lamp = G.U('lamp'); }

  var heroVid = null, heroReady = false, heroSeen = true, header = $('.site-header'), hazeUntil = 0;
  if (H) {
    var heroTex = function (src, w, h) {
      var gl = H.gl;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.uniform1i(H.U('img'), 0);
      gl.uniform1f(H.U('asp'), w / h);
      H.res = H.U('res'); H.t = H.U('t'); H.focus = H.U('focus'); H.lamp = H.U('lamp'); H.top = H.U('top'); H.c0 = H.U('c0'); H.zb = H.U('zb');
      heroReady = true;
    };
    var heroStill = function () { var im = new Image(); im.src = HERO_IMG; im.decode().then(function () { heroVid = null; heroTex(im, im.naturalWidth, im.naturalHeight); }).catch(function () {}); };

    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { heroSeen = es[0].isIntersecting; }).observe(hero);
  }
  // 첫 화면 영상. 영상을 바꿀 때는 /works/astra/assets/img/brand-hero.mp4(가로)·/assets/img/brand-hero-m.mp4(세로) 파일만 같은 이름으로 바꾼다(다시 만들기 필요 없음, 대표 11-14 "영상이 바뀔 수 있다").
  // 첫 장면 그림을 따로 두지 않고 영상의 첫 장면이 그대로 보인다. 움직임 줄이기에서는 재생하지 않고 첫 장면에 멈춰 둔다
  heroVid = $('.hero-vid');
  heroVid.src = heroSrc();
  // 화면을 돌려 가로·세로가 바뀌면 맞는 영상으로 바꿔 끼운다
  if (window.matchMedia) { var heroMq = matchMedia(HERO_PORTRAIT); if (heroMq.addEventListener) heroMq.addEventListener('change', function () { heroVid.src = heroSrc(); if (!reduce) heroVid.play().catch(function () {}); }); }
  if (!reduce) heroVid.play().catch(function () {});
  var heroInkCheck = heroInk(heroVid); setInterval(heroInkCheck, 200);
  if (Z) { Z.res = Z.U('res'); Z.t = Z.U('t'); Z.lamp = Z.U('lamp'); }

  // 값이 바뀔 때만 적는다(가만히 있으면 다시 그리지 않는다)
  function setVar(el, k, v) { if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty(k, v); } }
  // el에 그림자 값을 적는다. at가 있으면 그 물건(at)의 가운데를 기준으로 방향을 잰다
  function cast(el, at, W, Hh, bL, bA) {
    if (!el) return;
    var r = (at || el).getBoundingClientRect();
    var dx = r.left + r.width / 2 - lamp.x, dy = r.top + r.height / 2 - lamp.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var vy = dy + Hh * 0.12, dv = Math.sqrt(dx * dx + vy * vy) || 1;
    var L = (0.35 + 0.65 * Math.min(1, d / (0.9 * W))) * bL, A = (1 - 0.4 * Math.min(1, d / W)) * bA;
    setVar(el, '--sx', (dx / dv * L).toFixed(2));
    setVar(el, '--sy', (vy / dv * L).toFixed(2));
    setVar(el, '--sa', A.toFixed(2));
  }

  function fit(cv, gl, scale, max) {
    var cw = cv.clientWidth, ch = cv.clientHeight;
    if (!cw || !ch) return null;
    var w = Math.min(Math.round(cw * scale), max), h = Math.max(1, Math.round(w * ch / cw));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    return [w, h, cw, ch];
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    var W = window.innerWidth, Hh = window.innerHeight, sec = ms / 1000;
    var live = mouse.at && ms - mouse.at < 2500;
    var tx = live ? mouse.x : W * ((W < 900 ? 0.5 : 0.52) + 0.26 * Math.sin(sec * 0.23));
    var ty = live ? mouse.y : Hh * (0.46 + 0.2 * Math.sin(sec * 0.31 + 1.0));
    var k = live ? 0.12 : 0.03;
    var tr = null;
    if (deck && (cur === INTRO || leaving === INTRO)) {
      tr = title.getBoundingClientRect();
      // 소개에 들어오면 조명이 제목을 왼쪽에서 오른쪽으로 한 번 훑는다
      var u = sweepAt ? (performance.now() - sweepAt) / 1700 : 2;
      if (u >= 0 && u <= 1) { tx = tr.left - W * 0.12 + (tr.width + W * 0.24) * u; ty = tr.top + tr.height * 0.5; k = 0.2; }
      else if (u > 1) sweepAt = 0;
    }
    lamp.x += (tx - lamp.x) * k;
    lamp.y += (ty - lamp.y) * k;

    if (deck) {
      if (tr) {
        title.style.setProperty('--lx', (lamp.x - tr.left).toFixed(1) + 'px');
        title.style.setProperty('--ly', (lamp.y - tr.top).toFixed(1) + 'px');
        title.style.setProperty('--lr', Math.round(Math.max(260, W * 0.24)) + 'px');
      }
      if (cur === SVC || cur === WORK) {
        scenes[cur].style.setProperty('--px', (lamp.x / W * 2 - 1).toFixed(3));
        scenes[cur].style.setProperty('--py', (lamp.y / Hh * 2 - 1).toFixed(3));
      }
      // 흰 화면: 마우스(주 조명)의 반대쪽으로 그림자가 진다. 가까우면 짧고 진하게, 멀면 길고 옅게.
      // 조명은 마우스보다 조금 위에 있다고 보고(실제 촬영장처럼) 그림자가 아래쪽으로 기울게 한다.
      // 넘김 1→2 뒤에는 그림자가 길고 옅게 있다가 0.45초에 제자리로 내려앉는다
      var bt = shadowT0 ? (ms - shadowT0) / 450 : 1, bL = 1, bA = 1;
      if (bt < 1) { var e = Math.max(0, bt); e = e * e * (3 - 2 * e); bL = 1.8 - 0.8 * e; bA = 0.45 + 0.55 * e; } else shadowT0 = 0;
      [cur, leaving].forEach(function (i) {
        if (i < 0 || DARK(i)) return;
        var sc = scenes[i];
        cast(sc, sc === scenes[INTRO] ? title : sc.querySelector('.svc-panel.on .svc-photo') || sc.querySelector('.steps') || sc, W, Hh, bL, bA);
        if (sc !== scenes[INTRO]) cast(sc.querySelector('.section-title'), null, W, Hh, bL, bA);
        setVar(sc, '--kx', (lamp.x / W * 100).toFixed(1) + '%');
        setVar(sc, '--ky', (lamp.y / Hh * 100).toFixed(1) + '%');
      });
    }

    // 첫 화면
    var heroOn = deck ? (cur === 0 || leaving === 0) : heroSeen;
    // 영상은 첫 화면이 보일 때만 돈다
    if (heroVid && !reduce) { if (heroOn && heroVid.paused) heroVid.play().catch(function () {}); else if (!heroOn && !heroVid.paused) heroVid.pause(); }
    if (H && heroReady && heroOn) {
      var gl = H.gl, s = fit(heroCv, gl, Math.min(window.devicePixelRatio || 1, 1.5), 1920);
      if (s) {
        var hr = hero.getBoundingClientRect(), narrow = s[2] < 900;
        gl.uniform2f(H.res, s[0], s[1]);
        gl.uniform1f(H.t, sec);
        // PC: 사진을 머리말 아래부터 그리고 위쪽에 맞춘다. 휴대폰은 사람이 오른쪽에 크게 오게 맞춘다(조명은 잘림. 대표가 조명까지 넣은 판을 본 뒤 이쪽이 더 자연스럽다고 되돌림, 2026-11-11)
        gl.uniform1f(H.top, narrow ? 0 : Math.min(header.offsetHeight / s[3], 0.3));
        // 영상: PC는 1.36배로 키워 왼쪽 끝을 맞춰 사람이 화면 오른쪽(약 70%)에 오게(왼쪽은 큰 글자 자리). 휴대폰은 세로 판 가운데
        gl.uniform2f(H.focus, narrow ? 0.5 : 0.0, narrow ? 0.5 : 0.0);
        gl.uniform2f(H.c0, narrow ? 0.5 : 0.0, narrow ? 0.45 : 0.4);
        gl.uniform1f(H.zb, narrow ? 1.04 : 1.36);
        if (heroVid && heroVid.readyState >= 2 && heroVid.currentTime !== H.vt) { H.vt = heroVid.currentTime; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, heroVid); }
        gl.uniform2f(H.lamp, (lamp.x - hr.left) / hr.width, (lamp.y - hr.top) / hr.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (heroCv.style.opacity !== '1') heroCv.style.opacity = '1';
      }
    }
    // 흰 화면의 공기: 머리말이 흰 판일 때(조명이 켜진 흰 화면) 그리고, 꺼진 뒤 1.2초 동안 더 그린다
    if (G && deck && root.classList.contains('lt-wh')) airUntil = ms + 1200;
    if (G && deck && ms < airUntil) {
      var g3 = G.gl, a = fit(airCv, g3, Math.min(window.devicePixelRatio || 1, 1), 1680);
      if (a) {
        g3.uniform2f(G.res, a[0], a[1]);
        g3.uniform1f(G.t, sec);
        g3.uniform2f(G.lamp, lamp.x / W, lamp.y / Hh);
        g3.drawArrays(g3.TRIANGLES, 0, 3);
      }
    }
    // 다른 화면 위의 연기와 조명
    var hazeOn = deck && cur === END && root.classList.contains('haze-on');
    if (hazeOn) hazeUntil = ms + 1000;
    if (Z && deck && ms < hazeUntil) {
      var g2 = Z.gl, z = fit(hazeCv, g2, 0.5, 1100);
      if (z) {
        g2.uniform2f(Z.res, z[0], z[1]);
        g2.uniform1f(Z.t, sec);
        g2.uniform2f(Z.lamp, lamp.x / W, lamp.y / Hh);
        g2.drawArrays(g2.TRIANGLES, 0, 3);
      }
    }
  }
  requestAnimationFrame(frame);
})();
