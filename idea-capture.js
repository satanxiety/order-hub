/* Order Hub · Fikir yakala (v39, 07.12.2026)
   Yer imi olarak bir ürün sayfasında çalışır (Etsy ilanı, 1688 / AliExpress ürünü, Amazon, Temu ...).
   Sayfada HİÇBİR ŞEY değiştirmez, yeni istek atmaz: yalnız açık sayfadaki ürün adını, fiyatı, görseli ve
   görünen talep işaretlerini (sepet sayısı, yorum, rozet) okur ve Order Hub'ın "Ürün fikirleri" defterine yollar.
   Gönderilen: {title, url, img, price, cur, src, m:{carts, rev, fav, best, pop, shop, sales}} */
(() => {
  const HUB = 'https://satanxiety.github.io/order-hub/';
  const HUB_ORIGIN = 'https://satanxiety.github.io';
  if (window.__ohIdea) { window.__ohIdea.now(); return; }
  /*OKU-BAS*/
  const host = location.hostname.replace(/^www\./, '');
  const src = /etsy\.com$/.test(host) ? 'etsy' : /1688\.com$/.test(host) ? '1688' : /aliexpress\./.test(host) ? 'aliexpress' : /alibaba\.com$/.test(host) ? 'alibaba' : /taobao\.com$|tmall\.com$/.test(host) ? 'taobao' : /amazon\./.test(host) ? 'amazon' : /temu\.com$/.test(host) ? 'temu' : /walmart\.com$/.test(host) ? 'walmart' : 'web';
  const meta = n => { const e = document.querySelector('meta[property="' + n + '"],meta[name="' + n + '"]'); return e ? String(e.content || '').trim() : ''; };
  const num = s => { const m = String(s == null ? '' : s).replace(/\s/g, '').match(/\d[\d.,]*/); if (!m) return 0; let t = m[0]; if (/,\d{1,2}$/.test(t) && !/\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, ''); const v = parseFloat(t); return isFinite(v) ? v : 0; };
  const kNum = s => { const m = String(s || '').match(/([\d.,]+)\s*([kKmM])?/); if (!m) return 0; let v = parseFloat(m[1].replace(/,/g, '')); if (!isFinite(v)) return 0; if (/k/i.test(m[2] || '')) v *= 1e3; if (/m/i.test(m[2] || '')) v *= 1e6; return Math.round(v); };
  function ld() {
    let P = null;
    document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
      if (P) return;
      try { const j = JSON.parse(s.textContent); const A = Array.isArray(j) ? j : (j['@graph'] || [j]); A.forEach(x => { const t = x && x['@type']; if (!P && x && (t === 'Product' || (Array.isArray(t) && t.includes('Product')))) P = x; }); } catch (e) {}
    });
    return P;
  }
  function read() {
    const p = ld() || {}, off = Array.isArray(p.offers) ? p.offers[0] : (p.offers || {}), ar = p.aggregateRating || {};
    const out = { src, url: (document.querySelector('link[rel=canonical]') || {}).href || location.href.split('#')[0], title: '', img: '', price: 0, cur: '', m: {} };
    out.title = String(p.name || meta('og:title') || document.title || '').replace(/\s+/g, ' ').trim();
    const im = p.image; out.img = String((Array.isArray(im) ? (im[0] && im[0].contentURL) || im[0] : (im && im.contentURL) || im) || meta('og:image') || '');
    out.price = num(off.price || off.lowPrice || meta('product:price:amount') || meta('og:price:amount'));
    out.cur = String(off.priceCurrency || meta('product:price:currency') || meta('og:price:currency') || '').toUpperCase();
    if (ar.reviewCount || ar.ratingCount) out.m.rev = kNum(ar.reviewCount || ar.ratingCount);
    if (src === 'etsy') {
      out.title = out.title.replace(/\s*[-|]\s*Etsy.*$/i, '');
      const box = document.querySelector('#listing-page-cart,[data-buy-box-region],[data-appears-component-name*="buy_box"]') || document.querySelector('main') || document.body;
      const bt = String(box.innerText || '');
      let m = bt.match(/in\s+(\d+)\+?\s+(?:carts?|baskets?)/i) || bt.match(/(\d+)\+?\s+(?:people|shoppers)\s+have\s+this\s+in\s+their\s+(?:cart|basket)/i); if (m) out.m.carts = +m[1];
      if (/\bbestseller\b/i.test(bt)) out.m.best = 1;
      if (/popular now/i.test(bt)) out.m.pop = 1;
      const all = String(document.body.innerText || '');
      m = all.match(/([\d,.]+)\s+favou?rites/i); if (m) out.m.fav = kNum(m[1]);
      const sh = box.querySelector('a[href*="/shop/"]') || document.querySelector('a[href*="/shop/"]');
      if (sh) { const hm = String(sh.getAttribute('href') || '').match(/\/shop\/([A-Za-z0-9]+)/); out.m.shop = (hm && hm[1]) || String(sh.textContent || '').trim().slice(0, 60); }
      m = all.match(/([\d,.]+[kK]?)\s+sales\b/); if (m) out.m.sales = kNum(m[1]);
      if (!out.price) { const pe = box.querySelector('[data-buy-box-region="price"] p, .wt-text-title-larger, [data-selector="price-only"]'); if (pe) out.price = num(pe.textContent); }
    } else if (src === '1688' || src === 'taobao') {
      out.title = out.title.replace(/\s*[-_|]\s*(阿里巴巴|1688|淘宝|天猫).*$/i, '');
      const id = (location.pathname.match(/offer\/(\d{6,})/) || [])[1]; if (id) out.url = 'https://detail.1688.com/offer/' + id + '.html';
      if (!out.price) { const pe = [...document.querySelectorAll('[class*="price"]')].find(e => /\d/.test(e.textContent || '') && (e.textContent || '').length < 40 && e.offsetParent !== null); if (pe) out.price = num(pe.textContent); }
      if (!out.cur) out.cur = 'CNY';
      if (!out.img) { const ie = [...document.images].find(i => /alicdn\.com/.test(i.currentSrc || i.src || '') && i.naturalWidth >= 300); if (ie) out.img = ie.currentSrc || ie.src; }
    }
    out.title = out.title.slice(0, 160); out.img = /^https?:\/\//.test(out.img) ? out.img.slice(0, 600) : '';
    out.note = out.cur && out.cur !== 'USD' && out.price ? 'Sayfadaki fiyat: ' + out.price + ' ' + out.cur : '';
    return out;
  }
  /*OKU-SON*/
  window.__ohIdeaRead = read;   /* deneme ve eklenti için */

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#15122b;color:#fff;padding:12px 14px;border-radius:14px;font:13px/1.45 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 28px #0007;max-width:340px';
  box.innerHTML = '<div style="font-weight:800;margin-bottom:4px">💡 Order Hub · Fikir yakala</div><div id="__ids">…</div>' +
    '<div style="display:flex;gap:6px;margin-top:8px"><button id="__idnow" style="background:#6d4aff;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer">Yeniden gönder</button>' +
    '<button id="__idx" style="background:#ffffff1a;color:#fff;border:0;border-radius:8px;padding:5px 10px;cursor:pointer">Kapat</button></div>';
  document.body.appendChild(box);
  const say = t => { box.querySelector('#__ids').textContent = t; };
  let w = null, ready = false, waiters = [], helloTimer = null;
  window.addEventListener('message', e => {
    if (e.origin !== HUB_ORIGIN) return;
    const d = e.data || {};
    if (d.type === 'oh-ready') { ready = true; waiters.splice(0).forEach(f => f()); }
    else if (d.type === 'oh-idea-res') say(d.error ? '⚠ ' + d.error : '✓ ' + d.msg);
  });
  const waitReady = () => ready ? Promise.resolve() : new Promise(r => waiters.push(r));
  function openHub() {
    if (!w || w.closed) { ready = false; w = window.open(HUB + '#idea', 'ohidea'); }
    clearInterval(helloTimer); let n = 0;
    helloTimer = setInterval(() => { if (ready || ++n > 120) { clearInterval(helloTimer); return; } try { if (w && !w.closed) w.postMessage({ type: 'oh-hello' }, HUB_ORIGIN); } catch (e) {} }, 1500);
  }
  async function now() {
    const idea = read();
    if (!idea.title) { say('Bu sayfada ürün adı bulamadım. Bir ürün sayfasında dene.'); return; }
    say('“' + idea.title.slice(0, 50) + '” okunuyor · Order Hub bekleniyor…');
    openHub();
    if (!w) { say('⚠ Order Hub penceresi açılamadı: açılır pencere engelini bu site için kaldır.'); return; }
    await waitReady();
    try { w.postMessage({ type: 'oh-idea', v: 1, idea }, HUB_ORIGIN); } catch (e) { say('⚠ gönderilemedi: ' + (e.message || e)); }
  }
  box.querySelector('#__idnow').onclick = now;
  box.querySelector('#__idx').onclick = () => { box.remove(); clearInterval(helloTimer); window.__ohIdea = null; };
  window.__ohIdea = { now };
  now();
})();
