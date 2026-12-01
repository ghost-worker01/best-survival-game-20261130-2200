// Emberfall Vale — the world simulation: player, resources, wolves, buildings,
// the day/night cycle and the win/lose rules. No drawing happens here; render.js
// reads this state. Every step is a fixed dt so replays are deterministic.

import {
  BUILD,
  DAY_LENGTH,
  EAT,
  NIGHTS_TO_WIN,
  NODE,
  PHASES,
  PLAYER,
  WOLF,
  WORLD,
} from './config.js';
import { makeRandom, randomInt, randomRange } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GATHERED = 1;
export const EVENT_BUILT = 2;
export const EVENT_HURT = 4;
export const EVENT_WOLF_DOWN = 8;
export const EVENT_ATE = 16;
export const EVENT_DAY = 32;
export const EVENT_WIN = 64;
export const EVENT_OVER = 128;

const POND = { x: 320, y: 260, rx: 190, ry: 115 };

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** A fresh, empty state object (filled in by reset). */
export function freshState() {
  return {
    seed: 1,
    rng: makeRandom(1),
    time: 0, // seconds since the game started
    day: 1,
    timeOfDay: 0.08, // 0..1 through the current day
    phase: 'day',
    rain: 0, // 0..1 strength of the current rain
    rainTimer: 0,
    player: {
      x: WORLD.width / 2, y: WORLD.height / 2,
      facing: 1, moving: false,
      health: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
      swingTimer: 0, swingCooldown: 0, hurtTimer: 0,
      gatherTarget: null, gatherTimer: 0,
    },
    inventory: { wood: 0, stone: 0, berry: 2, fiber: 0 },
    gathered: 0,
    built: [],
    wolves: [],
    nodes: [],
    decorations: [],
    score: 0,
    wolvesDown: 0,
    nightsSurvived: 0,
    sawNight: false,
    status: 'playing', // playing | won | over
    message: '',
    messageTimer: 0,
    wolvesSpawnedTonight: 0,
  };
}

export class World {
  constructor() {
    this.state = freshState();
  }

  /** Start a new game. A fixed seed replays the same world; no seed = fresh luck. */
  reset(seed) {
    const fixed = Number.isInteger(seed) ? seed : Math.floor(Math.random() * 1e9);
    this.state = freshState();
    const s = this.state;
    s.seed = fixed;
    s.rng = makeRandom(fixed);
    this.spawnNodes();
    this.spawnDecorations();
    s.message = 'Gather wood, stone and berries — build a shelter before nightfall.';
    s.messageTimer = 6;
  }

  spawnNodes() {
    const s = this.state;
    const kinds = [
      ['tree', 26], ['rock', 14], ['bush', 12], ['grass', 18],
    ];
    for (const [kind, count] of kinds) {
      for (let i = 0; i < count; i += 1) {
        const node = this.freeSpot(46);
        s.nodes.push({
          kind, x: node.x, y: node.y,
          hits: NODE[kind].hits, maxHits: NODE[kind].hits,
          wobble: s.rng() * Math.PI * 2,
        });
      }
    }
  }

  spawnDecorations() {
    const s = this.state;
    for (let i = 0; i < 90; i += 1) {
      const spot = this.freeSpot(20);
      s.decorations.push({ x: spot.x, y: spot.y, kind: s.rng() < 0.5 ? 'flower' : 'tuft', shade: s.rng() });
    }
  }

  /** A random spot that is not in the pond and not on top of the player start. */
  freeSpot(margin) {
    const s = this.state;
    for (let tries = 0; tries < 60; tries += 1) {
      const x = randomRange(s.rng, margin, WORLD.width - margin);
      const y = randomRange(s.rng, margin, WORLD.height - margin);
      const inPond = ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 < 1.15;
      const nearStart = distance(x, y, WORLD.width / 2, WORLD.height / 2) < 120;
      if (!inPond && !nearStart) return { x, y };
    }
    return { x: WORLD.width / 2 + 200, y: WORLD.height / 2 };
  }

  phaseAt(timeOfDay) {
    if (timeOfDay < PHASES.day[1]) return 'day';
    if (timeOfDay < PHASES.dusk[1]) return 'dusk';
    if (timeOfDay < PHASES.night[1]) return 'night';
    return 'dawn';
  }

  isNight() {
    return this.state.phase === 'night' || this.state.phase === 'dusk';
  }

  /** The nearest living resource node to the player, or null. */
  nearestNode(maxDistance) {
    const s = this.state;
    let best = null;
    let bestDistance = maxDistance;
    for (const node of s.nodes) {
      if (node.hits <= 0) continue;
      const d = distance(s.player.x, s.player.y, node.x, node.y);
      if (d < bestDistance) { bestDistance = d; best = node; }
    }
    return best;
  }

  /** The nearest wolf to the player, or null. */
  nearestWolf(maxDistance) {
    const s = this.state;
    let best = null;
    let bestDistance = maxDistance;
    for (const wolf of s.wolves) {
      const d = distance(s.player.x, s.player.y, wolf.x, wolf.y);
      if (d < bestDistance) { bestDistance = d; best = wolf; }
    }
    return best;
  }

