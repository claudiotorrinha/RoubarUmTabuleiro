// Ferramenta de afinação (DT-21): modelo de progressão (economia + velocidade).
// makeSim(CONFIG, escapeTable) devolve simulate(opts) → métricas de um jogador simulado.
// As fórmulas são as mesmas de src/ (velocidade de andar, rendimento, preços, piscina…).

export function makeSim(C, table) {
// ── Fórmulas do jogo (iguais às de src/) ─────────────────────────
  const G = C.game, P = C.pool;
const walk = (s) => G.walkBase + Math.sqrt(Math.max(0, s)) * G.walkPerSqrtSpeed;
const rec = C.zones.map((z) => Math.max(z.minSpeed, G.startSpeed));
const pick = (w) => { const tot = Object.values(w).reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; } return Object.keys(w)[0]; };
function rollEgg(zone, luck) {
  const w = {};
  C.rarityOrder.forEach((k, i) => { if (k !== 'secreto') w[k] = C.rarities[k].chance * Math.pow(luck, i); });
  return { zone, rarity: pick(w), size: pick(Object.fromEntries(Object.entries(C.sizes).map(([k, s]) => [k, s.chance]))) };
}
function rollMutation() {
  const r = Math.random(); let acc = 0;
  for (const [id, m] of Object.entries(C.mutations).filter(([, m]) => !m.event).sort((a, b) => a[1].chance - b[1].chance)) { acc += m.chance; if (r < acc) return id; }
  return null;
}
let rebirthMult = 1;   // atualizado pelo jogador simulado (rebirths)
const income = (a, bonus) => C.rarities[a.rarity].income * C.zones[a.zone].incomeMult * C.sizes[a.size].income * (a.mutation ? C.mutations[a.mutation].mult : 1) * (1 + bonus) * rebirthMult;
const sellPrice = (a, bonus) => Math.max(1, Math.round(income(a, bonus) * G.sellIncomeSeconds));
const slotPrice = (slots) => Math.round(G.slotPriceBase * Math.pow(G.slotPriceGrowth, slots - G.startSlots));
const levelMult = (lvl) => 1 + lvl * P.levels.levelBonus;
const levelPrice = (lvl) => P.levels.prices?.[lvl] ?? Math.round(P.levels.priceBase * Math.pow(P.levels.priceGrowth, lvl));
const carry = (e) => C.sizes[e.size].carrySlow * C.rarities[e.rarity].carrySlow;
const NEST_LUCK = { near: 1.0, best: 1.7 };

/** Probabilidade de fugir (tabela medida), interpolando entre "fraco", "certo" e "forte". */
function escapeProb(zone, nest, size, speed) {
  const t = table[zone];
  const get = (lvl) => t[`${nest[0]}${lvl} ${size}`];
  const under = zone > 0 ? get('under') : get('ok');
  if (speed <= (zone > 0 ? rec[zone - 1] : rec[0])) return under * 0.6;          // muito fraco: ainda pior
  if (speed < rec[zone]) { const k = (walk(speed) - walk(rec[zone - 1])) / (walk(rec[zone]) - walk(rec[zone - 1])); return under + (get('ok') - under) * k; }
  const next = zone < rec.length - 1 ? rec[zone + 1] : rec[zone] * 1.45;
  if (speed >= next) return get('over');
  const k = (walk(speed) - walk(rec[zone])) / (walk(next) - walk(rec[zone]));
  return get('ok') + (get('over') - get('ok')) * k;
}

