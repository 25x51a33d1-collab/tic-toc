/* ═══════════════════════════════════════════════
   storage.js  –  LocalStorage persistence layer
═══════════════════════════════════════════════ */

const Storage = (() => {
  const KEY = 'glass_ttt_v2';

  const defaults = {
    p1: { name: '', photo: '', wins: 0, draws: 0 },
    p2: { name: '', photo: '', wins: 0, draws: 0 },
    soundEnabled: true,
    round: 1,
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaults));
      return Object.assign(JSON.parse(JSON.stringify(defaults)), JSON.parse(raw));
    } catch (e) {
      return JSON.parse(JSON.stringify(defaults));
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* quota exceeded – skip silently */
    }
  }

  function clear() {
    localStorage.removeItem(KEY);
  }

  return { load, save, clear, defaults };
})();
