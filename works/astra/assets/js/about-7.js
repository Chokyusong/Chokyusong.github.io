/* 화면 4 소속 크리에이터(대표 11-16 확정 3판, 11-26 조직도를 다음 화면으로 따로 나눔 → about-8.js). 흐름(초당 42px)·끌기와 관성·휜 띠·올리면 멈추고 앞으로, 뒤 큰 번호.
   한 화면씩 넘기는 PC에서 이 화면에 들어오면 카드가 하나씩 떠오른다.
   화면에 없을 때(한 화면씩이면 다른 화면, 스크롤이면 화면 밖)는 띠를 멈춘다.
   사람(사진·이름·영상)은 쪽의 숨긴 명단 <ul data-site-list="creators">에서 읽는다(관리자에서 고침, 작업 지시서 019). 처음 명단은 손님 확정 10명(대표 11-20).
   영상이 있는 카드는 올려서(휴대폰은 눌러서) 앞으로 나온 카드 하나만 영상을 튼다: 미리 받지 않고(preload none) 그때 받아, 틀어지면 사진 위에 0.3초에 겹친다.
   소리 없음·되풀이·playsinline. 내려가면 멈추고 0.3초에 사진으로. 움직임 줄이기를 켰거나 못 트는 기기는 사진만(대표 11-27 "이 방식으로").
   인원 수는 어디에도 보이지 않는다(대표 11-24): 아래 줄은 평소 CREATORS, 카드에 올리면 그 크리에이터 이름 */
