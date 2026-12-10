/* Order Hub · Dropsure senkron (v27, 02.12.2026)
   Yer imi olarak app.dropsure.com sekmesinde çalışır. Dropsure'da HİÇBİR ŞEY değiştirmez: yalnız sipariş listesini okur
   ve Order Hub penceresine yollar. Eşleştirme ve yazma kararı Order Hub'da verilir (önizleme + çift doğrulama).
   Satır biçimi: {etsy, ds, trk, trkTxt, ship, line, prod, tax, disc, total, dsku, txt}
     ds : cancelled | paid | shipped | quoted | quote_requested
     txt: satırın sipariş/alıcı hücrelerinin sadeleştirilmiş metni; isim ve posta kodu doğrulaması bununla yapılır. */
(async () => {
  const HUB = 'https://satanxiety.github.io/order-hub/';
  const HUB_ORIGIN = 'https://satanxiety.github.io';
  if (!/(^|\.)dropsure\.com$/.test(location.hostname)) { alert('Order Hub: bu düğme yalnız app.dropsure.com sayfasında çalışır.'); return; }
  if (window.__ohDS) { window.__ohDS.now(); return; }

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#15122b;color:#fff;padding:12px 14px;border-radius:14px;font:13px/1.45 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 28px #0007;max-width:340px';
  box.innerHTML = '<div style="font-weight:800;margin-bottom:4px">🚚 Order Hub · Dropsure</div><div id="__dss">…</div>' +
    '<div style="display:flex;gap:6px;margin-top:8px"><button id="__dsnow" style="background:#6d4aff;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer">Yeniden oku</button>' +
    '<button id="__dsx" style="background:#ffffff1a;color:#fff;border:0;border-radius:8px;padding:5px 10px;cursor:pointer">Kapat</button></div>';
  document.body.appendChild(box);
  const say = t => { box.querySelector('#__dss').textContent = t; };

  let w = window.open(HUB + '#dropsure-sync', 'ohsync');
  let ready = false, waiters = [];
  window.addEventListener('message', e => {
    if (e.origin !== HUB_ORIGIN) return;
    const d = e.data || {};
    if (d.type === 'oh-ready') { ready = true; waiters.splice(0).forEach(f => f()); }
    else if (d.type === 'oh-ds-res') say(d.error ? '⚠ ' + d.error : '✓ ' + d.msg);
  });
  const waitReady = () => ready ? Promise.resolve() : new Promise(r => waiters.push(r));
  let helloTimer = null;
  const startHello = () => { clearInterval(helloTimer); let n = 0; helloTimer = setInterval(() => { if (ready || ++n > 120) { clearInterval(helloTimer); return; } try { if (w && !w.closed) w.postMessage({ type: 'oh-hello' }, HUB_ORIGIN); } catch (e) {} }, 1500); };
  startHello();

  /*OKU-BAS*/ /* v106: Order Hub Yardımcısı (Tek tık) bu bölümü eklenti/derle.py ile alır; say dışarıdan gelir */
  const T = e => e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const num = (s, re) => { const m = String(s).match(re); return m ? m[1].replace(/,/g, '') : ''; };

  async function page(extra) {
    const form = document.getElementById('searchForm');
    const fd = form ? new FormData(form) : new FormData();
    fd.set('pageSize', '200'); fd.set('hidPendingType', '');
    Object.keys(extra || {}).forEach(k => fd.set(k, extra[k]));
    const r = await fetch('/CustomOrder/Pending?Length=11', { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
    if (!r.ok) throw new Error('Dropsure ' + r.status + ' (oturum kapalı olabilir)');
    const h = await r.text();
    if (/type=["']password["']/i.test(h)) throw new Error('Dropsure oturumu kapalı: önce giriş yap');
    return new DOMParser().parseFromString(h, 'text/html');
  }
  function parse(doc) {
    const out = []; let cur = null;
    doc.querySelectorAll('tr').forEach(r => {
      const cb = r.querySelector('input[name=chk_list]'); const c = [...r.children];
      if (cb) {
        cur = { orderno: String(cb.getAttribute('orderno') || '').trim(), smp: cb.dataset.smpstatus, ful: cb.dataset.fulfillstatus, ps: cb.dataset.pstatus || '', amt: cb.dataset.amount || '',
          store: T(c[1]), st: T(c[2]).replace(/\d{6,}/g, '').trim(), cust: T(c[3]), trk: T(c[4]), ship: T(c[5]), other: T(c[6]), total: T(c[7]), stock: T(c[8]), act: T(c[9]), items: [] };
        out.push(cur);
      } else if (cur && c.length && !r.querySelector('th')) cur.items.push(T(r));
    });
    return out;
  }
  function shape(o) {
    const trk = (o.trk.match(/[A-Z0-9]{10,40}/g) || []).sort((a, b) => b.length - a.length)[0] || '';
    /* DİKKAT (02.12 canlı doğrulama): "Paid" yazısı ve data-pstatus Etsy tarafının durumudur. Dropsure'a ödendiğini
       YALNIZ data-smpstatus="True" gösterir ("Pay" düğmesi olan satırlar henüz ödenmemiştir). */
    const paid = o.smp === 'True' && !/\bPay\b/.test(o.act);
    const ds = o.ful === '已取消' || /Cancell?ed/i.test(o.act) || /^Cancell?ed/i.test(o.st) ? 'cancelled' : paid ? (trk ? 'shipped' : 'paid') : /Pay /.test(o.act) ? 'quoted' : 'quote_requested';
    /* Customer hücresi: "Ad Soyad US 2026/12/2 13:12:05" -> ad + ülke kodu */
    const cm = o.cust.match(/^(.*?)\s+([A-Z]{2})\s+\d{4}\/\d{1,2}\/\d{1,2}/);
    return { etsy: o.orderno, ds, trk, store: o.store.slice(0, 80), st: o.st.slice(0, 20), cc: cm ? cm[2] : '', amt: o.amt,
      hc: num(o.other, /H\/C[：:]\s*\$\s*([\d.,]+)/i),
      ship: num(o.ship, /\$\s*([\d.,]+)/), line: o.ship.replace(/^\$\s*[\d.,]+/, '').trim().slice(0, 60),
      prod: num(o.other, /Product Cost[：:]\s*\$\s*([\d.,]+)/i), tax: num(o.other, /Tax\s*&\s*Duty[：:]\s*\$\s*([\d.,]+)/i), disc: num(o.other, /Discount Cost[：:]\s*\$\s*(-?[\d.,]+)/i),   /* eksi değer = ek ücret */
      total: num(o.total, /\$\s*([\d.,]+)/),
      dsku: o.items.map(i => (i.match(/SKU:\s*(\S+)/) || [])[1]).filter(Boolean).join(', ').slice(0, 120),
      txt: (cm ? cm[1] : o.cust.replace(/\d{4}\/\d{1,2}\/\d{1,2}.*$/, '')).slice(0, 200) };
  }
  async function readAll() {
    say('Dropsure okunuyor…');
    const seen = {}, rows = [];
    const take = doc => { let fresh = 0; parse(doc).forEach(o => { const k = o.orderno + '|' + o.trk + '|' + o.total; if (!o.orderno || seen[k]) return; seen[k] = 1; rows.push(shape(o)); fresh++; }); return fresh; };
    const first = await page(); let got = take(first), p = 1;
    /* 200'den fazla sipariş: sayfanın kendi sayfa alanı varsa onunla ilerle (en çok 25 sayfa); yeni satır gelmezse dur */
    const form = document.getElementById('searchForm');
    const pf = form && [...form.elements].map(x => x.name).find(n => /^(page|pageindex|pagenum|pageno|pagenumber|currentpage)$/i.test(n || ''));
    while (got >= 200 && pf && p < 25) { p++; await new Promise(r => setTimeout(r, 1200)); got = take(await page({ [pf]: String(p) })); say('Dropsure okunuyor… ' + rows.length); }
    return { rows, partial: got >= 200 && !pf };
  }
  /*OKU-SON*/
  let busy = false;
  async function round(auto) {
    auto = auto === true;
    if (busy) return; busy = true;
    try {
      if (auto && (!w || w.closed)) { say('Order Hub penceresi kapalı — otomatik senkron için “Yeniden oku”ya bas.'); return; }
      if (!w || w.closed) { w = window.open(HUB + '#dropsure-sync', 'ohsync'); ready = false; startHello(); }
      if (!w) { say('⚠ Açılır pencere engellendi: app.dropsure.com için izin ver, sonra “Yeniden oku”.'); return; }
      const R = await readAll();
      if (!R.rows.length) { say('⚠ Sipariş satırı bulunamadı. Dropsure’da Orders sayfasını aç ve tekrar dene.'); return; }
      if (!ready) say(R.rows.length + ' sipariş okundu — diğer pencerede Order Hub’a giriş yap…');
      await waitReady();
      w.postMessage({ type: 'oh-dropsure', v: 2, auto: auto, at: Date.now(), partial: R.partial, account: T(document.querySelector('.user-name,.username,.navbar .dropdown-toggle')).slice(0, 60), rows: R.rows }, HUB_ORIGIN);
      if (auto) say(R.rows.length + ' sipariş otomatik gönderildi…');
      else { say(R.rows.length + ' sipariş gönderildi. Order Hub penceresinde önizlemeyi kontrol edip “Seçilenleri yaz”a bas.'); try { w.focus(); } catch (e) {} }
    } catch (err) { say('⚠ ' + (err.message || err)); }
    finally { busy = false; }
  }
  /* v28: sekme açık kaldıkça 30 dakikada bir kendiliğinden okur (yalnız tam doğrulanan satırlar yazılır) */
  const autoTimer = setInterval(() => round(true), 30 * 60000);
  window.__ohDS = { now: () => round(false) };
  box.querySelector('#__dsnow').onclick = () => round(false);
  box.querySelector('#__dsx').onclick = () => { clearInterval(autoTimer); window.__ohDS = null; box.remove(); };
  if (!w) say('⚠ Açılır pencere engellendi: app.dropsure.com için izin ver, sonra “Yeniden oku”.');
  round();
})();
