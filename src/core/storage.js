// Acesso seguro ao localStorage (pode falhar em modo privado ou com quota cheia).

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.warn('[storage] leitura falhou', key, err);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('[storage] escrita falhou', key, err);
      return false;
    }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* ignorar */ }
  },
};
