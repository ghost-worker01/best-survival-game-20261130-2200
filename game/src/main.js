// Emberfall Vale — the live game: fixed-step loop, screen flow (title, play,
// game over, win), wiring input to the world and sounds to its events.
// ?shot=day|night|craft|dawn stages a deterministic screenshot scene instead
// of starting a live game (see shots.js).

import { World, EVENT_ATE, EVENT_BUILT, EVENT_DAY, EVENT_GATHERED, EVENT_HURT, EVENT_OVER, EVENT_WIN, EVENT_WOLF_DOWN } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const world = new World();
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let screen = SCREEN_TITLE;
let paused = false;
let started = false;

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  started = true;
} else {
  world.reset();
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function announce() {
  const s = world.state;
  statusLine.textContent = `Day ${s.day}, ${s.phase}. Health ${Math.ceil(s.player.health)}, hunger ${Math.ceil(s.player.hunger)}. `
    + `Wood ${s.inventory.wood}, stone ${s.inventory.stone}, berries ${s.inventory.berry}, fiber ${s.inventory.fiber}. `
    + `Score ${s.score}. ${s.message}`;
}

function handleEvents(events) {
  if (events & EVENT_GATHERED) audio.chop();
  if (events & EVENT_BUILT) audio.build();
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_WOLF_DOWN) audio.wolfDown();
  if (events & EVENT_ATE) audio.eat();
  if (events & EVENT_DAY) audio.dawn();
  if (events & EVENT_WIN) { audio.win(); screen = SCREEN_WIN; }
  if (events & EVENT_OVER) { audio.over(); screen = SCREEN_OVER; }
}

function frame(now) {
  const frameInput = input.read();
  if (frameInput.mute) {
    const muted = audio.toggleMute();
    world.say(muted ? 'Sound off.' : 'Sound on.');
  }
  if (frameInput.restart) {
    world.reset();
    screen = SCREEN_TITLE;
    started = false;
    paused = false;
  }
  if (frameInput.pause && started && screen === SCREEN_PLAY) {
    paused = !paused;
    world.say(paused ? 'Paused — press P to carry on.' : 'Back to the vale.');
  }

  if (!shotName) {
    if (screen === SCREEN_TITLE && (frameInput.swing || frameInput.gather || frameInput.eat
      || frameInput.build || frameInput.button || frameInput.clickWorld)) {
      audio.unlock();
      screen = SCREEN_PLAY;
      started = true;
    }
    if (screen === SCREEN_PLAY && !paused) {
      const click = frameInput.clickWorld;
      if (click) {
        // Clicking a nearby node gathers it; clicking a close wolf swings.
        const node = world.nearestNode(90);
        const wolf = world.nearestWolf(110);
        if (wolf && Math.hypot(click.x - wolf.x, click.y - wolf.y) < 60) frameInput.swing = true;
        else if (node && Math.hypot(click.x - node.x, click.y - node.y) < 60) frameInput.gather = true;
      }
      if (frameInput.button === 'eat') frameInput.eat = true;
      if (frameInput.button === 'campfire') frameInput.build = 'campfire';
      if (frameInput.button === 'shelter') frameInput.build = 'shelter';
      if (frameInput.button === 'torch') frameInput.build = 'torch';
      const events = world.step(STEP, {
        mx: frameInput.mx, my: frameInput.my,
        gather: frameInput.gather, swing: frameInput.swing,
        eat: frameInput.eat, build: frameInput.build,
      });
      handleEvents(events);
    }
  }

  draw(ctx, world, screen, now / 1000);
  if (screen !== SCREEN_TITLE) announce();
  requestAnimationFrame(frame);
}

// Expose the live state for automated play-tests (read-only from outside).
window.__emberfall = { world, get screen() { return screen; } };

requestAnimationFrame(frame);
