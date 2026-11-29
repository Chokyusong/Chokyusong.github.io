/* 첫 화면 배경을 손님이 바꿨는지 보고 정한다(작업 지시서 023, 대표 11-27 "바꾸면 움직임 없이"). 홈(.home-bg)·회사소개(첫 화면 .hero-bg) 공통.
   위에서부터 먼저 맞는 것:
   1) 영상 자리(video[data-slot])에 손님 영상이 있으면(data-src가 비어 있지 않으면) 그 영상이 화면 가득, 소리 없음·되풀이·자동 재생.
      영상이 뜨기 전, 움직임 줄이기를 켠 방문자, 못 트는 기기에는 사진 자리의 사진이 보인다.
   2) 사진 자리(img[data-slot])를 손님이 바꿨으면(쪽에 적은 기본 주소 data-default와 다르면) 그 사진이 그대로.
   3) 둘 다 아니면 지금처럼 움직이는 배경(home-motion.js).
   window.HeroOwn = 'video' | 'photo' | null. 값이 있으면 home-motion.js가 움직이는 배경을 시작하지 않는다(그리기 없음).
   손님 배경이면 <html>에 hero-own을 단다: 홈 덮개(.home-bg::after)를 회사소개 첫 화면과 같은 세기로 짙게 한다(index-1.css, 대표 11-27 "짙게 할 거고").
   글자 색·배치는 그대로, 회사소개 덮개는 원래 짙어 그대로다 */
(function () {
  window.HeroOwn = null;
  var bg = document.querySelector('.home .home-bg, section.hero .hero-bg');
  if (!bg) return;
  var img = bg.querySelector('img[data-slot]'), vid = bg.querySelector('video[data-slot]');
  var url = vid ? (vid.getAttribute('data-src') || '').trim() : '';
  var photo = !!(img && img.getAttribute('data-default') && img.getAttribute('src') !== img.getAttribute('data-default'));
  if (!url && !photo) return;
  window.HeroOwn = url ? 'video' : 'photo';
  document.documentElement.classList.add('hero-own');
  // 홈↔회사소개로 넘어올 때 멈춘 그림을 숨기고 앞 쪽의 마지막 배경을 까는 규칙(index-1.css·about-4.css)은 움직이는 배경에 맞춘 것이라
  // 손님 배경에서는 끈다: 손님 사진이 바로 보이게
  if (img) img.style.visibility = 'visible';
  document.documentElement.classList.remove('home-snap');
  if (!url || !vid) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  vid.muted = true; vid.loop = true; vid.playsInline = true; vid.autoplay = true;
  vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
  vid.addEventListener('playing', function () { vid.classList.add('on'); });
  vid.addEventListener('error', function () { vid.classList.remove('on'); });
  vid.src = url;
  var p = vid.play();
  if (p && p.catch) p.catch(function () { vid.classList.remove('on'); }); // 못 트는 기기는 사진만
  // 창이 안 보이면 쉬고, 다시 보이면 이어서 튼다
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) vid.pause();
    else { var q = vid.play(); if (q && q.catch) q.catch(function () {}); }
  });
})();
