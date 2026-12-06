// ASTRA SALVAGE — config.js
// Every tuning number for the game lives here, so a balance pass touches
// one file and nothing else. Units: world units for distance, units/s for
// speed, seconds for time, credits for money.
export const CONFIG = {
  // Canvas the game draws into (the page sizes it to the window; the game
  // keeps this logical size and letterboxes).
  VIEW_W: 1280,
  VIEW_H: 720,

  // World: one star system, 4200 world units across.
  WORLD_RADIUS: 4200,
  SEED: 7,

  // Ship.
  SHIP_THRUST: 260, // acceleration while a thrust key is held
  SHIP_MAX_SPEED: 420,
  SHIP_DRAG: 0.12, // gentle space drag so drift decays instead of lasting forever
  SHIP_RADIUS: 14,
  FUEL_MAX: 100,
  FUEL_BURN: 3.2, // fuel per second of full thrust
  FUEL_START: 80,
  HULL_MAX: 100,
  HULL_START: 100,

  // Collisions: hitting a body faster than this hurts the hull.
  IMPACT_SPEED: 140, // above this, hull damage starts
  IMPACT_DAMAGE: 0.22, // hull lost per unit of speed over IMPACT_SPEED

  // Scan: a ping that expands from the ship and reveals nearby sites.
  SCAN_RADIUS: 520,
  SCAN_COOLDOWN: 1.6, // seconds between pings
  SCAN_RANGE_UPGRADE: 260,

  // Mining: hold E near a scanned site.
  MINE_RANGE: 90,
  MINE_RATE: 6, // ore per second
  ORE_HOLD_MAX: 40,

  // Economy at Harborlight station.
  ORE_PRICE: 9, // credits per unit of ore sold
  FUEL_PRICE: 0.9, // credits per unit of fuel bought
  DOCK_RANGE: 110, // distance from the station centre that counts as docked
  DOCK_SPEED: 60, // must be slower than this to dock

  // Upgrades sold at the station (keys 1 and 2 while docked).
  UPGRADE_TANK_COST: 120, // +50 max fuel
  UPGRADE_TANK_BONUS: 50,
  UPGRADE_SCAN_COST: 90, // +260 scan radius

  // Win / lose.
  CREDIT_GOAL: 500, // reach this many credits to win
  STRANDED_SECONDS: 15, // out of fuel and adrift this long = lost

  // Presentation.
  LOG_MAX_LINES: 9,
  BANNER_SECONDS: 3.2,
};
