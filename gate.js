/* Shared client-side access gate (pure-JS synchronous SHA-256, works on file:// and https://). */
(function () {
  var SALT = 'anlan275::';
  var EXPECTED = '6033081ae0e16b1b041dfc96f590ebd5a32ce64ac63b23215640b0036c772b7a';
  var KEY = 'anlan275_auth_v1';

  // Compact FIPS 180-4 SHA-256 over UTF-8 string
  function sha256(ascii) {
    function rr(v, n) { return (v >>> n) | (v << (32 - n)); }
    var pow = Math.pow, max = pow(2, 32), i, j, res = '';
    var words = [], bitLen = 0;
    // UTF-8 encode
    var utf8 = unescape(encodeURIComponent(ascii));
    var len = utf8.length;
    bitLen = len * 8;
    var hash = sha256.h = sha256.h || [];
    var k = sha256.k = sha256.k || [];
    var primeCnt = k.length, isComp = {};
    for (var cand = 2; primeCnt < 64; cand++) {
      if (!isComp[cand]) {
        for (i = 0; i < 313; i += cand) isComp[i] = cand;
        hash[primeCnt] = (pow(cand, 0.5) * max) | 0;
        k[primeCnt++] = (pow(cand, 1 / 3) * max) | 0;
      }
    }
    utf8 += '\x80';
    while (utf8.length % 64 - 56) utf8 += '\x00';
    for (i = 0; i < utf8.length; i++) {
      j = utf8.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((bitLen / max) | 0);
    words[words.length] = (bitLen | 0);
    var h = hash.slice(0);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = h.slice(0);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = h[0], e = h[4];
        var t1 = h[7]
          + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25))
          + ((e & h[5]) ^ ((~e) & h[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22))
          + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(t1 + t2) | 0].concat(h);
        h[4] = (h[4] + t1) | 0;
        h.length = 8;
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (h[i] >> (j * 8)) & 255;
        res += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return res;
  }

  function isUnlocked() {
    try { return sessionStorage.getItem(KEY) === EXPECTED; }
    catch (_) { return false; }
  }

  window.anlanSha256 = sha256;
  window.anlanIsUnlocked = isUnlocked;
  window.anlanLock = function () {
    try { sessionStorage.removeItem(KEY); } catch (_) {}
    location.reload();
  };

  if (isUnlocked()) return;

  // Hide underlying page immediately to prevent flash
  var hideStyle = document.createElement('style');
  hideStyle.id = 'anlanGateHide';
  hideStyle.textContent = 'body>*:not(#anlanGateOverlay){visibility:hidden!important;pointer-events:none!important}html,body{overflow:hidden!important;margin:0!important}';
  (document.head || document.documentElement).appendChild(hideStyle);

  function mountGate() {
    if (document.getElementById('anlanGateOverlay')) return;
    var ov = document.createElement('div');
    ov.id = 'anlanGateOverlay';
    ov.innerHTML =
      '<style>' +
      '#anlanGateOverlay{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;' +
      'background:radial-gradient(circle at 50% 25%,#3c3229 0%,#211c17 65%,#15120f 100%);font-family:"Microsoft YaHei","PingFang SC",sans-serif;color:#f4efe6}' +
      '.ag-card{width:100%;max-width:420px;background:#fcfaf6;color:#2b251f;border-radius:10px;padding:34px 30px 28px;' +
      'box-shadow:0 24px 60px rgba(0,0,0,.48);border:1px solid #d9cfbe;text-align:center}' +
      '.ag-eyebrow{font:11px/1.2 Georgia,serif;letter-spacing:2.8px;color:#946a45;margin-bottom:8px}' +
      '.ag-title{font:600 22px/1.35 SimSun,"STSong",serif;letter-spacing:1.2px;margin:0 0 6px;color:#2a231c}' +
      '.ag-sub{font-size:13px;color:#6c6358;margin:0 0 22px}' +
      '.ag-form{display:flex;flex-direction:column;gap:12px}' +
      '.ag-input{width:100%;box-sizing:border-box;padding:12px 14px;font-size:15px;letter-spacing:2px;text-align:center;' +
      'border:1.5px solid #cbc1b2;border-radius:6px;background:#fff;color:#2a231c;outline:none;transition:.15s}' +
      '.ag-input:focus{border-color:#8c5432;box-shadow:0 0 0 3px rgba(140,84,50,.15)}' +
      '.ag-btn{width:100%;padding:11px;font-size:14.5px;font-weight:600;letter-spacing:1.5px;color:#fff;' +
      'background:#5d412f;border:none;border-radius:6px;cursor:pointer;transition:.15s}' +
      '.ag-btn:hover{background:#493224}' +
      '.ag-err{min-height:18px;font-size:12.5px;color:#c23b32;margin-top:2px}' +
      '.ag-shake{animation:agShake .32s ease}' +
      '@keyframes agShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}' +
      '.ag-foot{margin-top:16px;font-size:11.5px;color:#8e8477}' +
      '</style>' +
      '<div class="ag-card" id="agCard">' +
      '<div class="ag-eyebrow">ANLAN SHANGHAI 275</div>' +
      '<h1 class="ag-title">设计方案交付与决策门户</h1>' +
      '<p class="ag-sub">布局决策 · 美学精修 · 静态渲染画册（63 图）</p>' +
      '<form class="ag-form" id="agForm" autocomplete="off">' +
      '<input class="ag-input" id="agPass" type="password" placeholder="请输入访问密码" autofocus required>' +
      '<button class="ag-btn" type="submit">解锁进入</button>' +
      '<div class="ag-err" id="agErr"></div>' +
      '</form>' +
      '<div class="ag-foot">仅限项目评审成员访问</div>' +
      '</div>';
    document.body.appendChild(ov);

    var form = document.getElementById('agForm');
    var input = document.getElementById('agPass');
    var err = document.getElementById('agErr');
    var card = document.getElementById('agCard');
    setTimeout(function () { try { input.focus(); } catch (_) {} }, 30);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = (input.value || '').trim();
      if (sha256(SALT + val) === EXPECTED) {
        try { sessionStorage.setItem(KEY, EXPECTED); } catch (_) {}
        var hs = document.getElementById('anlanGateHide');
        if (hs) hs.remove();
        ov.remove();
        window.dispatchEvent(new Event('anlan-unlocked'));
      } else {
        err.textContent = '访问密码不正确，请重试。';
        card.classList.remove('ag-shake');
        void card.offsetWidth;
        card.classList.add('ag-shake');
        input.select();
      }
    });
  }

  if (document.body) mountGate();
  else document.addEventListener('DOMContentLoaded', mountGate);
})();
