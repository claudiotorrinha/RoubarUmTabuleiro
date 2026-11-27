// Ferramenta de afinação (DT-21): curva da velocidade de um jogador simulado ao longo do tempo.
// Uso: node --experimental-default-type=module tools/balance/speed-curve.mjs [overrides.json] [runs]
import { readFileSync } from 'node:fs';
import { CONFIG as BASE } from '../../src/config/index.js';
import { makeSim } from './economy-model.mjs';
const table = JSON.parse(readFileSync(new URL('./escape-table.json', import.meta.url)));
const deepMerge = (t, s) => { for (const [k, v] of Object.entries(s)) { if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object') deepMerge(t[k], v); else t[k] = v; } return t; };
const ov = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : {};
const C = deepMerge(structuredClone({ ...BASE }), ov);
if (ov.zones) C.zones = BASE.zones.map((z, i) => ({ ...z, ...ov.zones[i] }));
const sim = makeSim(C, table);
const runs = Number(process.argv[3] ?? 15);
const res = Array.from({ length: runs }, () => sim({ hours: 7 }));
const med = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rec = C.zones.map((z) => Math.max(z.minSpeed, C.game.startSpeed));
console.log('t (min) | ⚡ (mediana) | 💰/s');
for (const t of [10, 20, 30, 40, 60, 80, 100, 120, 150, 180, 210, 240, 270, 300, 360, 420]) {
  const snaps = res.map((m) => m.snapshots.find((s) => s.t === t * 60)).filter(Boolean);
  console.log(`${String(t).padStart(7)} | ${String(med(snaps.map((s) => s.speed))).padStart(10)} | ${med(snaps.map((s) => s.income))}`);
}
console.log('Rebirths (mediana, tempo):', Array.from({ length: 10 }, (_, k) => { const v = med(res.map((m) => m.rebirthAt[k] ?? 1e9)); return v < 1e9 ? `${k + 1}:${(v / 60).toFixed(0)}min` : null; }).filter(Boolean).join(' ') || 'nenhum');
console.log('Zona alcançada (mediana):', rec.map((r, z) => { const v = med(res.map((m) => m.zoneSpeed[z] ?? 1e9)); return `${z + 1}:${v < 1e9 ? (v / 60).toFixed(0) + 'min' : '—'}`; }).join(' '));
