/* 첫 화면 글은 글꼴이 다 온 뒤에 보인다(최대 1.5초). 처음 들어올 때 기본 글꼴로 먼저 그려졌다가 글꼴이 바뀌며 크기·자리가 튀었다(대표 11-12 "회사소개로 넘어가면 화면이 튄다") */
(function () { var r = document.documentElement; r.classList.add('pre');
  function ok() { r.classList.add('fonts'); }
  setTimeout(ok, 1500);
  document.addEventListener('DOMContentLoaded', function () { requestAnimationFrame(function () { if (document.fonts && document.fonts.ready) document.fonts.ready.then(ok); else ok(); }); });
})();