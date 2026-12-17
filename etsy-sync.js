(async () => {
  const HUB = 'https://satanxiety.github.io/order-hub/';
  const HUB_ORIGIN = 'https://satanxiety.github.io';
  const EVERY_MIN = 15;
  if (!/(^|\.)etsy\.com$/.test(location.hostname)) { alert('Order Hub: use this button on an Etsy Shop Manager page (etsy.com/your/orders/sold).'); return; }
  const SH = { 68640007: 'Novelle', 69235788: 'Lumiva', 69236512: 'MiniBoutique' };
  const C = (window.Etsy && Etsy.Context && Etsy.Context.data) || {};
  const shop = C.shop_id || +((document.documentElement.innerHTML.match(/"shop_id"\s*:\s*"?(\d+)/) || [])[1] || 0);
  if (!shop) { alert('Order Hub: shop not found. Open Etsy Shop Manager > Orders first.'); return; }
  const store = SH[shop] || C.shop_name || String(shop);

  /* already running in this tab? -> just sync now */
  if (window.__ohAuto) { window.__ohAuto.now(true); return; }

  /* ---------- badge ---------- */
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;bottom:16px;right:16px;background:#15122b;color:#fff;padding:12px 14px;border-radius:14px;font:13px/1.45 -apple-system,Segoe UI,sans-serif;box-shadow:0 8px 28px #0007;max-width:340px';
  box.innerHTML = '<div style="font-weight:800;margin-bottom:4px">📦 Order Hub · ' + store + '</div><div id="__ohs">…</div><div id="__ohn" style="opacity:.7;font-size:12px;margin-top:2px"></div>' +
    '<div style="display:flex;gap:6px;margin-top:8px"><button id="__ohnow" style="background:#6d4aff;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer">Sync now</button>' +
    '<button id="__ohstop" style="background:#ffffff1a;color:#fff;border:0;border-radius:8px;padding:5px 10px;cursor:pointer">Stop</button>' +
    '<button id="__ohmin" style="background:transparent;color:#fff;border:0;margin-left:auto;cursor:pointer">—</button></div>';
  document.body.appendChild(box);
  const say = t => { box.querySelector('#__ohs').textContent = t; };
  const next = t => { box.querySelector('#__ohn').textContent = t; };
  const hhmm = d => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  /* ---------- hub window + handshake ---------- */
  let w = window.open(HUB + '#etsy-sync', 'ohsync');
  let ready = false, waiters = [];
  window.addEventListener('message', e => {
    if (e.origin !== HUB_ORIGIN) return;
    const d = e.data || {};
    if (d.type === 'oh-ready') { ready = true; waiters.splice(0).forEach(f => f()); }
    else if (d.type === 'oh-res') {
      if (d.error) say('⚠ ' + d.error);
      else say('✓ ' + hhmm(new Date()) + ' · ' + d.total + ' orders · ' + d.created + ' new · ' + d.updated + ' updated');
    }
  });
  const waitReady = () => ready ? Promise.resolve() : new Promise(r => waiters.push(r));
  /* the hub may already be open (window.open then only changes the hash, no reload) -> ask it to say hello */
  let helloTimer = null;
  const startHello = () => { clearInterval(helloTimer); let n = 0; helloTimer = setInterval(() => { if (ready || ++n > 80) { clearInterval(helloTimer); return; } try { if (w && !w.closed) w.postMessage({ type: 'oh-hello' }, HUB_ORIGIN); } catch (e) {} }, 1500); };
  startHello();

  /* ---------- read Etsy ---------- */
  /*OKU-BAS*/ /* v106: Order Hub Yardımcısı (Tek tık) bu bölümü eklenti/derle.py ile alır; shop, store, say dışarıdan gelir */
  const EU = ['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Czechia','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','The Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'];
  const dec = s => { const t = document.createElement('textarea'); t.innerHTML = String(s || ''); return t.value; };
  const ts = x => x ? new Date((x < 1e12 ? x * 1000 : x)).toISOString() : '';
  const money = x => x && x.formatted_value ? x.formatted_value.replace('US$', '$') : '';
  const nz = x => x && x.value !== undefined ? +x.value > 0 : !!(x && /[1-9]/.test(x.formatted_value || ''));
  /* v109: Shopify için ülke kodu (tarayıcının kendi ülke adı tablosundan; bulunamazsa boş kalır, sunucu kendi tablosuna bakar) */
  const ccOf = (() => {
    let M = null;
    const key = s => String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/\bst\.?\s/g, 'saint ').replace(/^the\s+/, '').replace(/[^a-z]+/g, ' ').trim();
    return name => {
      try {
        if (!M) {
          M = {};
          const dn = new Intl.DisplayNames(['en'], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', skip = ['EU', 'UN', 'EZ', 'QO', 'ZZ', 'AC', 'CP', 'DG', 'EA', 'IC', 'TA'];
          for (const x of A) for (const y of A) {
            const c = x + y; if (skip.includes(c)) continue;
            let n = ''; try { n = dn.of(c); } catch (e) { n = ''; }
            if (!n || n === c || /unknown/i.test(n)) continue;
            const k = key(n); if (k && !M[k]) M[k] = c;
          }
        }
        return M[key(name)] || '';
      } catch (e) { return ''; }
    };
  })();
  /* v115 (eklenti 1.5.0): opt.max verilirse yalnız en yeni max sipariş okunur (otomatik yenileme turu: az istek, Etsy'yi yormaz) */
  async function readEtsy(opt) {
    let max = opt && +opt.max > 0 ? Math.max(50, +opt.max) : 0;
    const mk = (yon) => '/api/v3/ajax/bespoke/shop/' + shop + '/mission-control/orders/data?filters%5Bbuyer_id%5D=all&filters%5Bchannel%5D=all&filters%5Bcompleted_status%5D=all&filters%5Bcompleted_date%5D=all&filters%5Bdestination%5D=all&filters%5Bship_date%5D=all&filters%5Bshipping_label_eligibility%5D=false&filters%5Bshipping_label_status%5D=all&filters%5Bhas_buyer_notes%5D=false&filters%5Bis_marked_as_gift%5D=false&filters%5Bis_personalized%5D=false&filters%5Bhas_shipping_upgrade%5D=false&filters%5Bmessage_status%5D=all&filters%5Border_state_id%5D=all&search_terms=&sort_by=order_date&sort_order=' + yon + '&objects_enabled_for_normalization%5Border_state%5D=true';
    let base = mk(max ? 'desc' : 'asc');
    let A = [], off = 0, total = 0;
    do {
      let res = await fetch(base + '&limit=50&offset=' + off);
      if (!res.ok && max && off === 0 && res.status !== 401 && res.status !== 403) { max = 0; base = mk('asc'); res = await fetch(base + '&limit=50&offset=' + off); }   /* sıralama isteği kabul edilmediyse eski yol: hepsi */
      if (!res.ok) throw new Error('Etsy ' + res.status + ' (logged out?)');
      const r = (await res.json()).orders_search;
      total = r.total_count; A.push(...r.orders); off += 50; if (!r.orders.length) break;
      if (max && off === 50 && r.orders.length > 1 && +r.orders[0].order_date < +r.orders[r.orders.length - 1].order_date) max = 0;   /* Etsy sıralama isteğini dikkate almadıysa hepsi okunur */
      if (max && A.length >= max) break;
      say('reading Etsy… ' + A.length + '/' + total);
    } while (off < total);
    return A.map(o => {
      const f = o.fulfillment || {}, a = f.to_address || {}, pay = o.payment || {}, cb = pay.cost_breakdown || {}, tx = o.transactions || [];
      const ss = (f.status && f.status.physical_status && f.status.physical_status.shipping_status) || {};
      const sum = (ss.tracking_status && ss.tracking_status.summary) || '';
      let status = 'new';
      if (o.is_canceled || pay.is_fully_refunded) status = 'cancelled';
      else if (f.was_shipped) status = /deliver/i.test(sum) ? 'delivered' : 'shipped';
      let tax = '';
      { // v24.1: Etsy'nin kendi "vergi tahsil edildi" işaretleri (siparişte kırmızı uyarı olarak görünür)
        const fl = (k) => cb[k] === true, mv = (k) => (cb[k] && cb[k].formatted_value) || '', L = [];
        if (fl('should_show_canada_tax_paid_notice')) L.push('CANADA PST PAID BY ETSY: write \u201c' + mv('total_canadian_provincial_tax_cost') + ' Provincial Sales Tax Paid\u201d on the package');
        if (fl('should_show_vat_euro_notice')) L.push('EU VAT PAID BY ETSY: IOSS IM3720000224 on the customs form' + (mv('euro_consignment_cost') ? ' \u00b7 customs value ' + mv('euro_consignment_cost') : ''));
        if (fl('should_show_vat_uk_notice')) L.push('UK VAT PAID BY ETSY: add the Etsy UK VAT note from the Etsy order page to the customs form');
        if (fl('should_show_norway_voec_notice')) L.push('NORWAY VOEC PAID BY ETSY: add the Etsy VOEC number from the Etsy order page to the customs form');
        if (fl('should_show_swiss_vat_notice')) L.push('SWISS VAT PAID BY ETSY: add the Etsy Swiss VAT note from the Etsy order page to the customs form');
        if (fl('should_show_gst_sg_notice')) L.push('SINGAPORE GST PAID BY ETSY: add the Etsy GST note from the Etsy order page to the package');
        if (fl('should_show_canada_zero_tax_rated_notice')) L.push('CANADA ZERO-RATED: follow the note on the Etsy order page');
        if (!L.length) { // işaret yoksa eski ülke kuralı (Etsy sayfasından kontrol et)
          if (EU.includes(a.country)) L.push('EU VAT PAID BY ETSY (country rule, check Etsy): IOSS IM3720000224' + (mv('euro_consignment_cost') ? ' \u00b7 customs value ' + mv('euro_consignment_cost') : ''));
          else if (a.country === 'United Kingdom') L.push('UK VAT PAID BY ETSY (country rule, check Etsy order page)');
          else if (a.country === 'Norway') L.push('NORWAY VOEC PAID BY ETSY (country rule, check Etsy order page)');
          else if (a.country === 'Switzerland') L.push('SWISS VAT PAID BY ETSY (country rule, check Etsy order page)');
        }
        tax = L.join(' | ');
      }
      const notes = [o.notes && o.notes.note_from_buyer, ...((o.notes && o.notes.private_order_notes) || []).map(n => n.note || n.text || '')].filter(Boolean).join('\n');
      return {
        store, etsyOrderId: String(o.order_id), created: ts(o.order_date),
        productName: tx.map(t => (t.quantity > 1 ? t.quantity + '× ' : '') + dec(t.product && t.product.title)).join('\n'),
        productLink: [...new Set(tx.map(t => 'https://www.etsy.com/listing/' + t.listing_id))].join('\n'),
        variant: tx.map(t => (t.variations || []).map(v => dec(v.property) + ': ' + dec(v.value)).join(', ') + ((t.product && t.product.product_identifier) ? ' [SKU ' + t.product.product_identifier + ']' : '')).join('\n'),
        qty: tx.reduce((s, t) => s + (t.quantity || 0), 0),
        buyerName: dec(a.name),
        address: [a.name, a.first_line, a.second_line, [a.city, a.state, a.zip].filter(Boolean).join(' '), a.country, a.phone ? 'Tel: ' + a.phone : ''].filter(Boolean).map(dec).join('\n'),
        country: a.country || '', taxCode: tax,
        orderValue: [money(cb.discounted_items_cost || cb.items_cost) + ' items',
          nz(cb.shipping_cost) ? '+ ' + money(cb.shipping_cost) + ' shipping' : '',
          nz(cb.discount) ? '(list ' + money(cb.items_cost) + ', discount ' + money(cb.discount) + ')' : '',
          nz(cb.tax_cost) ? '· buyer paid ' + money(cb.buyer_cost) + ' incl. tax' : '',
          nz(cb.refund) ? '· REFUND ' + money(cb.refund) : ''].filter(Boolean).join(' '),
        shipBy: f.expected_ship_date ? ts(f.expected_ship_date).slice(0, 10) : '',
        gift: o.is_gift ? 'true' : 'false', giftNote: dec(o.gift_message || ''),
        special: notes,
        photos: tx.map(t => String(t.product && t.product.image_url_75x75 || '').replace('il_75x75.', 'il_570xN.')).filter(Boolean).join('\n'),
        status,
        /* 17.12.2026 (eklenti 2.0.1): numara girilip gönderim tarihi ileri yazılınca Etsy siparişi tamamlar ama was_shipped o güne kadar false kalır.
           Yalnız işaret yazılır; status ve shp değişmez (tedarikçiye henüz gitmemiş sipariş atlanmasın). */
        agentNote: f.was_shipped ? 'Etsy: shipped' + (sum ? ' · ' + sum : '')
          : f.is_complete === true && f.can_mark_shipped === false && status !== 'cancelled' ? 'Etsy: shipped · ' + (sum || 'Scheduled') : '',
        /* v109: Shopify'a gönderim için alanlara ayrılmış adres ve ürün satırları; yalnız henüz gönderilmemiş siparişlerde */
        shp: status === 'new' ? {
          a: { name: dec(a.name), l1: dec(a.first_line), l2: dec(a.second_line), city: dec(a.city), state: dec(a.state), zip: dec(a.zip), country: dec(a.country), cc: ccOf(dec(a.country)), phone: dec(a.phone) },
          items: tx.map(t => ({ lid: String(t.listing_id || ''), title: dec(t.product && t.product.title), qty: t.quantity || 1,
            vars: (t.variations || []).map(v => [dec(v.property), dec(v.value)]),
            sku: dec((t.product && t.product.product_identifier) || ''),
            img: String(t.product && t.product.image_url_75x75 || '').replace('il_75x75.', 'il_570xN.') }))
        } : undefined
      };
    });
  }

  /* ---------- read Etsy finances (payment ledger, pending releases, balance, stats) ---------- */
  const cents = m => m && typeof m.value === 'number' ? m.value / 100 : 0;
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  async function ledgerTab(tab) {
    const g = p => fetch('/api/v3/ajax/shop/' + shop + '/payments/ledger-entry-groups?ledger_tab=' + tab + '&page_number=' + p).then(r => { if (!r.ok) throw new Error('ledger ' + r.status); return r.json(); });
    const first = await g(1);
    const tp = (first.pagination && first.pagination.total_pages) || 1;
    const out = [...(first.groups || [])];
    for (let p = 2; p <= tp; p += 4) {
      const batch = await Promise.all([p, p + 1, p + 2, p + 3].filter(x => x <= tp).map(g));
      batch.forEach(b => out.push(...(b.groups || [])));
      say('reading Etsy finances… ' + tab + ' ' + Math.min(p + 3, tp) + '/' + tp);
    }
    return out.map(x => ({
      d: x.create_date, cat: x.parent_category, ref: x.leader_reference_type,
      amt: cents(x.amount), fee: cents(x.fee), tax: cents(x.tax), net: cents(x.net),
      cur: (x.net && x.net.currencyCode) || (x.amount && x.amount.currencyCode) || '',
      rid: String((x.activity && x.activity.receipt_id) || ''),
      t: x.parent_category === 'sale' ? '' : strip(x.activity && x.activity.title).slice(0, 70),
      edd: x.earliest_disburse_date || 0, eed: x.exposure_end_date || 0, pen: !!x.is_pending, cu: !!x.is_current,
      ml: ((x.funds_status && x.funds_status.money_locations) || []).map(m => ({
        amt: cents(m.amount), st: m.state || '', cap: strip(m.caption),
        res: /reserve/i.test(m.caption || '') || m.tooltip_key === 'tooltip_reserve_amount'
      }))
    }));
  }
  async function readBalance() {
    const html = await (await fetch('/your/account/payments')).text();
    const money = key => { const m = html.match(new RegExp('"' + key + '":\\{"amount":(-?\\d+),"divisor":(\\d+)')); return m ? +m[1] / +m[2] : null; };
    const str = key => (html.match(new RegExp('"' + key + '":"([^"]{0,40})"')) || [])[1] || '';
    /* v122: rezerv oranı, süresi ve Etsy'nin yeniden bakacağı günler; sayfada yoksa null */
    const num = key => { const m = html.match(new RegExp('"' + key + '":(\\d+(?:\\.\\d+)?)')); return m ? +m[1] : null; };
    const inR = (html.match(/"inReserve":(true|false)/) || [])[1];
    const res = inR ? { on: inR === 'true', pct: num('exposurePercentage'), days: num('exposureWindowLength'), end: str('exposureEndDateFormatted'), hold: num('disbursementDelayDays'), holdEnd: str('disbursementHoldEndDateFormatted') } : null;
    return {
      res,
      total: money('currentBalance'), current: money('availableBalance'), pending: money('pendingBalance'),
      pendingFees: money('pendingFees'), pendingSales: money('pendingSalesAmount'), depositMinimum: money('depositMinimum'),
      schedule: str('disbursementFrequency'), cardProblem: /unable to charge the card/i.test(html)
    };
  }
  async function readStats() {
    const html = await (await fetch('/your/shops/me/stats?date_range=last_30')).text();
    const i = html.indexOf('"initial_data"');
    if (i < 0) return null;
    let j = html.indexOf('{', i), k = j, depth = 0, inStr = false;
    for (; k < html.length; k++) {
      const c = html[k];
      if (inStr) { if (c === '\\') { k++; continue; } if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) break; }
    }
    let d; try { d = JSON.parse(html.slice(j, k + 1)); } catch (e) { return null; }
    const ms = d.metrics_summary || {}, out = { start: d.start_date, end: d.end_date, series: {} };
    Object.keys(ms).forEach(key => { const e = ms[key] && ms[key].entries; if (Array.isArray(e)) out.series[key] = { total: ms[key].total, entries: e.map(x => [x.timestamp, x.value]) }; });
    const tb = d.traffic_breakdown || {};
    out.traffic = [].concat(((tb.etsy_traffic || {}).traffic_sources) || [], ((tb.user_traffic || {}).traffic_sources) || []).map(x => [x.short_key || x.source_key, x.visits]);
    return out;
  }
  async function readListings() {
    const out = [];
    for (const st of ['active', 'draft', 'inactive', 'sold_out', 'expired']) {
      let off = 0;
      while (true) {
        const r = await fetch('/api/v3/ajax/shop/' + shop + '/listings/search?limit=100&offset=' + off + '&sort_field=ending_date&sort_order=descending&state=' + st + '&language_id=0');
        if (!r.ok) break;
        const j = await r.json(); const arr = Array.isArray(j) ? j : [];
        arr.forEach(x => {
          const im = (x.images && x.images[0]) || (x.listing_images && x.listing_images[0]) || '';
          const u = typeof im === 'string' ? im : ((JSON.stringify(im).match(/https[^"]+/) || [])[0] || '');
          out.push({ listingId: String(x.listing_id), title: dec(x.title), sku: (x.product_identifiers || []).join('/'),
            image: String(u).replace(/il_[^.]+\./, 'il_570xN.'), price: x.price ? (x.currency_code === 'USD' ? '$' : '') + x.price + (x.currency_code && x.currency_code !== 'USD' ? ' ' + x.currency_code : '') : '',
            state: st, url: 'https://www.etsy.com/listing/' + x.listing_id,
            /* v31: ilan sağlık puanı için fotoğraf / etiket / video / açıklama uzunluğu / ilk yayın tarihi */
            meta: JSON.stringify({ i: (x.images || x.listing_images || []).length, t: (x.tags || []).length, v: x.has_video ? 1 : 0, d: String(x.description || '').length, b: +x.original_create_date || 0, q: +x.quantity || 0 }) });
        });
        if (arr.length < 100) break; off += 100;
      }
    }
    return out;
  }
  /*OKU-SON*/
  let finBusy = false;
  async function financeRound() {
    if (finBusy) return; finBusy = true;
    try {
      if (!w || w.closed) return;
      say('reading Etsy finances…');
      const [ledger, pending, balance, stats] = [await ledgerTab('all'), await ledgerTab('pending'), await readBalance().catch(() => null), await readStats().catch(() => null)];
      await waitReady();
      w.postMessage({ type: 'oh-finance', store, shopId: shop, at: Date.now(), ledger, pending, balance, stats }, HUB_ORIGIN);
      say('💰 finances sent (' + ledger.length + ' ledger rows) · reading listings…');
      try { const listings = await readListings(); w.postMessage({ type: 'oh-listings', store, shopId: shop, rows: listings }, HUB_ORIGIN); } catch (e) {}
      say('💰 finances + 📚 catalog sent · ' + hhmm(new Date()));
    } catch (err) { say('⚠ finance: ' + (err.message || err)); }
    finally { finBusy = false; }
  }
  window.addEventListener('message', e => {
    if (e.origin !== HUB_ORIGIN) return;
    if ((e.data || {}).type === 'oh-req-finance') { if (!w || w.closed) w = e.source; ready = true; financeRound(); }
  });

  /* ---------- one sync round ---------- */
  let busy = false, timer = null, nextAt = null;
  async function round(manual) {
    if (busy) return; busy = true;
    try {
      if (!w || w.closed) {
        w = manual ? window.open(HUB + '#etsy-sync', 'ohsync') : null;
        ready = false; startHello();
        if (!w) { say('⚠ Order Hub window is closed — click “Sync now” to reopen it.'); return; }
      }
      say('reading Etsy…');
      const recs = await readEtsy();
      if (!ready) say(recs.length + ' orders ready — log in to Order Hub (admin) in the other window…');
      await waitReady();
      w.postMessage({ type: 'oh-etsy', v: 3, shopId: shop, orders: recs }, HUB_ORIGIN);
      say(recs.length + ' orders sent, Order Hub is saving…');
    } catch (err) {
      say('⚠ ' + (err.message || err));
    } finally {
      busy = false;
      nextAt = new Date(Date.now() + EVERY_MIN * 60000);
      next('Auto-sync every ' + EVERY_MIN + ' min · next ' + hhmm(nextAt) + ' · keep this tab open');
    }
  }
  timer = setInterval(() => round(false), EVERY_MIN * 60000);
  const finTimer = setInterval(() => financeRound(), 60 * 60000);
  window.__ohAuto = {
    now: m => round(m).then(() => financeRound()),
    finance: () => financeRound(),
    stop: () => { clearInterval(timer); clearInterval(finTimer); window.__ohAuto = null; say('Auto-sync stopped.'); next(''); setTimeout(() => box.remove(), 4000); }
  };
  box.querySelector('#__ohnow').onclick = () => round(true);
  box.querySelector('#__ohstop').onclick = () => window.__ohAuto && window.__ohAuto.stop();
  box.querySelector('#__ohmin').onclick = () => { const s = box.querySelector('#__ohs'), n = box.querySelector('#__ohn'); const hid = s.style.display === 'none'; s.style.display = n.style.display = hid ? '' : 'none'; };
  if (!w) say('⚠ Pop-up blocked: allow pop-ups for etsy.com, then click “Sync now”.');
  round(false).then(() => financeRound());
})();
