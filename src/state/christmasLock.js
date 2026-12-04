// ESTADO · bloqueio de Natal: o jogo só abre a partir de CONFIG.game.unlockAt (DT-36).
// A hora vem sempre da internet (serverTime.js) — mudar a data do PC não adianta.
// Depois de confirmado uma vez, fica gravado e abre mesmo sem internet.

import { game } from '../config/game.js';
import { fetchServerTime } from './serverTime.js';
import { VERSION } from '../version.js';

const UNLOCK_KEY = 'rut-desbloqueado';
const RECHECK_MS = 5 * 60 * 1000;     // volta a perguntar a hora ao servidor
const OFFLINE_RETRY_MS = 15 * 1000;   // sem internet: tenta outra vez

const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
// Só no computador de desenvolvimento: ?testlock mostra o bloqueio; ?testlock=<data ISO> muda a data de abertura
const params = new URLSearchParams(location.search);
const TEST = LOCAL && params.has('testlock');
const UNLOCK_AT = Date.parse((TEST && params.get('testlock')) || game.unlockAt);

function readUnlocked() {
  try { return localStorage.getItem(UNLOCK_KEY) === game.unlockAt; } catch { return false; }
}
function saveUnlocked() {
  try { localStorage.setItem(UNLOCK_KEY, game.unlockAt); } catch { /* sem gravação: volta a confirmar online */ }
}

const pad = (n) => String(n).padStart(2, '0');

/** Resolve quando o jogo pode abrir. Até lá mostra o ecrã do presente fechado. */
export function waitForChristmas() {
  if ((LOCAL && !TEST) || (!TEST && readUnlocked())) return Promise.resolve();

  window.__natalLock = true;   // index.html: não trocar este ecrã por "demorou demasiado"
  return new Promise((resolve) => {
    const ui = document.getElementById('ui');
    const root = document.createElement('div');
    root.className = 'screen lock-screen';
    root.innerHTML = `
      <div class="lock-gift">🎁</div>
      <h1>Roubar um<br>Tabuleiro!</h1>
      <p class="subtitle">Este presente só abre no dia de Natal!</p>
      <div class="countdown hidden">
        <div><b data-k="d">0</b><span>dias</span></div>
        <div><b data-k="h">00</b><span>horas</span></div>
        <div><b data-k="m">00</b><span>min</span></div>
        <div><b data-k="s">00</b><span>seg</span></div>
      </div>
      <p class="lock-msg">A ver que dia é hoje… 🎄</p>
      <div class="version-tag">v${VERSION}</div>`;
    document.getElementById('boot')?.remove();
    ui.append(root);

    const countdown = root.querySelector('.countdown');
    const msg = root.querySelector('.lock-msg');
    const field = (k) => root.querySelector(`[data-k="${k}"]`);
    let clock = null;
    let lastCheck = 0;
    let checking = false;
    let timer = 0;

    const open = () => {
      clearInterval(timer);
      saveUnlocked();
      window.__natalLock = false;
      countdown.classList.add('hidden');
      root.querySelector('.subtitle').textContent = 'É Natal! Feliz Natal! 🎄';
      msg.textContent = 'A abrir o presente…';
      root.querySelector('.lock-gift').classList.add('open');
      confetti(ui);
      setTimeout(() => { root.remove(); resolve(); }, 2600);
    };

    const check = async () => {
      if (checking) return;
      checking = true;
      lastCheck = performance.now();
      const fresh = await fetchServerTime();
      checking = false;
      if (!fresh) {
        if (!clock) {
          msg.textContent = 'Liga à internet para ver se já é Natal 🎄';
          lastCheck = performance.now() - RECHECK_MS + OFFLINE_RETRY_MS;
        }
        return;   // se já havia hora certa, continua a contar com ela
      }
      clock = fresh;
      if (clock.now() >= UNLOCK_AT) open();
    };

    const tick = () => {
      if (clock) {
        const left = Math.max(0, UNLOCK_AT - clock.now());
        const s = Math.floor(left / 1000);
        field('d').textContent = Math.floor(s / 86400);
        field('h').textContent = pad(Math.floor(s / 3600) % 24);
        field('m').textContent = pad(Math.floor(s / 60) % 60);
        field('s').textContent = pad(s % 60);
        countdown.classList.remove('hidden');
        msg.textContent = 'Falta pouco! 🎄';
        if (left <= 0 && !checking) { check(); return; }   // confirma no servidor antes de abrir
      }
      if (performance.now() - lastCheck >= RECHECK_MS) check();
    };

    timer = setInterval(tick, 250);
    check();
  });
}

function confetti(parent) {
  const colors = ['#ffe600', '#ff2e88', '#00d1ff', '#3dff7a', '#ff7a00', '#7b2cff'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('div');
    c.className = `confetti c${i % 3}`;
    Object.assign(c.style, {
      left: `${Math.random() * 100}vw`, background: colors[i % colors.length],
      animationDuration: `${1.8 + Math.random() * 1.6}s`, animationDelay: `${Math.random() * 0.4}s`,
      transform: `rotate(${Math.random() * 360}deg)`,
    });
    parent.append(c);
    setTimeout(() => c.remove(), 4000);
  }
}
