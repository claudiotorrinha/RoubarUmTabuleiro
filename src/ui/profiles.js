// UI · ecrã inicial: escolher Pedro ou João (cada um com o seu progresso).

import { CONFIG } from '../config/index.js';
import { el, uiRoot } from './dom.js';
import { saves } from '../state/save.js';
import { countAnimals } from '../state/profile.js';
import { VERSION } from '../version.js';

export class ProfileScreen {
  constructor(onChoose) {
    this.onChoose = onChoose;
    this.root = el('div', { class: 'screen hidden' });
    uiRoot().append(this.root);
  }

  show() {
    this.root.innerHTML = '';
    const cards = CONFIG.profiles.map((base) => {
      const exists = saves.exists(base.id);
      const p = saves.load(base.id);
      const zone = CONFIG.zones[p.maxZone] ?? CONFIG.zones[0];
      const card = el('button', { class: 'profile-card', onclick: () => this.onChoose(base.id) },
        el('div', { class: 'band' }),
        el('div', { class: 'play' }, 'JOGAR!'),
        el('div', { class: 'face', style: { background: p.avatar.shirt } }, base.name[0]),
        el('div', { class: 'pname' }, base.name),
        el('div', { class: 'stats' },
          exists
            ? [el('div', {}, `🔁 ${p.rebirths} rebirths`), el('div', {}, `🗺️ ${zone.icon} ${zone.short}`), el('div', {}, `🐾 ${countAnimals(p)} ${countAnimals(p) === 1 ? 'animal' : 'animais'}`)]
            : el('div', {}, '✨ Novo jogo!')));
      card.style.setProperty('--card-color', p.avatar.shirt);
      return card;
    });
    this.root.append(
      el('h1', {}, 'Roubar um', el('br'), 'Tabuleiro!'),
      el('p', { class: 'subtitle' }, 'Quem vai jogar?'),
      el('div', { class: 'profile-row' }, cards),
      el('div', { class: 'version-tag' }, `v${VERSION}`),
    );
    this.root.classList.remove('hidden');
  }

  hide() { this.root.classList.add('hidden'); }
}
