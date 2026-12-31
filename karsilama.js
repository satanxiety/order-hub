/* Orderhub sitesi: bütün sayfaların ortak betiği.
   1) Panelde oturumu açık olan ziyaretçi ana sayfadan doğrudan panele gider. Alt sayfalarda (html data-oturum="kal") kalır.
   2) Açılış: yol çizgisi bir kez dolar (çizim CSS'te).
   3) Tanıtım videosu: yeri baştan ayrılıdır. Görünür olunca sessiz döner; "Sesli izle" baştan ve sesli başlatır. Dosya yüklenemezse blok kapanır.
   4) Kısa filmler: kapağa dokununca pencerede sesli açılır. Pencere desteklenmiyorsa bağlantı dosyayı açar.
   5) Reklam ya da profil bağlantısının kısa adı (?k=silik-tuslar) site içi bağlantılara eklenir. Cihazda saklanmaz.
      Büyük harf, boşluk ve alt çizgi düzeltilir (Silik_Tuslar → silik-tuslar); başvuru formu adı <html data-kaynak>'tan okur.
   6) Telefon menüsü: Esc, dışına dokunma, bağlantı seçme ve odağın menüden çıkması menüyü kapatır.
   7) Sayfanın yarısını geçen ziyaretçi için başvuru sayfası önceden indirilir (yalnız hızlı bağlantıda, veri tasarrufu kapalıyken).
   Adres parametreleri: ?durgun=1 hareketi atlar, son hali gösterir. ?kal=1 oturum açıkken de bu sayfada kalır. */
(function () {
  'use strict';
  var kok = document.documentElement;
  var panel = kok.getAttribute('data-panel') || 'panel';
  var sorgu = location.search || '';
  var durgun = /[?&]durgun=1\b/.test(sorgu);

  try {
    if (kok.getAttribute('data-oturum') !== 'kal' && !durgun && !/[?&]kal=1\b/.test(sorgu) && localStorage.getItem('oh_pass')) {
      location.replace(panel + location.search + location.hash);
      return;
    }
  } catch (e) {}

  var azHareket = false;
  try { azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var canli = !durgun && !azHareket;
  if (canli) kok.classList.add('canli');

  /* Panelde (uyKod) ve sunucuda (uyeKod_) aynı süzgeç var, yalnız küçük harf ve tire geçer. "s-" ile başlayanlar formdaki sorunun yanıtlarına ayrılmıştır. */
  function kaynakAdi() {
    var m = /[?&]k=([^&]*)/.exec(sorgu), k = '';
    try { k = m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; } catch (e) {}
    k = k.trim().toLowerCase().replace(/[\s_-]+/g, '-').slice(0, 24).replace(/-$/, '');
    return /^[a-z0-9][a-z0-9-]*$/.test(k) && k.indexOf('s-') !== 0 ? k : '';
  }

  /* ad hemen yazılır: başvuru sayfasının betiği DOMContentLoaded'dan önce okur */
  var k = kaynakAdi();
  if (k) kok.setAttribute('data-kaynak', k);

  function kaynakTasi() {
    if (!k) return;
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

  function tanitim() {
    var kutu = document.getElementById('tanitim');
    if (!kutu) return;
    var video = kutu.querySelector('video'), kaynak = kutu.querySelector('source');
    var sesli = kutu.querySelector('.sesli'), dugme = kutu.querySelector('.film-oynat'), durdu = azHareket;
    function gizle() { kutu.hidden = true; }
    function oynat() { var p = video.play(); if (p && p.catch) p.catch(function () { dugme.hidden = false; }); }
    video.controls = false;                      /* betik yoksa tarayıcının kendi denetimleri kalır */
    dugme.hidden = !azHareket;
    video.addEventListener('error', gizle);
    kaynak.addEventListener('error', gizle);
    video.addEventListener('play', function () { dugme.hidden = true; });
    dugme.addEventListener('click', function () { durdu = false; oynat(); });
    video.addEventListener('click', function () {
      if (video.controls) return;
      if (video.paused) { durdu = false; oynat(); } else { durdu = true; video.pause(); dugme.hidden = false; }
    });
    sesli.addEventListener('click', function () { durdu = false; video.controls = true; video.muted = false; video.loop = false; video.currentTime = 0; oynat(); });
    video.addEventListener('volumechange', function () { sesli.hidden = !video.muted; });
    video.addEventListener('ended', function () { video.controls = false; video.muted = true; video.loop = true; if (azHareket) dugme.hidden = false; else oynat(); });
    if (!('IntersectionObserver' in window)) { dugme.hidden = false; return; }
    new IntersectionObserver(function (g) {
      if (!g[0].isIntersecting) video.pause(); else if (!durdu) oynat();
    }, { threshold: 0.5 }).observe(video);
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
      pencere.setAttribute('aria-label', k.getAttribute('data-ad'));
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
    pencere.querySelector('.film-siradaki').hidden = kart.length < 2;
    pencere.querySelector('.film-siradaki').addEventListener('click', function () { ac(sira + 1); });
    pencere.querySelector('.film-kapat').addEventListener('click', function () { pencere.close(); });
    pencere.addEventListener('click', function (o) { if (o.target === pencere) pencere.close(); });
    pencere.addEventListener('close', function () { video.pause(); video.removeAttribute('src'); video.load(); });
  }

  function menu() {
    var m = document.querySelector('details.menu');
    if (!m) return;
    document.addEventListener('click', function (o) {
      if (m.open && (!m.contains(o.target) || (o.target.closest && o.target.closest('.menu-liste a')))) m.open = false;
    });
    m.addEventListener('focusout', function (o) {
      if (m.open && o.relatedTarget && !m.contains(o.relatedTarget)) m.open = false;
    });
    document.addEventListener('keydown', function (o) {
      if (o.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); }
    });
  }

  function onIndir() {
    var b = navigator.connection, a = document.querySelector('main a.dugme.ana[data-k]');
    if (!a || !b || b.saveData || b.effectiveType !== '4g') return;
    function bak() {
      if (window.scrollY + window.innerHeight < document.documentElement.scrollHeight / 2) return;
      window.removeEventListener('scroll', bak);
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = a.getAttribute('href').split('#')[0];
      document.head.appendChild(l);
    }
    window.addEventListener('scroll', bak, { passive: true });
  }

  hazir(function () {
    kaynakTasi();
    menu();
    onIndir();
    tanitim();
    filmler();
  });
})();
