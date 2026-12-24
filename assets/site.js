/* 旭商会 site.js — 依存なし */
(function(){
  var d=document,b=d.body,rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // MENU（全画面メニュー）
  var btn=d.querySelector('.mbtn'),menu=d.querySelector('.menu');
  if(btn&&menu){
    var set=function(o){b.classList.toggle('menu-open',o);btn.setAttribute('aria-expanded',String(o));btn.setAttribute('aria-label',o?'メニューを閉じる':'メニューを開く');};
    btn.addEventListener('click',function(){set(!b.classList.contains('menu-open'));});
    menu.addEventListener('click',function(e){if(e.target.closest('a'))set(false);});
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&b.classList.contains('menu-open')){set(false);btn.focus();}});
  }
  // トップ：メインビジュアル上ではロゴとMENUを白に。採用バナーはスクロール後に表示
  var hero=d.querySelector('.hero'),fbn=d.querySelector('.fbn'),closed=false;
  try{closed=sessionStorage.getItem('fbn')==='0';}catch(e){}
  var onS=function(){
    var y=window.scrollY;
    b.classList.toggle('stuck',y>120); // メニューを画面上部に固定
    if(hero)b.classList.toggle('at-hero',y<=120);
    if(fbn)fbn.classList.toggle('on',!closed&&y>300);
  };
  window.addEventListener('scroll',onS,{passive:true});window.addEventListener('resize',onS);onS();
  if(fbn)fbn.querySelector('button').addEventListener('click',function(){closed=true;try{sessionStorage.setItem('fbn','0');}catch(e){}onS();});
  // 表示アニメーション
  var els=[].slice.call(d.querySelectorAll('.fx,.wp'));
  if('IntersectionObserver' in window&&!rm){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('vis');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){io.observe(el);});
  }else els.forEach(function(el){el.classList.add('vis');});
  // お知らせカルーセル
  d.querySelectorAll('[data-carousel]').forEach(function(c){
    var t=c.querySelector('.ctrack'),p=c.querySelector('.prev'),n=c.querySelector('.next');
    var step=function(){var li=t.querySelector('li');return li?li.getBoundingClientRect().width+28:300;};
    var upd=function(){p.disabled=t.scrollLeft<=2;n.disabled=t.scrollLeft+t.clientWidth>=t.scrollWidth-2;};
    p.addEventListener('click',function(){t.scrollBy({left:-step(),behavior:rm?'auto':'smooth'});});
    n.addEventListener('click',function(){t.scrollBy({left:step(),behavior:rm?'auto':'smooth'});});
    t.addEventListener('scroll',upd,{passive:true});window.addEventListener('resize',upd);upd();
  });
  // ?id=xxx (旧URL互換) -> #xxx
  var m=location.search.match(/[?&]id=([\w-]+)/);
  if(m&&d.getElementById(m[1])){history.replaceState(null,'',location.pathname+'#'+m[1]);d.getElementById(m[1]).scrollIntoView();}
  // Instagram feed: data/instagram.json を読む（未接続なら見本のまま）
  var ig=d.querySelector('[data-ig]');
  if(ig){
    fetch(ig.getAttribute('data-ig')+'data/instagram.json',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
      if(!j||j.status!=='connected'||!j.items||!j.items.length)return;
      var g=ig.querySelector('.ig');g.innerHTML='';
      j.items.slice(0,4).forEach(function(it){
        var li=d.createElement('li'),a=d.createElement('a'),im=d.createElement('img');
        a.href=it.permalink;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Instagramの投稿を開く');
        im.src=it.media_url;im.alt=it.caption?it.caption.slice(0,80):'Instagram投稿';im.loading='lazy';im.width=400;im.height=500;
        a.appendChild(im);li.appendChild(a);g.appendChild(li);
      });
      var nt=ig.querySelector('.note');if(nt)nt.remove();
    }).catch(function(){});
  }
  // 資料ダウンロード：検索・絞り込み
  var fil=d.querySelector('.fil');
  if(fil){
    var q=fil.querySelector('input'),area=fil.querySelector('select'),items=[].slice.call(d.querySelectorAll('.dg li[data-cat]'));
    var st={cat:'all',kubun:'all',gyo:'all'},cntEl=d.querySelector('.cnt b'),none=d.querySelector('.none'),pr=d.querySelector('[data-permit-only]');
    var norm=function(s){return (s.normalize?s.normalize('NFKC'):s).toLowerCase().replace(/[ァ-ヶ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-96);});};
    // スペースなし入力（例：相模原市特管）も語に分ける
    var voc=[];items.forEach(function(i){if(i.dataset.area){voc.push(i.dataset.area,i.dataset.area.slice(0,-1),i.dataset.yomi,i.dataset.yomi.replace(/(けん|し|と|ふ)$/,''));}});
    voc=voc.concat(['特別管理産業廃棄物','特別管理','産業廃棄物','収集運搬','処分','産廃','特管','許可証']).map(norm).filter(function(v,i,a){return a.indexOf(v)===i;}).sort(function(x,y){return y.length-x.length;});
    var re=new RegExp('('+voc.join('|')+')','g');
    items.forEach(function(i){i._k=norm(i.textContent+' '+(i.dataset.k||''));});
    var hit=function(i,w){
      if(i.dataset.kubun){
        if(w.indexOf('京都')===0)return false; // 「東京都」への誤一致を防ぐ
        if(w==='産廃'||w==='さんぱい')return i.dataset.kubun==='産廃';
        if(w==='特管'||w==='とっかん'||w==='特別管理'||w==='特別管理産業廃棄物')return i.dataset.kubun==='特管';
      }
      return i._k.indexOf(w)>-1;
    };
    var terms=function(s){
      var out=[];norm(s).split(/[\s,、・_＿\/&＆]+/).forEach(function(w){
        if(!w)return;
        var parts=w.replace(re,' $1 ').split(/\s+/).filter(function(x){return x&&x!=='の'&&x!=='と';});
        if(parts.length>1&&items.some(function(i){return i._k.indexOf(w)>-1&&!i.dataset.kubun;}))out.push(w);else out=out.concat(parts);
      });return out;
    };
    var apply=function(){
      var ts=terms(q.value),n=0,per=area.value!=='all'||st.kubun!=='all'||st.gyo!=='all';
      items.forEach(function(i){
        var s=i.dataset,ok=(st.cat==='all'||s.cat===st.cat)&&(!per||s.cat==='許可証')&&(area.value==='all'||s.area===area.value)&&(st.kubun==='all'||s.kubun===st.kubun)&&(st.gyo==='all'||s.gyo===st.gyo)&&ts.every(function(w){return hit(i,w);});
        i.hidden=!ok;if(ok)n++;
      });
      d.querySelectorAll('.sec-d').forEach(function(s){s.hidden=!s.querySelector('li[data-cat]:not([hidden])');});
      cntEl.textContent=n;none.hidden=n>0;if(pr)pr.hidden=!(st.cat==='all'||st.cat==='許可証');
    };
    fil.querySelectorAll('.chips').forEach(function(g){
      g.addEventListener('click',function(e){
        var t=e.target.closest('button');if(!t)return;
        g.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===t));});
        st[g.dataset.g]=t.dataset.v;
        if(g.dataset.g==='cat'&&t.dataset.v!=='all'&&t.dataset.v!=='許可証')resetPermit();
        apply();
      });
    });
    var pick=function(g,v){fil.querySelectorAll('.chips[data-g='+g+'] button').forEach(function(x){x.setAttribute('aria-pressed',String(x.dataset.v===v));});st[g]=v;};
    var resetPermit=function(){area.value='all';pick('kubun','all');pick('gyo','all');};
    q.addEventListener('input',apply);area.addEventListener('change',apply);
    fil.addEventListener('submit',function(e){e.preventDefault();apply();});
    fil.querySelector('.clr').addEventListener('click',function(){q.value='';pick('cat','all');resetPermit();apply();q.focus();});
    var sp=new URLSearchParams(location.search);
    if(sp.get('q'))q.value=sp.get('q');
    if(sp.get('cat')==='permit')pick('cat','許可証');
    apply();
  }
})();
