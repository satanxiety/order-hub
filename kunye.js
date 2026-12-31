/* Şirket bilgileri: kurumsal.html ile aynı sunucu ucunu okur ve yalnız dolu alanların satırını açar.
   Değerler hiçbir dosyada durmaz; yanıt gelmezse ya da alanlar boşsa bölümün tamamı gizli kalır.
   Yalnız /hakkimizda/ ve /iletisim/ sayfalarında yüklenir. */
(function () {
  'use strict';
  var UC = 'https://script.google.com/macros/s/AKfycbxcL7aDesUjUH22yMh18IZK9eL8J--DX0ts114PmPOQPyJvnAdNMuqTNJzMOdBmxBeb9A/exec';
  var kutu = document.getElementById('sirket-bilgileri');
  if (!kutu || !window.fetch) return;

  function baglanti(alan, v) {
    if (alan === 'eposta' && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(v)) return 'mailto:' + v;
    if (alan === 'telefon' && /^\+?[\d\s()-]{10,20}$/.test(v)) return 'tel:' + v.replace(/[^\d+]/g, '');
    return '';
  }

  fetch(UC, { method: 'POST', credentials: 'omit', redirect: 'follow', body: JSON.stringify({ fn: 'odemeFirmaAcik', args: [] }) })
    .then(function (y) { return y.json(); })
    .then(function (j) {
      if (!j || !j.ok || !j.data) return;
      var alanlar = kutu.querySelectorAll('[data-f]'), dolu = 0;
      for (var i = 0; i < alanlar.length; i++) {
        var ad = alanlar[i].getAttribute('data-f'), v = j.data[ad];
        v = typeof v === 'string' ? v.trim().slice(0, 300) : '';
        if (!v) continue;
        var adres = baglanti(ad, v), hedef = alanlar[i];
        if (adres) {
          hedef = document.createElement('a');
          hedef.setAttribute('href', adres);
          alanlar[i].appendChild(hedef);
        }
        hedef.textContent = v;
        alanlar[i].parentNode.hidden = false;
        dolu++;
      }
      if (dolu) kutu.hidden = false;
    })
    .catch(function () {});
})();
