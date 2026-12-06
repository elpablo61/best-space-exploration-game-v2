// ASTRA SALVAGE — scan.js
// The scan ping and mining. A ping expands from the ship as a ring; any
// unscanned site inside the scan radius is revealed, logged and (for finds
// with a credit value) paid out at once. Hold E near a scanned, minable
// site to pull ore out of it until it runs dry.
import { CONFIG } from './config.js';
import { allSites } from './world.js';

export function makeScanner() {
  return {
    cooldown: 0,
    pings: [], // active expanding rings: {x, y, r, max}
    range: CONFIG.SCAN_RADIUS,
    rangeUpgraded: false,
  };
}

// Fire a ping if the cooldown has expired. Returns the sites it revealed.
export function fireScan(scanner, ship, world, log) {
  if (scanner.cooldown > 0) return [];
  scanner.cooldown = CONFIG.SCAN_COOLDOWN;
  scanner.pings.push({ x: ship.x, y: ship.y, r: 10, max: scanner.range });
  const found = [];
  for (const { body, site, x, y } of allSites(world)) {
    if (site.scanned) continue;
    const d = Math.hypot(x - ship.x, y - ship.y);
    if (d <= scanner.range) {
      site.scanned = true;
      found.push({ body, site });
      log.add(`Scanned: ${site.label} on ${body.name}`);
      if (site.kind === 'vault' || site.kind === 'relic') {
        log.add(`Found: ${site.label} — worth ${site.credits} credits`);
      } else if (site.kind === 'fuel-cache') {
        log.add('Found: fuel cache — +30 fuel when collected');
      } else if (site.kind === 'wreck') {
        log.add(`Found: wreck — ${site.ore} ore to salvage, ${site.credits} credits aboard`);
      } else {
        log.add(`Found: ${site.label} — ${site.ore} ore to mine`);
      }
    }
  }
  return found;
}

// Step the scanner: cool down, grow the rings, fade them out.
export function stepScanner(scanner, dt) {
  scanner.cooldown = Math.max(0, scanner.cooldown - dt);
  for (const ping of scanner.pings) {
    ping.r += 900 * dt;
  }
  scanner.pings = scanner.pings.filter((p) => p.r < p.max);
}

// The nearest scanned, minable site in mining range, or null.
export function mineTarget(ship, world) {
  let best = null;
  let bestD = CONFIG.MINE_RANGE;
  for (const { body, site, x, y } of allSites(world)) {
    if (!site.scanned || site.ore <= 0) continue;
    const d = Math.hypot(x - ship.x, y - ship.y);
    if (d < bestD) {
      bestD = d;
      best = { body, site, x, y, d };
    }
  }
  return best;
}

// Pull ore from a target for one frame. Returns the ore actually mined.
export function mineFrame(ship, target, dt, log) {
  if (!target) return 0;
  const room = ship.oreMax - ship.ore;
  if (room <= 0) return 0;
  const amount = Math.min(CONFIG.MINE_RATE * dt, target.site.ore, room);
  target.site.ore -= amount;
  ship.ore += amount;
  if (target.site.ore <= 0 && !target.site.mined) {
    target.site.mined = true;
    log.add(`Depleted: ${target.site.label} on ${target.body.name}`);
  }
  return amount;
}

// Fuel caches: fly close to a scanned one and it tops the tank up.
export function collectCaches(ship, world, log) {
  for (const { body, site, x, y } of allSites(world)) {
    if (!site.scanned || site.kind !== 'fuel-cache' || site.claimed) continue;
    if (Math.hypot(x - ship.x, y - ship.y) < 70) {
      site.claimed = true;
      const gained = Math.min(30, ship.fuelMax - ship.fuel);
      ship.fuel += gained;
      log.add(`Collected: fuel cache on ${body.name} (+${gained.toFixed(0)} fuel)`);
    }
  }
}

// Vaults and relics pay their credit value the moment they are scanned.
export function claimFinds(ship, found) {
  let paid = 0;
  for (const { site } of found) {
    if ((site.kind === 'vault' || site.kind === 'relic' || site.kind === 'wreck') && !site.claimed) {
      site.claimed = true;
      ship.credits += site.credits;
      paid += site.credits;
    }
  }
  return paid;
}
