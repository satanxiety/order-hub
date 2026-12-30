/* Orderhub karşılama sayfası.
   1) Panelde oturumu açık olan ziyaretçi doğrudan panele gider.
   2) Açılış sahnesi: kâr sayacı ve sütunların sırası (çizimin kendisi CSS'te).
   3) Tanıtım videosu bloğu gizli başlar: dosya sunucuda varsa açılır, yüklenemezse yeniden gizlenir.
      Sessiz döner; "Sesli izle" baştan başlatır, bitince yeniden sessiz döngüye geçer.
   4) Kısa filmler (yalnız Türkçe sayfa): kapağa dokununca pencerede sesli açılır. Pencere desteklenmiyorsa bağlantı dosyayı açar.
   5) Reklam ya da profil bağlantısının kısa adı (?k=silik-tuslar) "Başvur" ve dil bağlantılarının adresine eklenir. Cihazda saklanmaz.
   Adres parametreleri: ?durgun=1 hareketi atlar, son hali gösterir. ?kal=1 oturum açıkken de bu sayfada kalır. */
(function () {
  'use strict';
  var kok = document.documentElement;
  var panel = kok.getAttribute('data-panel') || 'panel';
  var sorgu = location.search || '';
  var durgun = /[?&]durgun=1\b/.test(sorgu);

  try {
    if (!durgun && !/[?&]kal=1\b/.test(sorgu) && localStorage.getItem('oh_pass')) {
      location.replace(panel + location.search + location.hash);
      return;
    }
  } catch (e) {}

  var azHareket = false;
  try { azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canli = !durgun && !azHareket;
  if (canli) kok.classList.add('canli');

  /* Aynı süzgeç panelde (uyKod) ve sunucuda (uyeKod_) var; "s-" ile başlayanlar formdaki sorunun yanıtlarına ayrılmıştır. */
  function kaynakTasi() {
    var k = (/[?&]k=([a-z0-9][a-z0-9-]{0,23})(?:&|$)/.exec(sorgu) || [])[1];
    if (!k || k.indexOf('s-') === 0) return;
    var a = document.querySelectorAll('a[data-k]');
    for (var i = 0; i < a.length; i++) {
      var h = a[i].getAttribute('href').split('#');
      a[i].setAttribute('href', h[0] + '?k=' + k + (h.length > 1 ? '#' + h[1] : ''));
    }
  }

  function hazir(f) {
    if (document.readyState !== 'loading') f();
    else document.addEventListener('DOMContentLoaded', f);
  }

  /* 62350 → "₺62.350" */
  function bicim(n, onek, ayrac) {
    return onek + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ayrac);
  }

  function sayac() {
    var el = document.getElementById('kar');
    if (!el || !window.requestAnimationFrame) return;
    var hedef = parseInt(el.getAttribute('data-sayi'), 10);
    if (!hedef) return;
    var onek = el.getAttribute('data-onek') || '';
    var ayrac = el.getAttribute('data-ayrac') || '';
    var son = el.textContent;
    var sure = 1500, gecikme = 500, bas = null;
    el.textContent = bicim(0, onek, ayrac);
    function adim(t) {
      if (bas === null) bas = t;
      var p = (t - bas - gecikme) / sure;
      if (p >= 1) { el.textContent = son; return; }
      if (p > 0) el.textContent = bicim(Math.round(hedef * (1 - Math.pow(1 - p, 3))), onek, ayrac);
      requestAnimationFrame(adim);
    }
    requestAnimationFrame(adim);
  }

  function sutunlar() {
    var s = document.querySelectorAll('.grafik rect');
    for (var i = 0; i < s.length; i++) s[i].style.animationDelay = (700 + i * 26) + 'ms';
  }

  function tanitim() {
    var kutu = document.getElementById('tanitim');
    if (!kutu) return;
    var video = kutu.querySelector('video');
    var kaynak = kutu.querySelector('source');
    var sesli = kutu.querySelector('.sesli');
    function gizle() { kutu.hidden = true; }
    function oynat() { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    function goster() {
      kutu.hidden = false;
      if (azHareket || !('IntersectionObserver' in window)) return;
      new IntersectionObserver(function (g) {
        if (g[0].isIntersecting) oynat(); else video.pause();
      }, { threshold: 0.5 }).observe(video);
    }
    if (!video || !kaynak || !window.fetch) { gizle(); return; }
    if (sesli) {
      sesli.addEventListener('click', function () { video.muted = false; video.loop = false; video.currentTime = 0; oynat(); });
      video.addEventListener('volumechange', function () { sesli.hidden = !video.muted; });
      video.addEventListener('ended', function () { video.muted = true; video.loop = true; if (!azHareket) oynat(); });
    }
    video.addEventListener('error', gizle);
    kaynak.addEventListener('error', gizle);
    fetch(kaynak.getAttribute('src'), { method: 'HEAD' }).then(function (y) {
      if (y.ok && /^video\//.test(y.headers.get('content-type') || '')) goster(); else gizle();
    }).catch(gizle);
  }

  function filmler() {
    var kart = document.querySelectorAll('.film-kart');
    var pencere = document.getElementById('film-pencere');
    if (!kart.length || !pencere || !pencere.showModal) return;
    var video = pencere.querySelector('video');
    var sira = 0;
    function ac(i) {
      sira = i % kart.length;
      var k = kart[sira], t = document.querySelector('#tanitim video');
      if (t) t.pause();
      pencere.setAttribute('aria-label', k.querySelector('.film-ad').textContent);
      video.poster = k.querySelector('img').src;
      video.src = k.href;
      if (!pencere.open) pencere.showModal();
      var p = video.play(); if (p && p.catch) p.catch(function () {});
    }
    function dinle(k, i) {
      k.addEventListener('click', function (o) {
        if (o.ctrlKey || o.metaKey || o.shiftKey || o.altKey) return;
        o.preventDefault();
        ac(i);
      });
    }
    for (var i = 0; i < kart.length; i++) dinle(kart[i], i);
    pencere.querySelector('.film-siradaki').addEventListener('click', function () { ac(sira + 1); });
    pencere.querySelector('.film-kapat').addEventListener('click', function () { pencere.close(); });
    pencere.addEventListener('click', function (o) { if (o.target === pencere) pencere.close(); });
    pencere.addEventListener('close', function () { video.pause(); video.removeAttribute('src'); video.load(); });
  }

  hazir(function () {
    kaynakTasi();
    if (canli) { sutunlar(); sayac(); }
    tanitim();
    filmler();
  });
})();
