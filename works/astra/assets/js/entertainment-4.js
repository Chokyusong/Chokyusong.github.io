/* 엔터테인먼트 3판 — 밝은 스튜디오. 넘기기·떠오르기·버튼 끌림·배율은 공통 틀(/works/astra/assets/js/deck.js).
   이 쪽이 하는 일: 첫 화면 둘러보기 켜고 끄기, 네 분야 펼치기, 지원 내용 큰 숫자(들어오면 00→10, 올린 항목으로 바뀜),
   포토카드(부채처럼 펼침, 2초마다 넘김, 앞 카드 기울기·빛), 과정 금빛 선, 과정 → 문의 "조명 꺼짐" 넘김, 마우스 조명. */
(function () {
  var D = window.Deck, $ = D.$, $$ = D.$$, reduce = D.reduce, anim = D.anim;
  var root = document.documentElement;
  var scenes = $$('.scene');
  var HERO = 0, NET = 1, SUP = 2, CARDS = 3, PROC = 4, END = 5;
  var hero = scenes[HERO];
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var narrow = window.matchMedia('(max-width: 900px)');
  var easeOut = function (u) { return 1 - Math.pow(1 - u, 3); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var timers = {};
  function later(k, fn, ms) { (timers[k] = timers[k] || []).push(setTimeout(fn, ms)); }
  function clearT(k) { (timers[k] || []).forEach(clearTimeout); timers[k] = []; }

  /* ── 첫 화면: 떠나 있는 동안 둘러보기를 멈추고, 돌아오면 첫 장면부터 ── */
  function tour(on) { hero.classList.toggle('tour-off', !on); }

  var now = function () { return performance.now(); };
  /* ───────── 화면 1 제목: LED 화소로 켜졌다가 또렷한 글자로 맺힌다(4-3, 어두운 판에서 되살림 11-14) ─────────
     글자마다 실제 자리를 재서 보이지 않는 그림판에 같은 글꼴로 그리고, 점 간격 칸마다 글자가 덮은 넓이를 읽어 점을 만든다.
     PC: 굵은 점(간격 = 글자 크기의 21%)이 왼쪽부터 0.35초에 켜짐 → 0.8초 동안 두 번 쪼개짐(1/2, 1/4, 단계마다 0.25초 겹침) → 0.25초에 실제 글자로.
     줄마다, 둘째 줄은 0.18초 늦게. 휴대폰은 한 번만 쪼개지고 0.9초 */
  var h1 = $('h1', hero), pxMasks = [], pxCv = document.createElement('canvas'), pc = pxCv.getContext('2d');
  pxCv.className = 'hero-px'; pxCv.setAttribute('aria-hidden', 'true'); hero.appendChild(pxCv);
  var PXT = {
    pc: { delay: 800, lag: 180, reveal: 350, splits: [[450, 700], [850, 1100]], fade: [1150, 1400], ks: [1, 0.5, 0.25] },
    mobile: { delay: 500, lag: 120, reveal: 300, splits: [[330, 580]], fade: [650, 900], ks: [1, 0.5] }
  };
  var PX = { run: 0, t0: 0, T: null, levels: null, rows: null, ox: 0, oy: 0, fontOK: false, raf: 0 };
  if (!reduce) { h1.classList.add('px'); hero.classList.add('px-on'); }
  var pxFont = (document.fonts && document.fonts.load) ? document.fonts.load('500 66px "Noto Serif KR"', h1.textContent).then(function () { PX.fontOK = true; }, function () { PX.fontOK = true; }) : (PX.fontOK = true, null);
  function pxLit(on, instant) { pxMasks.forEach(function (m) { m.classList.toggle('lit', on); m.classList.toggle('now', !!instant); }); hero.classList.toggle('px-done', on); }
  function pxStop() { PX.run++; cancelAnimationFrame(PX.raf); pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, pxCv.width, pxCv.height); pxCv.style.visibility = 'hidden'; }
  function pxReset() { pxStop(); pxLit(false); }
  function pxShow() { pxStop(); pxLit(true, true); }
  function smooth(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function pxBuild(T) {
    var cs = getComputedStyle(h1), fs = parseFloat(cs.fontSize), s0 = fs * 0.21;
    var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
    var hb = hero.getBoundingClientRect(), hr = h1.getBoundingClientRect(), pad = Math.ceil(s0);
    var cw = Math.ceil(hr.width + pad * 2), ch = Math.ceil(hr.height + pad * 2), ox = hr.left - pad, oy = hr.top - pad;
    // 글자마다 자리(화면에 실제로 놓인 곳)를 재서 줄(보이는 줄)로 묶는다
    var rng = document.createRange(), rows = [];
    pxMasks.forEach(function (m, li) {
      var w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), node;
      while ((node = w.nextNode())) {
        for (var i = 0; i < node.data.length; i++) {
          if (/\s/.test(node.data[i])) continue;
          rng.setStart(node, i); rng.setEnd(node, i + 1);
          var r = rng.getBoundingClientRect(); if (!r.width) continue;
          var row = null;
          for (var k = 0; k < rows.length; k++) if (rows[k].li === li && Math.abs(rows[k].top - r.top) < fs * 0.5) { row = rows[k]; break; }
          if (!row) { row = { li: li, top: r.top, bottom: r.bottom, left: r.left, right: r.right, ch: [] }; rows.push(row); }
          row.left = Math.min(row.left, r.left); row.right = Math.max(row.right, r.right); row.bottom = Math.max(row.bottom, r.bottom);
          row.ch.push({ c: node.data[i], x: r.left, y: r.top });
        }
      }
    });
    // 보이지 않는 그림판(2배)에 같은 글꼴로 글자마다 그 자리에 그린다
    var q = 2, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = cw * q; c.height = ch * q;
    x.scale(q, q); x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    var mt = x.measureText('가'), asc = mt.fontBoundingBoxAscent || fs * 1.16;
    rows.forEach(function (row) { row.ch.forEach(function (o) { x.fillText(o.c, o.x - ox, o.y - oy + asc); }); });
    var d = x.getImageData(0, 0, c.width, c.height).data, iw = c.width + 1, sat = new Float32Array(iw * (c.height + 1));
    for (var yy = 0; yy < c.height; yy++) {
      var run = 0;
      for (var xx = 0; xx < c.width; xx++) { run += d[(yy * c.width + xx) * 4 + 3] / 255; sat[(yy + 1) * iw + xx + 1] = sat[yy * iw + xx + 1] + run; }
    }
    function area(x0, y0, x1, y1) {
      x0 = clamp(Math.round(x0 * q), 0, c.width); x1 = clamp(Math.round(x1 * q), 0, c.width); y0 = clamp(Math.round(y0 * q), 0, c.height); y1 = clamp(Math.round(y1 * q), 0, c.height);
      var n = (x1 - x0) * (y1 - y0); if (n <= 0) return 0;
      return (sat[y1 * iw + x1] - sat[y0 * iw + x1] - sat[y1 * iw + x0] + sat[y0 * iw + x0]) / n;
    }
    // 단계마다 점 격자. 칸을 글자가 덮은 넓이로 점을 켠다. 가장 굵은 단계는 켜짐·꺼짐만(멀리서 본 LED 글자처럼 거칠게)
    var levels = T.ks.map(function (kk, li) {
      var sp = s0 * kk, dots = [], first = li === 0;
      for (var gy = sp / 2; gy < ch; gy += sp) for (var gx = sp / 2; gx < cw; gx += sp) {
        var a = area(gx - sp / 2, gy - sp / 2, gx + sp / 2, gy + sp / 2);
        if (a < (first ? 0.2 : 0.12)) continue;
        var ry = gy + oy, ri = 0, best = 1e9;
        rows.forEach(function (row, k) { var m = ry < row.top ? row.top - ry : ry > row.bottom ? ry - row.bottom : 0; if (m < best) { best = m; ri = k; } });
        var row = rows[ri], u = (gx + ox - row.left) / Math.max(1, row.right - row.left);
        dots.push(gx, gy, first ? 1 : Math.min(1, a * 2.6), ri, clamp(u, 0, 1));
      }
      return { r: sp * 0.36, dots: dots };
    });
    var dpr2 = Math.min(window.devicePixelRatio || 1, 2);
    pxCv.width = Math.round(cw * dpr2); pxCv.height = Math.round(ch * dpr2);
    pxCv.style.width = cw + 'px'; pxCv.style.height = ch + 'px';
    pxCv.style.transform = 'translate(' + (ox - hb.left).toFixed(1) + 'px,' + (oy - hb.top).toFixed(1) + 'px)';
    PX.levels = levels; PX.rows = rows; PX.dpr = dpr2;
  }
  // 단계 k의 세기: 들어와서(0단계는 왼쪽부터 켜짐) 다음 단계가 들어오는 동안 빠지고, 마지막 단계는 실제 글자가 나오는 동안 빠진다
  //   겹쳐 바뀔 때 새 단계가 먼저 다 켜지고(구간의 앞 60%) 앞 단계가 늦게 빠진다(뒤 60%). 둘이 같이 반쯤 흐려져 제목이 어두워 보이지 않게
  function pxLevelA(T, k, u) {
    var w;
    var a = k === 0 ? 1 : (w = T.splits[k - 1], smooth((u - w[0]) / ((w[1] - w[0]) * 0.6)));
    var out = k < T.splits.length ? (w = T.splits[k], smooth((u - w[0] - (w[1] - w[0]) * 0.4) / ((w[1] - w[0]) * 0.6))) : clamp((u - T.fade[0]) / (T.fade[1] - T.fade[0]), 0, 1);
    return a * (1 - out);
  }
  var BK = 10, buckets = [];
  function pxFrame(id) {
    if (id !== PX.run) return;
    while (buckets.length <= BK) buckets.push([]);
    var T = PX.T, t = now() - PX.t0, done = true;
    var lineU = pxMasks.map(function (m, li) { return t - li * T.lag; });
    lineU.forEach(function (u, li) {
      if (u < T.fade[1] + 40) done = false;
      if (u >= T.fade[0] && !pxMasks[li].classList.contains('lit')) { pxMasks[li].classList.add('lit'); pxMasks[li].classList.remove('now'); }
    });
    if (pxMasks.every(function (m) { return m.classList.contains('lit'); })) hero.classList.add('px-done');
    pc.setTransform(PX.dpr, 0, 0, PX.dpr, 0, 0);
    pc.clearRect(0, 0, pxCv.width, pxCv.height);
    pc.fillStyle = '#fff';
    PX.levels.forEach(function (L, k) {
      var dots = L.dots, j, n;
      for (j = 0; j <= BK; j++) buckets[j].length = 0;
      for (n = 0; n < dots.length; n += 5) {
        var u = lineU[PX.rows[dots[n + 3]].li];
        if (u <= 0) continue;
        var la = pxLevelA(T, k, u);
        if (k === 0) la *= clamp((u / T.reveal - dots[n + 4] * 0.85) / 0.15, 0, 1);
        var a = la * dots[n + 2];
        if (a < 0.03) continue;
        buckets[Math.round(a * BK)].push(dots[n], dots[n + 1]);
      }
      for (j = 1; j <= BK; j++) {
        var b = buckets[j]; if (!b.length) continue;
        pc.globalAlpha = j / BK; pc.beginPath();
        for (n = 0; n < b.length; n += 2) { pc.moveTo(b[n] + L.r, b[n + 1]); pc.arc(b[n], b[n + 1], L.r, 0, 6.2832); }
        pc.fill();
      }
    });
    pc.globalAlpha = 1;
    if (done) { pxStop(); pxLit(true); return; }
    PX.raf = requestAnimationFrame(function () { pxFrame(id); });
  }
  function pxPlay(mobile) {
    if (reduce) return;
    pxMasks = $$('.mask', h1);
    pxReset();
    var id = PX.run, T = PX.T = mobile ? PXT.mobile : PXT.pc, at = now();
    function go() {
      if (id !== PX.run) return;
      try { pxBuild(T); } catch (e) { pxShow(); return; }
      PX.t0 = at + T.delay; pxCv.style.visibility = '';
      PX.raf = requestAnimationFrame(function () { pxFrame(id); });
    }
    if (PX.fontOK || !pxFont) go();
    else {
      // 글꼴이 늦으면 2.5초까지 기다리고, 그래도 없으면 글을 그냥 보인다
      var giveUp = setTimeout(function () { if (id === PX.run) pxShow(); }, 2500);
      pxFont.then(function () { clearTimeout(giveUp); if (id === PX.run) { at = Math.max(at, now() - T.delay + 200); go(); } });
    }
  }


  /* ── 네 분야: 올린 줄(또는 누른 줄)만 펼쳐진다. 들어오면 첫 줄이 펼쳐진다 ── */
  var rowsBox = $('.le-rows'), rows = $$('.le-row');
  rows.forEach(function (r) {
    var name = $('.le-name', r).textContent, f = document.createElement('span'), one = '<b>' + (name + ' · ').repeat(3) + '</b>';
    f.className = 'le-flow'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = one + one;
    r.insertBefore(f, r.firstChild);
  });
  function openRow(r) {
    rows.forEach(function (x) { var o = x === r; x.classList.toggle('open', o); $('.le-row-head', x).setAttribute('aria-expanded', String(o)); });
  }
  function anyOpen() { return rows.some(function (r) { return r.classList.contains('open'); }); }
  rows.forEach(function (r) {
    r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { openRow(r); rowsBox.classList.add('focus'); } });
    $('.le-row-head', r).addEventListener('click', function () { openRow(r); });
  });
  rowsBox.addEventListener('pointerleave', function () { rowsBox.classList.remove('focus'); });
  function netPlay(instant) {
    clearT('net');
    if (instant || reduce) { if (!anyOpen()) openRow(rows[0]); return; }
    later('net', function () { if (!anyOpen()) openRow(rows[0]); }, 1050);
  }
  function netReset() { clearT('net'); openRow(null); rowsBox.classList.remove('focus'); }

  /* ── 지원 내용: 들어오면 큰 숫자가 00에서 10까지 센다(0.9초). 항목에 올리면 그 번호·이름·원문 전체로 바뀐다 ── */
  var items = $$('.le-item'), box = $('.le-count'), big = $('#supBig'), cap = $('#supCap'), det = $('#supDetail');
  var supCur = '10', supT = null, countT = 0;
  items.forEach(function (li, i) { li.style.setProperty('--i', i); });
  // 계기판 숫자: 십의 자리 띠(0~9), 일의 자리 띠(0~9 다음에 0 하나 더 — 00에서 10으로 셀 때 한 바퀴 돌아 0에 멈추게)
  var strips = $$('.strip', big), tensS = strips[0], onesS = strips[1], onesAt = 0;
  big.setAttribute('aria-label', '10');
  function roll(s, k, dur, delay) {
    s.style.transition = dur ? 'transform ' + dur + 's cubic-bezier(0.2, 0.75, 0.2, 1) ' + (delay || 0) + 's' : 'none';
    s.style.transform = 'translateY(' + (-k) + 'em)';
  }
  function setNum(n, how) {
    var t = +n[0], o = +n[1];
    if (how === 'count') { roll(tensS, t, 0.5, 0.95); roll(onesS, 10, 1.4, 0.05); onesAt = 10; }
    else if (how === 'snap') { roll(tensS, t, 0); onesAt = o; roll(onesS, o, 0); }
    else { if (!(o === 0 && onesAt === 10)) onesAt = o; roll(tensS, t, 0.6); roll(onesS, onesAt, 0.7); }
    big.setAttribute('aria-label', n);
  }
  function supShow(n, c, d) {
    if (n === supCur) return;
    supCur = n; clearTimeout(countT);
    setNum(n);
    clearTimeout(supT); box.classList.add('swap');
    supT = setTimeout(function () {
      words(cap, c); words(det, d);
      det.classList.remove('draw'); if (d) { void det.offsetWidth; det.classList.add('draw'); }
      box.classList.remove('swap');
    }, 220);
  }
  // 낱말마다 감싸 차례로 떠오르게 한다(--w가 차례 번호)
  function words(el, text) {
    el.textContent = '';
    text.split(' ').forEach(function (t, k) {
      if (k) el.appendChild(document.createTextNode(' '));
      var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--w', k); s.textContent = t; el.appendChild(s);
    });
  }
  // 목록 번호는 같은 번호 두 개를 세로로 쌓아 굴리고, 제목은 같은 글을 금빛 겹(data-t)으로 얹는다. 번호 원문은 data-n에 둔다
  items.forEach(function (li) {
    var num = $('.le-item-num', li), n = num.textContent.trim();
    li.dataset.n = n;
    num.innerHTML = '<span class="nr"><span><i>' + n + '</i><i aria-hidden="true">' + n + '</i></span></span>';
    $('h3', li).setAttribute('data-t', $('h3', li).textContent);
  });
  // 옅은 금빛이 올린 항목으로 미끄러진다. 처음 나타날 때는 그 자리에서 바로
  var hl = $('.le-sup-hl'), supList = $('.le-sup-list');
  function hlTo(li) {
    var first = !hl.classList.contains('on');
    if (first) hl.style.transition = 'none';
    hl.style.width = li.offsetWidth + 'px'; hl.style.height = li.offsetHeight + 'px';
    hl.style.transform = 'translate(' + li.offsetLeft + 'px,' + li.offsetTop + 'px)';
    if (first) { void hl.offsetWidth; hl.style.transition = ''; }
    hl.classList.add('on');
  }
  items.forEach(function (li) {
    li.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      items.forEach(function (x) { x.classList.toggle('hot', x === li); });
      hlTo(li); supList.classList.add('focus');
      supShow(li.dataset.n, $('h3', li).textContent, $('.le-full', li).textContent);
    });
  });
  supList.addEventListener('pointerleave', function () { items.forEach(function (x) { x.classList.remove('hot'); }); hl.classList.remove('on'); supList.classList.remove('focus'); supShow('10', '가지 지원', ''); });
  // 들어오면 0.5초 뒤 00에서 10으로: 일의 자리가 한 바퀴 돌고, 마지막에 십의 자리가 1로 넘어간다
  function countUp() {
    clearTimeout(countT);
    if (reduce) { setNum('10', 'snap'); return; }
    countT = setTimeout(function () { setNum('10', 'count'); }, 500);
  }
  function supReset() {
    clearTimeout(countT); clearTimeout(supT);
    supCur = '10'; supPick = null; box.classList.remove('swap'); hl.classList.remove('on');
    items.forEach(function (x) { x.classList.remove('hot'); });
    setNum(reduce ? '10' : '00', 'snap'); cap.textContent = '가지 지원'; det.textContent = '';
  }

  /* ── 포토카드: 세다엔터 방식(가운데 한 장, 양옆 두 장씩 3°·6° 기울여 겹침, 누르면 앞으로).
     2초마다 다음 카드(대표 11-13). 들어오면 한 장에 모였다가 부채처럼 펼쳐진다. 앞 카드는 마우스 쪽으로 기울고 빛이 스친다 ── */
  // 사진·분야 글은 쪽의 숨긴 원본 .le-src(손님이 고치는 자리 entertainment.card-N.photo·card-field-N.title/body, 작업 지시서 021)에서 읽는다
  var leSrc = $('.le-src');
  var FIELD = [].map.call(leSrc.querySelectorAll('p'), function (p) { return { t: p.querySelector('b').textContent.trim(), s: p.querySelector('span').textContent.trim() }; });
  // 카드 사진: 밝은 여성 크리에이터 시안용 사진(ChatGPT 이미지로 만듦, 대표 11-13 "칙칙함 → 실제 사람처럼, 여성으로" → "인물 다양하게" → 11-14 "테마가 다 똑같고 AI 티, 실사처럼, 정말 예쁜 얼굴도 한두 개": 장소·색·장면이 다른 일곱 장). 실제 소속 크리에이터 사진이 오면 바꿀 자리
  var CARDS_SRC = [].map.call(leSrc.querySelectorAll('img'), function (im) { return [im.getAttribute('src'), Number(im.getAttribute('data-field')) || 0]; });
  var AUTO = 2000;
  var cardSc = scenes[CARDS], deckEl = $('#le-deck'), dotsEl = $('#le-dots'), capBox = $('.le-caption'), capT = $('.le-caption .t'), capS = $('.le-caption .s');
  var cardCur = 0, cardsOn = false, ready = false, autoT = null, capTimer = null, tilt = { x: 0, y: 0, tx: 0, ty: 0 }, tiltRaf = 0;
  var cards = CARDS_SRC.map(function (c, i) {
    var el = document.createElement('div');
    el.className = 'le-card'; el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.setAttribute('aria-label', FIELD[c[1]].t + ' 카드 ' + (i + 1));
    el.setAttribute('data-from-slot', 'entertainment.card-' + (i + 1) + '.photo');
    el.innerHTML = '<img src="' + c[0].replace(/"/g, '&quot;') + '" alt="" draggable="false" loading="lazy" decoding="async"><span class="tag"></span><span class="glare"></span>';
    el.querySelector('.tag').textContent = FIELD[c[1]].t;
    el.addEventListener('click', function () { if (i !== cardCur) cardGo(i); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cardGo(i); } });
    deckEl.insertBefore(el, deckEl.firstChild);
    var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', (i + 1) + '번째 카드');
    d.addEventListener('click', function () { cardGo(i); }); dotsEl.appendChild(d);
    return el;
  });
  var dots = dotsEl.children;
  function setCaption(instant) {
    var f = FIELD[CARDS_SRC[cardCur][1]];
    if (capT.textContent === f.t) return;
    clearTimeout(capTimer);
    if (instant || !capT.textContent) { capT.textContent = f.t; capS.textContent = f.s; capBox.classList.remove('swap'); return; }
    capBox.classList.add('swap');
    capTimer = setTimeout(function () { capT.textContent = f.t; capS.textContent = f.s; capBox.classList.remove('swap'); }, 260);
  }
  function place(fan) {
    var n = cards.length, small = window.innerWidth < 768, o1 = small ? 22 : 46, o2 = small ? 40 : 84;
    cards.forEach(function (el, i) {
      var d = i - cardCur; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      var a = Math.abs(d), s = d < 0 ? -1 : 1, t, z, op;
      if (d === 0) { t = 'translateX(0) scale(1) rotate(0deg)'; z = 10; op = 1; }
      else if (a === 1) { t = 'translateX(' + (s * o1) + 'px) scale(0.95) rotate(' + (s * 3) + 'deg)'; z = 9; op = 1; }
      else if (a === 2) { t = 'translateX(' + (s * o2) + 'px) scale(0.9) rotate(' + (s * 6) + 'deg)'; z = 8; op = 0.85; }
      else { t = 'translateX(0) scale(0.8)'; z = 7; op = 0; }
      el.style.transitionDelay = fan ? (0.15 + a * 0.13).toFixed(2) + 's' : '';
      el.style.zIndex = z; el.style.opacity = op; el.style.transform = t;
      el.classList.toggle('on', d === 0); el.style.pointerEvents = op ? '' : 'none';
    });
    for (var k = 0; k < dots.length; k++) dots[k].classList.remove('on');
    void dotsEl.offsetWidth; // 같은 막대가 처음부터 다시 차오르게
    dots[cardCur].classList.add('on');
    setCaption(fan); setAmb();
  }
  // 뒤 배경: 지금 카드 사진을 크게 흐려 옅게 깐다. 카드가 바뀌면 1.2초에 걸쳐 그 사진 색으로 바뀐다(가운데는 흰빛을 얹어 밝게)
  var amb = $$('.le-amb i'), ambOn = -1, ambK = 0;
  function setAmb() {
    if (ambOn === cardCur) return;
    ambOn = cardCur; ambK = 1 - ambK;
    amb[ambK].style.backgroundImage = 'url("' + CARDS_SRC[cardCur][0] + '")';
    amb[ambK].classList.add('on'); amb[1 - ambK].classList.remove('on');
  }
  // 한 장에 모은다(펼치기 전)
  function gather() {
    ready = false;
    cards.forEach(function (el, i) {
      el.style.transition = 'none'; el.style.transitionDelay = '';
      el.style.transform = 'translateY(26px) scale(0.9)'; el.style.opacity = i === cardCur ? '1' : '0'; el.style.zIndex = i === cardCur ? 10 : 7;
    });
    void deckEl.offsetWidth;
    cards.forEach(function (el) { el.style.transition = ''; });
  }
  function auto() { clearTimeout(autoT); if (cardsOn && !reduce && !drag) autoT = setTimeout(function () { cardGo(cardCur + 1); }, AUTO); }
  /* 셔플(대표 11-13): 다음으로 갈 때 앞 카드가 왼쪽 밖으로 빠졌다가 새 앞 카드 뒤로 들어가 왼쪽에 놓인다.
     이전으로 갈 때는 왼쪽 카드가 밖으로 빠졌다가 맨 위로 올라와 앞에 놓인다. 0.9초, 42% 지점에서 겹침 순서가 바뀐다. 이웃 카드로 갈 때만 */
  var TOSS = 900, tossA = null, tossEl = null, tossZ = 0, NO_T = 'opacity 0.5s, box-shadow 0.5s, filter 0.5s';
  function endToss() {
    if (!tossA) return;
    clearTimeout(tossZ); tossA.cancel(); tossEl.style.zIndex = tossEl.dataset.z; tossEl.style.transition = '';
    tossA = null; tossEl = null;
  }
  function toss(el, from, dir) {
    var to = el.style.transform;
    el.dataset.z = el.style.zIndex;
    el.style.zIndex = dir > 0 ? 11 : 8;
    var mid = 'translateX(-96%) translateY(-4%) rotate(-11deg) scale(1)';
    tossEl = el;
    tossA = el.animate([
      { transform: from, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
      { transform: mid, offset: 0.42, easing: 'cubic-bezier(0.55, 0, 0.2, 1)' },
      { transform: to }
    ], { duration: TOSS });
    tossZ = setTimeout(function () { el.style.zIndex = el.dataset.z; }, TOSS * 0.42);
    tossA.onfinish = endToss;
  }
  function cardGo(i, dir) {
    var n = cards.length; i = (i + n) % n;
    if (i === cardCur) { place(false); auto(); return; }
    var step = ((i - cardCur) % n + n) % n;
    if (!dir) dir = step <= n / 2 ? 1 : -1;
    endToss();
    var near = step === 1 || step === n - 1, el = near && !reduce ? (dir > 0 ? cards[cardCur] : cards[i]) : null;
    var from = el ? getComputedStyle(el).transform : null;
    if (el) el.style.transition = NO_T;
    cardCur = i; ready = true; place(false);
    if (el) toss(el, from, dir);
    auto();
  }
  function cardsStart(instant) {
    cardsOn = true; cardSc.classList.add('run'); clearT('cards');
    if (instant || reduce) { ready = true; place(false); auto(); loopTilt(); return; }
    gather();
    requestAnimationFrame(function () { place(true); });
    later('cards', function () { ready = true; cards.forEach(function (el) { el.style.transitionDelay = ''; }); auto(); }, 1100);
    loopTilt();
  }
  function cardsStop() { endToss(); cardsOn = false; ready = false; clearT('cards'); clearTimeout(autoT); cancelAnimationFrame(tiltRaf); cardSc.classList.remove('run', 'aim'); tilt.x = tilt.y = tilt.tx = tilt.ty = 0; }
  deckEl.querySelector('.prev').addEventListener('click', function () { cardGo(cardCur - 1); });
  deckEl.querySelector('.next').addEventListener('click', function () { cardGo(cardCur + 1); });
  deckEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); cardGo(cardCur - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); cardGo(cardCur + 1); }
  });
  var sx = 0;
  deckEl.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
  deckEl.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) cardGo(cardCur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }, { passive: true });
  // PC: 앞 카드를 잡아 끌면 따라오고, 70px 넘게 끌고 놓으면 넘어간다(왼쪽으로 = 다음). 덜 끌면 제자리로
  var drag = null, dragMoved = false;
  deckEl.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !ready || !e.target.closest('.le-card.on')) return;
    endToss(); clearTimeout(autoT); dragMoved = false;
    drag = { x: e.clientX, dx: 0, el: cards[cardCur] };
    drag.el.style.transition = NO_T; cardSc.classList.add('drag');
    deckEl.setPointerCapture(e.pointerId);
  });
  deckEl.addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.dx = e.clientX - drag.x; if (Math.abs(drag.dx) > 5) dragMoved = true;
    drag.el.style.transform = 'translateX(' + drag.dx.toFixed(1) + 'px) translateY(' + (-Math.min(Math.abs(drag.dx), 160) * 0.06).toFixed(1) + 'px) rotate(' + (drag.dx * 0.035).toFixed(2) + 'deg)';
  });
  function dragEnd() {
    if (!drag) return;
    var d = drag; drag = null; cardSc.classList.remove('drag');
    if (Math.abs(d.dx) > 70) cardGo(cardCur + (d.dx < 0 ? 1 : -1), d.dx < 0 ? 1 : -1);
    else { d.el.style.transition = ''; place(false); auto(); }
  }
  deckEl.addEventListener('pointerup', dragEnd);
  deckEl.addEventListener('pointercancel', dragEnd);
  deckEl.addEventListener('click', function (e) { if (dragMoved) { e.stopPropagation(); dragMoved = false; } }, true);
  cardSc.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = deckEl.getBoundingClientRect();
    tilt.tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 1.6), -1, 1);
    tilt.ty = clamp((e.clientY - (r.top + r.height / 2)) / r.height, -1, 1);
    cardSc.classList.add('aim');
  });
  cardSc.addEventListener('pointerleave', function () { tilt.tx = tilt.ty = 0; cardSc.classList.remove('aim'); });
  // 앞 카드 기울기: 마우스 쪽으로 최대 8°(세로 6°). 빛은 마우스 쪽 위에
  // 휴대폰(마우스 없음): PC와 같은 기울기·빛을 모션그래픽으로. 손가락 대신 앞 카드가 스스로 좌우 ±0.55, 위아래 ±0.35만큼
  // 천천히 기울고(가로 약 9초, 세로 약 12초 주기) 빛이 그쪽으로 스친다(대표 11-14)
  function loopTilt() {
    cancelAnimationFrame(tiltRaf);
    if (reduce) return;
    if (!fine) cardSc.classList.add('aim');
    (function f() {
      if (!cardsOn) return;
      if (!fine) { var q = performance.now() / 1000; tilt.tx = 0.55 * Math.sin(q * 0.7); tilt.ty = 0.35 * Math.sin(q * 0.52 + 1.3); }
      tilt.x += (tilt.tx - tilt.x) * 0.12; tilt.y += (tilt.ty - tilt.y) * 0.12;
      var on = cards[cardCur];
      if (ready && on && on !== tossEl && !drag) {
        on.style.transform = 'rotateY(' + (tilt.x * 8).toFixed(2) + 'deg) rotateX(' + (-tilt.y * 6).toFixed(2) + 'deg)';
        on.style.setProperty('--gx', (50 + tilt.x * 38).toFixed(1) + '%');
        on.style.setProperty('--gy', (30 + tilt.y * 30).toFixed(1) + '%');
      }
      tiltRaf = requestAnimationFrame(f);
    })();
  }
  place(false);

  /* ── 과정: 금빛 선이 1.9초에 그어지고, 선이 닿는 때에 맞춰 단계 점이 채워지며 글이 올라온다. 올린 단계만 또렷 ── */
  var stepList = $('.le-steps'), steps = $$('.le-step'), spark = $('.le-spark'), procRaf = 0;
  var easeIO = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  function procReset() {
    clearT('proc'); cancelAnimationFrame(procRaf);
    stepList.classList.remove('run', 'focus'); stepList.style.removeProperty('--p'); spark.style.opacity = '0';
    steps.forEach(function (s) { s.classList.remove('done', 'hot', 'le-pop'); });
  }
  function light(s) { s.classList.add('done', 'le-pop'); later('proc', function () { s.classList.remove('le-pop'); }, 1150); }
  // 0.3초 뒤 1.9초 동안 선이 그어지고 빛 알갱이가 선 끝을 달린다. 알갱이가 단계 점에 닿는 순간 그 점이 켜진다
  function procPlay(instant) {
    procReset();
    if (instant || reduce) { stepList.classList.add('run'); stepList.style.setProperty('--p', 1); steps.forEach(function (s) { s.classList.add('done'); }); return; }
    stepList.classList.add('run');
    later('proc', function () {
      var w = stepList.clientWidth, at = steps.map(function (s) { return s.offsetLeft / w; }), t0 = performance.now();
      (function f(t) {
        var u = clamp((t - t0) / 1900, 0, 1), p = easeIO(u);
        stepList.style.setProperty('--p', p.toFixed(4));
        spark.style.transform = 'translateX(' + (p * w).toFixed(1) + 'px)';
        spark.style.opacity = Math.min(1, u * 10, (1 - u) * 5).toFixed(2);
        steps.forEach(function (s, i) { if (!s.classList.contains('done') && p >= at[i] - 0.004) light(s); });
        if (u < 1) procRaf = requestAnimationFrame(f);
      })(t0);
    }, 300);
  }
  steps.forEach(function (s) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; steps.forEach(function (x) { x.classList.toggle('hot', x === s); }); stepList.classList.add('focus'); });
  });
  stepList.addEventListener('pointerleave', function () { steps.forEach(function (x) { x.classList.remove('hot'); }); stepList.classList.remove('focus'); });
  // 휴대폰: 세로 줄. 단계 목록이 화면 높이의 80%에서 30%까지 올라오는 동안 금빛 선이 아래로 차고, 선이 닿은 단계가 켜진다
  var flowMobile = function () { return narrow.matches && !D.on; };
  var supPick = null;
  var endCta = $('.le-end .cta'), touchX = -1;
  window.addEventListener('touchstart', function (e) { if (e.touches.length) touchX = e.touches[0].clientX; }, { passive: true });
  D.flow(function (vh, on) {
    // 문의 구역(스크롤하는 화면 전부, 다른 쪽들과 같은 범위·원 크기): 손가락 자리에서 검은 원이 커진다. 쪽 끝이 짧으면 쪽 맨 아래에서 다 드러난다
    if (!on || reduce) endCta.style.clipPath = '';
    else {
      var q = D.spanEnd(scenes[END], 0.92, 0.4, vh), cr = endCta.getBoundingClientRect();
      if (q >= 1) endCta.style.clipPath = '';
      else {
        var cx = touchX >= 0 ? clamp(touchX - cr.left, 0, cr.width) : cr.width / 2;
        var R = (Math.hypot(Math.max(cx, cr.width - cx), cr.height) + 24) * Math.pow(q, 1.25);
        endCta.style.clipPath = 'circle(' + R.toFixed(0) + 'px at ' + cx.toFixed(0) + 'px 0px)';
      }
    }
    // 휴대폰(마우스 없음): 화면 높이 40~60% 띠에 들어온 지원 항목이 PC에서 마우스를 올린 것처럼 움직인다
    // (번호 굴림·제목 금빛 스침·밑줄 빛 알갱이·옅은 금빛·나머지 흐림, 대표 11-14). 띠에 아무 항목도 없으면 모두 놓는다
    if (!fine) {
      var pick = null;
      if (on) items.forEach(function (li) { var r = li.getBoundingClientRect(), c = r.top + r.height / 2; if (c > vh * 0.4 && c < vh * 0.6) pick = li; });
      if (pick !== supPick) {
        supPick = pick;
        items.forEach(function (x) { x.classList.toggle('hot', x === pick); });
        if (pick) { hlTo(pick); supList.classList.add('focus'); } else { hl.classList.remove('on'); supList.classList.remove('focus'); }
      }
    }
    // 휴대폰 네 분야: 화면 높이 40~60% 띠에 줄 머리가 들어온 줄을 강조한다(옛 판의 가운데 줄 강조를 이 판 모양으로)
    if (!fine) {
      var mid = null;
      if (on) rows.forEach(function (r) { var b = $('.le-row-head', r).getBoundingClientRect(), c = b.top + b.height / 2; if (c > vh * 0.4 && c < vh * 0.6) mid = r; });
      rows.forEach(function (r) { r.classList.toggle('mid', r === mid); });
      rowsBox.classList.toggle('mid-on', !!mid);
    }
    if (!narrow.matches) return;
    if (!on) { stepList.style.removeProperty('--p'); return; }
    var p = D.span(stepList, 0.8, 0.3, vh), top = stepList.getBoundingClientRect().top, h = stepList.offsetHeight;
    stepList.style.setProperty('--p', p.toFixed(3));
    steps.forEach(function (s) {
      var at = (s.getBoundingClientRect().top - top + 6) / h, was = s.classList.contains('done');
      s.classList.toggle('done', p >= at);
      if (!was && p >= at && !reduce) { s.classList.remove('le-pop'); void s.offsetWidth; s.classList.add('le-pop'); }
    });
  });

  /* ── 마우스 = 스튜디오 조명 ── */
  var key = $('.le-key');
  if (fine && !reduce) window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    key.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    root.classList.add('key-lit');
  }, { passive: true });
  // 휴대폰(마우스 없음): 조명이 스스로 화면 위를 천천히 떠돈다(가로 15~85%, 세로 25~75%, 약 22초 한 바퀴의 8자 길).
  // 첫 화면과 문의 화면이 화면 가운데를 차지하는 동안은 PC처럼 끈다(대표 11-14 "PC와 같은 효과를 모션그래픽으로")
  if (!fine && !reduce) (function drift() {
    requestAnimationFrame(drift);
    if (D.on || document.hidden) return;
    var W = window.innerWidth, H = window.innerHeight, a = performance.now() / 22000 * 6.283;
    var mid = function (el) { var r = el.getBoundingClientRect(); return r.top < H * 0.5 && r.bottom > H * 0.5; };
    root.classList.toggle('key-off', mid(hero) || mid(scenes[END]));
    key.style.transform = 'translate(' + (W * (0.5 + 0.35 * Math.sin(a))).toFixed(0) + 'px,' + (H * (0.5 + 0.25 * Math.sin(a * 2 + 0.8))).toFixed(0) + 'px)';
    root.classList.add('key-lit');
  })();
  function keyScene(n) { root.classList.toggle('key-off', D.on && (n === HERO || n === END)); }

  /* ── 과정 → 문의: 조명이 마우스 자리로 좁혀지며 꺼지고(1초), 그 뒤로 검은 문의 화면이 드러난다. 거꾸로 가면 마우스 자리에서 켜진다 ── */
  function lightAt() {
    var m = D.mouse, w = window.innerWidth, h = window.innerHeight, x = m.at ? m.x : w / 2, y = m.at ? m.y : h / 2;
    var R = Math.ceil(Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y))) + 4;
    var at = ' at ' + x.toFixed(0) + 'px ' + y.toFixed(0) + 'px)';
    return { open: 'circle(' + R + 'px' + at, shut: 'circle(0px' + at };
  }
  function lightsOff(fromEl, toEl) {
    var c = lightAt();
    fromEl.style.zIndex = '3'; toEl.style.zIndex = '2';
    var a = anim(fromEl, [{ clipPath: c.open, filter: 'brightness(1)' }, { clipPath: c.shut, filter: 'brightness(0.55)' }], { duration: 1000, easing: 'cubic-bezier(0.7, 0, 0.25, 1)', fill: 'both' });
    return { dur: 1000, anims: [a], light: 520, enter: 560 };
  }
  function lightsOn(fromEl, toEl) {
    var c = lightAt();
    toEl.style.zIndex = '3'; fromEl.style.zIndex = '2';
    var a = anim(toEl, [{ clipPath: c.shut, filter: 'brightness(0.55)' }, { clipPath: c.open, filter: 'brightness(1)' }], { duration: 1000, easing: 'cubic-bezier(0.7, 0, 0.25, 1)', fill: 'both' });
    return { dur: 1000, anims: [a], light: 420, enter: 380 };
  }

  function play(n, instant) {
    if (n === NET) netPlay(instant);
    else if (n === SUP) { if (instant) { clearTimeout(countT); setNum('10', 'snap'); } else countUp(); }
    else if (n === CARDS) cardsStart(instant);
    else if (n === PROC && !flowMobile()) procPlay(instant);
  }
  function stopScene(n) {
    if (n === NET) netReset();
    else if (n === SUP) supReset();
    else if (n === CARDS) cardsStop();
    else if (n === PROC && !flowMobile()) procReset();
  }
  supReset();

  D.setup({
    enter: function (n) { keyScene(n); if (n === HERO) { tour(true); pxPlay(false); } play(n, false); },
    reset: function (n) { if (n === HERO) { if (D.on) tour(false); pxReset(); } else stopScene(n); },
    seen: function (n, s, instant) { if (n === HERO) { if (instant) pxShow(); else pxPlay(true); } play(n, instant); },
    // 네 분야는 화면 위로 지나간 뒤에는 접지 않는다(위에서 접히면 쪽이 줄어 보던 자리가 위로 끌려 올라간다, 대표 11-15 휴대폰).
    // 아래로 벗어날 때(다시 올려 그 위로 갔을 때)만 처음으로 돌려, 내려오면 또 펼쳐진다
    unseen: function (n, s) { if (n === HERO || (n === NET && s.getBoundingClientRect().top < 0)) return; stopScene(n); },
    move: function (from, to, fromEl, toEl) {
      if (from === PROC && to === END) return lightsOff(fromEl, toEl);
      if (from === END && to === PROC) return lightsOn(fromEl, toEl);
      return null;
    },
    start: function () { keyScene(D.cur); },
    stop: function () { root.classList.remove('key-off'); tour(true); }
  });
  // 제목 반사광 겹: 공통 틀이 줄마다 감싼 뒤(setup) 줄마다 같은 글을 data-t에 담아 금빛 겹으로 그린다
  $$('.le-hero h1 .mask > span').forEach(function (s) { s.setAttribute('data-t', s.textContent); });
  window.addEventListener('resize', function () { if (PX.T && pxCv.style.visibility !== 'hidden') pxShow(); });
  // 움직임 줄이기: 공통 틀이 아무것도 부르지 않는다. 다 펼친 모습으로 둔다
  if (reduce) { openRow(rows[0]); setNum('10', 'snap'); place(false); stepList.classList.add('run'); stepList.style.setProperty('--p', 1); steps.forEach(function (s) { s.classList.add('done'); }); }
})();