// ── Um jogador simulado ──────────────────────────────────────────
function simulate({ hours = 14, swimShare = 0.45, bestShare = 0.3, rebirth = true } = {}) {
  rebirthMult = 1;
  const s = { t: 0, coins: 50, speed: G.startSpeed, slots: G.startSlots, pen: [], inv: [], level: 0, equip: [], found: new Set(), bonus: 0 };
  const M = { firstAnimal: null, zoneSpeed: {}, zoneSteal: {}, caught: 0, steals: 0, spent: { slots: 0, pool: 0 }, snapshots: [], levelAt: [], equipAt: [], slotAt: [], rebirthAt: [] };
  s.rebirths = 0;
  // Rebirth assim que der (moedas + um animal da zona/raridade pedida)
  const tryRebirth = () => {
    if (!rebirth) return false;
    const row = (C.rebirths ?? [])[s.rebirths];
    if (!row || s.coins < row.coins) return false;
    const order = C.rarityOrder, need = order.indexOf(row.animal.rarity);
    const has = [...s.pen.filter((x) => x.kind === 'animal').map((x) => x.a), ...s.inv]
      .some((a) => a.zone === row.animal.zone && order.indexOf(a.rarity) >= need);
    if (!has) return false;
    s.rebirths++; rebirthMult = row.coinMult; s.wantReq = null;
    s.coins = 50; s.pen = []; s.inv = []; s.slots += 1;
    if (row.floor2) s.floor2 = true;
    M.rebirthAt.push(s.t);
    return true;
  };
  const equipMult = () => P.shop.filter((i) => s.equip.includes(i.id)).reduce((m, i) => m * i.mult, 1);
  const penIncome = () => s.pen.reduce((sum, x) => sum + (x.kind === 'animal' ? income(x.a, s.bonus) : 0), 0);

  const advance = (dt, swimming) => {
    // tempo a passar: rendimento, choque, natação
    for (let k = 0; k < dt; k++) {
      s.t += 1;
      s.coins += penIncome();
      for (const x of s.pen) if (x.kind === 'egg' && s.t >= x.hatchAt) {
        x.kind = 'animal';
        x.a = { zone: x.e.zone, rarity: x.e.rarity, size: x.e.size, mutation: rollMutation(), id: `${x.e.zone}:${x.e.rarity}` };
        { const tier = C.zones[x.e.zone].animals[x.e.rarity]; s.found.add(tier[Math.floor(Math.random() * tier.length)]); }   // espécie ao acaso do grupo
        if (M.firstAnimal == null) M.firstAnimal = s.t;
      }
      if (swimming) s.speed += P.gainPerSecond * (1 + s.speed * P.gainPerSpeed) * levelMult(s.level) * equipMult();
      rec.forEach((r, z) => { if (M.zoneSpeed[z] == null && s.speed >= r) M.zoneSpeed[z] = s.t; });
      if (s.t % 600 === 0) M.snapshots.push({ t: s.t, speed: Math.round(s.speed), coins: Math.round(s.coins), income: Math.round(penIncome()), slots: s.slots, level: s.level, equip: s.equip.length });
      // caderneta: zonas completas
      s.bonus = C.zones.filter((z) => Object.values(z.animals).flat().every((id) => s.found.has(id))).length * C.book.zoneBonus;
    }
    buy();
  };

  const buy = () => {
    tryRebirth();
    for (let guard = 0; guard < 20; guard++) {
      const opts = [];
      const penFull = s.pen.length >= s.slots;
      if (s.slots < G.maxSlotsPerFloor * (s.floor2 ? 2 : 1) && penFull) opts.push({ price: slotPrice(s.slots), apply: () => { s.slots++; M.spent.slots += slotPrice(s.slots - 1); M.slotAt.push(s.t); } });
      if (s.level < P.levels.max) opts.push({ price: levelPrice(s.level), apply: () => { M.spent.pool += levelPrice(s.level); s.level++; M.levelAt.push(s.t); } });
      for (const it of P.shop) if (!s.equip.includes(it.id)) opts.push({ price: it.price, apply: () => { M.spent.pool += it.price; s.equip.push(it.id); M.equipAt.push(s.t); } });
      opts.sort((a, b) => a.price - b.price);
      const o = opts[0];
      if (!o || o.price > s.coins) return;
      s.coins -= o.price;
      o.apply();
    }
  };

  const nextReq = () => (C.rebirths ?? [])[s.rebirths]?.animal ?? null;
  const needed = (a) => { const r = nextReq(); return !!r && a.zone === r.zone && C.rarityOrder.indexOf(a.rarity) >= C.rarityOrder.indexOf(r.rarity); };
  const hasReq = () => [...s.pen.filter((x) => x.kind === 'animal').map((x) => x.a), ...s.inv].some(needed);
  const placeEgg = (e) => {
    if (s.pen.length >= s.slots) {
      // desloca o pior animal para o inventário (como no jogo)
      let wi = -1, low = Infinity;
      s.pen.forEach((x, i) => { if (x.kind === 'animal') { const v = needed(x.a) ? Infinity : income(x.a, s.bonus); if (v < low) { low = v; wi = i; } } });
      if (wi < 0) return false;
      s.inv.push(s.pen.splice(wi, 1)[0].a);
      if (s.inv.length >= 12) {
        // vende tudo menos o animal que o próximo rebirth pede
        const keep = s.inv.filter((a) => needed(a));
        for (const a of s.inv) if (!needed(a)) s.coins += sellPrice(a, s.bonus);
        s.inv = keep;
      }
    }
    s.pen.push({ kind: 'egg', e, hatchAt: s.t + C.rarities[e.rarity].hatchSeconds });
    return true;
  };

  while (s.t < hours * 3600) {
    // Zona alvo: a mais alta para a qual já tem a velocidade recomendada
    let zone = 0;
    rec.forEach((r, z) => { if (s.speed >= r) zone = z; });
    // A caminho de um rebirth (já com metade das moedas): ir buscar o animal pedido ao melhor ninho
    const row = rebirth ? (C.rebirths ?? [])[s.rebirths] : null;
    let forceBest = false;
    if (row && s.coins >= row.coins * 0.5 && !hasReq() && s.speed >= rec[row.animal.zone]) { zone = row.animal.zone; forceBest = true; }
    const allEggs = s.pen.length >= s.slots && s.pen.every((x) => x.kind === 'egg');
    if (!allEggs) {
      const nest = forceBest || Math.random() < bestShare ? 'best' : 'near';
      const e = rollEgg(zone, NEST_LUCK[nest]);
      const dist = 26 + 50 * zone + (nest === 'near' ? 10 : 40);
      const overhead = (nest === 'near' ? 3 : 8) + 2 * zone;
      // Apanhado na tentativa anterior: já está à entrada desta zona (não vem da base)
      const goDist = s.atZone === zone ? dist - (26 + 50 * zone) : dist;
      s.atZone = null;
      const go = goDist / walk(s.speed), back = dist / (walk(s.speed) * carry(e));
      M.steals++;
      if (Math.random() < escapeProb(zone, nest, e.size, s.speed)) {
        advance(Math.ceil(go + overhead + back + 2), false);
        placeEgg(e);
        if (M.zoneSteal[zone] == null) M.zoneSteal[zone] = s.t;
      } else {
        M.caught++;
        s.atZone = zone;   // reaparece à entrada da zona
        advance(Math.ceil(go + overhead + back * 0.5 + 4), false);
      }
      // nadar uma parte do tempo
      const tripTime = go + back + overhead;
      advance(Math.ceil(tripTime * swimShare / (1 - swimShare)), true);
    } else {
      advance(30, true);
    }
  }
  M.final = { rebirths: s.rebirths, speed: Math.round(s.speed), coins: Math.round(s.coins), income: Math.round(penIncome()), slots: s.slots, level: s.level, equip: s.equip.length, bonus: s.bonus };
  return M;
}


  return simulate;
}
