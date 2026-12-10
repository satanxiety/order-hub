/* Order Hub · Etsy adresleri → Dropsure (v105, 10.12.2026; v106: Dropsure'a düşmemiş Etsy siparişleri, ortak parçalar eklentide de)
   Aynı yer imi iki sitede çalışır, Order Hub sunucusu araya girmez:
   1. Etsy Shop Manager sekmesinde: Dropsure penceresini açar ve bekler.
   2. Açılan Dropsure penceresinde yer imine bir kez daha bas: Dropsure'da ödenmemiş (kargo hattı seçilebilen) ve iptal
      olmayan siparişler okunur, numaraları Etsy sekmesine gider, Etsy sekmesi yalnız bu numaraların teslimat adresini okuyup
      geri yollar. Dropsure penceresi önizleme gösterir; "Dropsure'a yükle" dosyayı Dropsure'un kendi "Upload Order Address"
      formuna (/CustomOrder/ImportOrderAddress) verir ve Dropsure'un cevabını yazar.
   Dropsure'da başlanırsa Etsy penceresini o açar; orada da yer imine bir kez basılır.
   Gizlilik: adresler yalnız bu iki sekmenin belleğinde durur; Order Hub'a, sunucuya, diske yazılmaz. Önizlemede ad ve adres
   görünmez: sipariş no, ülke kodu ve eksik alan uyarısı. Etsy sekmesi adresi yalnız kendi açtığı ya da kendisini açan Dropsure
   penceresine (köken + kaynak denetimi) ve yalnız istenen numaralar için verir.
   Dropsure ödenmiş siparişe adres yazdırmıyor ve böyle bir satır varsa bütün dosyayı reddediyor ("Line N Order [no] paid"):
   o numaralar çıkarılıp bir kez yeniden denenir. Kargo hattı seçmez, ödeme yapmaz.
   v106: Etsy sekmesi son 21 günün açık (iptal/iade/kargo değil) siparişlerinden Dropsure listesinde olmayanları da söyler;
   "Dropsure'a çek" bunları Dropsure'un kendi Sync Order › Sync by Order No. penceresiyle getirir (ücretsiz, ödenmemiş gelir).
   SAF ve DOM bölümlerini Order Hub Yardımcısı eklentisi de kullanır (eklenti/derle.py, "🚀 Tek tık"). */
