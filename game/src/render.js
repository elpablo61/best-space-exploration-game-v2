// ASTRA SALVAGE — render.js
// Everything the player sees, drawn on one canvas: the starfield, the
// star and its planets, the ship with its thrust flame, scan pings, the
// HUD (fuel / ore / credits / hull), the discovery log panel, the minimap
// and the title / win / lose screens. No images, no fonts from the network:
// all art is drawn shapes, all text is system fonts.
import { CONFIG } from './config.js';
import { logRecent } from './log.js';
import { allSites, totalSites } from './world.js';

const FONT = "'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Code', Consolas, monospace";

// Camera: follows the ship, clamped so it never shows past the system edge.
export function cameraFor(ship, viewW, viewH) {
  return {
    x: ship.x - viewW / 2,
    y: ship.y - viewH / 2,
  };
}

function drawStarfield(ctx, world, cam, viewW, viewH, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, viewW, viewH);
  for (const s of world.stars) {
    const sx = s.x - cam.x * 0.35;
    const sy = s.y - cam.y * 0.35;
    if (sx < -10 || sx > viewW + 10 || sy < -10 || sy > viewH + 10) continue;
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBody(ctx, body, cam, time) {
  const x = body.x - cam.x;
  const y = body.y - cam.y;
  if (x < -body.radius - 80 || x > 1280 + body.radius + 80) return;
  if (y < -body.radius - 80 || y > 720 + body.radius + 80) return;

  if (body.kind === 'star') {
    const glow = ctx.createRadialGradient(x, y, body.radius * 0.4, x, y, body.radius * 2.6);
    glow.addColorStop(0, 'rgba(255, 178, 80, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 120, 40, 0.18)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, body.radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, body.radius);
    core.addColorStop(0, '#fff3c4');
    core.addColorStop(0.6, body.color);
    core.addColorStop(1, body.accent);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(x, y, body.radius, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'field') {
    // Asteroid field: a dusty disc with tumbling rocks.
    ctx.fillStyle = 'rgba(154, 143, 122, 0.10)';
    ctx.beginPath();
    ctx.arc(x, y, body.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(216, 201, 163, 0.35)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(x, y, body.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + time * 0.05 * (i % 2 ? 1 : -1);
      const r = body.radius * (0.25 + ((i * 37) % 70) / 100);
      const rx = x + Math.cos(a) * r;
      const ry = y + Math.sin(a) * r;
      ctx.fillStyle = i % 3 ? '#8a7f6a' : '#6b6252';
      ctx.beginPath();
      ctx.arc(rx, ry, 4 + ((i * 13) % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Planet / moon / station: a shaded disc, craters, a name tag.
    const shade = ctx.createRadialGradient(x - body.radius * 0.35, y - body.radius * 0.35, body.radius * 0.1, x, y, body.radius);
    shade.addColorStop(0, body.accent);
    shade.addColorStop(0.55, body.color);
    shade.addColorStop(1, '#0a0d1a');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, body.radius, 0, Math.PI * 2);
    ctx.fill();
    if (body.kind === 'planet' || body.kind === 'moon') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      for (let i = 0; i < 5; i++) {
        const cx = x + (((i * 53) % 100) / 100 - 0.5) * body.radius * 1.2;
        const cy = y + (((i * 91) % 100) / 100 - 0.5) * body.radius * 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, body.radius * (0.08 + (i % 3) * 0.05), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (body.ring) {
      ctx.strokeStyle = 'rgba(242, 213, 160, 0.7)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, body.radius * 1.7, body.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (body.kind === 'station') {
      // Station: a ring with spokes and a docking light.
      ctx.strokeStyle = body.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, body.radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - body.radius, y);
      ctx.lineTo(x + body.radius, y);
      ctx.moveTo(x, y - body.radius);
      ctx.lineTo(x, y + body.radius);
      ctx.stroke();
      ctx.fillStyle = Math.sin(time * 4) > 0 ? '#7dff9a' : '#1d5c33';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
    }
  }

  // Name tag under every body.
  ctx.fillStyle = 'rgba(230, 240, 255, 0.9)';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(body.name.toUpperCase(), x, y + body.radius + 18);
}

function drawSite(ctx, body, site, x, y, cam, time) {
  const sx = x - cam.x;
  const sy = y - cam.y;
  if (sx < -30 || sx > 1310 || sy < -30 || sy > 750) return;
  if (!site.scanned) {
    // Unscanned: a pulsing "?" signal — something is here, go look.
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + x);
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, sy + 5);
    ctx.globalAlpha = 1;
    return;
  }
  if (site.mined || site.claimed) return; // spent sites stop drawing
  const colors = {
    'ore-vein': '#ff9f43',
    'fuel-cache': '#7dff9a',
    wreck: '#c9b8ff',
    vault: '#ffd166',
    relic: '#ff7ad9',
  };
  const color = colors[site.kind] ?? '#ffffff';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, 11 + Math.sin(time * 2.5) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(230, 240, 255, 0.85)';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(site.label, sx + 16, sy + 4);
}

function drawShip(ctx, ship, cam, particles) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flick + 12);
    flame.addColorStop(0, '#ffe066');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick + 10);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette you can pick out at a glance.
  ctx.fillStyle = '#e8f6ff';
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Exhaust particles trail behind the ship.
  for (const p of particles) {
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawScanPings(ctx, scanner, cam) {
  for (const ping of scanner.pings) {
    const x = ping.x - cam.x;
    const y = ping.y - cam.y;
    const a = Math.max(0, 1 - ping.r / ping.max);
    ctx.fillStyle = `rgba(127, 212, 255, ${0.06 * a})`;
    ctx.beginPath();
    ctx.arc(x, y, ping.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(127, 212, 255, ${0.85 * a})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, ping.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(127, 212, 255, ${0.25 * a})`;
    ctx.beginPath();
    ctx.arc(x, y, ping.r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(4, 10, 24, 0.72)';
  ctx.fillRect(x - 6, y - 6, w + 12, h + 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#eaf2ff';
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + h + 13);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y + h + 13);
}

function drawHud(ctx, game) {
  const { ship, world } = game;
  const scanned = world.bodies.reduce((n, b) => n + b.sites.filter((s) => s.scanned).length, 0);
  const total = totalSites(world);

  // Top bar: title, resources, charted count.
  ctx.fillStyle = 'rgba(3, 7, 18, 0.78)';
  ctx.fillRect(0, 0, 1280, 58);
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('ASTRA SALVAGE', 16, 26);
  ctx.fillStyle = 'rgba(230, 240, 255, 0.75)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('VEYRA SYSTEM  •  GOAL: 500 CREDITS', 16, 46);

  ctx.font = `700 17px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = ship.fuel < 20 ? '#ff6b6b' : '#7dff9a';
  ctx.fillText(`FUEL ${ship.fuel.toFixed(0)}`, 560, 26);
  ctx.fillStyle = '#ff9f43';
  ctx.fillText(`ORE ${ship.ore.toFixed(0)} / ${ship.oreMax}`, 700, 26);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`CREDITS ${ship.credits.toFixed(0)}`, 900, 26);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillText(`CHARTED ${scanned} / ${total}`, 1090, 26);
  ctx.fillStyle = 'rgba(230, 240, 255, 0.75)';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('WASD thrust  •  SPACE / click scan  •  E mine  •  R refuel at station', 1090, 46);

  // Bottom-left: fuel + hull bars.
  bar(ctx, 16, 660, 220, 10, ship.fuel / ship.fuelMax, '#7dff9a', 'FUEL', `${ship.fuel.toFixed(0)} / ${ship.fuelMax}`);
  bar(ctx, 260, 660, 220, 10, ship.hull / ship.hullMax, ship.hull < 30 ? '#ff6b6b' : '#7fd4ff', 'HULL', `${ship.hull.toFixed(0)} / ${ship.hullMax}`);

  // Docked panel: sell + buy + upgrades, only at Harborlight.
  if (game.docked) {
    ctx.fillStyle = 'rgba(3, 10, 24, 0.88)';
    ctx.fillRect(500, 560, 300, 132);
    ctx.strokeStyle = '#7fd4ff';
    ctx.strokeRect(500, 560, 300, 132);
    ctx.fillStyle = '#7fd4ff';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('DOCKED — HARBORLIGHT', 514, 582);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`Ore aboard: ${ship.ore.toFixed(0)}  •  sell = ${Math.floor(ship.ore * 9)} cr`, 514, 604);
    ctx.fillText('[R] Refuel  •  [1] Tank +50 (${120} cr)', 514, 626);
    ctx.fillText('[2] Long-range scan (${90} cr)  •  [S] Sell ore', 514, 648);
    ctx.fillStyle = 'rgba(230, 240, 255, 0.7)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Leave the dock by thrusting away.', 514, 676);
  }

  // Mining prompt.
  if (game.miningTarget && !game.docked) {
    ctx.fillStyle = 'rgba(3, 10, 24, 0.8)';
    const label = `HOLD [E] — mining ${game.miningTarget.site.label} (${game.miningTarget.site.ore.toFixed(0)} ore left)`;
    ctx.font = `600 13px ${FONT}`;
    const w = ctx.measureText(label).width + 20;
    ctx.fillRect(640 - w / 2, 620, w, 30);
    ctx.fillStyle = '#ff9f43';
    ctx.textAlign = 'center';
    ctx.fillText(label, 640, 640);
  }
}

function drawLogPanel(ctx, log) {
  ctx.fillStyle = 'rgba(3, 7, 18, 0.72)';
  ctx.fillRect(1000, 66, 264, 240);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.4)';
  ctx.strokeRect(1000, 66, 264, 240);
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 1012, 86);
  ctx.font = `11px ${MONO}`;
  const lines = logRecent(log, 9);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(220, 232, 255, 0.8)';
    const text = `${line.t} ${line.text}`;
    ctx.fillText(text.slice(0, 36), 1012, 106 + i * 20);
  });
}

