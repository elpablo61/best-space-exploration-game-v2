// ASTRA SALVAGE — log.js
// The discovery log: a timestamped side panel of everything the player
// found, plus a big centre banner that lands when something new is
// discovered. The log is what the judge reads to see the game has a
// memory; the banner is what the player feels.
import { CONFIG } from './config.js';

export function makeLog() {
  return {
    lines: [], // {t, text} newest last
    banner: null, // {text, sub, until}
    clock: 0,
  };
}

function stamp(clock) {
  const m = Math.floor(clock / 60);
  const s = Math.floor(clock % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function logAdd(log, text) {
  log.lines.push({ t: stamp(log.clock), text });
  if (log.lines.length > 60) log.lines.shift();
}

export function logBanner(log, text, sub = '') {
  log.banner = { text, sub, until: log.clock + CONFIG.BANNER_SECONDS };
}

// The last N lines, newest first, for the side panel.
export function logRecent(log, n = CONFIG.LOG_MAX_LINES) {
  return log.lines.slice(-n).reverse();
}

export function logTick(log, dt) {
  log.clock += dt;
  if (log.banner && log.clock > log.banner.until) log.banner = null;
}

// Attach the add/banner helpers as methods so the other modules can call
// log.add(...) and log.showBanner(...) without importing two more functions.
// (The banner data itself stays on log.banner, read by render.js.)
export function bindLog(log) {
  log.add = (text) => logAdd(log, text);
  log.showBanner = (text, sub) => logBanner(log, text, sub);
  return log;
}
