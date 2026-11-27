// UI · Créditos: quem fez os modelos 3D, as fontes e o motor (a lista completa, com os
// endereços de cada modelo, está em assets/CREDITS.md).

import { el } from './dom.js';

const CREDITS = [
  { who: 'Poly by Google', lic: 'CC BY 3.0', what: 'Tobias, hamster, borboleta, ouriço, canguru, golfinho, texugo, fénix, guaxinim (ladrão), tartaruga, cabra, zebra, avestruz, emu, babuíno, antílope, arara, tamanduá, salamandra, capivara, estrela-do-mar, medusa, morsa, peixe-boi, narval, doninha, formiga, libelinha, gato-bravo, abutre e coiote' },
  { who: 'madtrollstudio', lic: 'CC BY 3.0', what: 'ovelha, camaleão, beagle, corgi, galinha, pato, melro, corvo, urso pardo e bisonte' },
  { who: 'J-Toastie', lic: 'CC BY', what: 'os familiares, a lojista e o segurança (pack CUTES) e o patinho de banho' },
  { who: 'marioba', lic: 'CC BY 3.0', what: 'preguiça' },
  { who: 'jeremy', lic: 'CC BY 3.0', what: 'escorpião e foca' },
  { who: 'sirkitree', lic: 'CC BY 3.0', what: 'baleia' },
  { who: 'Tom VanAntwerp', lic: 'CC BY 3.0', what: 'rinoceronte' },
  { who: 'Quaternius', lic: 'CC0', what: 'peixes, dinossauros, monstrinhos e muitos outros animais' },
  { who: 'Kenney', lic: 'CC0', what: 'animais cubinho (Cube Pets)' },
];

export function openCredits(ctx) {
  ctx.menus.open('📜 Créditos', el('div', {},
    el('p', {}, 'Este jogo foi feito para o Pedro e o João. Obrigado a quem partilhou os modelos 3D:'),
    el('div', { class: 'grid-items' }, CREDITS.map((c) => el('div', { class: 'item-card' },
      el('div', { class: 'name' }, c.who),
      el('div', { class: 'meta' }, c.what),
      el('div', { class: 'owned' }, c.lic)))),
    el('p', { class: 'note' }, 'CC BY = é preciso dizer quem fez o modelo · CC0 = domínio público. Modelos encontrados no Poly Pizza (poly.pizza), Quaternius (quaternius.com) e Kenney (kenney.nl). Fontes Dela Gothic One e M PLUS Rounded 1c (Google Fonts, SIL OFL). Motor 3D three.js (MIT). Lista completa em assets/CREDITS.md.')));
}
