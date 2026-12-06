// ASTRA SALVAGE — world.js
// Builds the Veyra star system from a seed: one star, one home station and
// six bodies worth reaching, each carrying sites to scan and mine. The
// layout is fixed by the seed, so every playthrough (and every screenshot)
// explores the same system; only the player's route changes.
import { CONFIG } from './config.js';

// mulberry32 — a small seeded RNG. Same seed, same system, every time.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A site is one thing worth finding: a cache, a wreck, a vein, a vault.
function makeSite(rng, kind, label, ore, credits) {
  return {
    id: `${kind}-${Math.floor(rng() * 1e9).toString(36)}`,
    kind, // 'ore-vein' | 'fuel-cache' | 'wreck' | 'vault' | 'relic'
    label,
    ore, // ore left to mine (0 for non-minable finds)
    credits, // one-off credit value claimed on discovery
    scanned: false,
    mined: false,
    claimed: false,
    // Offset from the parent body's centre, in world units.
    dx: (rng() - 0.5) * 120,
    dy: (rng() - 0.5) * 120,
  };
}

// A body is a planet, moon, station or field the player can fly to.
function makeBody(rng, def) {
  const sites = def.sites.map((s) => makeSite(rng, s.kind, s.label, s.ore, s.credits));
  return {
    name: def.name,
    kind: def.kind, // 'star' | 'planet' | 'moon' | 'station' | 'field'
    x: def.x,
    y: def.y,
    radius: def.radius,
    color: def.color,
    accent: def.accent,
    ring: def.ring ?? false,
    blurb: def.blurb,
    sites,
  };
}

// The Veyra system. Distances grow outward and so does the payoff: the
// outer bodies are richer, which is what makes the long trip worth the fuel.
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const bodies = [
    makeBody(rng, {
      name: 'Solara', kind: 'star', x: 0, y: 0, radius: 190,
      color: '#ffb347', accent: '#ff7b2f',
      blurb: 'The burning heart of Veyra. Keep clear — its heat strips hull.',
      sites: [],
    }),
    makeBody(rng, {
      name: 'Harborlight', kind: 'station', x: 620, y: -260, radius: 46,
      color: '#7fd4ff', accent: '#e8f6ff',
      blurb: 'Home station. Sell ore, buy fuel and upgrades here.',
      sites: [],
    }),
    makeBody(rng, {
      name: 'Ember', kind: 'planet', x: 980, y: 640, radius: 96,
      color: '#e8542f', accent: '#ffd166',
      blurb: 'A scorched ember world. Molten veins run under its crust.',
      sites: [
        { kind: 'ore-vein', label: 'Magma ore vein', ore: 26, credits: 0 },
        { kind: 'wreck', label: 'Crashed survey skiff', ore: 8, credits: 40 },
      ],
    }),
    makeBody(rng, {
      name: 'Glace', kind: 'moon', x: -1150, y: 420, radius: 74,
      color: '#bfe9ff', accent: '#5aa9e6',
      blurb: 'An ice moon. Something glints under the frozen sea.',
      sites: [
        { kind: 'vault', label: 'Cryo vault', ore: 0, credits: 90 },
        { kind: 'ore-vein', label: 'Frost ore vein', ore: 20, credits: 0 },
      ],
    }),
    makeBody(rng, {
      name: 'Hollow Lantern', kind: 'station', x: -420, y: -1350, radius: 58,
      color: '#c9b8ff', accent: '#8f7bff',
      blurb: 'A derelict station, dark for forty years. Salvage inside.',
      sites: [
        { kind: 'wreck', label: 'Lantern cargo hold', ore: 14, credits: 60 },
        { kind: 'fuel-cache', label: 'Emergency fuel cache', ore: 0, credits: 0 },
      ],
    }),
    makeBody(rng, {
      name: 'Tumble Belt', kind: 'field', x: 1650, y: -1050, radius: 210,
      color: '#9a8f7a', accent: '#d8c9a3',
      blurb: 'A tumbling asteroid field. Rich rock, hard flying.',
      sites: [
        { kind: 'ore-vein', label: 'Nickel-iron asteroid', ore: 30, credits: 0 },
        { kind: 'ore-vein', label: 'Platinum asteroid', ore: 22, credits: 0 },
        { kind: 'relic', label: 'Precursor beacon', ore: 0, credits: 120 },
      ],
    }),
    makeBody(rng, {
      name: 'Jovian-9', kind: 'planet', x: -2050, y: -1900, radius: 170,
      color: '#d8a05a', accent: '#f2d5a0', ring: true,
      blurb: 'A banded gas giant. Its moons hide the richest claims in Veyra.',
      sites: [
        { kind: 'vault', label: 'Storm vault', ore: 0, credits: 150 },
        { kind: 'ore-vein', label: 'Helium-3 moon mine', ore: 34, credits: 0 },
        { kind: 'fuel-cache', label: 'Skyhook fuel depot', ore: 0, credits: 0 },
      ],
    }),
  ];

  // Starfield: fixed background stars, seeded so screenshots are stable.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: (rng() - 0.5) * CONFIG.WORLD_RADIUS * 2.4,
      y: (rng() - 0.5) * CONFIG.WORLD_RADIUS * 2.4,
      r: 0.6 + rng() * 1.8,
      tw: rng() * Math.PI * 2,
    });
  }

  return { bodies, stars, seed };
}

// All sites in the system, flattened, with their world position resolved.
export function allSites(world) {
  const out = [];
  for (const body of world.bodies) {
    for (const site of body.sites) {
      out.push({ body, site, x: body.x + site.dx, y: body.y + site.dy });
    }
  }
  return out;
}

// How many sites exist in total (for the "charted X / N" HUD line).
export function totalSites(world) {
  return world.bodies.reduce((n, b) => n + b.sites.length, 0);
}
