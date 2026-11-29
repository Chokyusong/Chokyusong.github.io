(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var FX = document.documentElement.classList.contains('fx');
  var body = document.body;

  /* 두 화면(지원하기 = 흰 화면 / 비즈니스 문의 = 검은 화면). 주소 끝 #apply·#business가 화면을 정한다 */
  var mode = 'apply';
  var doneApply = $('#done-title').innerHTML;
  function setMode(m) {
    mode = m; body.setAttribute('data-mode', m);
    $('#done').hidden = true;
    $('#form-apply').hidden = m !== 'apply'; $('#form-business').hidden = m !== 'business';
  }
  // 새 화면의 칸이 0.04초 간격으로 떠오른다
  function riseFields(delay) {
    if (!FX) return;
    var f = $(mode === 'apply' ? '#form-apply' : '#form-business');
    [$('.k-top')].concat($$('.k-field, .agree-wrap, .actions', f)).forEach(function (el, i) {
      if (el.animate) el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: (delay || 0) + i * 40, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
    });
  }
  // 문을 누르면 그 자리에서 새 화면이 원으로 퍼진다(0.9초). 같은 쪽 화면 넘김을 못 하는 브라우저는 바탕색만 바뀐다
  var flipping = false;
  function go(m, from) {
    if (m === mode || flipping) return;
    var swap = function () { setMode(m); };
    if (!FX || !document.startViewTransition) { swap(); riseFields(0); return; }
    var W = window.innerWidth, H = window.innerHeight;
    var x = from ? from.x : W / 2, y = from ? from.y : H / 2;
    var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    var root = document.documentElement;
    flipping = true; root.classList.add('k-flip', 'k-vt');
    var vt = document.startViewTransition(swap);
    vt.ready.then(function () {
      root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' });
      riseFields(380);
    }, function () {});
    vt.finished.then(function () { root.classList.remove('k-flip', 'k-vt'); flipping = false; }, function () { root.classList.remove('k-flip', 'k-vt'); flipping = false; });
  }
  $$('.k-door').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      var m = a.getAttribute('data-go'), r = a.getBoundingClientRect();
      history.pushState(null, '', '#' + m);
      go(m, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      // 새 화면의 이름으로 초점을 옮긴다(화면 읽기 프로그램이 바뀐 화면을 읽는다)
      setTimeout(function () { $('#pg-title').focus({ preventScroll: true }); }, 60);
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'auto' });
    });
  });

  /* 채우면 빈 칸 안내를 지운다 */
  $$('.form .k-box').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var fd = inp.closest('.k-field'); if (fd && inp.value.trim()) { fd.classList.remove('bad'); inp.removeAttribute('aria-invalid'); }
    });
  });
  $$('.form input[type=checkbox]').forEach(function (c) {
    c.addEventListener('change', function () { if (c.checked) { c.closest('.agree-wrap').classList.remove('bad'); c.removeAttribute('aria-invalid'); } });
  });
  $$('.more').forEach(function (m) {
    m.addEventListener('click', function () {
      var t = document.getElementById(m.getAttribute('aria-controls')), open = t.hidden;
      t.hidden = !open; m.setAttribute('aria-expanded', String(open)); m.textContent = open ? '내용 접기' : '내용 보기';
    });
  });

  /* 보내기: 아무 데도 보내지 않는다 */
  $$('.form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      $$('[data-req]', f).forEach(function (fd) {
        var b = $('.k-box', fd), bad = !b.value.trim();
        fd.classList.toggle('bad', bad); if (bad) b.setAttribute('aria-invalid', 'true'); else b.removeAttribute('aria-invalid');
        if (bad && !first) first = b;
      });
      var ag = $('input[type=checkbox]', f), aw = ag.closest('.agree-wrap');
      aw.classList.toggle('bad', !ag.checked); if (!ag.checked) ag.setAttribute('aria-invalid', 'true');
      if (!ag.checked && !first) first = ag;
      if (first) { first.focus(); return; }
      window.sendForm(f, mode, function () {
      // 지원서 쪽 제목은 쪽의 자리(contact.done.title, 손님이 고친 글)를 그대로 쓴다. 비즈니스 문의 쪽 제목은 아직 자리가 없다(작업 지시서 022)
      if (mode === 'apply') $('#done-title').innerHTML = doneApply; else $('#done-title').textContent = '문의가 접수되었습니다.';
      f.hidden = true;
      var d = $('#done'); d.hidden = false; d.focus({ preventScroll: true });
      var y = $('.k-sheet').getBoundingClientRect().top + window.scrollY - 80;
      if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: FX ? 'smooth' : 'auto' });
      });
    });
  });
  $('#again').addEventListener('click', function () {
    $$('.form').forEach(function (f) {
      f.reset(); $$('.bad', f).forEach(function (x) { x.classList.remove('bad'); });
      $$('[aria-invalid]', f).forEach(function (x) { x.removeAttribute('aria-invalid'); });
      $$('.terms', f).forEach(function (t) { t.hidden = true; });
      $$('.more', f).forEach(function (m) { m.setAttribute('aria-expanded', 'false'); m.textContent = '내용 보기'; });
    });
    // 처음으로: 지금 화면(지원하기 또는 비즈니스 문의)의 빈 양식으로 돌아간다
    setMode(mode);
    window.scrollTo({ top: 0, behavior: 'auto' });
    riseFields(0);
    $('#pg-title').focus({ preventScroll: true });
  });

  // 다른 쪽의 "지원하기"(/contact/#apply)·"비즈니스 문의"(#business)로 들어오면 그 화면을 연다.
  // 처음 열 때는 바로, 뒤로 가기·앞으로 가기로 바뀔 때는 화면 가운데에서 원이 퍼진다
  function fromHash() { var h = location.hash.slice(1); return h === 'business' || h === 'apply' ? h : 'apply'; }
  setMode(fromHash());
  window.addEventListener('popstate', function () { go(fromHash()); });
  window.addEventListener('hashchange', function () { go(fromHash()); });
})();
