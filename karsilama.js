/* Orderhub karşılama sayfası.
   1) Panelde oturumu açık olan ziyaretçi doğrudan panele gider.
   2) Açılış sahnesi: kâr sayacı ve sütunların sırası (çizimin kendisi CSS'te).
   3) Tanıtım videosu bloğu gizli başlar: dosya sunucuda varsa açılır, yüklenemezse yeniden gizlenir.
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
    function gizle() { kutu.hidden = true; }
    function goster() {
      kutu.hidden = false;
      if (azHareket || !('IntersectionObserver' in window)) return;
      new IntersectionObserver(function (g) {
        if (g[0].isIntersecting) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        else video.pause();
      }, { threshold: 0.5 }).observe(video);
    }
    if (!video || !kaynak || !window.fetch) { gizle(); return; }
    video.addEventListener('error', gizle);
    kaynak.addEventListener('error', gizle);
    fetch(kaynak.getAttribute('src'), { method: 'HEAD' }).then(function (y) {
      if (y.ok && /^video\//.test(y.headers.get('content-type') || '')) goster(); else gizle();
    }).catch(gizle);
  }

  hazir(function () {
    if (canli) { sutunlar(); sayac(); }
    tanitim();
  });
})();
