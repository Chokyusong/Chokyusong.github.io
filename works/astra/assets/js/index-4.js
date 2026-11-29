/* 휠을 내리거나(PC) 손가락으로 위로 밀면(휴대폰) 홈이 흐려지며 사라지고 회사소개로 넘어간다(대표 11-13 "홈에서 휠다운하면 페이드어웨이로
   회사소개로 자연스럽게"). 회사소개에서 올려도 홈으로 돌아오지 않는다(대표 11-13). 들어온 뒤 0.8초, 메뉴·떠 있는 버튼이 열려 있을 때는
   반응하지 않는다. 휠은 0.25초 안에 60px 넘게 내려야 넘어간다(터치패드를 살짝 문지른 것은 무시). 화면이 낮아 홈이 스크롤되면 맨 아래에서만 넘어간다.
   ASTRA 글자가 0.045초씩 늦게(0.72초 안에 모두) 사라지며 위로 떠 흐려지고, 배경은 꺼지지 않고 회사소개 첫 화면 밝기까지 서서히 어두워진 뒤(0.85초) 회사소개로 간다.
   회사소개는 같은 배경 위에 글이 나타나는 것처럼 이어진다.
   움직임 줄이기 설정이면 바로 넘어간다. 뒤로 가기로 돌아오면 처음 모습으로 되돌린다 */
(function () {
  var NEXT = '/works/astra/about/', reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, bornAt = performance.now(), going = false, anims = [], acc = 0, accAt = 0, ty = null, tx = 0;
  function atBottom() { var max = root.scrollHeight - window.innerHeight; return max <= 2 || window.scrollY >= max - 2; }
  function blocked() { return going || performance.now() - bornAt < 800 || root.classList.contains('menu-open'); }
  function go() {
    if (blocked() || !atBottom()) return;
    going = true;
    if (reduce) { location.href = NEXT; return; }
    var IN = 'cubic-bezier(.55,0,.75,.2)', a = function (el, k, o) { if (el) anims.push(el.animate(k, Object.assign({ fill: 'forwards', easing: IN }, o))); };
    document.querySelectorAll('.astra-letter').forEach(function (el, i) { a(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 60 + i * 45 }); });
    a(document.querySelector('.astra'), [{ transform: 'none', filter: 'blur(0)' }, { transform: 'translateY(-6%) scale(1.06)', filter: 'blur(14px)' }], { duration: 800 });
    a(document.querySelector('.home-tag'), [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: 450 });
    // 배경은 꺼지지 않는다: 회사소개 첫 화면과 같은 그림이므로, 회사소개의 어두운 막(pages.css .hero-bg::after)을 그대로 천천히 덮어
    // 회사소개 첫 화면 밝기에 맞춘다(대표 11-13 "아예 꺼졌다 없어지는 것보다 서서히 어두워져서 회사소개로 맞춰지게"). 홈의 가운데 막은 걷는다
    var bg = document.querySelector('.home-bg'), veil = document.createElement('div');
    veil.className = 'home-veil'; bg.appendChild(veil);
    a(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 850, easing: 'cubic-bezier(.4,0,.6,1)' });
    a(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.4,0,.6,1)', pseudoElement: '::after' });
    // 빛줄기 세기도 회사소개 첫 화면 값(1.7배)까지 같이 올린다
    var cv = document.querySelector('.home-gl'), lt = performance.now();
    (function lgStep() { var u = Math.min(1, (performance.now() - lt) / 850); if (!going) return; cv.__lg = 1 + 0.7 * u * u * (3 - 2 * u); if (u < 1) requestAnimationFrame(lgStep); })();
    setTimeout(function () {
      // 떠나는 순간의 빛·그림 위치를 남긴다. 회사소개는 5초 안에 받으면 이어받고, 첫 화면 글이 툭 튀어나오지 않고 천천히 떠오른다
      // 마지막 배경 한 장도 남긴다: 회사소개가 움직이는 배경을 준비하는 동안(휴대폰에서 0.1초 넘게) 검게 깜빡이지 않고 이 그림이 보인다(대표 11-16)
      var st = window.HomeLeaveState ? window.HomeLeaveState() : null, snap = null;
      try { if (cv && cv.__snap) snap = cv.__snap(1280); } catch (e) {}
      try { sessionStorage.setItem('astra-from-home', JSON.stringify({ t: Date.now(), s: st, snap: snap })); }
      catch (e) { try { sessionStorage.setItem('astra-from-home', JSON.stringify({ t: Date.now(), s: st })); } catch (e2) {} }
      location.href = NEXT;
    }, 850);
  }
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    var t = performance.now();
    if (t - accAt > 250 || e.deltaY <= 0) acc = 0;
    accAt = t;
    if (e.deltaY > 0) { acc += e.deltaMode ? e.deltaY * 40 : e.deltaY; if (acc >= 60) go(); }
  }, { passive: true });
  window.addEventListener('keydown', function (e) {
    var k = e.key, onPage = e.target === document.body || e.target === root;
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && onPage)) go();
  });
  window.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { ty = e.touches[0].clientY; tx = e.touches[0].clientX; } else ty = null; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (ty === null) return;
    var p = e.changedTouches[0], dy = ty - p.clientY, dx = Math.abs(p.clientX - tx);
    ty = null;
    if (dy > 50 && dy > dx * 1.5) go();
  }, { passive: true });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    anims.forEach(function (x) { x.cancel(); }); anims = []; going = false; bornAt = performance.now();
    document.querySelectorAll('.home-veil').forEach(function (v) { v.remove(); });
    var cv = document.querySelector('.home-gl'); if (cv) cv.__lg = null;
  });
})();
