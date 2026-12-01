// Emberfall Vale — the screenshot scenes behind ?shot=day|night|craft|dawn.
// Each scene plays the real rules forward from a fresh seeded world, steered by
// a simple autopilot (walk to the nearest useful node, gather it, build when
// affordable, eat when hungry, swing at close wolves, run to the fire at night),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.

import { PLAYER } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

// The fixed step the autopilot uses (the same 60 Hz step as the live game).
const STEP = 1 / 60;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Move direction toward (tx, ty), or {mx: 0, my: 0} when already there. */
function toward(world, tx, ty) {
  const p = world.state.player;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const length = Math.hypot(dx, dy);
  if (length < 12) return { mx: 0, my: 0 };
  return { mx: dx / length, my: dy / length };
}

/**
 * One autopilot decision: where to walk, whether to gather, swing, eat or
 * build. It prefers: eat when starving, fight a close wolf, shelter the fire
 * at night, gather the nearest node, build a campfire then a shelter.
 */
function autopilot(world) {
  const s = world.state;
  const p = s.player;
  const input = { mx: 0, my: 0, gather: false, swing: false, eat: false, build: null };

  if (s.inventory.berry > 0 && p.hunger < 35) input.eat = true;
  const wolf = world.nearestWolf(PLAYER.swingRange);
  if (wolf) {
    input.swing = true;
    return input;
  }
  const closeWolf = world.nearestWolf(260);
  if (closeWolf && s.phase === 'night' && world.campfires().length > 0) {
    const fire = world.campfires()[0];
    return { ...input, ...toward(world, fire.x, fire.y) };
  }
  if (closeWolf && s.phase === 'night') {
    return { ...input, ...toward(world, p.x + (p.x - closeWolf.x), p.y + (p.y - closeWolf.y)) };
  }
  if (!world.hasShelter() && world.canAfford('shelter')) {
    input.build = 'shelter';
    return input;
  }
  if (world.campfires().length === 0 && world.canAfford('campfire')) {
    input.build = 'campfire';
    return input;
  }
  if (world.campfires().length === 0 && world.torches().length === 0 && world.canAfford('torch')) {
    input.build = 'torch';
    return input;
  }
  const node = world.nearestNode(600);
  if (node) {
    const d = distance(p.x, p.y, node.x, node.y);
    if (d < PLAYER.gatherRange) input.gather = true;
    else return { ...input, ...toward(world, node.x, node.y) };
  }
  return input;
}

/** Run the world forward for `seconds`, steering with the autopilot. */
function playFor(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world));
    if (events & EVENT_OVER || events & EVENT_WIN) break;
  }
}

/**
 * Frame the shot on the buildings the autopilot raised: stand the player
 * beside the campfire (or shelter), so the fire, the shelter and the player
 * are all in the same 1280x720 frame. For night scenes, also bring one wolf
 * into the frame at the edge of the firelight, where the threat reads.
 * This only moves things the real game already made; it draws nothing new.
 */
function frameScene(world, withWolf) {
  const s = world.state;
  const fires = world.campfires();
  const shelters = s.built.filter((b) => b.kind === 'shelter');
  const anchor = fires[0] ?? shelters[0];
  if (anchor) {
    s.player.x = Math.min(anchor.x + 110, 1760);
    s.player.y = Math.min(anchor.y + 70, 1160);
    s.player.facing = -1;
  }
  if (withWolf) {
    if (s.wolves.length === 0) world.spawnWolf();
    const wolf = s.wolves[0];
    const base = fires[0] ?? { x: s.player.x, y: s.player.y };
    wolf.x = Math.min(base.x + 205, 1760);
    wolf.y = Math.min(base.y + 35, 1160);
    wolf.fleeing = false;
  }
  s.messageTimer = 999;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: day (gathering in daylight), night (wolves at the campfire),
 * craft (shelter built, berry harvest), dawn (third morning, shelter safe).
 */
export function stageShot(name, world) {
  const seeds = { day: 11, night: 23, craft: 37, dawn: 51 };
  world.reset(seeds[name] ?? 11);

  if (name === 'night') {
    playFor(world, 46); // into dusk/night with a fire lit
    world.state.message = 'Night falls — a wolf circles the firelight.';
    frameScene(world, true);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'craft') {
    playFor(world, 95); // shelter up, berries in hand, daylight
    world.state.message = 'Shelter raised — now stock up before dark.';
    frameScene(world, false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dawn') {
    playFor(world, 175); // third morning: shelter, fire, full pack
    world.state.message = 'Third morning in the vale — one night left.';
    frameScene(world, false);
    const s = world.state;
    if (s.status === 'won') return { screen: SCREEN_WIN };
    if (s.status === 'over') return { screen: SCREEN_OVER };
    return { screen: SCREEN_PLAY };
  }
  // Default: day — a fresh morning of gathering, shown as live play (the
  // title screen stays for real players; the cover shows the game itself).
  playFor(world, 14);
  world.state.message = 'Gather wood, stone and berries — build before nightfall.';
  frameScene(world, false);
  return { screen: SCREEN_PLAY };
}

// Re-exported so main.js can share the step size without importing config twice.
export const SHOT_STEP = STEP;
