/* MCN 2판 — 마우스가 원의 중심이다(설계 3절). 넘기기·떠오르기·버튼 끌림·배율은 공통 틀(/works/astra/assets/js/deck.js)이 한다.
   이 쪽이 하는 일: 퍼지는 원 층, 첫 화면 배경 영상과 원 세 개, 원이 글을 밝힘과 둥근 창, 원 네 개(하는 일),
   원 네 개가 창이 되는 넘김, 깊이가 다른 원, 겹 원 과정 표시, GROW의 원이 화면이 되는 넘김. 값은 README.md */
(function () {
  var D = window.Deck, $ = D.$, $$ = D.$$, reduce = D.reduce, anim = D.anim, EASE = D.EASE;
  var HERO = 0, INTRO = 1, WHAT = 2, FOUR = 3, PROC = 4, END = 5;
  var scenes = $$('.scene');
  var hero = scenes[HERO], intro = scenes[INTRO], what = scenes[WHAT], four = scenes[FOUR], proc = scenes[PROC], endScene = scenes[END];
  var header = $('.site-header');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lag = function (dt, tau) { return 1 - Math.exp(-dt / tau); }; // 남은 거리 중 이번 화면에 다가갈 비율
  var easeOut = function (u) { return 1 - Math.pow(1 - u, 3); };
  var easeInOut = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var now = function () { return performance.now(); };
  var K = function () { return D.k || 1; };
  // 이름을 붙인 시계: 같은 이름끼리 한 번에 멈춘다(화면을 떠나면 그 화면의 차례를 지운다)
  var timers = {};
  function later(name, fn, ms) { (timers[name] = timers[name] || []).push(setTimeout(fn, ms)); }
  function clearT(name) { (timers[name] || []).forEach(clearTimeout); timers[name] = []; }
  // 지금 이 화면만 보이는가(한 화면씩 넘길 때). 넘어가는 중이면 거짓
  var onlyAt = function (n) { return D.on && D.cur === n && !D.trans; };
  // 넘김을 끊지 않고 상태를 바로 바꿀 때: 잠깐 transition을 끈다
  function snap(el, fn) { el.classList.add('snap'); fn(); void el.offsetWidth; el.classList.remove('snap'); }

  /* ───────── 3-1. 퍼지는 원 층 ─────────
     원 하나에 선 두 개(앞 선과 조금 뒤따라오는 옅은 선, 시험판과 같다). 원끼리 만나는 자리는 밝은 부분만 더해져 저절로 더 밝다.
     화면마다 밝기: 사진 위 60%, 원 네 개 화면 30%, 흰 화면은 검정 12%. 넘기면 떠 있던 원이 0.3초에 사라진다. */
  var rc = $('.ripple'), ctx = rc.getContext('2d'), ripples = [], RW = 0, RH = 0, dpr = 1;
  function rsize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    RW = window.innerWidth; RH = window.innerHeight;
    rc.width = Math.round(RW * dpr); rc.height = Math.round(RH * dpr);
  }
  var DIM = [1, 1, 0.3, 0.6, 1, 1];
  // 스크롤하는 화면에서 그 자리에 있는 화면(흰 문의 위는 그리지 않는다)
  function sceneAt(y) {
    for (var i = 0; i < scenes.length; i++) { var r = scenes[i].getBoundingClientRect(); if (y >= r.top && y < r.bottom) return i; }
    return -1;
  }
  function ripple(x, y, life, R, a, opt) {
    opt = opt || {};
    var n = D.on ? D.cur : sceneAt(y);
    if (n < 0 || (!D.on && n === END)) return null;
    if (!opt.must && ripples.length >= 6) return null;
    var g = { x: x, y: y, t: now() / 1000, life: life, R: R, a: a * (opt.raw ? 1 : DIM[n]), ink: D.on && n === END, w: opt.w || 1.4, kill: 0 };
    ripples.push(g);
    return g;
  }
  var lastMove = 0, lastSpawn = null, lastSpawnAt = 0, idleAt = 0, wander = 0, heroReady = false, inTrans = false;
  window.addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType !== 'mouse') return;
    var t = now();
    lastMove = t;
    if (D.on && D.trans) return;
    if (!lastSpawn) { lastSpawn = [e.clientX, e.clientY]; return; }
    // 대표 11-11 "정신없다": 320px마다(가장 잦아도 0.3초), 밝기 32%(처음 140px·0.12초·62%)
    if (Math.hypot(e.clientX - lastSpawn[0], e.clientY - lastSpawn[1]) >= 320 && t - lastSpawnAt >= 300) {
      ripple(e.clientX, e.clientY, 2.4, RW * 0.22, 0.32);
      lastSpawn = [e.clientX, e.clientY]; lastSpawnAt = t;
    }
  }, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    if (reduce || (D.on && D.trans)) return;
    ripple(e.clientX, e.clientY, 2.4, RW * 0.26, 0.45);
  }, { passive: true });
  function rippleFrame(ms) {
    var t = ms / 1000;
    // 넘김이 시작되면 떠 있던 원이 0.3초에 사라진다. 흰 화면에서는 그림판을 보통 겹치기로 바꾼다
    var tr = !!(D.on && D.trans);
    if (tr && !inTrans) ripples.forEach(function (g) { if (!g.kill) g.kill = t; });
    inTrans = tr;
    rc.classList.toggle('ink', D.on && D.cur === END && !tr);
    // 쉴 때: 2.5초 뒤부터 화면 가운데 근처를 천천히 도는 점에서 5.6초마다 원 하나, 밝기 25%(처음 2.8초·50%. 첫 화면은 들어오는 원이 끝난 뒤부터)
    if (!tr && ms - lastMove > 2500 && ms - idleAt > 5600 && (!D.on || D.cur !== HERO || heroReady)) {
      idleAt = ms; wander += 0.9;
      if (D.on) ripple(RW * (0.5 + 0.24 * Math.cos(wander)), RH * (0.5 + 0.2 * Math.sin(wander * 1.3)), 2.8, RW * 0.22, 0.25);
      else ripple(RW * (0.25 + 0.5 * (0.5 + 0.5 * Math.cos(wander * 1.7))), RH * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(wander * 1.3))), 2.8, Math.max(RW, RH) * 0.3, 0.25);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, RW, RH);
    for (var i = ripples.length - 1; i >= 0; i--) {
      var g = ripples[i], p = (t - g.t) / g.life, fade = g.kill ? 1 - (t - g.kill) / 0.3 : 1;
      if (p >= 1 || fade <= 0) { ripples.splice(i, 1); continue; }
      if (p < 0) continue;
      ctx.globalCompositeOperation = g.ink ? 'source-over' : 'lighter';
      for (var k = 0; k < 2; k++) {
        var q = p - k * 0.1; if (q <= 0) continue;
        var e = 1 - Math.pow(1 - q, 3), al = g.a * Math.pow(1 - q, 1.6) * (k ? 0.45 : 1) * fade;
        if (g.ink) al *= 0.12 / 0.62;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.R * e, 0, Math.PI * 2);
        ctx.strokeStyle = (g.ink ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + al.toFixed(3) + ')';
        ctx.lineWidth = k ? 1 : g.w;
        ctx.stroke();
      }
    }
  }

  /* ───────── 3-2. 첫 화면: 배경 영상(혼자 돈다) + 들어올 때 원 세 개 ───────── */
  var heroGL = $('.hero-gl'), eyebrow = $('.hero .eyebrow'), h1 = $('.hero h1'), acts = $('.hero-actions'), heroSeen = false, glOn = false;
  function startGL() {
    if (!window.McnMotion) document.documentElement.classList.add('bgok');
    if (glOn || reduce || !window.McnMotion) return;
    glOn = true;
    window.McnMotion.start(heroGL, function () {
      if (D.on) return D.cur === HERO || !!(D.trans && (D.trans.from === HERO || D.trans.to === HERO));
      return heroSeen;
    }, false);
  }
  var words = [];
  if (!reduce) {
    eyebrow.innerHTML = eyebrow.textContent.trim().split(' ').map(function (w) { return '<span class="ew">' + w + '</span>'; }).join(' ');
    words = $$('.ew', eyebrow);
    // 제목 두 줄을 줄마다 감싼다(글자와 줄바꿈 표시는 그대로. 휴대폰에서는 감싼 것이 보통 글처럼 이어진다)
    Array.prototype.slice.call(h1.childNodes).forEach(function (n) {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      var o = document.createElement('span'), i = document.createElement('span');
      o.className = 'hl'; i.textContent = n.textContent;
      o.appendChild(i); h1.replaceChild(o, n);
    });
  }
  function heroReset() {
    clearT('hero'); heroReady = false; hero.classList.remove('go');
    words.forEach(function (w) { w.classList.remove('on'); });
    h1.classList.remove('in'); acts.classList.remove('in');
  }
  function heroPlay(instant) {
    heroReset();
    if (instant) { words.forEach(function (w) { w.classList.add('on'); }); h1.classList.add('in'); acts.classList.add('in'); heroReady = true; return; }
    void hero.offsetWidth; hero.classList.add('go');
    // 가운데에서 원 세 개가 0.3초 간격으로 퍼지며(각 1.9초에 화면 밖까지) 영문 낱말이 하나씩 켜진다. 이어서 제목, 버튼
    [0, 1, 2].forEach(function (i) {
      later('hero', function () {
        var r = hero.getBoundingClientRect();
        ripple(r.left + r.width / 2, r.top + r.height / 2, 1.9, Math.hypot(r.width, r.height) * 0.62, 0.75, { must: true, raw: true });
        words[i].classList.add('on');
      }, 500 + i * 300);
    });
    later('hero', function () { h1.classList.add('in'); }, 1500);
    later('hero', function () { acts.classList.add('in'); heroReady = true; lastMove = now(); }, 2200);
  }

  /* ───────── 3-3. 소개: 원이 글을 밝힌다, 둥근 창 ───────── */
  var introH = $('.intro h2'), lens = $('.lens'), wds = [];
  if (!reduce) {
    introH.innerHTML = introH.textContent.trim().split(' ').map(function (w) { return '<span class="wd">' + w + '</span>'; }).join(' ');
    wds = $$('.wd', introH);
  }
  var IN = { sweep: null, litAt: 0, demo: 0, demoDone: false, lx: 0, ly: 0, la: 0, R: 0, dim: false };
  function introReset() {
    clearT('intro'); IN.sweep = null; IN.litAt = 0; IN.demo = 0; IN.la = 0; IN.dim = false;
    introH.classList.add('armed'); introH.classList.remove('dim');
    wds.forEach(function (w) { w.classList.remove('on', 'lit'); });
    lens.style.opacity = '0';
    intro.classList.remove('title-on');
  }
  function introLit() { IN.litAt = now(); intro.classList.add('title-on'); }
  function introPlay(instant) {
    introReset();
    if (instant) { wds.forEach(function (w) { w.classList.add('on'); }); introLit(); return; }
    // 0.4초 뒤 문장 왼쪽 위에서 원 하나가 태어나 1.8초 동안 글 전체를 지나간다. 원의 앞머리가 닿는 낱말부터 밝아진다
    later('intro', function () {
      var r = introH.getBoundingClientRect(), ox = r.left - 24, oy = r.top - 12;
      var R = Math.max(Math.hypot(r.right - ox, r.bottom - oy), Math.hypot(r.right - ox, r.top - oy)) * 1.12;
      var g = ripple(ox, oy, 1.8, R, 0.8, { must: true, raw: true });
      IN.sweep = { g: g, ox: ox, oy: oy, R: R, t0: now() };
    }, 400);
  }
  function introFrame(t, dt) {
    if (IN.sweep) {
      var s = IN.sweep, p = clamp((t - s.t0) / 1800, 0, 1), rad = s.R * easeOut(p), all = true;
      wds.forEach(function (w) {
        if (w.classList.contains('on')) return;
        var b = w.getBoundingClientRect();
        if (p >= 1 || Math.hypot(b.left + b.width * 0.3 - s.ox, b.top + b.height / 2 - s.oy) <= rad) w.classList.add('on'); else all = false;
      });
      if (all) { IN.sweep = null; introLit(); }
    }
    // 둥근 창: 문장이 다 밝아지고 1.2초 뒤부터. 마우스가 움직이면 따라오고, 2.5초 쉬면 사라져 문장 전체가 다시 밝다.
    // 처음 한 번은 마우스가 쉬고 있어도 창이 문장 위를 왼쪽에서 오른쪽으로 혼자 지나간다(반응을 찾을 수 있게)
    if (D.flowOn()) return; // 휴대폰 스크롤 반응: 둥근 창은 스크롤이 움직인다(아래 D.flow)
    var live = D.on ? onlyAt(INTRO) : false;
    var want = 0, tx = IN.lx, ty = IN.ly;
    IN.R = window.innerWidth * 0.12;
    if (live && IN.litAt && t - IN.litAt > 1200 && fine) {
      var M = D.mouse, b = introH.getBoundingClientRect();
      if (M.at > IN.litAt && t - M.at < 2500) { want = 1; tx = M.x; ty = M.y; IN.demoDone = true; }
      else if (!IN.demoDone) {
        if (!IN.demo) { IN.demo = t; IN.lx = b.left - IN.R * 0.4; IN.ly = b.top + b.height * 0.35; }
        var u = (t - IN.demo) / 2600;
        if (u >= 1) IN.demoDone = true;
        else { want = 1; tx = b.left + (b.width + IN.R * 0.4) * easeInOut(u) - IN.R * 0.2; ty = b.top + b.height * (0.3 + 0.4 * u); }
      }
    }
    if (!IN.la && want) { IN.lx = tx; IN.ly = ty; }
    IN.lx += (tx - IN.lx) * lag(dt, 0.12); IN.ly += (ty - IN.ly) * lag(dt, 0.12);
    IN.la += (want - IN.la) * lag(dt, want ? 0.18 : 0.3);
    if (IN.la < 0.01 && !want) IN.la = 0;
    var dim = IN.la > 0.3;
    if (dim !== IN.dim) { IN.dim = dim; introH.classList.toggle('dim', dim); }
    if (IN.la > 0 || lens.style.opacity !== '0') {
      lens.style.width = lens.style.height = (IN.R * 2).toFixed(1) + 'px';
      lens.style.transform = 'translate3d(' + (IN.lx - IN.R).toFixed(1) + 'px,' + (IN.ly - IN.R).toFixed(1) + 'px,0)';
      lens.style.opacity = IN.la.toFixed(3);
    }
    if (dim) wds.forEach(function (w) {
      var r = w.getBoundingClientRect(), cx = clamp(IN.lx, r.left, r.right), cy = clamp(IN.ly, r.top, r.bottom);
      var inside = Math.hypot(cx - IN.lx, cy - IN.ly) < IN.R * 0.82;
      if (inside !== w.classList.contains('lit')) w.classList.toggle('lit', inside);
    });
  }

  /* ───────── 3-4. 하는 일: 원 네 개 ───────── */
  var ringBox = $('.what .rings'), rings = $$('.what .ring'), rows = $$('.what .row'), rowList = $('.what .row-list');
  var W3 = { sel: -1, picked: false, hov: -1, hovAt: 0, flows: [], tilt: rings.map(function () { return { x: 0, y: 0, vx: 0, vy: 0 }; }) };
  if (!reduce) {
    rings.forEach(function (r, i) {
      var n = '';
      Array.prototype.slice.call(r.childNodes).forEach(function (c) { n += c.nodeName === 'BR' ? '\n' : c.textContent; });
      var rn = document.createElement('span');
      rn.className = 'rn';
      while (r.firstChild) rn.appendChild(r.firstChild);
      r.appendChild(rn);
      r.insertAdjacentHTML('beforeend', '<svg class="rl" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49.5" pathLength="1"/></svg><span class="rf" aria-hidden="true"></span>');
      r.querySelector('.rf').setAttribute('data-n', n);
      r.classList.remove('on');
      r.setAttribute('role', 'button');
      r.tabIndex = 0;
      r.setAttribute('aria-label', n.replace('\n', ' '));
      r.style.setProperty('--dd', (i * 0.12).toFixed(2) + 's');
      r.addEventListener('click', function () { pickRing(i, true); });
      r.addEventListener('focus', function () { if (D.on && W3.picked) select(i); });
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickRing(i, true); } });
    });
    ringBox.classList.add('armed');
    // 제목 낱말을 감싼다(한 줄씩 올라오게, 글자는 그대로)
    rows.forEach(function (row) {
      var h = row.querySelector('h3');
      h.innerHTML = h.textContent.trim().split(' ').map(function (w) { return '<span class="hw"><span>' + w + '</span></span>'; }).join(' ');
    });
  }
  // 원의 자리(원 네 개 상자 기준, 크기 바꿈 없이)
  function rg(i) { var r = rings[i]; return { x: r.offsetLeft + r.offsetWidth / 2, y: r.offsetTop + r.offsetHeight / 2, R: r.offsetWidth / 2 }; }
  var SC = function (i) { return D.on && W3.picked ? (i === W3.sel ? 1.14 : 0.95) : 1; };
  function stopFlows() { W3.flows.forEach(function (a) { if (a) a.cancel(); }); W3.flows = []; }
  // 흰색이 옮겨 간다(0.55초): 앞 원의 흰색이 두 원이 겹친 자리로 빠져나가고, 새 원은 그 자리에서부터 찬다.
  // 이웃이 아닌 원으로 건너뛸 때(한 화면씩 넘길 때)는 앞 원이 가운데로 줄어들고 새 원이 가운데에서 찬다.
  function flow(a, b, dur) {
    stopFlows();
    dur = dur || 550;
    var fa = a >= 0 ? rings[a].querySelector('.rf') : null, fb = rings[b].querySelector('.rf');
    var gb = rg(b), sb = SC(b), lb, la, Ra = 0, Rb;
    var through = a >= 0 && (!D.on || Math.abs(a - b) === 1);
    if (a >= 0) {
      var ga = rg(a), sa = SC(a), dx = gb.x - ga.x, dy = gb.y - ga.y, d = Math.hypot(dx, dy) || 1;
      // 두 원 사이의 자리: 중심을 잇는 선 위, 겹친 부분(또는 틈)의 가운데
      var u = (d + ga.R * sa - gb.R * sb) / 2, P = { x: ga.x + dx / d * u, y: ga.y + dy / d * u };
      la = through ? { x: (P.x - ga.x) / sa + ga.R, y: (P.y - ga.y) / sa + ga.R } : { x: ga.R, y: ga.R };
      lb = through ? { x: (P.x - gb.x) / sb + gb.R, y: (P.y - gb.y) / sb + gb.R } : { x: gb.R, y: gb.R };
      Ra = Math.hypot(la.x - ga.R, la.y - ga.R) + ga.R + 2;
      var cA = function (r) { return 'circle(' + r.toFixed(1) + 'px at ' + la.x.toFixed(1) + 'px ' + la.y.toFixed(1) + 'px)'; };
      W3.flows.push(anim(fa, [{ clipPath: cA(Ra) }, { clipPath: cA(0) }], { duration: dur * (through ? 0.5 : 0.36), easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' }));
      rings[a].classList.remove('full');
    } else lb = { x: gb.R, y: gb.R };
    Rb = Math.hypot(lb.x - gb.R, lb.y - gb.R) + gb.R + 2;
    var cB = function (r) { return 'circle(' + r.toFixed(1) + 'px at ' + lb.x.toFixed(1) + 'px ' + lb.y.toFixed(1) + 'px)'; };
    var st = a >= 0 ? dur * (through ? 0.4 : 0.35) : 0;
    var fb2 = anim(fb, [{ clipPath: cB(0) }, { clipPath: cB(Rb) }], { duration: dur - st, delay: st, easing: 'cubic-bezier(0, 0.55, 0.45, 1)', fill: 'both' });
    W3.flows.push(fb2);
    rings[b].classList.add('full');
    if (fb2) fb2.onfinish = function () { if (W3.flows.indexOf(fb2) >= 0) stopFlows(); };
  }
  function setSel(i) {
    W3.sel = i;
    rings.forEach(function (r, k) { r.classList.toggle('sel', k === i); r.setAttribute('aria-pressed', String(k === i)); });
  }
  // 고른 것의 글: 앞 글이 위로 사라지고(0.25초), 새 제목이 한 줄씩 아래에서 올라오고(0.6초), 설명이 떠오르고, 낱말 다섯 개가 0.05초 간격으로 톡
  function showRow(i, prev) {
    rows.forEach(function (r, k) { if (k !== i && k !== prev) r.classList.remove('sel', 'out'); });
    if (prev >= 0 && prev !== i) {
      var old = rows[prev];
      old.classList.remove('sel'); old.classList.add('out');
      var outs = Array.prototype.map.call(old.children, function (c) { return anim(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 250, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' }); });
      later('row', function () { old.classList.remove('out'); outs.forEach(function (a) { if (a) a.cancel(); }); }, 260);
    }
    var row = rows[i];
    row.classList.add('sel');
    row.getAnimations && row.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    var base = prev >= 0 && prev !== i ? 240 : 0, o = { easing: EASE, fill: 'backwards' };
    anim(row.querySelector('.row-label'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 600, delay: base }, o));
    var hws = $$('.hw > span', row), top0 = null, line = 0, lastTop = null;
    hws.forEach(function (s) {
      var tp = s.parentNode.offsetTop;
      if (lastTop !== null && tp > lastTop + 4) line++;
      lastTop = tp;
      anim(s, [{ transform: 'translateY(108%)' }, { transform: 'none' }], Object.assign({ duration: 600, delay: base + 40 + line * 90 }, o));
    });
    anim(row.querySelector('.row-body p'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 700, delay: base + 160 }, o));
    $$('.keywords li', row).forEach(function (li, k) {
      anim(li, [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], Object.assign({ duration: 360, delay: base + 340 + k * 50 }, o));
    });
  }
  function select(i) {
    if (i === W3.sel || i < 0 || i > 3) return;
    var prev = W3.sel;
    // 고른 뒤에는 마우스가 다른 원으로 옮겨 가기 전까지 올려 두기로 다시 고르지 않는다
    // (대표 11-11: 원에 마우스를 둔 채 휠을 굴리면 휠이 고른 원과 마우스 아래 원 사이를 오갔다)
    W3.hovDone = true;
    setSel(i);
    flow(prev, i);
    if (D.on) showRow(i, prev);
  }
  // 누르거나 Enter: 한 화면씩 넘길 때는 그 원으로, 휴대폰·작은 창에서는 흰색이 차고 아래의 같은 줄로 내려가 그 줄이 잠깐 밝아진다
  function pickRing(i, scroll) {
    if (D.on) { if (W3.picked) select(i); return; }
    if (!W3.picked) return;
    clearT('pass');
    select(i);
    if (!scroll) return;
    var row = rows[i];
    later('pass', function () {
      window.scrollTo({ top: row.getBoundingClientRect().top + window.pageYOffset - header.offsetHeight - 8, behavior: 'smooth' });
      anim(row, [{ backgroundColor: 'rgba(255,255,255,0.09)' }, { backgroundColor: 'rgba(255,255,255,0)' }], { duration: 1400, delay: 500, easing: 'ease-out', fill: 'backwards' });
    }, 260);
  }
  function whatReset() {
    clearT('what'); clearT('pass'); clearT('row'); stopFlows();
    snap(ringBox, function () {
      ringBox.classList.remove('picked');
      rings.forEach(function (r) { r.classList.remove('drawn', 'full', 'sel'); r.removeAttribute('aria-pressed'); });
    });
    W3.sel = -1; W3.picked = false; W3.hov = -1;
    rows.forEach(function (r) { r.classList.remove('sel', 'out'); });
  }
  // 들어올 때: 원 네 개의 테두리가 왼쪽부터 0.12초 간격으로 한 바퀴씩 그려지고(0.7초), 첫 원(아래 화면에서 올라오면 마지막 원)에 가운데에서 흰색이 찬다. 그 뒤 글
  function whatPlay(from, instant) {
    whatReset();
    var first = from > WHAT ? 3 : 0;
    if (instant) {
      snap(ringBox, function () { rings.forEach(function (r) { r.classList.add('drawn'); }); ringBox.classList.add('picked'); setSel(first); rings[first].classList.add('full'); });
      W3.picked = true;
      return;
    }
    rings.forEach(function (r) { r.classList.add('drawn'); });
    later('what', function () { ringBox.classList.add('picked'); W3.picked = true; setSel(first); flow(-1, first, 600); }, 780);
    later('what', function () { showRow(first, -1); }, 980);
  }
  // 휴대폰·작은 창(3-8): 그려진 뒤 흰색이 네 원을 한 번씩 지나간 뒤 첫 원에 머문다
  function whatPass() {
    whatReset();
    rings.forEach(function (r) { r.classList.add('drawn'); });
    later('what', function () { W3.picked = true; setSel(0); flow(-1, 0, 600); }, 780);
    [1, 2, 3, 0].forEach(function (n, k) { later('pass', function () { select(n); }, 1480 + k * 650); });
  }
  // 원들이 마우스 쪽으로 최대 12px 기운다(가까운 원이 더 많이, 용수철처럼 돌아온다). 원에 0.11초 올려 두면 그 원으로
  function whatFrame(t, dt) {
    var live = onlyAt(WHAT) && W3.picked, M = D.mouse, box = ringBox.getBoundingClientRect(), k = K();
    var hov = -1, best = 9;
    rings.forEach(function (r, i) {
      var g = rg(i), cx = box.left + g.x, cy = box.top + g.y, gx = 0, gy = 0, T = W3.tilt[i];
      if (live && M.at && t - M.at < 4000) {
        var dx = M.x - cx, dy = M.y - cy, d = Math.hypot(dx, dy);
        if (d > 1) { var amt = 12 * k * Math.exp(-d / (g.R * 3.2)) * Math.min(1, d / 30); gx = dx / d * amt; gy = dy / d * amt; }
        var q = d / (g.R * SC(i));
        if (q < 1 && q < best) { best = q; hov = i; }
      }
      var ax = 120 * (gx - T.x) - 12 * T.vx, ay = 120 * (gy - T.y) - 12 * T.vy;
      T.vx += ax * dt; T.vy += ay * dt; T.x += T.vx * dt; T.y += T.vy * dt;
      if (Math.abs(T.x) < 0.02 && Math.abs(T.vx) < 0.02 && !gx) T.x = T.vx = 0;
      if (Math.abs(T.y) < 0.02 && Math.abs(T.vy) < 0.02 && !gy) T.y = T.vy = 0;
      r.style.translate = T.x || T.y ? T.x.toFixed(2) + 'px ' + T.y.toFixed(2) + 'px' : '';
    });
    if (hov !== W3.hov) { W3.hov = hov; W3.hovAt = t; W3.hovDone = false; }
    if (live && hov >= 0 && !W3.hovDone && hov !== W3.sel && t - W3.hovAt >= 110 && M.at > W3.hovAt - 200) select(hov);
  }

  /* ───────── 3-5. 화면 4: 원 네 개가 퍼진다(대표 11-14, 사진 화면을 바꿈) ───────── */
  var fRings = $$('.four .fr'), fText = $$('.four .ft');
  // 하는 일 원 네 개의 지금 자리(창 기준). visual이면 기울기·커짐까지 든 실제 보이는 자리
  function ringSpots(visual) {
    var box = ringBox.getBoundingClientRect();
    return rings.map(function (r, i) {
      if (visual) { var b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, R: b.width / 2 }; }
      var g = rg(i); return { x: box.left + g.x, y: box.top + g.y, R: g.R };
    });
  }
  // 원 테두리 굵기를 원 크기에 맞춰 1px로
  function ringStroke() {
    rings.forEach(function (r) { var c = r.querySelector('.rl circle'); if (c && r.offsetWidth) c.style.strokeWidth = (100 / (r.offsetWidth + 2)).toFixed(3); });
  }
  // 넘김 3→4(1.2초): 하는 일 화면이 0.26초에 걷히면 같은 자리에 원 네 개가 남고, 0.12초부터 원마다 0.05초 간격으로 0.9초 동안
  // 제 칸으로 퍼지며 작아진다. 그 뒤 원 아래 글이 왼쪽 칸부터 떠오른다.
  // 되돌아갈 때(1.2초): 글이 0.2초에 사라지고, 원들이 오른쪽부터 하는 일 자리로 모여 겹친 뒤 이 화면이 걷혀 하는 일(마지막 원 고름)이 보인다.
  // 제목 WHAT WE DO는 두 화면에 같은 자리라, 하는 일 쪽 제목을 처음부터 떠 있게 둔다(걷히는 동안 제목이 꺼졌다 다시 떠오르지 않게)
  function spread(back, fromEl) {
    var spots = ringSpots(true), anims = [];
    four.classList.add('fly');
    fRings.forEach(function (r, i) {
      var b = r.getBoundingClientRect(), s = spots[i], R = b.width / 2;
      var at = 'translate(' + (s.x - b.left - R).toFixed(1) + 'px, ' + (s.y - b.top - b.height / 2).toFixed(1) + 'px) scale(' + (s.R / R).toFixed(3) + ')';
      if (!back) anims.push(anim(r, [{ transform: at }, { transform: 'none' }], { duration: 900, delay: 120 + i * 50, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' }));
      else anims.push(anim(r, [{ transform: 'none' }, { transform: at }], { duration: 850, delay: (3 - i) * 50, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' }));
    });
    // 하는 일의 원(글자 자리가 달라 겹쳐 보인다)은 0.1초에 먼저 걷고, 나머지는 0.26초에
    if (!back) {
      anims.push(anim(ringBox, [{ opacity: 1 }, { opacity: 0 }], { duration: 100, easing: 'ease-out', fill: 'both' }));
      anims.push(anim(fromEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'both' }));
    }
    else {
      fText.forEach(function (el) { anims.push(anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'both' })); });
      anims.push(anim(fromEl, [{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], { duration: 1200, fill: 'both' }));
      var tt = $('.what .section-title');
      tt.style.transition = 'none'; what.classList.add('in'); void tt.offsetWidth; tt.style.transition = '';
    }
    return anims;
  }
  // 둥근 가림(mask). 반지름은 등록한 CSS 값(--g0)을 움직여 바꾼다(마지막 화면 넘김). 못 쓰는 브라우저는 공통 넘김(아래에서 덮기)
  var maskOK = false;
  try {
    var gm = 'radial-gradient(circle at 5px 5px, #000 4px, transparent 5px)';
    if (window.CSS && CSS.registerProperty && (CSS.supports('mask-image', gm) || CSS.supports('-webkit-mask-image', gm))) {
      CSS.registerProperty({ name: '--g0', syntax: '<length>', inherits: false, initialValue: '0px' });
      maskOK = true;
    }
  } catch (e) { maskOK = false; }
  function setMask(el, m) { el.style.webkitMaskImage = m; el.style.maskImage = m; }
  function hole(x, y, v) { return 'radial-gradient(circle at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px, #000 calc(' + v + ' - 1px), transparent ' + v + ')'; }
  var cover = function (x, y) { var W = window.innerWidth, H = window.innerHeight; return Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) + 4; };

  /* ───────── 3-6. 과정: 겹 원 ───────── */
  var steps = $$('.step'), stepList = $('.steps');
  var orbits = steps.map(function (s) { var r = $$('.o', s).map(function (c) { return Number(c.getAttribute('r')); }); return { el: s, svg: s.querySelector('.orbit'), os: $$('.o', s), small: r, base: r, vb: 120, p: 0, hot: false, next: 0 }; });
  // PC(한 화면씩)는 반지름 24·44·64·84(상자 200), 휴대폰·작은 창은 정지 시안과 같은 14·26·38·50(상자 120). 007 검토로 1.7배
  var BIG = [24, 44, 64, 84];
  function orbitMode() {
    var big = D.on;
    orbits.forEach(function (o) {
      o.base = big ? BIG.slice(0, o.os.length) : o.small; o.vb = big ? 200 : 120;
      o.svg.setAttribute('viewBox', big ? '-100 -100 200 200' : '-60 -60 120 120');
      o.os.forEach(function (c, j) { c.setAttribute('r', o.base[j]); });
    });
  }
  function procReset() {
    clearT('proc');
    snap(stepList, function () { steps.forEach(function (s) { s.classList.remove('on', 'hot'); }); });
    stepList.classList.remove('focus');
    orbits.forEach(function (o) { o.hot = false; });
  }
  // 들어올 때: 0.48초 뒤부터 0.36초 간격으로 한 단계씩. 원은 안쪽부터 한 바퀴씩(겹마다 0.7초, 0.08초 간격), 가로 선은 1.44초에 찬다
  function procPlay(instant) {
    procReset();
    // 바로 다 켤 때(문의에서 되돌아올 때)는 가로 선도 바로 찬다
    if (instant) { snap(proc, function () { proc.classList.add('in'); snap(stepList, function () { steps.forEach(function (s) { s.classList.add('on'); }); }); }); return; }
    steps.forEach(function (s, i) { later('proc', function () { s.classList.add('on'); }, 480 + i * 360); });
  }
  function orbitCenter(i) { var b = orbits[i].svg.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, s: b.width / orbits[i].vb }; }
  // 마우스가 표시 가운데에서 294px 안이면(바깥 원 가장자리에서 210px, 처음 값 260px과 같은 거리) 그 단계의 원 사이가 벌어지고(최대 +20%, 원 크기에 비례) 밝아진다.
  // 올려 두면 원이 퍼져 나가고(272px까지 0.9초, 1.2초마다. 처음 160px의 1.7배) 나머지는 38%.
  // GROW 표시는 3초에 5%씩 커졌다 작아진다(다음 넘김의 예고)
  // 휴대폰(마우스 없음): PC에서 단계에 마우스를 올린 것을 모션그래픽으로. 내리는 동안 원 표시가 화면 높이 30~70%에 들어온 단계 하나가
  // 원 사이가 벌어지며 밝아지고, 1.2초마다 원이 퍼져 나가고, 나머지 단계는 옅어진다(대표 11-14 "PC와 같은 효과를 모션그래픽으로")
  var mHot = -1;
  function procMobile() {
    var on = !fine && !reduce && !D.on && D.flowOn(), vh = window.innerHeight, best = -1, bd = 1e9;
    if (on) orbits.forEach(function (o, i) { var c = orbitCenter(i), d = Math.abs(c.y - vh / 2); if (c.y > vh * 0.3 && c.y < vh * 0.7 && d < bd) { bd = d; best = i; } });
    if (best === mHot) return;
    mHot = best;
    orbits.forEach(function (o, i) { o.hot = i === best; if (o.hot) o.next = 0; steps[i].classList.toggle('hot', i === best); });
    stepList.classList.toggle('focus', best >= 0);
  }
  function procFrame(t, dt) {
    var live = D.on ? D.cur === PROC && !D.trans : true, M = D.mouse, k = K();
    if (!fine) procMobile();
    orbits.forEach(function (o, i) {
      var c = orbitCenter(i), want = 0;
      if (live && fine && M.at && t - M.at < 4000) { var d = Math.hypot(M.x - c.x, M.y - c.y); want = clamp(1 - d / (294 * k), 0, 1); }
      else if (!fine && i === mHot) want = 1;
      o.p += (want - o.p) * lag(dt, 0.25);
      var br = i === 3 ? 0.025 * (1 - Math.cos(t / 3000 * Math.PI * 2)) : 0;
      o.os.forEach(function (circ, j) { circ.setAttribute('r', (o.base[j] * (1 + 0.2 * o.p * (j + 1) / o.os.length + br)).toFixed(2)); circ.style.strokeOpacity = (0.72 + 0.28 * o.p).toFixed(3); });
      if (o.hot && live && t >= o.next) { o.next = t + 1200; ripple(c.x, c.y, 0.9, 272 * k, 0.7, { must: true, w: 1.2 }); }
    });
  }
  steps.forEach(function (s, i) {
    s.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !D.on) return;
      orbits[i].hot = true; orbits[i].next = 0; s.classList.add('hot'); stepList.classList.add('focus');
    });
    s.addEventListener('pointerleave', function () { orbits[i].hot = false; s.classList.remove('hot'); if (!orbits.some(function (o) { return o.hot; })) stepList.classList.remove('focus'); });
    s.addEventListener('click', function () { if (!D.on) { var c = orbitCenter(i); ripple(c.x, c.y, 0.9, 160, 0.7, { must: true, w: 1.2 }); } });
  });

  /* ───────── 3-7. 넘김 5→6: GROW의 가장 바깥 원에 흰색이 차고, 그 원이 계속 커져 화면 전체를 덮는다 ───────── */
  var trails = $$('.trail');
  function clearGrow() { setMask(endScene, ''); clearT('grow'); }
  function grow(back) {
    clearGrow();
    var c = orbitCenter(3), r0 = orbits[3].base[3] * c.s * (1 + 0.2 * orbits[3].p), R = cover(c.x, c.y), anims = [];
    setMask(endScene, hole(c.x, c.y, 'var(--g0)'));
    endScene.style.zIndex = '3';
    // 처음 0.25초는 천천히(바깥 원 → 1.6배), 그 뒤 빠르게. 모두 1.1초
    anims.push(anim(endScene, [
      { '--g0': r0.toFixed(1) + 'px', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
      { '--g0': (r0 * 1.6).toFixed(1) + 'px', offset: 250 / 1100, easing: 'cubic-bezier(0.55, 0, 0.75, 1)' },
      { '--g0': R.toFixed(0) + 'px' }
    ], { duration: 1100, fill: 'both', direction: back ? 'reverse' : 'normal' }));
    anims.push(anim(endScene, [{ opacity: 0 }, { opacity: 1, offset: 0.09 }, { opacity: 1 }], { duration: 1100, fill: 'both', direction: back ? 'reverse' : 'normal' }));
    if (!back) {
      // 흰 원 뒤로 0.15초, 0.3초 늦게 가는 회색 원 두 개(1px, 검정 14%)가 같은 자리에서 퍼져 나가며 사라진다
      trails.forEach(function (tr, i) {
        tr.style.width = tr.style.height = (r0 * 2).toFixed(1) + 'px';
        tr.style.left = (c.x - r0).toFixed(1) + 'px'; tr.style.top = (c.y - r0).toFixed(1) + 'px';
        anims.push(anim(tr, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(' + (R * 0.85 / r0).toFixed(2) + ')' }], { duration: 1100 - i * 120, delay: 150 + i * 150, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' }));
      });
      later('grow', function () { setMask(endScene, ''); }, 1110);
    } else {
      // 되돌아갈 때: 문의 문장·버튼이 0.25초에 사라진다. 검은 바닥글은 그대로 둔다(회사소개에서 지우면 번쩍였다)
      Array.prototype.forEach.call(endScene.children, function (ch) { if (ch.matches('.cta')) anims.push(anim(ch, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out', fill: 'both' })); });
    }
    return anims;
  }

  /* ───────── 스크롤하는 화면(휴대폰·작은 창, 3-8): 줄·단계·사진을 스크롤에 맞춰 ───────── */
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
  }

  /* ───────── 한 화면에 한 번 그리는 고리 ───────── */
  var lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    rippleFrame(t);
    if (!D.on || D.cur === INTRO || (D.trans && (D.trans.from === INTRO || D.trans.to === INTRO))) introFrame(t, dt);
    if (D.on && (D.cur === WHAT || (D.trans && (D.trans.from === WHAT || D.trans.to === WHAT)))) whatFrame(t, dt);
    if (!D.on || D.cur === PROC || (D.trans && (D.trans.from === PROC || D.trans.to === PROC))) procFrame(t, dt);
    if (!D.on) scrollFrame();
  }

  // 키보드 좌우 화살표: 하는 일 화면에서 원을 바꾼다(위아래는 공통 틀이 화면을 넘긴다)
  document.addEventListener('keydown', function (e) {
    if (!onlyAt(WHAT) || !W3.picked || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); select(Math.min(3, W3.sel + 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(Math.max(0, W3.sel - 1)); }
  });

  function sceneReset(n) {
    if (n === HERO) { heroReset(); if (!D.on) heroSeen = false; }
    if (n === INTRO && !D.flowOn()) introReset(); // 휴대폰 스크롤 반응은 스크롤 자리대로 둔다
    if (n === WHAT) {
      whatReset();
      [$('.what .section-title'), rowList].forEach(function (el) { el.getAnimations && el.getAnimations().forEach(function (a) { a.cancel(); }); });
    }
    if (n === FOUR) four.classList.remove('fly');
    if (n === PROC) procReset();
    if (n === END && !D.flowOn()) clearGrow(); // 휴대폰 스크롤 반응의 가림은 스크롤이 맡는다
  }
  if (!reduce) { introReset(); }
  D.setup({
    enter: function (n, scene, from) {
      if (n === HERO) heroPlay(false);
      if (n === INTRO) introPlay(false);
      if (n === WHAT) { if (from === FOUR && W3.picked) showRow(W3.sel, -1); else whatPlay(from, false); }
      if (n === PROC) procPlay(from === END);
    },
    reset: sceneReset,
    // 하는 일: 휠 한 번에 다음 원(네 개를 다 지나면 다음 화면). 원이 그려지는 동안(첫 원이 차기 전) 굴린 휠은 버린다.
    // 키보드 위아래는 화면을 넘긴다(원은 좌우 화살표)
    step: function (n, d, src) {
      if (n !== WHAT || src === 'key') return false;
      if (!W3.picked) return true;
      var t = W3.sel + d;
      if (t < 0 || t > 3) return false;
      select(t);
      return true;
    },
    // 스크롤하는 화면(설계 1-4): 구역이 화면 밖으로 완전히 나가면 처음 상태로 돌려, 다시 보일 때 원·낱말이 처음부터 다시 펼쳐진다
    unseen: sceneReset,
    seen: function (n, scene, instant) {
      if (n === HERO) { heroSeen = true; heroPlay(instant); }
      if (D.flowOn() && (n === INTRO || n === WHAT)) { if (n === WHAT) { rings.forEach(function (r) { r.classList.add('drawn'); }); flowRing(window.innerHeight); } return; } // 휴대폰 스크롤 반응(설계 12-3)이 맡는다
      if (n === INTRO) introPlay(instant);
      if (n === WHAT) { if (instant) { whatReset(); rings.forEach(function (r) { r.classList.add('drawn'); }); W3.picked = true; setSel(0); rings[0].classList.add('full'); } else whatPass(); }
    },
    move: function (from, to, fromEl, toEl) {
      if (from === WHAT && to === FOUR) return { dur: 1200, anims: spread(false, fromEl), light: 600, enter: 850 };
      if (from === FOUR && to === WHAT) {
        // 하는 일을 마지막 원이 골라진 상태로 먼저 놓고, 원 네 개가 그 자리로 모인다
        whatPlay(FOUR, true);
        return { dur: 1200, anims: spread(true, fromEl), light: 600, enter: 950 };
      }
      if (!maskOK) return null;
      if (from === PROC && to === END) return { dur: 1100, anims: grow(false), light: 700, enter: 560 };
      if (from === END && to === PROC) { procPlay(true); return { dur: 1100, anims: grow(true), light: 420, enter: 380 }; }
      return null;
    },
    start: function () { startGL(); clearGrow(); orbitMode(); rsize(); ringStroke(); },
    stop: function () {
      clearGrow();
      rings.forEach(function (r, i) { var T = W3.tilt[i]; T.x = T.y = T.vx = T.vy = 0; r.style.translate = ''; });
      lens.style.opacity = '0';
      orbitMode(); startGL(); rsize(); ringStroke();
    }
  });
  orbitMode();

  /* ───────── 휴대폰·태블릿·좁힌 창: PC 반응을 스크롤에 묶는다(설계 12-3, 지시서 015). 내리는 만큼 진행, 올리면 거꾸로 ─────────
     소개: 소개 구역 위쪽 85% → 35% 동안 둥근 창 하나가 문장 왼쪽 위에서 오른쪽 아래로 지나가고, 창이 지나간 낱말부터 밝아진다
     하는 일: 네 줄 가운데 화면 가운데에 가장 가까운 줄의 원에 흰색이 찬다. 줄이 바뀌면 흰색이 겹친 자리를 지나 옮겨 간다(PC와 같은 모양)
     흰 문의 구역: 구역 위쪽 92% → 40% 동안 과정 마지막 단계(GROW) 표시의 바깥 원 자리에서 흰 원이 커져 덮는다. 뒤로 0.15·0.3 늦게 가는 회색 원 두 겹
     (사진의 "원 네 개가 창이 된다"는 위 scrollFrame이 한다) */
  function flowGrow(q, vh) {
    if (q >= 1) { setMask(endScene, ''); trails.forEach(function (tr) { tr.style.opacity = '0'; }); return; }
    var e = endScene.getBoundingClientRect(), c = orbitCenter(3), r0 = orbits[3].base[3] * c.s;
    var x = c.x - e.left, y = c.y - e.top, W = e.width, Hv = vh * 0.6 - y;
    var R = Math.hypot(Math.max(x, W - x), Math.max(0, Hv)) + 4;
    var u = function (d) { return q <= d ? 0 : easeInOut(clamp((q - d) / (1 - d), 0, 1)); };
    var rw = q <= 0 ? 0 : r0 + (R - r0) * q; // 흰 원은 고르게 커진다(처음이 느리면 원이 구역 위쪽 가장자리에 닿기 전이라 한참 안 보였다)
    setMask(endScene, hole(x, y, Math.max(0.5, rw).toFixed(1) + 'px'));
    // 회색 원 두 겹(1px, 검정 14%): 흰 원보다 0.15·0.3 늦게 커지며 흐려진다
    var pb = trails[0] && trails[0].offsetParent ? trails[0].offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
    trails.forEach(function (tr, i) {
      var k = u(0.15 * (i + 1)), r = r0 + (R * 0.85 - r0) * k;
      if (k <= 0 || k >= 1) { tr.style.opacity = '0'; return; }
      tr.style.width = tr.style.height = (r * 2).toFixed(1) + 'px';
      tr.style.left = (c.x - pb.left - r).toFixed(1) + 'px'; tr.style.top = (c.y - pb.top - r).toFixed(1) + 'px';
      tr.style.opacity = (1 - k).toFixed(3);
    });
  }
  function flowRing(vh) {
    var hh = header.getBoundingClientRect().bottom, mid = hh + (vh - hh) / 2, best = -1, bd = 1e9;
    var box = rowList.getBoundingClientRect();
    if (box.bottom < hh || box.top > vh) return;
    rows.forEach(function (r, i) { var b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    if (!W3.picked) { W3.picked = true; rings.forEach(function (r) { r.classList.add('drawn'); }); setSel(best); flow(-1, best, 600); }
    else if (best !== W3.sel) select(best);
  }
  function flowIntro(vh) {
    var p = D.span(intro, 0.85, 0.35, vh), r = introH.getBoundingClientRect();
    var ox = r.left - 24, oy = r.top - 12, dx = r.right - ox, dy = r.bottom - oy, L2 = dx * dx + dy * dy;
    var c = -0.08 + 1.16 * p; // 둥근 창 가운데의 자리(문장 대각선 위의 비율)
    wds.forEach(function (w) {
      var b = w.getBoundingClientRect(), t = ((b.left + b.width * 0.3 - ox) * dx + (b.top + b.height / 2 - oy) * dy) / L2;
      w.classList.toggle('on', p >= 1 || (p > 0 && t <= c + 0.04));
    });
    if (p >= 0.8) introLit();
    var R = Math.max(40, window.innerWidth * 0.13), a = p <= 0 || p >= 1 ? 0 : Math.min(1, p / 0.1, (1 - p) / 0.1);
    lens.style.opacity = a.toFixed(3);
    if (a > 0) {
      var pr = lens.offsetParent ? lens.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      lens.style.width = lens.style.height = (R * 2).toFixed(1) + 'px';
      lens.style.transform = 'translate3d(' + (ox + dx * c - pr.left - R).toFixed(1) + 'px,' + (oy + dy * c - pr.top - R).toFixed(1) + 'px,0)';
    }
  }
  D.flow(function (vh, on) {
    if (!on) { lens.style.opacity = '0'; trails.forEach(function (tr) { tr.style.opacity = '0'; }); return; }
    flowIntro(vh);
    flowRing(vh);
    flowGrow(D.spanEnd(endScene, 0.92, 0.4, vh), vh);
  });

  if (reduce) return;
  rsize();
  ringStroke();
  startGL();
  var rt = 0;
  window.addEventListener('resize', function () { rsize(); clearTimeout(rt); rt = setTimeout(ringStroke, 120); });
  requestAnimationFrame(frame);
})();
