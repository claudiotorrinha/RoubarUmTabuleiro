// UI · Definições: som, música, ler em voz alta, dificuldade, modo calmo,
// avatar, exportar/importar e apagar progresso (carregar 3 s + confirmação).

import { CONFIG } from '../config/index.js';
import { el } from './dom.js';
import { VOLUMES } from '../core/audio.js';
import { saves } from '../state/save.js';
import { bus } from '../core/events.js';
import { openCredits } from './credits.js';
import { VERSION } from '../version.js';

const HOLD_SECONDS = 3;

export function openSettings(ctx, { onAvatar, onTutorial, onImported, onDeleted }) {
  const p = ctx.profile;
  const s = p.settings;

  const toggle = (key, label, after) => {
    const btn = el('button', { class: `toggle ${s[key] ? 'on' : ''}`, 'aria-label': label, onclick: () => {
      s[key] = !s[key];
      btn.classList.toggle('on', s[key]);
      after?.(s[key]);
      ctx.applySettings();
    } });
    return el('div', { class: 'setting' }, el('span', {}, label), btn);
  };

  /** Volume: Não / Baixo / Médio / Alto. */
  const volume = (key, label, after) => {
    const now = () => (s[key] ? s[`${key}Vol`] : 'nao');
    const seg = el('div', { class: 'seg' }, [['nao', { label: 'Não' }], ...Object.entries(VOLUMES)].map(([id, v]) =>
      el('button', { class: now() === id ? 'on' : '', 'aria-label': `${label}: ${v.label}`, onclick: (e) => {
        s[key] = id !== 'nao';
        if (s[key]) s[`${key}Vol`] = id;
        for (const b of seg.children) b.classList.toggle('on', b === e.currentTarget);
        ctx.applySettings();
        after?.();
      } }, v.label)));
    return el('div', { class: 'setting' }, el('span', {}, label), seg);
  };

  const diff = el('div', { class: 'seg' }, Object.entries(CONFIG.game.difficulty).map(([id, d]) =>
    el('button', { class: s.difficulty === id ? 'on' : '', onclick: (e) => {
      s.difficulty = id;
      for (const b of diff.children) b.classList.toggle('on', b === e.currentTarget);
    } }, d.label)));

  // Importar
  const file = el('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const imported = await saves.importFile(f, p.id);
      onImported(imported);
      bus.emit('toast', { text: 'Progresso importado! ✔', kind: 'good' });
    } catch (err) {
      console.warn(err);
      bus.emit('toast', { text: 'Esse ficheiro não serve 😕', kind: 'bad' });
    }
  } });

  // Apagar: carregar 3 s no botão e depois confirmar
  const fill = el('div', { class: 'fill' });
  const delBtn = el('button', { class: 'btn danger hold-btn' }, fill, el('span', { style: { position: 'relative' } }, '🗑️ Apagar progresso (carrega 3 s)'));
  let holdStart = 0, raf = 0;
  const stopHold = () => { cancelAnimationFrame(raf); fill.style.width = '0'; holdStart = 0; };
  const tick = () => {
    const k = (performance.now() - holdStart) / (HOLD_SECONDS * 1000);
    fill.style.width = `${Math.min(100, k * 100)}%`;
    if (k >= 1) {
      stopHold();
      ctx.menus.confirm(`Apagar TODO o progresso do ${p.name}? Não dá para desfazer!`, () => onDeleted(), { danger: true, yes: 'Apagar tudo' });
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  delBtn.addEventListener('pointerdown', () => { holdStart = performance.now(); raf = requestAnimationFrame(tick); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) delBtn.addEventListener(ev, stopHold);

  ctx.menus.open('⚙️ Definições', el('div', {},
    volume('music', '🎵 Música'),
    volume('sound', '🔊 Sons', () => ctx.audio.play('coin')),
    toggle('speech', '🗣️ Ler em voz alta', (on) => {
      if (on && !ctx.speech.say('Vou ler os avisos em voz alta.', { force: true })) {
        bus.emit('toast', { text: 'Este browser não tem voz de Portugal 😕 (no Microsoft Edge já vem)', kind: 'bad', });
      }
    }),
    el('div', { class: 'setting' }, el('span', {}, '🎯 Dificuldade'), diff),
    toggle('calm', '😌 Modo calmo (sem ladrões)'),
    el('div', { class: 'setting' }, el('span', {}, '🧑 Aspeto'), el('button', { class: 'btn blue small', onclick: () => { ctx.menus.close(); onAvatar(); } }, 'Mudar')),
    el('div', { class: 'setting' }, el('span', {}, '📜 Créditos'), el('button', { class: 'btn blue small', onclick: () => openCredits(ctx) }, 'Ver')),
    el('div', { class: 'setting' }, el('span', {}, '🎓 Tutorial'), el('button', { class: 'btn blue small', onclick: onTutorial }, 'Repetir')),
    el('div', { class: 'setting' }, el('span', {}, '💾 Cópia de segurança'),
      el('div', { class: 'row' },
        el('button', { class: 'btn secondary small', onclick: () => saves.exportProfile(p) }, '⬇️ Exportar'),
        el('button', { class: 'btn secondary small', onclick: () => file.click() }, '⬆️ Importar'), file)),
    el('div', { style: { marginTop: '1.631rem' } }, delBtn),
    el('p', { class: 'note', style: { textAlign: 'right', marginTop: '1.087rem' } }, `Roubar um Tabuleiro · versão ${VERSION}`),
  ));
}
