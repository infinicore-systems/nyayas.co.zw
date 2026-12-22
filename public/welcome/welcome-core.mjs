export const FADE_MS = 5000;
export const clamp = n => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
export function fadeLevel(initial, elapsed, duration = FADE_MS) {
  return duration > 0 ? clamp(initial) * (1 - clamp(Math.max(0, elapsed) / duration)) : 0;
}
export function shouldFade({playing, level, error}) {
  return playing === true && clamp(level) > 0 && !error;
}
export function createGate() {
  let state = 'waiting';
  return {
    get state() { return state; },
    ready(checked) { if (state !== 'departing') state = checked ? 'ready' : 'waiting'; return state; },
    proceed() { if (state !== 'ready') return false; state = 'departing'; return true; },
    skip() { if (state === 'departing') return false; state = 'departing'; return true; }
  };
}
export function isLoopback(hostname) {
  return ['localhost','127.0.0.1','[::1]'].includes(hostname);
}
// This milestone deliberately cannot enable third-party assets on a public host.
export function privateMediaPath(value, origin) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || !url.pathname.startsWith('/welcome/private/') || url.search || url.hash) return null;
    return url.href;
  } catch { return null; }
}
export function soundtrackConfig(cfg, location) {
  if (!isLoopback(location.hostname) || cfg?.enabled !== true) return null;
  const source = privateMediaPath(cfg.source, location.origin);
  if (!source || typeof cfg.artist !== 'string' || !cfg.artist.trim() || typeof cfg.title !== 'string' || !cfg.title.trim()) return null;
  const links = Array.isArray(cfg.links) ? cfg.links.flatMap(l => {
    try {
      const url = new URL(l.url);
      return url.protocol === 'https:' && typeof l.label === 'string' && l.label.trim() ? [{label:l.label,url:url.href}] : [];
    } catch { return []; }
  }) : [];
  return {source, artist:cfg.artist, title:cfg.title, credit: typeof cfg.credit==='string' ? cfg.credit : 'Private preview — not approved for publication', logo:privateMediaPath(cfg.logo,location.origin), loop:cfg.loop===true, autoplay:cfg.autoplay===true, links};
}
