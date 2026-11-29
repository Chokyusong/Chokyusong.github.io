/* 홈에서 휠·밀기로 넘어왔으면(/이 5초 안에 남긴 표시) 배경과 마우스 빛을 홈에서 이어받는다(대표 11-13 "배경이랑 인터랙티브가 끊겨 보인다").
   배경 시계는 /works/astra/assets/js/home-motion.js가 이어 주고, 빛·그림 위치는 아래 heroFrame 앞에서 받는다. 움직이는 배경이 준비되기 전에는 멈춘 그림을 보이지 않는다
   (멈춘 그림은 확대가 달라 튄다). 쪽 사이 이동 겹침을 0.6초로 늘려 홈의 마지막 화면이 천천히 넘어간다. 첫 화면 글은 흐린 데서 천천히 떠오른다 */
(function () { try { var o = JSON.parse(sessionStorage.getItem('astra-from-home') || 'null'); sessionStorage.removeItem('astra-from-home');
  if (o && Date.now() - o.t < 5000) { var r = document.documentElement; r.classList.add('from-home'); window.__fromHome = o.s || {};
    // 홈이 떠날 때 남긴 마지막 배경 한 장을 움직이는 배경 자리 밑에 깐다. 배경이 준비되면 그 위로 0.3초에 떠올라 덮는다(대표 11-16 휴대폰 깜빡임)
    if (o.snap) { r.classList.add('home-snap'); r.style.setProperty('--home-snap', 'url("' + o.snap + '")');
      var s = o.s || {}; r.style.setProperty('--home-snap-tf', 'translate3d(' + (+s.px || 0).toFixed(2) + 'px,' + (+s.py || 0).toFixed(2) + 'px,0) scale(1.03)'); } } } catch (e) {} })();