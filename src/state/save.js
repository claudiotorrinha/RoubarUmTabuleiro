// GRAVAÇÃO · localStorage por perfil, autosave, exportar/importar, ganhos offline.

import { CONFIG } from '../config/index.js';
import { storage } from '../core/storage.js';
import { createProfile, migrate } from './profile.js';
import { totalIncome } from '../animals/income.js';

const key = (id) => `rut:profile:${id}`;

export const saves = {
  exists(id) { return storage.get(key(id)) != null; },

  load(id) {
    const data = storage.get(key(id));
    return data ? migrate(data, id) : createProfile(id);
  },

  save(profile) {
    profile.lastSeen = Date.now();
    return storage.set(key(profile.id), profile);
  },

  remove(id) { storage.remove(key(id)); },

  /** Descarrega o perfil como ficheiro .json. */
  exportProfile(profile) {
    this.save(profile);
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const date = new Date().toISOString().slice(0, 10);
    a.download = `roubar-um-tabuleiro-${profile.id}-${date}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },

  /** Lê um ficheiro .json e devolve um perfil validado para o id indicado. */
  async importFile(file, id) {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || !('coins' in data) || !Array.isArray(data.slots)) {
      throw new Error('Ficheiro inválido');
    }
    return migrate(data, id);
  },

  /**
   * Aplica ganhos offline ao perfil. Devolve um resumo para o ecrã
   * "Enquanto estiveste fora…" ou null se não houver nada a mostrar.
   */
  applyOffline(profile, now = Date.now()) {
    const elapsed = Math.max(0, (now - (profile.lastSeen || now)) / 1000);
    if (elapsed < 30) return null;
    const capped = Math.min(elapsed, CONFIG.game.offlineMaxHours * 3600);
    const coins = Math.floor(totalIncome(profile, { boosts: false }) * capped);   // boosts não contam offline
    profile.coins += coins;
    const readyEggs = profile.slots.filter((s) => s?.kind === 'egg' && s.hatchAt <= now).length;
    if (coins <= 0 && readyEggs === 0) return null;
    return { seconds: elapsed, cappedSeconds: capped, coins, readyEggs };
  },
};

export class Autosave {
  #timer = 0;
  constructor(getProfile) { this.getProfile = getProfile; }

  update(dt) {
    this.#timer += dt;
    if (this.#timer >= CONFIG.game.autosaveSeconds) {
      this.#timer = 0;
      this.now();
    }
  }

  now() {
    const p = this.getProfile();
    if (p) saves.save(p);
  }
}
