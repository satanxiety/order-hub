/* Yasal metinler sayfası (kurumsal.html): işletme bilgilerini sunucudan okur, yalnız dolu alanların satırını açar.
   Unvanın geçtiği bütün yerler (data-f="unvan") aynı değerle yazılır; yanıt gelmezse sayfadaki yazılı hâli kalır.
   Paket satışı sunucuda açılırsa paket tablosu ve satış notları kendiliğinden değişir. */
(function () {
  'use strict';
  var UC = 'https://script.google.com/macros/s/AKfycbxcL7aDesUjUH22yMh18IZK9eL8J--DX0ts114PmPOQPyJvnAdNMuqTNJzMOdBmxBeb9A/exec';
  var yer = document.querySelectorAll('.durum'), elle = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (o) { window.addEventListener(o, function () { elle = true; }, { passive: true, once: true }); });

  function durum(m) {
    for (var i = 0; i < yer.length; i++) { yer[i].textContent = m; yer[i].hidden = !m; }
  }
  function hata() {
    durum('Bilgiler şu an yüklenemedi. ');
    for (var i = 0; i < yer.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Yeniden dene';
      b.addEventListener('click', oku);
      yer[i].appendChild(b);
    }
  }
  function satir(t, etiket, hucreler) {
    var r = t.insertRow();
    hucreler.forEach(function (x) {
      var c = document.createElement(etiket);
      c.textContent = String(x).slice(0, 160);
      r.appendChild(c);
    });
  }
  function yaz(d) {
    var a = document.querySelectorAll('[data-f]');
    for (var i = 0; i < a.length; i++) {
      var v = d[a[i].getAttribute('data-f')];
      v = typeof v === 'string' ? v.trim().slice(0, 300) : '';
      if (!v) continue;
      a[i].textContent = v;
      if (a[i].tagName === 'TD') a[i].parentNode.hidden = false;
    }
    if (d.satis !== true) return;
    var kutu = document.getElementById('paketler-liste');
    if (Array.isArray(d.planlar) && d.planlar.length) {
      var t = document.createElement('table');
      satir(t, 'th', ['Paket', 'İçerik', 'Süre', 'Fiyat (KDV dahil)']);
      d.planlar.slice(0, 12).forEach(function (p) {
        satir(t, 'td', [p.ad || '', (+p.kredi || 0) + ' kredi' + (p.not ? ' · ' + p.not : ''), '1 ay, kendiliğinden yenilenmez', (+p.tl || 0).toLocaleString('tr-TR') + ' TL']);
      });
      kutu.textContent = '';
      kutu.appendChild(t);
    }
    document.getElementById('not-satis').textContent = 'Paket satışı açıktır. Sipariş, panelde “Paket ve kredi” ekranından verilir; aşağıdaki form ve sözleşme sipariş ekranında onayınıza sunulur. Ödeme, sipariş sonrasında gösterilen talimata göre yapılır; bu sitede kart bilgisi istenmez ve saklanmaz.';
    document.getElementById('not-iade').hidden = true;
  }
  /* bilgiler yazılınca sayfa uzar: bir bölüme bağlantıyla gelen ve henüz kaydırmayan kişinin bölümü yerinde kalsın */
  function yerine() {
    var h = !elle && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (h) h.scrollIntoView();
  }
  function oku() {
    durum('İşletme bilgileri yükleniyor…');
    fetch(UC, { method: 'POST', credentials: 'omit', redirect: 'follow', body: JSON.stringify({ fn: 'odemeFirmaAcik', args: [] }) })
      .then(function (y) { return y.json(); })
      .then(function (j) { if (!j || !j.ok || !j.data) return hata(); durum(''); yaz(j.data); yerine(); })
      .catch(hata);
  }
  if (window.fetch) oku();
})();
