/* Grimoire UX 2.0 — presentation-only, opt-in by page inclusion. */
(function (global) {
  'use strict';
  const DROP = {currentCards:'remove', reserveCards:'add'};
  const EASE = 'cubic-bezier(.22,.75,.25,1)';
  function transferTarget(from, to, action, enabled) {
    return !!enabled && !!DROP[from] && !!DROP[to] && from !== to && DROP[from] === action;
  }
  function swipeDirection(dx,dy,elapsed) {
    return elapsed <= 900 && Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy)*1.6 ? (dx < 0 ? 1 : -1) : 0;
  }
  function amount(text) {
    const s = String(text).replace(/[\s\u00a0\u202f]/g,'').replace(/^[◉✧✦]/,'');
    return /^\d+$/.test(s) && Number.isSafeInteger(Number(s)) ? Number(s) : null;
  }
  function neighbor(ids,id,direction) {
    const index=ids.indexOf(id);
    return index<0 ? undefined : ids[index+direction];
  }
  if(typeof module==='object' && module.exports) {
    module.exports={transferTarget,swipeDirection,amount,neighbor}; return;
  }
  if(!global.document || global.MarditaUXMotion) return;
  const doc=global.document;
  const reduced=global.matchMedia('(prefers-reduced-motion: reduce)');
  const roots=new WeakSet(), animations=new Set();
  const activeTab=root=>root.querySelector('[data-a="page"].active')?.dataset.x || '';
  const pulse=(element,frames,options={})=>{
    if(!element || reduced.matches || doc.hidden || !element.animate) return;
    try {
      const anim=element.animate(frames,{duration:220,easing:EASE,...options});
      animations.add(anim);
      const done=()=>animations.delete(anim);
      anim.onfinish=anim.oncancel=done;
    } catch { /* Optional animation never blocks an action. */ }
  };
  const cancel=()=>{ for(const animation of animations) animation.cancel(); animations.clear(); };
  reduced.addEventListener?.('change',()=>{if(reduced.matches)cancel()});
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel()});
  global.addEventListener('pagehide',cancel);
  const css=`
  .gux-drop-ready{outline:2px dashed #bda06a;outline-offset:3px}
  .gux-dragging{opacity:.55}
  .gux-deck-grip{cursor:grab}
  .gux-deck-grip:active{cursor:grabbing}
  dialog[data-gux-inspect][open]{width:min(920px,96vw);max-width:96vw;max-height:94dvh;overscroll-behavior:contain}
  dialog[data-gux-inspect] .detail>.tile{touch-action:pan-y}
  .gux-swipe-nav{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:8px 0}
  .gux-swipe-nav button{min-width:44px;min-height:44px}
  @media(max-width:600px){
    dialog[data-gux-inspect][open]{width:96vw;max-height:94dvh;margin:auto}
    dialog[data-gux-inspect] .detail{display:flex;flex-direction:column;align-items:center}
    dialog[data-gux-inspect] .detail>.tile{width:min(76vw,310px);max-width:100%;height:auto;aspect-ratio:180/286;flex:none}
    dialog[data-gux-inspect] .detail>div{width:100%;min-width:0}
  }
  @media(prefers-reduced-motion:no-preference){
    .packTheatre:not(.packFast) .packFront{animation-timing-function:cubic-bezier(.22,.75,.25,1)}
    .packTheatre:not(.packFast) .packSlot.revealed[data-tone="legend"]::before,
    .packTheatre:not(.packFast) .packSlot.revealed[data-tone="god"]::before,
    .packTheatre:not(.packFast) .packSlot.revealed[data-tone="gold"]::before,
    .packTheatre:not(.packFast) .packSlot.revealed[data-tone="diamond"]::before{animation-duration:850ms}
    .gux-deck-grip{transition:opacity 140ms ease}
    canvas[data-cinematic-fx]{animation:gux-combat-fade 140ms ease-out both}
    @keyframes gux-combat-fade{from{opacity:.55}to{opacity:1}}
  }
  @media(prefers-reduced-motion:reduce){
    .gux-deck-grip{transition:none}
    .packTheatre .packFront,.packTheatre .packSlot.revealed::before{animation:none}
  }`;
  function install(root) {
    if(!root || roots.has(root))return;
    roots.add(root);
    const style=doc.createElement('style');style.textContent=css;
    (root===doc?doc.head:root).append(style);
    let lastTab='',lastScene='',lastDeckOrder='',previousMoney=new Map(),previousDeck=new Map(),previousAwards=new Map(),drag=null,touch=null,scheduled=false;
    const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
    const game=()=>root!==doc;
    const validDeck=()=>game() && !!q('#currentCards') && !!q('#reserveCards') && !q('.arena') && !q('dialog[open]');
    function clearDrag() {
      drag?.node.classList.remove('gux-dragging');drag=null;
      qa('.gux-drop-ready').forEach(el=>el.classList.remove('gux-drop-ready'));
    }
    function haptic() {
      if(!reduced.matches && global.matchMedia('(pointer:coarse)').matches && !doc.hidden)
        try {global.navigator.vibrate?.(12)} catch {}
    }
    function transfer(e) {
      const card=e.target.closest?.('.deckItem');
      const bucket=card?.closest('#currentCards,#reserveCards');
      const action=DROP[bucket?.id];
      const control=action && card.querySelector('button[data-a="'+action+'"]');
      return {card,bucket,action,control};
    }
    root.addEventListener('dragstart',e=>{
      if(!validDeck())return;
      const {card,bucket,action,control}=transfer(e);
      if(!card||!control||control.disabled||!e.target.matches('.gux-deck-grip'))return;
      clearDrag();
      drag={node:card,from:bucket.id,action,control};
      card.classList.add('gux-dragging');
      if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','grimoire-deck')}
    });
    function dropBucket(e) {
      const bucket=e.target.closest?.('#currentCards,#reserveCards');
      return drag && validDeck() && drag.node.isConnected && drag.control.isConnected &&
        transferTarget(drag.from,bucket?.id,drag.action,!drag.control.disabled) ? bucket : null;
    }
    root.addEventListener('dragover',e=>{
      const b=dropBucket(e);
      qa('.gux-drop-ready').forEach(el=>{if(el!==b)el.classList.remove('gux-drop-ready')});
      if(!b)return;
      e.preventDefault();b.classList.add('gux-drop-ready');if(e.dataTransfer)e.dataTransfer.dropEffect='move';
    });
    root.addEventListener('drop',e=>{
      if(!dropBucket(e))return clearDrag();
      e.preventDefault();const button=drag.control;clearDrag();button.click();
    });
    root.addEventListener('dragend',clearDrag);
    root.addEventListener('keydown',e=>{if(e.key==='Escape')clearDrag()});
    function albumInfo(dialog) {
      if(!game()||activeTab(root)!=='Альбом'||!dialog?.open||!q('#albumCards')||q('.arena'))return null;
      const art=dialog.querySelector('.detail:not(.battleDetail)>.tile');
      if(!art)return null;
      const items=qa('#albumCards button.tile[data-a="zoom"][data-x]');
      const id=art.dataset.x;
      if(!items.some(x=>x.dataset.x===id))return null;
      return {art,items,id};
    }
    function navigate(dialog,direction) {
      const info=albumInfo(dialog);
      if(!info)return false;
      const id=neighbor(info.items.map(x=>x.dataset.x),info.id,direction);
      const next=info.items.find(x=>x.dataset.x===id);
      if(!next||next.disabled)return false;
      next.click();haptic();return true;
    }
    root.addEventListener('pointerdown',e=>{
      const art=e.target.closest?.('dialog[data-gux-inspect] .detail>.tile');
      if(e.pointerType!=='touch'||!art||!albumInfo(art.closest('dialog')))return;
      touch={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId,dialog:art.closest('dialog')};
    },{passive:true});
    root.addEventListener('pointercancel',()=>{touch=null},{passive:true});
    root.addEventListener('pointerup',e=>{
      const start=touch;touch=null;
      if(!start||start.id!==e.pointerId)return;
      const direction=swipeDirection(e.clientX-start.x,e.clientY-start.y,performance.now()-start.t);
      if(!direction)return;
      // Suppress only the synthetic click following a recognized swipe.
      if(navigate(start.dialog,direction)){
        const guard=event=>{if(event.target.closest?.('dialog[data-gux-inspect] .detail>.tile')){event.preventDefault();event.stopImmediatePropagation()}};
        root.addEventListener('click',guard,true);
        global.setTimeout(()=>root.removeEventListener('click',guard,true),300);
      }
    },{passive:true});
    root.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.matches?.('input,select,textarea,[contenteditable=true]'))return;
      const dialog=e.target.closest?.('dialog[data-gux-inspect]');
      if(dialog&&['ArrowLeft','ArrowRight'].includes(e.key)&&navigate(dialog,e.key==='ArrowRight'?1:-1))e.preventDefault();
    });
    function inspect() {
      for(const dialog of qa('dialog')){
        const info=albumInfo(dialog);
        if(!info){dialog.removeAttribute('data-gux-inspect');continue}
        dialog.setAttribute('data-gux-inspect','');
        if(!dialog.querySelector('.gux-swipe-nav')){
          const nav=doc.createElement('nav');nav.className='gux-swipe-nav';
          nav.setAttribute('aria-label','Просмотр карт альбома');
          for(const [direction,label] of [[-1,'← Предыдущая'],[1,'Следующая →']]){
            const button=doc.createElement('button');button.type='button';button.textContent=label;
            button.disabled=neighbor(info.items.map(x=>x.dataset.x),info.id,direction)===undefined;
            button.addEventListener('click',()=>navigate(dialog,direction));nav.append(button);
          }
          dialog.querySelector('.detail').before(nav);
          pulse(info.art,[{opacity:.25,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:280});
        }
      }
    }
    function scan() {
      scheduled=false;
      if(game()){
        const tab=activeTab(root);
        if(tab && lastTab && tab!==lastTab && !q('.arena')){
          const target=q('#albumCards')||q('#currentCards')||q('.tabs')?.nextElementSibling;
          pulse(target,[{opacity:.55},{opacity:1}]);
        }
        lastTab=tab;
        inspect();
        if(!q('.arena')){
          const nextAwards=new Map();
          for(const el of qa('[data-hon-id],.quest')){
            const key=el.hasAttribute('data-hon-id')?'hon:'+el.dataset.honId:'quest:'+el.querySelector('h3')?.textContent;
            const awarded=el.classList.contains('unlocked')||el.classList.contains('paid');
            if(previousAwards.get(key)===false&&awarded)
              pulse(el,[{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 22px #d6aa6955',offset:.45},{boxShadow:'0 0 0 transparent'}],{duration:480});
            nextAwards.set(key,awarded);
          }
          previousAwards=nextAwards;
        }
        if(validDeck()){
          const next=new Map();
          const order=qa('#currentCards .tile[data-x],#reserveCards .tile[data-x]').map(t=>t.closest('#currentCards,#reserveCards').id+':'+t.dataset.x).join('|');
          const reordered=lastDeckOrder!==order;
          for(const bucket of qa('#currentCards,#reserveCards')){
            for(const card of bucket.querySelectorAll('.deckItem')){
              const tile=card.querySelector('.tile[data-x]'),button=card.querySelector('button[data-a="'+DROP[bucket.id]+'"]');
              if(!tile||!button)continue;
              const enabled=!button.disabled;
              if(tile.draggable!==enabled)tile.draggable=enabled;
              tile.classList.toggle('gux-deck-grip',enabled);
              const old=previousDeck.get(tile.dataset.x);
              const rect=card.getBoundingClientRect();
              next.set(tile.dataset.x,{bucket:bucket.id,left:rect.left,top:rect.top});
              if(reordered&&old&&old.bucket!==bucket.id){
                pulse(card,[{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:240});
              }else if(reordered&&old&&rect.bottom>0&&rect.top<global.innerHeight){
                const dx=old.left-rect.left,dy=old.top-rect.top;
                if(Math.abs(dx)+Math.abs(dy)>4&&Math.abs(dx)+Math.abs(dy)<260)
                  pulse(card,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:180});
              }
            }
          }
          previousDeck=next;lastDeckOrder=order;
        }else{previousDeck.clear();lastDeckOrder='';clearDrag()}
        const reveal=q('.packTheatre .packSlot.revealed');
        if(reveal){
          const slots=qa('.packTheatre:not(.packFast) .packSlot.revealed:not([data-gux-revealed])');
          for(const slot of slots)slot.dataset.guxRevealed='yes';
          if(slots.length)haptic();
        }
      } else {
        const scene=q('#app .scene'),title=scene?.querySelector('h2')?.textContent;
        const key=scene?doc.body.className+':'+title+':'+(scene.querySelector('img')?.getAttribute('src')||''):'';
        if(key&&key!==lastScene&&doc.body.className!=='battle'){
          pulse(scene.querySelector('section'),[{opacity:.5,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:280});
        }
        lastScene=key;
      }
      const coins=game()?qa('.vault button[data-a="currency"] b'):qa('#wallet .coin,#wallet .dust');
      const nextMoney=new Map();
      for(const el of coins){
        const id=game()?el.closest('button').dataset.x:el.className;
        const n=amount(el.textContent),old=previousMoney.get(id);
        if(n===null)continue;
        nextMoney.set(id,n);
        if(old!==undefined&&n>old)pulse(el,[{transform:'scale(1)',color:'inherit'},{transform:'scale(1.13)',color:'#ffdc95',offset:.4},{transform:'scale(1)',color:'inherit'}],{duration:360});
      }
      previousMoney=nextMoney;
    }
    const observer=new MutationObserver(records=>{
      if(!records.some(r=>r.type==='childList'||r.attributeName==='open'||r.attributeName==='hidden'||r.attributeName==='class'))return;
      if(!scheduled){scheduled=true;global.requestAnimationFrame(scan)}
    });
    observer.observe(root===doc?doc.body:root,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','class']});
    scan();
  }
  global.MarditaUXMotion={install};
  // Legacy client creates the open ShadowRoot synchronously; PvE may initialize it later.
  function boot(){
    if(doc.querySelector('#app')&&doc.querySelector('#wallet'))install(doc);
    let tries=0;
    function probe(){
      const root=doc.querySelector('#tab-cards')?.shadowRoot;
      if(root){install(root);return}
      if(++tries<120)global.setTimeout(probe,250);
    }
    probe();
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window==='object'?window:globalThis);
