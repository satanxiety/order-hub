/* Order Hub · 17TRACK durum okuyucu (v39, 07.12.2026)
   Yer imi olarak t.17track.net takip sayfasında çalışır. 17TRACK'te HİÇBİR ŞEY değiştirmez, yeni istek atmaz:
   yalnız ekranda görünen takip kartlarını okur ve Order Hub penceresine yollar. "Vardı" işareti Order Hub'da,
   önizlemeyi onaylayınca yazılır.
   Satır biçimi: {n, st, from, car, to, at, ev}
     n : takip numarası · st : 17TRACK durumu (Not found | Info received | In transit | Pick up | Out for delivery |
     Undelivered | Delivered | Alert | Expired) · from : çıkış ülkesi · car : taşıyıcı · to : varış ülkesi
     at : son hareketin tarihi (YYYY-AA-GG SS:DD) · ev : son hareket metni */
(() => {
  const HUB = 'https://satanxiety.github.io/order-hub/';
  const HUB_ORIGIN = 'https://satanxiety.github.io';
  if (!/(^|\.)17track\.net$/.test(location.hostname)) { alert('Order Hub: bu düğme yalnız 17TRACK takip sayfasında (t.17track.net) çalışır.'); return; }
  if (window.__ohTR) { window.__ohTR.now(); return; }

  /*OKU-BAS*/
  const ST = /^(Not found|Info received|In transit|Pick ?up|Out for delivery|Undelivered|Delivered|Alert|Expired)\b/i;
  const NUM = /^[A-Z0-9]{8,40}$/;
  const DATE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/;
  const lines = el => String(el.innerText || '').split('\n').map(x => x.trim()).filter(Boolean);

  /* Kartları bul: önce 17TRACK'in kart sınıfı, olmazsa takip numarasını taşıyan görünür yapraktan yukarı çık. */
  function cards() {
    let C = [...document.querySelectorAll('div.bg-card')].filter(c => { const L = lines(c); return L.length >= 2 && NUM.test(L[0].toUpperCase()) && L.length < 30; });
    if (C.length) return C;
    const leaves = [...document.querySelectorAll('span,div,p,a')].filter(e => e.children.length === 0 && NUM.test(String(e.textContent || '').trim().toUpperCase()) && getComputedStyle(e).visibility !== 'hidden' && e.offsetParent !== null);
    const all = leaves.map(e => String(e.textContent).trim().toUpperCase());
    const seen = new Set(); C = [];
    leaves.forEach(leaf => {
      const n = String(leaf.textContent).trim().toUpperCase(); let p = leaf;
      for (let i = 0; i < 10 && p.parentElement && p.parentElement !== document.body; i++) {
        const tx = String(p.parentElement.innerText || '').toUpperCase();
        if (all.some(o => o !== n && tx.includes(o))) break;
        p = p.parentElement;
      }
      const L = lines(p);
      if (L.length >= 3 && L.length < 30 && L.some(x => ST.test(x)) && !seen.has(n)) { seen.add(n); C.push(p); }
    });
    return C;
  }
  function read() {
    const out = [], seen = new Set();
    cards().forEach(c => {
      const L = lines(c), n = L[0].toUpperCase();
      if (!NUM.test(n) || seen.has(n)) return; seen.add(n);
      const si = L.findIndex(x => ST.test(x)), di = L.findIndex(x => DATE.test(x));
      const mid = L.slice((si >= 0 ? si : 0) + 1, di >= 0 ? di : L.length).filter(x => !ST.test(x));
      out.push({
        n, st: si >= 0 ? L[si].replace(/\s*\(.*\)\s*$/, '') : '',
        from: (mid[0] || '').slice(0, 40), car: (mid[1] || '').slice(0, 40), to: (mid[2] || '').slice(0, 40),
        at: di >= 0 ? L[di].slice(0, 16) : '', ev: di >= 0 ? (L[di + 1] || '').slice(0, 240) : (si >= 0 ? '' : L.slice(1, 4).join(' · ').slice(0, 240))
      });
    });
    return out;
  }
  /*OKU-SON*/
  window.__ohTRread = read;   /* deneme ve eklenti için */

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#15122b;color:#fff;padding:12px 14px;border-radius:14px;font:13px/1.45 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 28px #0007;max-width:340px';
  box.innerHTML = '<div style="font-weight:800;margin-bottom:4px">🚚 Order Hub · 17TRACK</div><div id="__trs">…</div>' +
    '<div style="display:flex;gap:6px;margin-top:8px"><button id="__trnow" style="background:#6d4aff;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer">Yeniden oku ve gönder</button>' +
    '<button id="__trx" style="background:#ffffff1a;color:#fff;border:0;border-radius:8px;padding:5px 10px;cursor:pointer">Kapat</button></div>';
  document.body.appendChild(box);
  const say = t => { box.querySelector('#__trs').textContent = t; };

  let w = null, ready = false, waiters = [], helloTimer = null;
  window.addEventListener('message', e => {
    if (e.origin !== HUB_ORIGIN) return;
    const d = e.data || {};
    if (d.type === 'oh-ready') { ready = true; waiters.splice(0).forEach(f => f()); }
    else if (d.type === 'oh-track-res') say(d.error ? '⚠ ' + d.error : '✓ ' + d.msg);
  });
  const waitReady = () => ready ? Promise.resolve() : new Promise(r => waiters.push(r));
  function openHub() {
    if (!w || w.closed) { ready = false; w = window.open(HUB + '#track-sync', 'ohtrack'); }
    clearInterval(helloTimer); let n = 0;
    helloTimer = setInterval(() => { if (ready || ++n > 120) { clearInterval(helloTimer); return; } try { if (w && !w.closed) w.postMessage({ type: 'oh-hello' }, HUB_ORIGIN); } catch (e) {} }, 1500);
  }
  async function now() {
    const rows = read();
    if (!rows.length) { say('Bu sayfada takip sonucu göremedim. Önce numaraları sorgula (TRACK), sonuçlar gelince yeniden bas.'); return; }
    const wait = rows.filter(r => !r.st).length;
    say(rows.length + ' takip okundu' + (wait ? ' (' + wait + ' tanesi hâlâ yükleniyor)' : '') + ' · Order Hub bekleniyor…');
    openHub();
    if (!w) { say('⚠ Order Hub penceresi açılamadı: açılır pencere engelini bu site için kaldır.'); return; }
    await waitReady();
    try { w.postMessage({ type: 'oh-track', v: 1, at: new Date().toISOString(), rows }, HUB_ORIGIN); say(rows.length + ' takip gönderildi · Order Hub’da önizleme açık'); }
    catch (e) { say('⚠ gönderilemedi: ' + (e.message || e)); }
  }
  box.querySelector('#__trnow').onclick = now;
  box.querySelector('#__trx').onclick = () => { box.remove(); clearInterval(helloTimer); window.__ohTR = null; };
  window.__ohTR = { now };
  now();
})();
