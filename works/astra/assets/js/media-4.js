/* 미디어 2판 — 마우스가 카메라다(설계 5절). 넘기기·떠오르기·버튼 끌림·배율은 공통 틀(/works/astra/assets/js/deck.js)이 한다.
   이 쪽이 하는 일: 초점 틀, 초점이 맞으며 나타나는 글, 첫 화면 배경의 초점, 캐러셀(확정본 + 얕은 초점·끌기·들어올 때 펼침),
   하는 일 다섯 줄(휠 다섯 번), 과정의 화면 틀과 셔터, 조리개 넘김. 값은 README.md */
(function () {
  var D = window.Deck, $ = D.$, $$ = D.$$, reduce = D.reduce, anim = D.anim, EASE = D.EASE;
  var HERO = 0, INTRO = 1, STUDIO = 2, WHAT = 3, PROC = 4, END = 5;
  var scenes = $$('.scene');
  var hero = scenes[HERO], intro = scenes[INTRO], studio = scenes[STUDIO], what = scenes[WHAT], proc = scenes[PROC], endScene = scenes[END];
  var header = $('.site-header');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lag = function (dt, tau) { return 1 - Math.exp(-dt / tau); };
  var easeOut = function (u) { return 1 - Math.pow(1 - u, 3); };
  var easeInOut = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var now = function () { return performance.now(); };
  var K = function () { return D.k || 1; };
  var timers = {};
  function later(name, fn, ms) { (timers[name] = timers[name] || []).push(setTimeout(fn, ms)); }
  function clearT(name) { (timers[name] || []).forEach(clearTimeout); timers[name] = []; }
  var onlyAt = function (n) { return D.on && D.cur === n && !D.trans; };
  function snap(el, fn) { el.classList.add('snap'); fn(); void el.offsetWidth; el.classList.remove('snap'); }
  function cancelIn(el) { if (el && el.getAnimations) el.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); }

  /* ───────── 5-2. 초점이 맞으며 나타나는 글 ─────────
     글자는 그대로 두고 낱말마다 감싼다(줄바꿈 표시도 그대로). 같은 줄의 낱말은 함께, 줄마다 0.14초 간격으로 흐림 14px → 또렷(0.9초). */
  function wrapWords(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      var frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        var s = document.createElement('span'); s.className = 'fw'; s.textContent = w; frag.appendChild(s);
      });
      el.replaceChild(frag, n);
    });
    return el;
  }
  function lines(el) {
    var out = [], top = null;
    $$('.fw', el).forEach(function (w) {
      var t = w.offsetTop;
      if (top === null || t > top + 4) { out.push([]); top = t; }
      out[out.length - 1].push(w);
    });
    return out;
  }
  var FOCUS = [{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0px)' }];
  // 첫 화면 제목만: 자동 초점이 한 번 헤맸다가 맞는다(흐림 16 → 0 → 1.5 → 0px, 1.2초)
  var HUNT = [{ opacity: 0, filter: 'blur(16px)' }, { opacity: 1, filter: 'blur(0px)', offset: 0.5 }, { opacity: 1, filter: 'blur(1.5px)', offset: 0.72 }, { opacity: 1, filter: 'blur(0px)' }];
  function fzReset(el) { cancelIn(el); el.classList.add('fz'); }
  function fzShow(el) { cancelIn(el); el.classList.remove('fz'); }
  // 줄마다(each가 있으면 낱말마다) 차례로 초점이 맞는다. 다 맞는 데 걸리는 ms를 돌려준다
  function focusIn(el, delay, opt) {
    opt = opt || {};
    cancelIn(el);
    el.classList.remove('fz');
    var groups = opt.each ? $$('.fw', el).map(function (w) { return [w]; }) : lines(el), gap = opt.each || 140, dur = opt.hunt ? 1200 : 900;
    groups.forEach(function (g, i) {
      g.forEach(function (w) { anim(w, opt.hunt ? HUNT : FOCUS, { duration: dur, delay: delay + i * gap, easing: opt.hunt ? 'ease-out' : 'cubic-bezier(0.3, 0.6, 0.3, 1)', fill: 'backwards' }); });
    });
    return delay + (groups.length - 1) * gap + dur;
  }

  /* ───────── 5-1. 초점 틀 ─────────
     마우스 자리를 가운데로 0.16초 늦게 따라온다(84×56px × 배율, 70%). 초점 대상에 올리면 0.28초에 그 테두리(바깥 8px)로 늘어나 맞춰지고 100%,
     맞춰진 순간 4px 줄었다 돌아온다(0.15초). 2.5초 쉬면 35%. 화면을 넘기면 0.2초에 사라졌다 새 화면에서 다시 나타난다. 흰 화면에서는 검정 */
  var vf = $('.vf'), VF = { x: 0, y: 0, w: 84, h: 56, a: 0, tgt: null, tw: null, pulse: 0, kbd: null, kbdAt: 0, dur: 280 };
  var TARGETS = '.btn, .card-arrow, .cthumb, .stage-close, .intro h2, .intro-text p, .step';
  function hoverTarget(n) {
    var M = D.mouse;
    if (!M.at) return null;
    var el = document.elementFromPoint(M.x, M.y);
    if (!el || !el.closest || !scenes[n].contains(el)) return null;
    if (n === STUDIO && el.closest('.cards') && !el.closest('.card-arrow') && !el.closest('.cnav')) return el.closest('.card') || front();
    if (n === INTRO) return el.closest(TARGETS) || FILM.fo;
    return el.closest(TARGETS);
  }
  function vfFrame(t, dt) {
    var M = D.mouse, k = K(), n = D.cur;
    var show = D.on && fine && !D.trans;
    var tg = null;
    if (show) {
      if (VF.kbd && document.activeElement === VF.kbd && M.at < VF.kbdAt && scenes[n].contains(VF.kbd)) tg = VF.kbd.closest('.row, .step') || VF.kbd;
      else if (n === WHAT && W.sel >= 0) tg = whatTarget();
      else tg = hoverTarget(n);
      if (!tg && !M.at) show = false;
    }
    var gx, gy, gw, gh;
    if (tg) {
      var r = tg.getBoundingClientRect(), pad = 8 * k;
      gx = r.left + r.width / 2; gy = r.top + r.height / 2; gw = r.width + pad * 2; gh = r.height + pad * 2;
    } else { gx = M.x; gy = M.y; gw = 84 * k; gh = 56 * k; }
    // 보이지 않다가 나타날 때는 그 자리에 바로 놓는다
    if (VF.a < 0.02 && show) { VF.x = gx; VF.y = gy; VF.w = gw; VF.h = gh; VF.tgt = tg; VF.tw = null; }
    // 하는 일에서 줄 → 줄은 미끄러지지 않고 바로 옮겨 가며 찰칵(카메라 컷, 대표 11-14 "이름에 올려도 바뀌는 게 느려")
    else if (tg !== VF.tgt && n === WHAT && tg && VF.tgt && rows.indexOf(tg) >= 0 && rows.indexOf(VF.tgt) >= 0) { VF.x = gx; VF.y = gy; VF.w = gw; VF.h = gh; VF.tgt = tg; VF.tw = null; VF.pulse = t; }
    else if (tg !== VF.tgt) {
      VF.tw = tg ? { x: VF.x, y: VF.y, w: VF.w, h: VF.h, t0: t, dur: tg.key ? 300 : n === WHAT ? 500 : 280 } : null;
      VF.tgt = tg; VF.pulse = 0;
    }
    if (tg) {
      if (VF.tw) {
        var u = clamp((t - VF.tw.t0) / VF.tw.dur, 0, 1), e = easeOut(u);
        VF.x = VF.tw.x + (gx - VF.tw.x) * e; VF.y = VF.tw.y + (gy - VF.tw.y) * e; VF.w = VF.tw.w + (gw - VF.tw.w) * e; VF.h = VF.tw.h + (gh - VF.tw.h) * e;
        if (u >= 1) { VF.tw = null; VF.pulse = t; }
      } else { VF.x = gx; VF.y = gy; VF.w = gw; VF.h = gh; }
    } else {
      var f = lag(dt, 0.16);
      VF.x += (gx - VF.x) * f; VF.y += (gy - VF.y) * f; VF.w += (gw - VF.w) * f; VF.h += (gh - VF.h) * f;
    }
    var want = !show ? 0 : (tg ? 1 : 0.7);
    if (show && M.at && t - M.at > 2500 && !(n === WHAT && VF.tw)) want = 0.35;
    VF.a += (want - VF.a) * lag(dt, want < VF.a && !show ? 0.06 : 0.12);
    if (VF.a < 0.005) VF.a = 0;
    var w = VF.w, h = VF.h;
    if (VF.pulse) { var p = (t - VF.pulse) / 150; if (p >= 1) VF.pulse = 0; else { var s = 4 * k * Math.sin(Math.PI * p); w -= s * 2; h -= s * 2; } }
    vf.style.width = w.toFixed(1) + 'px'; vf.style.height = h.toFixed(1) + 'px';
    vf.style.transform = 'translate3d(' + (VF.x - w / 2).toFixed(1) + 'px,' + (VF.y - h / 2).toFixed(1) + 'px,0)';
    vf.style.opacity = VF.a.toFixed(3);
    vf.style.color = n === END ? '#000' : '#fff';
  }
  // 키보드로 초점이 간 대상에도 틀이 맞춰진다(마우스를 움직이면 다시 마우스를 따른다)
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!D.on || !el.matches || !el.matches(':focus-visible')) { VF.kbd = null; return; }
    if (el.matches(TARGETS) || el.closest('.row, .step')) { VF.kbd = el; VF.kbdAt = now(); }
  });

  // 휴대폰(마우스 없음): PC 초점 틀을 모션그래픽으로. 손가락으로 가리킬 수 없으니 내리는 동안 화면 가운데(높이 30~70%)에
  // 가장 가까운 제목·글·앞 카드·과정 단계·버튼으로 틀이 스스로 옮겨 맞춰지고(0.32초), 맞춰진 순간 PC처럼 4px 줄었다 돌아온다.
  // 맞출 것이 없으면 사라진다. 흰 문의 구역에서는 검정(대표 11-14 "PC와 같은 효과를 모션그래픽으로")
  var VF_M = '.hero h1, .intro h2, .intro-text p, .section-title, .rows .row h3, .step, .cta .display, .cta .btn';
  function vfFlow(t, dt) {
    var vh = window.innerHeight, k = K(), best = null, bd = 1e9;
    $$(VF_M).concat(front() ? [front()] : []).forEach(function (el) {
      var r = el.getBoundingClientRect(), c = r.top + r.height / 2, d = Math.abs(c - vh / 2);
      if (r.height > 0 && r.height < vh * 0.7 && c > vh * 0.3 && c < vh * 0.7 && d < bd) { bd = d; best = el; }
    });
    var tg = best;
    if (tg) {
      var r = tg.getBoundingClientRect(), pad = 8 * k, gx = r.left + r.width / 2, gy = r.top + r.height / 2, gw = r.width + pad * 2, gh = r.height + pad * 2;
      if (VF.a < 0.02) { VF.x = gx; VF.y = gy; VF.w = gw; VF.h = gh; VF.tw = null; VF.tgt = tg; VF.pulse = t; }
      else if (tg !== VF.tgt) { VF.tw = { x: VF.x, y: VF.y, w: VF.w, h: VF.h, t0: t, dur: 320 }; VF.tgt = tg; VF.pulse = 0; }
      if (VF.tw) {
        var u = clamp((t - VF.tw.t0) / VF.tw.dur, 0, 1), e = easeOut(u);
        VF.x = VF.tw.x + (gx - VF.tw.x) * e; VF.y = VF.tw.y + (gy - VF.tw.y) * e; VF.w = VF.tw.w + (gw - VF.tw.w) * e; VF.h = VF.tw.h + (gh - VF.tw.h) * e;
        if (u >= 1) { VF.tw = null; VF.pulse = t; }
      } else { VF.x = gx; VF.y = gy; VF.w = gw; VF.h = gh; }
    } else VF.tgt = null;
    VF.a += ((tg ? 1 : 0) - VF.a) * lag(dt, tg ? 0.12 : 0.1);
    if (VF.a < 0.005) VF.a = 0;
    var w = VF.w, h = VF.h;
    if (VF.pulse) { var p = (t - VF.pulse) / 150; if (p >= 1) VF.pulse = 0; else { var q = 4 * k * Math.sin(Math.PI * p); w -= q * 2; h -= q * 2; } }
    vf.style.width = w.toFixed(1) + 'px'; vf.style.height = h.toFixed(1) + 'px';
    vf.style.transform = 'translate3d(' + (VF.x - w / 2).toFixed(1) + 'px,' + (VF.y - h / 2).toFixed(1) + 'px,0)';
    vf.style.opacity = VF.a.toFixed(3);
    vf.style.color = VF.tgt && VF.tgt.closest('.cta') ? '#000' : '#fff';
  }

  /* ───────── 5-3. 첫 화면 ───────── */
  var heroImg = $('.hero-video'), heroEye = $('.hero .eyebrow'), h1 = $('.hero h1');
  if (!reduce) { wrapWords(heroEye); wrapWords(h1); }
  function heroReset() { clearT('hero'); cancelIn(heroImg); hero.classList.add('fz-bg'); fzReset(heroEye); fzReset(h1); hero.classList.remove('title-on'); }
  // 배경이 흐림 10px에서 1.6초에 또렷해지고, 작은 영문 세 낱말이 0.2초 간격으로 초점이 맞고, 제목이 초점을 한 번 헤맸다가 맞고, 버튼이 떠오른다
  function heroPlay(instant) {
    heroReset();
    if (instant) { hero.classList.remove('fz-bg'); fzShow(heroEye); fzShow(h1); hero.classList.add('title-on'); return; }
    hero.classList.remove('fz-bg');
    anim(heroImg, [{ filter: 'blur(10px)' }, { filter: 'blur(0px)' }], { duration: 1600, easing: 'cubic-bezier(0.3, 0.55, 0.25, 1)', fill: 'backwards' });
    focusIn(heroEye, 250, { each: 200 });
    var end = focusIn(h1, 850, { hunt: true });
    later('hero', function () { hero.classList.add('title-on'); }, end - 450);
  }

  /* 5-3 첫 화면 영상(대표 11-12): 가로 900px 아래는 휴대폰용 파일만 받는다. 첫 화면에 있는 동안(넘김: 첫 화면이거나 그리로 넘어가는 중, 스크롤: 첫 화면이 보이는 동안)만
     재생하고, 떠나 있거나 창이 안 보이면 멈췄다가 돌아오면 이어서 돈다. 움직임 줄이기에서는 받지 않고 첫 장면 그림만 보인다 */
  var heroVid = heroImg, VID = { want: null };
  // 파일은 쪽의 영상 자리(media.hero.video)에서: 휴대폰용 data-src-m이 있으면 가로 900px 아래에서 그것, 나머지는 data-src
  if (!reduce) heroVid.src = (window.innerWidth <= 900 && heroVid.getAttribute('data-src-m')) || heroVid.getAttribute('data-src') || '/works/astra/assets/img/media-hero.mp4';
  function heroVideoFrame() {
    if (reduce) return;
    var live = !document.hidden && (D.on ? (D.cur === HERO || !!(D.trans && (D.trans.from === HERO || D.trans.to === HERO))) : hero.getBoundingClientRect().bottom > 0);
    if (live === VID.want) return;
    VID.want = live;
    if (live) { var pr = heroVid.play(); if (pr && pr.catch) pr.catch(function () { VID.want = null; }); }
    else heroVid.pause();
  }
  document.addEventListener('visibilitychange', heroVideoFrame);

  /* ───────── 5-4. 소개: 작은 영문 → 큰 문장 줄마다 → 설명 ───────── */
  var introEye = $('.intro .eyebrow'), introH = $('.intro h2');
  if (!reduce) { wrapWords(introEye); wrapWords(introH); }
  function introReset() { clearT('intro'); fzReset(introEye); fzReset(introH); intro.classList.remove('title-on'); FILM.enterAt = 0; filmFocus(null); }
  function introPlay(instant) {
    introReset();
    if (instant) { fzShow(introEye); fzShow(introH); intro.classList.add('title-on'); return; }
    // 화면이 넘어오는 동안(약 0.45초)에는 가려 보이지 않으므로 0.35초 뒤부터 밀려 들어온다
    FILM.enterAt = now() + 350;
    focusIn(introEye, 150);
    var end = focusIn(introH, 380);
    later('intro', function () { intro.classList.add('title-on'); }, end - 500);
  }
  /* ───────── 3판 공통: 깔린 층과 미리 흐리게 한 겹 ─────────
     화면 전체 사진의 흐림을 매 화면 계산하지 않게, 사진을 작은 그림판에 한 번 흐리게(흑백·밝기도) 그려 두고 늘려서 겹친다. 바꾸는 것은 투명도뿐 */
  var IMG = '/works/astra/assets/img/';
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function bglOf(scene) { var b = el('div', 'bgl'), inn = el('div', 'bgl-in'); b.setAttribute('aria-hidden', 'true'); b.setAttribute('data-bleed', ''); b.appendChild(inn); scene.insertBefore(b, scene.firstChild); return inn; }
  // 세로로 긴 화면(휴대폰)에서는 구역 뒤에 깔리는 사진을 세로로 찍은 판(-m)으로 쓴다. 가로 사진을 세로 화면에 덮으면 가운데 30%만 크게 잘린다(대표 11-13)
  var TALL = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
  function tall(name) { return TALL ? name + '-m' : name; }
  function pic(name) { var i = el('img', 'sharp'); i.src = IMG + name + '.webp'; i.alt = ''; i.decoding = 'async'; return i; }
  // blur: 화면에서 보일 흐림(px). 그림판 폭 w로 줄여 그리고 흐림은 그만큼 나눠 건다(늘리면 다시 그만큼 흐려진다)
  function soft(name, o) {
    var c = el('canvas', 'soft ' + (o.cls || '')), im = new Image();
    im.onload = function () {
      var w = o.w || 480, h = Math.round(w * im.naturalHeight / im.naturalWidth), sc = Math.max(1, (o.disp || window.innerWidth) / w), b = (o.blur || 0) / sc, m = Math.ceil(b * 2.5);
      c.width = w; c.height = h;
      var x = c.getContext('2d'), f = (o.gray ? 'grayscale(1) ' : '') + (b ? 'blur(' + b.toFixed(2) + 'px) ' : '') + (o.bright != null ? 'brightness(' + o.bright + ')' : '');
      if (typeof x.filter === 'string') { x.filter = f.trim() || 'none'; x.drawImage(im, -m, -m, w + m * 2, h + m * 2); }
      else { x.drawImage(im, 0, 0, w, h); c.style.filter = f.trim(); }
    };
    im.src = IMG + name + '.webp';
    return c;
  }
  function stopAnims(e) { e.getAnimations().forEach(function (a) { a.cancel(); }); }

  /* ───────── 소개: 시그 영상 벽(대표 11-15) ─────────
     위 10칸·아래 10칸, 1:1 칸이 간격 없이 붙어 위 줄은 왼쪽·아래 줄은 오른쪽으로 초당 70px × 배율 흐른다(대표 11-15 "롤링 속도가 좀 느린가"·"더 빠르게": 18 → 40 → 70px). 칸 크기는 PC 창 높이 29%, 휴대폰 창 폭 42%(창 높이 22%까지)이고
     한 줄 열 칸이 늘 창보다 한 칸 이상 길게 잡아(창 폭/9 이상) 같은 영상을 두 번 두지 않는다. 화면 밖으로 나간 칸이 반대쪽 끝으로 돌아온다.
     영상은 시작 자리를 칸마다 무작위로 골라 반복한다(끝에 숫자가 오르는 영상이 많아 한꺼번에 오르지 않게). 이 화면이 보일 때만 받고 재생한다.
     마우스: 좌우로 움직이면 두 줄이 반대로 따라 흐르고(창 가로를 다 가면 1.6칸, 0.5초 늦게), 마우스 곁 칸이 밝아지고(1.8칸 안),
     마우스 아래 칸은 1.08배로 떠올라 금빛 테두리 + 초점 틀이 맞고, 둘레 칸은 밀려난다(12px × 배율까지). 칸 위에 있는 동안 흐름이 거의 멈춘다.
     들어올 때 0.35초 뒤부터 칸들이 흩어진 퍼즐 조각(어긋난 자리·기울기 24°까지·60%)에서 무작위 순서로 0.8초에 제자리에 맞춰지고, 맞는 순간 금빛 테두리가 번쩍인다.
     휴대폰은 구역이 올라오는 만큼 맞춰지고(올리면 거꾸로 흩어짐) 화면 가운데 칸이 떠오른다. 움직임 줄이기는 첫 장면 그림으로 멈춘 벽 */
  // 시그 칸은 쪽의 숨긴 명단 <ul data-site-list="media-sig">(관리자 "글·사진 고치기 → 시그 사진", 작업 지시서 021)에서 읽는다.
  // 칸: <li data-video="영상"><img src="사진"></li>. 처음 명단 20칸이 예전 SIG_ROWS 순서(위 줄 10, 아래 줄 10) 그대로다.
  // 장수가 바뀌면 한 줄 칸 수 = max(10, 장수의 절반 올림)이고, 모자라는 칸은 명단을 되풀이해 채운다(줄이 창보다 짧아지지 않게)
  var sigSrc = document.querySelector('[data-site-list="media-sig"]');
  var SIG = sigSrc ? [].filter.call(sigSrc.children, function (li) { return li.getAttribute('aria-hidden') !== 'true' && li.querySelector('img'); }).map(function (li) {
    return { img: li.querySelector('img').getAttribute('src'), video: li.getAttribute('data-video') || '' };
  }) : [];
  var SIG_COLS = Math.max(10, Math.ceil(SIG.length / 2));
  var filmIn = bglOf(intro), film = el('div', 'sig');
  var FILM = { T: 200, L: 2000, auto: 0, scrub: 0, scrubT: 0, drag: 0, flow: 0, enterAt: 0, x: 0, fo: null, fo2: null, ff: [], sp: 1, play: null, loaded: false, top: 0, tr: [] };
  filmIn.appendChild(film);
  if (SIG.length) [0, 1].forEach(function (r) {
    for (var c = 0; c < SIG_COLS; c++) {
      var it = SIG[(r * SIG_COLS + c) % SIG.length], f = el('div', 'sg r' + r), im = el('img'), v = null;
      f.setAttribute('data-from-list', 'media-sig');
      im.src = it.img; im.alt = ''; im.decoding = 'async'; f.appendChild(im);
      if (!reduce && it.video) {
        v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.dataset.src = it.video;
        f.appendChild(v);
      }
      f.appendChild(el('i')); f.appendChild(el('b')); f.appendChild(el('u'));
      f._r = r; f._c = c; f._v = v; f._x = 0; f._y = 0; f._s = 1; f._px = 0; f._py = 0; f._dim = 0.58; f._u = 1; f._z = ''; f._dim = 0.68;
      // 퍼즐 조각: 흩어진 자리(칸의 ±90%)·기울기·맞춰지는 순서
      f._dx = Math.random() * 2 - 1; f._dy = Math.random() * 2 - 1; f._rot = (Math.random() * 2 - 1) * 24; f._dl = Math.random();
      film.appendChild(f); FILM.ff.push(f);
    }
  });
  if (!reduce) film.appendChild(el('div', 'sig-sheen'));
  function sigLoad() {
    if (FILM.loaded || reduce) return;
    FILM.loaded = true;
    // 서버가 파일 일부만 주는 요청(Range)을 받으면 그냥 건다(닷홈 같은 보통 호스팅, 엄격한 보안 규칙은 blob 영상을 막는다).
    // 받지 않으면(GitHub Pages 미리보기·파이썬 시험 서버) 통째로 받아 blob으로 건다. 파일로 바로 연 시안(file://)은 그냥 건다
    if (location.protocol === 'file:') { sigAttach(true); return; }
    var first = FILM.ff.filter(function (f) { return f._v; })[0];
    if (!first) return;
    fetch(first._v.dataset.src, { headers: { Range: 'bytes=0-1' }, cache: 'no-store' })
      .then(function (r) { sigAttach(r.status === 206); }, function () { sigAttach(false); });
  }
  function sigAttach(direct) {
    FILM.ff.forEach(function (f) {
      var v = f._v; if (!v) return;
      v.addEventListener('loadedmetadata', function () { try { v.currentTime = Math.random() * (v.duration || 10); } catch (e) {} }, { once: true });
      v.addEventListener('seeked', function () { v.classList.add('on'); }, { once: true });
      if (direct) { v.src = v.dataset.src; if (FILM.play) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } return; }
      fetch(v.dataset.src).then(function (r) { return r.blob(); }).then(function (bl) {
        v.src = URL.createObjectURL(bl);
        if (FILM.play) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      }).catch(function () { v.src = v.dataset.src; });
    });
  }
  function sigPlay(on) {
    if (on === FILM.play) return;
    FILM.play = on;
    if (on) sigLoad();
    FILM.ff.forEach(function (f) {
      var v = f._v; if (!v) return;
      if (on) { if (v.src) { var p = v.play(); if (p && p.catch) p.catch(function () { FILM.play = null; }); } } else v.pause();
    });
  }
  function filmLayout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var T = D.on ? Math.max(vh * 0.29, vw / 9 + 2) : Math.max(Math.min(vw * 0.42, vh * 0.22), vw / 9 + 2);
    FILM.T = T; FILM.L = T * SIG_COLS;
    film.style.height = (2 * T).toFixed(1) + 'px'; film.style.marginTop = (-T).toFixed(1) + 'px';
    // 0.5px 겹쳐 그려 칸 사이에 바탕이 비쳐 보이지 않게
    FILM.ff.forEach(function (f) { f.style.width = f.style.height = (T + 0.5).toFixed(1) + 'px'; });
    filmPlace(1);
  }
  function backOut(u) { var c = 1.35; u -= 1; return 1 + (c + 1) * u * u * u + c * u * u; }
  function filmPlace(dt) {
    var T = FILM.T, L = FILM.L, off = FILM.auto + FILM.scrub + FILM.drag + FILM.flow, t = now(), k = K();
    FILM.x = -off; // 위 줄이 흐른 자리(왼쪽으로 갈수록 작아짐, 확인 도구가 읽는다)
    var flowAsm = !D.on && D.flowOn() && !reduce, asm = flowAsm ? D.span(intro, 1.0, 0.45) : 1;
    var M = D.mouse, fo = FILM.fo, hx = 0, hy = 0, mx = null, my = null, endAll = true;
    if (fo) { hx = fo._px + T / 2; hy = fo._py + T / 2; }
    if (D.on && fine && M.at && onlyAt(INTRO)) { mx = M.x; my = M.y - FILM.top; }
    else if (flowAsm) { mx = window.innerWidth / 2; my = window.innerHeight / 2 - FILM.top; }
    var a = dt ? lag(dt, 0.14) : 1;
    FILM.ff.forEach(function (f) {
      var dir = f._r ? 1 : -1, p = f._c * T + dir * off, x = ((p % L) + L) % L - T, y = f._r * T;
      f._px = x; f._py = y;
      var cx = x + T / 2, cy = y + T / 2, tx = 0, ty = 0, ts = 1;
      var isF = f === fo || f === FILM.fo2;
      if (isF) ts = 1.08;
      else if (fo && D.on) { var ddx = cx - hx, ddy = cy - hy, d = Math.sqrt(ddx * ddx + ddy * ddy) || 1, pw = 12 * k * Math.exp(-d / T + 1) / Math.E * 1; tx = ddx / d * pw; ty = ddy / d * pw; }
      f._x += (tx - f._x) * a; f._y += (ty - f._y) * a; f._s += (ts - f._s) * a;
      var light = 0;
      if (mx !== null) { var lx = mx - cx, ly = my - cy; light = clamp(1 - Math.sqrt(lx * lx + ly * ly) / (T * 1.8), 0, 1); }
      // 영상이 밝고 색이 진해 글이 묻히지 않게 평소 68% 눌러 둔다. 마우스 곁은 28%까지 덜 누르고, 떠오른 칸은 6%(휴대폰은 덜 밝게: 곁 15%, 가운데 칸 30%)
      var dim = isF ? (flowAsm || sigUnderText(x + f._x, y + f._y + FILM.top, T) ? 0.3 : 0.06) : clamp(0.68 - (flowAsm ? 0.15 : 0.28) * light + (fo ? 0.05 : 0), 0, 1);
      f._dim += (dim - f._dim) * a;
      // 퍼즐 맞춤
      var u = 1;
      if (FILM.enterAt) { u = clamp((t - FILM.enterAt - f._dl * 650) / 800, 0, 1); if (u < 1) endAll = false; }
      else if (flowAsm) u = clamp((asm - f._dl * 0.45) / 0.55, 0, 1);
      if (u >= 1 && f._u < 1 && !reduce) f.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
      f._u = u;
      var e = backOut(u), ex = f._dx * T * 0.9 * (1 - e), ey = f._dy * T * 0.9 * (1 - e), rot = f._rot * (1 - e), sc = 0.6 + 0.4 * Math.min(e, 1.04);
      f.style.transform = 'translate3d(' + (x + f._x + ex).toFixed(1) + 'px,' + (y + f._y + ey).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + (f._s * sc).toFixed(4) + ')';
      f.style.opacity = u >= 1 ? '' : clamp(u * 2.2, 0, 1).toFixed(3);
      f.children[f._v ? 2 : 1].style.opacity = f._dim.toFixed(3);
      var z = isF ? '3' : u < 1 ? '2' : '';
      if (z !== f._z) { f._z = z; f.style.zIndex = z; }
    });
    if (FILM.enterAt && endAll && t > FILM.enterAt) FILM.enterAt = 0;
  }
  // f2: 휴대폰에서 아래 줄 가운데 칸(위 줄은 f)
  function filmFocus(f, f2) {
    f2 = f2 || null;
    if (f === FILM.fo && f2 === FILM.fo2) return;
    [FILM.fo, FILM.fo2].forEach(function (o) { if (o && o !== f && o !== f2) o.classList.remove('fo'); });
    FILM.fo = f; FILM.fo2 = f2;
    [f, f2].forEach(function (o) { if (o) o.classList.add('fo'); });
    film.classList.toggle('has-fo', !!f);
  }
  // 마우스가 오른쪽 화면 단추·머리말처럼 소개 구역 밖의 것 위면 칸을 고르지 않는다.
  // 글 덩어리(작은 영문·큰 문장·설명) 자리. 마우스가 글 위면 칸 대신 글에 초점이 가고, 떠오른 칸이 글 뒤에 깔리면 30%로 눌러 글이 읽히게
  var sigText = [introEye, introH, $('.intro-text p')];
  function sigInText(x, y) { return FILM.tr.some(function (r) { return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }); }
  function sigUnderText(x, y, T) { return FILM.tr.some(function (r) { var w = Math.min(x + T, r.right) - Math.max(x, r.left), h = Math.min(y + T, r.bottom) - Math.max(y, r.top); return w > 0 && h > 0 && w * h > T * T * 0.12; }); }
  function sigPick(r, x) {
    for (var i = 0; i < FILM.ff.length; i++) { var f = FILM.ff[i]; if (f._r === r && x >= f._px && x < f._px + FILM.T) return f; }
    return null;
  }
  function filmFrame(dt) {
    var live = D.on ? (D.cur === INTRO || (D.trans && (D.trans.from === INTRO || D.trans.to === INTRO))) : (function () { var r = intro.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; })();
    sigPlay(!!live && !reduce && !document.hidden);
    if (!live) return;
    var M = D.mouse, k = K(), T = FILM.T, fo = null;
    FILM.top = film.getBoundingClientRect().top;
    if (D.on && fine && M.at) {
      FILM.scrubT = (M.x / window.innerWidth) * T * 1.6;
      if (onlyAt(INTRO)) { FILM.tr = sigText.map(function (e) { return e.getBoundingClientRect(); }); var ry = M.y - FILM.top; var hit = document.elementFromPoint(M.x, M.y); if (ry >= 0 && ry < 2 * T && !sigInText(M.x, M.y) && hit && intro.contains(hit)) fo = sigPick(ry < T ? 0 : 1, M.x); }
    }
    // 휴대폰 스크롤 반응(12-5): 내리는 만큼 두 줄이 더 흐르고(10px 내리면 5px), 화면 가운데 칸이 떠오른다
    // 벽 가운데가 늘 화면 가운데에 붙어 있어 가운데 한 점으로 고르면 늘 아래 줄만 골라졌다(대표 11-15 "모바일에선 아래쪽 1개밖에 안 되네"). 위·아래 줄에서 화면 가운데 칸을 하나씩 띄운다
    var fo2 = null;
    if (!D.on && D.flowOn()) { FILM.flow = window.pageYOffset * 0.5; var vh2 = window.innerHeight; if (FILM.top < vh2 * 0.8 && FILM.top + 2 * T > vh2 * 0.2) { fo = sigPick(0, window.innerWidth / 2); fo2 = sigPick(1, window.innerWidth / 2); } }
    FILM.sp += ((fo && D.on ? 0.1 : 1) - FILM.sp) * lag(dt, 0.25);
    if (!reduce) FILM.auto += 70 * k * dt * FILM.sp;
    FILM.scrub += (FILM.scrubT - FILM.scrub) * lag(dt, 0.17);
    filmFocus(fo, fo2);
    filmPlace(dt);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) sigPlay(false); });
  // 휴대폰: 손가락으로 두 줄을 민다(세로 스크롤은 그대로)
  (function () {
    var sx = null, sd = 0;
    intro.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { sx = e.clientX; sd = FILM.drag; } });
    intro.addEventListener('pointermove', function (e) { if (sx !== null && e.pointerType !== 'mouse') { FILM.drag = sd - (e.clientX - sx); if (reduce) filmPlace(0); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { intro.addEventListener(t, function () { sx = null; }); });
  })();
  function sigState() {
    var vs = FILM.ff.filter(function (f) { return f._v; });
    return { T: Math.round(FILM.T), play: vs.filter(function (f) { return !f._v.paused; }).length, shown: vs.filter(function (f) { return f._v.classList.contains('on'); }).length, t: vs.map(function (f) { return +f._v.currentTime.toFixed(1); }), asm: FILM.ff.filter(function (f) { return f._u >= 1; }).length };
  }

  /* ───────── 5-5. 스튜디오 카드: 확정된 캐러셀 ─────────
     4초 자동, 이전·다음 버튼, 좌우 화살표, 손가락 밀기(40px), 마우스를 올리면 멈춤, 키보드 초점일 때 멈춤 — 확정본 그대로.
     더한 것: 마우스로 잡고 끌기(60px 넘게 끌면 넘어감, 끄는 동안 카드가 따라옴), 들어올 때 모였다가 0.8초에 펼쳐짐, 이 화면을 떠나 있으면 자동 넘김 멈춤 */
  var box = $('.cards'), cards = $$('.cards .card'), N = cards.length;
  // 카드 차례: 정지 시안의 놓인 순서(-2, -1, 0, 1, 2)에서 0이 1번 사진이다
  var ORDER = cards.map(function (c, i) { return i; }).sort(function (a, b) { return Number(cards[a].getAttribute('data-off')) - Number(cards[b].getAttribute('data-off')); });
  var zero = ORDER.indexOf(cards.findIndex(function (c) { return c.getAttribute('data-off') === '0'; }));
  ORDER = ORDER.slice(zero).concat(ORDER.slice(0, zero));
  var C = { i: 0, timer: null, hover: false, kbd: false, active: false, dragX: null, dragId: null, dragMouse: false };
  function front() { return cards[ORDER[C.i]]; }
  /* 캐러셀 개선(대표 지시 11-12): 배경광, 아래 썸네일, 위치 표시. 썸네일은 카드의 사진을 그대로 쓴다(카드 수가 바뀌어도 따라 만든다).
     어떤 방법으로 넘기든(버튼, 화살표, 끌기, 손가락, 자동, 썸네일) paint()가 같이 맞춘다 */
  var glow = el('div', 'cglow'); glow.setAttribute('aria-hidden', 'true'); box.insertBefore(glow, box.firstChild);
  var cnav = el('div', 'cnav'), cthumbs = el('div', 'cthumbs'), cprog = el('div', 'cprog', '<i><b></b></i>');
  cthumbs.setAttribute('role', 'group'); cthumbs.setAttribute('aria-label', '설치 스튜디오 사진 고르기');
  cprog.setAttribute('aria-hidden', 'true');
  var thumbs = ORDER.map(function (ci, k) {
    var b = el('button', 'cthumb'), im = el('img'); b.type = 'button';
    b.setAttribute('aria-label', '설치 스튜디오 ' + (k + 1));
    im.src = cards[ci].querySelector('img').getAttribute('src'); im.alt = ''; im.draggable = false; im.decoding = 'async';
    b.appendChild(im); cthumbs.appendChild(b);
    b.addEventListener('click', function () { if (k !== C.i) { show(k); } cStart(); });
    return b;
  });
  cnav.appendChild(cthumbs); cnav.appendChild(cprog); box.appendChild(cnav);
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  // 배경광 색: 사진의 평균 색을 채도 40% 이하·밝기 45%로 낮춘다(읽지 못하면 따뜻한 호박색)
  var GLOW = {};
  function glowOf(img) {
    var src = img.getAttribute('src');
    if (GLOW[src]) return GLOW[src];
    if (!img.complete || !img.naturalWidth) return null;
    var c = 'rgb(150, 122, 84)';
    try {
      var cv = document.createElement('canvas'); cv.width = cv.height = 12;
      var x = cv.getContext('2d'); x.drawImage(img, 0, 0, 12, 12);
      var d = x.getImageData(0, 0, 12, 12).data, r = 0, g = 0, bl = 0;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; }
      r /= 144 * 255; g /= 144 * 255; bl /= 144 * 255;
      var mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), h = 0, sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(mx + mn - 1));
      if (mx !== mn) h = mx === r ? ((g - bl) / (mx - mn)) % 6 : mx === g ? (bl - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
      c = 'hsl(' + Math.round((h * 60 + 360) % 360) + ', ' + Math.round(Math.min(sat, 0.4) * 100) + '%, 45%)';
    } catch (e) {}
    return (GLOW[src] = c);
  }
  function glowPaint() {
    var im = front().querySelector('img'), c = glowOf(im);
    if (c) glow.style.backgroundColor = c;
    else im.addEventListener('load', glowPaint, { once: true });
  }
  // 자동 넘김 시간 선: 자동 넘김이 도는 동안만, 고른 썸네일 아래에서 4초에 찬다
  function runLine() {
    thumbs.forEach(function (t) { t.classList.remove('run'); });
    if (C.timer && !reduce) { var t = thumbs[C.i]; void t.offsetWidth; t.classList.add('run'); }
  }
  function navPaint() {
    thumbs.forEach(function (t, k) { var on = k === C.i; t.classList.toggle('on', on); if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    cprog.setAttribute('data-cur', pad2(C.i + 1)); cprog.setAttribute('data-total', pad2(N));
    cprog.querySelector('b').style.setProperty('--p', ((C.i + 1) / N).toFixed(4));
    // 썸네일이 가로로 넘치는 좁은 화면에서는 고른 것이 보이게 띠만 옮긴다(페이지는 스크롤하지 않는다)
    var t = thumbs[C.i];
    if (cthumbs.scrollWidth > cthumbs.clientWidth + 1) cthumbs.scrollLeft = t.offsetLeft - (cthumbs.clientWidth - t.offsetWidth) / 2;
    glowPaint();
    runLine();
  }
  function paint() {
    ORDER.forEach(function (ci, k) {
      var off = (k - C.i + N) % N;
      if (off > N / 2) off -= N;
      cards[ci].setAttribute('data-off', Math.abs(off) > 2 ? 'far' : String(off));
      cards[ci].setAttribute('aria-hidden', String(off !== 0));
    });
    var f = front();
    navPaint();
    if (box.classList.contains('rack')) rackPaint();
    if (ST && ST.open) stageShow(false);
  }
  function cStop() { clearInterval(C.timer); C.timer = null; runLine(); }
  function cStart() {
    cStop();
    if (!C.active || C.hover || C.kbd || C.stage || document.hidden || reduce) return;
    C.timer = setInterval(function () { show(C.i + 1); }, 4000);
    runLine();
  }
  function show(n) { C.i = (n + N) % N; paint(); }
  function cMove(step) { show(C.i + step); cStart(); }
  $('.card-arrow.prev').addEventListener('click', function () { cMove(-1); });
  $('.card-arrow.next').addEventListener('click', function () { cMove(1); });
  // 스크롤하는 화면에서는 캐러셀에 초점이 있을 때 좌우 화살표(확정본). 한 화면씩 넘길 때는 이 화면 어디서나 좌우 화살표
  box.addEventListener('keydown', function (e) { if (D.on) return; if (e.key === 'ArrowLeft') cMove(-1); if (e.key === 'ArrowRight') cMove(1); });
  document.addEventListener('keydown', function (e) {
    if (!onlyAt(STUDIO) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); cMove(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); cMove(1); }
  });
  box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { C.hover = true; box.classList.add('mouse'); cStart(); } });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { C.hover = false; cStart(); } });
  box.addEventListener('focusin', function (e) { C.kbd = e.target.matches(':focus-visible'); cStart(); });
  box.addEventListener('focusout', function () { C.kbd = false; cStart(); });
  box.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.card-arrow') || e.target.closest('.cnav') || e.button !== 0) return;
    C.dragX = e.clientX; C.dragId = e.pointerId; C.dragMouse = e.pointerType === 'mouse'; C.dragCard = e.target.closest('.card');
    if (C.dragMouse) { e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (er) {} box.classList.add('dragging'); }
  });
  box.addEventListener('pointermove', function (e) {
    if (C.dragX === null || e.pointerId !== C.dragId || !C.dragMouse || reduce) return;
    box.style.setProperty('--drag', ((e.clientX - C.dragX) * 0.7).toFixed(1) + 'px');
  });
  function dragEnd(e, cancel) {
    if (C.dragX === null || e.pointerId !== C.dragId) return;
    var moved = e.clientX - C.dragX;
    C.dragX = null;
    box.classList.remove('dragging');
    box.style.removeProperty('--drag');
    if (!cancel && Math.abs(moved) >= (C.dragMouse ? 60 : 40)) cMove(moved < 0 ? 1 : -1);
    // 끌지 않고 누른 것이면: 뒤 카드를 누르면 그 카드가 앞으로 온다
    else if (!cancel && Math.abs(moved) < 6 && C.dragCard) { var o = Number(C.dragCard.getAttribute('data-off')); if (o) cMove(o); else if (D.on && fine && !reduce) stageOpen(); }
  }
  /* 들어가 보기(대표 11-12). 처음 열 때 화면 3 안에 만든다(정지 시안과 글자를 견주는 검사에 들지 않게) */
  var studioScene = box.closest('.scene');
  var ST = { el: null, pics: null, eg: null, open: false, busy: false, shown: -1, tx: 0, ty: 0 };
  var ARROW = function (d) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  function stageBuild() {
    var el = document.createElement('div');
    el.className = 'stage';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '설치 스튜디오 크게 보기');
    el.innerHTML = '<div class="stage-pics"></div>' +
      '<button type="button" class="card-arrow prev stage-prev" aria-label="이전 사진">' + ARROW('M15 5l-7 7 7 7') + '</button>' +
      '<button type="button" class="card-arrow next stage-next" aria-label="다음 사진">' + ARROW('M9 5l7 7-7 7') + '</button>' +
      '<button type="button" class="stage-close" aria-label="닫기">' + ARROW('M6 6l12 12M18 6L6 18') + '</button>';
    studioScene.appendChild(el);
    ST.el = el; ST.pics = el.querySelector('.stage-pics'); 
    el.querySelector('.stage-prev').addEventListener('click', function (e) { e.stopPropagation(); cMove(-1); });
    el.querySelector('.stage-next').addEventListener('click', function (e) { e.stopPropagation(); cMove(1); });
    el.querySelector('.stage-close').addEventListener('click', function (e) { e.stopPropagation(); stageClose(false); });
    el.addEventListener('click', function () { stageClose(false); });
  }
  // 사진 바꾸기: 새 사진이 앞으로 다가오듯(1.24 → 1.15) 0.7초에 겹쳐 나타난다
  function stageShow(instant) {
    if (!ST.el || ST.shown === C.i) return;
    ST.shown = C.i;
    var src = front().querySelector('img'), im = document.createElement('img');
    im.src = src.currentSrc || src.src; im.alt = '설치 스튜디오 예시'; im.draggable = false;
    ST.pics.appendChild(im);
    var old = [].slice.call(ST.pics.children, 0, -1);
    if (instant) { old.forEach(function (o) { o.remove(); }); return; }
    im.animate([{ opacity: 0, transform: 'scale(1.24)' }, { opacity: 1, transform: 'scale(1.15)' }], { duration: 700, easing: EASE }).onfinish = function () { old.forEach(function (o) { o.remove(); }); };
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }; }
  function stageOpen() {
    if (ST.open || ST.busy) return;
    if (!ST.el) stageBuild();
    ST.shown = -1; ST.pics.innerHTML = ''; stageShow(true);
    ST.open = true; ST.busy = true; ST.tx = 0; ST.ty = 0; ST.pics.style.transform = '';
    C.stage = true; cStart();
    rackSet(null);
    ST.el.style.display = '';
    var from = Object.assign(rectOf(front()), { borderRadius: '18px' }), to = { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' };
    ST.el.animate([from, to], { duration: 750, easing: EASE });
    ST.pics.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }], { duration: 750, easing: EASE });
    later('studio', function () { box.classList.add('away'); }, 250);
    ST.el.classList.remove('ready');
    later('studio', function () { ST.busy = false; ST.el.classList.add('ready'); }, 760);
  }
  function stageClose(instant) {
    if (!ST.open) return;
    ST.open = false; C.stage = false;
    ST.el.classList.remove('ready');
    box.classList.remove('away');
    var el = ST.el, done = function () { el.style.display = 'none'; ST.busy = false; cStart(); };
    if (instant || reduce) { el.getAnimations().forEach(function (a) { a.cancel(); }); done(); return; }
    ST.busy = true;
    var to = Object.assign(rectOf(front()), { borderRadius: '18px' }), from = { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' };
    ST.pics.style.transition = 'transform 0.6s ' + EASE; ST.pics.style.transform = 'translate(0px, 0px)';
    var im = ST.pics.lastChild;
    if (im) im.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 650, easing: EASE, fill: 'forwards' });
    el.animate([from, to], { duration: 650, easing: EASE, fill: 'forwards' }).onfinish = function () { el.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); ST.pics.style.transition = ''; done(); };
  }
  // 둘러보기: 마우스 자리 쪽을 보듯 사진이 반대로 0.2초 늦게 밀린다(가로·세로 사진 크기의 7.5%까지)
  function stageFrame(dt) {
    if (!ST.open || ST.busy || !D.mouse.at) return;
    var W0 = innerWidth, H0 = innerHeight, mx = clamp(D.mouse.x / W0 - 0.5, -0.5, 0.5), my = clamp(D.mouse.y / H0 - 0.5, -0.5, 0.5);
    var k = lag(dt, 0.2);
    ST.tx += (-mx * 2 * 0.075 * W0 - ST.tx) * k; ST.ty += (-my * 2 * 0.075 * H0 - ST.ty) * k;
    ST.pics.style.transform = 'translate(' + ST.tx.toFixed(1) + 'px, ' + ST.ty.toFixed(1) + 'px)';
  }
  document.addEventListener('keydown', function (e) { if (ST.open && e.key === 'Escape') { e.preventDefault(); stageClose(false); } });
  /* 초점 옮기기: 마우스 아래 카드에 초점(그 카드 0, 한 칸 멀면 1 …). 초점이 새 카드로 옮겨 가면 그 카드가 자동 초점처럼 한 번 헤맸다가 맞는다 */
  var RACK = { card: null };
  var HUNT_IMG = [{ filter: 'blur(9px) brightness(0.7)' }, { filter: 'blur(0px) brightness(1)', offset: 0.5 }, { filter: 'blur(1.6px) brightness(1)', offset: 0.72 }, { filter: 'blur(0px) brightness(1)' }];
  function rackSet(card) {
    if (card === RACK.card) return;
    var was = RACK.card;
    RACK.card = card;
    box.classList.toggle('rack', !!card);
    rackPaint();
    // 새로 초점이 맞는 카드(마우스를 떼면 앞 카드)
    var tg = card || (was ? front() : null);
    if (tg && !reduce) { var im = tg.querySelector('img'); im.getAnimations().forEach(function (a) { a.cancel(); }); im.animate(HUNT_IMG, { duration: card ? 520 : 420, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)' }); }
  }
  // 카드마다 초점 카드에서 몇 칸 떨어졌는지(카드가 넘어가 자리가 바뀌면 paint가 다시 부른다)
  function rackPaint() {
    var f = RACK.card ? Number(RACK.card.getAttribute('data-off')) : 0;
    cards.forEach(function (c) { var o = c.getAttribute('data-off'); if (o === 'far' || isNaN(f)) c.removeAttribute('data-fd'); else c.setAttribute('data-fd', String(Math.abs(Number(o) - f))); });
  }
  function rackFrame() {
    var c = null, M = D.mouse;
    if (onlyAt(STUDIO) && fine && !reduce && M.at && C.dragX === null && !box.classList.contains('gather') && !ST.open) {
      var el = document.elementFromPoint(M.x, M.y);
      c = el && el.closest && !el.closest('.card-arrow') ? el.closest('.cards .card') : null;
      if (c && c.getAttribute('data-off') === 'far') c = null;
    }
    rackSet(c);
  }
  box.addEventListener('pointerup', function (e) { dragEnd(e, false); });
  box.addEventListener('pointercancel', function (e) { dragEnd(e, true); });
  document.addEventListener('visibilitychange', cStart);
  function studioReset() { C.active = false; cStop(); clearT('studio'); box.classList.remove('spread'); rackSet(null); stageClose(true); }
  // 들어올 때: 카드가 가운데에 모여 있다가 0.8초에 부채꼴로 펼쳐지고, 앞 카드가 또렷해진다
  function studioPlay(instant) {
    studioReset();
    C.active = true;
    if (!instant && !reduce) {
      box.classList.add('gather'); void box.offsetWidth;
      later('studio', function () { box.classList.add('spread'); box.classList.remove('gather'); }, D.on ? 120 : 60);
      later('studio', function () { box.classList.remove('spread'); }, 1100);
    }
    cStart();
  }
  paint();

  /* ───────── 5-6. 하는 일: 다섯 줄 ───────── */
  var rows = $$('.rows .row'), rowList = $('.rows .row-list'), whatTitle = $('.rows .section-title'), procTitle = $('.process .section-title');
  if (!reduce) { wrapWords(whatTitle); wrapWords(procTitle); }
  var W = { sel: -1, ready: false, hov: -1, hovAt: 0, hovDone: false };
  function rowH(r, open) {
    var cs = getComputedStyle(r);
    if (open) return r.scrollHeight;
    return parseFloat(cs.paddingTop) + r.querySelector('.row-label').offsetHeight + parseFloat(cs.paddingBottom);
  }
  function fitRows() {
    if (!D.on) { rows.forEach(function (r) { r.style.height = ''; }); rowList.style.minHeight = ''; return; }
    var shut = 0, grow = 0;
    rows.forEach(function (r, i) { var c = rowH(r, false); shut += c; grow = Math.max(grow, rowH(r, true) - c); r.style.height = rowH(r, i === W.sel).toFixed(1) + 'px'; });
    rowList.style.minHeight = (shut + grow).toFixed(1) + 'px';
  }
  function setSel(i) { if (D.on) rowsBg(i, false); W.sel = i; rows.forEach(function (r, k) { r.classList.toggle('sel', k === i); r.setAttribute('aria-expanded', String(k === i)); }); }
  // 줄이 바뀔 때: 초점 틀이 다음 줄로 미끄러져 내려가고(0.5초), 앞 줄은 접히고 새 줄이 0.5초에 펼쳐진다.
  // 새 줄의 제목은 초점이 맞으며 나타나고, 설명이 떠오르고, 낱말 다섯 개가 0.05초 간격으로 나타난다
  /* 4판 5-6(대표 11-14): 사진 대신 줄마다 다른 선 그림(/works/astra/assets/js/media-what.js). PC는 컷(앞 그림 0.14초에 꺼지고 새 그림이 흐림 7px에서 초점이 맞으며 1.3초에 그려짐),
     휴대폰 스크롤은 0.65초에 겹쳐 바뀜. 고른 줄 글 뒤에서는 그림만 옅어진다 */
  var rowsIn = bglOf(what), RB = { cur: -1 };
  var WG = window.MediaWhat(rowsIn, { reduce: reduce, state: function () {
    return { deck: D.on, k: K(), mouse: D.on && fine && D.mouse.at ? D.mouse : null, band: D.on && W.sel >= 0 ? rows[W.sel].getBoundingClientRect() : null };
  } });
  // cut: true면 카메라 컷(PC), 'soft'면 겹쳐 바뀜(휴대폰 스크롤), false면 바로
  function rowsBg(i, cut) {
    if (i === RB.cur) return;
    RB.cur = i;
    WG.show(i, cut === 'soft' ? 'soft' : cut ? 'cut' : 'now');
  }
  // 하는 일에서 초점 틀이 맞출 것: 마우스가 고른 줄 밖에서 그림 속 물건 위에 있으면 그 물건, 아니면 고른 줄
  function whatTarget() {
    var M = D.mouse, row = rows[W.sel], h = null;
    if (M.at && W.ready && !D.trans) {
      var r = row.getBoundingClientRect();
      if (M.y < r.top || M.y > r.bottom) h = WG.hit(M.x, M.y);
    }
    WG.focus(h ? h.key : null);
    return h || row;
  }
  // 스크롤하는 화면: 화면 가운데에 가장 가까운 줄의 화면(움직임 줄이기는 컷 없이 바로)
  function rowsNear() {
    var vh = window.innerHeight, wr = what.getBoundingClientRect();
    if (!(wr.bottom > 0 && wr.top < vh)) { if (!reduce) rowsBg(-1, false); return; }
    var best = -1, bd = 1e9;
    rows.forEach(function (r, i) { var b = r.getBoundingClientRect(), d = Math.abs((b.top + b.bottom) / 2 - vh / 2); if (d < bd) { bd = d; best = i; } });
    rowsBg(best, 'soft');
  }
  function select(i, src) {
    if (i === W.sel || i < 0 || i >= rows.length) return;
    if (src !== 'hover') W.hovDone = true;
    rowsBg(i, true);
    setSel(i);
    fitRows();
    var row = rows[i], o = { easing: EASE, fill: 'backwards' };
    cancelIn(row);
    // 11-14 빠르게: 제목 0.45초(전 0.8초), 설명 0.1초 뒤 0.45초, 낱말 0.18초 뒤부터 0.04초 간격
    anim(row.querySelector('h3'), FOCUS, { duration: 450, delay: 20, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)', fill: 'backwards' });
    anim(row.querySelector('.row-body p'), [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 450, delay: 100 }, o));
    $$('.keywords li', row).forEach(function (li, k) { anim(li, [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 300, delay: 180 + k * 40 }, o)); });
  }
  function whatReset() {
    clearT('what'); fzReset(whatTitle);
    W.ready = false; W.hov = -1;
    snap(what, function () { setSel(-1); fitRows(); rows.forEach(cancelIn); });
  }
  // 들어올 때: 제목이 초점이 맞고, 초점 틀이 첫 줄(아래 화면에서 올라오면 마지막 줄)에 맞춰지며 그 줄이 펼쳐진다
  function whatPlay(from, instant) {
    whatReset();
    var first = from > WHAT ? rows.length - 1 : 0;
    if (instant) { fzShow(whatTitle); snap(what, function () { setSel(first); fitRows(); }); W.ready = true; return; }
    focusIn(whatTitle, 120);
    later('what', function () { W.hovDone = true; select(first, 'enter'); W.ready = true; }, 420);
  }
  rows.forEach(function (r, i) {
    r.addEventListener('click', function () { if (D.on && W.ready) select(i, 'click'); });
    r.addEventListener('focus', function () { if (D.on && W.ready) select(i, 'key'); });
    r.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && D.on) { e.preventDefault(); select(i, 'key'); } });
  });
  // 줄 이름에 0.06초 올려 두면 그 줄(11-14 0.11초에서 줄임)(4판: 그림 위를 지나가도 바뀌지 않게 이름 자리만). 휠·키보드로 고른 뒤에는 마우스가 다른 줄로 옮겨 가기 전까지 올려 두기로 다시 고르지 않는다(MCN에서 난 버그)
  function whatFrame(t) {
    var live = onlyAt(WHAT) && W.ready, M = D.mouse, hov = -1;
    if (live && M.at) { var el = document.elementFromPoint(M.x, M.y), r = el && el.closest ? el.closest('.row-label') : null; r = r ? r.closest('.row') : null; hov = r ? rows.indexOf(r) : -1; }
    if (hov !== W.hov) { W.hov = hov; W.hovAt = t; W.hovDone = false; }
    if (live && hov >= 0 && !W.hovDone && hov !== W.sel && t - W.hovAt >= 60 && M.at > W.hovAt - 200) select(hov, 'hover');
  }
  document.addEventListener('keydown', function (e) {
    if (!onlyAt(WHAT) || !W.ready || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); select(Math.min(rows.length - 1, W.sel + 1), 'key'); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(Math.max(0, W.sel - 1), 'key'); }
  });

  /* ───────── 5-7. 과정: 화면이 완성돼 간다 ───────── */
  var steps = $$('.step'), stepList = $('.steps'), frames = steps.map(function (s) { return { svg: s.querySelector('.burst'), flash: s.querySelector('.flash'), p: 0 }; });
  /* 과정 뒤 배경(대표 11-15 "뒷배경 사진 빼고 모션그래픽과 인터랙티브로"): 사진 대신 빛 알갱이가 단계마다 모양을 바꾼다.
     PLAN 흩어져 떠다니는 빛(생각) → DESIGN 설계 격자와 삼등분 선 위로 줄을 선다 → SETUP & CREATE 가운데 16:9 화면 틀과 초점 표시로 모인다
     → DELIVER 틀 안이 LED 점 화면처럼 채워져 금빛 영상이 흐른다(이 단계만 색). 알갱이마다 조금씩 늦게 출발해 떼 지어 옮겨 간다.
     마우스 곁 알갱이는 비켜나며 밝아지고, 틀은 마우스 반대쪽으로 최대 14px. 단계에 올리면 셔터(0.1초)와 그 단계로, 휴대폰은 내리는 만큼 이어서 바뀐다 */
  var procIn = bglOf(proc), PB = { cur: -1, tap: -1 };
  var pcv = el('canvas', 'pcv'), pscrim = el('div', 'pscrim'), pflash = el('div', 'pflash');
  procIn.appendChild(pcv);
  [pscrim, pflash].forEach(function (e) { e.style.zIndex = 50; procIn.appendChild(e); });
  var PG = (function () {
    // 빛 알갱이 수천 개로 된 입체 하나가 단계마다 모양을 바꾼다: PLAN 빛나는 구 → DESIGN 입체 설계 격자 → SETUP 카메라 렌즈 → DELIVER 물결치는 금빛 16:9 화면
    var cx = pcv.getContext('2d'), W = 0, H = 0, R = 1, S = 0, St = 0, A = 0, At = 0, flow = false, last = 0;
    var mx = 0.5, my = 0.5, mAt = -1e9, mInf = 0, pm = { x: -1e4, y: -1e4 }, tilt = { x: 0, y: 0 };
    var N = 0, SH = null, DL = null, BR = null, PH = null, JT = null, off, ox, b4, b4x, b12, b12x, grain = null, gpat = null, beam = null, ocx = 0, ocy = 0, F = 1, D = 3.4;
    var rnd = (function (a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(20261115);
    var gauss = function () { return (rnd() + rnd() + rnd() - 1.5) / 1.5; };
    var sm = function (u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    var eio = function (u) { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
    var mix = function (a, b, u) { return a + (b - a) * u; };
    var COL = [[214, 226, 255], [232, 238, 250], [255, 249, 238], [255, 200, 128]];
    function cnv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
    function build(n) {
      var s = [0, 1, 2, 3].map(function () { return new Float32Array(n * 3); }), i, o;
      // 0 구: 고르게 덮인 껍질(피보나치) + 바깥으로 흩어진 먼지
      var ga = Math.PI * (3 - Math.sqrt(5)), ns = Math.floor(n * 0.8);
      for (i = 0; i < n; i++) {
        o = i * 3;
        if (i < ns) { var y = 1 - 2 * (i + 0.5) / ns, r = Math.sqrt(1 - y * y), th = ga * i, k = 1 + gauss() * 0.025; s[0][o] = Math.cos(th) * r * k; s[0][o + 1] = y * k; s[0][o + 2] = Math.sin(th) * r * k; }
        else { var u = rnd() * 2 - 1, t = rnd() * 6.283, rr = Math.sqrt(1 - u * u), d = 1.12 + Math.pow(rnd(), 2) * 1.1; s[0][o] = Math.cos(t) * rr * d; s[0][o + 1] = u * d; s[0][o + 2] = Math.sin(t) * rr * d; }
      }
      // 1 설계 격자: 3×3×3 입체 격자의 선 27개
      var a1 = 0.8, Ls = [];
      [-a1, 0, a1].forEach(function (p) { [-a1, 0, a1].forEach(function (q) { Ls.push([0, p, q], [1, p, q], [2, p, q]); }); });
      var per = Math.ceil(n / 27);
      for (i = 0; i < n; i++) {
        o = i * 3; var ln = Ls[i % 27], tt = ((Math.floor(i / 27) + rnd() * 0.6) / per) * 2 * a1 - a1, v = [0, 0, 0];
        v[ln[0]] = tt; v[(ln[0] + 1) % 3] = ln[1]; v[(ln[0] + 2) % 3] = ln[2];
        s[1][o] = v[0] + gauss() * 0.004; s[1][o + 1] = v[1] + gauss() * 0.004; s[1][o + 2] = v[2] + gauss() * 0.004;
      }
      // 2 렌즈: 경통 고리·앞 유리 동심원·육각 조리개·경통 표면
      var rings = [[-0.75, 0.8], [-0.5, 0.8], [-0.25, 0.8], [0.02, 0.98], [0.1, 0.98], [0.16, 0.22], [0.16, 0.42], [0.16, 0.62], [0.16, 0.82]], rw = 0;
      rings.forEach(function (q) { rw += q[1]; });
      for (i = 0; i < n; i++) {
        o = i * 3; var pk = rnd(), X, Y, Z;
        if (pk < 0.62) { var w = rnd() * rw, j = 0; while (w > rings[j][1] && j < rings.length - 1) { w -= rings[j][1]; j++; } var an = rnd() * 6.283; X = Math.cos(an) * rings[j][1]; Y = Math.sin(an) * rings[j][1]; Z = rings[j][0]; }
        else if (pk < 0.8) { var sd = Math.floor(rnd() * 6), f6 = rnd(), a0 = sd / 6 * 6.283 + 0.26, a2 = (sd + 1) / 6 * 6.283 + 0.26; X = mix(Math.cos(a0), Math.cos(a2), f6) * 0.36; Y = mix(Math.sin(a0), Math.sin(a2), f6) * 0.36; Z = -0.05; }
        else { var ab = rnd() * 6.283; X = Math.cos(ab) * 0.8; Y = Math.sin(ab) * 0.8; Z = -0.75 + rnd() * 0.77; }
        s[2][o] = X; s[2][o + 1] = Y; s[2][o + 2] = Z;
      }
      // 3 16:9 화면: 촘촘한 점 그물(조금 흐트러짐), 물결은 그릴 때 더한다
      var nb = Math.floor(n * 0.14), nm = n - nb, cols = Math.round(Math.sqrt(nm * 16 / 9)), rows = Math.floor(nm / cols), sw3 = 2.5, sh3 = 1.406;
      for (i = 0; i < n; i++) {
        o = i * 3;
        if (i < nb) { var pe = (i / nb) * 2 * (sw3 + sh3), bx, by; if (pe < sw3) { bx = pe - sw3 / 2; by = -sh3 / 2; } else if (pe < sw3 + sh3) { bx = sw3 / 2; by = pe - sw3 - sh3 / 2; } else if (pe < 2 * sw3 + sh3) { bx = sw3 / 2 - (pe - sw3 - sh3); by = sh3 / 2; } else { bx = -sw3 / 2; by = sh3 / 2 - (pe - 2 * sw3 - sh3); } s[3][o] = bx * 1.03; s[3][o + 1] = by * 1.05; s[3][o + 2] = 0; continue; }
        var j3 = i - nb, c = j3 % cols, rI = Math.floor(j3 / cols); if (rI >= rows) { c = rnd() * (cols - 1); rI = rnd() * (rows - 1); }
        s[3][o] = (c / (cols - 1) - 0.5) * sw3 + gauss() * 0.003; s[3][o + 1] = (rI / (rows - 1) - 0.5) * sh3 + gauss() * 0.003; s[3][o + 2] = 0;
      }
      s.nb = nb;
      return s;
    }
    function layout() {
      var w = pcv.clientWidth, h = pcv.clientHeight;
      if (!w || !h) return false;
      if (w === W && h === H) return true;
      W = w; H = h; R = Math.min(window.devicePixelRatio || 1, 1.5);
      pcv.width = Math.round(W * R); pcv.height = Math.round(H * R);
      off = cnv(pcv.width, pcv.height); ox = off.getContext('2d');
      b4 = cnv(Math.round(W / 4), Math.round(H / 4)); b4x = b4.getContext('2d');
      b12 = cnv(Math.round(W / 12), Math.round(H / 12)); b12x = b12.getContext('2d');
      var tall = H > W, n = tall ? 3600 : W < 1100 ? 5200 : 7000;
      if (n !== N) {
        N = n; SH = build(n); DL = new Float32Array(n); BR = new Float32Array(n); PH = new Float32Array(n); JT = new Float32Array(n * 3);
        for (var i = 0; i < n; i++) { BR[i] = Math.pow(rnd(), 2.2); PH[i] = rnd() * 6.283; JT[i * 3] = gauss(); JT[i * 3 + 1] = gauss(); JT[i * 3 + 2] = gauss(); }
      }
      if (tall) { ocx = W * 0.5; ocy = H * 0.5; F = W * 0.24 * D; }
      else { ocx = W * 0.68; ocy = H * 0.45; F = Math.min(W * 0.5, H) * 0.31 * D; }
      if (!grain) {
        grain = cnv(128, 128); var gx = grain.getContext('2d'), id = gx.createImageData(128, 128);
        for (var j = 0; j < id.data.length; j += 4) { var v = rnd() * 255 | 0; id.data[j] = id.data[j + 1] = id.data[j + 2] = v; id.data[j + 3] = 255; }
        gx.putImageData(id, 0, 0);
      }
      gpat = cx.createPattern(grain, 'repeat');
      if (!beam) {
        beam = cnv(200, 400); var bx = beam.getContext('2d'), bg = bx.createLinearGradient(0, 0, 0, 400);
        bg.addColorStop(0, 'rgba(255,255,255,0.9)'); bg.addColorStop(0.5, 'rgba(255,255,255,0.35)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
        bx.filter = 'blur(14px)'; bx.fillStyle = bg; bx.beginPath(); bx.moveTo(78, 0); bx.lineTo(122, 0); bx.lineTo(186, 400); bx.lineTo(14, 400); bx.closePath(); bx.fill();
      }
      return true;
    }
    function draw(t) {
      if (!layout()) return;
      var ts = t / 1000, s = clamp(S, 0, 3), k0 = Math.min(2, Math.floor(s)), fr = s - k0, k1 = k0 + 1;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
      var bgG = cx.createLinearGradient(0, 0, 0, pcv.height);
      bgG.addColorStop(0, '#1a1a1d'); bgG.addColorStop(0.5, '#111113'); bgG.addColorStop(1, '#0b0b0c');
      cx.fillStyle = bgG; cx.fillRect(0, 0, pcv.width, pcv.height);
      if (A < 0.004) return;
      // 휴대폰: 입체가 화면 가운데를 따라온다. 그 줄에 와 있는 단계 글 바로 뒤에 그 단계 모양이 선다
      if (H > W) { var vr = pcv.getBoundingClientRect(); ocy = clamp(window.innerHeight * 0.5 - vr.top, W * 0.36, H - W * 0.36); }
      // 마우스: 입체가 그쪽으로 기울고(최대 약 17도), 커서 둘레 알갱이는 밀려나며 밝아진다
      var live = fine && t - mAt < 4000;
      mInf += ((live ? 1 : 0) - mInf) * 0.05;
      tilt.x += (((live ? my : 0.5) - 0.5) * 0.6 - tilt.x) * 0.04; tilt.y += (((live ? mx : 0.5) - 0.5) * 0.9 - tilt.y) * 0.04;
      pm.x += (mx * W - pm.x) * 0.2; pm.y += (my * H - pm.y) * 0.2;
      // 모양마다 도는 각도: 구·격자·렌즈는 천천히 좌우로 돌고, 화면은 비스듬히 정면을 본다
      var ry = Math.sin(ts * 0.11) * 0.95 + ts * 0.05 + tilt.y, rx = 0.34 + Math.sin(ts * 0.07) * 0.08 + tilt.x;
      var ROT = [0, 1, 2, 3].map(function (k) {
        var y = k === 3 ? -0.3 + Math.sin(ts * 0.13) * 0.08 + tilt.y * 0.6 : k === 2 ? 0.5 + Math.sin(ts * 0.17) * 0.28 + tilt.y : ry, x = k === 3 ? 0.08 + tilt.x * 0.4 : k === 2 ? 0.12 + Math.sin(ts * 0.12) * 0.1 + tilt.x : rx;
        return [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x)];
      });
      var c0 = COL[k0], c1 = COL[k1], cu = sm(fr), col = [mix(c0[0], c1[0], cu) | 0, mix(c0[1], c1[1], cu) | 0, mix(c0[2], c1[2], cu) | 0];
      var shp = ((ts * 0.45) % 3.2) * 1.6 - 2.6, w3 = k0 === 2 ? sm(fr) : 0, sA = SH[k0], sB = SH[k1], rA = ROT[k0], rB = ROT[k1];
      var RR = 130, R2 = RR * RR, pr = mInf * (fine ? 1 : 0), ps = R, sz0 = (H > W ? 1.0 : 1.15) * R;
      ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalCompositeOperation = 'source-over'; ox.globalAlpha = 1; ox.clearRect(0, 0, off.width, off.height);
      ox.globalCompositeOperation = 'lighter'; ox.fillStyle = 'rgb(' + col.join(',') + ')';
      var A0 = A * (0.8 + 0.1 * w3) * (H > W ? 0.62 : 1);
      for (var i = 0; i < N; i++) {
        var o = i * 3, u = eio((fr - (i % 97) / 97 * 0.35) / 0.65), sw = Math.sin(u * Math.PI) * 0.32;
        var ph = PH[i], br = BR[i];
        // 출발 모양(돌린 뒤)
        var x = sA[o], y = sA[o + 1], z = sA[o + 2];
        if (k0 === 0) { var bth = 1 + 0.015 * Math.sin(ts * 0.8 + ph); x *= bth; y *= bth; z *= bth; }
        var x1 = x * rA[0] + z * rA[1], z1 = -x * rA[1] + z * rA[0], y1 = y * rA[2] - z1 * rA[3], z2 = y * rA[3] + z1 * rA[2];
        // 도착 모양(돌린 뒤). 화면은 물결이 흐른다
        x = sB[o]; y = sB[o + 1]; z = sB[o + 2];
        var lum = 1;
        if (k1 === 3) { var wv = Math.sin(x * 2.2 + ts * 1.1) * 0.6 + Math.sin(y * 2.8 - ts * 0.75 + x * 0.6) * 0.4, sd3 = x * 0.85 + y * 0.55 - shp; z += wv * 0.035; lum = i < SH.nb ? mix(1, 1.9, w3) : mix(1, 0.4 + 0.18 * wv + 1.3 * Math.exp(-sd3 * sd3 / 0.07), w3); }
        var X1 = x * rB[0] + z * rB[1], Z1 = -x * rB[1] + z * rB[0], Y1 = y * rB[2] - Z1 * rB[3], Z2 = y * rB[3] + Z1 * rB[2];
        // 옮겨 가는 동안 알갱이마다 다른 쪽으로 휘어 간다. 멈춰 있을 때도 아주 조금 떨린다
        var jx = JT[o], jy = JT[o + 1], jz = JT[o + 2], shv = 0.006 * Math.sin(ts * 1.3 + ph);
        var px = mix(x1, X1, u) + jx * (sw + shv), py = mix(y1, Y1, u) + jy * (sw + shv), pz = mix(z2, Z2, u) + jz * sw;
        var dz = pz + D; if (dz < 0.6) continue;
        var sx = ocx + px / dz * F, sy = ocy + py / dz * F;
        var al = A0 * (0.18 + 0.82 * br) * lum * clamp(1.2 - pz * 0.38, 0.3, 1.4);
        if (pr > 0.01) {
          var ddx = sx - pm.x, ddy = sy - pm.y, dd = ddx * ddx + ddy * ddy;
          if (dd < R2) { var dl = Math.sqrt(dd) || 1, kk = 1 - dl / RR, pu = kk * kk * 46 * pr; sx += ddx / dl * pu; sy += ddy / dl * pu; al *= 1 + kk * 1.6 * pr; }
        }
        if (al < 0.01) continue;
        var sz = sz0 * (0.75 + 1.1 * br) * (D / dz);
        ox.globalAlpha = al > 1 ? 1 : al;
        ox.fillRect(sx * ps - sz / 2, sy * ps - sz / 2, sz, sz);
      }
      // 빛 번짐: 작게 줄여 흐린 판 두 장을 겹친다
      b4x.globalCompositeOperation = 'copy'; b4x.filter = 'blur(1.5px)'; b4x.drawImage(off, 0, 0, b4.width, b4.height);
      b12x.globalCompositeOperation = 'copy'; b12x.filter = 'blur(3px)'; b12x.drawImage(b4, 0, 0, b12.width, b12.height);
      // 입체 뒤 옅은 빛무리
      var U = F / D * R, cX = ocx * R, cY = ocy * R, cs = col.join(',');
      var gl = cx.createRadialGradient(cX, cY, 0, cX, cY, U * 3);
      gl.addColorStop(0, 'rgba(' + cs + ',' + (0.2 * A).toFixed(3) + ')'); gl.addColorStop(0.4, 'rgba(' + cs + ',' + (0.07 * A).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(' + cs + ',0)');
      cx.fillStyle = gl; cx.fillRect(0, 0, pcv.width, pcv.height);
      cx.globalCompositeOperation = 'lighter';
      // 위에서 입체로 떨어지는 조명(아주 천천히 숨 쉬듯)
      cx.globalAlpha = A * (0.13 + 0.03 * Math.sin(ts * 0.6));
      cx.drawImage(beam, cX - U * 1.6, 0, U * 3.2, cY + U * 1.5);
      // 바닥에 고인 빛
      cx.save(); cx.translate(cX, cY + U * 1.3); cx.scale(1, 0.16);
      var fl = cx.createRadialGradient(0, 0, 0, 0, 0, U * 2.2); fl.addColorStop(0, 'rgba(' + cs + ',' + (0.22 * A).toFixed(3) + ')'); fl.addColorStop(1, 'rgba(' + cs + ',0)');
      cx.globalAlpha = 1; cx.fillStyle = fl; cx.fillRect(-U * 2.2, -U * 2.2, U * 4.4, U * 4.4); cx.restore();
      cx.globalCompositeOperation = 'lighter'; cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.globalAlpha = 0.9; cx.drawImage(b12, 0, 0, pcv.width, pcv.height);
      cx.globalAlpha = 0.75; cx.drawImage(b4, 0, 0, pcv.width, pcv.height);
      cx.globalAlpha = 1; cx.drawImage(off, 0, 0);
      // 필름 알갱이와 가장자리 어둠
      cx.globalCompositeOperation = 'source-over';
      cx.globalAlpha = 0.04; cx.save(); cx.translate(-((rnd() * 128) | 0), -((rnd() * 128) | 0)); cx.fillStyle = gpat; cx.fillRect(0, 0, pcv.width + 128, pcv.height + 128); cx.restore();
      cx.globalAlpha = 1;
      var vg = cx.createRadialGradient(pcv.width / 2, pcv.height / 2, Math.min(pcv.width, pcv.height) * 0.35, pcv.width / 2, pcv.height / 2, Math.hypot(pcv.width, pcv.height) * 0.6);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)');
      cx.fillStyle = vg; cx.fillRect(0, 0, pcv.width, pcv.height);
    }
    function visible() { var r = proc.getBoundingClientRect(); return !document.hidden && r.bottom > 0 && r.top < window.innerHeight; }
    function loop(t) {
      var dt = Math.min(0.1, (t - (last || t)) / 1000); last = t;
      // 단계 올리기·스크롤 모두 목표 단계로 천천히 따라간다(휴대폰 스크롤도 바로 바뀌지 않고 0.9초 늦게)
      S += (St - S) * (1 - Math.exp(-dt / (flow ? 0.9 : 0.7)));
      A += (At - A) * (1 - Math.exp(-dt / 0.4));
      if (visible()) draw(t);
      requestAnimationFrame(loop);
    }
    window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = pcv.getBoundingClientRect(); if (!r.width) return; mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mAt = performance.now(); }, { passive: true });
    window.addEventListener('resize', function () { W = 0; if (reduce) draw(performance.now()); });
    if (!reduce) requestAnimationFrame(loop);
    return {
      // k단계로(0~3, -1은 끔). 0.7초 늦게 따라가며 알갱이가 휘어 날아가 새 모양을 만든다. dur 0은 바로
      go: function (k, dur) { flow = false; if (k < 0) { At = 0; if (!dur) A = 0; return; } St = k; At = 1; if (!dur || reduce) { S = k; A = 1; if (reduce) draw(performance.now()); } },
      // 휴대폰 스크롤: 0~3 사이 어디든(스크롤만큼, 늦게 따라감)
      at: function (v) { flow = true; St = clamp(v, 0, 3); At = 1; if (reduce) { S = St; draw(performance.now()); } },
      free: function () { flow = false; }
    };
  })();
  function procBg(k, dur) {
    if (k === PB.cur) return;
    PB.cur = k;
    proc.classList.remove('st-0', 'st-1', 'st-2', 'st-3');
    if (k >= 0) proc.classList.add('st-' + k);
    PG.go(k, dur);
  }
  function procFlash() { if (!reduce) pflash.animate([{ opacity: 0 }, { opacity: 0.12, offset: 0.3 }, { opacity: 0 }], { duration: 100, easing: 'linear' }); }

  function procReset() {
    clearT('proc'); fzReset(procTitle);
    snap(stepList, function () { steps.forEach(function (s) { s.classList.remove('on', 'hot'); }); });
    stepList.classList.remove('focus');
    clearT('procbg'); PB.tap = -1; procBg(-1, 0);
  }
  // 들어올 때: 제목이 초점이 맞고, 0.48초 뒤부터 0.36초 간격으로 한 단계씩 선이 그려진다(0.7초). 가로 선은 1.44초에 찬다
  function procPlay(instant) {
    procReset();
    if (instant) { fzShow(procTitle); snap(proc, function () { proc.classList.add('in'); snap(stepList, function () { steps.forEach(function (s) { s.classList.add('on'); }); }); }); procBg(3, 0); return; }
    focusIn(procTitle, 100);
    steps.forEach(function (s, i) { later('proc', function () { s.classList.add('on'); }, 480 + i * 360); });
    // 배경이 혼자 현상된다: PLAN은 들어오자마자(0.5초에 나타남), 다음 단계부터 틀이 그려지는 때에 맞춰 0.5초씩
    procBg(0, 500);
    [1, 2, 3].forEach(function (i) { later('procbg', function () { procBg(i, 500); }, 480 + i * 360); });
  }
  // 셔터: 틀 안이 0.12초 희게 번쩍였다 돌아온다(채워진 마지막 틀은 어둡게)
  function shutter(i) { anim(frames[i].flash, [{ opacity: 0 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }], { duration: 120, easing: 'linear' }); }
  // 마우스가 260px 안이면 그 틀이 커진다(최대 1.08배)
  function procFrame(t, dt) {
    var live = D.on && D.cur === PROC && !D.trans, M = D.mouse, k = K();
    frames.forEach(function (f) {
      var want = 0;
      if (live && fine && M.at) { var b = f.svg.getBoundingClientRect(), d = Math.hypot(M.x - (b.left + b.width / 2), M.y - (b.top + b.height * 0.5)); want = clamp(1 - d / (260 * k), 0, 1); }
      f.p += (want - f.p) * lag(dt, 0.2);
      if (f.p < 0.001 && !want) f.p = 0;
      f.svg.style.transform = f.p ? 'scale(' + (1 + 0.08 * f.p).toFixed(4) + ')' : '';
    });
  }
  steps.forEach(function (s, i) {
    s.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !D.on) return;
      s.classList.add('hot'); stepList.classList.add('focus');
      if (s.classList.contains('on')) { shutter(i); clearT('procbg'); procFlash(); procBg(i, 400); }
    });
    s.addEventListener('pointerleave', function () {
      s.classList.remove('hot');
      if (!steps.some(function (x) { return x.classList.contains('hot'); })) { stepList.classList.remove('focus'); if (D.on && D.cur === PROC) procBg(3, 600); }
    });
    // 휴대폰: 누르면 셔터와 함께 그 단계가 된다(스크롤해서 단계가 더 들어오면 다시 들어온 만큼). 움직임 줄이기는 완성본에 멈춰 있다
    s.addEventListener('click', function () { if (D.on || reduce) return; shutter(i); procFlash(); if (D.flowOn()) { FLOW.tap = i; FLOW.tapY = window.pageYOffset; flowProc(window.innerHeight); return; } PB.tap = i; procBg(i, 400); });
  });

  /* ───────── 5-8. 넘김 5→6: 여섯 날 조리개가 닫혔다(0.45초) 열린다(0.65초) ─────────
     육각형 구멍이 돌며 작아지고, 다 닫힌 순간 화면이 바뀌고, 다시 열리며 다음 화면이 드러난다. 날은 #161616, 날 테두리는 가는 밝은 선(1px, 20%).
     날 테두리 선은 구멍이 작을 때 한 점에서 뻗는 줄무늬처럼 보이지 않게, 구멍이 작아질수록 옅어진다(README) */
  var iris = $('.iris'), irisBlades = $('.iris .blades'), irisEdge = $('.iris .edge'), IR = null;
  var CLOSE = 450, OPEN = 650;
  function irisDraw(R, rot) {
    var W0 = window.innerWidth, H0 = window.innerHeight, cx = W0 / 2, cy = H0 / 2, L = Math.hypot(W0, H0) * 1.2;
    var v = [], d = 'M0 0H' + W0 + 'V' + H0 + 'H0Z';
    for (var i = 0; i < 6; i++) { var a = rot + i * Math.PI / 3; v.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    if (R > 0.5) d += 'M' + v.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
    irisBlades.setAttribute('d', d);
    var e = '', Rmax = Math.hypot(cx, cy) / Math.cos(Math.PI / 6);
    var al = 0.2 * clamp((R / Rmax - 0.12) / 0.3, 0, 1);
    if (al > 0.005) for (var j = 0; j < 6; j++) {
      var p0 = v[(j + 5) % 6], p1 = v[j], dx = p1[0] - p0[0], dy = p1[1] - p0[1], dl = Math.hypot(dx, dy) || 1;
      e += 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + (p1[0] + dx / dl * L).toFixed(1) + ' ' + (p1[1] + dy / dl * L).toFixed(1);
    }
    irisEdge.setAttribute('d', e);
    irisEdge.style.strokeOpacity = al.toFixed(3);
  }
  function irisFrame(t) {
    if (!IR) return;
    var e = t - IR.t0, W0 = window.innerWidth, H0 = window.innerHeight, Rmax = Math.hypot(W0 / 2, H0 / 2) / Math.cos(Math.PI / 6) + 4, R, rot;
    if (e < CLOSE) { var u = e / CLOSE; R = Rmax * (1 - easeInOut(u)); rot = u * Math.PI / 3; }
    else if (e < CLOSE + OPEN) { var v = (e - CLOSE) / OPEN; R = Rmax * easeOut(v); rot = Math.PI / 3 + v * Math.PI / 3; }
    else { IR = null; iris.classList.remove('on'); return; }
    irisDraw(Math.max(0, R), rot);
  }
  function irisRun(from) {
    IR = { t0: now() };
    iris.classList.add('on');
    irisDraw(Math.hypot(window.innerWidth / 2, window.innerHeight / 2) / Math.cos(Math.PI / 6) + 4, 0);
    // 다 닫힌 순간(0.45초) 앞 화면을 감춰 다음 화면이 드러나게 한다
    return [anim(from, [{ opacity: 1 }, { opacity: 1, offset: CLOSE / 1100 }, { opacity: 0, offset: CLOSE / 1100 + 0.001 }, { opacity: 0 }], { duration: 1100, fill: 'both' })];
  }

  /* ───────── 스크롤하는 화면(휴대폰·작은 창, 5-9): 줄·단계를 스크롤에 맞춰 ───────── */
  function scrollFrame() {
    var vh = window.innerHeight, hh = header.getBoundingClientRect().bottom;
    rows.forEach(function (r) {
      var b = r.getBoundingClientRect(), on = r.classList.contains('on');
      if (!on && b.top < vh * 0.88 && b.bottom > hh) r.classList.add('on');
      else if (on && (b.top >= vh || b.bottom <= hh)) r.classList.remove('on');
    });
    steps.forEach(function (s) {
      var b = s.getBoundingClientRect(), on = s.classList.contains('on');
      if (!on && b.top < vh * 0.8 && b.bottom > hh) s.classList.add('on');
      else if (on && (b.top >= vh || b.bottom <= hh)) s.classList.remove('on');
    });
    // 과정은 단계가 들어온 만큼 현상된다(누른 단계가 있으면 그것, 들어온 단계 수가 바뀌면 다시 들어온 만큼)
    // (휴대폰 스크롤 반응이 켜진 동안은 아래 D.flow가 스크롤만큼 이어서 현상한다)
    if (!D.flowOn()) {
      var n = steps.filter(function (s) { return s.classList.contains('on'); }).length;
      if (n !== PB.n) { PB.n = n; PB.tap = -1; }
      procBg(PB.tap >= 0 ? PB.tap : n - 1, 500);
    }
    rowsNear();
  }

  var lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    irisFrame(t);
    if (D.on) {
      vfFrame(t, dt);
      if (D.cur === STUDIO || RACK.card) { rackFrame(); stageFrame(dt); }
      if (D.cur === WHAT) whatFrame(t);
      if (D.cur === WHAT || (D.trans && (D.trans.from === WHAT || D.trans.to === WHAT))) WG.frame(t, dt);
      if (D.cur === PROC || (D.trans && (D.trans.from === PROC || D.trans.to === PROC))) procFrame(t, dt);
    } else {
      scrollFrame();
      var wr = what.getBoundingClientRect(); if (wr.bottom > 0 && wr.top < window.innerHeight) WG.frame(t, dt);
      if (!fine && !reduce && D.flowOn()) vfFlow(t, dt); else if (VF.a) { VF.a = 0; vf.style.opacity = '0'; }
    }
    filmFrame(dt);
    heroVideoFrame();
  }

  function sceneReset(n) {
    if (n === HERO) heroReset();
    if (n === INTRO) introReset();
    if (n === STUDIO) studioReset();
    if (n === WHAT) whatReset();
    if (n === PROC) procReset();
  }
  if (!reduce) { heroReset(); introReset(); fzReset(whatTitle); fzReset(procTitle); }
  if (!reduce) rows.forEach(function (r) { r.tabIndex = -1; });
  D.setup({
    enter: function (n, scene, from) {
      if (n === HERO) heroPlay(false);
      if (n === INTRO) introPlay(false);
      if (n === STUDIO) studioPlay(false);
      if (n === WHAT) whatPlay(from, false);
      if (n === PROC) procPlay(from === END);
    },
    reset: sceneReset,
    // 하는 일: 휠 한 번에 다음 줄(다섯 줄을 다 지나면 다음 화면). 첫 줄이 펼쳐지기 전에 굴린 휠은 버린다. 키보드 위아래는 화면을 넘긴다(줄은 좌우 화살표)
    step: function (n, d, src) {
      // 들어가 보기를 연 채로 휠·키보드를 쓰면 먼저 닫는다(화면은 넘기지 않음)
      if (n === STUDIO && ST.open) { stageClose(false); return true; }
      if (n !== WHAT || src === 'key') return false;
      if (!W.ready) return true;
      var t = W.sel + d;
      if (t < 0 || t >= rows.length) return false;
      select(t, 'wheel');
      return true;
    },
    unseen: sceneReset,
    seen: function (n, scene, instant) {
      if (n === HERO) heroPlay(instant);
      if (n === INTRO) introPlay(instant);
      if (n === STUDIO) studioPlay(instant);
      if (n === WHAT) { if (instant) fzShow(whatTitle); else focusIn(whatTitle, 100); }
      if (n === PROC) { if (instant) fzShow(procTitle); else focusIn(procTitle, 100); }
    },
    move: function (from, to, fromEl) {
      if (from === PROC && to === END) return { dur: 1100, anims: irisRun(fromEl), light: CLOSE, enter: CLOSE + 60 };
      if (from === END && to === PROC) { procPlay(true); return { dur: 1100, anims: irisRun(fromEl), light: CLOSE, enter: CLOSE }; }
      return null;
    },
    start: function () { rows.forEach(function (r) { r.tabIndex = 0; r.setAttribute('role', 'button'); }); fitRows(); filmLayout(); },
    stop: function () {
      rows.forEach(function (r) { r.tabIndex = -1; r.removeAttribute('role'); r.removeAttribute('aria-expanded'); r.style.height = ''; });
      rowList.style.minHeight = '';
      frames.forEach(function (f) { f.p = 0; f.svg.style.transform = ''; });
      rowsBg(-1, false); procBg(-1, 0); PB.n = -1;
      VF.a = 0; vf.style.opacity = '0';
      IR = null; iris.classList.remove('on');
    }
  });
  // 처음 한 번 놓는다(움직임 줄이기는 여기서 멈춘 채로): 띠 자리, 빛 먼지, 과정은 완성본, 하는 일은 첫 줄
  filmLayout();
  if (reduce) { procBg(3, 0); rowsBg(0, false); window.addEventListener('scroll', rowsNear, { passive: true }); }
  /* ───────── 휴대폰·태블릿·좁힌 창: PC 반응을 스크롤에 묶는다(설계 12-5, 지시서 015). 내리는 만큼 진행, 올리면 거꾸로 ─────────
     시그 영상 벽: 위 filmFrame에서 스크롤만큼 흐르고, 구역이 올라오는 만큼 퍼즐이 맞춰지고, 화면 가운데 칸이 떠오른다
     하는 일: 화면 가운데에 가장 가까운 줄의 그림이 뒤에 그려진다(있던 rowsNear 그대로, 바뀔 때 겹쳐 바뀜)
     과정: 구역 위쪽 85% -> 30% 동안 미리 만든 네 겹(흑백·흐림 -> 색)의 투명도만 바꿔 이어서 현상된다
     흰 문의 구역: 구역 위쪽 92% -> 40% 동안 육각형 구멍이 60° 돌며 열린다. 바깥은 진회색 날(PC 넘김의 조리개와 같은 날·선) */
  var FLOW = { proc: 0, end: 0, st: -1, tap: -1, tapY: 0 };
  var SVGNS = 'http://www.w3.org/2000/svg', irisE = document.createElementNS(SVGNS, 'svg'), ieBl = document.createElementNS(SVGNS, 'path'), ieEd = document.createElementNS(SVGNS, 'path');
  irisE.setAttribute('class', 'iris-end'); irisE.setAttribute('aria-hidden', 'true');
  ieBl.setAttribute('class', 'blades'); ieEd.setAttribute('class', 'edge');
  irisE.appendChild(ieBl); irisE.appendChild(ieEd);
  endScene.insertBefore(irisE, endScene.firstChild);
  function flowProc(vh) {
    var v = 3 * D.span(proc, 0.85, 0.3, vh);
    FLOW.proc = v / 3;
    // 단계를 누르면 셔터와 함께 그 단계가 된다(있던 휴대폰 동작). 40px 넘게 스크롤하면 다시 스크롤만큼
    if (FLOW.tap >= 0 && Math.abs(window.pageYOffset - FLOW.tapY) < 40) v = FLOW.tap; else FLOW.tap = -1;
    // 입체 모양과 강조 단계는 화면 가운데 줄에 와 있는 단계 글을 따른다(읽는 단계와 모양이 맞게, 대표 11-15). 두 단계 사이 가운데 76%에 걸쳐 바뀌고 입체는 0.9초 늦게 따라간다
    if (FLOW.tap < 0) {
      var mid = vh * 0.5, cs = steps.map(function (s) { var r = s.getBoundingClientRect(); return r.top + r.height / 2; });
      if (mid <= cs[0]) v = 0; else if (mid >= cs[3]) v = 3; else for (var i = 0; i < 3; i++) if (mid < cs[i + 1]) { var fq = (mid - cs[i]) / (cs[i + 1] - cs[i]); fq = clamp((fq - 0.12) / 0.76, 0, 1); v = i + fq * fq * (3 - 2 * fq); break; }
    }
    var st = Math.min(3, Math.round(v));
    PG.at(v);
    if (st !== FLOW.st) { FLOW.st = st; proc.classList.remove('st-0', 'st-1', 'st-2', 'st-3'); proc.classList.add('st-' + st); }
  }
  function flowIris(q, vh) {
    FLOW.end = q;
    if (q >= 1) { irisE.classList.remove('on'); return; }
    var w = endScene.clientWidth, h = endScene.offsetHeight, cx = w / 2, cy = Math.min(h, vh) * 0.45;
    irisE.setAttribute('width', w); irisE.setAttribute('height', h); irisE.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    irisE.classList.add('on');
    var Rmax = Math.max(Math.hypot(cx, cy), Math.hypot(cx, h - cy)) / Math.cos(Math.PI / 6) + 4, u = 1 - (1 - q) * (1 - q), R = Rmax * u, rot = q * Math.PI / 3;
    var v = [], d = 'M0 0H' + w + 'V' + h + 'H0Z', L = Math.hypot(w, h) * 1.2;
    for (var i = 0; i < 6; i++) { var a = rot + i * Math.PI / 3; v.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    if (R > 0.5) d += 'M' + v.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
    ieBl.setAttribute('d', d);
    var e = '', al = 0.2 * clamp((R / Rmax - 0.12) / 0.3, 0, 1);
    if (al > 0.005) for (var j = 0; j < 6; j++) {
      var p0 = v[(j + 5) % 6], p1 = v[j], dx = p1[0] - p0[0], dy = p1[1] - p0[1], dl = Math.hypot(dx, dy) || 1;
      e += 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + (p1[0] + dx / dl * L).toFixed(1) + ' ' + (p1[1] + dy / dl * L).toFixed(1);
    }
    ieEd.setAttribute('d', e);
    ieEd.style.strokeOpacity = al.toFixed(3);
  }
  D.flow(function (vh, on) {
    if (!on) { FILM.flow = 0; FLOW.st = -1; irisE.classList.remove('on'); PG.free(); return; }
    flowProc(vh);
    flowIris(D.spanEnd(endScene, 0.92, 0.4, vh), vh);
  });
  window.__mediaFlow = FLOW;

  // 확인 도구용(움직임 줄이기에서도)
  window.__media = { state: function () { return { cur: D.cur, sel: W.sel, ready: W.ready, card: C.i, auto: !!C.timer, stage: ST.open, rack: RACK.card ? RACK.card.getAttribute('data-off') : null, fd: cards.map(function (c) { return c.getAttribute('data-off') + ':' + (c.getAttribute('data-fd') || '-'); }).join(' '), vf: { x: Math.round(VF.x), y: Math.round(VF.y), w: Math.round(VF.w), h: Math.round(VF.h), a: +VF.a.toFixed(2), tgt: VF.tgt ? (VF.tgt.className || VF.tgt.tagName) : null }, iris: !!IR, thumb: thumbs.findIndex(function (t) { return t.classList.contains('on'); }), prog: cprog.getAttribute('data-cur') + '/' + cprog.getAttribute('data-total'), run: thumbs.findIndex(function (t) { return t.classList.contains('run'); }), rowBg: RB.cur, what: WG.state(), procBg: D.flowOn() ? FLOW.st : PB.cur, filmX: Math.round(FILM.x), filmFo: FILM.fo ? FILM.ff.indexOf(FILM.fo) : -1, sig: sigState(), vid: heroVid.paused ? 'pause' : 'play', vsrc: (heroVid.currentSrc || '').split('/').pop(), vt: +heroVid.currentTime.toFixed(2) }; } };
  var rt2 = 0;
  window.addEventListener('resize', function () { clearTimeout(rt2); rt2 = setTimeout(function () { filmLayout(); if (reduce) WG.redraw(); }, 120); });
  if (reduce) return;
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitRows, 120); });
  requestAnimationFrame(frame);
})();