(async () => {
  const ETSY = 'https://www.etsy.com', DSO = 'https://app.dropsure.com';
  const ETSY_RE = /^https:\/\/(www\.)?etsy\.com$/;

  /*SAF-BAS*/
  const OHA_HEAD = ['Platform', 'Store Name', 'OrderNo', 'CustomerName', 'Country', 'Province', 'City', 'Address', 'Phone number', 'Email', 'ZIP', 'TaxNumber'];
  /* Etsy teslimat adresinde ülke adı gelir (country_iso yok); Dropsure iki harfli kod ister. */
  const OHA_ISO = {
    'United States': 'US', 'USA': 'US', 'Canada': 'CA', 'United Kingdom': 'GB', 'Great Britain': 'GB', 'Australia': 'AU', 'New Zealand': 'NZ',
    'Germany': 'DE', 'France': 'FR', 'Italy': 'IT', 'Spain': 'ES', 'Netherlands': 'NL', 'Belgium': 'BE', 'Austria': 'AT', 'Switzerland': 'CH',
    'Ireland': 'IE', 'Sweden': 'SE', 'Norway': 'NO', 'Denmark': 'DK', 'Finland': 'FI', 'Iceland': 'IS', 'Poland': 'PL', 'Portugal': 'PT',
    'Greece': 'GR', 'Czech Republic': 'CZ', 'Czechia': 'CZ', 'Hungary': 'HU', 'Romania': 'RO', 'Bulgaria': 'BG', 'Slovakia': 'SK',
    'Slovenia': 'SI', 'Croatia': 'HR', 'Estonia': 'EE', 'Latvia': 'LV', 'Lithuania': 'LT', 'Luxembourg': 'LU', 'Malta': 'MT', 'Cyprus': 'CY',
    'Monaco': 'MC', 'Liechtenstein': 'LI', 'Andorra': 'AD', 'San Marino': 'SM', 'Gibraltar': 'GI', 'Jersey': 'JE', 'Guernsey': 'GG',
    'Isle of Man': 'IM', 'Serbia': 'RS', 'Montenegro': 'ME', 'Bosnia and Herzegovina': 'BA', 'North Macedonia': 'MK', 'Macedonia': 'MK',
    'Albania': 'AL', 'Moldova': 'MD', 'Ukraine': 'UA', 'Georgia': 'GE', 'Armenia': 'AM', 'Turkey': 'TR', 'Türkiye': 'TR', 'Turkiye': 'TR',
    'Israel': 'IL', 'United Arab Emirates': 'AE', 'Saudi Arabia': 'SA', 'Qatar': 'QA', 'Kuwait': 'KW', 'Bahrain': 'BH', 'Oman': 'OM',
    'Jordan': 'JO', 'Lebanon': 'LB', 'Egypt': 'EG', 'Morocco': 'MA', 'South Africa': 'ZA', 'Kenya': 'KE', 'Nigeria': 'NG',
    'Japan': 'JP', 'South Korea': 'KR', 'Korea, South': 'KR', 'Republic of Korea': 'KR', 'China': 'CN', 'Hong Kong': 'HK', 'Macao': 'MO', 'Macau': 'MO',
    'Taiwan': 'TW', 'Singapore': 'SG', 'Malaysia': 'MY', 'Thailand': 'TH', 'Philippines': 'PH', 'Indonesia': 'ID', 'Vietnam': 'VN', 'Viet Nam': 'VN',
    'India': 'IN', 'Kazakhstan': 'KZ', 'Mexico': 'MX', 'Brazil': 'BR', 'Argentina': 'AR', 'Chile': 'CL', 'Colombia': 'CO', 'Peru': 'PE',
    'Uruguay': 'UY', 'Ecuador': 'EC', 'Costa Rica': 'CR', 'Panama': 'PA', 'Dominican Republic': 'DO', 'Jamaica': 'JM', 'Bahamas': 'BS',
    'The Bahamas': 'BS', 'Barbados': 'BB', 'Bermuda': 'BM', 'Trinidad and Tobago': 'TT', 'Puerto Rico': 'PR', 'Guam': 'GU',
    'U.S. Virgin Islands': 'VI', 'US Virgin Islands': 'VI', 'Virgin Islands (U.S.)': 'VI', 'Cayman Islands': 'KY', 'Aruba': 'AW', 'Curacao': 'CW'
  };
  const ohaKey = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/^the\s+/, '').replace(/[^a-z]+/g, ' ').trim();
  const OHA_BY = {};
  Object.keys(OHA_ISO).forEach(n => { OHA_BY[ohaKey(n)] = OHA_ISO[n]; });
  function ohaIso(name) { return OHA_BY[ohaKey(name)] || ''; }
  /* hücre metni: kontrol karakterleri (XML'de geçersiz) atılır, boşluklar teklenir */
  const ohaTxt = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();

  /* Etsy mission-control siparişi -> adres satırı (dec: HTML varlıklarını çözen işlev) */
  function ohaEtsy(o, dec) {
    dec = dec || (x => x);
    const f = (o && o.fulfillment) || {}, a = f.to_address || {}, pay = (o && o.payment) || {};
    const d = k => ohaTxt(dec(a[k] == null ? '' : String(a[k])));
    const l2 = d('second_line'), country = d('country');
    return {
      no: String((o && o.order_id) || ''), name: d('name'), country, cc: ohaIso(country), state: d('state'), city: d('city'),
      l1: d('first_line'), l2: /^[-\s.]*$/.test(l2) ? '' : l2, zip: d('zip'), phone: d('phone'),
      skip: o && o.is_canceled ? 'Etsy’de iptal' : pay.is_fully_refunded ? 'Etsy’de iade' : '',
      shipped: !!f.was_shipped
    };
  }
  /* zorunlu alanlar (Dropsure şablonu): sipariş no, ad, ülke kodu, adres */
  function ohaCheck(r) {
    const err = [], warn = [];
    if (!/^\d{6,12}$/.test(r.no || '')) err.push('sipariş no');
    if (!r.name) err.push('ad');
    if (!r.l1) err.push('adres');
    if (!r.cc) err.push(r.country ? 'ülke kodu (' + r.country + ')' : 'ülke');
    if (!r.city) warn.push('şehir yok');
    if (!r.zip) warn.push('posta kodu yok');
    return { err, warn };
  }
  /* Dropsure Orders satırı: raw = {orderno, store, ful, act, st, html}
     open: satırda kargo hattı bağlantısı (doSelectLogisticFee) var = Dropsure'a ödenmemiş (HAFIZA 10). */
  function ohaDs(raw) {
    const m = String(raw.html || '').match(/doSelectLogisticFee\(([^)]*)\)/);
    const args = m ? m[1].split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '')) : [];
    const cancelled = raw.ful === '已取消' || /Cancell?ed/i.test(raw.act || '') || /^Cancell?ed/i.test(raw.st || '');
    const cc = /^[A-Za-z]{0,3}$/.test(args[2] || '') ? String(args[2] || '').toUpperCase() : '?';
    return { no: String(raw.orderno || '').trim(), store: ohaTxt(raw.store).slice(0, 80), cancelled, open: !!m, cc };
  }
  /* yükleme satırları: [{r: ohaEtsy sonucu, store: Dropsure mağaza adı}] */
  function ohaRows(list) {
    return [OHA_HEAD].concat(list.map(x => ['Etsy', x.store, x.r.no, x.r.name, x.r.cc, x.r.state, x.r.city,
      x.r.l1 + (x.r.l2 ? ', ' + x.r.l2 : ''), x.r.phone, '', x.r.zip, '']));
  }
  const ohaEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function ohaCol(i) { let s = ''; i += 1; while (i) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function ohaSheet(rows) {
    /* bütün hücreler metin (inlineStr): posta kodundaki baştaki sıfır kaybolmaz; md/ilerleme/dropsure/adres_xlsx.py ile aynı */
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      rows.map((vals, ri) => '<row r="' + (ri + 1) + '">' + vals.map((v, ci) =>
        '<c r="' + ohaCol(ci) + (ri + 1) + '" t="inlineStr"><is><t xml:space="preserve">' + ohaEsc(v == null ? '' : v) + '</t></is></c>').join('') + '</row>').join('') +
      '</sheetData></worksheet>';
  }
  const OHA_PARTS = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>']
  ];
  let OHA_CRC = null;
  function ohaCrc(u8) {
    if (!OHA_CRC) { OHA_CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; OHA_CRC[n] = c >>> 0; } }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = OHA_CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  async function ohaDeflate(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  /* en küçük ZIP yazıcısı: files = [[ad, metin]], deflate = sıkıştır (yoksa olduğu gibi), when = Date */
  async function ohaZip(files, deflate, when) {
    const enc = new TextEncoder(), loc = [], cen = []; let off = 0;
    const t = when || new Date();
    const dDate = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
    const dTime = (t.getHours() << 11) | (t.getMinutes() << 5) | Math.floor(t.getSeconds() / 2);
    for (const [name, body] of files) {
      const nb = enc.encode(name), raw = enc.encode(body), crc = ohaCrc(raw);
      let data = raw, method = 0;
      if (deflate && typeof CompressionStream === 'function') { try { data = await ohaDeflate(raw); method = 8; } catch (e) { data = raw; method = 0; } }
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0, true); h.setUint16(8, method, true);
      h.setUint16(10, dTime, true); h.setUint16(12, dDate, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
      loc.push(new Uint8Array(h.buffer), nb, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0, true); c.setUint16(10, method, true);
      c.setUint16(12, dTime, true); c.setUint16(14, dDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nb.length, true);
      c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), nb);
      off += 30 + nb.length + data.length;
    }
    const cenLen = cen.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(4, 0, true); e.setUint16(6, 0, true); e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true); e.setUint32(12, cenLen, true); e.setUint32(16, off, true); e.setUint16(20, 0, true);
    const all = loc.concat(cen, [new Uint8Array(e.buffer)]);
    const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let p = 0;
    all.forEach(x => { out.set(x, p); p += x.length; });
    return out;
  }
  function ohaXlsx(rows, deflate, when) { return ohaZip(OHA_PARTS.slice(0, 5).concat([['xl/worksheets/sheet1.xml', ohaSheet(rows)]]), deflate, when); }
  /* Dropsure reddi: "Line 3 Order [4253100760] paid" -> ['4253100760'] */
  function ohaPaid(msg) {
    const out = [];
    String(msg || '').replace(/Order\s*\[?\s*(\d{6,12})\s*\]?\s*(?:has\s+been\s+|is\s+|was\s+|already\s+)*paid/gi, (m, n) => { if (!out.includes(n)) out.push(n); return m; });
    return out;
  }
  function ohaImported(msg) { const m = String(msg || '').match(/Successfully\s+imported\s+(\d+)/i); return m ? +m[1] : null; }
  /* Etsy'de olup Dropsure listesinde olmayan siparişler: son `days` gün, iptal/iade/kargolanmış değil (orders: ham Etsy siparişleri) */
  function ohaMissing(orders, allNos, nowMs, days) {
    const have = new Set((allNos || []).map(String)), lim = (nowMs || Date.now()) - (days || 21) * 864e5, out = [];
    (orders || []).forEach(o => {
      const no = String((o && o.order_id) || '');
      if (!/^\d{6,12}$/.test(no) || have.has(no) || out.includes(no)) return;
      const f = o.fulfillment || {}, pay = o.payment || {};
      if (o.is_canceled || pay.is_fully_refunded || f.was_shipped) return;
      const t = +o.order_date || 0;
      if (!t || t * (t < 1e12 ? 1000 : 1) < lim) return;
      out.push(no);
    });
    return out;
  }
  /* yükleme planı: all = Dropsure satırları (ohaDs), rows = Etsy adres satırları (ohaEtsy) */
  function ohaPlan(all, rows) {
    all = all || [];
    const open = all.filter(x => !x.cancelled && x.open);
    const plan = { total: all.length, open: open.length, paid: all.filter(x => !x.cancelled && !x.open).length, cancelled: all.filter(x => x.cancelled).length, items: [], foreign: 0, missing: [] };
    const by = {}; (rows || []).forEach(r => { by[r.no] = r; });
    const storeFallback = (open.find(x => x.store) || {}).store || '';
    plan.items = open.map(x => {
      const r = by[x.no], it = { no: x.no, store: x.store || storeFallback, r: r || null, can: false, use: false, note: '' };
      if (!r) { it.note = 'atlandı: bu Etsy mağazasında yok'; plan.foreign++; return it; }
      if (r.skip) { it.note = 'atlandı: ' + r.skip; return it; }
      const ck = ohaCheck(r);
      if (ck.err.length) { it.note = 'atlandı: eksik ' + ck.err.join(', '); return it; }
      it.can = it.use = true;
      it.note = (x.cc === '' ? 'Dropsure’da adres yok → eklenecek' : x.cc !== '?' ? 'Dropsure’da adres var (' + x.cc + ') → güncellenecek' : 'yüklenecek') + (r.cc && x.cc && x.cc !== '?' && x.cc !== r.cc ? ' · ülke farklı!' : '') + (ck.warn.length ? ' · ' + ck.warn.join(', ') : '') + (r.shipped ? ' · Etsy’de kargolandı' : '');
      return it;
    });
    return plan;
  }
  /* yükleme sonucunun tek satırlık özeti: R = dsUploadAll sonucu */
  function ohaSum(R) {
    return (R.n != null ? R.n + ' adres yüklendi' : 'Dropsure cevabı: ' + (R.msg || '(boş)')) +
      (R.dropped && R.dropped.length ? ' · ödenmiş sayılıp çıkarılan: ' + R.dropped.join(', ') : '') +
      (R.seen != null ? ' · Dropsure’da adresi görünen ' + R.seen + '/' + R.count : '');
  }
  /*SAF-SON*/

  /*DOM-BAS*/
  /* Sayfaya bağlı parçalar (Dropsure: satır okuma, yükleme, Sync by Order No.; Etsy: adres okuma).
     Deneme: v106/adres_sahte.py sahte Dropsure sunucusu. Eklenti de bu bölümü kullanır. */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = e => e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const ohaDec = s => { const t = document.createElement('textarea'); t.innerHTML = String(s || ''); return t.value; };
  function dsParse(doc) {
    const out = [];
    doc.querySelectorAll('tr').forEach(r => {
      const cb = r.querySelector('input[name=chk_list]'); if (!cb) return;
      const c = [...r.children];
      out.push(ohaDs({ orderno: cb.getAttribute('orderno'), store: T(c[1]), ful: cb.dataset.fulfillstatus, act: T(c[9]), st: T(c[2]).replace(/\d{6,}/g, '').trim(), html: r.innerHTML }));
    });
    return out;
  }
  /* --- yükleme: Dropsure'un kendi sayfası gizli çerçevede (Orders sayfası da onu çerçevede açıyor), dosya #FiledataName'e, Submit --- */
  function readMsg(d) {
    if (!d) return '';
    const ci = d.getElementById('CheckInfo');
    let m = ci ? String(ci.value || ci.textContent || '').trim() : '';
    if (!m) { const tx = (d.body && d.body.innerText) || ''; const k = tx.match(/(Successfully[^\n]*|Line\s*\d+[^\n]*|Only files[^\n]*)/i); m = k ? k[1].trim() : ''; }
    return m;
  }
  async function uploadOnce(list) {
    const fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:900px;height:700px;border:0;visibility:hidden';
    document.body.appendChild(fr);
    try {
      await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('Dropsure yükleme sayfası 40 sn içinde açılmadı')), 40000); fr.onload = () => { clearTimeout(t); res(); }; fr.src = '/CustomOrder/ImportOrderAddress'; });
      const d0 = fr.contentDocument;
      if (!d0 || /\/login\//i.test(fr.contentWindow.location.pathname)) throw new Error('Dropsure oturumu kapalı: önce giriş yap');
      const inp = d0.getElementById('FiledataName'), form = d0.getElementById('importModelUploadForm') || (inp && inp.form);
      if (!inp || !form) throw new Error('Dropsure “Upload Order Address” formu bulunamadı (sayfa değişmiş olabilir)');
      const bytes = await ohaXlsx(ohaRows(list), true);
      const fw = fr.contentWindow;   /* dosya, liste ve olay çerçevenin kendi ortamında: sayfanın jQuery doğrulaması elle seçilmiş gibi görür */
      const file = new fw.File([bytes], 'order-address.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const dt = new fw.DataTransfer(); dt.items.add(file); inp.files = dt.files;
      inp.dispatchEvent(new fw.Event('change', { bubbles: true }));
      await sleep(500);
      const pre = readMsg(d0);
      if (/Only files|size|大小|格式/i.test(pre)) throw new Error('Dropsure dosyayı kabul etmedi: ' + pre);
      let loaded = false; fr.onload = () => { loaded = true; };
      const sb = form.querySelector('button[type=submit],input[type=submit]');
      if (sb) sb.click(); else if (form.requestSubmit) form.requestSubmit(); else form.submit();
      const t0 = Date.now(); let msg = '';
      while (Date.now() - t0 < 90000) {
        await sleep(600);
        const dd = fr.contentDocument;
        if (!dd || dd.readyState !== 'complete') continue;
        if (!loaded && dd === d0) { msg = readMsg(dd); if (/success|line\s*\d|order|fail|error|import/i.test(msg)) break; continue; }
        await sleep(700); msg = readMsg(fr.contentDocument); break;
      }
      return msg;
    } finally { fr.remove(); }
  }

  /* --- Dropsure Orders okuma (dropsure-sync.js ile aynı istek; "All" sekmesi, sayfa 200) --- */
  async function dsForm() {
    const f = document.getElementById('searchForm');
    if (f) return f;
    const r = await fetch('/CustomOrder/Pending', { credentials: 'same-origin' });
    if (/\/login\//i.test(r.url)) throw new Error('Dropsure oturumu kapalı: önce giriş yap');
    return new DOMParser().parseFromString(await r.text(), 'text/html').getElementById('searchForm');
  }
  function formFd(form) {
    if (form && form.ownerDocument === document) return new FormData(form);
    const fd = new FormData();
    if (form) [...form.elements].forEach(el => {
      if (!el.name || el.disabled || el.type === 'file') return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      fd.append(el.name, el.value);
    });
    return fd;
  }
  async function dsPage(form, extra) {
    const fd = formFd(form);
    fd.set('pageSize', '200'); fd.set('hidPendingType', '');
    Object.keys(extra || {}).forEach(k => fd.set(k, extra[k]));
    const r = await fetch('/CustomOrder/Pending?Length=11', { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
    if (/\/login\//i.test(r.url)) throw new Error('Dropsure oturumu kapalı: önce giriş yap');
    if (!r.ok) throw new Error('Dropsure ' + r.status + ' (oturum kapalı olabilir)');
    const h = await r.text();
    if (/type=["']password["']/i.test(h)) throw new Error('Dropsure oturumu kapalı: önce giriş yap');
    return new DOMParser().parseFromString(h, 'text/html');
  }
  async function dsReadAll(say) {
    say = say || (() => {});
    const form = await dsForm();
    const by = {}, list = [];
    const take = doc => { let n = 0; dsParse(doc).forEach(x => { if (!x.no) return; n++; const o = by[x.no];
      if (!o) { by[x.no] = x; list.push(x); } else { o.open = o.open || x.open; o.cancelled = o.cancelled && x.cancelled; if (o.cc === '' || o.cc === '?') o.cc = x.cc; if (!o.store) o.store = x.store; } }); return n; };
    let got = take(await dsPage(form)), p = 1;
    const pf = form && [...form.elements].map(x => x.name).find(n => /^(page|pageindex|pagenum|pageno|pagenumber|currentpage)$/i.test(n || ''));
    while (got >= 200 && pf && p < 25) { p++; await sleep(1200); got = take(await dsPage(form, { [pf]: String(p) })); say('Dropsure okunuyor… ' + list.length); }
    if (!list.length) throw new Error('Dropsure’da sipariş satırı bulunamadı. Orders sayfasını açıp yeniden dene.');
    return list;
  }
  /* yükle, "ödenmiş" reddinde o numaraları çıkarıp bir kez yeniden dene, sonra Dropsure'u yeniden okuyup doğrula.
     Dönen nesnede adres yok: {n, msg, dropped, seen, count} */
  async function dsUploadAll(list, say) {
    say = say || (() => {});
    list = (list || []).slice();
    if (!list.length) throw new Error('Seçili satır yok');
    say(list.length + ' adres Dropsure’a yükleniyor…');
    let msg = await uploadOnce(list), dropped = [];
    const paid = ohaPaid(msg);
    if (paid.length && ohaImported(msg) == null) {
      dropped = paid;
      list = list.filter(x => !paid.includes(x.r.no));
      if (list.length) { say('Dropsure ' + paid.length + ' siparişi ödenmiş saydı; onlar çıkarılıp yeniden yükleniyor…'); msg = await uploadOnce(list); }
    }
    const n = ohaImported(msg);
    say('Doğrulanıyor: Dropsure siparişleri yeniden okunuyor…');
    let seen = null;
    try { const after = await dsReadAll(); const m = {}; after.forEach(x => { m[x.no] = x; }); seen = list.filter(x => m[x.r.no] && m[x.r.no].cc && m[x.r.no].cc !== '?').length; } catch (e) {}
    return { n, msg: String(msg || '').slice(0, 400), dropped, seen, count: list.length };
  }
  /* Dropsure'a düşmemiş siparişleri Dropsure'un kendi "Sync Order › Sync by Order No." penceresiyle çeker (ücretsiz).
     Orders (Pending) sayfasında çalışır; işlev adlarının öneki sayfadan sayfaya değişir. hint = Etsy mağaza adı. */
  async function dsSyncNos(nos, hint, say) {
    say = say || (() => {});
    nos = [...new Set((nos || []).map(String).filter(n => /^\d{6,12}$/.test(n)))].slice(0, 50);
    if (!nos.length) return { asked: 0, done: true, store: '' };
    const fn = re => { const k = Object.keys(window).find(x => re.test(x) && typeof window[x] === 'function'); return k ? window[k] : null; };
    const mode = fn(/doChangeSyncMode$/), conf = fn(/doConfirmSync$/);
    const ta = document.getElementById('hidSyncOrderNos'), sel = document.getElementById('hidSyncShop');
    if (typeof window.doSyncOrder !== 'function' || !mode || !conf || !ta || !sel) throw new Error('Dropsure Orders sayfasında “Sync Order” bulunamadı; Orders (Pending) sayfasını açıp yeniden dene');
    document.querySelectorAll('input[name=chk_list]:checked').forEach(c => { c.checked = false; });
    window.doSyncOrder();
    await sleep(700);
    const k = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const opts = [...sel.options].filter(o => o.value);
    const pick = opts.find(o => hint && k(o.textContent) === k(hint)) || (opts.length === 1 ? opts[0] : null);
    if (!pick) throw new Error('Dropsure mağazası seçilemedi (' + opts.length + ' mağaza var, Etsy: ' + (hint || '?') + ')');
    sel.value = pick.value;
    mode(true);
    ta.value = nos.join('\n');
    say(nos.length + ' sipariş Dropsure’a çekiliyor…');
    conf();
    const t0 = Date.now();
    while (Date.now() - t0 < 20000 + nos.length * 15000) { await sleep(1000); if (!ta.value) break; }
    return { asked: nos.length, done: !ta.value, store: T(pick) };
  }
  /* Etsy sekmesi: istenen numaraların adresi + Dropsure'a düşmemiş siparişler. all = Dropsure'daki bütün sipariş numaraları.
     Sayfa boyunu Etsy belirler (limit'i yok sayabiliyor), sayfalar arası 3 sn. */
  async function etsyReadFor(shop, nos, all, say) {
    say = say || (() => {});
    const BASE = '/api/v3/ajax/bespoke/shop/' + shop + '/mission-control/orders/data?filters%5Bbuyer_id%5D=all&filters%5Bchannel%5D=all&filters%5Bcompleted_status%5D=all&filters%5Bcompleted_date%5D=all&filters%5Bdestination%5D=all&filters%5Bship_date%5D=all&filters%5Bshipping_label_eligibility%5D=false&filters%5Bshipping_label_status%5D=all&filters%5Bhas_buyer_notes%5D=false&filters%5Bis_marked_as_gift%5D=false&filters%5Bis_personalized%5D=false&filters%5Bhas_shipping_upgrade%5D=false&filters%5Bmessage_status%5D=all&filters%5Border_state_id%5D=all&search_terms=&sort_by=order_date&sort_order=desc&objects_enabled_for_normalization%5Border_state%5D=true';
    const want = new Set((Array.isArray(nos) ? nos : []).map(String).filter(n => /^\d{6,12}$/.test(n)).slice(0, 400));
    const allNos = Array.isArray(all) ? all.map(String) : null, now = Date.now(), lim = now - 21 * 864e5;
    const got = {}, miss = []; let off = 0, total = 0, pages = 0, recent = false;
    while (pages < 15 && (pages === 0 || (want.size && Object.keys(got).length < want.size) || (allNos && recent))) {
      if (pages) await sleep(3000);
      say('Etsy siparişleri okunuyor… ' + off + (total ? ' / ' + total : ''));
      const r = await fetch(BASE + '&limit=50&offset=' + off, { credentials: 'same-origin' });
      if (r.status === 429) throw new Error('Etsy çok sık istek dedi (429). Birkaç dakika sonra yeniden dene.');
      if (!r.ok) throw new Error('Etsy ' + r.status + ' (oturum kapalı olabilir)');
      const j = (await r.json()).orders_search || {}, L = j.orders || [];
      total = +j.total_count || 0; pages++;
      L.forEach(o => { const n = String(o.order_id); if (want.has(n)) got[n] = ohaEtsy(o, ohaDec); });
      if (allNos) ohaMissing(L, allNos, now).forEach(n => { if (!miss.includes(n)) miss.push(n); });
      const last = L.length ? +L[L.length - 1].order_date || 0 : 0;
      recent = !!last && last * (last < 1e12 ? 1000 : 1) >= lim;
      off += L.length;
      if (!L.length || off >= total) break;
    }
    return { rows: [...want].filter(n => got[n]).map(n => got[n]), missing: [...want].filter(n => !got[n]), notInDs: miss, scanned: off, total };
  }
  /*DOM-SON*/
  const isEtsy = /(^|\.)etsy\.com$/.test(location.hostname), isDs = /(^|\.)dropsure\.com$/.test(location.hostname);
  if (!isEtsy && !isDs) { alert('Order Hub: bu yer imi Etsy (Shop Manager › Orders) ya da app.dropsure.com sayfasında çalışır.'); return; }
  if (window.__ohAdres) { window.__ohAdres.again(); return; }

  /* ---------- panel (veriler textContent ile yazılır) ---------- */
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#15122b;color:#fff;padding:12px 14px;border-radius:14px;font:13px/1.45 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 28px #0007;width:min(440px,calc(100vw - 32px));max-height:min(80vh,680px);display:flex;flex-direction:column;gap:6px;box-sizing:border-box';
  const head = document.createElement('div'); head.style.cssText = 'font-weight:800';
  const stat = document.createElement('div');
  const body = document.createElement('div'); body.style.cssText = 'overflow:auto;min-height:0;flex:1 1 auto;display:none;border-top:1px solid #ffffff26;padding-top:6px';
  const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:2px';
  box.append(head, stat, body, bar);
  document.body.appendChild(box);
  const say = t => { stat.textContent = t; };
  const btn = (label, fn, pri) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.style.cssText = (pri ? 'background:#6d4aff;font-weight:700;' : 'background:#ffffff1a;') + 'color:#fff;border:0;border-radius:8px;padding:6px 11px;cursor:pointer;font:inherit';
    b.onclick = fn; bar.appendChild(b); return b;
  };
  const closeBtn = () => btn('Kapat', () => { box.remove(); window.__ohAdres = null; });

  /* =================== Etsy tarafı: adresleri okuyup yalnız bağlı Dropsure penceresine verir =================== */
  if (isEtsy) {
    const SH = { 68640007: 'Novelle', 69235788: 'Lumiva', 69236512: 'MiniBoutique' };
    const C = (window.Etsy && Etsy.Context && Etsy.Context.data) || {};
    const shop = C.shop_id || +((document.documentElement.innerHTML.match(/"shop_id"\s*:\s*"?(\d+)/) || [])[1] || 0);
    const store = SH[shop] || C.shop_name || (shop ? String(shop) : '');
    const shopName = String(C.shop_name || '');
    head.textContent = '📮 Adres aktarımı · ' + (store || 'Etsy');
    if (!shop) { say('Etsy mağazası bulunamadı. Etsy’de Shop Manager › Orders sayfasını açıp yer imine yeniden bas.'); closeBtn(); return; }
    let pop = null, busy = false;
    const peers = () => [window.opener, pop].filter(Boolean);
    const okSrc = e => e.origin === DSO && peers().some(w => w === e.source);
    const send = (w, m) => { try { w.postMessage(m, DSO); } catch (x) {} };
    window.addEventListener('message', async e => {
      if (!okSrc(e)) return;
      const d = e.data || {};
      if (d.t === 'oha-hello') { send(e.source, { t: 'oha-hi', shop, store, shopName }); say('Dropsure penceresi bağlandı. Önizleme ve yükleme orada.'); }
      else if (d.t === 'oha-want') {
        if (busy) return; busy = true;
        try {
          const res = await etsyReadFor(shop, d.nos, d.all, say);
          send(e.source, Object.assign({ t: 'oha-rows', id: d.id, store, shop }, res));
          say(res.rows.length + ' siparişin adresi Dropsure penceresine verildi' + (res.missing.length ? ' · ' + res.missing.length + ' sipariş bu Etsy mağazasında yok' : '') + (res.notInDs.length ? ' · Dropsure’a düşmemiş ' + res.notInDs.length + ' yeni sipariş' : '') + '.');
        } catch (err) { send(e.source, { t: 'oha-rows', id: d.id, error: String(err.message || err) }); say('⚠ ' + (err.message || err)); }
        finally { busy = false; }
      } else if (d.t === 'oha-done') say('✓ Dropsure: ' + String(d.msg || '').slice(0, 300));
    });
    const openDs = () => {
      pop = window.open(DSO + '/CustomOrder/Pending', 'ohadres_ds');
      if (!pop) say('⚠ Açılır pencere engellendi: etsy.com için açılır pencereye izin ver, sonra “Dropsure’u aç”a bas.');
      else say('Dropsure penceresi açıldı. Orada giriş yapılıysa bu yer imine bir kez daha bas (giriş sayfası çıkarsa önce giriş yap).');
    };
    btn('Dropsure’u aç', () => { if (pop && !pop.closed) pop.focus(); else openDs(); }, true);
    closeBtn();
    window.__ohAdres = { again: () => { if (pop && !pop.closed) { try { pop.focus(); } catch (x) {} } else openDs(); } };
    if (window.opener) { send(window.opener, { t: 'oha-hello-e' }); say('Bu sekmeyi Dropsure açtıysa Dropsure penceresine dön; önizleme orada. Açmadıysa “Dropsure’u aç”a bas.'); }
    else openDs();
    return;
  }

  /* =================== Dropsure tarafı: ödenmemiş siparişleri okur, adresleri Etsy'den ister, yükler =================== */
  head.textContent = '📮 Adres aktarımı · Dropsure';
  let pop = null, peer = null, peerOrigin = ETSY, etsyInfo = null, running = false, plan = null;
  const waiters = {};
  const peers = () => [window.opener, pop].filter(Boolean);
  const okSrc = e => ETSY_RE.test(e.origin) && peers().some(w => w === e.source);
  const send = (w, m, o) => { try { w.postMessage(m, o || peerOrigin); } catch (x) {} };
  window.addEventListener('message', e => {
    if (!okSrc(e)) return;
    const d = e.data || {};
    if (d.t === 'oha-hello-e') send(e.source, { t: 'oha-hello' }, e.origin);
    else if (d.t === 'oha-hi') { peer = e.source; peerOrigin = e.origin; etsyInfo = d; start(); }
    else if (d.t === 'oha-rows' && waiters[d.id]) { const f = waiters[d.id]; delete waiters[d.id]; f(d); }
  });
  function ask(nos, all) {
    const id = 'q' + Date.now();
    return new Promise((res, rej) => {
      const t = setTimeout(() => { delete waiters[id]; rej(new Error('Etsy sekmesi 3 dakikada yanıt vermedi (sekme kapandı mı?)')); }, 180000);
      waiters[id] = d => { clearTimeout(t); res(d); };
      send(peer, { t: 'oha-want', id, nos, all });
    });
  }

  /* --- önizleme --- */
  function render() {
    body.textContent = ''; body.style.display = 'block'; bar.textContent = '';
    const ok = plan.items.filter(x => x.use);
    const info = document.createElement('div'); info.style.cssText = 'opacity:.85;margin-bottom:6px';
    info.textContent = 'Etsy: ' + (etsyInfo && etsyInfo.store || '?') + ' · Dropsure: ' + plan.total + ' sipariş (ödenmemiş ' + plan.open + ', ödenmiş ' + plan.paid + ', iptal ' + plan.cancelled + ')';
    body.appendChild(info);
    if (plan.missing.length) {
      const w = document.createElement('div'); w.style.cssText = 'background:#5a4a12;border-radius:8px;padding:6px 8px;margin-bottom:6px';
      w.textContent = 'Etsy’de var, Dropsure’da yok: ' + plan.missing.length + ' sipariş (' + plan.missing.join(', ') + '). “Dropsure’a çek” bunları Dropsure’un Sync Order › Sync by Order No. penceresiyle getirir (ücretsiz, ödenmemiş gelir); sonra liste yeniden okunur ve adresleri de yüklenebilir.';
      body.appendChild(w);
    }
    if (plan.foreign && plan.foreign === plan.open) {
      const w = document.createElement('div'); w.style.cssText = 'background:#7a1f1f;border-radius:8px;padding:6px 8px;margin-bottom:6px';
      w.textContent = 'Ödenmemiş siparişlerin hiçbiri bu Etsy mağazasında yok. Etsy sekmesi doğru mağazada mı?';
      body.appendChild(w);
    }
    const tbl = document.createElement('div'); tbl.style.cssText = 'display:grid;grid-template-columns:auto auto auto 1fr;gap:3px 8px;align-items:center;font-size:12.5px';
    plan.items.forEach(x => {
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = x.use; cb.disabled = !x.can;
      cb.onchange = () => { x.use = cb.checked; upd(); };
      const no = document.createElement('span'); no.textContent = x.no; no.style.fontVariantNumeric = 'tabular-nums';
      const cc = document.createElement('b'); cc.textContent = x.r && x.r.cc ? x.r.cc : '—';
      const note = document.createElement('span'); note.textContent = x.note; note.style.opacity = x.can ? '.85' : '.6';
      tbl.append(cb, no, cc, note);
    });
    body.appendChild(tbl);
    if (plan.missing.length) btn('Dropsure’a çek (' + plan.missing.length + ')', () => pull(), true);
    const go = btn('', () => doUpload(), !plan.missing.length);
    const upd = () => { const n = plan.items.filter(x => x.use).length; go.textContent = 'Dropsure’a yükle (' + n + ')'; go.disabled = !n; go.style.opacity = n ? '1' : '.5'; };
    upd();
    btn('Yeniden oku', () => start());
    closeBtn();
    say(plan.missing.length ? 'Önce yeni siparişleri Dropsure’a çek; sonra adresler yüklenir. Ad ve adres burada gösterilmez.' : ok.length ? 'Kontrol et ve “Dropsure’a yükle”ye bas. Ad ve adres burada gösterilmez.' : 'Yüklenecek satır yok.');
  }

  async function start() {
    if (running) return; running = true;
    try {
      body.style.display = 'none'; bar.textContent = '';
      say('Dropsure siparişleri okunuyor…');
      const all = await dsReadAll(say);
      const open = all.filter(x => !x.cancelled && x.open);
      say((open.length ? open.length + ' ödenmemiş sipariş · ' : '') + 'Etsy sekmesinden adresler ve yeni siparişler isteniyor (Etsy sayfaları 3 sn arayla okunur)…');
      const res = await ask(open.map(x => x.no), all.map(x => x.no));
      if (res.error) throw new Error('Etsy: ' + res.error);
      plan = ohaPlan(all, res.rows);
      plan.missing = (res.notInDs || []).map(String).filter(n => /^\d{6,12}$/.test(n));
      if (!plan.items.length && !plan.missing.length) { say('Dropsure’da adres yüklenecek sipariş yok (hepsi ödenmiş ya da iptal), Etsy’de Dropsure’a düşmemiş yeni sipariş de yok.'); btn('Yeniden oku', () => start()); closeBtn(); return; }
      render();
    } catch (err) { say('⚠ ' + (err.message || err)); bar.textContent = ''; btn('Yeniden dene', () => start(), true); closeBtn(); }
    finally { running = false; }
  }

  async function pull() {
    if (running || !plan) return; running = true;
    bar.textContent = '';
    let ok = false;
    try {
      const r = await dsSyncNos(plan.missing, etsyInfo && (etsyInfo.shopName || etsyInfo.store) || '', say);
      say(r.done ? r.asked + ' sipariş Dropsure’a istendi (' + r.store + '); liste yeniden okunuyor…' : '⚠ Dropsure çekmeyi bitirmedi; liste yeniden okunuyor…');
      ok = true;
    } catch (err) { say('⚠ ' + (err.message || err)); btn('Yeniden oku', () => start(), true); closeBtn(); }
    finally { running = false; }
    if (ok) { await sleep(2000); start(); }
  }

  async function doUpload() {
    if (running || !plan) return; running = true;
    const list = plan.items.filter(x => x.use && x.can).map(x => ({ r: x.r, store: x.store }));
    bar.textContent = '';
    try {
      const R = await dsUploadAll(list, say);
      const sum = ohaSum(R);
      body.textContent = ''; body.style.display = 'none';
      say((R.n != null ? '✓ ' : '⚠ ') + sum);
      if (peer) send(peer, { t: 'oha-done', msg: sum });
      plan = null;   /* adresler bellekten çıkar */
      btn('Yeniden oku', () => start()); closeBtn();
    } catch (err) { say('⚠ ' + (err.message || err)); btn('Yeniden oku', () => start()); closeBtn(); }
    finally { running = false; }
  }

  const openEtsy = () => {
    pop = window.open(ETSY + '/your/orders/sold', 'ohadres_etsy');
    if (!pop) say('⚠ Açılır pencere engellendi: app.dropsure.com için izin ver, sonra “Etsy’yi aç”a bas.');
    else say('Etsy siparişleri açıldı. O pencerede bu yer imine bir kez basınca buraya bağlanır.');
  };
  window.__ohAdres = { again: () => { if (peer) start(); else if (window.opener) send(window.opener, { t: 'oha-hello' }, ETSY); else openEtsy(); } };
  if (window.opener) {
    say('Etsy sekmesine bağlanılıyor…');
    send(window.opener, { t: 'oha-hello' }, ETSY);
    setTimeout(() => { if (!peer) { say('Etsy sekmesi yanıt vermedi. Etsy siparişler sekmesinde yer imine bas ya da “Etsy’yi aç”ı kullan.'); bar.textContent = ''; btn('Etsy’yi aç', openEtsy, true); btn('Yeniden dene', () => send(window.opener, { t: 'oha-hello' }, ETSY)); closeBtn(); } }, 3000);
  } else {
    btn('Etsy’yi aç', openEtsy, true); closeBtn();
    openEtsy();
  }
})();