(function () {
  var sec = document.querySelector('.people');
  if (!sec) return;
  // 명단 칸: <li data-video="영상"><img src="사진" alt="이름"></li>. 되풀이 칸(aria-hidden)은 건너뛴다
  var src = sec.querySelector('[data-site-list="creators"]');
  var list = src ? [].filter.call(src.children, function (li) { return li.getAttribute('aria-hidden') !== 'true' && li.querySelector('img'); }).map(function (li) {
    var im = li.querySelector('img');
    return { img: im.getAttribute('src'), name: im.getAttribute('alt') || '', video: li.getAttribute('data-video') || '' };
  }) : [];
  if (!list.length) return;
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(hover: none)').matches;
  var band = sec.querySelector('.pp-band'), track = sec.querySelector('.pp-track');
  var bar = sec.querySelector('.pp-bar'), count = sec.querySelector('.pp-count'), hint = sec.querySelector('.pp-hint'), big = sec.querySelector('.pp-big');
  var cursor = document.createElement('div');
  cursor.className = 'pp-cursor'; cursor.setAttribute('aria-hidden', 'true'); cursor.innerHTML = '<span>DRAG</span>';
  document.body.appendChild(cursor);
  var unit = 0, x = 0, v = 0, hot = null, drag = null, moved = 0, built = false;
  var SPEED = reduce ? 0 : 42;

  // 지금 이 화면이 보이는가: 한 화면씩이면 이 화면이거나 이 화면으로·에서 넘어가는 중, 스크롤이면 화면 안
  var myIdx = [].indexOf.call(document.querySelectorAll('.scene'), sec), inView = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(sec);
  function active() {
    var D = window.Deck;
    if (D && D.on) return D.cur === myIdx || !!(D.trans && (D.trans.from === myIdx || D.trans.to === myIdx));
    return inView;
  }

  function cardHTML(d, i) {
    return '<article class="pp-card" data-n="' + i + '" data-from-list="creators"' + (d.video ? ' data-video="' + esc(d.video) + '"' : '') + '><div class="pp-in"><img src="' + esc(d.img) + '" alt="" draggable="false" loading="lazy">'
      + '<div class="pp-txt"><b class="pp-name">' + esc(d.name) + '</b></div></div></article>';
  }
  var cards = [], bw = 0;
  function measure() {
    bw = band.clientWidth;
    cards = [].map.call(track.children, function (c) { return { el: c, l: c.offsetLeft, w: c.offsetWidth, r: 0, z: 0 }; });
  }
  // 화면 1.6배가 넘게 채운 묶음 하나를 만들고 한 번 더 붙여 끝없이 돈다. 한 벌 길이는 첫 카드에서 둘째 벌 첫 카드까지
  function build() {
    stopVideo(true);
    var one = '';
    list.forEach(function (d, i) { one += cardHTML(d, i); });
    track.innerHTML = one;
    var w = track.scrollWidth || 1, rep = Math.max(1, Math.ceil(innerWidth * 1.6 / w)), block = '';
    for (var r = 0; r < rep; r++) block += one;
    track.innerHTML = block + block;
    [].forEach.call(track.children, function (c, i) { c.style.setProperty('--i', i % 14); });
    var half = track.children.length / 2;
    unit = track.children[half].offsetLeft - track.children[0].offsetLeft;
    x = 0; measure(); built = true;
  }

  // 흐름: 목표 속도(올리면 0, 평소 -42px/초)로 천천히 맞춘다. 띠를 휘게: 가운데에서 멀수록 안쪽으로 돌고 뒤로, 사진은 반대로 조금 밀린다
  var last = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    var on = active();
    if (on && !wasOn) arrive();
    wasOn = on;
    if (!on) { if (hot) setHot(null); cursor.classList.remove('on'); return; }
    if (!built) return;
    if (!drag) {
      var target = hot ? 0 : -SPEED;
      v += (target - v) * Math.min(1, dt * (hot ? 5 : 1.6));
      x += v * dt;
    }
    if (unit) { while (x <= -unit) x += unit; while (x > 0) x -= unit; }
    track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
    var sk = hot ? 0 : Math.max(-6, Math.min(6, (v + SPEED) / -150));
    var k = Math.min(1, dt * 9), half = bw / 2, curve = bw < 700 ? 16 : 24, depth = bw < 700 ? 90 : 170;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], cx = c.l + c.w / 2 + x, d = (cx - half) / half;
      if (d < -2.2 || d > 2.2) continue;
      var dc = Math.max(-1.6, Math.min(1.6, d)), tr = -dc * curve, tz = -dc * dc * depth;
      if (c.el === hot) { tr = 0; tz = 30; }
      c.r += (tr - c.r) * k; c.z += (tz - c.z) * k;
      c.el.style.transform = 'translate3d(0,0,' + c.z.toFixed(1) + 'px) rotateY(' + c.r.toFixed(2) + 'deg) skewX(' + sk.toFixed(2) + 'deg)';
      c.el.style.setProperty('--par', (dc * -5).toFixed(2) + '%');
    }
    bar.style.setProperty('--p', unit ? ((-x / unit) * 455).toFixed(1) + '%' : '0');
  }
  requestAnimationFrame(frame);

  // 끌기: 마우스는 바로, 손가락은 옆으로 8px 넘게 밀 때만(위아래로 밀면 쪽을 스크롤한다)
  band.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), lock: e.pointerType === 'mouse' };
    moved = 0;
    if (drag.lock) v = 0; // 손가락은 옆으로 밀기로 정해진 뒤에 멈춘다(위아래 스크롤을 띠 위에서 시작할 때마다 띠가 멈칫하지 않게)
  });
  addEventListener('pointermove', function (e) {
    cursor.style.setProperty('--cx', e.clientX + 'px'); cursor.style.setProperty('--cy', e.clientY + 'px');
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.lock) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { drag.lock = true; v = 0; } else if (Math.abs(dy) > 8) { drag = null; return; } else return; }
    var now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
    x += dx; moved += Math.abs(dx); v = v * 0.6 + (dx / dt) * 0.4;
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
    if (moved > 6) { setHot(null); cursor.classList.add('small'); }
  });
  function endDrag() { if (drag) { drag = null; cursor.classList.remove('small'); } }
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  band.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);

  // 뒤 큰 글자: 한 글자씩 올라와 바뀐다. 번호(두 자리)는 앞으로 나온 카드 양옆으로 갈라 놓는다(가운데 두면 카드에 가려진다)
  var bigText = '', bigTimer = 0;
  function setBig(t, split) {
    if (t === bigText) return; bigText = t;
    clearTimeout(bigTimer);
    big.classList.remove('in'); big.classList.add('out');
    bigTimer = setTimeout(function () {
      big.innerHTML = t.split('').map(function (ch, j) { return '<span style="--j:' + j + '">' + ch + '</span>'; }).join('');
      big.classList.remove('out');
      big.classList.toggle('num', !!split); big.style.gap = split ? split.offsetWidth * 1.25 + 'px' : '';
      if (split) { var r = split.getBoundingClientRect(), b = big.parentNode.getBoundingClientRect(); big.style.setProperty('--bx', ((r.left + r.width / 2) - (b.left + b.width / 2)).toFixed(0) + 'px'); }
      else big.style.setProperty('--bx', '0px');
      requestAnimationFrame(function () { requestAnimationFrame(function () { big.classList.add('in'); }); });
    }, big.children.length ? 380 : 0);
  }

  // 카드 영상: 앞으로 나온 카드 하나만. <video>는 그 카드가 처음 앞으로 나올 때 만든다(그 전에는 아무것도 받지 않는다)
  var playing = null, stopTimer = 0;
  function stopVideo(now) {
    var v = playing;
    if (!v) return;
    playing = null;
    v.classList.remove('on');
    clearTimeout(stopTimer);
    if (now) { v.pause(); return; }
    stopTimer = setTimeout(function () { if (playing !== v) v.pause(); }, 320); // 0.3초에 사진으로 돌아간 뒤 멈춘다
  }
  function playVideo(c) {
    var url = c.getAttribute('data-video');
    var old = playing && playing.parentNode !== c.querySelector('.pp-in') ? playing : null;
    if (old) { old.classList.remove('on'); old.pause(); playing = null; }
    if (!url || reduce) { stopVideo(); return; }
    var box = c.querySelector('.pp-in'), v = box.querySelector('video');
    if (!v) {
      v = document.createElement('video');
      v.className = 'pp-vid'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('disablepictureinpicture', '');
      v.addEventListener('playing', function () { if (playing === v) v.classList.add('on'); });
      v.addEventListener('error', function () { v.classList.remove('on'); });
      box.insertBefore(v, box.querySelector('.pp-txt'));
      v.src = url;
    }
    clearTimeout(stopTimer);
    playing = v;
    var p = v.play();
    if (p && p.catch) p.catch(function () { if (playing === v) v.classList.remove('on'); }); // 못 트는 기기는 사진만
    if (!v.paused && v.readyState > 2) v.classList.add('on');
  }

  // 올리면(휴대폰은 누르면) 흐름이 멈추고 그 카드만 앞으로, 나머지는 사라진다. 아래 줄에 그 크리에이터 이름
  function setHot(c) {
    if (hot === c) return;
    if (hot) { hot.classList.remove('hot'); hot.style.removeProperty('--rx'); hot.style.removeProperty('--ry'); }
    hot = c;
    if (c) c.classList.add('hot');
    if (c) playVideo(c); else stopVideo();
    band.classList.toggle('focus', !!c);
    cursor.classList.toggle('small', !!c);
    big.classList.toggle('hot', !!c);
    if (c) { var no = ('0' + (+c.dataset.n + 1)).slice(-2); setBig(no, c); count.textContent = list[+c.dataset.n].name; }
    else { setBig('CREATORS'); count.textContent = 'CREATORS'; }
  }
  if (!touch) {
    band.addEventListener('pointerover', function (e) { if (drag && moved > 6) return; var c = e.target.closest('.pp-card'); if (c) setHot(c); });
    band.addEventListener('pointerleave', function () { setHot(null); cursor.classList.remove('on'); });
    band.addEventListener('pointerenter', function () { cursor.classList.add('on'); });
    band.addEventListener('pointermove', function (e) {
      if (!hot) return;
      var r = hot.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      hot.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
      hot.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
      hot.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); hot.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    });
  } else {
    band.addEventListener('click', function (e) { var c = e.target.closest('.pp-card'); setHot(hot === c ? null : c); });
  }

  // 한 화면씩 넘기는 PC에서 이 화면에 들어올 때: 카드가 하나씩 아래에서 떠오른다(스크롤 화면은 구역 전체가 한 번 떠오르는 것으로 충분)
  var wasOn = false;
  function arrive() {
    var D = window.Deck;
    if (reduce || !D || !D.on || !built) return;
    band.classList.remove('entering'); band.classList.add('enter');
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      band.classList.add('entering'); band.classList.remove('enter');
      setTimeout(function () { band.classList.remove('entering'); }, 1700);
    }); });
  }

  if (touch) hint.textContent = '밀어서 넘기기 · 누르면 앞으로';
  function init() { build(); setBig('CREATORS'); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
  var rw = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth !== rw) { rw = innerWidth; build(); } else measure(); // 휴대폰 주소창이 접히며 높이만 바뀔 때는 다시 만들지 않는다
  });
})();
