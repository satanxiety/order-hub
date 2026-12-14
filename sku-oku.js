/* Order Hub "SKU oku" yer imi (v119, 14.12.2026). 1688 ürün sayfasında çalışır: açık sayfanın seçenek tablosunu (renk, fotoğraf, beden, SKU kodu, stok)
   okur ve Order Hub'a yapıştırılacak metni kopyalar. Ağa istek atmaz, sepete eklemez, hiçbir düğmeye basmaz. Liste bu tarayıcıda birikir. */
(function(){
  var ID='oh-sku-oku',KEY='oh_sku_l',old=document.getElementById(ID);if(old)old.remove();
  var b=document.createElement('div');b.id=ID;b.style.cssText='position:fixed;z-index:2147483647;right:16px;top:16px;width:330px;max-width:calc(100vw - 32px);background:#fff;color:#111;border:2px solid #111;border-radius:14px;padding:14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.35);text-align:left';
  var el=function(t,x,css){var e=document.createElement(t);e.textContent=x;if(css)e.style.cssText=css;b.appendChild(e);return e;};
  var BT='display:block;width:100%;margin-top:8px;padding:10px;border-radius:10px;border:1px solid #111;font:600 14px system-ui,sans-serif;cursor:pointer;';
  var kapat=function(){el('button','Kapat',BT+'background:#fff;color:#111').onclick=function(){b.remove();};};
  document.body.appendChild(b);
  var liste=function(){try{var l=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(l)?l:[];}catch(e){return [];}};
  var kaydet=function(l){try{localStorage.setItem(KEY,JSON.stringify(l.slice(-40)));}catch(e){}};
  /* sayfa verisinde seçenek modelini arar: önce bilinen yer, sonra sınırlı derinlikte tarama */
  var bul=function(){
    try{var m=window.context.result.data.Root.fields.dataJson.skuModel;if(m&&m.skuInfoMap)return m;}catch(e){}
    var Q=[window.context,window.__INIT_DATA,window.__GLOBAL_DATA,window.__STORE_DATA].filter(Boolean),n=0,seen=new Set();
    while(Q.length&&n++<60000){var o=Q.shift();if(!o||typeof o!=='object'||seen.has(o)||o.nodeType||o===window)continue;seen.add(o);if(o.skuInfoMap&&typeof o.skuInfoMap==='object')return o;try{Object.keys(o).slice(0,300).forEach(function(k){var v=o[k];if(v&&typeof v==='object')Q.push(v);});}catch(e){}}
    return null;};
  var tx=function(v){var d=document.createElement('textarea');d.innerHTML=String(v==null?'':v);return d.value.trim();};
  var foto=function(u){u=String(u||'').trim();if(!u)return '';if(u.indexOf('//')===0)u='https:'+u;if(!/^https?:/.test(u))u='https://cbu01.alicdn.com/'+u.replace(/^\//,'');return u.replace(/^http:/,'https:');};
  try{
    var of=(location.pathname.match(/offer\/(\d{8,20})/)||[])[1];
    if(!/(^|\.)1688\.com$/.test(location.hostname)||!of){el('b','🔎 SKU oku');el('p','Bu yer imi 1688 ürün sayfasında çalışır. Ürün sayfasını aç, yüklenince yeniden bas.');kapat();return;}
    var m=bul(),P=((m&&m.skuProps)||[]).map(function(p){return {ad:tx(p.prop),v:(p.value||[]).map(function(v){return {n:tx(v.name),g:foto(v.imageUrl)};})};}).filter(function(p){return p.v.length;});
    var M=(m&&m.skuInfoMap)||{},K=Object.keys(M),t={o:of,t:document.title.replace(/\s*-\s*阿里巴巴.*$/,'').slice(0,100),c:[],s:[],k:[]};
    if(!K.length){
      if(!m&&!/skuModel|offerId/.test(document.documentElement.innerHTML)){el('b','🔎 SKU oku');el('p','Seçenek bilgisi bulunamadı. Giriş ya da doğrulama ekranı varsa önce onu geç, sayfa tamamen yüklenince yeniden bas.');kapat();return;}
      t.k.push([-1,-1,of,-1]);
    }else{
      var ci=P.findIndex(function(p){return p.v.some(function(v){return v.g;});});if(ci<0)ci=P.length>1||!/尺|码|碼|身高|大小/.test(P[0]?P[0].ad:'')?0:-1;
      var dig=P.map(function(_,i){return i;}).filter(function(i){return i!==ci;});
      t.c=ci>=0&&P[ci]?P[ci].v.map(function(v){return [v.n,v.g];}):[];
      /* adlarda ">" geçebildiği için parça sayısına güvenilmez: bilinen adlarla başlayan / biten en uzun eşleşme alınır */
      var yer=function(A,k){var h=-1;A.forEach(function(v,i){if(v&&(k===v||k.indexOf(v+'>')===0||k.slice(-v.length-1)==='>'+v||k.indexOf('>'+v+'>')>=0)&&(h<0||v.length>A[h].length))h=i;});return h;};
      if(dig.length===1)t.s=P[dig[0]].v.map(function(v){return v.n;});
      K.forEach(function(k){
        var x=M[k]||{},kt=tx(k),id=String(x.skuId||''),s=-1;if(!id)return;
        var c=ci>=0?yer(t.c.map(function(v){return v[0];}),kt):-1;
        if(dig.length===1)s=yer(t.s,c>=0?kt.replace(t.c[c][0]+'>','').replace('>'+t.c[c][0],''):kt);
        else if(dig.length>1){var sz=dig.map(function(i){var A=P[i].v.map(function(v){return v.n;}),h=yer(A,kt);return h>=0?A[h]:'';}).filter(Boolean).join(' / ');s=t.s.indexOf(sz);if(s<0){t.s.push(sz);s=t.s.length-1;}}
        t.k.push([c,s,id,x.canBookCount==null?-1:+x.canBookCount]);});
    }
    var L=liste().filter(function(x){return x&&x.o!==of;});L.push(t);kaydet(L);
    el('b','✓ '+(K.length?t.k.length+' SKU okundu':'Bu üründe seçenek yok'),'display:block;font-size:16px');
    el('div',(t.c.length?t.c.length+' renk / stil':'')+(t.s.length?' · '+t.s.length+' beden':'')+' · listede '+L.length+' ürün var','color:#444');
    var metin=JSON.stringify({oh1688:1,l:L}),bt=el('button','📋 Order Hub için kopyala ('+L.length+' ürün)',BT+'background:#111;color:#fff'),not=el('div','','margin-top:6px;font-weight:600');
    bt.onclick=function(){
      var ok=function(){not.textContent='✓ Kopyalandı. Order Hub › Shopify › SKU eşleşmeleri › 📥 Yapıştır';};
      var eski=function(){var a=document.createElement('textarea');a.value=metin;a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();var r=false;try{r=document.execCommand('copy');}catch(e){}a.remove();if(r)ok();else not.textContent='Kopyalanamadı; tarayıcı izni gerekiyor.';};
      try{navigator.clipboard.writeText(metin).then(ok,eski);}catch(e){eski();}};
    if(L.length>1)el('button','Listeyi boşalt (yalnız bu ürün kalsın)',BT+'background:#fff;color:#111').onclick=function(){L=[t];kaydet(L);metin=JSON.stringify({oh1688:1,l:L});bt.textContent='📋 Order Hub için kopyala (1 ürün)';this.remove();};
    kapat();
  }catch(e){el('b','🔎 SKU oku');el('p','Sayfa okunamadı: '+String((e&&e.message)||e).slice(0,120));kapat();}
})();
