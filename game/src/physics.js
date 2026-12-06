// ASTRA SALVAGE — physics.js
// The ship's motion: thrust, drift, drag, gentle gravity from the star and
// the big planets, and hard-impact damage when it slams into a body.
import { CONFIG } from './config.js';

export function makeShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // facing up
    fuel: CONFIG.FUEL_START,
    fuelMax: CONFIG.FUEL_MAX,
    hull: CONFIG.HULL_START,
    hullMax: CONFIG.HULL_MAX,
    ore: 0,
    oreMax: CONFIG.ORE_HOLD_MAX,
    credits: 0,
    thrusting: false,
    shake: 0, // screen shake, decays each frame
    strandedTimer: 0,
  };
}

const clampSpeed = (ship) => {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * CONFIG.SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * CONFIG.SHIP_MAX_SPEED;
  }
  return speed;
};

// One physics step. `thrust` is {x, y} in [-1, 1] from the input layer.
// Returns an object describing what happened this step (impact or none).
export function stepShip(ship, world, thrust, dt) {
  const result = { impact: null };

  // Thrust burns fuel; no fuel, no thrust — drift is all that is left.
  const wantThrust = (thrust.x !== 0 || thrust.y !== 0) && ship.fuel > 0;
  ship.thrusting = wantThrust;
  if (wantThrust) {
    const len = Math.hypot(thrust.x, thrust.y) || 1;
    const nx = thrust.x / len;
    const ny = thrust.y / len;
    ship.vx += nx * CONFIG.SHIP_THRUST * dt;
    ship.vy += ny * CONFIG.SHIP_THRUST * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - CONFIG.FUEL_BURN * dt);
  }

  // Gentle gravity: the star pulls, the gas giant pulls a little.
  for (const body of world.bodies) {
    const pull = body.kind === 'star' ? 52000 : body.kind === 'planet' && body.radius > 150 ? 9000 : 0;
    if (!pull) continue;
    const dx = body.x - ship.x;
    const dy = body.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const g = pull / Math.max(d2, body.radius * body.radius);
    ship.vx += (dx / d) * g * dt;
    ship.vy += (dy / d) * g * dt;
  }

  // Drag keeps drift from lasting forever.
  const drag = Math.exp(-CONFIG.SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Stay inside the system; the edge pushes back softly.
  const dist = Math.hypot(ship.x, ship.y);
  if (dist > CONFIG.WORLD_RADIUS) {
    ship.x = (ship.x / dist) * CONFIG.WORLD_RADIUS;
    ship.y = (ship.y / dist) * CONFIG.WORLD_RADIUS;
    ship.vx *= -0.4;
    ship.vy *= -0.4;
  }

  // Collisions with bodies: bounce off, and fast hits damage the hull.
  const speedBefore = clampSpeed(ship);
  for (const body of world.bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const d = Math.hypot(dx, dy);
    const min = body.radius + CONFIG.SHIP_RADIUS;
    if (d < min && d > 0.001) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = body.x + nx * min;
      ship.y = body.y + ny * min;
      // Reflect the velocity component heading into the body.
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.7 * into * nx;
        ship.vy -= 1.7 * into * ny;
      }
      const impactSpeed = Math.max(speedBefore, Math.abs(into));
      if (impactSpeed > CONFIG.IMPACT_SPEED) {
        const damage = (impactSpeed - CONFIG.IMPACT_SPEED) * CONFIG.IMPACT_DAMAGE;
        ship.hull = Math.max(0, ship.hull - damage);
        ship.shake = Math.min(18, 6 + damage * 0.4);
        result.impact = { body: body.name, speed: impactSpeed, damage };
      } else {
        ship.shake = Math.max(ship.shake, 3);
      }
    }
  }

  ship.shake = Math.max(0, ship.shake - 30 * dt);
  return result;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Distance from the ship to a body centre, minus the body's radius:
// how far the ship is from actually touching it.
export function distanceToBody(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y) - body.radius;
}