  campfires() {
    return this.state.built.filter((b) => b.kind === 'campfire');
  }

  torches() {
    return this.state.built.filter((b) => b.kind === 'torch');
  }

  hasShelter() {
    return this.state.built.some((b) => b.kind === 'shelter');
  }

  canAfford(kind) {
    const cost = BUILD[kind];
    const inv = this.state.inventory;
    return inv.wood >= cost.wood && inv.stone >= cost.stone
      && inv.fiber >= cost.fiber && inv.berry >= cost.berry;
  }

  /** Try to build at the player's side. Returns true when it was built. */
  build(kind) {
    const s = this.state;
    if (s.status !== 'playing' || !this.canAfford(kind)) return false;
    const cost = BUILD[kind];
    s.inventory.wood -= cost.wood;
    s.inventory.stone -= cost.stone;
    s.inventory.fiber -= cost.fiber;
    s.inventory.berry -= cost.berry;
    const angle = s.rng() * Math.PI * 2;
    const spot = {
      kind,
      x: clamp(s.player.x + Math.cos(angle) * 64, 40, WORLD.width - 40),
      y: clamp(s.player.y + Math.sin(angle) * 64, 40, WORLD.height - 40),
      lit: kind !== 'shelter',
      flame: s.rng() * Math.PI * 2,
    };
    s.built.push(spot);
    s.score += kind === 'shelter' ? 50 : 25;
    this.say(kind === 'shelter'
      ? 'Shelter raised! One safe roof against the night.'
      : kind === 'campfire'
        ? 'Campfire lit — its light keeps the wolves back.'
        : 'Torch planted. Wolves hate the flame.');
    return true;
  }

  /** Eat one berry if any are carried. Returns true when eaten. */
  eat() {
    const s = this.state;
    if (s.status !== 'playing' || s.inventory.berry <= 0) return false;
    s.inventory.berry -= 1;
    s.player.hunger = Math.min(PLAYER.maxHunger, s.player.hunger + EAT.hunger);
    s.player.health = Math.min(PLAYER.maxHealth, s.player.health + EAT.health);
    this.say('Ate a berry. Sweet, and a little strength back.');
    return true;
  }

  say(text) {
    const s = this.state;
    s.message = text;
    s.messageTimer = 4;
  }

  spawnWolf() {
    const s = this.state;
    const angle = s.rng() * Math.PI * 2;
    const radius = 520 + s.rng() * 160;
    const x = clamp(s.player.x + Math.cos(angle) * radius, 40, WORLD.width - 40);
    const y = clamp(s.player.y + Math.sin(angle) * radius, 40, WORLD.height - 40);
    s.wolves.push({
      x, y, health: WOLF.health, attackTimer: 0, hurtTimer: 0,
      howl: s.rng() * Math.PI * 2, fleeing: false,
    });
    s.wolvesSpawnedTonight += 1;
  }

