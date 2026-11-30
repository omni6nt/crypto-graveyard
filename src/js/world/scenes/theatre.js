/**
 * theatre.js — Environment C, the Autopsy Theatre, loaded for one case.
 *
 * Stage 1 scope: the room, the cinematic case-identity reveal and the case's
 * real identity record (classification, summary, research cutoff and a count
 * of the evidence on file). The case book is built in Stage 2.
 *
 * Opening a theatre records the case as "opened" — never as "complete".
 */
import { h, caseNumber } from '../dom.js';
import { getIndex, getCase, sourceProfile } from '../cases.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function initTheatre(ctx, el) {
  if (!el) return {};
  const record = el.querySelector('#theatre-record');
  const title = el.querySelector('#theatre-title');
  const card = el.querySelector('#theatre-titlecard');
  const bookTitle = el.querySelector('#theatre-book-title');
  const bookNo = el.querySelector('#theatre-book-no');
  let currentId = null;
  let bookTimer = null;

  function setTitle(no, name) {
    title.replaceChildren(h('span', { class: 'theatre-title__no' }, `Case ${no}`), h('span', { class: 'theatre-title__name' }, name));
    card.replaceChildren(h('span', { class: 'titlecard__no' }, `Case ${no}`), h('span', { class: 'titlecard__name' }, name));
    bookTitle.textContent = name;
    bookNo.textContent = `Case ${no}`;
  }

  function renderError(message, id) {
    record.replaceChildren(
      h('p', { class: 'record__line' }, message),
      h('div', { class: 'record__actions' },
        id ? h('button', { type: 'button', class: 'world-button', onclick: () => { currentId = null; ctx.go('theatre', { id }, { transition: 'fog' }); } }, 'Try again') : null,
        h('button', { type: 'button', class: 'world-button world-button--ghost', 'data-go': 'mausoleum' }, 'Return to the Mausoleum')));
  }

  return {
    currentId: () => currentId,
    async prepare({ id }) {
      currentId = id;
      el.classList.remove('has-record');
      let index;
      try { index = await getIndex(); }
      catch { setTitle('Record', 'Record unavailable'); renderError('The case index could not be read. Check your connection and try again.', id); return; }
      const i = index.findIndex((c) => c.id === id);
      if (i < 0) {
        setTitle('Record', 'No such grave');
        renderError('There is no grave by that name in the Mausoleum.');
        return;
      }
      const no = caseNumber(i);
      setTitle(no, index[i].name);
      record.replaceChildren(h('p', { class: 'record__line' }, 'Unsealing the record…'));
      let data;
      try { data = await getCase(id); }
      catch { renderError('This case record could not be read. Its file may be missing or damaged.', id); return; }

      // Keep the established case-number/title reveal, then move directly to the book.
      // The classification summary and navigation buttons are intentionally omitted here.
      record.replaceChildren(h('p', { class: 'record__line' }, `CASE NO. ${no} / ${index[i].name.toUpperCase()}`));
      el.classList.add('has-record');
      ctx.updateState((s) => { s.selectedCase = id; if (!s.opened.includes(id)) s.opened.push(id); });
    },
    enter(params, { instant }) {
      el.classList.remove('is-revealing');
      if (bookTimer) window.clearTimeout(bookTimer);
      if (!instant) { void el.offsetWidth; el.classList.add('is-revealing'); }
      bookTimer = window.setTimeout(() => {
        if (ctx.getState().selectedCase === currentId) ctx.go('book', {}, { transition: 'fog' });
      }, instant ? 80 : 2250);
    },
    leave() { if (bookTimer) window.clearTimeout(bookTimer); bookTimer = null; el.classList.remove('is-revealing'); },
  };
}
