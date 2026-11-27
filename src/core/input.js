// Teclado e rato. Guarda teclas em baixo, teclas carregadas neste frame
// e o arrasto do botão direito / roda para a câmara.

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F9']);

export class Input {
  down = new Set();
  pressed = new Set();
  mouseDX = 0;
  mouseDY = 0;
  wheel = 0;
  dragging = false;
  enabled = true;

  constructor(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (this.#typing(e)) return;
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    // Se a janela perder o foco, as teclas largadas lá fora nunca chegam: limpar tudo.
    const releaseAll = () => { this.down.clear(); this.dragging = false; };
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

    // Menu de contexto bloqueado em toda a página (não só no canvas): se abrisse,
    // engolia o keyup e o boneco ficava a andar sozinho.
    window.addEventListener('contextmenu', (e) => {
      if (!this.#typing(e)) e.preventDefault();
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button !== 2) return;
      if (e.target.closest?.('.modal, .menu-buttons, button, input')) return;
      this.dragging = true;
      e.preventDefault();
      canvas.focus();
    });
    canvas.addEventListener('mousedown', () => canvas.focus());
    window.addEventListener('mouseup', (e) => { if (e.button === 2) this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (this.dragging && !(e.buttons & 2)) this.dragging = false;   // largado fora da janela
      if (!this.dragging) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    canvas.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  #typing(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }

  isDown(...codes) { return this.enabled && codes.some((c) => this.down.has(c)); }
  wasPressed(...codes) { return this.enabled && codes.some((c) => this.pressed.has(c)); }
  /** Teclas globais (ex.: F9) funcionam mesmo com input do jogo desligado. */
  wasPressedGlobal(code) { return this.pressed.has(code); }

  consumeMouse() {
    const m = { dx: this.mouseDX, dy: this.mouseDY, wheel: this.wheel };
    this.mouseDX = this.mouseDY = this.wheel = 0;
    return m;
  }

  endFrame() { this.pressed.clear(); }
}