  /** One fixed simulation step. `input` is {mx, my, gather, swing, eat, build}. */
  step(dt, input) {
    const s = this.state;
    if (s.status !== 'playing') return EVENT_NONE;
    let events = EVENT_NONE;
    const p = s.player;

    // --- clock, phases, weather ---
    const previousPhase = s.phase;
    s.time += dt;
    s.timeOfDay += dt / DAY_LENGTH;
    if (s.timeOfDay >= 1) {
      s.timeOfDay -= 1;
      s.day += 1;
      s.wolvesSpawnedTonight = 0;
      events |= EVENT_DAY;
      if (s.sawNight) s.nightsSurvived += 1;
      s.sawNight = false;
      this.say(`Day ${s.day} dawns. ${NIGHTS_TO_WIN - s.nightsSurvived} night(s) left to survive.`);
      if (s.nightsSurvived >= NIGHTS_TO_WIN && this.hasShelter()) {
        s.status = 'won';
        s.score += 200;
        return events | EVENT_WIN;
      }
    }
    s.phase = this.phaseAt(s.timeOfDay);
    if (s.phase === 'night') s.sawNight = true;
    if (s.phase === 'dusk' && previousPhase !== 'dusk') {
      this.say('Dusk — the wolves are waking. Get to your fire.');
      this.spawnWolf();
    }
    if (s.phase === 'night' && s.wolvesSpawnedTonight < 1 + Math.min(3, s.day)) {
      this.spawnWolf();
    }
    s.rainTimer -= dt;
    if (s.rainTimer <= 0) {
      s.rain = s.rng() < 0.3 ? randomRange(s.rng, 0.4, 0.9) : 0;
      s.rainTimer = randomRange(s.rng, 14, 30);
    }

    // --- movement ---
    const length = Math.hypot(input.mx, input.my);
    p.moving = length > 0.01;
    if (p.moving) {
      const nx = p.x + (input.mx / length) * PLAYER.speed * dt;
      const ny = p.y + (input.my / length) * PLAYER.speed * dt;
      p.facing = input.mx !== 0 ? Math.sign(input.mx) : p.facing;
      const inPond = ((nx - POND.x) / POND.rx) ** 2 + ((ny - POND.y) / POND.ry) ** 2 < 1;
      if (!inPond) {
        p.x = clamp(nx, 24, WORLD.width - 24);
        p.y = clamp(ny, 24, WORLD.height - 24);
      }
    }

    // --- hunger, starving, healing by the fire ---
    const nearFire = this.campfires().some((f) => distance(p.x, p.y, f.x, f.y) < 150);
    const shelterRest = this.hasShelter() && s.phase === 'night'
      && this.state.built.some((b) => b.kind === 'shelter' && distance(p.x, p.y, b.x, b.y) < 130);
    p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt * (shelterRest ? 0.5 : 1));
    if (p.hunger <= 0) p.health -= PLAYER.starveDamage * dt;
    if (nearFire) p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.fireHeal * dt);
    if (p.health <= 0) {
      p.health = 0;
      s.status = 'over';
      return events | EVENT_OVER;
    }

    // --- eating and building on request ---
    if (input.eat && this.eat()) events |= EVENT_ATE;
    if (input.build && this.build(input.build)) events |= EVENT_BUILT;

    // --- gathering ---
    p.gatherTimer = Math.max(0, p.gatherTimer - dt);
    p.swingCooldown = Math.max(0, p.swingCooldown - dt);
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (input.gather) {
      const node = this.nearestNode(PLAYER.gatherRange);
      if (node) {
        if (p.gatherTarget !== node) { p.gatherTarget = node; p.gatherTimer = PLAYER.gatherTime; }
        if (p.gatherTimer <= 0) {
          p.gatherTimer = PLAYER.gatherTime;
          node.hits -= 1;
          const spec = NODE[node.kind];
          s.inventory[spec.item] += spec.yield;
          s.gathered += spec.yield;
          s.score += 2;
          events |= EVENT_GATHERED;
          if (node.hits <= 0) {
            node.respawn = 25 + s.rng() * 20;
            this.say(`Gathered ${spec.label.toLowerCase()} — it will grow back.`);
          }
        }
      } else {
        p.gatherTarget = null;
      }
    } else {
      p.gatherTarget = null;
    }

    // --- node regrowth ---
    for (const node of s.nodes) {
      if (node.hits <= 0) {
        node.respawn -= dt;
        if (node.respawn <= 0) node.hits = node.maxHits;
      }
    }

    // --- swinging the walking stick at wolves ---
    if (input.swing && p.swingCooldown <= 0) {
      p.swingCooldown = PLAYER.swingCooldown;
      p.swingTimer = 0.22;
      const wolf = this.nearestWolf(PLAYER.swingRange);
      if (wolf) {
        wolf.health -= PLAYER.swingDamage;
        wolf.hurtTimer = 0.3;
        wolf.x += (wolf.x - p.x) * 0.12;
        wolf.y += (wolf.y - p.y) * 0.12;
        if (wolf.health <= 0) {
          s.wolves = s.wolves.filter((w) => w !== wolf);
          s.wolvesDown += 1;
          s.score += 15;
          s.inventory.fiber += 1;
          events |= EVENT_WOLF_DOWN;
          this.say('Wolf driven off — its pelt makes good fiber.');
        }
      }
    }

    // --- wolves: hunt, fear fire, bite ---
    const fireSpots = [
      ...this.campfires().map((f) => ({ x: f.x, y: f.y, keepOut: WOLF.fireKeepOut })),
      ...this.torches().map((f) => ({ x: f.x, y: f.y, keepOut: WOLF.torchKeepOut })),
    ];
    for (const wolf of [...s.wolves]) {
      wolf.attackTimer = Math.max(0, wolf.attackTimer - dt);
      wolf.hurtTimer = Math.max(0, wolf.hurtTimer - dt);
      const d = distance(wolf.x, wolf.y, p.x, p.y);
      const scared = fireSpots.some((f) => distance(wolf.x, wolf.y, f.x, f.y) < f.keepOut)
        && d > 90;
      const speed = (s.phase === 'night' ? WOLF.nightSpeed : WOLF.speed) * (scared ? -0.9 : 1);
      const dx = (p.x - wolf.x) / (d || 1);
      const dy = (p.y - wolf.y) / (d || 1);
      wolf.x = clamp(wolf.x + dx * speed * dt, 24, WORLD.width - 24);
      wolf.y = clamp(wolf.y + dy * speed * dt, 24, WORLD.height - 24);
      if (!scared && d < WOLF.attackRange && wolf.attackTimer <= 0) {
        wolf.attackTimer = WOLF.attackCooldown;
        p.health = Math.max(0, p.health - WOLF.damage);
        p.hurtTimer = 0.4;
        events |= EVENT_HURT;
        this.say('A wolf bit you! Get to the fire or fight back (Space).');
        if (p.health <= 0) {
          s.status = 'over';
          return events | EVENT_OVER;
        }
      }
    }

    if (s.messageTimer > 0) s.messageTimer -= dt;
    return events;
  }

  /** Where the pond is, for the renderer and for movement. */
  pond() {
    return POND;
  }
}
