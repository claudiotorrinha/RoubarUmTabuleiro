// Ciclo de jogo único com dt limitado (ver DT-06).

export class Loop {
  #raf = 0;
  #last = 0;
  #running = false;

  /** @param {(dt:number, time:number) => void} update */
  constructor(update, maxDt = 0.05) {
    this.update = update;
    this.maxDt = maxDt;
    this.time = 0;
  }

  start() {
    if (this.#running) return;
    this.#running = true;
    this.#last = performance.now();
    const tick = (now) => {
      if (!this.#running) return;
      const dt = Math.min((now - this.#last) / 1000, this.maxDt);
      this.#last = now;
      this.time += dt;
      this.update(dt, this.time);
      this.#raf = requestAnimationFrame(tick);
    };
    this.#raf = requestAnimationFrame(tick);
  }

  stop() {
    this.#running = false;
    cancelAnimationFrame(this.#raf);
  }
}
