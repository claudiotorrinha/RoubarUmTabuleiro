// Ferramenta de afinação (DT-21): procura parâmetros da piscina que dão o ritmo pretendido.
// Uso: node --experimental-default-type=module tools/balance/tune-economy.mjs [candidatos] [runs]
// Escreve o melhor resultado em tools/balance/best-economy.json (para copiar para o CONFIG).

import { readFileSync, writeFileSync } from 'node:fs';
import { CONFIG as BASE } from '../../src/config/index.js';
import { makeSim } from './economy-model.mjs';

const table = JSON.parse(readFileSync(new URL('./escape-table.json', import.meta.url)));
// Metas: quando se atinge a velocidade recomendada de cada zona (segundos de jogo)
// (o fim do jogo deve chegar entre as 4 e as 6 h — pedido do pai dos jogadores)
export const TARGETS = [0, 10 * 60, 22 * 60, 42 * 60, 1.2 * 3600, 2 * 3600, 3.2 * 3600, 5 * 3600];

const N = Number(process.argv[2] ?? 200), RUNS = Number(process.argv[3] ?? 4);
const logU = (a, b) => Math.exp(Math.log(a) + Math.random() * (Math.log(b) - Math.log(a)));
const U = (a, b) => a + Math.random() * (b - a);

// Estrutura fixa (pensada à mão) — a procura só afina preços, ganho base e rendimento por zona.
const LEVEL_BONUS = 0.3;                                           // cada nível da piscina: +30% (×4 no máximo)
const EQUIP_MULTS = [1.1, 1.1, 1.15, 1.15, 1.2, 1.2, 1.25, 1.3];   // equipamento: ≈ ×2,9 tudo junto

function build(p) {
  const C = structuredClone({ ...BASE, daily: { ...BASE.daily, missions: BASE.daily.missions.map(({ text, ...m }) => m) } });
  Object.assign(C.pool, { gainPerSecond: p.gain, gainPerSpeed: 0 });
  Object.assign(C.pool.levels, { levelBonus: LEVEL_BONUS, priceBase: Math.round(p.priceBase), priceGrowth: +p.priceGrowth.toFixed(3) });
  C.pool.shop = BASE.pool.shop.map((it, i) => ({ ...it, mult: EQUIP_MULTS[i], price: Math.round(p.equipPrice * Math.pow(p.equipGrowth, i)) }));
  C.zones = BASE.zones.map((z, i) => ({ ...z, incomeMult: +Math.pow(p.incomeGrowth, i).toFixed(1) }));
  return C;
}

function score(p, runs = RUNS) {
  const sim = makeSim(build(p), table);
  const res = Array.from({ length: runs }, () => sim({ hours: 8 }));
  const med = (arr) => { const v = arr.map((x) => x ?? 1e9).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  let err = 0; const times = [];
  for (let z = 1; z < TARGETS.length; z++) {
    const t = med(res.map((m) => m.zoneSpeed[z]));
    times.push(t);
    err += Math.log(Math.max(t, 1) / TARGETS[z]) ** 2;
  }
  // Nada de velocidades absurdas no fim (8 h)
  const fin = med(res.map((m) => m.final.speed));
  if (fin > 1500) err += 2 * Math.log(fin / 1500) ** 2;
  // As moedas têm de importar: compras espalhadas pelo jogo (não tudo no início)
  const at = (k, list) => med(res.map((m) => m[list][k - 1] ?? 12 * 3600));   // nunca comprou = muito tarde
  const buys = { lvl5: at(5, 'levelAt'), lvl10: at(10, 'levelAt'), eq4: at(4, 'equipAt'), eq8: at(8, 'equipAt') };
  const BUY_T = { lvl5: 1.2 * 3600, lvl10: 4.5 * 3600, eq4: 50 * 60, eq8: 4.5 * 3600 };
  for (const k of Object.keys(BUY_T)) err += 0.5 * Math.min(4, Math.log(Math.max(buys[k], 60) / BUY_T[k]) ** 2);
  return { err, times, fin, buys };
}

let best = null;
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const p = {
    gain: logU(0.01, 0.12), priceBase: logU(60, 3000), priceGrowth: U(1.8, 4),
    equipPrice: logU(40, 3000), equipGrowth: U(2, 5.5), incomeGrowth: U(1.8, 2.4),
  };
  const s = score(p);
  if (!best || s.err < best.s.err) { best = { p, s }; console.log(`#${i} erro ${s.err.toFixed(3)} · ${s.times.map((t) => (t / 60).toFixed(0)).join('/')} min · fim ⚡${s.fin} · compras ${Object.values(s.buys).map((t) => (t / 60).toFixed(0)).join('/')} min`); }
}
// Refinar à volta do melhor
for (let i = 0; i < N; i++) {
  const q = Object.fromEntries(Object.entries(best.p).map(([k, v]) => [k, v * Math.exp((Math.random() - 0.5) * 0.3)]));
  q.incomeGrowth = Math.min(2.4, Math.max(1.8, q.incomeGrowth));
  const s = score(q);
  if (s.err < best.s.err) { best = { p: q, s }; console.log(`refino ${i} erro ${s.err.toFixed(3)} · ${s.times.map((t) => (t / 60).toFixed(0)).join('/')} min · fim ⚡${s.fin}`); }
}
const final = score(best.p, 15);
console.log(`\nMelhor (verificado com 15 simulações): erro ${final.err.toFixed(3)}`);
console.log('Zona 2..8 atingida aos:', final.times.map((t) => (t < 3600 ? `${(t / 60).toFixed(0)} min` : `${(t / 3600).toFixed(1)} h`)).join(' · '), `· fim ⚡${final.fin}`);
console.log('Compras (piscina nível 5 / nível 10 / 4.º equip / 8.º equip):', Object.values(final.buys).map((t) => (t < 3600 ? `${(t / 60).toFixed(0)} min` : `${(t / 3600).toFixed(1)} h`)).join(' · '));
const C = build(best.p);
const out = { params: best.p, incomeMult: C.zones.map((z) => z.incomeMult), pool: { gainPerSecond: C.pool.gainPerSecond, gainPerSpeed: C.pool.gainPerSpeed, levels: C.pool.levels, shop: C.pool.shop } };
writeFileSync(new URL('./best-economy.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s) → tools/balance/best-economy.json`);
