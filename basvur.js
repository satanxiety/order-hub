/* Başvuru sayfası (/basvur/): paneldeki "Kayıt ol" formunun hafif hâli. Aynı sunucu işlevine (registerApply) aynı alanları yollar,
   başvuru panelde aynı bekleyenler listesine düşer. Şifre yalnız bu istekle gider, cihazda saklanmaz, adrese yazılmaz.
   Robot kontrolü paneldeki powSolve ile aynıdır: SHA-256("ohpow1|<ms>|<kullanıcı adı küçük harf>|<n>") ilk 18 biti sıfır olmalı
   (ortalama 260 bin deneme, telefonda bir iki saniye). Kural değişirse sunucu, panel ve bu dosya birlikte değişir. */
(function () {
  'use strict';
  var UC = 'https://script.google.com/macros/s/AKfycbxcL7aDesUjUH22yMh18IZK9eL8J--DX0ts114PmPOQPyJvnAdNMuqTNJzMOdBmxBeb9A/exec';
  var form = document.getElementById('basvuru-form');
  if (!form || !window.fetch || !window.TextEncoder) return;
  var dugme = form.querySelector('button[type=submit]'), genel = document.getElementById('h-genel');
  var kaynak = document.documentElement.getAttribute('data-kaynak') || '', yazi = dugme.textContent;
  if (kaynak) document.getElementById('a-kaynak').hidden = true;
  dugme.disabled = false;

  /* ---------- robot kontrolü ---------- */
  var K = [], W = new Int32Array(64);
  (function () {
    for (var n = 2; K.length < 64; n++) {
      var asal = true;
      for (var i = 2; i * i <= n; i++) if (n % i === 0) { asal = false; break; }
      if (asal) { var c = Math.cbrt(n); K.push(((c - Math.floor(c)) * 4294967296) | 0); }
    }
  })();
  /* yalnız özetin ilk 32 biti gerekir */
  function ozet(m, nb) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (var o = 0; o < nb * 64; o += 64) {
      var i, x, y;
      for (i = 0; i < 16; i++) { x = o + i * 4; W[i] = (m[x] << 24) | (m[x + 1] << 16) | (m[x + 2] << 8) | m[x + 3]; }
      for (i = 16; i < 64; i++) {
        x = W[i - 15]; y = W[i - 2];
        W[i] = (W[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + W[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        x = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        y = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0;
      }
      H = [H[0] + a, H[1] + b, H[2] + c, H[3] + d, H[4] + e, H[5] + f, H[6] + g, H[7] + h];
      for (i = 0; i < 8; i++) H[i] |= 0;
    }
    return H[0];
  }
  function kanit(ad) {
    return new Promise(function (tamam, olmadi) {
      var ts = Date.now(), on = new TextEncoder().encode('ohpow1|' + ts + '|' + ad.toLowerCase() + '|'), n = 0, m = new Uint8Array(192);
      m.set(on);
      (function parca() {
        for (var son = n + 40000; n < son; n++) {
          var s = n.toString(36), L = on.length + s.length, nb = (L + 72) >> 6, i;
          for (i = 0; i < s.length; i++) m[on.length + i] = s.charCodeAt(i);
          m.fill(0, L, nb * 64);
          m[L] = 128;
          m[nb * 64 - 2] = (L * 8) >>> 8;
          m[nb * 64 - 1] = (L * 8) & 255;
          if (ozet(m, nb) >>> 14 === 0) return tamam({ ts: ts, n: s });
        }
        if (n > 60000000) return olmadi(new Error('PROOF'));
        setTimeout(parca, 0);
      })();
    });
  }

  /* ---------- alanlar ---------- */
  function deger(id) { return form.elements[id].value.replace(/\s+/g, ' ').trim(); }
  function telefon() {
    var t = form.elements.telefon.value.replace(/[^\d+]/g, '');
    if (/^05\d{9}$/.test(t)) t = '+9' + t;            /* 05xx… Türkiye cep numarası */
    else if (/^5\d{9}$/.test(t)) t = '+90' + t;
    return t.slice(0, 16);
  }
  var KURAL = {
    ad: function () { var v = deger('ad'); return v.length < 3 || v.indexOf(' ') < 0 ? 'Adını ve soyadını yaz.' : ''; },
    telefon: function () {
      var t = telefon();
      if (!t && !deger('eposta')) return 'Telefon ya da e-postadan en az birini yaz.';
      return t && !/^\+?\d{10,15}$/.test(t) ? 'Numara eksik görünüyor. Yurt dışı numarasını ülke koduyla yaz.' : '';
    },
    eposta: function () { var v = deger('eposta'); return v && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v) ? 'E-posta adresinde bir hata var.' : ''; },
    magaza: function () { var v = deger('magaza'); return v && !/^[A-Za-z0-9 ._&'-]{3,40}$/.test(v) ? 'Mağaza adını Etsy\'de göründüğü gibi yaz (3-40 karakter, Türkçe harf olmaz).' : ''; },
    kullanici: function () { return /^[A-Za-z0-9._-]{3,32}$/.test(deger('kullanici')) ? '' : 'En az 3 karakter. Türkçe harf ve boşluk olmaz; rakam, nokta ve tire olur.'; },
    sifre: function () {
      var s = form.elements.sifre.value;
      return s.length < 8 ? 'En az 8 karakter yaz.' : /^\d+$/.test(s) ? 'Yalnız rakam olmaz, harf de ekle.' : s.toLowerCase() === deger('kullanici').toLowerCase() ? 'Şifre kullanıcı adıyla aynı olamaz.' : '';
    },
    onay: function () { return form.elements.onay.checked ? '' : 'Devam etmek için üyelik sözleşmesini kabul etmen gerekiyor.'; }
  };
  function goster(id) {
    var h = KURAL[id](), e = form.elements[id];
    document.getElementById('h-' + id).textContent = h;
    if (h) e.setAttribute('aria-invalid', 'true'); else e.removeAttribute('aria-invalid');
    return h;
  }
  Object.keys(KURAL).forEach(function (id) {
    form.elements[id].addEventListener(id === 'onay' ? 'change' : 'input', function () {
      if (form.elements[id].hasAttribute('aria-invalid')) goster(id);
      if (id === 'eposta' && form.elements.telefon.hasAttribute('aria-invalid')) goster('telefon');
    });
  });
  document.getElementById('sifre-goster').addEventListener('change', function () { form.elements.sifre.type = this.checked ? 'text' : 'password'; });

  /* ---------- gönderme ---------- */
  function sozle(e) {
    var m = String((e && e.message) || e);
    if (/LOCKED/.test(m)) return 'Çok fazla deneme var. 15 dakika sonra tekrar dene.';
    if (/PROOF/.test(m)) return 'Robot kontrolü tamamlanamadı. Cihazının saatini kontrol edip tekrar dene.';
    if (e && e.name === 'AbortError') return 'Yanıt gelmedi, başvurun ulaşmış olabilir. Birkaç dakika sonra tekrar dene; “bu kullanıcı adı kullanılıyor” yazarsa ulaşmıştır.';
    if (e && (e.name === 'TypeError' || e.name === 'SyntaxError')) return 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
    return m.slice(0, 200);
  }
  function yolla(f) {
    var c = new AbortController(), sure = setTimeout(function () { c.abort(); }, 70000);
    return fetch(UC, { method: 'POST', credentials: 'omit', redirect: 'follow', signal: c.signal, body: JSON.stringify({ fn: 'registerApply', args: [f] }) })
      .then(function (y) { return y.json(); })
      .then(function (j) { clearTimeout(sure); if (!j || !j.ok) throw new Error((j && j.error) || 'Başvuru alınamadı. Biraz sonra tekrar dene.'); },
        function (e) { clearTimeout(sure); throw e; });
  }
  form.addEventListener('submit', function (o) {
    o.preventDefault();
    if (dugme.disabled) return;
    genel.textContent = '';
    var hatali = Object.keys(KURAL).filter(goster);
    if (hatali.length) { form.elements[hatali[0]].focus(); return; }
    var f = { name: deger('ad'), user: deger('kullanici'), pw: form.elements.sifre.value, phone: telefon(), email: deger('eposta'), shop: deger('magaza') };
    var k = kaynak || form.elements.kaynak.value;
    if (k) f.k = k;
    dugme.disabled = true;
    dugme.textContent = 'Gönderiliyor…';
    kanit(f.user).then(function (p) { f.pow = p; return yolla(f); }).then(function () {
      form.elements.sifre.value = '';
      var t = document.getElementById('basvuru-tamam');
      document.getElementById('tamam-ad').textContent = f.user;
      form.hidden = true;
      t.hidden = false;
      t.focus();
      t.scrollIntoView({ block: 'center' });
    }).catch(function (e) {
      dugme.disabled = false;
      dugme.textContent = yazi;
      genel.textContent = sozle(e);
    });
  });
})();
