// ASTRA SALVAGE — shots.js
// Deterministic screenshot states: ?shot=start | play | scan | end, with
// ?seed= (default 7). The game reads these at load and arranges a fixed,
// reproducible scene for each shot so the screenshots are renders of the
// game's own code in a known state — never a hand-posed fake.
import { CONFIG } from './config.js';

// Parse ?shot= and ?seed= from the page URL.
export function shotParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot') ?? '',
    seed: Number(q.get('seed') ?? CONFIG.SEED) || CONFIG.SEED,
  };
}

// Apply a shot state to a fresh game object. Returns the phase to start in.
// Each state flies the ship to a good viewpoint and pre-fills the log so
// the frame reads as a complete game at a glance.
export function applyShot(game, shot) {
  const { ship, world, log, scanner } = game;
  const ember = world.bodies.find((b) => b.name === 'Ember');
  const glace = world.bodies.find((b) => b.name === 'Glace');
  const lantern = world.bodies.find((b) => b.name === 'Hollow Lantern');
  const harbor = world.bodies.find((b) => b.name === 'Harborlight');
  const jovian = world.bodies.find((b) => b.name === 'Jovian-9');

  const seedLog = (entries) => {
    for (const [t, text] of entries) {
      log.clock = t;
      log.add(text);
    }
    log.clock = entries.length ? entries[entries.length - 1][0] + 4 : 0;
  };

  if (shot === 'start') {
    return 'title';
  }

  if (shot === 'play') {
    // Mid-run: near Ember with ore aboard, a scan already done, a rich find logged.
    ship.x = ember.x - 260;
    ship.y = ember.y - 180;
    ship.vx = 40;
    ship.vy = 20;
    ship.angle = Math.atan2(20, 40);
    ship.fuel = 62;
    ship.ore = 18;
    ship.credits = 148;
    const vein = ember.sites.find((s) => s.kind === 'ore-vein');
    const wreck = ember.sites.find((s) => s.kind === 'wreck');
    if (vein) vein.scanned = true;
    if (wreck) { wreck.scanned = true; wreck.claimed = true; ship.credits += 0; }
    seedLog([
      [12, 'Scanned: Magma ore vein on Ember'],
      [14, 'Found: Magma ore vein — 26 ore to mine'],
      [31, 'Scanned: Crashed survey skiff on Ember'],
      [33, 'Found: wreck — 8 ore to salvage, 40 credits aboard'],
      [58, 'Mined: 18 ore from Magma ore vein'],
      [61, 'Scanned: Cryo vault on Glace'],
    ]);
    const glaceVault = glace.sites.find((s) => s.kind === 'vault');
    if (glaceVault) glaceVault.scanned = true;
    return 'play';
  }

  if (shot === 'scan') {
    // A fresh ping going out beside the derelict, two finds just revealed.
    ship.x = lantern.x - 190;
    ship.y = lantern.y + 120;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI / 4;
    ship.fuel = 44;
    ship.ore = 9;
    ship.credits = 210;
    scanner.pings.push({ x: ship.x, y: ship.y, r: 380, max: scanner.range });
    for (const site of lantern.sites) site.scanned = true;
    seedLog([
      [75, 'Scanned: Lantern cargo hold on Hollow Lantern'],
      [77, 'Found: wreck — 14 ore to salvage, 60 credits aboard'],
      [78, 'Scanned: Emergency fuel cache on Hollow Lantern'],
      [79, 'Found: fuel cache — +30 fuel when collected'],
      [82, 'Scanned: Frost ore vein on Glace'],
    ]);
    const frost = glace.sites.find((s) => s.kind === 'ore-vein');
    if (frost) frost.scanned = true;
    log.showBanner('NEW DISCOVERY', 'Lantern cargo hold — 14 ore, 60 credits aboard');
    return 'play';
  }

  if (shot === 'end') {
    // Won: 500 credits banked, most of the system charted, near Jovian-9.
    ship.x = jovian.x - 420;
    ship.y = jovian.y - 260;
    ship.vx = 30;
    ship.vy = -10;
    ship.fuel = 38;
    ship.ore = 0;
    ship.credits = 512;
    for (const body of world.bodies) {
      for (const site of body.sites) site.scanned = true;
    }
    seedLog([
      [95, 'Scanned: Storm vault on Jovian-9'],
      [97, 'Found: Storm vault — worth 150 credits'],
      [120, 'Sold 34 ore at Harborlight (+306 credits)'],
      [121, 'CONTRACT COMPLETE — 512 credits banked'],
    ]);
    game.phase = 'won';
    game.charted = world.bodies.reduce((n, b) => n + b.sites.filter((s) => s.scanned).length, 0);
    game.timeText = '02:01';
    return 'won';
  }

  return 'title';
}
