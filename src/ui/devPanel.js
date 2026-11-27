// UI · modo de teste escondido (tecla F9).

import { CONFIG } from '../config/index.js';
import { el, uiRoot } from './dom.js';
import { bus } from '../core/events.js';

export class DevPanel {
  constructor(ctx, actions) {
    this.ctx = ctx;
    const b = (label, fn) => el('button', { class: 'btn secondary small', onclick: fn }, label);
    this.root = el('div', { class: 'dev-panel hidden' },
      el('h4', {}, '🛠️ Modo de teste (F9)'),
      el('div', { class: 'row' },
        b('+1 000 💰', () => { ctx.profile.coins += 1000; }),
        b('+100 000 💰', () => { ctx.profile.coins += 100000; })),
      el('div', { class: 'row' },
        b('+10 ⚡', () => { ctx.profile.speed += 10; }),
        b('+100 ⚡', () => { ctx.profile.speed += 100; })),
      el('div', { class: 'row' },
        b('🐣 Chocar já', () => ctx.hatchery.hatchAllNow()),
        b('🔄 Reset ovos', () => ctx.nests.resetAll())),
      b('⏰ Simular 1 h fora', () => actions.simulateOffline(3600)),
      el('div', {}, 'Ir para:'),
      el('div', { class: 'row' },
        b('🏠', () => actions.teleportHome()),
        CONFIG.zones.map((z, i) => b(`${i + 1}`, () => actions.teleportZone(i)))),
      el('div', {}, 'Eventos:'),
      el('div', { class: 'row', style: { flexWrap: 'wrap' } },
        Object.entries(CONFIG.events.types).map(([id, e]) => b(e.icon, () => actions.startEvent(id)))),
      el('div', { class: 'row' },
        b('🦝 Ladrão', () => actions.spawnThief()),
        b('✨ Pronto p/ rebirth', () => actions.rebirthReady())),
    );
    uiRoot().append(this.root);
  }

  toggle() {
    this.root.classList.toggle('hidden');
    bus.emit('toast', { text: this.root.classList.contains('hidden') ? 'Modo de teste desligado' : 'Modo de teste 🛠️' });
  }
}
