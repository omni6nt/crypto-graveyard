import { h, caseNumber } from '../dom.js';
import { getIndex, getAllCases } from '../cases.js';
import { nominationFormSubmitToken } from './nomination-config.js';
import { tierFailed } from '../warm.js';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// Resolves once the grave stones just rendered are decoded, so the room is not revealed with bare placeholders. The 30 s limit is only a fail-open guard against a stalled file (1.5 s if the room's art already failed). Logos are tiny and are not waited for.
const imagesReady = (root, ms = tierFailed('mausoleum') ? 1500 : 30000) => Promise.race([Promise.all([...root.querySelectorAll('.mv-stone')].map(img => (img.decode ? img.decode().catch(() => {}) : null))), wait(ms)]);
const logos = {ftx:'ftx.svg','mt-gox':'mt-gox.png','terra-luna':'terra-luna-pre-collapse.svg',bitconnect:'bitconnect.png',onecoin:'onecoin.png','three-arrows-capital':'three-arrows-capital.png','celsius-network':'celsius-network.png',thodex:'thodex.png'};
const notes = [
  'The books were louder than the promises.',
  'A once-dominant exchange, brought low by a catastrophic failure.',
  'A moonlit algorithmic collapse with consequences across the market.',
  'A high-yield promise that concealed an unsustainable model.',
  'A vast operation whose central claims did not withstand scrutiny.',
  'A fund whose leverage turned a market shock into a systemic crisis.',
  'A lender whose liquidity model failed under pressure.',
  'A sudden disappearance that left customers searching for answers.'
];

export function initMausoleum(ctx, el) {
  if (!el) return {};
  const list=el.querySelector('#crypt-graves'), plaque=el.querySelector('#crypt-plaque'), camera=el.querySelector('.scene-camera');
  const counter=el.querySelector('#mv-counter'), dialog=el.querySelector('#mv-dialog'), form=dialog.querySelector('form'), status=dialog.querySelector('[role=status]');
  let index=[], records=new Map(), active=0, start=null, suppress=false, sending=false, clearTimer=0;
  function openCase(){ const id=index[active]?.id; if(!id||ctx.isBusy())return; ctx.updateState(s=>{s.selectedCase=id;}); ctx.playEffect('select'); ctx.go('book',{id},{transition:'grave'}); }
  function select(n){ if(!index.length)return; active=(n+index.length)%index.length;
    [...list.children].forEach((li,i)=>{let d=(i-active+index.length)%index.length; if(d>index.length/2)d-=index.length; li.dataset.offset=String(d); li.style.setProperty('--offset',d); li.style.setProperty('--distance',Math.abs(d)); const b=li.firstElementChild; b.tabIndex=d===0?0:-1; b.setAttribute('aria-current',String(d===0)); li.inert=Math.abs(d)>1; });
    const entry=index[active], record=records.get(entry.id); counter.textContent=`${active+1} / ${index.length}`;
    plaque.replaceChildren(h('p',{class:'plaque__eyebrow'},`The Coroner · ${caseNumber(active)}`),h('h2',{class:'plaque__title'},entry.name),h('p',{class:'plaque__comment'},notes[active]||'A curious case, indeed.'),h('p',{class:'plaque__line'},record?.record?.shortDescription||''),h('button',{type:'button',class:'mv-investigate',onclick:openCase},'Open Autopsy Report')); plaque.hidden=false;
  }
  function render(){list.replaceChildren(...index.map((entry,i)=>h('li',{class:'mv-plot'},h('button',{type:'button',class:'mv-grave','aria-label':entry.name,onclick:()=>{if(!suppress)select(i);}},h('img',{class:'mv-stone',src:'assets/mausoleum/grave-q92.webp',alt:'',draggable:'false'}),h('span',{class:'mv-inscription'},logos[entry.id]?h('img',{src:`assets/logos/${logos[entry.id]}`,alt:'',draggable:'false'}):null,h('span',{},entry.name))))));select(active);}
  el.querySelector('#mv-prev').onclick=()=>select(active-1); el.querySelector('#mv-next').onclick=()=>select(active+1);
  list.addEventListener('pointerdown',e=>{if(e.button!==0)return;start={x:e.clientX,y:e.clientY,id:e.pointerId};suppress=false;});
  list.addEventListener('pointerup',e=>{if(!start||start.id!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){suppress=true;select(active+(dx<0?1:-1));setTimeout(()=>suppress=false,250);}});
  list.addEventListener('pointercancel',()=>{start=null;});
  el.addEventListener('keydown',e=>{if(dialog.open||e.target.closest('input,textarea'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1));}});
  el.querySelector('#mv-nominate').onclick=()=>{status.textContent='';dialog.showModal();};
  dialog.querySelector('.mv-close').onclick=()=>dialog.close();
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending)return;
    clearTimeout(clearTimer);
    const token=nominationFormSubmitToken.trim();
    if(!/^[a-zA-Z0-9_-]+$/.test(token)){
      status.textContent='The Coroner’s mailbox is awaiting activation. No email has been sent yet.';
      return;
    }
    sending=true;
    const submit=form.querySelector('[type=submit]');
    submit.disabled=true;
    status.textContent='Sending your nomination…';
    try{
      const payload=Object.fromEntries(new FormData(form));
      payload._replyto=payload.email;
      payload._subject='Crypto Graveyard: New Corpse Nomination';
      const res=await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(token)}`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify(payload)
      });
      let result={};
      try{result=await res.json();}catch{}
      if(!res.ok||String(result.success)!=='true'){
        const detail=String(result.message||'');
        if(/activat|confirm|verify/i.test(detail)){
          status.textContent='The Coroner’s mailbox still needs activation. Please try again after confirming the FormSubmit email.';
        }else{
          status.textContent=detail?`The nomination service reported: ${detail}`:`The nomination service could not accept your nomination (HTTP ${res.status}). Please try again later.`;
        }
        return;
      }
      form.reset();
      const okMessage='Your nomination has reached the Coroner. You can expect a reply by email.';
      status.textContent=okMessage;
      clearTimeout(clearTimer);
      clearTimer=setTimeout(()=>{if(status.textContent===okMessage)status.textContent='';},6000);
    }catch{
      status.textContent='Your nomination could not be sent. Please check your connection and try again.';
    }finally{
      sending=false;
      submit.disabled=false;
    }
  });
  return {async prepare(){if(!index.length){try{index=await getIndex();render();await imagesReady(list);getAllCases().then(all=>{records=new Map(all.map(e=>[e.id,e]));select(active);}).catch(()=>{});}catch{counter.textContent='Unable to load graves. Return and try again.';}}},enter(){select(active);},async beforeLeave(params){if(!params?.id)return;el.classList.add('is-descending');await wait(720);},leave(){el.classList.remove('is-descending');if(dialog.open)dialog.close();}};
}
