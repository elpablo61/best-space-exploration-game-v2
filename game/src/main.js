// ASTRA SALVAGE — main.js
// The game loop and the rules that tie the modules together: phases
// (title / play / won / lost), docking and trading at Harborlight,
// upgrades, the win and lose checks, and the particle effects.
import { CONFIG } from './config.js';
import { buildWorld, totalSites } from './world.js';
import { makeShip, stepShip, shipSpeed, distanceToBody } from './physics.js';
import { makeInput, attachInput, thrustVector, wasPressed, endFrame } from './input.js';
import { makeScanner, fireScan, stepScanner, mineTarget, mineFrame, collectCaches, claimFinds } from './scan.js';
import { makeLog, bindLog, logTick } from './log.js';
import { render } from './render.js';
import { shotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame(seed) {
  const world = buildWorld(seed);
  const harbor = world.bodies.find((b) => b.name === 'Harborlight');
  const ship = makeShip(harbor.x + 140, harbor.y + 60);
  const game = {
    world,
    ship,
    scanner: makeScanner(),
    log: bindLog(makeLog()),
    particles: [],
    phase: 'title',
    docked: false,
    miningTarget: null,
    strandedWarning: 0,
    charted: 0,
    timeText: '00:00',
    loseReason: '',
    tankBought: false,
    scanBought: false,
    time: 0,
  };
  game.log.add('Launched from Harborlight. Veyra system ahead.');
  game.log.add('Tip: press SPACE to scan for “?” signals.');
  return game;
}

function startRun(game) {
  const seed = game.world.seed;
  const fresh = newGame(seed);
  // Keep the same object identity the renderer holds.
  Object.assign(game, fresh);
  game.phase = 'play';
}

const params = shotParams();
const game = newGame(params.seed);
const input = makeInput();
attachInput(input, canvas);

// Deterministic screenshot states (?shot=...&seed=...) arrange a fixed
// scene before the first frame; a plain visit starts at the title.
if (params.shot) {
  game.phase = applyShot(game, params.shot);
}

function spawnExhaust(game, dt) {
  const ship = game.ship;
  if (!ship.thrusting) return;
  const back = ship.angle + Math.PI;
  game.particles.push({
    x: ship.x + Math.cos(back) * 16 + (Math.random() - 0.5) * 6,
    y: ship.y + Math.sin(back) * 16 + (Math.random() - 0.5) * 6,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    r: 2 + Math.random() * 2.5,
    life: 0.5,
    maxLife: 0.5,
    color: Math.random() < 0.5 ? '#ffb347' : '#ff7b2f',
  });
}

function stepParticles(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}

function station(game) {
  return game.world.bodies.find((b) => b.name === 'Harborlight');
}

function updatePlay(game, input, dt) {
  const ship = game.ship;
  game.time += dt;

  // --- scan (Space or a mouse click) ---
  if (wasPressed(input, 'Space') || input.mouse.clicked) {
    const found = fireScan(game.scanner, ship, game.world, game.log);
    if (found.length > 0) {
      const paid = claimFinds(ship, found);
      const best = found[0];
      game.log.showBanner('NEW DISCOVERY', `${best.site.label} on ${best.body.name}`);
      if (paid > 0) game.log.add(`Claimed ${paid} credits from the find`);
    }
  }
  stepScanner(game.scanner, dt);
  collectCaches(ship, game.world, game.log);

  // --- fly ---
  const thrust = thrustVector(input);
  const step = stepShip(ship, game.world, thrust, dt);
  if (step.impact) {
    game.log.add(`Impact on ${step.impact.body} — hull -${step.impact.damage.toFixed(0)}`);
  }
  spawnExhaust(game, dt);
  stepParticles(game, dt);

  // --- mining (hold E near a scanned site) ---
  game.miningTarget = mineTarget(ship, game.world);
  if (input.keys.has('KeyE') && game.miningTarget) {
    const mined = mineFrame(ship, game.miningTarget, dt, game.log);
    if (mined > 0 && Math.random() < 0.3) {
      game.particles.push({
        x: game.miningTarget.x + (Math.random() - 0.5) * 14,
        y: game.miningTarget.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        r: 2,
        life: 0.4,
        maxLife: 0.4,
        color: '#ff9f43',
      });
    }
  }

  // --- docking at Harborlight ---
  const harbor = station(game);
  const nearStation = Math.hypot(ship.x - harbor.x, ship.y - harbor.y) < CONFIG.DOCK_RANGE + harbor.radius;
  game.docked = nearStation && shipSpeed(ship) < CONFIG.DOCK_SPEED;
  if (game.docked) {
    // Sell ore.
    if ((wasPressed(input, 'KeyS') || wasPressed(input, 'KeyR')) && ship.ore > 0.5) {
      const value = Math.floor(ship.ore * CONFIG.ORE_PRICE);
      game.log.add(`Sold ${ship.ore.toFixed(0)} ore at Harborlight (+${value} credits)`);
      ship.credits += value;
      ship.ore = 0;
    }
    // Refuel: R tops the tank up, paying per unit.
    if (wasPressed(input, 'KeyR')) {
      const missing = ship.fuelMax - ship.fuel;
      const affordable = Math.floor(ship.credits / CONFIG.FUEL_PRICE);
      const bought = Math.min(missing, affordable);
      if (bought > 0) {
        ship.fuel += bought;
        ship.credits -= bought * CONFIG.FUEL_PRICE;
        game.log.add(`Refuelled +${bought.toFixed(0)} fuel (-${(bought * CONFIG.FUEL_PRICE).toFixed(0)} credits)`);
      } else if (missing <= 0) {
        game.log.add('Fuel tank already full.');
      } else {
        game.log.add('Not enough credits to refuel — sell ore first.');
      }
    }
    // Upgrades: 1 = bigger tank, 2 = longer scan.
    if (wasPressed(input, 'Digit1') && !game.tankBought && ship.credits >= CONFIG.UPGRADE_TANK_COST) {
      ship.credits -= CONFIG.UPGRADE_TANK_COST;
      ship.fuelMax += CONFIG.UPGRADE_TANK_BONUS;
      game.tankBought = true;
      game.log.add(`Upgrade: extended fuel tank (+${CONFIG.UPGRADE_TANK_BONUS} max fuel)`);
    }
    if (wasPressed(input, 'Digit2') && !game.scanBought && ship.credits >= CONFIG.UPGRADE_SCAN_COST) {
      ship.credits -= CONFIG.UPGRADE_SCAN_COST;
      game.scanner.range += CONFIG.SCAN_RANGE_UPGRADE;
      game.scanBought = true;
      game.log.add(`Upgrade: long-range scanner (+${CONFIG.SCAN_RANGE_UPGRADE} range)`);
    }
  }

  // --- win / lose ---
  game.charted = game.world.bodies.reduce((n, b) => n + b.sites.filter((s) => s.scanned).length, 0);
  if (ship.credits >= CONFIG.CREDIT_GOAL) {
    game.phase = 'won';
    game.timeText = fmtTime(game.time);
    game.log.add(`CONTRACT COMPLETE — ${ship.credits.toFixed(0)} credits banked`);
    return;
  }
  if (ship.hull <= 0) {
    game.phase = 'lost';
    game.loseReason = 'Your hull gave out against the rocks of Veyra.';
    return;
  }
  if (ship.fuel <= 0 && !game.docked) {
    ship.strandedTimer += dt;
    game.strandedWarning = CONFIG.STRANDED_SECONDS - ship.strandedTimer;
    if (ship.strandedTimer >= CONFIG.STRANDED_SECONDS) {
      game.phase = 'lost';
      game.loseReason = 'Out of fuel, adrift in the dark between worlds.';
      game.strandedWarning = 0;
      return;
    }
  } else {
    ship.strandedTimer = 0;
    game.strandedWarning = 0;
  }

  logTick(game.log, dt);
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (game.phase === 'title' || game.phase === 'won' || game.phase === 'lost') {
    if (wasPressed(input, 'Enter')) {
      startRun(game);
    }
    logTick(game.log, dt);
  } else if (game.phase === 'play') {
    updatePlay(game, input, dt);
  }

  render(ctx, game, now / 1000);
  endFrame(input);
  requestAnimationFrame(frame);
}

// Expose a little of the state for the play-test harness: the browser
// console (or an automated check) can read window.__ASTRA__ to confirm
// the game actually plays — ship position, resources, log lines, phase.
window.__ASTRA__ = {
  game,
  input,
  version: 'astra-salvage-v2',
};

requestAnimationFrame(frame);
