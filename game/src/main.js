// BELLHOLLOW entry point: screens, the fixed-step loop, click routing.
// Title/level-select -> playing -> paused -> win/lose, all mouse + keyboard.

import { VIEW_W, VIEW_H, LEVELS, FIELD } from './config.js';
import { Run, loadStore, saveStore } from './world.js';
import { Input } from './input.js';
import { BellAudio } from './audio.js';
import { drawTitle, drawPlay, drawEnd, fieldOrigin } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const app = {
  screen: 'title',
  levelIndex: 0,
  difficultyIndex: 1,
  store: loadStore(),
  run: null,
  buttons: [],
  mouse: { x: -99, y: -99 },
  audio: new BellAudio(),
};
app.audio.muted = !!app.store.muted;
const input = new Input(canvas, { w: VIEW_W, h: VIEW_H });

function announce(message) { if (status) status.textContent = message; }
function startRun(levelIndex = app.levelIndex) {
  app.levelIndex = levelIndex;
  app.run = new Run(levelIndex, app.difficultyIndex, app.store);
  app.screen = 'playing';
  announce(`Labyrinth ${levelIndex + 1}, ${LEVELS[levelIndex].name}. Find the brass key, then reach the exit.`);
}
function toMenu() { app.screen = 'title'; app.run = null; announce('Bellhollow title screen.'); }

function handleButton(id) {
  app.audio.ensure();
  app.audio.click();
  if (id === 'play') startRun();
  else if (id === 'pause' && app.screen === 'playing') app.screen = 'paused';
  else if (id === 'resume') app.screen = 'playing';
  else if (id === 'restart') startRun(app.run ? app.run.levelIndex : app.levelIndex);
  else if (id === 'menu' || id === 'menu2') toMenu();
  else if (id === 'next') startRun(Math.min(LEVELS.length - 1, app.run.levelIndex + 1));
  else if (id.startsWith('difficulty:')) app.difficultyIndex = Number(id.split(':')[1]);
  else if (id.startsWith('level:')) {
    const i = Number(id.split(':')[1]);
    if (i + 1 <= app.store.unlocked) {
      if (app.levelIndex === i) startRun(i); // second click enters
      else app.levelIndex = i;
    }
  }
}

function handleClick(click) {
  app.audio.ensure();
  const hit = [...app.buttons].reverse()
    .find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  if (app.screen === 'playing' && app.run
    && click.x >= FIELD.x && click.x <= FIELD.x + FIELD.w
    && click.y >= FIELD.y && click.y <= FIELD.y + FIELD.h) {
    const { ts, ox, oy } = fieldOrigin(app.run);
    const tx = Math.floor((click.x - ox) / ts);
    const ty = Math.floor((click.y - oy) / ts);
    if (app.run.setClickTarget(tx, ty)) announce(`Walking to column ${tx + 1}, row ${ty + 1}.`);
  }
}

function handleKeys() {
  if (input.wasPressed('m')) {
    app.audio.muted = !app.audio.muted;
    app.store.muted = app.audio.muted;
    saveStore(app.store);
  }
  if (app.screen === 'title') {
    if (input.wasPressed('enter', ' ')) { app.audio.ensure(); startRun(); }
    if (input.wasPressed('1')) app.difficultyIndex = 0;
    if (input.wasPressed('2')) app.difficultyIndex = 1;
    if (input.wasPressed('3')) app.difficultyIndex = 2;
  } else if (app.screen === 'playing') {
    if (input.wasPressed('p', 'escape')) app.screen = 'paused';
    if (input.wasPressed('r')) startRun(app.run.levelIndex);
  } else if (app.screen === 'paused') {
    if (input.wasPressed('p', 'escape', 'enter')) app.screen = 'playing';
    if (input.wasPressed('r')) startRun(app.run.levelIndex);
  } else if (app.screen === 'ended') {
    if (input.wasPressed('r')) startRun(app.run.levelIndex);
    if (input.wasPressed('enter')) {
      if (app.run.over === 'win' && app.run.levelIndex < LEVELS.length - 1) startRun(app.run.levelIndex + 1);
      else toMenu();
    }
    if (input.wasPressed('escape')) toMenu();
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(app, shot);

let last = performance.now();
let accumulator = 0;
function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  app.mouse = input.mouse;
  app.buttons = [];
  for (const click of input.takeClicks()) handleClick(click);
  handleKeys();

  if (app.screen === 'playing' && app.run && !shot) {
    accumulator += dt;
    const step = 1 / 120;
    while (accumulator >= step) {
      app.run.update(step, input.vector);
      accumulator -= step;
      if (app.run.over) break;
    }
    for (const event of app.run.events.splice(0)) {
      app.audio.play(event.type);
      if (event.type === 'win') announce(`Labyrinth cleared in ${Math.round(event.final.time)} seconds. Score ${event.final.total}.`);
      if (event.type === 'caught') announce(`Caught. ${event.hearts} hearts left.`);
      if (event.type === 'bell') announce('The bell tolls. The gates swing.');
    }
    if (app.run.over) app.screen = 'ended';
  } else if (app.run) {
    app.run.events.splice(0);
  }

  if (app.screen === 'title') drawTitle(ctx, app, now);
  else if (app.screen === 'ended') drawEnd(ctx, app, now);
  else drawPlay(ctx, app, now);

  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless play-tests and screenshot verification only.
globalThis.__bellhollow = app;
