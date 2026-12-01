// Emberfall Vale — all canvas drawing: the valley, its trees and pond, the
// player, wolves, campfires and shelter, the day/night light, and the HUD
// (health, hunger, day clock, inventory, craft buttons, messages, screens).

import { BUTTONS, BUILD, FONT, NODE, PALETTE, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Camera: top-left of the world area shown on the 1280x720 screen. */
export function cameraFor(player) {
  return {
    x: clamp(player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function bar(ctx, x, y, w, h, fraction, colour, label) {
  ctx.fillStyle = PALETTE.barBack;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(fraction, 0, 1), h - 4);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 1.4 + node.wobble) * 2;
  ctx.fillStyle = PALETTE.treeTrunk;
  ctx.fillRect(node.x - 4, node.y - 6, 8, 26);
  ctx.fillStyle = node.hits > 0 ? PALETTE.treeCanopy : '#5a6b4a';
  ctx.beginPath();
  ctx.arc(node.x + sway, node.y - 26, 26, 0, Math.PI * 2);
  ctx.arc(node.x - 14 + sway, node.y - 12, 18, 0, Math.PI * 2);
  ctx.arc(node.x + 14 + sway, node.y - 12, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.treeCanopyLight;
  ctx.beginPath();
  ctx.arc(node.x - 8 + sway, node.y - 32, 10, 0, Math.PI * 2);
  ctx.fill();
  if (node.hits > 0 && node.hits < node.maxHits) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${node.hits}/${node.maxHits}`, node.x, node.y - 56);
  }
}

function drawRock(ctx, node) {
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.ellipse(node.x, node.y + 4, 26, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.ellipse(node.x - 3, node.y, 20, 13, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9b9c0';
  ctx.beginPath();
  ctx.ellipse(node.x - 8, node.y - 5, 7, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, node, time) {
  const bob = Math.sin(time * 2 + node.wobble) * 1.5;
  ctx.fillStyle = PALETTE.bush;
  ctx.beginPath();
  ctx.arc(node.x - 10, node.y + bob, 13, 0, Math.PI * 2);
  ctx.arc(node.x + 10, node.y + bob, 13, 0, Math.PI * 2);
  ctx.arc(node.x, node.y - 8 + bob, 14, 0, Math.PI * 2);
  ctx.fill();
  if (node.hits > 0) {
    ctx.fillStyle = PALETTE.berry;
    for (const [dx, dy] of [[-10, -4], [8, -10], [2, 2], [-2, -14]]) {
      ctx.beginPath();
      ctx.arc(node.x + dx, node.y + dy + bob, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrassNode(ctx, node, time) {
  ctx.strokeStyle = PALETTE.grassTuft;
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    const bend = Math.sin(time * 1.8 + node.wobble + i) * 3;
    ctx.beginPath();
    ctx.moveTo(node.x + i * 7, node.y + 6);
    ctx.quadraticCurveTo(node.x + i * 7 + bend, node.y - 8, node.x + i * 7 + bend * 1.6, node.y - 16);
    ctx.stroke();
  }
}

function drawNode(ctx, node, time) {
  if (node.hits <= 0) {
    // A stump / bare patch while it regrows.
    ctx.fillStyle = '#7a5c38';
    ctx.beginPath();
    ctx.ellipse(node.x, node.y + 4, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (node.kind === 'tree') drawTree(ctx, node, time);
  else if (node.kind === 'rock') drawRock(ctx, node);
  else if (node.kind === 'bush') drawBush(ctx, node, time);
  else drawGrassNode(ctx, node, time);
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.sin(time * 10) * 2 : Math.sin(time * 2) * 1;
  const blink = player.hurtTimer > 0 && Math.floor(time * 16) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 22 + bob);
  ctx.lineTo(player.x - 14, player.y + 14);
  ctx.lineTo(player.x + 14, player.y + 14);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = PALETTE.playerHood;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 16 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath();
  ctx.arc(player.x + player.facing * 3, player.y - 15 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Walking stick, raised while swinging.
  ctx.strokeStyle = '#5d4126';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const swing = player.swingTimer > 0 ? -0.9 : 0.25;
  ctx.moveTo(player.x + player.facing * 12, player.y + 8);
  ctx.lineTo(player.x + player.facing * 12 + Math.cos(swing) * 18, player.y + 8 + Math.sin(swing) * 18 - 14);
  ctx.stroke();
  ctx.restore();
  // Gather progress ring.
  if (player.gatherTarget) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 30, 12, -Math.PI / 2, -Math.PI / 2 + (1 - player.gatherTimer / 0.45) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawWolf(ctx, wolf, time) {
  const bob = Math.sin(time * 9 + wolf.howl) * 2;
  // A faint red menace-glow under the wolf, so the threat reads even at night.
  const menace = ctx.createRadialGradient(wolf.x, wolf.y, 4, wolf.x, wolf.y, 42);
  menace.addColorStop(0, 'rgba(255, 60, 40, 0.22)');
  menace.addColorStop(1, 'rgba(255, 60, 40, 0)');
  ctx.fillStyle = menace;
  ctx.beginPath();
  ctx.arc(wolf.x, wolf.y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.hurtTimer > 0 ? '#a8a8b5' : PALETTE.wolf;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + bob, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout.
  const dir = wolf.x < 900 ? 1 : -1;
  ctx.beginPath();
  ctx.arc(wolf.x + dir * 18, wolf.y - 6 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.beginPath();
  ctx.moveTo(wolf.x + dir * 12, wolf.y - 12 + bob);
  ctx.lineTo(wolf.x + dir * 16, wolf.y - 20 + bob);
  ctx.lineTo(wolf.x + dir * 20, wolf.y - 11 + bob);
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wolf.x - dir * 18, wolf.y - 2 + bob);
  ctx.quadraticCurveTo(wolf.x - dir * 30, wolf.y - 8 + bob, wolf.x - dir * 26, wolf.y - 16 + bob);
  ctx.stroke();
  // Eyes glow at night.
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath();
  ctx.arc(wolf.x + dir * 21, wolf.y - 8 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + bob, 20, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCampfire(ctx, fire, time) {
  ctx.fillStyle = '#6e6e75';
  for (const [dx, dy] of [[-12, 6], [12, 6], [0, 10], [-6, 10], [6, 10]]) {
    ctx.beginPath();
    ctx.ellipse(fire.x + dx, fire.y + dy, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(fire.x - 14, fire.y + 2, 28, 4);
  ctx.fillRect(fire.x - 14, fire.y + 2, 28, 4);
  const flicker = 1 + Math.sin(time * 11 + fire.flame) * 0.18 + Math.sin(time * 23) * 0.08;
  ctx.fillStyle = PALETTE.fireOuter;
  ctx.beginPath();
  ctx.moveTo(fire.x, fire.y - 26 * flicker);
  ctx.quadraticCurveTo(fire.x + 12, fire.y - 6, fire.x, fire.y + 4);
  ctx.quadraticCurveTo(fire.x - 12, fire.y - 6, fire.x, fire.y - 26 * flicker);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireMid;
  ctx.beginPath();
  ctx.moveTo(fire.x, fire.y - 18 * flicker);
  ctx.quadraticCurveTo(fire.x + 8, fire.y - 4, fire.x, fire.y + 4);
  ctx.quadraticCurveTo(fire.x - 8, fire.y - 4, fire.x, fire.y - 18 * flicker);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.arc(fire.x, fire.y - 2, 5 * flicker, 0, Math.PI * 2);
  ctx.fill();
}

function drawShelter(ctx, shelter) {
  ctx.fillStyle = PALETTE.shelterWood;
  ctx.fillRect(shelter.x - 34, shelter.y + 8, 68, 6);
  ctx.fillStyle = PALETTE.shelterCloth;
  ctx.beginPath();
  ctx.moveTo(shelter.x - 36, shelter.y + 10);
  ctx.lineTo(shelter.x, shelter.y - 34);
  ctx.lineTo(shelter.x + 36, shelter.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6b3a';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 14, shelter.y + 10);
  ctx.lineTo(shelter.x, shelter.y - 12);
  ctx.lineTo(shelter.x + 14, shelter.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1f10';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 10, shelter.y + 10);
  ctx.lineTo(shelter.x, shelter.y - 8);
  ctx.lineTo(shelter.x + 10, shelter.y + 10);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, torch, time) {
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(torch.x - 2, torch.y - 4, 4, 20);
  const flicker = 1 + Math.sin(time * 13 + torch.flame) * 0.2;
  ctx.fillStyle = PALETTE.torchFlame;
  ctx.beginPath();
  ctx.arc(torch.x, torch.y - 10, 6 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.arc(torch.x, torch.y - 10, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** The day clock: a small dial with a sun/moon travelling across it. */
function drawClock(ctx, state) {
  const cx = 640;
  const cy = 32;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(cx - 150, 8, 300, 48, 10);
  ctx.fill();
  const phaseName = { day: 'DAY', dusk: 'DUSK', night: 'NIGHT', dawn: 'DAWN' }[state.phase];
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${state.day}  ·  ${phaseName}`, cx - 40, 32);
  // Dial.
  ctx.strokeStyle = PALETTE.hudMuted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + 96, 32, 16, Math.PI, 0);
  ctx.stroke();
  const angle = Math.PI + state.timeOfDay * Math.PI;
  const sx = cx + 96 + Math.cos(angle) * 16;
  const sy = 32 - Math.sin(angle) * 16;
  ctx.fillStyle = state.phase === 'night' ? '#e8e4d0' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state, world) {
  const p = state.player;
  const inv = state.inventory;
  // Top bar.
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(0, 0, VIEW.width, 64, 0);
  ctx.fill();
  bar(ctx, 16, 12, 230, 18, p.health / 100, PALETTE.barHealth, `HP ${Math.ceil(p.health)}`);
  bar(ctx, 16, 36, 230, 18, p.hunger / 100, PALETTE.barHunger, `FOOD ${Math.ceil(p.hunger)}`);
  drawClock(ctx, state);
  // Score and objective, top right.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${state.score}`, 1264, 22);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `13px ${FONT}`;
  const goal = world.hasShelter()
    ? `Survive ${Math.max(0, 3 - state.nightsSurvived)} more night(s)`
    : 'Build a shelter, then survive 3 nights';
  ctx.fillText(goal, 1264, 44);
  // Inventory strip, bottom left.
  const items = [
    ['#8a5a33', 'Wood', inv.wood], ['#8d8d94', 'Stone', inv.stone],
    ['#c94f6d', 'Berry', inv.berry], ['#c9d66b', 'Fiber', inv.fiber],
  ];
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(12, 656, 300, 52, 10);
  ctx.fill();
  items.forEach(([colour, label, count], i) => {
    const x = 24 + i * 74;
    ctx.fillStyle = colour;
    ctx.fillRect(x, 664, 16, 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 664, 16, 16);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(count), x + 22, 676);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(label, x, 698);
  });
  // Craft buttons, right side.
  const defs = [
    ['campfire', 'Campfire  [1]', '5 wood  2 stone'],
    ['shelter', 'Shelter  [2]', '8 wood  4 fiber'],
    ['torch', 'Torch  [3]', '2 wood  1 fiber'],
    ['eat', 'Eat berry  [Q]', `${inv.berry} left`],
  ];
  defs.forEach(([id, label, cost], i) => {
    const b = BUTTONS[i];
    const affordable = id === 'eat' ? inv.berry > 0 : world.canAfford(id);
    ctx.fillStyle = affordable ? 'rgba(60, 90, 50, 0.85)' : 'rgba(40, 40, 40, 0.8)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = affordable ? '#8fbf6f' : '#555';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = affordable ? PALETTE.hudText : PALETTE.hudMuted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, b.x + 10, b.y + 17);
    ctx.font = `12px ${FONT}`;
    ctx.fillText(cost, b.x + 10, b.y + 35);
  });
  // Controls hint.
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · E gather · Space swing · P pause · M sound', 16, 646);
  // Toast message.
  if (state.messageTimer > 0 && state.message) {
    ctx.fillStyle = 'rgba(12, 18, 12, 0.8)';
    ctx.font = `14px ${FONT}`;
    const w = ctx.measureText(state.message).width + 24;
    ctx.beginPath();
    ctx.roundRect((VIEW.width - w) / 2, 76, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 92);
  }
}

