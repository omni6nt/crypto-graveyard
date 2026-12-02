import { h } from './dom.js';
import { getIndex, getCase } from './cases.js';
import { startEvidenceCurl } from './page-curl-transition.js';
import { playBookTurn } from './sound.js';

const caseMarks = {
  'terra-luna':['◐','LUNA / TERRA'],
  'celsius-network':['C°','CELSIUS'],
  celsius:['C°','CELSIUS'],
  ftx:['FTX','FTX'],
  'mt-gox':['Mt.Gox','MT.GOX'],
  bitconnect:['◈','BITCONNECT'],
  onecoin:['◉','ONECOIN'],
  'three-arrows-capital':['↗','THREE ARROWS'],
  thodex:['T','THODEX'],
};
const caseLogoFiles = {
  'terra-luna':'terra-luna-pre-collapse.svg',
  'celsius-network':'celsius-network.png',
  celsius:'celsius-network.png',
  ftx:'ftx.svg',
  'mt-gox':'mt-gox.png',
  bitconnect:'bitconnect.png',
  onecoin:'onecoin.png',
  'three-arrows-capital':'three-arrows-capital.png',
  thodex:'thodex.png',
};

export function initArchive(ctx, scenes) {
  let record = null, activeId = null, selectedClaim = null;
  const bookScene = scenes.get('book');
  const books = [...bookScene.querySelectorAll('.grabfold-book')];
  const indicator = bookScene.querySelector('#book-page-indicator');
  // Single-page book on phones and portrait tablets (same query as the book rule in world.css).
  const SINGLE_PAGE_BOOK = '(max-width:639px), (orientation:portrait) and (max-width:1024px)';
  const activeBook = () => books.find((book) => book.classList.contains('grabfold-book--mobile') === window.matchMedia(SINGLE_PAGE_BOOK).matches) || books[0];
  const flow = scenes.get('evidence').querySelector('#lab-board');
  let bookFitFrame = 0;
  function fitBookContent() {
    const book = activeBook();
    if (!book) return;
    book.querySelectorAll('.grabfold-page-content').forEach((content) => {
      if (content.clientHeight < 24 || content.clientWidth < 24) return;
      const textElements = content.querySelectorAll('p,h2,ul,ol,li,a,strong,span,button,.grabfold-copy');
      textElements.forEach((el) => {
        if (!el.dataset.bookBaseFontSize) el.dataset.bookBaseFontSize = getComputedStyle(el).fontSize;
      });
      let scale = 1;
      const applyScale = () => textElements.forEach((el) => {
        const base = parseFloat(el.dataset.bookBaseFontSize);
        if (Number.isFinite(base)) el.style.fontSize = `${base * scale}px`;
        if (el.matches('li')) el.style.marginBottom = `${Math.max(.08,.34*scale)}rem`;
      });
      applyScale();
      while (scale > .70 && (content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1)) {
        scale = Math.max(.70,scale-.04);
        applyScale();
      }
      content.dataset.fitScale = scale.toFixed(2);
    });
  }
  function scheduleBookContentFit() {
    cancelAnimationFrame(bookFitFrame);
    bookFitFrame = requestAnimationFrame(() => {
      bookFitFrame = requestAnimationFrame(() => {
        bookFitFrame = 0;
        fitBookContent();
      });
    });
  }
  const bookStage = bookScene.querySelector('.archive-book-stage');
  if (window.ResizeObserver && bookStage) new ResizeObserver(scheduleBookContentFit).observe(bookStage);
  window.addEventListener('resize',scheduleBookContentFit,{passive:true});
  const logoMark = (id) => {
    const [symbol,label]=caseMarks[id] || ['✦','CASE FILE'];
    return h('span',{class:`case-logo case-logo--${id}`,'aria-label':`${label} case mark`},h('span',{class:'case-logo__symbol','aria-hidden':'true'},symbol),h('span',{class:'case-logo__word','aria-hidden':'true'},label));
  };
  const bookLogo = (id, name) => {
    const file = caseLogoFiles[id];
    return h('img',{class:`case-logo-art case-logo-art--${id}`,src:`assets/logos/${file || 'archive-seal.svg'}`,alt:`${name} logo`});
  };

  async function load() {
    const id = ctx.getState().selectedCase;
    if (!id) { record = null; activeId = null; return false; }
    if (id !== activeId || !record) { record = await getCase(id); activeId = id; }
    return true;
  }
  function description(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(item => typeof item === 'string' ? item : item?.description || item?.lesson || item?.event || '').filter(Boolean).join('\n\n');
    if (typeof value === 'object') {
      const preferred = ['description','summary','details','finding','claim','context','impact','lesson'];
      const parts = preferred.map(key => value[key]).filter(v => typeof v === 'string' && v.trim());
      return parts.length ? parts.join('\n\n') : Object.entries(value).filter(([k,v]) => !/sourceIds|claimType/.test(k) && typeof v === 'string').map(([k,v]) => `${k.replace(/([A-Z])/g,' $1')}: ${v}`).join('\n\n');
    }
    return '';
  }
  function summaryPoints(value, maxItems=3) {
    const text = description(value).replace(/\s+/g,' ').trim();
    if (!text) return [];
    let sentences = [];
    if (typeof Intl.Segmenter === 'function') {
      sentences = [...new Intl.Segmenter('en', {granularity:'sentence'}).segment(text)].map(part=>part.segment.trim());
    } else {
      sentences = (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text]).map(part=>part.trim());
    }
    // Keep whole source-backed sentences. A clipped sentence can lose its
    // attribution or caveat and turn a careful research note into nonsense.
    return sentences.filter(Boolean).slice(0,maxItems);
  }
  function shortList(value, kind) {
    if (!Array.isArray(value)) return [];
    if (kind === 'timeline') {
      const text = (item) => item.event || item.description || '';
      const incident = value.find(item=>/collapse|depeg|hack|lost.*peg|shut.*withdraw|halt.*withdraw|withdrawals?|chapter 11|failed/i.test(text(item)));
      const legalOutcome = [...value].reverse().find(item=>/sentenc|convict|verdict/i.test(text(item)))
        || [...value].reverse().find(item=>/judgment|liquidat|settlement|bankrupt/i.test(text(item)));
      const picked = [value[0],incident,legalOutcome,value[value.length-1]].filter((item,index,array)=>item && array.indexOf(item)===index);
      if (picked.length < 4) for (const item of value) { if (!picked.includes(item)) picked.push(item); if (picked.length >= 4) break; }
      return picked.slice(0,3).sort((a,b)=>value.indexOf(a)-value.indexOf(b));
    }
    return value.slice(0,3);
  }
  // Short, page-sized text written for the book (see data/cases/*.json "book").
  // Every bullet is budgeted to fit the page with no scrolling and no clipping.
  const BOOK_KEYS = { background:'background', incident:'incident', causeAnalysis:'causes', timeline:'timeline', warningSigns:'warnings', aftermath:'aftermath', lessons:'lessons' };
  function bookBlock(key) { return record?.book?.[BOOK_KEYS[key]] || null; }
  function pageContent(el, kicker, title, value, kind='copy', book=null) {
    const nodes = [h('p',{class:'grabfold-kicker'},kicker),h('h2',{class:'grabfold-page-title'},title)];
    if (book && kind === 'timeline' && Array.isArray(book.items) && book.items.length) {
      nodes.push(h('ol',{class:'grabfold-timeline'},...book.items.map(item=>h('li',{},h('strong',{},item.date),h('span',{},item.text)))));
    } else if (book && Array.isArray(book.bullets) && book.bullets.length) {
      nodes.push(h('ul',{class:'grabfold-list grabfold-summary-list'},...book.bullets.map(point=>h('li',{},point))));
    } else if (kind === 'timeline' && Array.isArray(value)) {
      nodes.push(h('ol',{class:'grabfold-timeline'},...shortList(value,'timeline').map(item=>h('li',{},h('strong',{},item.date || item.when || ''),h('span',{},description(item.event || item.description))))));
    } else if (kind === 'warnings' && Array.isArray(value)) {
      nodes.push(h('ul',{class:'grabfold-list'},...shortList(value,'warnings').map(item=>h('li',{},typeof item==='string'?item:(item.description || item.sign || item.warning || '')))));
    } else if (kind === 'lessons' && Array.isArray(value)) {
      nodes.push(h('ul',{class:'grabfold-list'},...shortList(value,'lessons').map(item=>h('li',{},typeof item==='string'?item:(item.lesson || item.description || '')))));
    } else {
      nodes.push(h('ul',{class:'grabfold-list grabfold-summary-list'},...(summaryPoints(value,2).map(point=>h('li',{},point)))));
    }
    el.replaceChildren(h('div',{class:'grabfold-page-content'},...nodes));
  }
  // Final page hand-off: the CTA carries this case's id, so the router puts
  // it in the route (#lab/<id>) and history, and the Evidence Lab opens
  // on the same case. The page-curl transition lives in page-curl-transition.js.
  function endOfRecordPage(title) {
    const caseId = activeId;
    const content = h('div',{class:'grabfold-page-content grabfold-page-content--handoff'});
    const handoff = h('div',{class:'record-handoff'});
    const cta = h('button',{
      class:'world-button world-button--primary record-handoff__cta',
      type:'button',
      'data-go':'evidence',
      'data-case':caseId,
      'aria-label':`Open the Evidence Room for ${record.name}`,
    },'Open the Evidence Room');
    // Stop the page-turn gesture from swallowing the press. Activation itself
    // is handled by the capture-phase listener on the book scene (below).
    cta.addEventListener('pointerdown',(event)=>event.stopPropagation());
    handoff.append(cta);
    content.append(
      h('p',{class:'grabfold-kicker'},'Record complete'),
      h('h2',{class:'grabfold-page-title'},title),
      h('div',{class:'grabfold-copy'},`Follow the red thread into the ${record.name} Evidence Room. Connect the evidence to trace what led to the collapse.`),
      handoff
    );
    return content;
  }
  function renderBook() {
    if (!record) { indicator.textContent='COVER'; return; }
    const pages = [
      {title:'Autopsy Report', crest:true},
      {title:'Background', key:'background'},
      {title:'Incident', key:'incident'},
      {title:'Causes of Failure', key:'causeAnalysis'},
      {title:'Timeline', key:'timeline', kind:'timeline'},
      {title:'Warning Signs', key:'warningSigns', kind:'warnings'},
      {title:'Aftermath', key:'aftermath'},
      {title:'Lessons Learned', key:'lessons', kind:'lessons'},
      {title:'Sources', key:'sources', kind:'sources'},
      {title:'End of Case Record', end:true}
    ];
    books.forEach((book) => {
      book.querySelectorAll('.cover-case-name').forEach((name) => { name.textContent=record.name.toUpperCase(); });
      book.querySelectorAll('[data-page-number]').forEach((el) => {
        const i=Number(el.dataset.pageNumber)-1, page=pages[i];
        el.classList.toggle('is-left-page', (i+1)%2===0);
        if(page.crest) {
          el.replaceChildren(h('div',{class:'grabfold-page-content grabfold-page-content--identity'},h('p',{class:'grabfold-kicker'},`AUTOPSY REPORT · ${String(record.id || activeId).toUpperCase()}`),h('div',{class:'grabfold-crest grabfold-case-logo'},bookLogo(activeId,record.name)),h('h2',{class:'grabfold-page-title'},record.name),h('ul',{class:'grabfold-list grabfold-identity-list'},...(record.book?.identity?.bullets || [record.shortDescription,record.classification]).filter(Boolean).map(point=>h('li',{},point)))));
        } else if(page.end) {
          el.replaceChildren(endOfRecordPage(page.title));
        } else if(page.kind==='sources') {
          el.replaceChildren(h('div',{class:'grabfold-page-content'},h('p',{class:'grabfold-kicker'},`AUTOPSY REPORT · PAGE ${i+1} OF 10`),h('h2',{class:'grabfold-page-title'},page.title),h('ol',{class:'grabfold-list grabfold-source-list'},...(record.sources||[]).map(src=>h('li',{},h('a',{href:src.url,target:'_blank',rel:'noopener noreferrer',title:`${src.publisher||'Source'}: ${src.title}`,'aria-label':`${src.publisher||'Source'}: ${src.title}${src.displayTitle ? `; original page title: ${src.title}` : ''}`},src.displayTitle||src.title))))));
        } else {
          pageContent(el,`AUTOPSY REPORT · PAGE ${i+1} OF 10`,page.title,record[page.key],page.kind||'copy',bookBlock(page.key));
        }
        el.append(h('span',{class:'grabfold-folio','aria-hidden':'true'},String(i+1)));
      });
      book.position = -2;
    });
    indicator.textContent = 'COVER';
    scheduleBookContentFit();
  }
  function syncIndicator() {
    const book=activeBook();
    const position = Number(book?.position ?? -2);
    if (position <= -2) { indicator.textContent = 'COVER'; return; }
    if (position === -1) { indicator.textContent = 'PAGE 1 OF 10'; return; }
    const singlePage = window.matchMedia(SINGLE_PAGE_BOOK).matches;
    if (position >= (singlePage ? 10 : 5)) { indicator.textContent='BACK COVER'; return; }
    if (singlePage && position === 9) { indicator.textContent='INSIDE BACK COVER'; return; }
    const first = singlePage ? position + 2 : position * 2 + 2;
    if (first >= 10) { indicator.textContent='PAGE 10 OF 10'; return; }
    indicator.textContent = singlePage ? `PAGE ${first} OF 10` : `PAGES ${first} AND ${first+1} OF 10`;
  }
  function turn(delta) {
    if (!record) return;
    const book=activeBook();
    const action=delta>0 ? book.next() : book.prev();
    action?.then(()=>{ syncIndicator(); scheduleBookContentFit(); });
    window.setTimeout(syncIndicator, 850);
  }
  const cleanText = (text) => String(text || '').replace(/\s+/g,' ').trim();
  const claimText = (item, kind) => cleanText(kind === 'timeline' ? (item.event || item.description) : (item.description || item.warning || item.sign));
  function investigationClaims() {
    const sourceSet = new Set((record?.sources || []).map(source => source.id));
    const collect = (items, kind) => (items || []).map((item,index) => ({
      key:kind + '-' + (index + 1), kind, index, item,
      text:claimText(item,kind),
      title:kind === 'timeline' ? cleanText(item.date || item.when || 'Undated record') : cleanText(item.title || 'Warning sign'),
      sourceIds:[...new Set(item.sourceIds || [])],
      claimType:cleanText(item.claimType || '')
    })).filter(claim => claim.text && claim.claimType && claim.sourceIds.length > 0 && claim.sourceIds.length <= 2 && claim.sourceIds.every(id => sourceSet.has(id)));
    const timeline = collect(record?.timeline,'timeline');
    const warnings = collect(record?.warningSigns,'warning');
    return [...timeline,...warnings];
  }
  const shuffle = (items) => {
    const copy=[...items];
    for (let index=copy.length-1; index>0; index--) {
      const swap=Math.floor(Math.random()*(index+1));
      [copy[index],copy[swap]]=[copy[swap],copy[index]];
    }
    return copy;
  };
  let idleTimer=0, clueButton=null, clueOutput=null, layoutCaseId=null, claimLayout=null;
  window.addEventListener('crypto-graveyard:scenechange',event=>{
    if (event.detail?.from==='evidence' && event.detail?.to!=='evidence') { claimLayout=null; layoutCaseId=null; }
  });
  // Each case gets its own source-backed clues, arranged as a branching
  // investigation instead of the same four-link chain.
  const causalEdges = {
    ftx:[['timeline-3','timeline-4'],['timeline-5','timeline-6'],['warning-3','warning-4'],['warning-1','warning-2'],['warning-1','timeline-3'],['warning-2','timeline-5'],['warning-3','timeline-6']],
    'mt-gox':[['timeline-1','timeline-2'],['timeline-2','timeline-3'],['timeline-3','timeline-4'],['warning-1','timeline-1'],['warning-2','timeline-1'],['warning-3','timeline-2'],['timeline-4','timeline-5']],
    'terra-luna':[['timeline-2','timeline-4'],['timeline-4','timeline-5'],['timeline-5','timeline-6'],['warning-2','timeline-4'],['warning-1','timeline-2'],['timeline-3','timeline-4'],['warning-3','timeline-4']],
    bitconnect:[['warning-1','timeline-2'],['warning-2','timeline-2'],['warning-3','timeline-2'],['timeline-2','timeline-3'],['warning-1','warning-2'],['timeline-2','warning-4'],['warning-4','timeline-3']],
    onecoin:[['warning-1','timeline-2'],['warning-2','timeline-2'],['timeline-1','timeline-2'],['timeline-2','timeline-4'],['timeline-1','warning-3'],['warning-4','timeline-4'],['warning-5','timeline-4']],
    'three-arrows-capital':[['warning-2','timeline-1'],['timeline-1','timeline-2'],['warning-1','timeline-5'],['timeline-2','timeline-3'],['warning-1','timeline-2'],['timeline-2','timeline-4'],['timeline-5','timeline-3']],
    'celsius-network':[['warning-2','timeline-4'],['timeline-4','timeline-5'],['warning-1','timeline-2'],['timeline-2','timeline-4'],['warning-1','warning-2'],['timeline-3','timeline-4'],['warning-5','timeline-4']],
    thodex:[['warning-1','timeline-2'],['warning-2','timeline-2'],['warning-3','timeline-2'],['timeline-3','timeline-4'],['warning-1','warning-2'],['timeline-1','timeline-2'],['timeline-2','warning-3'],['warning-4','timeline-1']],
  };
  const savedConnections = () => ctx.getState().evidenceLinks?.[activeId] || {};
  function causeEffectEdges(claims) {
    const available=new Set(claims.map(claim=>claim.key));
    return (causalEdges[activeId] || []).filter(([cause,effect])=>available.has(cause) && available.has(effect));
  }
  function setEvidenceConnections(connections) {
    ctx.updateState(state=>{
      state.evidenceLinks ||= {}; state.evidenceLinks[activeId] ||= {};
      for (const key of Object.keys(state.evidenceLinks[activeId])) delete state.evidenceLinks[activeId][key];
      connections.forEach(([cause,effect],index)=>{ state.evidenceLinks[activeId]['pair-' + index]=cause + '|' + effect; });
    });
  }

  async function renderEvidence(feedback='', animatePair=null) {
    await load(); selectedClaim=null;
    if (!record) { flow.replaceChildren(h('p',{},'Choose a grave first to begin an investigation.')); return; }
    const allClaims=investigationClaims();
    const edges=causeEffectEdges(allClaims);
    const requiredKeys=new Set(edges.flat());
    const visitOrder=layoutCaseId===activeId && claimLayout ? claimLayout : shuffle(allClaims);
    layoutCaseId=activeId; claimLayout=visitOrder;
    const cardClaims=[...allClaims.filter(claim=>requiredKeys.has(claim.key))];
    const similarity=(a,b)=>{
      if(a.title===b.title) return 1;
      const words=text=>new Set(cleanText(text).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(word=>word.length>3));
      const aa=words(a.text), bb=words(b.text);
      if(!aa.size || !bb.size) return 0;
      let overlap=0; for(const word of aa) if(bb.has(word)) overlap++;
      return overlap/Math.min(aa.size,bb.size);
    };
    const extras=visitOrder.filter(claim=>!requiredKeys.has(claim.key));
    extras.filter(claim=>cardClaims.every(item=>similarity(item,claim)<.72)).slice(0,Math.max(0,8-cardClaims.length)).forEach(claim=>cardClaims.push(claim));
    if(cardClaims.length<8) extras.filter(claim=>!cardClaims.includes(claim)).slice(0,8-cardClaims.length).forEach(claim=>cardClaims.push(claim));
    const ordered=visitOrder.filter(claim=>cardClaims.some(item=>item.key===claim.key));
    const old=savedConnections();
    const connections=Object.values(old).map(value=>String(value).split('|')).filter(pair=>pair.length===2 && edges.some(edge=>edge[0]===pair[0] && edge[1]===pair[1]));
    if (edges.length && edges.every(edge=>connections.some(pair=>pair[0]===edge[0] && pair[1]===edge[1]))) { completeEvidence(); return; }
    let pending=selectedClaim;
    const header=h('div',{class:'evidence-case-heading'},h('div',{class:'evidence-case-seal'},bookLogo(activeId,record.name)),h('div',{},h('p',{class:'evidence-case-kicker'},'THE CORONER’S EVIDENCE BOARD'),h('h2',{},record.name),h('p',{class:'evidence-case-subtitle'},'Follow the evidence. What led to what?')));
    const instruction=h('p',{class:'evidence-instruction',role:'status','aria-live':'polite'},feedback || 'Open a clue, select it, then select the clue it helps explain.');
    const progress=h('p',{class:'evidence-progress',role:'status','aria-live':'polite'},connections.length + ' of ' + edges.length + ' connections secured');
    const board=h('div',{class:'evidence-board evidence-board--single evidence-board--web','aria-label':'Branching cause and effect evidence board'},header);
    const cardsLayer=h('div',{class:'evidence-card-field'});
    cardsLayer.append(h('div',{class:'evidence-web-hub','aria-hidden':'true'},bookLogo(activeId,record.name),h('span',{},'Cause and effect')));
    const cardNodes=new Map();
    const dialog=h('dialog',{class:'evidence-card-dialog','aria-labelledby':'evidence-card-dialog-title'});
    const dialogTitle=h('h2',{id:'evidence-card-dialog-title'},'Evidence clue');
    const dialogMeta=h('p',{class:'evidence-dialog-meta'});
    const dialogText=h('p',{class:'evidence-dialog-text'});
    const dialogStatus=h('p',{class:'evidence-dialog-status','aria-live':'polite'});
    const selectButton=h('button',{type:'button',class:'world-button world-button--primary'},'Select card');
    const closeButton=h('button',{type:'button',class:'world-button world-button--ghost'},'Close');
    dialog.append(dialogTitle,dialogMeta,dialogText,dialogStatus,h('div',{class:'evidence-dialog-actions'},selectButton,closeButton));
    let activeDialogClaim=null;
    closeButton.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    selectButton.addEventListener('click',()=>{
      if (!activeDialogClaim) return;
      const claim=activeDialogClaim;
      dialog.close();
      if (!pending) {
        pending=claim.key; selectedClaim=claim.key;
        instruction.textContent='First clue selected. Choose a clue this evidence helps explain.';
        return;
      }
      if (pending===claim.key) { pending=null; selectedClaim=null; instruction.textContent='Selection cleared. Choose a clue to begin a new connection.'; return; }
      connectEvidence(pending,claim.key);
    });
    const redrawThreads=()=>{
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('class','evidence-threads evidence-threads--cause'); svg.setAttribute('aria-hidden','true');
      const bounds=board.getBoundingClientRect();
      svg.setAttribute('viewBox','0 0 ' + Math.max(1,bounds.width) + ' ' + Math.max(1,bounds.height));
      connections.forEach((pair,index)=>{
        const a=cardNodes.get(pair[0]), b=cardNodes.get(pair[1]); if(!a || !b) return;
        const ar=a.getBoundingClientRect(), br=b.getBoundingClientRect();
        const acx=ar.left+ar.width/2-bounds.left, acy=ar.top+ar.height/2-bounds.top;
        const bcx=br.left+br.width/2-bounds.left, bcy=br.top+br.height/2-bounds.top;
        const horizontal=Math.abs(bcx-acx)>=Math.abs(bcy-acy);
        const x1=horizontal?acx+Math.sign(bcx-acx)*(ar.width/2-6):acx;
        const y1=horizontal?acy:acy+Math.sign(bcy-acy)*(ar.height/2-6);
        const x2=horizontal?bcx-Math.sign(bcx-acx)*(br.width/2-6):bcx;
        const y2=horizontal?bcy:bcy-Math.sign(bcy-acy)*(br.height/2-6);
        const sag=Math.max(28,Math.min(100,Math.hypot(x2-x1,y2-y1)*.22));
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        const controlX=(x1+x2)/2+(horizontal?0:sag);
        const controlY=(y1+y2)/2+(horizontal?sag:0);
        path.setAttribute('d','M ' + x1 + ' ' + y1 + ' Q ' + controlX + ' ' + controlY + ' ' + x2 + ' ' + y2);
        path.setAttribute('class','evidence-thread' + (index===animatePair?' is-drawing':''));
        if(index===animatePair){
          const length=path.getTotalLength();
          path.style.setProperty('--thread-length',String(length));
          path.style.strokeDasharray=String(length);
          path.style.strokeDashoffset=String(length);
          requestAnimationFrame(()=>path.animate([{strokeDashoffset:length},{strokeDashoffset:0}],{duration:780,easing:'cubic-bezier(.2,.72,.2,1)',fill:'forwards'}));
        }
        svg.append(path);
      });
      board.querySelector('.evidence-threads')?.remove(); board.append(svg);
    };
    ordered.forEach((claim,index)=>{
      const linked=connections.some(pair=>pair.includes(claim.key));
      const button=h('button',{type:'button',class:'evidence-pin evidence-pin--claim evidence-pin--scatter evidence-pin--scatter-' + index + (linked?' is-linked':''),'data-claim':claim.key,'aria-label':'Open clue: ' + claim.title + '. ' + claim.text,'aria-pressed':'false'},
        h('span',{class:'evidence-pin__number'},claim.title),
        h('span',{class:'evidence-pin__text'},claim.text),
        linked ? h('span',{class:'evidence-pin__linked-note'},'Thread attached') : null);
      button.addEventListener('click',()=>{
        activeDialogClaim=claim; dialogTitle.textContent=claim.kind==='warning' ? cleanText(claim.item.title) : 'Case event';
        dialogMeta.textContent=claim.title + ' · ' + (claim.kind==='warning'?'Warning sign':'Case record');
        dialogText.textContent=claim.text; dialogStatus.textContent=pending ? 'Select this card to connect it to your first clue.' : 'Read the clue, then select it to start a connection.';
        selectButton.textContent=pending===claim.key?'Clear selection':'Select card';
        if (!dialog.open) dialog.showModal();
      });
      cardNodes.set(claim.key,button); cardsLayer.append(button);
    });
    board.append(cardsLayer);
    const hintOutput=h('p',{class:'evidence-clue-output',role:'status','aria-live':'polite'});
    const hint=h('button',{type:'button',class:'evidence-hint-button'},'Need a clue?');
    clueButton=hint; clueOutput=hintOutput;
    window.clearTimeout(idleTimer);
    idleTimer=window.setTimeout(()=>hint.classList.add('is-ringing'),90000);
    hint.addEventListener('click',()=>{
      const next=edges.find(edge=>!connections.some(pair=>pair[0]===edge[0] && pair[1]===edge[1]));
      const cause=cardClaims.find(item=>item.key===next?.[0]), effect=cardClaims.find(item=>item.key===next?.[1]);
      hintOutput.textContent=cause && effect ? 'Look for the clue about “' + (cause.kind==='warning'?cleanText(cause.item.title):cause.title) + '”. Ask what changed next and how the second clue follows from it.' : 'Read each scrap and look for a pressure that explains a later consequence.';
      hint.classList.remove('is-ringing'); window.clearTimeout(idleTimer); idleTimer=window.setTimeout(()=>hint.classList.add('is-ringing'),90000);
    });
    const controls=h('nav',{class:'archive-actions','aria-label':'Evidence Lab navigation'},h('button',{class:'world-button world-button--ghost',type:'button','data-go':'book'},'Back to Autopsy Report'),h('button',{class:'world-button world-button--ghost',type:'button','data-go':'mausoleum'},'Back to Mausoleum'));
    flow.replaceChildren(board,dialog,h('div',{class:'evidence-board__footer'},progress,instruction),h('div',{class:'evidence-lab-controls'},hint,hintOutput),controls);
    requestAnimationFrame(redrawThreads);
    if(window.ResizeObserver) new ResizeObserver(redrawThreads).observe(board);
    window.addEventListener('resize',redrawThreads,{passive:true});
    board.addEventListener('keydown',event=>{if(event.key==='Escape' && pending){pending=null;selectedClaim=null;instruction.textContent='Selection cleared.';}});
  }

  function connectEvidence(firstKey, secondKey) {
    const pair=[firstKey,secondKey];
    const edges=causeEffectEdges(investigationClaims());
    const exact=edges.find(([cause,effect])=>cause===pair[0] && effect===pair[1]);
    if (!exact) {
      selectedClaim=null;
      const reverse=edges.find(([cause,effect])=>cause===pair[1] && effect===pair[0]);
      const note=reverse ? 'These clues are connected, but reverse the direction. Ask which event is the cause and which is the result.' : 'These two scraps do not form one of the supported cause and effect links. Keep the first clue in mind and try another card.';
      renderEvidence(note); return;
    }
    const current=Object.values(savedConnections()).map(value=>String(value).split('|')).filter(value=>value.length===2 && edges.some(edge=>edge[0]===value[0] && edge[1]===value[1]));
    if(!current.some(value=>value[0]===exact[0] && value[1]===exact[1])) current.push(exact);
    setEvidenceConnections(current); selectedClaim=null;
    ctx.playEffect('select');
    const nextCount=current.length;
    if(nextCount===edges.length) { completeEvidence(); return; }
    renderEvidence('Correct connection. The thread holds. Follow another branch of the case.',nextCount-1);
  }

  function completeEvidence() {
    if (ctx.isBusy()) { window.setTimeout(completeEvidence,120); return; }
    ctx.updateState(state=>{ if(!state.completed.includes(activeId)) state.completed.push(activeId); });
    ctx.go('case-closed',{id:activeId}, {transition:'dusk'});
  }

  // V2 hand-off: curl the real book scene away to reveal the same case's
  // Evidence Room. Caught in the capture phase on the book scene, before the
  // grab-fold book's own capture-phase click guard: after a swipe or drag turn
  // that guard can still hold a stale "dragged" flag (cleared only by the
  // book's pointerdown, which the CTA stops) and would swallow the first press.
  // page-curl-transition.js guards duplicates, busy state and reduced motion,
  // and always ends in the Evidence Room unless the visitor navigates away.
  bookScene.addEventListener('click',(event)=>{
    const cta=event.target instanceof Element ? event.target.closest('.record-handoff__cta') : null;
    if (!cta || !bookScene.contains(cta)) return;
    event.preventDefault();
    event.stopPropagation();
    const caseId=cta.dataset.case || activeId;
    if (!caseId) return;
    startEvidenceCurl({ctx,bookScene,button:cta,caseId})
      .catch((error)=>console.error('[page-curl] unexpected error',error));
  },true);
  bookScene.querySelector('#book-prev').addEventListener('click',()=>turn(-1));
  bookScene.querySelector('#book-next').addEventListener('click',()=>turn(1));
  books.forEach((book) => {
    book.querySelector('.book-open').addEventListener('pointerdown',(event)=>event.stopPropagation());
    book.querySelector('.book-open').addEventListener('click',(event)=>{ event.preventDefault(); event.stopPropagation(); book.turnTo(-1).then(syncIndicator); });
    book.addEventListener('change',()=>{ if(book===activeBook()) syncIndicator(); });
    // Grabfold emits turnstart for both button turns and touch/mouse gestures.
    // Start the cue with the physical page movement, not after the turn ends.
    book.addEventListener('turnstart',()=>{
      if (book === activeBook()) {
        const turnDuration = Number(book.getAttribute('duration')) || 760;
        playBookTurn(turnDuration);
      }
    });
    book.addEventListener('turn',()=>{ if(book===activeBook()) { syncIndicator(); scheduleBookContentFit(); } });
  });
  window.addEventListener('resize',syncIndicator,{passive:true});
  return {
    book: { async prepare(){ await load(); renderBook(); } },
  };
}
