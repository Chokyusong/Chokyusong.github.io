/* 첫 화면 글은 움직임 준비(.fx)와 글꼴(.fonts, 최대 1.5초)이 둘 다 될 때까지 감춘다(글꼴이 바뀌며 튀지 않게, 대표 11-12). 움직임 줄이기에서는 감추지 않는다 */
(function () { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; var r = document.documentElement; r.classList.add('pre');
  function ok() { r.classList.add('fonts'); } setTimeout(ok, 1500);
  setTimeout(function () { r.classList.add('bgok'); }, 3000);
  document.addEventListener('DOMContentLoaded', function () { requestAnimationFrame(function () { if (document.fonts && document.fonts.ready) document.fonts.ready.then(ok); else ok(); }); });
})();