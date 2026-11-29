/* 회사소개 2판 — 마우스가 별을 깨우고 잇는다(설계 2절). 넘기기·떠오르기·버튼 끌림·배율은 공통 틀(/works/astra/assets/js/deck.js)이 한다.
   이 쪽이 하는 일: 첫 화면 그림의 마우스 반응, 밤하늘 층, 다섯 낱말, 날아가는 별, 살아 있는 별자리, 빛살 넘김. 값은 README.md */
(function () {
  var D = window.Deck, $ = D.$, $$ = D.$$, reduce = D.reduce, anim = D.anim;
  var hero = $('.hero'), story = $('.story'), vision = $('.vision'), locScene = $('.location'), endScene = $('.scene-end');
  var photo = $('.story-photo'), skyBox = $('.sky'), heroGL = $('.hero-gl'), lead = $('.story-text .lead');
  var locPhoto = $('.loc-photo'), locPic = $('.loc-pic'), lits = $$('.loc-lit'), locMap = $('.loc-map'), locStar = $('.loc-star'), locGlow = $('.loc-glow'), locLine = $('.loc-line'), transit = $('.loc-transit'), copyBtn = $('.loc-copy');
  // 지도를 누르면 네이버 지도(길찾기 단추와 같은 주소)를 새 창으로. 네이버 로고·저작권 링크는 그대로 둔다 (대표 11-21)
  locMap.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a')) return;
    var go = $('.loc-actions a');
    if (go) window.open(go.href, '_blank', 'noopener');
  });
  var ns = 'http://www.w3.org/2000/svg';
  var HERO = 0, STORY = 1, VISION = 2, PEOPLE = 3, TEAM = 4, LOCATION = 5, END = 6; // PEOPLE(소속 크리에이터)은 about-7.js, TEAM(조직도, 대표 11-26 따로 나눔)은 about-8.js가 맡는다
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lag = function (dt, tau) { return 1 - Math.exp(-dt / tau); }; // 남은 거리 중 이번 화면에 다가갈 비율
  var ease = function (u) { return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2; }; // 넘김(0.76,0,0.24,1)과 비슷한 곡선
  var easeOut = function (u) { return 1 - Math.pow(1 - u, 3); };
  var rnd = (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(20261111);

  // 이름을 붙인 시계: 같은 이름끼리 한 번에 멈춘다(화면을 떠나면 그 화면의 차례를 지운다)
  var timers = {};
  function later(name, fn, ms) { (timers[name] = timers[name] || []).push(setTimeout(fn, ms)); }
  function clearT(name) { (timers[name] || []).forEach(clearTimeout); timers[name] = []; }

  // 솔잎 별: 가는 빛살 12개(긴 것·중간·짧은 것이 번갈아)와 가운데 점. 별자리 그림의 별과 같은 모양
  function pine(lineW) {
    var s = '<svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false">';
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6 + 0.26, L = i % 3 === 0 ? 11.5 : i % 3 === 1 ? 5 : 7.5, r0 = 2.2;
      s += '<line x1="' + (Math.cos(a) * r0).toFixed(2) + '" y1="' + (Math.sin(a) * r0).toFixed(2) + '" x2="' + (Math.cos(a) * L).toFixed(2) + '" y2="' + (Math.sin(a) * L).toFixed(2) + '"' + (lineW ? ' style="stroke-width:' + lineW + '"' : '') + '/>';
    }
    return s + '<circle r="1.7"/></svg>';
  }

  // ── 화면 2 첫 문장: 다섯 분야 낱말을 찾아 감싼다(글자는 그대로) ──
  var KEYS = ['미디어', '광고', '엔터테인먼트', 'MCN', '프로덕션'], keys = [], dims = [];
  (function () {
    var toks = lead.textContent.split(' '), k = 0;
    lead.textContent = '';
    toks.forEach(function (tok, ti) {
      if (ti) lead.appendChild(document.createTextNode(' '));
      var key = KEYS[k];
      if (key && tok.indexOf(key) === 0) { // 낱말이 토막 맨 앞에 있을 때만(아스트라엔터테인먼트는 건너뛴다)
        var sp = document.createElement('span'), st = document.createElement('span');
        sp.className = 'key'; sp.textContent = key;
        st.className = 'spark pine'; st.setAttribute('aria-hidden', 'true'); st.innerHTML = pine(2);
        sp.appendChild(st);
        lead.appendChild(sp); keys.push(sp); k++;
        tok = tok.slice(key.length);
        if (!tok) return;
      }
      var w = document.createElement('span');
      w.className = 'wd'; w.textContent = tok;
      lead.appendChild(w); dims.push(w);
    });
    dims.forEach(function (d, i) { d.style.setProperty('--j', i); });
  })();
  var sparks = keys.map(function (k) { return k.querySelector('.spark'); });
  function leadReset() {
    clearT('lead');
    lead.classList.toggle('armed', !reduce);
    lead.classList.remove('all', 'flown');
    keys.forEach(function (k) { k.classList.remove('on'); });
    story.classList.remove('title-on');
  }
  // 0.5초 뒤부터 낱말이 0.22초 간격으로 켜지고, 다 켜지면 나머지 글이 낱말마다 0.03초 간격으로 밝아진다. 그 뒤 둘째 문단
  function leadPlay(instant) {
    clearT('lead');
    if (instant) { keys.forEach(function (k) { k.classList.add('on'); }); lead.classList.add('all'); story.classList.add('title-on'); return; }
    keys.forEach(function (k, i) { later('lead', function () { k.classList.add('on'); }, 500 + i * 220); });
    var allAt = 500 + 4 * 220 + 320;
    later('lead', function () { lead.classList.add('all'); }, allAt);
    later('lead', function () { story.classList.add('title-on'); }, allAt + dims.length * 30 + 200);
  }

  // ── 화면 3 큰 문장: 낱말마다 감싼다 ──
  var vh = $('h2', vision);
  (function () {
    var words = vh.textContent.split(' ');
    vh.textContent = '';
    words.forEach(function (w, i) {
      if (i) vh.appendChild(document.createTextNode(' '));
      var s = document.createElement('span');
      s.className = 'hw'; s.textContent = w; s.style.setProperty('--j', i);
      vh.appendChild(s);
    });
  })();
  var hwCount = $$('.hw', vh).length;

  // ── 별자리 그림을 별마다 묶는다: 별 = 누르는 자리 + (빛살·가운데 점·이름표). 선마다 빛 점과 퍼지는 빛을 단다 ──
  var skies = $$('.sky svg').map(function (svg) {
    var pc = svg.classList.contains('sky-pc');
    var stars = $$('circle', svg).filter(function (c) { return Number(c.getAttribute('r')) >= 2; }).map(function (c) {
      var x = Number(c.getAttribute('cx')), y = Number(c.getAttribute('cy'));
      var g = document.createElementNS(ns, 'g'), gp = document.createElementNS(ns, 'g'), rays = document.createElementNS(ns, 'g'), hit = document.createElementNS(ns, 'circle');
      g.setAttribute('class', 'star');
      rays.setAttribute('class', 'rays');
      rays.style.transformOrigin = x + 'px ' + y + 'px';
      hit.setAttribute('class', 'hit'); hit.setAttribute('cx', x); hit.setAttribute('cy', y); hit.setAttribute('r', 46);
      c.setAttribute('class', 'core');
      g.appendChild(hit); gp.appendChild(rays); gp.appendChild(c); g.appendChild(gp);
      svg.appendChild(g);
      return { g: g, gp: gp, rays: rays, x: x, y: y, dx: 0, dy: 0, vx: 0, vy: 0, pulse: -1 };
    });
    var near = function (x, y) {
      var best = null, bd = 1e9;
      stars.forEach(function (s) { var d = Math.abs(s.x - x) + 3 * Math.abs(s.y - y); if (d < bd) { bd = d; best = s; } });
      return best;
    };
    $$('line.ray', svg).forEach(function (l) { near(Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))).rays.appendChild(l); });
    $$('text', svg).forEach(function (t) { near(Number(t.getAttribute('x')), Number(t.getAttribute('y'))).gp.appendChild(t); });
    // 이름표: 키보드로 고를 수 있게(Tab) 별마다 이름을 단다
    stars.forEach(function (s) {
      var t = $$('text', s.gp).map(function (e) { return e.textContent; }).join(' ');
      s.name = t;
      if (pc || true) { s.g.setAttribute('tabindex', '0'); s.g.setAttribute('role', 'img'); s.g.setAttribute('aria-label', t); }
    });
    var fx = document.createElementNS(ns, 'g');
    fx.setAttribute('class', 'fxl');
    svg.insertBefore(fx, stars[0].g);
    var links = $$('path.link', svg).map(function (p, i) {
      var v = p.getAttribute('d').match(/-?[\d.]+/g).map(Number);
      var len = Math.hypot(v[2] - v[0], v[3] - v[1]);
      p.style.setProperty('--len', Math.ceil(len + 60));
      var flow = document.createElementNS(ns, 'g'), halo = document.createElementNS(ns, 'circle'), dot = document.createElementNS(ns, 'circle');
      flow.setAttribute('class', 'flow'); flow.style.opacity = '0';
      halo.setAttribute('class', 'halo'); halo.setAttribute('r', 5);
      dot.setAttribute('class', 'dot'); dot.setAttribute('r', 1.6);
      flow.appendChild(halo); flow.appendChild(dot); fx.appendChild(flow);
      var glow = document.createElementNS(ns, 'path');
      glow.setAttribute('class', 'glow'); glow.style.opacity = '0';
      fx.appendChild(glow);
      return { el: p, a: stars.indexOf(near(v[0], v[1])), b: stars.indexOf(near(v[2], v[3])), i: i, flow: flow, dot: flow, glow: glow, g0: -1, gdir: 1, ph: 0 };
    });
    $$('circle', svg).filter(function (c) { return !c.getAttribute('class'); }).forEach(function (c) { c.setAttribute('class', 'dust'); });
    var K = { svg: svg, pc: pc, stars: stars, links: links, live: false, liveAt: 0, moved: false };
    if (pc) {
      // 여섯째 별(마우스): 솔잎 별 하나와 가까운 두 별로 가는 선 두 개
      K.six = { g: document.createElementNS(ns, 'g'), a: 0, x: 0, y: 0, slots: [] };
      K.six.g.setAttribute('class', 'sixth');
      K.six.g.innerHTML = pine(1.1).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
      K.six.g.style.opacity = '0';
      for (var j = 0; j < 2; j++) {
        var ln = document.createElementNS(ns, 'line');
        ln.setAttribute('class', 'sixth-link'); ln.style.opacity = '0';
        fx.appendChild(ln);
        K.six.slots.push({ el: ln, to: -1, from: -1, at: 0 });
      }
      svg.appendChild(K.six.g);
    }
    return K;
  });
  var PC = skies.filter(function (k) { return k.pc; })[0];
  var starPos = function (K, s) { return { x: s.x + s.dx, y: s.y + s.dy }; };
  function drawLinks(K) {
    K.links.forEach(function (l) {
      var a = starPos(K, K.stars[l.a]), b = starPos(K, K.stars[l.b]);
      l.el.setAttribute('d', 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1));
    });
  }

  // 켜기: 차례로(0.4초 뒤부터 별이 0.3초 간격, 켜진 두 별 사이에 선 0.5초), 다 이어지면 큰 문장, 그 뒤 글 두 문단
  function unlight() {
    clearT('vision');
    skyBox.classList.add('armed');
    focusStar(null, null);
    skies.forEach(function (k) {
      k.live = false;
      k.stars.forEach(function (s) { s.g.classList.remove('on'); });
      k.links.forEach(function (l) { l.el.classList.remove('on'); l.flow.style.opacity = '0'; });
    });
    vision.classList.remove('title-on', 'text-on');
  }
  function afterLinks(at, fast) {
    later('vision', function () { vision.classList.add('title-on'); }, at);
    later('vision', function () { vision.classList.add('text-on'); }, fast ? at : at + hwCount * 80 + 150);
    later('vision', function () { skies.forEach(function (k) { k.live = true; k.liveAt = performance.now(); }); }, at + 200);
  }
  function lightSeq(instant, fast) {
    clearT('vision');
    if (instant) {
      skies.forEach(function (k) { k.stars.forEach(function (s) { s.g.classList.add('on'); }); k.links.forEach(function (l) { l.el.classList.add('on'); }); k.live = true; k.liveAt = performance.now(); });
      vision.classList.add('title-on', 'text-on');
      return;
    }
    skies.forEach(function (k) {
      k.stars.forEach(function (s, i) { later('vision', function () { s.g.classList.add('on'); }, 400 + i * 300); });
      k.links.forEach(function (l) { later('vision', function () { l.el.classList.add('on'); }, 400 + Math.max(l.a, l.b) * 300 + 150); });
    });
    // 스크롤하는 화면에서는 글을 기다리게 하지 않는다(큰 문장과 글 두 문단이 바로 나오고, 별자리는 따로 켜진다)
    if (fast) {
      vision.classList.add('title-on', 'text-on');
      later('vision', function () { skies.forEach(function (k) { k.live = true; k.liveAt = performance.now(); }); }, 400 + 4 * 300 + 900);
    } else afterLinks(400 + 4 * 300 + 700, false);
  }
  // 날아온 별로 켜기(2-4): 별이 도착하는 대로 빛살이 터지고, 다 도착하면 선이 하나씩 그어진다
  function lightFlown(arrive) {
    clearT('vision');
    var K = PC;
    K.stars.forEach(function (s, i) { later('vision', function () { s.g.classList.add('on'); }, arrive[i]); });
    var t0 = Math.max.apply(null, arrive) + 250;
    K.links.forEach(function (l, j) { later('vision', function () { l.el.classList.add('on'); }, t0 + j * 160); });
    afterLinks(t0 + (K.links.length - 1) * 160 + 450, false);
  }

  // 별에 올리면(0.11초) 또는 누르면: 그 별에서 빛이 선을 타고 퍼져 모든 별에 닿는다(선 하나 0.45초). 그 별과 선만 밝다
  var hoverTimer = 0;
  function focusStar(K, s) {
    skyBox.classList.toggle('focus', !!s);
    skies.forEach(function (kk) {
      kk.stars.forEach(function (x) { x.g.classList.toggle('hot', x === s); });
      kk.links.forEach(function (l) {
        var hot = !!s && kk === K && (kk.stars[l.a] === s || kk.stars[l.b] === s);
        l.el.classList.toggle('hot', hot); l.flow.classList.toggle('hot', hot);
      });
    });
    if (s && !reduce) spread(K, s);
  }
  function spread(K, s) {
    var t = performance.now(), start = K.stars.indexOf(s), level = {}, queue = [start];
    level[start] = 0;
    K.links.forEach(function (l) { l.g0 = -1; });
    while (queue.length) {
      var u = queue.shift();
      K.links.forEach(function (l) {
        if (l.g0 >= 0 || (l.a !== u && l.b !== u)) return;
        var v = l.a === u ? l.b : l.a;
        l.g0 = t + level[u] * 450; l.gdir = l.a === u ? 1 : -1;
        if (level[v] === undefined) { level[v] = level[u] + 1; queue.push(v); }
      });
    }
    K.stars.forEach(function (x, i) { if (level[i] !== undefined) x.pulse = t + level[i] * 450; });
  }
  skies.forEach(function (K) {
    K.stars.forEach(function (s) {
      s.g.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () { focusStar(K, s); }, 110);
      });
      s.g.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { clearTimeout(hoverTimer); focusStar(K, null); } });
      s.g.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') focusStar(K, s.g.classList.contains('hot') ? null : s); });
      s.g.addEventListener('focus', function () { focusStar(K, s); });
      s.g.addEventListener('blur', function () { if (s.g.classList.contains('hot')) focusStar(K, null); });
    });
  });

  // ── 밤하늘 층(2-1) ──
  var night = document.createElement('canvas'), nx = night.getContext('2d');
  night.className = 'night'; night.setAttribute('aria-hidden', 'true');
  document.body.appendChild(night);
  var N = { stars: [], W: 0, H: 0, r: 1, off: 0, drift: 0, chain: [], last: null, lastP: null, lastAt: 0, sweep: null, swept: false, showing: false, until: 0, touch: null, base: 0, allWake: 0 };
  // 글 위에서 깨어난 별은 밝기 60%(읽기를 방해하지 않게)
  var textEls = $$('.hero .eyebrow, .hero h1, .story-text p, .vision .eyebrow, .vision h2, .vision-text p, .location .eyebrow, .location h2, .loc-addr, .loc-transit li');
  function seed() {
    var W = window.innerWidth, H = window.innerHeight, r = Math.min(window.devicePixelRatio || 1, 1.5);
    N.W = W; N.H = H; N.r = r;
    night.width = Math.round(W * r); night.height = Math.round(H * r);
    var n = Math.round(260 * W * H / (1440 * 900)), old = N.stars;
    N.stars = [];
    for (var i = 0; i < n; i++) {
      var o = old[i];
      N.stars.push(o && o.W === W ? o : { W: W, x: rnd() * W, y: rnd() * H, s: 0.6 + rnd() * 1.2, a: 0.15 + rnd() * 0.4, per: 3 + rnd() * 4, ph: rnd() * 6.283, wake: 0, prox: 0 });
    }
    N.chain = []; N.last = null;
  }
  // 손가락·작은 창: 댄 자리의 별이 깨어난다(잇는 선은 없다)
  // 휴대폰(마우스 없음): 손가락을 대지 않는 동안은 PC 마우스처럼 빛 점이 스스로 하늘을 천천히 지나가며 별을 깨우고 선으로 잇는다
  // (가로 12~88%, 세로 20~80%, 약 18초 한 바퀴의 8자 길, 대표 11-14 "PC와 같은 효과를 모션그래픽으로")
  var touchOnly = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  window.addEventListener('pointerdown', function (e) { if (!D.on) N.touch = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  window.addEventListener('pointermove', function (e) { if (!D.on && (e.pointerType !== 'mouse' || e.buttons === 0)) N.touch = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });

  function nightFrame(t, dt) {
    var W = N.W, H = N.H, deck = D.on, tr = D.trans;
    // 보이는 때: 한 화면씩이면 첫 화면·소개·OUR VISION(첫 화면은 깨어난 별과 잇는 선만), OUR VISION → 문의로 넘어가는 동안.
    // 스크롤이면 소개·OUR VISION 구역이 화면에 있을 때
    var show, sr = null, vr = null;
    // 오시는 길(2-11)에서도 같은 값으로 돈다(사진 위에는 그리지 않는다). 오시는 길 → 문의로 넘어가는 동안도
    var lr = null;
    if (deck) show = D.cur === HERO || D.cur === STORY || D.cur === VISION || D.cur === LOCATION || !!(tr && tr.from === LOCATION && tr.to === END);
    else { sr = story.getBoundingClientRect(); vr = vision.getBoundingClientRect(); lr = locScene.getBoundingClientRect(); show = (sr.bottom > 0 && sr.top < H) || (vr.bottom > 0 && vr.top < H) || (lr.bottom > 0 && lr.top < H); }
    if (show !== N.showing) { N.showing = show; night.classList.toggle('show', show); }
    if (show) N.until = t + 1000;
    // 평소 별(깨지 않은 별)은 소개·OUR VISION에서만 보인다. 첫 화면에서는 그림 속에 별이 있어 그리지 않는다(0.9초에 오간다)
    var baseTo = !deck || D.cur === STORY || D.cur === VISION || D.cur === LOCATION ? 1 : 0;
    N.base = baseTo > N.base ? Math.min(baseTo, N.base + dt / 0.9) : Math.max(baseTo, N.base - dt / 0.9);
    if (!tr) N.allWake = 0;
    if (t > N.until) return;
    // 하늘 위치: 넘길 때 내용보다 느리게(화면 높이의 30%), 스크롤할 때도 30%
    var off;
    if (deck) {
      // 오시는 길 ↔ 문의는 빛이 번지며 넘어가므로 하늘을 옮기지 않는다(꼬리가 생기지 않게)
      if (tr && (tr.from === END || tr.to === END)) off = -LOCATION * 0.3 * H;
      else if (tr) { var u = clamp((t - tr.t0) / tr.dur, 0, 1); off = -(tr.from + (tr.to - tr.from) * ease(u)) * 0.3 * H; }
      else off = -D.cur * 0.3 * H;
    } else off = -window.pageYOffset * 0.3;
    var vel = dt > 0 ? (off - N.off) / dt : 0;
    N.off = off;
    N.drift += dt * W * 0.02 / 60;
    var tail = clamp(vel * 0.035, -22, 22);
    if (Math.abs(tail) < 1.5) tail = 0;
    // 깨우는 점: 마우스(한 화면씩), 처음 한 번 지나가는 점, 손가락
    var p = null, chainOn = false, M = D.mouse, idle = !M.at || t - M.at > 2500;
    if (deck) {
      if (N.sweep && t >= N.sweep.t0) {
        var su = (t - N.sweep.t0) / 1600;
        if (su > 1 || D.cur !== STORY) N.sweep = null;
        else { var e = easeOut(su * 0.9 + su * su * 0.1); p = { x: W * (0.1 + 0.8 * e), y: H * (0.86 - 0.7 * e) }; chainOn = true; }
      }
      // 첫 화면의 처음 한 번: 그림의 빛이 훑고 지나가는 자리를 따라 별도 깨어나고 이어진다
      if (!p && D.cur === HERO && !tr && HS.sweep && t >= HS.sweep) { p = { x: HS.x * W, y: HS.y * H }; chainOn = true; }
      if (!p && M.at) { p = { x: M.x, y: M.y }; chainOn = (D.cur === STORY || D.cur === HERO || D.cur === LOCATION) && !tr && !idle; }
    } else if (N.touch && t - N.touch.t < 1500) p = { x: N.touch.x, y: N.touch.y };
    else if (touchOnly && !reduce) { var wa = t / 18000 * 6.283; p = { x: W * (0.5 + 0.38 * Math.sin(wa)), y: H * (0.5 + 0.3 * Math.sin(wa * 2 + 0.7)) }; chainOn = true; }
    var R = Math.max(160, W * 0.13);

    var ctx = nx;
    ctx.setTransform(N.r, 0, 0, N.r, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // 사진 위에는 그리지 않는다. 스크롤할 때는 소개·OUR VISION 구역 안에만
    ctx.beginPath();
    if (deck) ctx.rect(0, 0, W, H);
    else { ctx.rect(sr.left, sr.top, sr.width, sr.height); ctx.rect(vr.left, vr.top, vr.width, vr.height); ctx.rect(lr.left, lr.top, lr.width, lr.height); }
    var pr = photo.getBoundingClientRect();
    // 한 화면씩일 때 사진은 소개 화면(또는 그리로 넘어가는 동안)에만 있다. 다른 화면에서도 사진 자리를 빼면 첫 화면 오른쪽에서 마우스를 따르던 별이 끊겼다(대표 11-12)
    var photoOn = !deck || D.cur === STORY || !!(tr && (tr.from === STORY || tr.to === STORY));
    if (photoOn && pr.bottom > 0 && pr.top < H && pr.width) ctx.rect(pr.left, pr.top, pr.width, pr.height);
    var or = locPhoto.getBoundingClientRect(), officeOn = !deck || D.cur === LOCATION || !!(tr && (tr.from === LOCATION || tr.to === LOCATION));
    if (officeOn && or.bottom > 0 && or.top < H && or.width) ctx.rect(or.left, or.top, or.width, or.height);
    ctx.clip('evenodd');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    var txt = [];
    textEls.forEach(function (el) { var b = el.getBoundingClientRect(); if (b.width && b.bottom > 0 && b.top < H) txt.push(b); });
    // 넘어가며 모두 깨어남(화면 3 → 4): 0.4초에 걸쳐 하늘의 모든 별이 깨어난다
    var all = N.allWake > 0 && t >= N.allWake ? clamp((t - N.allWake) / 400, 0, 1) : 0;
    var best = null, bestScore = 1e9, need = chainOn && (!N.lastP || Math.hypot(p.x - N.lastP.x, p.y - N.lastP.y) > 70);
    for (var i = 0; i < N.stars.length; i++) {
      var s = N.stars[i];
      var x = ((s.x - N.drift) % W + W) % W, y = ((s.y + off) % H + H) % H;
      s.sx = x; s.sy = y;
      var prox = 0;
      if (p) { var d = Math.hypot(x - p.x, y - p.y); if (d < R) prox = 1 - d / R; if (need && d < R * 0.55) { var sc = d / (0.5 + s.s); if (sc < bestScore) { bestScore = sc; best = s; } } }
      if (prox > 0) { s.wake = Math.min(1, s.wake + dt / 0.35); s.prox = prox; }
      else if (all > 0) { if (s.wake < all) { s.wake = all; s.prox = 0.6; } }
      else if (s.wake > 0) s.wake = Math.max(0, s.wake - dt / 1.4);
      var tw = 0.55 + 0.45 * Math.sin(t / 1000 * 6.283 / s.per + s.ph);
      var breath = idle && deck ? 0.72 + 0.28 * Math.sin(t / 1000 * 1.5 + s.ph) : 1;
      if (s.wake > 0.04 && txt.length) for (var b = 0; b < txt.length; b++) { var q = txt[b]; if (x > q.left - 4 && x < q.right + 4 && y > q.top - 4 && y < q.bottom + 4) { breath *= 0.6; break; } }
      var al = s.a * tw * (1 - s.wake) * N.base + s.wake * breath;
      if (al < 0.01) continue;
      ctx.globalAlpha = al;
      if (tail) { ctx.lineWidth = s.s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - tail); ctx.stroke(); }
      else ctx.fillRect(x - s.s / 2, y - s.s / 2, s.s, s.s);
      if (s.wake > 0.04) {
        // 솔잎 빛살 8개: 마우스에 가까울수록 길다(최대 14px)
        var L = 14 * s.wake * (0.35 + 0.65 * s.prox);
        ctx.globalAlpha = 0.85 * s.wake * breath;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (var q = 0; q < 8; q++) {
          var ang = q * Math.PI / 4 + s.ph, l = q % 2 ? L * 0.5 : L, r0 = s.s * 0.9;
          ctx.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); ctx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
        }
        ctx.stroke();
        ctx.globalAlpha = s.wake * breath;
        ctx.beginPath(); ctx.arc(x, y, s.s * 0.8 + 0.4, 0, 6.283); ctx.fill();
      }
    }
    // 잇기: 깨운 별을 지나온 순서대로 가는 선(1.25px, 60%)으로 잇는다(최대 6마디, 마디마다 1.2초에 사라진다)
    if (best && best !== N.last) {
      if (N.last && t - N.lastAt < 1200) N.chain.push({ a: N.last, b: best, t: t });
      N.last = best; N.lastAt = t; N.lastP = { x: p.x, y: p.y }; best.wake = 1;
    }
    if (!chainOn) N.lastP = null;
    N.chain = N.chain.filter(function (c) { return t - c.t < 1200; }).slice(-6);
    ctx.lineWidth = 1.25;
    N.chain.forEach(function (c) {
      if (Math.abs(c.a.sx - c.b.sx) > W / 2 || Math.abs(c.a.sy - c.b.sy) > H / 2) return;
      ctx.globalAlpha = 0.6 * (1 - (t - c.t) / 1200);
      ctx.beginPath(); ctx.moveTo(c.a.sx, c.a.sy); ctx.lineTo(c.b.sx, c.b.sy); ctx.stroke();
    });
    ctx.restore();
  }

  // ── 첫 화면 그림(2-2): 마우스 근처에서 별이 켜지고 소나무가 더 흔들리고 기와·문양에 빛이 스친다 ──
  var HS = { x: 0.5, y: 0.45, i: 0, px: 0, py: 0, sweep: 0, swept: false };
  // 홈에서 넘어왔으면 빛 자리·세기·그림 위치를 이어받고, 처음 한 번 훑는 빛은 건너뛴다. 마우스가 움직이고 있었으면 그 자리에 마우스가 있는 것으로 둔다
  if (window.__fromHome && window.__fromHome.W) {
    var FH = window.__fromHome, sx = window.innerWidth / FH.W, sy = window.innerHeight / FH.H;
    HS.x = FH.x; HS.y = FH.y; HS.i = FH.i; HS.px = FH.px; HS.py = FH.py; HS.swept = true;
    if (FH.live) { D.mouse.x = FH.mx * sx; D.mouse.y = FH.my * sy; D.mouse.at = performance.now(); }
    heroGL.style.transform = 'translate3d(' + HS.px.toFixed(2) + 'px,' + HS.py.toFixed(2) + 'px,0) scale(1.03)';
  } else if (window.__fromHome) HS.swept = true;
  function heroFrame(t, dt) {
    var W = window.innerWidth, H = window.innerHeight, M = D.mouse, live = M.at && t - M.at < 2500;
    var tx, ty, ti, k;
    // 처음 한 번 훑는 빛은 마우스가 없을 때만. 들어온 뒤 마우스를 움직이면 바로 그만두고 마우스를 따른다
    // (대표 11-12 "홈에서 회사소개로 가서 마우스를 움직이면 별이 따라오다가 갑자기 끊긴다": 0.6초 뒤 훑기가 시작되며 빛과 별이 마우스를 떠났다)
    if (HS.sweep && M.at > HS.armed) HS.sweep = 0;
    var su = HS.sweep ? (t - HS.sweep) / 1800 : -1;
    if (su >= 0 && su <= 1) { tx = -0.1 + 1.2 * ease(su); ty = 0.42; ti = 1; k = lag(dt, 0.05); }
    else {
      if (su > 1) HS.sweep = 0;
      if (live) { tx = M.x / W; ty = M.y / H; ti = 1; k = lag(dt, 0.18); }
      else { var a = t / 24000 * 6.283; tx = 0.5 + 0.3 * Math.cos(a); ty = 0.42 + 0.18 * Math.sin(a); ti = 0.3; k = lag(dt, 0.6); }
    }
    HS.x += (tx - HS.x) * k; HS.y += (ty - HS.y) * k; HS.i += (ti - HS.i) * lag(dt, 0.5);
    // 그림 전체가 마우스 반대쪽으로 최대 10px(0.8초 늦게)
    var mx = M.at ? M.x / W * 2 - 1 : 0, my = M.at ? M.y / H * 2 - 1 : 0;
    HS.px += (-mx * 10 - HS.px) * lag(dt, 0.8); HS.py += (-my * 10 - HS.py) * lag(dt, 0.8);
    heroGL.style.transform = 'translate3d(' + HS.px.toFixed(2) + 'px,' + HS.py.toFixed(2) + 'px,0) scale(1.03)';
  }
  // 휴대폰(마우스 없음): 홈 휴대폰과 같은 빛이 스스로 그림 위를 떠돈다(가로 20~80%, 세로 22~72%, 약 26초 8자 길, 세기 0.85, 반지름 가로 42%).
  // 홈과 같은 시각 공식이라 홈에서 넘어와도 빛 자리가 이어진다
  var PL = { x: 0, y: 0, i: 0, on: 0, last: 0 };
  function phoneLight() {
    var t = performance.now(), dt = Math.min(t - (PL.last || t), 100); PL.last = t;
    var a = t / 26000 * 6.283, tx = 0.5 + 0.3 * Math.sin(a), ty = 0.47 + 0.25 * Math.sin(a * 2 + 0.6);
    if (!PL.on) { PL.on = 1; PL.x = tx; PL.y = ty; }
    PL.x += (tx - PL.x) * lag(dt, 0.6); PL.y += (ty - PL.y) * lag(dt, 0.6); PL.i += (0.85 - PL.i) * lag(dt, 0.7);
    return [PL.x, PL.y, PL.i, 0.42];
  }
  function heroEnter() { if (!HS.swept) { HS.swept = true; HS.armed = performance.now() + 50; HS.sweep = HS.armed + 550; HS.i = 1; } }
  var glOn = false;
  function startGL() {
    if (glOn || reduce || !window.HomeMotion) return;
    glOn = true;
    // 한 화면씩 넘길 때는 첫 화면에 있는 동안, 스크롤 방식에서는 첫 화면이 보이는 동안 그린다. 창이 안 보이면 쉰다.
    // 마우스 반응은 한 화면씩 넘길 때만(스크롤 방식은 홈 휴대폰과 같이 마우스 값 없이)
    window.HomeMotion.start(heroGL,
      function () {
        if (document.hidden) return false;
        if (D.on) return D.cur === HERO || !!(D.trans && (D.trans.from === HERO || D.trans.to === HERO));
        var r = heroGL.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight;
      },
      function () { return D.on ? [HS.x, HS.y, HS.i, 0.18] : touchOnly ? phoneLight() : null; });
  }
  startGL();

  // ── 별자리가 살아 있게(2-5): 빛 점, 끌려오는 별, 여섯째 별, 퍼지는 빛 ──
  function skyFrame(K, t, dt) {
    var r = K.svg.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return;
    var sc = r.width / (K.pc ? 1100 : 350), M = D.mouse;
    var active = K.pc && D.on && D.cur === VISION && !D.trans;
    var mx = (M.x - r.left) / sc, my = (M.y - r.top) / sc;
    var inside = active && M.at && M.x > r.left - 40 && M.x < r.right + 40 && M.y > r.top - 40 && M.y < r.bottom + 40;
    var moved = false;
    // 끌려오는 별: 마우스에서 240px 안의 별이 마우스 쪽으로 최대 16px. 멀어지면 용수철처럼 조금 넘쳤다 돌아온다
    K.stars.forEach(function (s) {
      var gx = 0, gy = 0;
      if (inside) {
        var ddx = mx - s.x, ddy = my - s.y, d = Math.hypot(ddx, ddy) * sc;
        if (d < 240 && d > 0.5) { var amt = Math.min(16 * (1 - d / 240), d * 0.5) / sc; gx = ddx / (d / sc) * amt; gy = ddy / (d / sc) * amt; }
      }
      var ax = 120 * (gx - s.dx) - 12 * s.vx, ay = 120 * (gy - s.dy) - 12 * s.vy;
      s.vx += ax * dt; s.vy += ay * dt; s.dx += s.vx * dt; s.dy += s.vy * dt;
      if (Math.abs(s.dx) < 0.01 && Math.abs(s.vx) < 0.01 && !gx) { s.dx = 0; s.vx = 0; }
      if (Math.abs(s.dy) < 0.01 && Math.abs(s.vy) < 0.01 && !gy) { s.dy = 0; s.vy = 0; }
      if (s.dx || s.dy || s.moved) { s.g.setAttribute('transform', 'translate(' + s.dx.toFixed(2) + ' ' + s.dy.toFixed(2) + ')'); s.moved = !!(s.dx || s.dy); moved = true; }
      // 빛 점이 닿으면 빛살이 잠깐 커진다(1.08배, 0.3초)
      var pu = s.pulse > 0 ? (t - s.pulse) / 300 : -1, scl = pu >= 0 && pu <= 1 ? 1 + 0.08 * Math.sin(Math.PI * pu) : 1;
      if (pu > 1) s.pulse = -1;
      if (scl !== 1 || s.scl !== 1) { s.gp.setAttribute('transform', scl === 1 ? '' : 'translate(' + s.x + ' ' + s.y + ') scale(' + scl.toFixed(3) + ') translate(' + (-s.x) + ' ' + (-s.y) + ')'); s.scl = scl; }
    });
    if (moved) drawLinks(K);
    // 살아 있는 선: 빛 점이 한쪽 별에서 다른 쪽 별로 흐른다(선 하나 2.4초, 선마다 0.4초씩 엇갈림)
    K.links.forEach(function (l) {
      var A = starPos(K, K.stars[l.a]), B = starPos(K, K.stars[l.b]);
      if (K.live && !reduce) {
        var ph = ((t - K.liveAt) / 1000 - l.i * 0.4) / 2.4;
        if (ph < 0) { l.flow.style.opacity = '0'; }
        else {
          ph -= Math.floor(ph);
          if (ph < l.ph) K.stars[l.b].pulse = t;
          l.ph = ph;
          var fade = Math.pow(Math.sin(Math.PI * ph), 0.6);
          l.flow.setAttribute('transform', 'translate(' + (A.x + (B.x - A.x) * ph).toFixed(1) + ' ' + (A.y + (B.y - A.y) * ph).toFixed(1) + ')');
          l.flow.style.opacity = fade.toFixed(3);
        }
      }
      // 퍼지는 빛: 선을 따라 0.45초에 그어지고 0.6초에 사라진다
      if (l.g0 > 0) {
        var gu = (t - l.g0) / 450;
        if (gu < 0) l.glow.style.opacity = '0';
        else if (gu > 2.4) { l.glow.style.opacity = '0'; l.g0 = -1; }
        else {
          var len = Math.hypot(B.x - A.x, B.y - A.y), shown = clamp(gu, 0, 1);
          l.glow.setAttribute('d', 'M' + A.x.toFixed(1) + ' ' + A.y.toFixed(1) + ' L' + B.x.toFixed(1) + ' ' + B.y.toFixed(1));
          l.glow.style.strokeDasharray = len.toFixed(1) + ' ' + len.toFixed(1);
          l.glow.style.strokeDashoffset = ((l.gdir > 0 ? 1 : -1) * len * (1 - easeOut(shown))).toFixed(1);
          l.glow.style.opacity = (gu <= 1 ? 0.95 : 0.95 * (1 - (gu - 1) / 1.4)).toFixed(3);
        }
      }
    });
    if (!K.six) return;
    // 여섯째 별: 마우스 자리에 작은 솔잎 별(지름 22px)이 0.1초 늦게 따라오고, 가장 가까운 두 별과 이어진다
    var X = K.six;
    if (inside && X.a === 0) { X.x = mx; X.y = my; }
    X.x += (mx - X.x) * lag(dt, 0.1); X.y += (my - X.y) * lag(dt, 0.1);
    X.a = inside ? Math.min(1, X.a + dt / 0.25) : Math.max(0, X.a - dt / 0.4);
    X.g.style.opacity = X.a.toFixed(3);
    if (X.a <= 0) { X.slots.forEach(function (sl) { sl.el.style.opacity = '0'; sl.to = -1; }); return; }
    var size = 22 / sc / 24;
    X.g.setAttribute('transform', 'translate(' + X.x.toFixed(1) + ' ' + X.y.toFixed(1) + ') scale(' + size.toFixed(3) + ')');
    var order = K.stars.map(function (s, i) { var p = starPos(K, s); return { i: i, d: Math.hypot(p.x - X.x, p.y - X.y) }; }).sort(function (a, b) { return a.d - b.d; });
    X.slots.forEach(function (sl, j) {
      var want = order[j].i;
      if (sl.to === -1) { sl.to = want; sl.from = want; sl.at = t - 1000; }
      else if (want !== sl.to && !(X.slots[1 - j].to === want)) { sl.from = sl.to; sl.to = want; sl.at = t; }
      var u = clamp((t - sl.at) / 250, 0, 1), P = starPos(K, K.stars[sl.to]), Q = starPos(K, K.stars[sl.from]), e = easeOut(u);
      sl.el.setAttribute('x1', X.x.toFixed(1)); sl.el.setAttribute('y1', X.y.toFixed(1));
      sl.el.setAttribute('x2', (Q.x + (P.x - Q.x) * e).toFixed(1)); sl.el.setAttribute('y2', (Q.y + (P.y - Q.y) * e).toFixed(1));
      sl.el.style.opacity = X.a.toFixed(3);
    });
  }
  // 넘김의 시작점: 여섯째 별이 보이면 그 자리, 아니면 가운데 Entertainment 별
  function burstPoint() {
    var K = PC, r = K.svg.getBoundingClientRect(), sc = r.width / 1100;
    if (K.six && K.six.a > 0.5) return { x: r.left + K.six.x * sc, y: r.top + K.six.y * sc };
    var s = K.stars[2];
    return { x: r.left + (s.x + s.dx) * sc, y: r.top + (s.y + s.dy) * sc };
  }

  // ── 화면 2 → 3: 작은 별 다섯 개가 날아간다(2-4). 거꾸로 돌아갈 때는 작아지며 낱말 위로 ──
  var fly = document.createElement('div');
  fly.className = 'fly'; fly.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fly);
  var flyStars = keys.map(function () { var e = document.createElement('span'); e.className = 'fly-star pine'; e.innerHTML = pine(1.4); fly.appendChild(e); return e; });
  var flyAnims = [];
  function stopFly() { flyAnims.forEach(function (a) { if (a) a.cancel(); }); flyAnims = []; clearT('fly'); }
  function sparkSize(el) { return (el.getBoundingClientRect().width || 16) / 40; }
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function flyPath(a, b, s0, s1, bend) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    var cx = mx - dy / len * len * bend, cy = my + dx / len * len * bend, kf = [];
    for (var i = 0; i <= 12; i++) {
      var u = ease(i / 12), x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * cx + u * u * b.x, y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * cy + u * u * b.y;
      kf.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (s0 + (s1 - s0) * u + 0.45 * Math.sin(Math.PI * u)).toFixed(3) + ') rotate(' + (u * 140).toFixed(0) + 'deg)', opacity: 1 });
    }
    return kf;
  }
  function starTargets() {
    var K = PC, r = K.svg.getBoundingClientRect(), sc = r.width / 1100;
    return { sc: sc, pts: K.stars.map(function (s) { return { x: r.left + s.x * sc, y: r.top + s.y * sc }; }) };
  }
  function flyForward() {
    stopFly();
    var T = starTargets(), from = sparks.map(center), arrive = [], big = 30 * T.sc / 40, small = sparks.map(sparkSize);
    lead.classList.add('flown');
    flyStars.forEach(function (e, i) {
      var a = anim(e, flyPath(from[i], T.pts[i], small[i], big, 0.18), { duration: 900, delay: i * 60, easing: 'linear', fill: 'both' });
      var f = anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: 900 + i * 60, fill: 'forwards', composite: 'replace' });
      flyAnims.push(a, f);
      arrive.push(900 + i * 60);
    });
    later('fly', stopFly, 900 + 4 * 60 + 400);
    lightFlown(arrive);
  }
  function flyBack(toScene) {
    stopFly();
    var T = starTargets(), big = 30 * T.sc / 40;
    // 2판 화면의 낱말 자리(넘어가기 전 제자리에서 잰다)
    var dest = sparks.map(center), small = sparks.map(sparkSize);
    unlight();
    lead.classList.add('flown');
    flyStars.forEach(function (e, i) {
      var a = anim(e, flyPath(T.pts[i], dest[i], big, small[i], -0.18), { duration: 900, delay: i * 60, easing: 'linear', fill: 'both' });
      var f = anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 900 + i * 60, fill: 'forwards' });
      flyAnims.push(a, f);
    });
    later('fly', function () { lead.classList.remove('flown'); }, 900 + 4 * 60);
    later('fly', stopFly, 900 + 4 * 60 + 300);
  }

  // ── 화면 4 → 5: 빛이 번져 흰 화면이 된다(2-6을 오시는 길로 옮김, 2-11) ──
  // 위치 별이 먼저, 이어서 사옥의 조명 띠 자리 세 곳(1층 간판, 2층 띠, 3층 띠)에서 0.07초 간격.
  // 별 자리마다 가장자리가 부드러운 둥근 흰 빛(번짐 폭은 반지름의 35%)이 처음 0.25초는 60px까지 천천히, 그 뒤 빠르게 커져
  // 서로 합쳐지며 흰 면(문의 화면)이 된다. 모두 1.1초. 되돌아갈 때는 같은 움직임을 거꾸로 돌린다.
  // 문의 화면에 둥근 가림(mask) 여섯 겹을 씌우고, 반지름은 등록한 CSS 값(--glow0~5)을 움직여 바꾼다. 못 쓰는 브라우저는 공통 넘김(아래에서 덮기)
  var GLOWS = 6, glowOK = false;
  try {
    var gm = 'radial-gradient(circle 10px at 5px 5px, #000 5px, transparent 10px)';
    if (window.CSS && CSS.registerProperty && (CSS.supports('mask-image', gm) || CSS.supports('-webkit-mask-image', gm))) {
      for (var gi = 0; gi < GLOWS; gi++) CSS.registerProperty({ name: '--glow' + gi, syntax: '<length>', inherits: false, initialValue: '0px' });
      glowOK = true;
    }
  } catch (e) { glowOK = false; }
  // 사진 안 조명 자리(가로, 세로 비율): 1층 간판, 2층 띠, 3층 띠
  var BANDS = [[0.63, 0.61], [0.6, 0.4], [0.62, 0.195]];
  function glowSources() {
    var s = locStar.getBoundingClientRect(), r = locPic.getBoundingClientRect();
    return [{ x: s.left + s.width / 2, y: s.top + s.height / 2 }].concat(BANDS.map(function (b) { return { x: r.left + r.width * b[0], y: r.top + r.height * b[1] }; }));
  }
  function clearGlow() { endScene.style.webkitMaskImage = ''; endScene.style.maskImage = ''; clearT('glow'); }
  // 되돌아갈 때 빛이 줄어들기 시작하는 크기(012 대표 지적): 처음 크기(혼자서 화면을 다 덮는 크기)에서 거꾸로 돌리면
  // 여섯 빛이 겹쳐 화면을 덮고도 남는 동안 화면이 새하얗게 멈춰 있다가 어두워져 "번쩍"으로 보였다.
  // 그래서 여섯 빛이 함께 화면을 막 다 덮는 배율(화면 위 13×9 점이 모두 어느 빛의 안쪽 65%에 드는 가장 작은 값)부터 줄인다.
  function coverScale(pts, Rs, W, H) {
    var lo = 0, hi = 1;
    function covers(k) {
      for (var gx = 0; gx <= 12; gx++) for (var gy = 0; gy <= 8; gy++) {
        var x = W * gx / 12, y = H * gy / 8, ok = false;
        for (var i = 0; i < pts.length && !ok; i++) ok = Math.hypot(x - pts[i].x, y - pts[i].y) <= 0.65 * k * Rs[i];
        if (!ok) return false;
      }
      return true;
    }
    for (var it = 0; it < 14; it++) { var mid = (lo + hi) / 2; if (covers(mid)) hi = mid; else lo = mid; }
    return hi;
  }
  function glow(el, back) {
    clearGlow();
    var W = window.innerWidth, H = window.innerHeight, pts = glowSources(), masks = [], anims = [];
    var Rs = pts.map(function (p) { return Math.max(Math.hypot(p.x, p.y), Math.hypot(W - p.x, p.y), Math.hypot(p.x, H - p.y), Math.hypot(W - p.x, H - p.y)) / 0.65 + 4; });
    var k0 = back ? coverScale(pts, Rs, W, H) : 1;
    pts.forEach(function (p, i) {
      var R = Math.max(64, Rs[i] * k0), delay = i * 70, dur = 1100 - delay, v = 'var(--glow' + i + ')', n = '--glow' + i, kf = [{}, {}, {}];
      masks.push('radial-gradient(circle ' + v + ' at ' + p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px, #000 calc(' + v + ' * 0.65), transparent ' + v + ')');
      kf[0][n] = '0px'; kf[0].easing = 'cubic-bezier(0.3, 0, 0.6, 1)';
      kf[1][n] = '60px'; kf[1].offset = 250 / dur; kf[1].easing = 'cubic-bezier(0.55, 0, 0.75, 1)';
      kf[2][n] = R.toFixed(0) + 'px';
      anims.push(anim(el, kf, back ? { duration: dur, direction: 'reverse', fill: 'both' } : { duration: dur, delay: delay, fill: 'both' }));
    });
    // 되돌아갈 때: 문의 문장·버튼이 0.25초에 사라진다(줄어드는 빛 속에 글 조각이 보이지 않게).
    // 검은 바닥글은 지우지 않는다. 지우면 그 자리가 흰 바탕으로 바뀌어 번쩍였다(012 대표 지적). 바닥글은 빛이 줄며 같이 가려진다
    if (back) Array.prototype.forEach.call(el.children, function (c) { if (!c.matches('.site-footer')) anims.push(anim(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out', fill: 'both' })); });
    var m = masks.join(', ');
    el.style.webkitMaskImage = m; el.style.maskImage = m;
    el.style.zIndex = '3';
    // 다 덮은 뒤 가림을 걷는다(되돌아갈 때는 화면이 바뀐 뒤 reset에서 걷는다)
    if (!back) later('glow', function () { el.style.webkitMaskImage = ''; el.style.maskImage = ''; }, 1110);
    return anims;
  }

  // ── 화면 4 오시는 길(2-11): 별 하나가 내려앉아 회사 자리가 된다 ──
  locStar.innerHTML = pine(1.2);
  var LOC = { px: 0, py: 0, near: false, la: 0, flowLanded: false, copyAt: 0 };
  // 사옥 불: 아래층부터 0.28초 간격으로 켜진다(켜질 때 0.12초 동안 조금 더 밝았다가 내려앉는다). 다 켜지면 숨 쉬기
  var LIT_ON = [{ opacity: 0, filter: 'brightness(1)' }, { opacity: 1, filter: 'brightness(1.35)', offset: 0.68 }, { opacity: 1, filter: 'brightness(1)' }];
  function lightsOff() {
    clearT('loc');
    locPhoto.classList.remove('breathe');
    lits.forEach(function (e) { e.getAnimations().forEach(function (a) { a.cancel(); }); e.style.opacity = '0'; });
  }
  function lightsOn(instant, delay) {
    if (instant) { lits.forEach(function (e) { e.style.opacity = '1'; }); locPhoto.classList.add('breathe'); return; }
    lits.forEach(function (e, i) {
      later('loc', function () { e.style.opacity = '1'; anim(e, LIT_ON, { duration: 380, easing: 'ease-out' }); }, delay + i * 280);
    });
    later('loc', function () { locPhoto.classList.add('breathe'); }, delay + 3 * 280 + 420);
  }
  // 내려앉는 순간: 위치 별이 1.6배로 커졌다 제 크기로, 그 자리에서 둥근 빛이 지도 자리 가로의 60%까지 한 번 퍼진다(0.5초)
  function land(big) {
    var s = big || 1.6;
    anim(locStar, [{ transform: 'scale(1)' }, { transform: 'scale(' + s + ')', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    var w = locMap.clientWidth * 0.6 / 100;
    anim(locGlow, [{ transform: 'scale(0.05)', opacity: 0.95 }, { transform: 'scale(' + (w * 0.7).toFixed(2) + ')', opacity: 0.6, offset: 0.55 }, { transform: 'scale(' + w.toFixed(2) + ')', opacity: 0 }], { duration: 500, easing: 'ease-out' });
  }
  // 한 번 반짝(교통편 줄에 올릴 때)
  function twinkle() { anim(locStar, [{ transform: 'scale(1) rotate(0deg)' }, { transform: 'scale(1.35) rotate(20deg)', offset: 0.4 }, { transform: 'scale(1) rotate(0deg)' }], { duration: 450, easing: 'ease-out' }); }
  // 다른 화면에서 건너뛰어 왔을 때·처음 열었을 때: 위치 별이 지도 자리 위에서 내려앉고 불이 켜진다
  function locIntro(delay) {
    locMap.classList.remove('wait');
    var h = locMap.clientHeight * 0.55;
    anim(locStar, [{ transform: 'translateY(' + (-h).toFixed(0) + 'px) scale(0.7)', opacity: 0 }, { transform: 'translateY(' + (-h * 0.75).toFixed(0) + 'px) scale(0.85)', opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: delay, easing: 'cubic-bezier(0.5, 0, 0.85, 0.45)', fill: 'backwards' });
    later('loc', function () { land(); }, delay + 700);
    lightsOn(false, delay + 900);
    later('loc', function () { mapArrive(false); }, delay + 700);
  }
  function locReset() {
    lightsOff();
    locMap.classList.remove('wait', 'near');
    locStar.getAnimations().forEach(function (a) { a.cancel(); });
    locGlow.getAnimations().forEach(function (a) { a.cancel(); });
    LOC.near = false; LOC.la = 0; locLine.style.opacity = '0';
    transit.classList.remove('pick');
    $$('li', transit).forEach(function (li) { li.classList.remove('hot'); });
    mapLeave();
  }

  // 화면 3 ↔ 4: 별 하나가 휘어진 길로 내려온다(0.9초, 처음은 천천히 뒤는 빠르게). 지나온 길에 가는 선(1.25px, 60%)이 남았다가 0.6초에 사라진다.
  // 되돌아갈 때는 위치 별이 떠올라 별자리의 제자리(Entertainment)로 간다. 별은 화면마다 그리며 옮긴다(선이 별을 정확히 따라오게)
  var dropEl = document.createElement('span');
  dropEl.className = 'fly-star pine'; dropEl.innerHTML = pine(1.4);
  fly.appendChild(dropEl);
  var trailSvg = document.createElementNS(ns, 'svg'), trail = document.createElementNS(ns, 'polyline');
  trailSvg.setAttribute('class', 'trail'); trailSvg.appendChild(trail); fly.appendChild(trailSvg);
  var DROP = null;
  function centerOf(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  // 길은 위로 솟았다가 내려오는 곡선이다(위치 별이 Entertainment 별보다 위에 있어 곧장 가면 올라가는 것으로 보였다). 꼭짓점은 두 별 중 높은 쪽보다 창 높이의 30% 위
  function dropGo(a, b, back, s0, s1) {
    var top = Math.max(60, Math.min(a.y, b.y) - Math.max(140, window.innerHeight * 0.3));
    DROP = { a: a, b: b, c: { x: a.x + (b.x - a.x) * (back ? 0.65 : 0.35), y: top }, t0: performance.now(), dur: 900, back: back, s0: s0, s1: s1, pts: [], landAt: 0 };
    trail.setAttribute('points', ''); trailSvg.style.opacity = '0.6';
    dropEl.style.opacity = '1';
  }
  function dropStop() { DROP = null; dropEl.style.opacity = '0'; trail.setAttribute('points', ''); }
  function dropFrame(t) {
    var P = DROP;
    if (!P) return;
    var u = clamp((t - P.t0) / P.dur, 0, 1);
    if (!P.landAt) {
      var e = P.back ? 1 - Math.pow(1 - u, 2.4) : 0.1 * u + 0.9 * Math.pow(u, 2.6);
      var x = (1 - e) * (1 - e) * P.a.x + 2 * (1 - e) * e * P.c.x + e * e * P.b.x, y = (1 - e) * (1 - e) * P.a.y + 2 * (1 - e) * e * P.c.y + e * e * P.b.y;
      // 떨어져 나올 때 빛나며 커졌다가(1.6배) 내려앉으며 위치 별 크기가 된다
      var sc = P.s0 + (P.s1 - P.s0) * e + P.s0 * 0.6 * Math.sin(Math.PI * Math.min(1, e * 1.6));
      dropEl.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ') rotate(' + (e * 160).toFixed(0) + 'deg)';
      P.pts.push(x.toFixed(1) + ',' + y.toFixed(1));
      trail.setAttribute('points', P.pts.join(' '));
      if (u >= 1) {
        P.landAt = t; dropEl.style.opacity = '0';
        if (!P.back) { locMap.classList.remove('wait'); land(); lightsOn(false, 200); mapArrive(false); }
        else if (PC) PC.stars[2].g.classList.add('on');
      }
    } else {
      var f = (t - P.landAt) / 600;
      trailSvg.style.opacity = (0.6 * (1 - clamp(f, 0, 1))).toFixed(3);
      if (f >= 1) dropStop();
    }
  }
  function visionStar() {
    var K = PC, r = K.svg.getBoundingClientRect(), sc = r.width / 1100, s = K.stars[2];
    return { x: r.left + s.x * sc, y: r.top + s.y * sc, sc: sc };
  }

  // 마우스: 사진은 1.08배로 두고 마우스 반대쪽으로 가로·세로 3%까지(0.3초 늦게). 지도 자리 안이면 위치 별 빛살이 자라고, 240px 안이면 별과 마우스 사이에 가는 선
  function locFrame(t, dt) {
    var tr = D.trans, on = D.cur === LOCATION || !!(tr && (tr.from === LOCATION || tr.to === LOCATION));
    if (!on) return;
    var M = D.mouse, W = window.innerWidth, H = window.innerHeight;
    var mx = M.at ? clamp(M.x / W * 2 - 1, -1, 1) : 0, my = M.at ? clamp(M.y / H * 2 - 1, -1, 1) : 0, k = lag(dt, 0.3);
    LOC.px += (-mx * 3 - LOC.px) * k; LOC.py += (-my * 3 - LOC.py) * k;
    locPic.style.transform = 'translate(' + LOC.px.toFixed(3) + '%,' + LOC.py.toFixed(3) + '%) scale(1.08)';
    var r = locMap.getBoundingClientRect(), active = D.cur === LOCATION && !tr && !LB.open;
    var inside = active && M.at && M.x >= r.left && M.x <= r.right && M.y >= r.top && M.y <= r.bottom;
    if (inside !== LOC.near) { LOC.near = inside; locMap.classList.toggle('near', inside); }
    var sx = r.width * 0.5, sy = r.height * 0.48, qx = M.x - r.left, qy = M.y - r.top, d = inside ? Math.hypot(qx - sx, qy - sy) : 1e9;
    var want = d < 240 ? 0.55 * clamp((240 - d) / 60, 0, 1) : 0;
    LOC.la += (want - LOC.la) * lag(dt, 0.12);
    if (LOC.la > 0.01) {
      // 선은 별 가장자리에서 시작한다
      var ux = d > 0.5 ? (qx - sx) / d : 0, uy = d > 0.5 ? (qy - sy) / d : 0, r0 = 14 * D.k;
      locLine.setAttribute('x1', (sx + ux * r0).toFixed(1)); locLine.setAttribute('y1', (sy + uy * r0).toFixed(1));
      locLine.setAttribute('x2', qx.toFixed(1)); locLine.setAttribute('y2', qy.toFixed(1));
      locLine.style.opacity = d > r0 ? LOC.la.toFixed(3) : '0';
    } else if (locLine.style.opacity !== '0') locLine.style.opacity = '0';
  }
  // 교통편 줄에 올리면 그 줄만 100%, 다른 줄은 55%, 위치 별이 한 번 반짝
  function liIdx(li) { return $$('li', transit).indexOf(li); }
  transit.addEventListener('pointerdown', function (e) { LOC.lastPtr = e.pointerType; });
  $$('li', transit).forEach(function (li) {
    li.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      rowHot(liIdx(li));
      if (!reduce) twinkle();
      autoStop(true); routesOff(true);
      routeShow(liIdx(li));
    });
    li.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      li.classList.remove('hot'); transit.classList.remove('pick'); routesOff();
      if (NMAP.arrived && !reduce) { NMAP.hold = false; autoStep(1 - liIdx(li), 1500); }
    });
    // 손가락: 누르면 그 줄의 길을 그리고, 다시 누르면 지운다
    li.addEventListener('click', function () {
      if (LOC.lastPtr === 'mouse') return;
      var i = liIdx(li), was = NMAP.on === i && NMAP.hold;
      autoStop(true);
      $$('li', transit).forEach(function (x) { x.classList.remove('hot'); });
      if (was) { transit.classList.remove('pick'); routesOff(); return; }
      transit.classList.add('pick'); li.classList.add('hot');
      if (NMAP.on === i) return; // 자동으로 이미 그려진 길이면 그대로 둔다
      routesOff(true); routeShow(i);
    });
  });
  // 주소 복사: 복사하고 버튼 글이 1.5초 동안 "복사했습니다", 위치 별이 한 번 크게 반짝
  var copyLabel = copyBtn.textContent;
  function copyDone() {
    copyBtn.style.minWidth = copyBtn.offsetWidth + 'px';
    copyBtn.textContent = '복사했습니다';
    LOC.copyAt = performance.now();
    if (!reduce) land(2.2);
    setTimeout(function () { if (performance.now() - LOC.copyAt >= 1450) { copyBtn.textContent = copyLabel; copyBtn.style.minWidth = ''; } }, 1500);
  }
  function copyOld(text) {
    var ta = document.createElement('textarea'), ok = false;
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); copyBtn.focus({ preventScroll: true });
    return ok;
  }
  copyBtn.addEventListener('click', function () {
    var text = $('.loc-addr').textContent.trim();
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(copyDone, function () { if (copyOld(text)) copyDone(); });
    else if (copyOld(text)) copyDone();
  });

  // ── 네이버 지도(설계 2-11, 대표 11-21 "설계대로 길 그리기까지 한 번에") ──
  // 위치 별이 내려앉으면 지도가 서울 전체에서 사옥 앞으로 날아든다(1.6초). 교통편 줄에 올리면(손가락은 누르면) 그 출구·정류장에서 사옥까지 걷는 길이 별자리 선처럼 그려진다.
  // 키(Client ID)는 화면에 공개되는 값이다. 네이버 클라우드에 등록한 주소(임시 주소·실제 도메인)에서만 지도가 뜨고, 안 뜨면 빈 지도 자리가 그대로 남는다
  var NMAP = {
    key: '33o8xqtv9l',
    office: [37.5047355, 127.0384212], // 봉은사로34길 57 = 역삼동 664-7(네이버 지도 주소 검색, 11-21)
    // 걷는 길: OpenStreetMap 도보 길찾기를 꺾이는 점만 남겼다(11-21). [위도, 경도], 첫 점이 출구·정류장, 끝 점이 사옥. 순서는 교통편 줄 순서(지하철, 버스)
    routes: [
      [{ name: '역삼역 7번 출구', pts: [[37.501106, 127.036979], [37.503517, 127.035842], [37.50413, 127.037811], [37.5047355, 127.0384212]] },
       { name: '언주역 6번 출구', pts: [[37.506616, 127.034412], [37.506178, 127.034612], [37.506384, 127.035301], [37.506212, 127.035385], [37.506757, 127.03721], [37.506221, 127.037722], [37.5047355, 127.0384212]] }],
      [{ name: 'KT강남지사', pts: [[37.504797, 127.041628], [37.505253, 127.041456], [37.505412, 127.040566], [37.5047355, 127.0384212]] },
       { name: '언주역6번출구.차병원', pts: [[37.505989, 127.034627], [37.504779, 127.035235], [37.505708, 127.037949], [37.5047355, 127.0384212]] }]
    ],
    FAR: 11, hold: false, asked: false, ready: false, arrived: false, z: 15, on: -1, g: null, map: null, texts: []
  };
  function mpp(z) { return 156543.03392 * Math.cos(NMAP.office[0] * Math.PI / 180) / Math.pow(2, z); }
  // 지도 가운데를 사옥보다 조금 남쪽에 두어, 사옥이 위치 별 자리(지도 자리 세로 48%)에 오게 한다
  function mapCenter(z) { return new naver.maps.LatLng(NMAP.office[0] - 0.02 * locMap.clientHeight * mpp(z) / 111320, NMAP.office[1]); }
  // 길 네 개가 모두 들어오는 가장 가까운 확대(옆은 이름 글자 자리 70px, 위아래 22px을 남긴다)
  function fitZoom() {
    var w = locMap.clientWidth, h = locMap.clientHeight, o = NMAP.office, c = Math.cos(o[0] * Math.PI / 180), need = 1e-6;
    NMAP.routes.forEach(function (g) { g.forEach(function (r) { r.pts.forEach(function (p) {
      var dx = Math.abs(p[1] - o[1]) * 111320 * c, dy = (o[0] - p[0]) * 111320;
      need = Math.max(need, dx / Math.max(40, w * 0.5 - 70), dy >= 0 ? dy / Math.max(40, h * 0.52 - 22) : -dy / Math.max(40, h * 0.48 - 22));
    }); }); });
    return clamp(Math.floor(Math.log(156543.03392 * c / need) / Math.LN2), 12, 17);
  }
  function mapGone() { NMAP.ready = false; locMap.classList.remove('live'); var s = $('.loc-slot'); if (s) s.innerHTML = ''; }
  function mapLoad() {
    return; // 포트폴리오 사본: 네이버 지도를 부르지 않는다(손님 요금)
    NMAP.asked = true;
    window.navermap_authFailure = mapGone; // 키·주소 등록이 안 맞으면 네이버가 부른다
    var s = document.createElement('script');
    // 네이버 지도 v3 불러오기 파일은 callback 이름을 읽지 않는다(3.10.5 확인) → 다 받으면 바로 그린다
    s.src = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + NMAP.key;
    s.async = true; s.onload = mapInit; s.onerror = mapGone;
    document.head.appendChild(s);
  }
  function mapInit() {
    var N = window.naver && naver.maps;
    if (!N) return;
    NMAP.map = new N.Map($('.loc-slot'), {
      center: mapCenter(NMAP.FAR), zoom: NMAP.FAR,
      draggable: false, pinchZoom: false, scrollWheel: false, keyboardShortcuts: false, disableKineticPan: true,
      disableDoubleClickZoom: true, disableDoubleTapZoom: true, disableTwoFingerTapZoom: true,
      mapTypeControl: false, zoomControl: false, scaleControl: false, mapDataControl: true,
      logoControlOptions: { position: N.Position.BOTTOM_RIGHT }
    });
    N.Event.once(NMAP.map, 'init', function () {
      NMAP.ready = true;
      locMap.classList.add('live');
      if (NMAP.arrived) mapArrive(true);
    });
  }
  // 내려앉을 때: 서울 전체에서 사옥 앞으로 날아든다. instant면 바로 그 자리(문의에서 돌아올 때·지도가 늦게 왔을 때)
  function mapArrive(instant) {
    NMAP.arrived = true;
    locMap.classList.add('arrived');
    if (!NMAP.hold) autoStep(0, instant ? 700 : 1900);
    if (!NMAP.ready) return;
    var m = NMAP.map;
    NMAP.z = fitZoom();
    if (instant || reduce) { m.setZoom(NMAP.z, false); m.setCenter(mapCenter(NMAP.z)); return; }
    m.setZoom(NMAP.FAR, false); m.setCenter(mapCenter(NMAP.FAR));
    m.morph(mapCenter(NMAP.z), NMAP.z, { duration: 1600, easing: 'easeOutCubic' });
  }
  function mapLeave() {
    NMAP.arrived = false;
    locMap.classList.remove('arrived');
    autoStop(false); NMAP.hold = false; rowHot(-1);
    routesOff(true);
    if (NMAP.ready) { if (NMAP.map.stop) NMAP.map.stop(); NMAP.map.setZoom(NMAP.FAR, false); NMAP.map.setCenter(mapCenter(NMAP.FAR)); }
  }
  // 걷는 길 그리기: 출구·정류장에서 사옥 쪽으로 선이 0.8초에 그어지고, 선이 지나가는 꺾이는 점마다 작은 별이 켜진다. 두 길은 0.15초 차이로
  function routeShow(i) {
    if (!NMAP.ready || !NMAP.arrived || NMAP.on === i) return;
    routesOff(true);
    NMAP.on = i;
    var proj = NMAP.map.getProjection(), N = naver.maps, svg = $('.loc-fx svg'), w = locMap.clientWidth;
    var g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'loc-route');
    NMAP.routes[i].forEach(function (rt, j) {
      var xy = rt.pts.map(function (p) { var o = proj.fromCoordToOffset(new N.LatLng(p[0], p[1])); return [o.x, o.y]; });
      var seg = [0], len = 0;
      for (var k = 1; k < xy.length; k++) { len += Math.hypot(xy[k][0] - xy[k - 1][0], xy[k][1] - xy[k - 1][1]); seg.push(len); }
      var line = document.createElementNS(ns, 'polyline');
      line.setAttribute('points', xy.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '));
      line.style.strokeDasharray = len.toFixed(1); line.style.strokeDashoffset = len.toFixed(1);
      g.appendChild(line);
      var d0 = j * 150, dur = reduce ? 0 : 800;
      if (dur) anim(line, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, delay: d0, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' });
      else line.style.strokeDashoffset = '0';
      // 꺾이는 점의 별(끝 점은 사옥 = 위치 별이라 그리지 않는다). 첫 점(출구·정류장)은 조금 크게 빛난다
      xy.slice(0, -1).forEach(function (q, k) {
        var c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1)); c.setAttribute('r', k ? '1.8' : '3.2');
        if (!k) c.setAttribute('class', 'r-start');
        g.appendChild(c);
        if (dur) anim(c, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1.6)', offset: 0.5 }, { opacity: 1, transform: 'scale(1)' }], { duration: 360, delay: d0 + dur * (len ? seg[k] / len : 0), fill: 'backwards' });
      });
      // 출구·정류장 이름: 지도 바깥쪽으로 붙인다
      var tx = document.createElementNS(ns, 'text'), left = xy[0][0] < w * 0.5;
      tx.textContent = rt.name;
      tx.setAttribute('x', (xy[0][0] + (left ? -8 : 8)).toFixed(1)); tx.setAttribute('y', (xy[0][1] + 4).toFixed(1));
      tx.setAttribute('text-anchor', left ? 'end' : 'start');
      g.appendChild(tx);
      NMAP.texts.push({ el: tx, x: xy[0][0], left: left });
      if (dur) anim(tx, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: d0 + 120, fill: 'backwards' });
    });
    // 끝에 닿으면 위치 별이 한 번 반짝
    later('route', function () { if (NMAP.on === i) twinkle(); }, reduce ? 0 : 950);
    svg.appendChild(g);
    NMAP.g = g;
    // 이름이 지도 자리 밖으로 나가면(좁은 휴대폰) 점의 반대쪽으로 옮긴다
    NMAP.texts.forEach(function (o) {
      var wd = o.el.getComputedTextLength ? o.el.getComputedTextLength() : 0;
      if (o.left && o.x - 8 - wd < 4) { o.el.setAttribute('x', (o.x + 8).toFixed(1)); o.el.setAttribute('text-anchor', 'start'); }
      else if (!o.left && o.x + 8 + wd > w - 4) { o.el.setAttribute('x', (o.x - 8).toFixed(1)); o.el.setAttribute('text-anchor', 'end'); }
    });
    NMAP.texts = [];
  }
  // 사람들이 줄에 올려 봐야 길이 나오는 줄 모르므로(대표 11-21), 지도가 날아든 뒤 두 길(지하철·버스)을 그 줄을 밝히며 번갈아 저절로 그린다.
  // 한 길 3.6초, 지우고 0.6초 뒤 다음 길. 마우스를 줄에 올리면 그 줄로 바뀌고 떠나면 1.5초 뒤 다시, 손가락으로 한 번 누르면 그 뒤로는 손으로만. 움직임 줄이기면 지하철 길만 멈춰 보인다
  function rowHot(i) {
    $$('li', transit).forEach(function (x, k) { x.classList.toggle('hot', k === i); });
    transit.classList.toggle('pick', i >= 0);
  }
  function autoStep(i, wait) {
    clearT('auto');
    later('auto', function () {
      if (!NMAP.arrived || NMAP.hold) return;
      if (!NMAP.ready) { autoStep(i, 800); return; }
      rowHot(i); routesOff(true); routeShow(i);
      if (reduce) return;
      later('auto', function () {
        if (NMAP.hold) return;
        rowHot(-1); routesOff();
        autoStep(1 - i, 600);
      }, 3600);
    }, wait);
  }
  function autoStop(byHand) {
    clearT('auto');
    if (byHand) NMAP.hold = true;
  }
  function routesOff(instant) {
    clearT('route');
    NMAP.on = -1;
    var g = NMAP.g;
    NMAP.g = null;
    if (!g) return;
    if (instant || reduce) { g.remove(); return; }
    var a = anim(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    if (a) a.onfinish = function () { g.remove(); }; else g.remove();
  }
  window.addEventListener('resize', function () { if (NMAP.ready && NMAP.arrived) { routesOff(true); mapArrive(true); } });
  // 지도는 오시는 길 가까이 왔을 때만 받는다(돈 나갈 구멍 막기, 대표 11-21): 네이버 지도는 지도를 한 번 띄울 때마다 1건이 세어지고 무료 이용량을 넘으면 청구된다.
  // PC는 OUR VISION(오시는 길 두 화면 앞)에 들어서거나 그 뒤 화면으로 넘어갈 때, 스크롤 화면은 OUR PEOPLE이 보일 때. 한 번 본 쪽에서는 다시 받지 않는다(NMAP.asked)
  function mapNear(n) { if (n >= VISION) mapLoad(); }

  // 사진 크게 보기: 누르면 사진 자리에서 화면 가득 커진다. 마우스를 쓰면 마우스 쪽을 보듯 사진 전체를 둘러보고(위·아래 끝까지), 손가락이면 사진 전체를 보여 준다.
  // Esc·닫기 단추·사진을 누르면 닫힌다. 열려 있는 동안 휠·키보드로 화면이 넘어가지 않는다
  var LB = { el: null, img: null, btn: null, open: false, busy: false, tx: 0, ty: 0, iw: 0, ih: 0 };
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  function lbSize() {
    var W = window.innerWidth, H = window.innerHeight, ratio = 1450 / 1085, iw, ih;
    if (finePointer.matches && !reduce) { iw = Math.max(W * 1.08, H / ratio * 1.08); ih = iw * ratio; }
    else { ih = Math.min(H, W * ratio); iw = ih / ratio; }
    LB.iw = iw; LB.ih = ih;
    LB.img.style.width = iw.toFixed(0) + 'px'; LB.img.style.height = ih.toFixed(0) + 'px';
    LB.img.style.left = ((W - iw) / 2).toFixed(0) + 'px'; LB.img.style.top = ((H - ih) / 2).toFixed(0) + 'px';
  }
  function lbBuild() {
    var el = document.createElement('div');
    el.className = 'loc-stage';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '사옥 사진 크게 보기');
    // 크게 보기 사진은 쪽의 사옥 사진(손님이 바꾼 사진, 자리 about.location.photo)을 그대로 쓴다
    var dark = $('.loc-dark');
    el.innerHTML = '<img src="' + (dark ? dark.getAttribute('src') : '/works/astra/assets/img/about-office-2.webp').replace(/"/g, '&quot;') + '" alt="밤에 조명이 켜진 아스트라엔터테인먼트 사옥" draggable="false">' +
      '<button type="button" class="loc-stage-close" aria-label="닫기"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    el.style.display = 'none';
    document.body.appendChild(el);
    LB.el = el; LB.img = el.querySelector('img'); LB.btn = el.querySelector('button');
    LB.btn.addEventListener('click', function (e) { e.stopPropagation(); lbClose(); });
    el.addEventListener('click', function () { lbClose(); });
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }; }
  // 크게 보기 속 사진의 처음·끝 자리: 처음은 쪽에 놓인 사진 그대로(틀 기준), 끝은 화면 가득 + 둘러보기 자리
  function lbImgFrom() {
    var f = locPhoto.getBoundingClientRect(), p = locPic.getBoundingClientRect();
    return { left: (p.left - f.left) + 'px', top: (p.top - f.top) + 'px', width: p.width + 'px', height: p.height + 'px', transform: 'translate(0px, 0px)' };
  }
  function lbImgTo() { return { left: LB.img.style.left, top: LB.img.style.top, width: LB.img.style.width, height: LB.img.style.height, transform: 'translate(' + LB.tx.toFixed(1) + 'px, ' + LB.ty.toFixed(1) + 'px)' }; }
  function lbLook(instant) {
    var W = window.innerWidth, H = window.innerHeight, M = D.mouse;
    var mx = finePointer.matches && M.at ? clamp(M.x / W - 0.5, -0.5, 0.5) : 0, my = finePointer.matches && M.at ? clamp(M.y / H - 0.5, -0.5, 0.5) : 0;
    var tx = -mx * 2 * Math.max(0, LB.iw - W) / 2, ty = -my * 2 * Math.max(0, LB.ih - H) / 2;
    if (instant) { LB.tx = tx; LB.ty = ty; }
    return { tx: tx, ty: ty };
  }
  function lbOpen() {
    if (LB.open || LB.busy) return;
    if (!LB.el) lbBuild();
    LB.open = true; LB.busy = true;
    document.documentElement.classList.add('loc-lb');
    LB.el.style.display = '';
    lbSize(); lbLook(true);
    LB.img.style.transform = 'translate(' + LB.tx.toFixed(1) + 'px,' + LB.ty.toFixed(1) + 'px)';
    LB.el.classList.remove('ready');
    var done = function () { LB.busy = false; LB.el.classList.add('ready'); LB.btn.focus({ preventScroll: true }); };
    if (reduce) { done(); return; }
    LB.el.animate([rectOf(locPhoto), { left: '0px', top: '0px', width: window.innerWidth + 'px', height: window.innerHeight + 'px' }], { duration: 750, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    LB.img.animate([lbImgFrom(), lbImgTo()], { duration: 750, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    later('lb', done, 760);
  }
  function lbClose() {
    if (!LB.open) return;
    LB.open = false; LB.el.classList.remove('ready');
    var el = LB.el, fin = function () { el.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); el.style.display = 'none'; LB.busy = false; document.documentElement.classList.remove('loc-lb'); };
    $('.loc-zoom').focus({ preventScroll: true });
    if (reduce || !el.offsetWidth) { fin(); return; }
    LB.busy = true;
    LB.img.animate([lbImgTo(), lbImgFrom()], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });
    el.animate([{ left: '0px', top: '0px', width: window.innerWidth + 'px', height: window.innerHeight + 'px' }, rectOf(locPhoto)], { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' }).onfinish = fin;
  }
  function lbFrame(dt) {
    if (!LB.open || LB.busy || !finePointer.matches) return;
    var g = lbLook(false), k = lag(dt, 0.25);
    LB.tx += (g.tx - LB.tx) * k; LB.ty += (g.ty - LB.ty) * k;
    LB.img.style.transform = 'translate(' + LB.tx.toFixed(1) + 'px,' + LB.ty.toFixed(1) + 'px)';
  }
  $('.loc-zoom').addEventListener('click', lbOpen);
  document.addEventListener('keydown', function (e) {
    if (!LB.open) return;
    if (e.key === 'Escape') { e.preventDefault(); lbClose(); }
    else if (e.key === 'Tab') { e.preventDefault(); LB.btn.focus(); }
  });
  window.addEventListener('resize', function () { if (LB.open) { lbSize(); lbLook(true); } });

  // ── 한 화면에 한 번 그리는 고리 ──
  var lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    if (D.on && (D.cur === HERO || (D.trans && (D.trans.from === HERO || D.trans.to === HERO)))) heroFrame(t, dt);
    nightFrame(t, dt);
    skies.forEach(function (K) { skyFrame(K, t, dt); });
    if (D.on) locFrame(t, dt);
    dropFrame(t);
    lbFrame(dt);
  }

  // 사진·별자리는 마우스 반대쪽으로 조금(사진 12px, 별자리 14px). 글은 움직이지 않는다
  var mx = 0, my = 0, raf = 0;
  window.addEventListener('pointermove', function (e) {
    if (!D.on || e.pointerType !== 'mouse') return;
    mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      photo.style.setProperty('--px', mx.toFixed(3)); photo.style.setProperty('--py', my.toFixed(3));
      skyBox.style.setProperty('--sx', mx.toFixed(3)); skyBox.style.setProperty('--sy', my.toFixed(3));
    });
  }, { passive: true });

  var flewIn = false;
  if (!reduce) { leadReset(); unlight(); lightsOff(); }
  function sceneReset(n) {
    // 휴대폰 스크롤 반응(12-2)이 켜져 있으면 낱말·별자리·사옥 불·흰 구역은 스크롤 자리대로 둔다(큰 문장과 글만 다시 떠오르게)
    if (D.flowOn()) { if (n === VISION) vision.classList.remove('title-on', 'text-on'); return; }
    if (n === STORY) leadReset();
    if (n === LOCATION) locReset();
    if (n === END) clearGlow();
    if (n === VISION) { unlight(); skies.forEach(function (K) { K.links.forEach(function (l) { l.g0 = -1; l.glow.style.opacity = '0'; }); }); }
  }
  D.setup({
    enter: function (n, scene, from) {
      mapNear(n);
      if (n === HERO) heroEnter();
      if (n === STORY) {
        if (from === VISION) leadPlay(true);
        else leadPlay(false);
        // 처음 한 번: 마우스가 쉬고 있으면 보이지 않는 점이 왼쪽 아래에서 오른쪽 위로 1.6초에 지나가며 별을 깨우고 잇는다
        if (!N.swept && (!D.mouse.at || performance.now() - D.mouse.at > 2500)) { N.swept = true; N.sweep = { t0: performance.now() + 300 }; }
        N.swept = true;
      }
      if (n === VISION && !(from === STORY && flewIn)) lightSeq(false);
      flewIn = false;
      // 오시는 길: OUR VISION에서 오면 내려앉는 별이, 문의에서 오면 넘김(move)이 이미 했다. 다른 화면에서 건너뛰어 오면 위치 별이 지도 자리 위에서 내려앉는다
      if (n === LOCATION) {
        if (from === END) { lightsOn(true); mapArrive(true); }
        else if (from !== VISION) locIntro(150);
      }
    },
    reset: sceneReset,
    // 스크롤하는 화면(설계 2-8): 구역이 화면 밖으로 완전히 나가면 처음 상태로 돌려, 다시 보일 때 소개 문장 낱말·별자리가 처음부터 다시 켜진다
    unseen: sceneReset,
    seen: function (n, scene, instant) {
      if (n >= PEOPLE) mapLoad();
      // 휴대폰 스크롤 반응(설계 12-2)이 켜져 있으면 낱말·별자리는 스크롤이 켠다. 큰 문장과 글은 보이면 한 번 떠오른다
      if (D.flowOn()) { if (n === VISION) vision.classList.add('title-on', 'text-on'); return; }
      if (n === STORY) leadPlay(instant);
      if (n === VISION) lightSeq(instant, true);
    },
    move: function (from, to, fromEl, toEl) {
      mapNear(to);
      if (from === STORY && to === VISION && PC) { flewIn = true; flyForward(); return { cover: true }; }
      if (from === VISION && to === STORY && PC) { flyBack(); return { cover: true }; }
      // 화면 3 → 4(2-11): 별 하나가 떨어져 나와 위치 별 자리로 내려앉는다(0.9초). 별자리와 글은 0.3초에 사라지고, 새 화면은 별이 내려오는 동안 어두운 채로 자리를 잡는다
      if (from === VISION && to === LOCATION && PC) {
        var a = burstPoint(), vs = visionStar();
        locReset(); locMap.classList.add('wait');
        dropStop(); dropGo(a, centerOf(locStar), false, 30 * vs.sc / 40, locStar.offsetWidth / 40);
        // 넘김이 붙잡는 시간은 1.1초(다른 넘김과 같은 길이로 휠·키를 받는다). 내려앉은 뒤의 빛·불은 화면의 시계가 이어서 한다
        return { dur: 1100, enter: 900, anims: [
          anim(fromEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'both' }),
          anim(toEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 150, easing: 'ease-out', fill: 'both' })
        ] };
      }
      // 거꾸로: 위치 별이 떠올라 별자리의 제자리로 돌아간다
      if (from === LOCATION && to === VISION && PC) {
        var b = visionStar();
        locMap.classList.add('wait');
        dropStop(); dropGo(centerOf(locStar), b, true, locStar.offsetWidth / 40, 30 * b.sc / 40);
        return { dur: 1100, enter: 300, anims: [
          anim(fromEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'both' }),
          anim(toEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 100, easing: 'ease-out', fill: 'both' })
        ] };
      }
      // 화면 4 → 5: 위치 별과 사옥 불에서 빛이 번져 흰 화면이 된다
      if (glowOK && from === LOCATION && to === END) { N.allWake = performance.now(); return { dur: 1100, anims: glow(toEl, false), light: 700, enter: 560 }; }
      if (glowOK && from === END && to === LOCATION) {
        // 거꾸로: 흰 면이 네 빛으로 줄어들어 위치 별과 사옥의 불이 된다. 하늘의 별이 다 깨어 있다가 다시 잠든다
        locReset(); lightsOn(true);
        N.stars.forEach(function (s) { s.wake = 1; s.prox = 0.6; });
        return { dur: 1100, anims: glow(fromEl, true), light: 420, enter: 380 };
      }
      return null;
    },
    // 사진을 크게 본 채로 휠·키보드를 쓰면 화면을 넘기지 않는다
    step: function () { return LB.open; },
    start: function () { startGL(); clearGlow(); },
    stop: function () {
      stopFly(); clearGlow(); dropStop();
      heroGL.style.transform = '';
      locPic.style.transform = ''; locMap.classList.remove('near', 'wait'); locLine.style.opacity = '0'; LOC.near = false;
      skies.forEach(function (K) {
        K.stars.forEach(function (s) { s.dx = s.dy = s.vx = s.vy = 0; s.g.removeAttribute('transform'); });
        drawLinks(K);
        if (K.six) { K.six.a = 0; K.six.g.style.opacity = '0'; K.six.slots.forEach(function (sl) { sl.el.style.opacity = '0'; sl.to = -1; }); }
      });
    }
  });
  // ── 휴대폰·태블릿·좁힌 창: PC 반응을 스크롤에 묶는다(설계 12-2, 지시서 015). 내리는 만큼 진행, 올리면 거꾸로 ──
  // 소개 다섯 낱말: 소개 구역 위쪽이 화면 85% → 35% 높이로 올라오는 동안 차례로 켜진다(낱말마다 작은 별). 다 켜지면 문장 전체가 밝아진다
  // 별자리: OUR VISION 구역 위쪽 80% → 30% 동안 별이 하나씩(다섯 단계) 켜지고 두 끝이 켜진 선이 그어진다. 다 켜지면 선을 따라 빛 점이 흐른다
  // 사옥 불(2-11): 사진 위쪽이 화면 85% → 35%로 올라오는 동안 아래층부터 켜진다(올리면 꺼진다). 위치 별: 지도 자리 위쪽 90% → 50% 동안 위에서 내려앉는다
  // 흰 문의 구역: 구역 위쪽 92% → 40% 동안 위쪽 가장자리의 네 자리(위치 별과 사옥 불 세 곳의 가로 자리)에서 부드러운 빛이 번져 합쳐진다(위치 별이 먼저, 사옥 불은 0.1·0.15·0.2씩 늦게)
  var GLOW_D = [0, 0.1, 0.15, 0.2];
  function flowGlow(q, vh) {
    if (q >= 1) { endScene.style.webkitMaskImage = ''; endScene.style.maskImage = ''; return; }
    var W = endScene.clientWidth, H = vh * 0.6, er = endScene.getBoundingClientRect(), masks = [];
    glowSources().forEach(function (p, i) {
      var u = Math.max(0, Math.min(1, (q - GLOW_D[i]) / (1 - GLOW_D[i]))), fx = clamp(p.x - er.left, 0, W);
      // 다 번졌을 때 그 자리에서 먼 쪽 가장자리와 화면 아래 끝까지 빛의 안쪽 65%가 덮는다
      var R = Math.max(0.5, Math.hypot(Math.max(fx, W - fx), H) / 0.65 * Math.pow(u, 1.25));
      masks.push('radial-gradient(circle ' + R.toFixed(1) + 'px at ' + fx.toFixed(1) + 'px 0px, #000 ' + (R * 0.65).toFixed(1) + 'px, transparent ' + R.toFixed(1) + 'px)');
    });
    var m = masks.join(', ');
    endScene.style.webkitMaskImage = m; endScene.style.maskImage = m;
  }
  D.flow(function (vh, on) {
    if (!on) {
      endScene.style.webkitMaskImage = ''; endScene.style.maskImage = '';
      locStar.style.transform = locStar.style.opacity = '';
      return;
    }
    // 사옥 불
    var lp = D.span(locPhoto, 0.85, 0.35, vh);
    lits.forEach(function (e, i) { e.style.opacity = clamp(lp * 4 - i, 0, 1).toFixed(3); });
    locPhoto.classList.toggle('breathe', lp >= 1);
    // 위치 별: 위에서 내려앉고, 다 내려오면 한 번 커졌다 빛이 퍼진다
    var mq = D.span(locMap, 0.9, 0.5, vh);
    locStar.style.transform = mq >= 1 ? '' : 'translateY(' + (-(1 - easeOut(mq)) * locMap.clientHeight * 0.55).toFixed(1) + 'px)';
    locStar.style.opacity = mq <= 0 ? '0' : mq < 0.15 ? (mq / 0.15).toFixed(2) : '';
    if (mq >= 1 && !LOC.flowLanded) { LOC.flowLanded = true; land(); mapArrive(false); }
    else if (mq < 0.9 && LOC.flowLanded) { LOC.flowLanded = false; mapLeave(); }
    // 소개 낱말
    var p = D.span(story, 0.85, 0.35, vh);
    keys.forEach(function (k, i) { k.classList.toggle('on', p > (i + 0.2) / keys.length); });
    lead.classList.toggle('all', p >= 1);
    if (p >= 0.8) story.classList.add('title-on');
    // 별자리
    var v = D.span(vision, 0.8, 0.3, vh), lit = v >= 1 ? 5 : Math.floor(v * 5 + 0.8);
    // 구역이 화면 밖으로 나가면 공통 틀이 처음 상태로 돌리므로 그릴 때마다 맞춘다(같은 값이면 바뀌지 않는다)
    skies.forEach(function (K) {
      K.stars.forEach(function (st, i) { st.g.classList.toggle('on', i < lit); });
      K.links.forEach(function (l) { l.el.classList.toggle('on', l.a < lit && l.b < lit); });
      if (lit >= K.stars.length) { if (!K.live) { K.live = true; K.liveAt = performance.now(); } }
      else if (K.live) { K.live = false; K.links.forEach(function (l) { l.flow.style.opacity = '0'; }); }
    });
    // 흰 문의 구역
    flowGlow(D.spanEnd(endScene, 0.92, 0.4, vh), vh);
  });
  // ── 홈으로 돌아갈 때(PC 한 화면씩 넘기기에서만): 홈→회사소개를 거꾸로(대표 11-13 "회사소개에서 홈 클릭하면 역순으로, 이질적이지 않게") ──
  // 첫 화면에 있으면 글이 흐려지며 가라앉고, 별 층이 사라지고, 회사소개의 어두운 막을 걷고 홈의 가운데 막을 덮어 홈 밝기로,
  // 빛줄기를 1.7배 -> 1.0으로 0.85초에 되돌린 뒤 홈으로 간다. 빛 자리·그림 위치·마우스를 남기면 홈이 이어받아 ASTRA를 거꾸로 맺는다.
  // 다른 화면에 있으면 0.6초에 어두워진 뒤 홈으로 간다. 휴대폰·작은 창(스크롤 방식)과 움직임 줄이기는 그냥 넘어간다
  (function () {
    var going = false, anims = [], made = [];
    function isHome(a) { return !!a && /(^|\/)home\.html$|^\/$/.test(a.getAttribute('href') || ''); } // 시안 /, 실제 사이트 /
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!isHome(a) || !D.on || reduce || going || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); going = true;
      var A = function (el, k, o) { if (el) anims.push(el.animate(k, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.4,0,.6,1)', duration: 850 }, o))); };
      var onHero = D.cur === HERO && !D.trans, wait = onHero ? 850 : 600;
      if (onHero) {
        var IN = 'cubic-bezier(.55,0,.75,.2)';
        A($('.hero > .eyebrow'), [{ opacity: 1, filter: 'blur(0)', translate: '0 0' }, { opacity: 0, filter: 'blur(12px)', translate: '0 18px' }], { duration: 500, easing: IN });
        A($('.hero h1'), [{ opacity: 1, filter: 'blur(0)', translate: '0 0' }, { opacity: 0, filter: 'blur(12px)', translate: '0 18px' }], { duration: 560, delay: 60, easing: IN });
        A($('.scroll-hint'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
        A(night, [{ opacity: getComputedStyle(night).opacity }, { opacity: 0 }], { duration: 600 });
        var bg = $('.hero-bg'), hv = document.createElement('div');
        hv.className = 'hero-homeveil'; bg.appendChild(hv); made.push(hv);
        A(bg, [{ opacity: 1 }, { opacity: 0 }], { pseudoElement: '::after' });
        A(hv, [{ opacity: 0 }, { opacity: 1 }]);
        var lt = performance.now();
        (function lgStep() { if (!going) return; var u = Math.min(1, (performance.now() - lt) / 850); heroGL.__lg = 1.7 - 0.7 * u * u * (3 - 2 * u); if (u < 1) requestAnimationFrame(lgStep); })();
      } else {
        var dk = document.createElement('div'); dk.className = 'leave-dark'; document.body.appendChild(dk); made.push(dk);
        A(dk, [{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
      }
      setTimeout(function () {
        var M = D.mouse, live = !!(M.at && performance.now() - M.at < 2500);
        try { sessionStorage.setItem('astra-from-about', JSON.stringify({ t: Date.now(), dark: !onHero,
          s: onHero ? { x: HS.x, y: HS.y, i: HS.i, px: HS.px, py: HS.py, mx: M.x, my: M.y, W: window.innerWidth, H: window.innerHeight, live: live } : null })); } catch (err) {}
        location.href = a.href;
      }, wait);
    }, true);
    // 뒤로 가기로 돌아오면 처음 모습
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      anims.forEach(function (x) { x.cancel(); }); anims = [];
      made.forEach(function (el) { el.remove(); }); made = [];
      going = false; heroGL.__lg = null;
    });
  })();

  if (reduce) return;
  seed();
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(seed, 150); });
  requestAnimationFrame(frame);
})();
