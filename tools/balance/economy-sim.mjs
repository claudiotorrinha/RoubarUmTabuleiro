// Ferramenta de afinação (DT-21): simulador de progressão (economia + velocidade).
// Usa o CONFIG verdadeiro do jogo e a tabela de fugas medida no jogo
// (escape-table.json, gerada com chase-test.js).
//
// Uso (na raiz do projeto):
//   node --experimental-default-type=module tools/balance/economy-sim.mjs [runs] [overrides.json]
// overrides.json (opcional) muda valores do CONFIG para experimentar.

import { readFileSync } from 'node:fs';
import { CONFIG as BASE } from '../../src/config/index.js';
import { makeSim } from './economy-model.mjs';

const table = JSON.parse(readFileSync(new URL('./escape-table.json', import.meta.url)));
export function deepMerge(t, s) {
  for (const [k, v] of Object.entries(s)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object') deepMerge(t[k], v);
    else t[k] = v;
  }
  return t;
}
const runs = Number(process.argv[2] ?? 20);
const overrides = process.argv[3] ? JSON.parse(readFileSync(process.argv[3])) : {};
const C = deepMerge(structuredClone({ ...BASE, daily: { ...BASE.daily, missions: BASE.daily.missions.map(({ text, ...m }) => m) } }), overrides);
const simulate = makeSim(C, table);
const rec = C.zones.map((z) => Math.max(z.minSpeed, C.game.startSpeed));

// ── Correr várias vezes e resumir (mediana) ──────────────────────
const fmtT = (sec) => (sec == null ? '—' : sec < 3600 ? `${Math.round(sec / 60)} min` : `${(sec / 3600).toFixed(1)} h`);
const med = (arr) => { const v = arr.filter((x) => x != null).sort((a, b) => a - b); return v.length < arr.length / 2 ? null : v[Math.floor(v.length / 2)]; };
const all = Array.from({ length: runs }, () => simulate());
console.log(`Simulações: ${runs} (mediana)`);
console.log(`1.º animal: ${med(all.map((m) => m.firstAnimal))} s`);
console.log('Zona | velocidade recomendada atingida | 1.º ovo roubado lá');
C.zones.forEach((z, i) => console.log(`${String(i + 1).padStart(4)} | ${fmtT(med(all.map((m) => m.zoneSpeed[i]))).padStart(8)} (⚡${rec[i]}) | ${fmtT(med(all.map((m) => m.zoneSteal[i])))}`));
const f = all[0].final;
console.log(`Apanhado: ${Math.round(med(all.map((m) => m.caught / m.steals)) * 100)}% dos roubos`);
console.log(`Final (1.ª simulação): ⚡${f.speed} · 💰${f.coins} · ${f.income}/s · ${f.slots} lugares · piscina nível ${f.level} · ${f.equip} equipamentos · caderneta +${Math.round(f.bonus * 100)}%`);
console.log('Evolução (1.ª simulação, de hora a hora):');
for (const sn of all[0].snapshots.filter((x) => x.t % 3600 === 0)) console.log(`  ${fmtT(sn.t).padStart(6)}: ⚡${sn.speed} · 💰${sn.coins} · ${sn.income}/s · ${sn.slots} lug · piscina ${sn.level} · equip ${sn.equip}`);
