// Ferramenta de afinação (DT-21): testes de fuga com o motor verdadeiro do jogo.
// Para cada zona / tamanho de ovo / velocidade do jogador: rouba um ovo e foge
// a correr para a base pelo corredor (com colisões, guardiões e obstáculos reais).
//
// Uso (consola do browser, com o jogo aberto e um perfil escolhido):
//   const t = await import('/tools/balance/chase-test.js');
//   await t.runChaseTests(game, { zones: [0, 1], factors: [0.75, 1, 1.3] });
// Não grava nada (o perfil é reposto no fim).

const DT = 1 / 30;

function rarityEgg(zone, rarity, size) {
  return { uid: 'test' + Math.random().toString(36).slice(2), zone, rarity, size };
}

// ── Caminho de fuga com A* numa grelha de 1 m feita com as colisões reais ──
const CELL = 1;
const pathCache = new Map();

function buildGrid(ctx) {
  const minX = -26, maxX = 26, minZ = 12, maxZ = ctx.map.lastZ + 2;
  const w = Math.ceil((maxX - minX) / CELL), h = Math.ceil((maxZ - minZ) / CELL);
  const blocked = new Uint8Array(w * h);
  const r = 0.5;   // raio do jogador (com folga)
  for (const b of ctx.colliders.boxes) {
    if (b.enabled && !b.enabled()) continue;
    if (b.top <= 0.4 || b.bottom > 1.5) continue;
    const x0 = Math.max(0, Math.floor((b.minX - r - minX) / CELL)), x1 = Math.min(w - 1, Math.floor((b.maxX + r - minX) / CELL));
    const z0 = Math.max(0, Math.floor((b.minZ - r - minZ) / CELL)), z1 = Math.min(h - 1, Math.floor((b.maxZ + r - minZ) / CELL));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) blocked[z * w + x] = 1;
  }
  // Manchas no chão (linhas, lama, farinha…): um jogador esperto evita-as (custo extra)
  const slow = new Uint8Array(w * h);
  for (const z of ctx.zones) for (const p of z.patches ?? []) {
    const x0 = Math.max(0, Math.floor((p.x - p.hx - minX) / CELL)), x1 = Math.min(w - 1, Math.floor((p.x + p.hx - minX) / CELL));
    const z0 = Math.max(0, Math.floor((p.z - p.hz - minZ) / CELL)), z1 = Math.min(h - 1, Math.floor((p.z + p.hz - minZ) / CELL));
    for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) slow[zz * w + xx] = 1;
  }
  return { minX, minZ, w, h, blocked, slow };
}

function astar(grid, from, to, danger = null) {
  const { minX, minZ, w, h, blocked, slow } = grid;
  const cx = (x) => Math.min(w - 1, Math.max(0, Math.floor((x - minX) / CELL)));
  const cz = (z) => Math.min(h - 1, Math.max(0, Math.floor((z - minZ) / CELL)));
  const start = cz(from.z) * w + cx(from.x), goal = cz(to.z) * w + cx(to.x);
  const g = new Float32Array(w * h).fill(Infinity), came = new Int32Array(w * h).fill(-1);
  const heap = [];   // [f, idx]
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const hx = goal % w, hz = Math.floor(goal / w);
  g[start] = 0; push(0, start);
  const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (heap.length) {
    const [, i] = pop();
    if (i === goal) break;
    const x = i % w, z = Math.floor(i / w);
    for (const [dx, dz, c] of dirs) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      const j = nz * w + nx;
      if (blocked[j] && j !== goal) continue;
      if (dx && dz && (blocked[z * w + nx] || blocked[nz * w + x])) continue;   // não cortar cantos
      // Perigo: um jogador esperto afasta-se do guardião (custa mais passar perto dele)
      let extra = slow[j] ? 6 : 0;
      if (danger) { const px = minX + (nx + 0.5) * CELL, pz = minZ + (nz + 0.5) * CELL; const d = Math.hypot(px - danger.x, pz - danger.z); if (d < 12) extra = (12 - d) * 1.2; }
      const ng = g[i] + c + extra;
      if (ng < g[j]) { g[j] = ng; came[j] = i; push(ng + Math.hypot(nx - hx, nz - hz), j); }
    }
  }
  if (came[goal] < 0 && goal !== start) return null;
  const pts = [];
  for (let i = goal; i >= 0 && i !== start; i = came[i]) pts.push({ x: minX + (i % w + 0.5) * CELL, z: minZ + (Math.floor(i / w) + 0.5) * CELL });
  pts.reverse();
  return pts.filter((_, k) => k % 2 === 1 || k === pts.length - 1);   // um ponto a cada 2 m
}