function drawOverlay(ctx, state, screen) {
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(8, 14, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('EMBERFALL VALE', VIEW.width / 2, 250);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `22px ${FONT}`;
    ctx.fillText('A survival game — gather, build, and outlast three nights', VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('WASD / arrows to walk · E to gather · Space to swing your stick', VIEW.width / 2, 350);
    ctx.fillText('1 campfire · 2 shelter · 3 torch · Q eat a berry · P pause', VIEW.width / 2, 380);
    ctx.fillStyle = '#ffd23f';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Click or press any key to begin', VIEW.width / 2, 440);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('Wolves hunt at night. Fire keeps them back. Hunger never sleeps.', VIEW.width / 2, 480);
    return;
  }
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    const won = screen === SCREEN_WIN;
    ctx.fillStyle = won ? 'rgba(20, 40, 16, 0.78)' : 'rgba(30, 8, 8, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = won ? '#ffd23f' : '#ff6b5e';
    ctx.font = `bold 56px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(won ? 'YOU SURVIVED THE VALE' : 'THE VALE CLAIMS YOU', VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(
      won
        ? `Three nights, a warm fire and a roof of your own. Score ${state.score}.`
        : `You lasted ${state.day} day(s), gathered ${state.gathered} things, downed ${state.wolvesDown} wolf(ves). Score ${state.score}.`,
      VIEW.width / 2, 350,
    );
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Press R to play again', VIEW.width / 2, 400);
  }
}

/** Draw one frame. `screen` is title / play / over / win. */
export function draw(ctx, world, screen, time) {
  const state = world.state;
  const camera = cameraFor(state.player);
  const scaleX = ctx.canvas.width / VIEW.width;
  const scaleY = ctx.canvas.height / VIEW.height;
  ctx.save();
  ctx.scale(scaleX, scaleY);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  // Ground: two-tone grass checker with dry patches.
  const tile = 120;
  for (let ty = 0; ty < WORLD.height / tile; ty += 1) {
    for (let tx = 0; tx < WORLD.width / tile; tx += 1) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
      ctx.fillRect(tx * tile - camera.x, ty * tile - camera.y, tile, tile);
    }
  }
  ctx.fillStyle = 'rgba(168, 176, 96, 0.25)';
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 397) % WORLD.width) - camera.x;
    const y = ((i * 251) % WORLD.height) - camera.y;
    ctx.beginPath();
    ctx.ellipse(x, y, 90, 46, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pond.
  const pond = world.pond();
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.beginPath();
  ctx.ellipse(pond.x - camera.x, pond.y - camera.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(pond.x - camera.x, pond.y - camera.y, pond.rx - 14, pond.ry - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - camera.x, pond.y - camera.y, pond.rx - 40, pond.ry - 26, 0, 0.3, 2.2);
  ctx.stroke();

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  // Decorations under everything.
  for (const d of state.decorations) {
    if (d.kind === 'flower') {
      ctx.fillStyle = d.shade < 0.5 ? '#e8a2c0' : '#f2d16b';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(90, 140, 60, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + 2, d.y - 8);
      ctx.stroke();
    }
  }
  // Buildings, nodes and creatures, sorted by y so nearer things overlap.
  const drawables = [];
  for (const b of state.built) drawables.push({ y: b.y, draw: () => {
    if (b.kind === 'campfire') drawCampfire(ctx, b, time);
    else if (b.kind === 'shelter') drawShelter(ctx, b);
    else drawTorch(ctx, b, time);
  } });
  for (const node of state.nodes) drawables.push({ y: node.y, draw: () => drawNode(ctx, node, time) });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // Nearest-node hint ring.
  const near = world.nearestNode(78);
  if (near && screen === SCREEN_PLAY) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(near.x, near.y + 8, 30, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`E — ${NODE[near.kind].label}`, near.x, near.y - 62);
  }
  ctx.restore();

  // Night light: campfires and torches glow through the dark.
  const darkness = state.phase === 'night' ? 0.55 : state.phase === 'dusk' ? 0.22 : state.phase === 'dawn' ? 0.1 : 0;
  if (darkness > 0) {
    ctx.fillStyle = state.phase === 'dusk' ? PALETTE.duskTint : state.phase === 'dawn' ? PALETTE.dawnTint : PALETTE.nightTint;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.phase === 'night') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const fire of [...world.campfires(), ...world.torches()]) {
        const radius = fire.kind === 'campfire' ? 190 : 110;
        const gradient = ctx.createRadialGradient(
          fire.x - camera.x, fire.y - camera.y, 10,
          fire.x - camera.x, fire.y - camera.y, radius,
        );
        gradient.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(fire.x - camera.x, fire.y - camera.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  // Rain streaks.
  if (state.rain > 0) {
    ctx.strokeStyle = `rgba(180, 210, 240, ${0.35 * state.rain})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i += 1) {
      const x = ((i * 173 + time * 220) % (VIEW.width + 40)) - 20;
      const y = ((i * 97 + time * 480) % (VIEW.height + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }

  drawHud(ctx, state, world);
  drawOverlay(ctx, state, screen);
  ctx.restore();
}