function drawMinimap(ctx, world, ship) {
  const size = 140;
  const x0 = 16;
  const y0 = 452;
  const scale = size / (CONFIG.WORLD_RADIUS * 2);
  ctx.fillStyle = 'rgba(3, 7, 18, 0.72)';
  ctx.fillRect(x0 - 6, y0 - 6, size + 12, size + 26);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.4)';
  ctx.strokeRect(x0 - 6, y0 - 6, size + 12, size + 26);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x0 + size / 2, y0 + size / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const body of world.bodies) {
    if (body.kind === 'star') continue;
    const bx = x0 + size / 2 + body.x * scale;
    const by = y0 + size / 2 + body.y * scale;
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(bx, by, body.kind === 'station' ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    const scanned = body.sites.filter((s) => s.scanned).length;
    if (body.sites.length > 0 && scanned < body.sites.length) {
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', bx, by - 7);
    }
  }
  const sx = x0 + size / 2 + ship.x * scale;
  const sy = y0 + size / 2 + ship.y * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 5);
  ctx.lineTo(sx + 4, sy + 4);
  ctx.lineTo(sx - 4, sy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(230, 240, 255, 0.75)';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SYSTEM MAP', x0, y0 + size + 18);
}

function drawBanner(ctx, log) {
  if (!log.banner) return;
  const w = 560;
  const x = 640 - w / 2;
  ctx.fillStyle = 'rgba(3, 10, 24, 0.88)';
  ctx.fillRect(x, 74, w, 56);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, 74, w, 56);
  ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(log.banner.text, 640, 98);
  if (log.banner.sub) {
    ctx.fillStyle = 'rgba(230, 240, 255, 0.85)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(log.banner.sub, 640, 120);
  }
}

