// UI · pequenas ajudas para criar elementos DOM.

/**
 * el('button', { class: 'btn', onclick: fn }, 'texto', filho…)
 * Atributos começados por "on" viram event listeners.
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'html') node.innerHTML = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

/**
 * Põe um texto com números que mudam sem que o elemento mude de largura: na letra dos títulos o "1" é
 * muito mais estreito do que o "0". Reserva o espaço do mesmo texto só com zeros (CSS: .steady).
 */
export function steadyText(node, text) {
  text = String(text);
  if (node.textContent === text) return;
  node.classList.add('steady');
  node.textContent = text;
  node.dataset.w = text.replace(/\d/g, '0');
}

export const uiRoot = () => document.getElementById('ui');

/** Formata moedas: 1234 -> "1 234"; 1.5M -> "1,5 M". */
export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace('.', ',')} mil M`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',')} M`;
  return n.toLocaleString('pt-PT');
}

/** Ritmos pequenos com uma casa decimal (1,5/s); grandes como fmt. */
export function fmtRate(n) {
  if (n < 10) return (Math.round(n * 10) / 10).toLocaleString('pt-PT');
  return fmt(n);
}

export function fmtTime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min`;
  return `${s} s`;
}
