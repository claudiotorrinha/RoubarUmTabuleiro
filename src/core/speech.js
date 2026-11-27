// "Ler em voz alta" com speechSynthesis, só em português de Portugal (DT-19).
//
// Usa sempre a melhor voz pt-PT disponível (as "naturais"/online do Microsoft
// Edge primeiro). Se o browser não tiver nenhuma voz de Portugal, NÃO lê
// (nunca cai numa voz do Brasil ou inglesa). Não há escolha de voz.

const norm = (lang = '') => lang.replace('_', '-').toLowerCase();

export function isPortugal(v) {
  return norm(v.lang) === 'pt-pt' || /portugal|portugu[eê]s \(portugal\)/i.test(v.name);
}

/** Pontuação para ordenar as vozes de Portugal: naturais/online primeiro. */
function score(v) {
  let s = 0;
  if (/natural|online|neural/i.test(v.name)) s += 20;
  if (/raquel|duarte|fernanda|helia|catarina|joana/i.test(v.name)) s += 5;
  if (v.localService) s += 1;
  return s;
}

export class Speech {
  enabled = false;
  #voices = [];

  constructor() {
    if (!this.supported) return;
    const load = () => { this.#voices = speechSynthesis.getVoices(); };
    load();
    speechSynthesis.addEventListener?.('voiceschanged', load);
  }

  get supported() { return 'speechSynthesis' in window; }

  /** Vozes de Portugal, da melhor para a pior. */
  get portugalVoices() {
    return this.#voices.filter(isPortugal).sort((a, b) => score(b) - score(a));
  }

  /** A voz que vai ser usada (a melhor de Portugal), ou null se não houver nenhuma. */
  get voice() {
    return this.portugalVoices[0] ?? null;
  }

  say(text, { force = false } = {}) {
    if ((!this.enabled && !force) || !this.supported || !text) return false;
    const voice = this.voice;
    if (!voice) return false;          // sem voz de Portugal: melhor calado do que com sotaque errado
    const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\*/g, '').trim();
    if (!clean) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 1.0;
    speechSynthesis.speak(u);
    return true;
  }
}
