// UI · área com scroll que se percebe (DT-38): barra grossa ao estilo do jogo (CSS), botão
// "Ver mais ⬇" enquanto houver mais para baixo, e a última fila cortada a meio de propósito,
// para se notar que continua.

import { el } from './dom.js';

const ROWS = '.item-card, .book-card, .mission, .setting, .rb-item, .rb-req';
const END_MARGIN = 8;          // px de folga para considerar que chegou ao fim
const MAX_CUT = 0.15;          // no máximo encolhe a janela 15% (mais do que isso obrigava a descer mais)

/** Quanto cada tecla desce (fração da altura visível). */
const KEYS = { ArrowDown: 0.2, ArrowUp: -0.2, PageDown: 0.8, PageUp: -0.8, Home: -Infinity, End: Infinity };

/**
 * Mete `content` numa área com scroll. Devolve { root, area, start(scrollTop), stop() }:
 * chamar start() depois de estar no ecrã e stop() ao fechar.
 */
export function scrollArea(content, { cutRow = true } = {}) {
  const area = el('div', { class: 'scroll-area' }, content);
  const more = el('button', {
    class: 'btn see-more hidden', tabindex: '-1',
    onclick: () => move(0.8),
  }, 'Ver mais ⬇');
  const root = el('div', { class: 'scroll-wrap' }, area, more);

  const move = (k) => area.scrollTo({ top: Math.min(area.scrollHeight, Math.max(0, area.scrollTop + area.clientHeight * k)), behavior: 'smooth' });
  // Teclado: funciona mesmo que o foco esteja num botão
  const onKey = (e) => { if (e.code in KEYS) { e.preventDefault(); move(KEYS[e.code]); } };

  const refresh = () => {
    const left = area.scrollHeight - area.clientHeight - area.scrollTop;
    more.classList.toggle('hidden', left <= END_MARGIN);
  };

  /** Encolhe a área até ao meio da última fila visível, se houver mais para baixo. */
  const cut = () => {
    area.style.maxHeight = '';
    const h = area.clientHeight;
    if (!cutRow || area.scrollHeight - h <= END_MARGIN) return;
    let best = 0;
    for (const row of area.querySelectorAll(ROWS)) {
      const mid = row.offsetTop + row.offsetHeight / 2;
      if (mid <= h && mid > best) best = mid;
    }
    if (best > h * (1 - MAX_CUT)) area.style.maxHeight = `${Math.round(best)}px`;
  };

  const layout = () => { cut(); refresh(); };
  const watcher = new ResizeObserver(refresh);   // conteúdo que muda de altura (imagens, fontes)

  return {
    root,
    area,
    start(scrollTop = 0) {
      layout();
      area.scrollTop = scrollTop;
      refresh();
      area.addEventListener('scroll', refresh, { passive: true });
      window.addEventListener('resize', layout);
      window.addEventListener('keydown', onKey);
      watcher.observe(content);
    },
    stop() {
      window.removeEventListener('resize', layout);
      window.removeEventListener('keydown', onKey);
      watcher.disconnect();
    },
  };
}
