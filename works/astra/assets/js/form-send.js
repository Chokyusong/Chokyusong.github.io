// CONTACT 양식을 서버(/api/form/<종류>)로 보낸다. 쪽 스크립트의 보내기 자리가 window.sendForm을 부른다(시안 시절 port-mockups가 바꿔 둔 자리).
// 접수되면 시안의 접수 화면(done)을 그대로 열고, 안 되면 보내기 단추 아래에 시안의 오류 글 모양(.err)으로 알린다.
(function () {
  var shown = Date.now();
  var FORMAT = '형식을 확인해 주세요';

  function line(f) {
    var p = f.querySelector('.send-err');
    if (!p) {
      p = document.createElement('p');
      p.className = 'err send-err';
      p.setAttribute('role', 'alert');
      f.querySelector('.actions').insertAdjacentElement('afterend', p);
    }
    return p;
  }
  function say(f, text) { var p = line(f); p.textContent = text; p.style.display = text ? 'block' : 'none'; }

  // 오류 글을 바꾼 칸은 다시 쓰면 원래 글로 돌린다
  function restore(err) { if (err && err.hasAttribute('data-orig')) { err.textContent = err.getAttribute('data-orig'); err.removeAttribute('data-orig'); } }

  Array.prototype.forEach.call(document.querySelectorAll('.form'), function (f) {
    // 사람에게는 보이지 않는 칸. 채워져 오면 서버가 받은 척하고 버린다
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = '_hp'; hp.tabIndex = -1; hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    f.appendChild(hp);
    f.addEventListener('input', function (e) {
      say(f, '');
      var fd = e.target.closest && e.target.closest('.k-field');
      if (fd) restore(fd.querySelector('.err'));
    });
    f.addEventListener('reset', function () {
      say(f, '');
      Array.prototype.forEach.call(f.querySelectorAll('.err'), restore);
    });
  });

  window.sendForm = function (f, kind, done) { say(f, '포트폴리오용 사본이라 실제로 접수되지 않습니다. 실제 지원은 astracp.kr에서 해 주세요.'); return;
    if (f.getAttribute('aria-busy') === 'true') return;
    var data = { _t: Date.now() - shown };
    Array.prototype.forEach.call(f.querySelectorAll('input[name], textarea[name], select[name]'), function (el) {
      data[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    var btn = f.querySelector('button[type=submit]');
    f.setAttribute('aria-busy', 'true'); btn.disabled = true; say(f, '');
    function end() { f.removeAttribute('aria-busy'); btn.disabled = false; }

    fetch('/api/form/' + kind, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'same-origin',
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; });
    }).then(function (x) {
      end();
      if (x.status === 200 && x.j.ok) { done(); return; }
      if (x.status === 400 && x.j.field) {
        var el = f.querySelector('[name="' + x.j.field + '"]');
        var fd = el && (el.closest('.k-field') || el.closest('.agree-wrap'));
        if (fd) {
          var err = fd.querySelector('.err') || (el.id && document.getElementById(el.id + '-e'));
          if (err && el.type !== 'checkbox' && el.value.trim()) { if (!err.hasAttribute('data-orig')) err.setAttribute('data-orig', err.textContent); err.textContent = FORMAT; }
          fd.classList.add('bad'); el.setAttribute('aria-invalid', 'true'); el.focus();
          return;
        }
      }
      say(f, x.status === 429 ? '잠시 뒤에 다시 보내 주세요.' : '보내지 못했습니다. 잠시 뒤에 다시 시도해 주세요.');
    }, function () {
      end();
      say(f, '인터넷 연결을 확인하고 다시 보내 주세요.');
    });
  };
})();