/** Caminho de fuga do ninho até dentro da base (calculado uma vez por ninho). */
function escapeRoute(ctx, nest, danger) {
  const key = `${nest.id}|${danger ? danger.x.toFixed(0) + ',' + danger.z.toFixed(0) : ''}`;
  if (pathCache.has(key)) return pathCache.get(key);
  const grid = pathCache.get('grid') ?? buildGrid(ctx);
  pathCache.set('grid', grid);
  const route = astar(grid, nest.pos, { x: 0, z: 16 }, danger) ?? [{ x: 0, z: 16 }];
  pathCache.set(key, route);
  return route;
}

/** Uma fuga. Devolve { result: 'escaped'|'caught'|'timeout', seconds, margin }. */
export function chaseOnce(game, { zone, size = 'M', rarity = 'comum', speed, nest: which = 'best' }) {
  const ctx = game.ctx, pl = ctx.player, inp = ctx.input, p = ctx.profile;
  const Z = ctx.zones[zone];
  // Repor tudo
  for (const z of ctx.zones) z.guardian?.reset();
  pl.modifiers = []; pl.stun = 0; pl.slide = null; pl.state = 'play';
  pl.releaseEgg();
  p.speed = speed;
  const G = Z.guardian;
  // Guardiões num estado "calmo" no início do roubo
  if (G.mode === 'look') { G.mode = 'write'; G.modeTime = 0; G.writeFor = 99; }
  if (G.constructor.name === 'Pai') { G.cycleIndex = 0; G.reset(); }
  if (G.sleepBar != null) G.sleepBar = 30;
  // Tio: os melhores ninhos (covil) só se roubam quando ele sai para pregar partidas.
  // Cenário: ele está num canto do mato a acabar uma partida e prestes a voltar.
  if (G.constructor.name === 'Tio' && which === 'best') {
    const spot = Z.layout.toWorld(-4, -16);
    G.goPrank(spot, () => {});
    G.pos.copy(spot);
    G.mode = 'back';
  }

  const ground = Z.nests.filter((n) => n.pos.y < 0.5);
  const nest = which === 'best'
    ? ground.reduce((a, b) => (b.luck > a.luck ? b : a))
    : ground.reduce((a, b) => (b.pos.z < a.pos.z ? b : a));
  nest.away = null;
  nest.setEgg(rarityEgg(zone, rarity, size));
  pl.teleport(nest.pos.clone().setZ(nest.pos.z - 1.3), Math.PI);
  const c0 = p.stats.timesCaught;
  let t = performance.now() / 1000;
  const step = () => { t += DT; game.update(DT, t); };
  step();
  nest.take();
  if (!pl.carrying) return { result: 'error' };

  const route = escapeRoute(ctx, nest, G.pos.clone());
  let wp = 0, stuck = 0, side = 1, detour = 0, last = pl.pos.clone();
  let seconds = 0;
  while (seconds < 90) {
    const target = route[wp];
    const dx = target.x - pl.pos.x, dz = target.z - pl.pos.z;
    if (Math.hypot(dx, dz) < 1.2 && wp < route.length - 1) { wp++; continue; }
    let yaw = Math.atan2(-dx, -dz);          // câmara atrás: W anda para o alvo
    if (detour > 0) { yaw += side * 1.1; detour -= DT; }
    ctx.camera.yaw = yaw;
    inp.down.add('KeyW');
    step();
    seconds += DT;
    // encravado num móvel: contornar
    if (pl.pos.distanceTo(last) < pl.walkSpeed * DT * 0.25) { stuck += DT; if (stuck > 0.3) { side = -side; detour = 0.5; stuck = 0; } } else stuck = 0;
    last.copy(pl.pos);
    if (p.stats.timesCaught > c0 || !pl.carrying) {
      inp.down.delete('KeyW');
      for (let i = 0; i < 120 && pl.state === 'caught'; i++) step();
      return { result: 'caught', seconds: +seconds.toFixed(1) };
    }
    if (ctx.base.contains(pl.pos, -1)) {
      inp.down.delete('KeyW');
      const margin = G.distToPlayer();
      const carry = pl.releaseEgg();
      carry.nest.returnEgg(carry.egg, carry.mesh);
      return { result: 'escaped', seconds: +seconds.toFixed(1), margin: +margin.toFixed(1) };
    }
  }
  inp.down.delete('KeyW');
  const carry = pl.releaseEgg();
  if (carry) carry.nest.returnEgg(carry.egg, carry.mesh);
  return { result: 'timeout', seconds };
}

/**
 * Bateria de testes. factors: velocidade do jogador = recomendada da zona × fator
 * (na zona 1, a recomendada conta como a velocidade inicial).
 */
