// UI · editor do avatar (camisola, cabelo, cor do cabelo, chapéu) com pré-visualização ao vivo.

import { CONFIG } from '../config/index.js';
import { el, uiRoot } from './dom.js';
import { scrollArea } from './scroll.js';

export class AvatarEditor {
  constructor(ctx) {
    this.ctx = ctx;
    this.root = el('div', { class: 'hidden', style: {
      position: 'absolute', left: '1.45rem', top: '50%', transform: 'translateY(-50%)', maxWidth: 'calc(100% - 2.9rem)', pointerEvents: 'auto',
    } });
    uiRoot().append(this.root);
  }

  /** Abre o editor. onDone é chamado quando carrega em "Pronto". */
  open(onDone) {
    const p = this.ctx.profile;
    const draft = { ...p.avatar };
    const apply = () => this.ctx.player.applyAvatar(draft);

    const render = () => {
      const scrollTop = this.scroll?.area.scrollTop ?? 0;   // escolher uma cor não volta ao topo
      this.scroll?.stop();
      this.root.innerHTML = '';
      const swatches = (list, key) => el('div', { class: 'swatches' }, list.map((c) =>
        el('button', { class: `swatch ${draft[key] === c ? 'on' : ''}`, style: { background: c }, title: c,
          onclick: () => { draft[key] = c; apply(); render(); } })));
      const chips = (list, key, unlocked) => el('div', { class: 'chips' }, list.map((o) => {
        const locked = !unlocked.includes(o.id);
        return el('button', { class: `chip ${draft[key] === o.id ? 'on' : ''} ${locked ? 'locked' : ''}`, disabled: locked,
          onclick: () => { draft[key] = o.id; apply(); render(); } }, locked ? `🔒 ${o.label}` : o.label);
      }));
      const options = el('div', { class: 'avatar-options' },
        el('h3', {}, '👕 Camisola'), swatches([...CONFIG.avatar.shirts, ...(p.unlocked.shirts ?? [])], 'shirt'),
        el('h3', {}, '💇 Cabelo'), chips(CONFIG.avatar.hairStyles, 'hair', p.unlocked.hair),
        CONFIG.avatar.hairStyles.some((h) => !p.unlocked.hair.includes(h.id))
          ? el('div', { class: 'lock-hint' }, '🔒 Os cortes malucos desbloqueiam-se quando o Pai te apanha e te corta o cabelo ✂️') : null,
        el('h3', {}, '🎨 Cor do cabelo'), swatches(CONFIG.avatar.hairColors, 'hairColor'),
        el('h3', {}, '👓 Óculos'), el('div', { class: 'swatches' },
          el('button', { class: `chip ${!draft.glasses ? 'on' : ''}`, onclick: () => { draft.glasses = null; apply(); render(); } }, 'Sem óculos'),
          CONFIG.avatar.glassesColors.map((c) => el('button', { class: `swatch ${draft.glasses === c ? 'on' : ''}`, style: { background: c }, title: 'Óculos',
            onclick: () => { draft.glasses = c; apply(); render(); } }))),
        el('h3', {}, '🧢 Chapéu'), chips(CONFIG.avatar.hats.filter((h) => (!h.rebirth && !h.shop) || p.unlocked.hats.includes(h.id)), 'hat', p.unlocked.hats),
        p.unlocked.trails?.length ? el('h3', {}, '✨ Rasto') : null,
        p.unlocked.trails?.length ? chips([{ id: null, label: 'Nenhum' }, ...p.unlocked.trails.map((id) => ({ id, label: CONFIG.trails[id]?.label ?? id }))], 'trail', [null, ...p.unlocked.trails]) : null);
      this.scroll = scrollArea(options, { cutRow: false });
      // O "Pronto!" fica fora do scroll: está sempre à vista
      this.root.append(el('div', { class: 'avatar-editor' },
        el('h2', {}, `Olá, ${p.name}! Escolhe o teu aspeto`),
        this.scroll.root,
        el('button', { class: 'btn good', style: { fontSize: '2.175rem' }, onclick: () => {
          p.avatar = { ...draft };
          p.avatarDone = true;
          this.close();
          onDone?.();
        } }, 'Pronto! ▶')));
      this.scroll.start(scrollTop);
    };

    apply();
    this.scroll = null;
    this.root.classList.remove('hidden');
    render();
    this.ctx.hud.show(false);      // os botões do jogo ficariam meio tapados pelo editor
    this.ctx.input.enabled = false;
    // Câmara de frente para o avatar
    const pl = this.ctx.player;
    this.ctx.camera.override = (cam) => {
      const f = pl.group.rotation.y;
      cam.position.set(pl.pos.x + Math.sin(f) * 4.2 - Math.cos(f) * 1.6, pl.pos.y + 2.1, pl.pos.z + Math.cos(f) * 4.2 + Math.sin(f) * 1.6);
      cam.lookAt(pl.pos.x - Math.cos(f) * 0.9, pl.pos.y + 1.3, pl.pos.z + Math.sin(f) * 0.9);
      pl.group.rotation.y += 0.004;
    };
  }

  close() {
    this.scroll?.stop();
    this.root.classList.add('hidden');
    this.ctx.hud.show(true);
    this.ctx.input.enabled = true;
    this.ctx.camera.override = null;
  }
}
