/* 화면 5 조직도(대표 11-26 "크리에이터/조직도 탭을 두 구역으로, 대표란은 빼고, 휑해 보이지 않게").
   맨 위 ASTRA 별에서 다섯 팀으로 가는 빛의 나무(PC는 위에서 아래로 갈라지는 줄, 휴대폰은 왼쪽 줄기에서 옆으로 뻗는 가지).
   - 화면에 들어오면 줄이 별에서부터 자라 내려간다.
   - 평소에는 작은 빛이 가끔 가지를 따라 팀으로 흘러가고, 닿은 팀의 가장자리가 잠깐 빛난다(조용한 바탕).
   - 팀에 올리면(휴대폰은 누르면, 키보드는 Tab) 별이 한 번 뛰고, 그 팀으로 가는 가지에 밝은 빛이 달려가 켜지며 팀이 펼쳐진다.
     뒤 큰 글자는 그 팀의 영어 이름, 아래 줄에는 팀 이름.
   - PC에서 마우스가 무대 밖에 있으면 5초마다 다음 팀이 차례로 펼쳐진다(올리면 멈춘다).
   - 화면에 없을 때는 그리지 않는다. 움직임 줄이기면 자라기·흐르는 빛·차례 펼침 없이 켜진 줄만 그린다. */
