(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  var anim = function (el, kf, o) { return el && el.animate ? el.animate(kf, o) : null; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // 카톡 상담·인스타·블로그: 주소를 아직 받지 않아 어디로도 가지 않는다(가짜 주소를 넣지 않는다)
  $$('a[href="#"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });

  // 카톡 상담: 채널 주소를 아직 받지 않아 어디로도 가지 않는다(가짜 주소를 넣지 않는다)
  $$('a[href="#"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });

})();
