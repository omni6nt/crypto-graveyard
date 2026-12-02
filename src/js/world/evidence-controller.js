import { evidenceCases } from './evidence-data.js';
import { mountEvidence, verdictView } from './evidence-room.js';
import { playEvidenceCue } from './sound.js';

/** Connect the approved Evidence Room to the shared world router and storage. */
export function initEvidenceController(ctx, scenes) {
  const scene = scenes.get('evidence');
  const root = scene?.querySelector('#lab-board');
  const verdictScene = scenes.get('case-closed');
  let dispose = null;
  let activeId = null;
  let completing = false;

  function completeCase(record, id, links = []) {
    if (completing || id !== activeId || !record || record.id !== id) return;
    const required = record.edges || [];
    const saved = new Set(links);
    const pairKey = (edge) => [edge.a, edge.b].sort().join('|');
    if (!required.length || !required.every((edge) => saved.has(pairKey(edge)))) return;

    completing = true;
    ctx.updateState((state) => {
      state.completed ||= [];
      if (!state.completed.includes(id)) state.completed.push(id);
    });
    ctx.go('case-closed', { id }, { transition: 'dusk' });
  }

  return {
    evidence: {
      async prepare(params = {}) {
      dispose?.();
      dispose = null;
      completing = false;
      activeId = params.id || ctx.getState().selectedCase;
      if (!root || !activeId || !evidenceCases[activeId]) {
        root?.replaceChildren(Object.assign(document.createElement('p'), {
          textContent: 'Choose a case from the Mausoleum before entering the Evidence Room.'
        }));
        return;
      }
      ctx.updateState((state) => { state.selectedCase = activeId; });
      // Connections are temporary puzzle state. Reading and completed-case
      // progress stay persistent, while every fresh visit starts clean.
      ctx.updateState((state) => { if (state.evidenceRoom) delete state.evidenceRoom[activeId]; });
      const id = activeId;
      dispose = mountEvidence(root, id, {
        saved: [],
        save: () => {},
        complete: (record, links) => completeCase(record, id, links),
        // 'connect' | 'snap' | 'clue' — silent while sound is off.
        sound: (kind) => playEvidenceCue(kind),
        back: () => ctx.go('book', { id }, { transition: 'fog' })
      });
    },
      leave() {
        dispose?.();
        dispose = null;
      }
    },
    caseClosed: {
      prepare(params = {}) {
        const id = params.id || ctx.getState().selectedCase;
        const record = evidenceCases[id];
        if (!record) {
          verdictScene?.replaceChildren(Object.assign(document.createElement('div'), {
            className: 'er-paper',
            textContent: 'Choose a case from the Mausoleum before viewing its verdict.'
          }));
          return;
        }
        ctx.updateState((state) => { state.selectedCase = id; });
        verdictView(verdictScene, record, () => ctx.go('mausoleum', {}, { transition: 'fog' }));
      }
    }
  };
}