(function () {
  var sec = document.querySelector('.team-sec');
  if (!sec) return;
  var stage = sec.querySelector('.tm-stage'), cv = sec.querySelector('.tm-tree'), root = sec.querySelector('.tm-root');
  var big = sec.querySelector('.pp-big'), count = sec.querySelector('.pp-count'), hint = sec.querySelector('.pp-hint'), bar = sec.querySelector('.tm-bar');
  var teams = [].slice.call(sec.querySelectorAll('.pp-team'));

  // 팀원(작업 지시서 020): 숨긴 명단 <ul data-site-list="team-N">의 <li><img src="얼굴" alt="이름 직함"></li>(얼굴 없으면 <li><span>이름</span></li>)를
  // 그 팀 칸의 .pp-mem에 "얼굴 + 이름" 한 줄씩 그린다. 협력 법인(.pp-firm)은 그 뒤에 그대로 둔다
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  [].forEach.call(sec.querySelectorAll('.pp-mem[data-team-list]'), function (mem) {
    var key = mem.getAttribute('data-team-list'), src = sec.querySelector('[data-site-list="' + key + '"]');
    if (!src) return;
    var html = [].filter.call(src.children, function (li) { return li.getAttribute('aria-hidden') !== 'true'; }).map(function (li) {
      var im = li.querySelector('img'), name = im ? im.getAttribute('alt') || '' : li.textContent.trim();
      return '<span data-from-list="' + key + '">' + (im ? '<img class="pp-face" src="' + esc(im.getAttribute('src')) + '" alt="" loading="lazy">' : '') + esc(name) + '</span>';
    }).join('');
    mem.insertAdjacentHTML('afterbegin', html);
  });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(hover: none)').matches;
  var ctx = cv.getContext('2d');
  if (touch) hint.textContent = '팀을 누르면 펼쳐집니다';

  var myIdx = [].indexOf.call(document.querySelectorAll('.scene'), sec), inView = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(sec);
  function active() {
    var D = window.Deck;
    if (D && D.on) return D.cur === myIdx || !!(D.trans && (D.trans.from === myIdx || D.trans.to === myIdx));
    return inView;
  }

  // 뒤 큰 테두리 글자(소속 크리에이터 화면과 같은 방식): 한 글자씩 올라와 바뀐다
  var bigText = '', bigTimer = 0;
  function setBig(t) {
    if (t === bigText) return; bigText = t;
    clearTimeout(bigTimer);
    big.classList.remove('in'); big.classList.add('out');
    bigTimer = setTimeout(function () {
      big.innerHTML = t.split('').map(function (ch, j) { return '<span style="--j:' + j + '">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>'; }).join('');
      big.classList.remove('out');
      requestAnimationFrame(function () { requestAnimationFrame(function () { big.classList.add('in'); }); });
    }, big.children.length ? 380 : 0);
  }

  // 펼치기
  var hotI = 0, light = { i: 0, t0: -1e9 }, star = root.querySelector('svg');
  function open(i, quiet) {
    var t = teams[i];
    teams.forEach(function (o) { o.classList.toggle('hot', o === t); });
    setBig(t.querySelector('.t-en').textContent);
    count.textContent = t.querySelector('.t-v').textContent;
    bar.style.setProperty('--p', (i * 100) + '%');
    if (i === hotI && !quiet) return;
    hotI = i;
    light = { i: i, t0: performance.now() };
    if (!reduce && star.animate) star.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.55)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }
  var inside = false, tourAt = performance.now();
  teams.forEach(function (t, i) {
    t.addEventListener(touch ? 'click' : 'pointerenter', function () { open(i); });
    t.addEventListener('focus', function () { open(i); });
  });
  stage.addEventListener('pointerenter', function () { inside = true; });
  stage.addEventListener('pointerleave', function () { inside = false; tourAt = performance.now(); });

  // 그림판 크기와 가지 모양(팀 칸 너비가 펼침에 따라 바뀌므로 그릴 때마다 다시 잰다)
  var W = 0, H = 0, dpr = 1, paths = [];
  function fit() {
    var w = stage.clientWidth, h = stage.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (w !== W || h !== H || d !== dpr) { W = w; H = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  }
  function geo() {
    var s = stage.getBoundingClientRect(), r = root.querySelector('svg').getBoundingClientRect();
    var mobile = innerWidth <= 900;
    var rx = r.left + r.width / 2 - s.left, ry = r.bottom - s.top + (mobile ? 4 : 22);
    paths = teams.map(function (t) {
      var b = t.getBoundingClientRect(), x = b.left - s.left, y = b.top - s.top, pts;
      if (mobile) {
        var cy = y + Math.min(b.height / 2, 28);
        pts = [[rx, ry], [rx, cy], [x - 2, cy]];
      } else {
        var cx = x + b.width / 2, mid = ry + (y - ry) * 0.5;
        pts = [[rx, ry], [rx, mid], [cx, mid], [cx, y - 2]];
      }
      var len = 0, seg = [];
      for (var k = 1; k < pts.length; k++) { var l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); len += l; }
      return { pts: pts, seg: seg, len: len };
    });
  }
  // 가지의 앞에서 a~b(길이, px) 부분만 긋는다
  function at(p, d) {
    for (var k = 0; k < p.seg.length; k++) {
      if (d <= p.seg[k] || k === p.seg.length - 1) { var f = p.seg[k] ? Math.max(0, Math.min(1, d / p.seg[k])) : 0, A = p.pts[k], B = p.pts[k + 1]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; }
      d -= p.seg[k];
    }
    return p.pts[p.pts.length - 1];
  }
  function part(p, a, b) {
    a = Math.max(0, a); b = Math.min(p.len, b);
    if (b <= a) return;
    ctx.beginPath();
    var s0 = at(p, a); ctx.moveTo(s0[0], s0[1]);
    var acc = 0;
    for (var k = 0; k < p.seg.length; k++) {
      acc += p.seg[k];
      if (acc > a && acc < b) ctx.lineTo(p.pts[k + 1][0], p.pts[k + 1][1]);
    }
    var e = at(p, b); ctx.lineTo(e[0], e[1]);
    ctx.stroke();
  }

  // 흐르는 작은 빛
  var comets = [], nextComet = 0, grow0 = -1, wasOn = false;
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function ping(i) {
    var t = teams[i]; t.classList.remove('ping'); void t.offsetWidth; t.classList.add('ping');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var on = active();
    if (on && !wasOn) { grow0 = now + (window.Deck && window.Deck.on ? 380 : 120); comets = []; nextComet = now + 1800; tourAt = now; }
    wasOn = on;
    if (!on) return;
    fit(); geo();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var g = reduce ? 1 : Math.max(0, Math.min(1, (now - grow0) / 1300));
    var ge = ease(g);
    // 바탕 줄
    ctx.shadowBlur = 0; ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255, 255, 255, 0.17)';
    paths.forEach(function (p) { part(p, 0, p.len * ge); });
    // 팀 끝점
    paths.forEach(function (p, i) {
      if (ge < 0.98) return;
      var e = p.pts[p.pts.length - 1];
      ctx.beginPath(); ctx.arc(e[0], e[1], i === hotI ? 3.2 : 2.2, 0, 7);
      ctx.fillStyle = i === hotI ? '#fff' : 'rgba(255, 255, 255, 0.4)';
      ctx.shadowBlur = i === hotI ? 12 : 0; ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();
    });
    // 켜진 가지: 별에서 그 팀까지 밝은 빛이 달려가 켜진 채로 남는다
    var hp = paths[hotI];
    if (hp && g >= 1) {
      var L = reduce ? 1 : Math.max(0, Math.min(1, (now - light.t0) / 650)), head = hp.len * ease(L);
      ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
      part(hp, 0, head);
      if (L < 1) {
        var h = at(hp, head);
        ctx.beginPath(); ctx.arc(h[0], h[1], 3.4, 0, 7); ctx.fillStyle = '#fff'; ctx.shadowBlur = 18; ctx.fill();
      } else if (light.t0 > 0 && !light.pinged) { light.pinged = true; ping(hotI); }
    }
    // 작은 빛: 1.2~2.4초마다 한 가지를 따라 흘러가 팀에 닿는다
    if (!reduce && g >= 1) {
      if (now > nextComet) { comets.push({ i: Math.floor(Math.random() * paths.length), t0: now }); nextComet = now + 1200 + Math.random() * 1200; }
      ctx.lineWidth = 1.2; ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(255, 255, 255, 0.7)';
      comets = comets.filter(function (c) {
        var p = paths[c.i]; if (!p) return false;
        var d = (now - c.t0) / 1000 * 360;
        if (d > p.len) { ping(c.i); return false; }
        var grad = 0.55;
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + grad + ')';
        part(p, d - 46, d);
        var hh = at(p, d);
        ctx.beginPath(); ctx.arc(hh[0], hh[1], 1.8, 0, 7); ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; ctx.fill();
        return true;
      });
    }
    ctx.shadowBlur = 0;
    // PC 차례 펼침
    if (!reduce && !touch && !inside && g >= 1 && now - tourAt > 5000 && now - light.t0 > 5000) { tourAt = now; open((hotI + 1) % teams.length); }
  }
  requestAnimationFrame(frame);

  function init() { setBig(teams[0].querySelector('.t-en').textContent); bar.style.setProperty('--p', '0%'); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
})();