export async function runChaseTests(game, { zones = [0, 1, 2, 3, 4, 5, 6, 7], factors = [0.75, 1, 1.3], sizes = ['P', 'M', 'G', 'XL'], nests = ['best'], rarity = 'comum', trials = 1 } = {}) {
  const ctx = game.ctx, p = ctx.profile;
  const saved = JSON.stringify(p);
  const render = ctx.renderer.render;
  ctx.renderer.render = () => {};            // mais rápido: não desenhar durante os testes
  game.loop.stop();
  const rows = [];
  try {
    for (const zone of zones) {
      const rec = Math.max(ctx.map.layouts[zone].cfg.minSpeed, 10);
      for (const f of factors) for (const size of sizes) for (const nest of nests) {
        let ok = 0; const times = [];
        for (let i = 0; i < trials; i++) {
          const r = chaseOnce(game, { zone, size, rarity, speed: rec * f, nest });
          if (r.result === 'escaped') ok++;
          times.push(r.result[0] + (r.margin != null ? r.margin : r.seconds));
        }
        rows.push({ zone: zone + 1, speed: Math.round(rec * f), factor: f, size, nest, escaped: `${ok}/${trials}`, detail: times.join(' ') });
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    ctx.renderer.render = render;
    Object.assign(p, JSON.parse(saved));
    for (const z of ctx.zones) z.guardian?.reset();
    ctx.player.teleport({ x: 0, y: 0, z: 14 }, 0);
    game.loop.start();
  }
  return rows;
}

// ── Afinação automática do fator de perseguição de cada zona ───────────────
// Velocidades testadas em termos de progressão: "fraco" = recomendada da zona
// anterior, "certo" = recomendada desta zona, "forte" = recomendada da seguinte.
// Metas: fração de fugas bem-sucedidas por [ninho][nível][tamanho].
export const TARGETS = {
  near: { under: { P: 0.5, M: 0, G: 0, XL: 0 }, ok: { P: 1, M: 1, G: 0.5, XL: 0 }, over: { P: 1, M: 1, G: 1, XL: 0.5 } },
  best: { under: { P: 0, M: 0, G: 0, XL: 0 },   ok: { P: 1, M: 0.5, G: 0, XL: 0 }, over: { P: 1, M: 1, G: 0.5, XL: 0 } },
};

export function levelSpeeds(game, zone) {
  const zs = game.ctx.map.layouts.map((l) => Math.max(l.cfg.minSpeed, 10));
  const rec = zs[zone];
  return {
    under: zone > 0 ? zs[zone - 1] : null,          // na zona 1 não há "fraco"
    ok: rec,
    over: zone < zs.length - 1 ? zs[zone + 1] : rec * 1.45,
  };
}

/** Erro de uma zona com um dado fator de perseguição (0 = bate certo com as metas). */
export function scoreZone(game, zone, chaseFactor, { trials = 2 } = {}) {
  const ctx = game.ctx;
  const cfg = ctx.map.layouts[zone].cfg;
  const prev = cfg.chaseFactor;
  cfg.chaseFactor = chaseFactor;
  const speeds = levelSpeeds(game, zone);
  let err = 0; const grid = {};
  for (const nest of ['near', 'best']) for (const lvl of ['under', 'ok', 'over']) for (const size of ['P', 'M', 'G', 'XL']) {
    if (speeds[lvl] == null) continue;
    let ok = 0;
    for (let i = 0; i < trials; i++) if (chaseOnce(game, { zone, size, speed: speeds[lvl], nest }).result === 'escaped') ok++;
    const rate = ok / trials;
    err += (rate - TARGETS[nest][lvl][size]) ** 2;
    grid[`${nest[0]}${lvl} ${size}`] = rate;
  }
  cfg.chaseFactor = prev;
  return { err: +err.toFixed(2), grid };
}

/** Procura o melhor fator para uma zona. */
export async function tuneZone(game, zone, candidates = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6]) {
  const ctx = game.ctx, p = ctx.profile;
  const saved = JSON.stringify(p);
  const render = ctx.renderer.render;
  ctx.renderer.render = () => {};
  game.loop.stop();
  const results = [];
  try {
    for (const c of candidates) { results.push({ factor: c, ...scoreZone(game, zone, c) }); await new Promise((r) => setTimeout(r, 0)); }
  } finally {
    ctx.renderer.render = render;
    Object.assign(p, JSON.parse(saved));
    for (const z of ctx.zones) z.guardian?.reset();
    ctx.player.teleport({ x: 0, y: 0, z: 14 }, 0);
    game.loop.start();
  }
  results.sort((a, b) => a.err - b.err);
  return results;
}

/** Mostra a grelha de resultados de um fator de forma compacta. */
export function compact(grid) {
  return Object.entries(grid).map(([k, v]) => `${k}=${v}`).join(' ');
}