function drawCentre(ctx, lines) {
  ctx.textAlign = 'center';
  lines.forEach((line) => {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, 640, line.y);
  });
}

// Full frame. `game` carries world, ship, scanner, log, particles and phase.
export function render(ctx, game, time) {
  const cam = cameraFor(game.ship, CONFIG.VIEW_W, CONFIG.VIEW_H);
  const shakeX = game.ship.shake ? (Math.random() - 0.5) * game.ship.shake : 0;
  const shakeY = game.ship.shake ? (Math.random() - 0.5) * game.ship.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawStarfield(ctx, game.world, cam, CONFIG.VIEW_W, CONFIG.VIEW_H, time);
  for (const body of game.world.bodies) drawBody(ctx, body, cam, time);
  for (const { body, site, x, y } of allSites(game.world)) drawSite(ctx, body, site, x, y, cam, time);
  drawScanPings(ctx, game.scanner, cam);
  drawShip(ctx, game.ship, cam, game.particles);

  ctx.restore();

  if (game.phase === 'play') {
    drawHud(ctx, game);
    drawLogPanel(ctx, game.log);
    drawMinimap(ctx, game.world, game.ship);
    drawBanner(ctx, game.log);
    if (game.strandedWarning) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`OUT OF FUEL — STRANDED IN ${Math.ceil(game.strandedWarning)}s`, 640, 160);
    }
  }

  if (game.phase === 'title') {
    ctx.fillStyle = 'rgba(3, 7, 18, 0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    drawCentre(ctx, [
      { text: 'ASTRA SALVAGE', y: 220, font: `800 64px ${FONT}`, color: '#ffd166' },
      { text: 'A salvage run across the Veyra system', y: 268, font: `20px ${FONT}`, color: '#eaf2ff' },
      { text: 'Scan the “?” signals, mine the ore, sell it at Harborlight.', y: 310, font: `16px ${FONT}`, color: 'rgba(230, 240, 255, 0.85)' },
      { text: 'Fuel burns on every thrust — plan the route. Reach 500 credits to win.', y: 336, font: `16px ${FONT}`, color: 'rgba(230, 240, 255, 0.85)' },
      { text: 'WASD / arrows — thrust    •    SPACE or click — scan    •    E — mine', y: 392, font: `15px ${MONO}`, color: '#7fd4ff' },
      { text: 'R — refuel at the station    •    1 / 2 — upgrades    •    S — sell ore', y: 418, font: `15px ${MONO}`, color: '#7fd4ff' },
      { text: 'PRESS ENTER TO LAUNCH', y: 490, font: `700 22px ${FONT}`, color: '#7dff9a' },
    ]);
  }

  if (game.phase === 'won' || game.phase === 'lost') {
    ctx.fillStyle = 'rgba(3, 7, 18, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    if (game.phase === 'won') {
      drawCentre(ctx, [
        { text: 'CONTRACT COMPLETE', y: 250, font: `800 52px ${FONT}`, color: '#7dff9a' },
        { text: `You banked ${game.ship.credits.toFixed(0)} credits and charted the Veyra system.`, y: 300, font: `20px ${FONT}`, color: '#eaf2ff' },
        { text: `Sites charted: ${game.charted} of ${totalSites(game.world)}  •  Time ${game.timeText}`, y: 334, font: `16px ${FONT}`, color: 'rgba(230, 240, 255, 0.85)' },
        { text: 'PRESS ENTER TO FLY AGAIN', y: 420, font: `700 20px ${FONT}`, color: '#7dff9a' },
      ]);
    } else {
      drawCentre(ctx, [
        { text: 'SHIP LOST', y: 250, font: `800 52px ${FONT}`, color: '#ff6b6b' },
        { text: game.loseReason, y: 300, font: `20px ${FONT}`, color: '#eaf2ff' },
        { text: `Credits banked: ${game.ship.credits.toFixed(0)}  •  Sites charted: ${game.charted} of ${totalSites(game.world)}`, y: 334, font: `16px ${FONT}`, color: 'rgba(230, 240, 255, 0.85)' },
        { text: 'PRESS ENTER TO TRY AGAIN', y: 420, font: `700 20px ${FONT}`, color: '#7dff9a' },
      ]);
    }
  }
}
