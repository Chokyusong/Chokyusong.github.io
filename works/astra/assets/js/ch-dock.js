/* 오른쪽 아래 떠 있는 동그라미 단추(카카오톡·채널·블로그)는 그 쪽의 첫 화면에서만 보인다(대표 11-24 "맨 위 페이지에만").
   한 화면씩 넘기는 PC는 지금 화면 번호(Deck.cur, 브랜드는 .scene.current)가 첫 화면일 때, 스크롤하는 휴대폰은 첫 화면이 3분의 1 넘게 보일 때. 벗어나면 아래로 살짝 내려가며 사라진다 */
(function () {
  var dock = document.querySelector('.ch-dock'), first = document.querySelector('.scene');
  if (!dock) return;
  // 관리자 "사이트 정보"에 주소를 아직 안 넣은 동그라미(href="#")는 보이되 눌러도 아무 일 없게(대표 11-24 "숨기지 말고 아무 반응 없게")
  dock.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === '#') e.preventDefault(); });
  if (!first) return;
  var heroSeen = true, shown = null;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { heroSeen = es[0].intersectionRatio > 0.34; }, { threshold: [0, 0.34, 0.6, 1] }).observe(first);
  function tick() {
    var D = window.Deck, cur = document.querySelector('.scene.current');
    var on = D && D.on ? D.cur === 0 : cur ? cur === first : heroSeen; // 브랜드 쪽은 자기 화면 넘김(.scene.current)
    if (on !== shown) { shown = on; dock.classList.toggle('away', !on); if (!on && dock.contains(document.activeElement)) document.activeElement.blur(); }
    requestAnimationFrame(tick);
  }
  tick();
})();
