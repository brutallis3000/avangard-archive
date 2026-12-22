/* Grimoire UX 2.0 — presentation-only, opt-in by page inclusion. */
(function (global) {
  'use strict';
  const DROP = {currentCards:'remove', reserveCards:'add'};
  const EASE = 'cubic-bezier(.22,.75,.25,1)';
  // Decorative symbols for text-only utility controls. Existing labels stay untouched.
  const ICONS = Object.freeze({turnLog:'≡',clearQuery:'↺',supplyFill:'✦',clearDraft:'∅',lockHand:'✓',nextOpponent:'→',writeSlot:'◇'});
  function roundLabel(text) {
    const t=String(text||'').trim();
    return /^(Раунд [1-3] \/ 3|Победа!|Поражение|Ничья)$/.test(t)?t:'';
  }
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
    module.exports={transferTarget,swipeDirection,amount,neighbor,roundLabel}; return;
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
  button[data-gux-icon]::before{content:attr(data-gux-icon) / "";color:#d6b77c;display:inline-block;margin-inline-end:.34em;line-height:1;font-size:.95em;vertical-align:baseline;pointer-events:none}
  button[data-gux-icon]:disabled::before{color:inherit;opacity:.65}
  button[data-gux-icon]:focus-visible{outline:2px solid #e0b56d;outline-offset:2px}
  @media(max-width:600px){.matchActions button[data-gux-icon]::before{display:none}}
  @media(prefers-reduced-motion:no-preference) and (hover:hover){
    button[data-gux-icon]:not(:disabled):hover{box-shadow:0 0 0 1px #b9975c77,0 0 12px #b9975c22}
  }
  .gux-drop-ready{outline:2px dashed #bda06a;outline-offset:3px}
  .gux-dragging{opacity:.55}
  .gux-deck-grip{cursor:grab}
  .gux-deck-grip:active{cursor:grabbing}
  @media(pointer:coarse){.gux-touch-transfer{touch-action:none}}
  dialog[data-gux-inspect][open]:not(:has(.chronicleArt)){box-sizing:border-box;overflow:auto;width:min(920px,96vw);max-width:96vw;max-height:94dvh;overscroll-behavior:contain}
  dialog[data-gux-inspect] .detail>.tile:not(:has(.chronicleArt)){touch-action:pan-y pinch-zoom}
  .gux-swipe-nav{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:8px 0}
  .gux-swipe-nav button{min-width:44px;min-height:44px}
  @media(max-width:600px){
    dialog[data-gux-inspect][open]:not(:has(.chronicleArt)){width:96vw;max-height:94dvh;margin:auto}
    dialog[data-gux-inspect] .detail:not(:has(.chronicleArt)){display:flex;flex-direction:column;align-items:center}
    dialog[data-gux-inspect] .detail>.tile:not(:has(.chronicleArt)){width:min(76vw,310px);max-width:100%;height:auto;aspect-ratio:180/286;flex:none}
    dialog[data-gux-inspect] .detail:not(:has(.chronicleArt))>div{width:100%;min-width:0}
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
    let lastRound='',lastTab='',lastScene='',lastDeckOrder='',previousMoney=new Map(),previousDeck=new Map(),previousAwards=new Map(),drag=null,touch=null,touchDrag=null,pendingFocus=0,skipClick=null,scheduled=false;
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
    // A transfer button doubles as a mobile drag handle. A stationary tap
    // remains the original click; scroll anywhere outside the handle.
    root.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'||!validDeck()||!e.target.closest?.('.gux-touch-transfer'))return;
      const {card,bucket,action,control}=transfer(e);
      if(!card||!control||control.disabled)return;
      touchDrag={id:e.pointerId,x:e.clientX,y:e.clientY,node:card,from:bucket.id,action,control,moved:false};
      try{control.setPointerCapture(e.pointerId)}catch{}
    },{passive:true});
    function touchBucket(e) {
      if(!touchDrag||!validDeck()||!touchDrag.control.isConnected||touchDrag.control.disabled)return null;
      const to=touchDrag.from==='currentCards'?'reserveCards':'currentCards';
      const target=q('#'+to),r=target?.getBoundingClientRect();
      return r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom&&
        transferTarget(touchDrag.from,to,touchDrag.action,true)?target:null;
    }
    root.addEventListener('pointermove',e=>{
      const t=touchDrag;
      if(!t||t.id!==e.pointerId)return;
      if(!t.moved&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<12)return;
      t.moved=true;t.node.classList.add('gux-dragging');
      const bucket=touchBucket(e);
      qa('.gux-drop-ready').forEach(el=>{if(el!==bucket)el.classList.remove('gux-drop-ready')});
      bucket?.classList.add('gux-drop-ready');
      // Keep autoscroll bounded and presentation-only.
      if(e.clientY<52)global.scrollBy(0,-18);
      else if(e.clientY>global.innerHeight-52)global.scrollBy(0,18);
    },{passive:true});
    function finishTouchDrag(e,cancelled=false){
      const t=touchDrag;
      if(!t||t.id!==e.pointerId)return;
      const target=!cancelled&&t.moved&&touchBucket(e);
      touchDrag=null;
      t.node.classList.remove('gux-dragging');
      qa('.gux-drop-ready').forEach(el=>el.classList.remove('gux-drop-ready'));
      try{t.control.releasePointerCapture(e.pointerId)}catch{}
      if(!t.moved)return;
      skipClick={control:t.control,id:t.id,until:performance.now()+400};
      if(target&&t.control.isConnected&&!t.control.disabled){t.control.click();haptic()}
    }
    root.addEventListener('pointerup',e=>finishTouchDrag(e),{passive:true});
    root.addEventListener('pointercancel',e=>finishTouchDrag(e,true),{passive:true});
    root.addEventListener('lostpointercapture',e=>finishTouchDrag(e,true),{passive:true});
    root.addEventListener('click',e=>{
      if(skipClick&&performance.now()<skipClick.until&&e.isTrusted&&(e.target.closest?.('button')===skipClick.control||e.pointerId===skipClick.id)){
        e.preventDefault();e.stopImmediatePropagation();skipClick=null;
      }
    },true);
    function albumInfo(dialog) {
      if(!game()||activeTab(root)!=='Альбом'||!dialog?.open||!q('#albumCards')||q('.arena'))return null;
      const art=dialog.querySelector('.detail:not(.battleDetail)>.tile');
      if(!art)return null;
      const items=qa('#albumCards button.tile[data-a="zoom"][data-x]');
      const id=art.dataset.x;
      if(!items.some(x=>x.dataset.x===id))return null;
      return {art,items,id};
    }
    function navigate(dialog,direction,focus=false) {
      const info=albumInfo(dialog);
      if(!info)return false;
      const id=neighbor(info.items.map(x=>x.dataset.x),info.id,direction);
      const next=info.items.find(x=>x.dataset.x===id);
      if(!next||next.disabled)return false;
      if(focus)pendingFocus=direction;next.click();inspect();haptic();return true;
    }
    root.addEventListener('pointerdown',e=>{
      const art=e.target.closest?.('dialog[data-gux-inspect] .detail>.tile');
      if(e.pointerType!=='touch'||!art||art.querySelector('.chronicleArt')||!albumInfo(art.closest('dialog')))return;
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
    if(game())doc.addEventListener('keydown',e=>{
      const target=e.composedPath()[0];
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||target.matches?.('input,select,textarea,[contenteditable=true]'))return;
      const dialog=qa('dialog[open]').find(d=>albumInfo(d));
      if(dialog&&['ArrowLeft','ArrowRight'].includes(e.key)&&navigate(dialog,e.key==='ArrowRight'?1:-1,true))e.preventDefault();
    },true);
    function inspect() {
      for(const dialog of qa('dialog')){
        const info=albumInfo(dialog);
        if(!info){dialog.removeAttribute('data-gux-inspect');continue}
        dialog.setAttribute('data-gux-inspect','');
        if(!dialog.querySelector('.gux-swipe-nav')){
          const nav=doc.createElement('nav');nav.className='gux-swipe-nav';
          nav.setAttribute('aria-label','Просмотр карт альбома');
          for(const [direction,label] of [[-1,'← Предыдущая'],[1,'Следующая →']]){
            const button=doc.createElement('button');button.type='button';button.textContent=label;button.dataset.direction=String(direction);
            button.disabled=neighbor(info.items.map(x=>x.dataset.x),info.id,direction)===undefined;
            button.addEventListener('click',()=>navigate(dialog,direction,true));nav.append(button);
          }
          dialog.querySelector('.detail').before(nav);
          if(pendingFocus){
            const destination=nav.querySelector('button[data-direction="'+pendingFocus+'"]:not(:disabled)')||nav.querySelector('button:not(:disabled)')||info.art;
            pendingFocus=0;destination.focus({preventScroll:true});
          }
          pulse(info.art,[{opacity:.25,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:280});
        }
      }
    }
    function scan() {
      scheduled=false;
      if(game()){
        // Only annotate existing, plain-text utility buttons; no new handlers.
        for(const [action,icon] of Object.entries(ICONS)){
          for(const button of qa('button[data-a="'+action+'"]')){
            if(button.closest('.tile')||button.querySelector('svg,img,i,[aria-hidden=true]')||!button.textContent.trim())continue;
            if(button.dataset.guxIcon!==icon)button.dataset.guxIcon=icon;
          }
        }
        // Animate a confirmed, visible heading once per change, not the board or cards.
        const heading=q('.match h2');
        const phase=roundLabel(heading?.textContent);
        if(phase&&phase!==lastRound){
          pulse(heading,[{opacity:.68,textShadow:'0 0 0 transparent'},{opacity:1,textShadow:'0 0 11px #d9b67788',offset:.4},{opacity:1,textShadow:'none'}],{duration:420});
          const review=q('.finalReview');
          if(review&&/^(Победа!|Поражение|Ничья)$/.test(phase))
            pulse(review,[{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 16px #cfab623d',offset:.45},{boxShadow:'0 0 0 transparent'}],{duration:520});
        }
        lastRound=phase;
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
              tile.classList.toggle('gux-deck-grip',enabled);button.classList.toggle('gux-touch-transfer',enabled);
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
        }else{previousDeck.clear();lastDeckOrder='';clearDrag();if(touchDrag){touchDrag.node.classList.remove('gux-dragging');touchDrag=null}}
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
  // The effects renderer already calls godLayer for confirmed divine arrivals.
  // Decorate that existing canvas only: no extra animations, audio or timers.
  function installGodAccents() {
    const fx=global.MarditaCombatFX;
    if(!fx||typeof fx.godLayer!=='function'||fx.godLayer.guxAccents)return;
    const original=fx.godLayer;
    const accents={24:['#e8c99a','petal'],104:['#ffe9a2','corona'],105:['#fff0c8','star'],106:['#ffbd73','forge'],
      107:['#b9fff4','compass'],108:['#ff717c','slash'],113:['#b697f9','eclipse'],114:['#b3c3ff','rune'],
      115:['#ffdfaa','chain'],116:['#cdf5ff','tear'],117:['#c1dfff','storm'],118:['#ffda88','shield'],
      119:['#bbf87c','eye'],120:['#e3ac83','tracks']};
    function decorated(c,id,t) {
      const result=original.apply(this,arguments), design=accents[Number(id)];
      if(!design||!Number.isFinite(t)||t<.12||t>=.88||reduced.matches||doc.hidden)return result;
      let saved=false;
      try {
        c.save();saved=true;
        const [color,shape]=design,phase=(t-.12)/.76,fade=Math.sin(Math.PI*phase);
        c.globalAlpha*=fade*.64;c.globalCompositeOperation='lighter';c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.6;
        c.lineCap='round';c.lineJoin='round';
        const path=pts=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
        const arc=(x,y,r,a=0,b=Math.PI*2)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
        const mark=(x,y,r)=>path([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]]);
        const r=62+55*phase;
        if(shape==='petal')for(let i=0;i<5;i++){let h=i*1.257+phase;c.save();c.translate(Math.cos(h)*r,Math.sin(h)*r*.72);c.rotate(h);c.beginPath();c.ellipse(0,0,4,10,0,0,Math.PI*2);c.stroke();c.restore()}
        else if(shape==='corona')for(let i=0;i<4;i++){let h=i*Math.PI/2+phase*.4;path([[Math.cos(h)*r,Math.sin(h)*r],[Math.cos(h)*(r+23),Math.sin(h)*(r+23)]]);mark(Math.cos(h)*(r+25),Math.sin(h)*(r+25),4)}
        else if(shape==='star'){for(let i=0;i<6;i++){let h=i*Math.PI/3;mark(Math.cos(h)*r,Math.sin(h)*r,7)}}
        else if(shape==='forge'){path([[-29,30],[-12,30],[-12,41],[15,41],[15,30],[31,30],[21,40],[-21,40],[-29,30]]);for(let i=0;i<8;i++){let h=(i-3.5)*.28;path([[0,28],[Math.sin(h)*r,-Math.cos(h)*r+28]])}}
        else if(shape==='compass'){for(let i=0;i<4;i++){let h=i*Math.PI/2+phase*.6;mark(Math.cos(h)*r,Math.sin(h)*r,8)}arc(0,0,r-10,.2,2.4)}
        else if(shape==='slash'){for(let i=0;i<3;i++){let x=(i-1)*23;path([[x-r*.45,-r*.55],[x+r*.48,r*.28]])}}
        else if(shape==='eclipse'){arc(0,0,r*.8,-1.7,1.7);arc(12,0,r*.8,1.55,4.7);mark(0,-r,6)}
        else if(shape==='rune'){for(let i=0;i<5;i++){let h=i*1.256+phase*.25,x=Math.cos(h)*r,y=Math.sin(h)*r;path([[x-4,y-8],[x-4,y+8],[x+5,y],[x-4,y-8]])}}
        else if(shape==='chain'){for(let i=0;i<6;i++){let h=i*Math.PI/3+phase*.3;arc(Math.cos(h)*r,Math.sin(h)*r,8);arc(Math.cos(h)*r,Math.sin(h)*r,4)}}
        else if(shape==='tear'){for(let i=0;i<6;i++){let x=(i-2.5)*19,y=18+Math.sin(i+phase*2)*22;path([[x,y-8],[x-4,y],[x,y+5],[x+4,y],[x,y-8]])}}
        else if(shape==='storm'){for(const sign of [-1,1])path([[sign*r*.8,-r*.65],[sign*23,-25],[sign*47,-11],[sign*13,23],[0,30]])}
        else if(shape==='shield'){path([[-28,-36],[0,-45],[28,-36],[25,15],[0,34],[-25,15],[-28,-36]]);mark(0,-4,10)}
        else if(shape==='eye'){path([[-32,0],[0,-13],[32,0],[0,13],[-32,0]]);mark(0,0,7);for(let i=0;i<4;i++)arc((i-1.5)*25,34,3+phase*3)}
        else if(shape==='tracks'){for(let i=0;i<6;i++){let x=(i-2.5)*22,y=35+Math.sin(i+phase*2)*18;arc(x,y,3);arc(x-4,y-6,1.5);arc(x+4,y-6,1.5)}}
      }catch{}finally{if(saved)c.restore()}
      return result;
    }
    decorated.guxAccents=true;
    try{fx.godLayer=decorated}catch{}
  }
  global.MarditaUXMotion={install};
  // Legacy client creates the open ShadowRoot synchronously; PvE may initialize it later.
  function boot(){
    installGodAccents();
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
