// ESTADO · hora certa vinda da internet (nunca do relógio do PC, que se pode mudar).
// 1) cabeçalho Date do próprio site (servidor do GitHub Pages; mesmo site → sem CORS);
// 2) reservas: timeapi.io e time.now (hora oficial de Lisboa).
// O tempo que passa depois conta-se com performance.now(), que não muda com o relógio do PC.

const TIMEOUT_MS = 8000;

async function withTimeout(promise) {
  let t;
  const timeout = new Promise((_, reject) => { t = setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS); });
  try { return await Promise.race([promise, timeout]); } finally { clearTimeout(t); }
}

async function fromOwnSite() {
  const url = new URL(location.href);
  url.search = `?hora=${Math.random().toString(36).slice(2)}`;
  url.hash = '';
  const res = await withTimeout(fetch(url, { method: 'HEAD', cache: 'no-store' }));
  const ms = Date.parse(res.headers.get('date') ?? '');
  if (!Number.isFinite(ms)) throw new Error('sem cabeçalho Date');
  return ms;
}

async function fromTimeApi() {
  // Devolve a hora de Lisboa sem fuso ("2026-12-25T00:00:01.5"); em dezembro Lisboa = UTC.
  // (www.: o endereço sem www às vezes redireciona e o browser bloqueia)
  const res = await withTimeout(fetch('https://www.timeapi.io/api/time/current/zone?timeZone=Europe%2FLisbon', { cache: 'no-store' }));
  const data = await res.json();
  const ms = Date.parse(`${String(data.dateTime).slice(0, 19)}Z`);
  if (!Number.isFinite(ms)) throw new Error('resposta inválida');
  return ms;
}

async function fromTimeNow() {
  // Hora de Lisboa com fuso ("2026-12-25T00:00:01.48+00:00")
  const res = await withTimeout(fetch('https://time.now/developer/api/timezone/Europe/Lisbon', { cache: 'no-store' }));
  const ms = Date.parse((await res.json()).datetime);
  if (!Number.isFinite(ms)) throw new Error('resposta inválida');
  return ms;
}

/**
 * Hora certa agora: { now() } que conta a partir da hora do servidor com performance.now(),
 * ou null se não houver internet.
 */
export async function fetchServerTime() {
  for (const source of [fromOwnSite, fromTimeApi, fromTimeNow]) {
    try {
      const at = performance.now();
      const ms = await source();
      return { now: () => ms + (performance.now() - at) };
    } catch { /* tenta a seguinte */ }
  }
  return null;
}
