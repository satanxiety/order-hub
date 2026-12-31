/* Açılış filmi (31.12.2026): kareleri tuvale çizer, kaydırma ilerletir. Kitaplık yok, dışarıya istek yok.
   Çalışmadığı haller (durağan görüntü kalır): betik kapalı, hareket azaltma, ?durgun=1, veri tasarrufu, 2g bağlantı.
   Kareler sayfa yüklendikten (load) sonra, seyrekten sıka doğru iner; eksik karenin yerinde en yakını çizilir.
   Üst şerit film ekrandayken saydamdır; film bitince ya da telefon menüsü açılınca kendi zeminine döner. */
(function () {
  'use strict';
  var film = document.querySelector('[data-film]');
  if (!film || !window.matchMedia || !window.requestAnimationFrame) return;
  var bag = navigator.connection || {};
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || /[?&]durgun=1\b/.test(location.search) || bag.saveData || /(^|-)2g$/.test(bag.effectiveType || '')) return;
  var genis = matchMedia('(min-width:760px) and (min-aspect-ratio:1/1)');
  var tuval = film.querySelector('canvas'), cx = tuval.getContext('2d', { alpha: false });
  var bolumler = [].slice.call(film.querySelectorAll('.film-bolum')), duraklar = [].slice.call(film.querySelectorAll('.film-hat li'));
  /* bölümlerin kaydırmadaki yeri (başlangıç) ve durakların yandığı yer */
  var YER = [0, 0.13, 0.37, 0.6, 0.83], DURAK = [0, 0.4, 0.66, 0.95];
  var set = null, kareler = [], simdi = 0, giris = 0, girisBas = 0, donuyor = false, sonKare = -1, sonB = -1;

  function yukle(ad) {
    set = ad;
    var n = +film.getAttribute('data-' + ad), yol = film.getAttribute('data-yol') + ad + '/', sira = [], var_ = {}, benim = [];
    [16, 8, 4, 2, 1].forEach(function (a) { for (var i = 0; i < n; i += a) if (!var_[i]) { var_[i] = 1; sira.push(i); } });
    kareler = benim; kareler.length = n; sonKare = -1;
    var k = 0;
    function sonraki() {
      if (k >= sira.length || set !== ad) return;
      var i = sira[k++], im = new Image();
      im.decoding = 'async';
      im.onload = function () { benim[i] = im; if (benim === kareler) { if (i === 0) { film.classList.add('hazir'); } sonKare = -1; uyan(); } sonraki(); };
      im.onerror = sonraki;
      im.src = yol + ('00' + i).slice(-3) + '.webp';
    }
    for (var e = 0; e < 6; e++) sonraki();
  }
  function yakin(i) { for (var d = 0; d < kareler.length; d++) { if (kareler[i - d]) return kareler[i - d]; if (kareler[i + d]) return kareler[i + d]; } return null; }
  function ciz(p) {
    var i = Math.round(p * (kareler.length - 1)); if (i === sonKare) return;
    var a = yakin(i); if (!a) return;
    if (a === kareler[i]) sonKare = i;
    if (tuval.width !== a.naturalWidth || tuval.height !== a.naturalHeight) { tuval.width = a.naturalWidth; tuval.height = a.naturalHeight; }
    cx.drawImage(a, 0, 0);
  }
  function yazi(p) {
    var b = 0; YER.forEach(function (y, i) { if (p >= y) b = i; });
    if (b !== sonB) { sonB = b; film.setAttribute('data-b', b); bolumler.forEach(function (e, i) { e.classList.toggle('simdi', i === b); e.classList.toggle('gecti', i < b); }); }
    duraklar.forEach(function (e, i) { e.classList.toggle('gecti', p >= DURAK[i]); });
    film.style.setProperty('--ilerleme', p.toFixed(4));
  }
  function hedef() { var r = film.getBoundingClientRect(), y = r.height - innerHeight; return y > 0 ? Math.min(1, Math.max(0, -r.top / y)) : 0; }
  function dongu(t) {
    var h = hedef();
    /* ilk açılışta koli kendiliğinden yola çıkar */
    if (giris < 1 && kareler[0]) { if (!girisBas) girisBas = t; giris = Math.min(1, (t - girisBas) / 2600); }
    var g = 0.07 * (1 - Math.pow(1 - giris, 3)), son = g + (1 - g) * h;
    simdi += (son - simdi) * 0.16; if (Math.abs(son - simdi) < 0.0004) simdi = son;
    ciz(simdi); yazi(h);
    if (simdi !== son || giris < 1 && kareler[0]) requestAnimationFrame(dongu); else donuyor = false;
  }
  function uyan() { if (!donuyor) { donuyor = true; requestAnimationFrame(dongu); } }
  var ust = document.querySelector('.ust'), menu = document.querySelector('details.menu');
  function serit() { ust.classList.toggle('seffaf', film.getBoundingClientRect().bottom > ust.offsetHeight && !(menu && menu.open)); }
  function kay() { uyan(); serit(); }
  film.classList.add('acik'); yazi(hedef()); serit();
  addEventListener('scroll', kay, { passive: true }); addEventListener('resize', kay);
  if (menu) menu.addEventListener('toggle', serit);
  /* #nasil: film açıkken bölümler yapışık sahnenin içindedir, çapa ikinci bölümün kaydırma yerine taşınır */
  var capa = film.querySelector('.film-capa'), ikinci = document.getElementById('nasil');
  if (capa && ikinci) {
    ikinci.removeAttribute('id'); capa.id = 'nasil';
    var gez = performance.getEntriesByType('navigation')[0];
    if (location.hash === '#nasil' && (!gez || gez.type === 'navigate')) addEventListener('load', function () { capa.scrollIntoView(); });
  }
  function sec() { yukle(genis.matches ? 'g' : 'd'); }
  if (genis.addEventListener) genis.addEventListener('change', sec);
  if (document.readyState === 'complete') sec(); else addEventListener('load', sec);
})();
