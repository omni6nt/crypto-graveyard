import { evidenceCases } from './evidence-data.js';
import { h } from './dom.js';
const assets=new URL('../../../assets/evidence-room/',import.meta.url);
const logos=new URL('../../../assets/logos/',import.meta.url);
const asset=n=>new URL(n,assets).href;
const button=(text,fn,attrs={})=>h('button',{type:'button',onclick:fn,...attrs},text);
export function verdictView(root,record,onExit){
 const portraitVerdict=new URL('../../../assets/case-closed-coroner-mobile.jpg',import.meta.url).href;
 root.replaceChildren(h('div',{class:'er-verdict'},h('picture',{class:'er-verdict-art'},h('source',{media:'(orientation: portrait) and (max-width: 1024px)',srcset:portraitVerdict}),h('img',{src:asset('verdict.png'),alt:'The Coroner holding a lantern'})),h('div',{class:'er-paper'},h('div',{class:'er-skull','aria-hidden':'true'},'━━━━ ☠ ━━━━'),h('h2',{id:'case-closed-heading','data-scene-heading':''},'CAUSE OF DEATH'),h('p',{class:'er-cause'},record.verdict),h('hr'),h('p',{class:'er-complete'},'INVESTIGATION COMPLETE')),button('Return to Mausoleum',onExit,{class:'er-exit'})));
}
export function mountEvidence(root,id,{saved=[],save=()=>{},complete=()=>{},sound=()=>{},back=()=>{}}={}){
 const record=evidenceCases[id]; if(!record){root.replaceChildren(h('p',{},'Choose a case first.'));return ()=>{};}
 let links=new Set(saved.filter(k=>record.edges.some(e=>key(e)===k))),selected=null,drag=null,zoom=1,disposed=false,messageTimer=0,hintTimer=0,idleTimer=0,wasFinishVisible=false;
 function key(e){return [e.a,e.b].sort().join('|');}
 const status=h('p',{class:'er-status',role:'status'},'Select two pins, or drag a thread between them.');
 const count=h('strong',{}); const hintText=h('p',{class:'er-hint',role:'status'});
 function announce(text,ms=4500){status.textContent=text;clearTimeout(messageTimer);if(text)messageTimer=setTimeout(()=>{if(!disposed)status.textContent='';},ms);}
 function showHint(){sound('clue');resetIdle();clearTimeout(hintTimer);const e=record.edges.find(e=>!links.has(key(e)));hintText.textContent=e?'Start with “'+record.cards.find(c=>c.id===e.a).title+'”. '+e.explanation:'All threads secured.';hintTimer=setTimeout(()=>{if(!disposed)hintText.textContent='';},12000);}
 const field=h('div',{class:'er-field'}),viewport=h('div',{class:'er-viewport',tabindex:'0','aria-label':'Scrollable evidence board'},field);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('er-threads');svg.setAttribute('aria-hidden','true');field.append(svg);
 const hub=h('div',{class:'er-hub'},h('img',{src:new URL(record.logo,logos).href,alt:record.name+' logo'}),h('strong',{},record.name));field.append(hub);
 const dialog=h('dialog',{class:'er-dialog'});const nodes=new Map();
 function inspect(c){dialog.replaceChildren(h('h2',{},c.title),h('p',{class:'er-label'},c.claimType.replaceAll('_',' ')),h('p',{},c.text),h('h3',{},'Supporting records'),...c.sources.map(s=>h('p',{},h('a',{href:s.url,target:'_blank',rel:'noopener noreferrer'},s.publisher+' — '+s.title))),button('Close',()=>dialog.close()));dialog.showModal();}
 const spots=[[4,7],[69,7],[2,38],[71,38],[5,70],[68,70]];
 const shuffledSpots=[...spots];for(let i=shuffledSpots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffledSpots[i],shuffledSpots[j]]=[shuffledSpots[j],shuffledSpots[i]];}
 const cardOrder=[];
 record.cards.forEach((c,i)=>{
  const pin=button('●',()=>{if(suppressClick){suppressClick=false;return;}choose(c.id);},{class:'er-pin','aria-label':'Connect '+c.title,'aria-pressed':'false','data-pin':c.id});
  const handle=button('⠿ Move',()=>{},{class:'er-handle','aria-label':'Move '+c.title});
  const card=h('article',{class:'er-card er-'+c.kind},handle,pin,h('small',{},'EVIDENCE '+String(i+1).padStart(2,'0')+' · '+c.kind),h('h3',{},c.title),h('p',{},c.preview),button('Inspect',()=>inspect(c),{class:'er-inspect'}));
  card.style.left=shuffledSpots[i][0]+'%';card.style.top=shuffledSpots[i][1]+'%';field.append(card);nodes.set(c.id,{card,pin});cardOrder.push({card,pin});
  handle.addEventListener('pointerdown',e=>start(e,'move',c.id));pin.addEventListener('pointerdown',e=>start(e,'thread',c.id));
 });
 for(let i=cardOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cardOrder[i],cardOrder[j]]=[cardOrder[j],cardOrder[i]];}
 cardOrder.forEach(({card})=>field.append(card));
 let suppressClick=false, movedCards=false;
 const scrollNote=h('p',{class:'er-scroll-note'},'');
 const compact=()=>window.matchMedia("(max-width:767px)").matches;
 // Tablet/desktop fit: no internal scrollbar when the six cards fit. Tries the 2-column board first (large logo hub
 // between columns), then 3 columns x 2 rows with a thin logo strip between the rows. Phones use the CSS stack.
 const STRIP=40;
 function resetFit(){field.style.height='';field.classList.remove('er-tight','er-strip','er-nostrip');viewport.style.overflowY='';scrollNote.hidden=false;hub.style.cssText='';for(const n of nodes.values())n.card.style.width='';}
 // cols 2: large hub between columns. cols 3 + strip: logo strip between the rows. cols 3 without strip: logo hidden
 // (the heading already names the case); used only when feedback or hint text takes extra height above the board.
 function measure(cols,strip=true){
  const cards=cardOrder.map(n=>n.card),useStrip=cols===3&&strip;
  field.classList.toggle('er-strip',useStrip);field.classList.toggle('er-nostrip',cols===3&&!strip);
  hub.style.cssText=useStrip?`height:${STRIP}px`:cols===3?'display:none':'';
  cards.forEach(c=>{c.style.width=cols===3?'31.6%':'';});
  // Label-in-band mode is kept only if every label really fits on one line (measured, not assumed).
  field.classList.toggle('er-tight',cols===3);
  if(cols===3&&cards.some(c=>{const s=c.querySelector('small');return s.scrollWidth>s.clientWidth+1;}))field.classList.remove('er-tight');
  const items=[];for(let i=0;i<cards.length;i+=cols)items.push(Math.max(...cards.slice(i,i+cols).map(c=>c.offsetHeight)));
  if(useStrip)items.splice(1,0,STRIP);
  const gap=cols===3?6:12;return {cols,useStrip,cards,items,gap,needed:items.reduce((a,b)=>a+b,0)+gap*(items.length+1)};
 }
 function fitBoard(){
  if(compact()){resetFit();scrollNote.textContent='Connect the evidence to trace what led to the collapse.';return;}
  if(movedCards || zoom!==1){viewport.style.overflowY='';scrollNote.hidden=false;scrollNote.textContent='Scroll or zoom the board to reach every clue.';return;}
  scrollNote.hidden=true;viewport.style.overflowY='hidden';
  const vh=viewport.clientHeight,tries=[()=>measure(2),()=>measure(3,true),()=>measure(3,false)];
  let m=null,pick=0;
  for(let i=0;i<tries.length;i++){const t=tries[i]();if(t.needed<=vh){m=t;pick=i;break;}if(!m||t.needed<m.needed){m=t;pick=i;}}
  if(m.needed>vh)m=tries[pick]();
  const fits=m.needed<=vh,height=Math.max(m.needed,vh),extra=(height-m.needed)/Math.max(1,m.items.length-1);
  field.style.height=height+'px';
  const lefts=m.cols===3?['0.8%','34.2%','67.6%']:['2%','68%'];
  let y=m.gap,item=0;
  const step=hh=>{y+=hh+m.gap+extra;};
  for(let r=0;r<(m.cols===3?2:3);r++){
   if(m.useStrip&&r===1){hub.style.left='34%';hub.style.width='32%';hub.style.top=y+'px';hub.style.height=STRIP+'px';step(m.items[item++]);}
   const rh=m.items[item++];
   for(let col=0;col<m.cols;col++){const c=m.cards[r*m.cols+col];c.style.left=lefts[col];c.style.top=y+'px';}
   step(rh);
  }
  viewport.style.overflowY=fits?'hidden':'';scrollNote.hidden=fits;
  scrollNote.textContent=fits?'All six clues are on the board.':'Scroll the board to reach every clue.';
 }
 function adapt(){if(compact()&&zoom!==1){zoom=1;field.style.zoom=1;}fitBoard();redraw();}
 function start(e,type,id){if(e.button!==0)return; suppressClick=false;if(compact())return; const card=nodes.get(id).card;drag={type,id,x:e.clientX,y:e.clientY,left:card.offsetLeft,top:card.offsetTop,moved:false,target:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);}
 function point(id){const r=nodes.get(id).pin.getBoundingClientRect(),f=field.getBoundingClientRect();return [(r.left+r.width/2-f.left)/zoom,(r.top+r.height/2-f.top)/zoom];}
 function line(a,b,cls=''){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',`M${a[0]} ${a[1]} Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+12} ${b[0]} ${b[1]}`);if(cls)p.setAttribute('class',cls);svg.append(p);}
 function redraw(cursor){svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${field.clientWidth} ${field.clientHeight}`);for(const e of record.edges)if(links.has(key(e)))line(point(e.a),point(e.b));if(cursor&&drag)line(point(drag.id),cursor,'er-live');}
 function move(e){if(!drag)return;const dx=(e.clientX-drag.x)/zoom,dy=(e.clientY-drag.y)/zoom;if(Math.hypot(dx,dy)>5)drag.moved=true;if(!drag.moved)return;const card=nodes.get(drag.id).card;if(drag.type==='move'){movedCards=true;card.style.left=Math.max(0,Math.min(field.clientWidth-card.offsetWidth,drag.left+dx))+'px';card.style.top=Math.max(0,Math.min(field.clientHeight-card.offsetHeight,drag.top+dy))+'px';redraw();}else{const r=field.getBoundingClientRect();redraw([(e.clientX-r.left)/zoom,(e.clientY-r.top)/zoom]);}}
 function end(e){if(!drag)return;const d=drag;drag=null;if(d.moved){suppressClick=true;setTimeout(()=>suppressClick=false,350);if(d.type==='thread'&&e.type!=='pointercancel'){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pin]')?.dataset.pin;if(target&&target!==d.id){selected=d.id;choose(target);}else announce('Thread released. Try another pin.');}}redraw();}
 field.addEventListener('pointermove',move);field.addEventListener('pointerup',end);field.addEventListener('pointercancel',end);
 function update(){count.textContent=`${links.size} / ${record.edges.length} connections`;for(const [id,n] of nodes){n.pin.setAttribute('aria-pressed',String(selected===id));n.card.classList.toggle('er-selected',selected===id);}const ready=links.size===record.edges.length;finish.hidden=!ready;if(ready&&!wasFinishVisible){finish.classList.remove('is-revealed');void finish.offsetWidth;finish.classList.add('is-revealed');}wasFinishVisible=ready;redraw();}
 function choose(id){clearTimeout(hintTimer);hintText.textContent='';if(selected===id){selected=null;announce('Selection cleared.');}else if(!selected){selected=id;announce('Choose a related evidence pin.');}else{const e=record.edges.find(e=>key(e)===[selected,id].sort().join('|'));selected=null;if(!e){sound('snap');announce('Thread snapped. This is not a required relationship.');field.classList.remove('er-error');void field.offsetWidth;field.classList.add('er-error');}else if(links.has(key(e))){announce('This thread is already secured.');}else{links.add(key(e));save([...links]);sound('connect');announce(e.explanation,6000);}}update();}
 const finish=button('Reveal Cause of Death',()=>complete(record,[...links]),{class:'er-finish'});
 const clue=button('Clue',showHint,{class:'er-clue'});
 function resetIdle(){clearTimeout(idleTimer);clue.classList.remove('is-nudging');if(disposed||links.size>=record.edges.length)return;schedule(12000);}
 function schedule(ms){idleTimer=setTimeout(()=>{if(disposed||links.size>=record.edges.length)return;clue.classList.remove('is-nudging');void clue.offsetWidth;clue.classList.add('is-nudging');schedule(20000);},ms);}

 const controls=h('div',{class:'er-controls'},count,clue,button('Reset',()=>{links.clear();selected=null;announce('Investigation reset.');hintText.textContent='';clearTimeout(hintTimer);update();}),button('−',()=>scale(-.15),{'aria-label':'Zoom out',class:'er-zoom'}),button('+',()=>scale(.15),{'aria-label':'Zoom in',class:'er-zoom'}),finish,button('Back to Autopsy Report',back));
 const activityAbort=new AbortController();
 ['pointerdown','keydown','touchstart'].forEach(type=>root.addEventListener(type,resetIdle,{passive:true,signal:activityAbort.signal}));resetIdle();
 function scale(delta){if(compact())return;zoom=Math.max(.65,Math.min(1.6,zoom+delta));field.style.zoom=zoom;redraw();}
 // CSS zoom changes layout and coordinate mapping together; native scrolling pans the board.
 let pinch=null;viewport.addEventListener('touchstart',e=>{if(!compact()&&e.touches.length===2)pinch=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);},{passive:true});viewport.addEventListener('touchmove',e=>{if(!compact()&&e.touches.length===2&&pinch){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);scale((d-pinch)/250);pinch=d;}},{passive:false});viewport.addEventListener('touchend',()=>pinch=null);
 root.replaceChildren(h('div',{class:'er-room'},h('h2',{},'EVIDENCE ROOM · '+record.name),h('div',{class:'er-feedback'},status,hintText),scrollNote,viewport,controls,dialog));
 const observer=new ResizeObserver(()=>{if(!disposed)adapt();});observer.observe(field);observer.observe(viewport);document.fonts.ready.then(()=>{if(!disposed)adapt();});update();requestAnimationFrame(()=>{if(!disposed)redraw();});return ()=>{disposed=true;activityAbort.abort();clearTimeout(messageTimer);clearTimeout(hintTimer);clearTimeout(idleTimer);observer.disconnect();if(dialog.open)dialog.close();};
}
