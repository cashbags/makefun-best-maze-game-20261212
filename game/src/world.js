// BELLHOLLOW world: maze carving, the bell, wardens, keys, relics, scoring.
// Pure logic — no canvas, no DOM — so the same code can be play-tested
// headlessly and every run is deterministic from the level seed.

import { LEVELS, DIFFICULTIES, WARDEN_KINDS, SCORE, PLAYER_SPEED, STORE_KEY } from './config.js';
import { makeRng, levelSeed } from './random.js';

export const TILE = { WALL: 1, FLOOR: 0 };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function loadStore() {
  try {
    const raw = globalThis.localStorage?.getItem(STORE_KEY);
    if (raw) return { unlocked: 1, best: {}, muted: false, ...JSON.parse(raw) };
  } catch { /* private mode: play without persistence */ }
  return { unlocked: 1, best: {}, muted: false };
}
export function saveStore(store) {
  try { globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

// --- Maze carving -----------------------------------------------------------
// Recursive-backtracker on the odd lattice, then braiding: knock through a
// few extra walls so the labyrinth has loops worth choosing between, which
// is also what makes the swinging gates fair — there is usually another way.
export function carveMaze(level, rng) {
  const { w, h } = level;
  const grid = Array.from({ length: h }, () => new Array(w).fill(TILE.WALL));
  const stack = [[1, 1]];
  grid[1][1] = TILE.FLOOR;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = DIRS
      .map(([dx, dy]) => [x + dx * 2, y + dy * 2, x + dx, y + dy])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[ny][nx] === TILE.WALL);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny, wx, wy] = rng.pick(options);
    grid[wy][wx] = TILE.FLOOR;
    grid[ny][nx] = TILE.FLOOR;
    stack.push([nx, ny]);
  }
  let braids = Math.floor(w * h / 55);
  for (let tries = 0; tries < 400 && braids > 0; tries++) {
    const x = rng.int(1, w - 2), y = rng.int(1, h - 2);
    if (grid[y][x] !== TILE.WALL) continue;
    const horiz = grid[y][x - 1] === TILE.FLOOR && grid[y][x + 1] === TILE.FLOOR;
    const vert = grid[y - 1][x] === TILE.FLOOR && grid[y + 1][x] === TILE.FLOOR;
    if (horiz !== vert) { grid[y][x] = TILE.FLOOR; braids--; }
  }
  return grid;
}

export function bfsPath(grid, w, h, from, to, blocked) {
  const key = (x, y) => y * w + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [[from.x, from.y]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (x === to.x && y === to.y) break;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (grid[ny][nx] === TILE.WALL || prev.has(key(nx, ny))) continue;
      if (blocked && blocked(nx, ny) && !(nx === to.x && ny === to.y)) continue;
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(to.x, to.y))) return null;
  const path = [];
  let cur = [to.x, to.y];
  while (cur) { path.push({ x: cur[0], y: cur[1] }); cur = prev.get(key(cur[0], cur[1])); }
  return path.reverse();
}

function distances(grid, w, h, from) {
  const dist = new Map([[from.y * w + from.x, 0]]);
  const queue = [[from.x, from.y]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || grid[ny][nx] === TILE.WALL) continue;
      const k = ny * w + nx;
      if (dist.has(k)) continue;
      dist.set(k, dist.get(y * w + x) + 1);
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// --- One run of one labyrinth ----------------------------------------------
export class Run {
  constructor(levelIndex, difficultyIndex, store) {
    this.levelIndex = levelIndex;
    this.level = LEVELS[levelIndex];
    this.difficulty = DIFFICULTIES[difficultyIndex];
    this.store = store;
    const rng = makeRng(levelSeed(levelIndex));
    const { w, h } = this.level;
    this.w = w; this.h = h;
    this.grid = carveMaze(this.level, rng);
    this.start = { x: 1, y: 1 };
    this.exit = { x: w - 2, y: h - 2 };
    const dist = distances(this.grid, w, h, this.start);
    const floorTiles = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (this.grid[y][x] === TILE.FLOOR) floorTiles.push({ x, y, d: dist.get(y * w + x) ?? 0 });
    }
    const solution = bfsPath(this.grid, w, h, this.start, this.exit) || [];
    this.solutionSteps = Math.max(1, solution.length - 1);
    const used = new Set([`${this.start.x},${this.start.y}`, `${this.exit.x},${this.exit.y}`]);
    const claim = (tile) => { used.add(`${tile.x},${tile.y}`); return tile; };
    const far = [...floorTiles].sort((a, b) => b.d - a.d);

    // Brass key: placed to maximise the detour — far from the start AND far
    // from the exit, so grabbing it is a real expedition, never a doorstep.
    const distExit = distances(this.grid, w, h, this.exit);
    const keyPool = floorTiles
      .filter((t) => !used.has(`${t.x},${t.y}`) && t.d > this.solutionSteps * 0.4)
      .map((t) => ({ ...t, detour: t.d + (distExit.get(t.y * w + t.x) ?? 0) }))
      .sort((a, b) => b.detour - a.detour);
    this.key = claim(rng.pick(keyPool.slice(0, Math.max(3, keyPool.length >> 3))) || far[0]);

    // Moon-relics in dead ends and far corners first — exploration pays.
    const deadEnd = (t) => DIRS.filter(([dx, dy]) => this.grid[t.y + dy][t.x + dx] === TILE.WALL).length >= 3;
    const relicPool = rng.shuffle(floorTiles.filter((t) => !used.has(`${t.x},${t.y}`) && t.d >= 6))
      .sort((a, b) => (deadEnd(b) - deadEnd(a)) || (b.d - a.d));
    this.relics = [];
    for (const t of relicPool) {
      if (this.relics.length >= this.level.relics) break;
      if (this.relics.some((r) => Math.abs(r.x - t.x) + Math.abs(r.y - t.y) < 5)) continue;
      this.relics.push({ ...claim(t), taken: false });
    }

    // Swinging bronze gates on straight corridors, in two choirs (A/B):
    // each toll shuts one choir and opens the other, so the maze re-rings.
    const corridor = floorTiles.filter((t) => {
      if (used.has(`${t.x},${t.y}`) || t.d < 5) return false;
      const horiz = this.grid[t.y][t.x - 1] === TILE.FLOOR && this.grid[t.y][t.x + 1] === TILE.FLOOR
        && this.grid[t.y - 1][t.x] === TILE.WALL && this.grid[t.y + 1][t.x] === TILE.WALL;
      const vert = this.grid[t.y - 1][t.x] === TILE.FLOOR && this.grid[t.y + 1][t.x] === TILE.FLOOR
        && this.grid[t.y][t.x - 1] === TILE.WALL && this.grid[t.y][t.x + 1] === TILE.WALL;
      return horiz !== vert;
    });
    this.gates = [];
    for (const t of rng.shuffle([...corridor])) {
      if (this.gates.length >= this.level.gates) break;
      if (this.gates.some((g) => Math.abs(g.x - t.x) + Math.abs(g.y - t.y) < 6)) continue;
      this.gates.push({ ...claim(t), choir: this.gates.length % 2 });
    }
    this.gateAt = new Map(this.gates.map((g) => [`${g.x},${g.y}`, g]));

    // Wardens spawn far from the start; the keeper shadows the key.
    this.wardens = this.level.wardens.map((kind, i) => {
      const pool = far.filter((t) => !used.has(`${t.x},${t.y}`) && t.d > this.solutionSteps * 0.5);
      const home = kind === 'keeper'
        ? floorTiles.filter((t) => !used.has(`${t.x},${t.y}`))
          .sort((a, b) => (Math.abs(a.x - this.key.x) + Math.abs(a.y - this.key.y))
            - (Math.abs(b.x - this.key.x) + Math.abs(b.y - this.key.y)))[2]
        : pool[Math.min(pool.length - 1, i * 7 + rng.int(0, 5))];
      claim(home);
      return {
        kind, x: home.x + 0.5, y: home.y + 0.5, home, path: [], repath: rng.range(0, 0.4),
        awake: kind !== 'sleeper', beat: rng.int(0, 3), facing: 1, stun: 0,
      };
    });
    if (levelIndex === LEVELS.length - 1) {
      this.wardens.push({
        kind: 'keeper', x: this.key.x + 1.5, y: this.key.y + 0.5,
        home: { x: this.key.x + 1, y: this.key.y }, path: [], repath: 0, awake: true, beat: 0, facing: -1, stun: 0,
      });
    }

    this.player = { x: this.start.x + 0.5, y: this.start.y + 0.5, facing: 1, moving: false, hurt: 0 };
    this.hasKey = false;
    this.hearts = this.difficulty.hearts;
    this.elapsed = 0;
    this.timeLeft = Math.round(this.level.par * this.difficulty.timeMul * 1.7);
    this.steps = 0;
    this.lastTile = { ...this.start };
    this.bellCount = 0;
    this.bellIn = this.difficulty.bellEvery;
    this.score = 0;
    this.relicsTaken = 0;
    this.explored = new Set();
    this.clickPath = [];
    this.banner = null;
    this.events = [];
    this.over = null; // 'win' | 'caught' | 'time'
    this.explore();
  }

  gateOpen(gate) { return (this.bellCount % 2) === gate.choir; }
  isBlocked(x, y, forWarden = false) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    if (this.grid[y][x] === TILE.WALL) return true;
    const gate = this.gateAt.get(`${x},${y}`);
    if (gate && !this.gateOpen(gate)) return true;
    if (!forWarden && x === this.exit.x && y === this.exit.y && !this.hasKey) return true;
    return false;
  }

  explore() {
    const px = Math.floor(this.player.x), py = Math.floor(this.player.y);
    for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) {
      if (x >= 0 && y >= 0 && x < this.w && y < this.h
        && Math.hypot(x - px, y - py) <= 2.4) this.explored.add(`${x},${y}`);
    }
  }
  get exploredPct() {
    let floors = 0;
    for (const row of this.grid) for (const c of row) if (c === TILE.FLOOR) floors++;
    return Math.round(100 * [...this.explored].filter((k) => {
      const [x, y] = k.split(',').map(Number); return this.grid[y][x] === TILE.FLOOR;
    }).length / Math.max(1, floors));
  }

  setClickTarget(tx, ty) {
    if (this.isBlocked(tx, ty)) {
      // Clicking a wall still helps: walk to its nearest reachable neighbour.
      const near = DIRS.map(([dx, dy]) => ({ x: tx + dx, y: ty + dy }))
        .find((t) => !this.isBlocked(t.x, t.y));
      if (!near) return false;
      tx = near.x; ty = near.y;
    }
    const from = { x: Math.floor(this.player.x), y: Math.floor(this.player.y) };
    const path = bfsPath(this.grid, this.w, this.h, from, { x: tx, y: ty },
      (x, y) => this.isBlocked(x, y));
    if (!path) { this.events.push({ type: 'no-path' }); return false; }
    this.clickPath = path.slice(1);
    this.events.push({ type: 'path', length: this.clickPath.length });
    return true;
  }

  moveActor(actor, dx, dy, radius = 0.32) {
    const tryAxis = (nx, ny) => {
      const corners = [[nx - radius, ny - radius], [nx + radius, ny - radius],
        [nx - radius, ny + radius], [nx + radius, ny + radius]];
      return corners.every(([cx, cy]) => !this.isBlocked(Math.floor(cx), Math.floor(cy), actor !== this.player));
    };
    if (tryAxis(actor.x + dx, actor.y)) actor.x += dx;
    if (tryAxis(actor.x, actor.y + dy)) actor.y += dy;
  }

  update(dt, input) {
    if (this.over) return;
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this.timeLeft = 0; this.over = 'time'; this.events.push({ type: 'lose-time' }); return; }

    // The bell: warn, toll, swing every gate choir.
    this.bellIn -= dt;
    if (this.bellIn <= 0) {
      this.bellCount++;
      this.bellIn = this.difficulty.bellEvery;
      this.clickPath = [];
      this.banner = { text: `🔔 The bell tolls — gates swing (${this.bellCount})`, until: this.elapsed + 2.2 };
      this.events.push({ type: 'bell', count: this.bellCount });
      // Nobody gets crushed: anyone standing in a closing gate is nudged out.
      for (const actor of [this.player, ...this.wardens]) {
        const gate = this.gateAt.get(`${Math.floor(actor.x)},${Math.floor(actor.y)}`);
        if (gate && !this.gateOpen(gate)) {
          const open = DIRS.map(([dx, dy]) => ({ x: gate.x + dx, y: gate.y + dy }))
            .find((t) => !this.isBlocked(t.x, t.y, actor !== this.player));
          if (open) { actor.x = open.x + 0.5; actor.y = open.y + 0.5; }
        }
      }
    }

    // Player: keyboard vector wins; otherwise follow the clicked path.
    let vx = input.x, vy = input.y;
    if (vx || vy) this.clickPath = [];
    else if (this.clickPath.length) {
      const target = this.clickPath[0];
      const dx = target.x + 0.5 - this.player.x, dy = target.y + 0.5 - this.player.y;
      if (Math.hypot(dx, dy) < 0.08) this.clickPath.shift();
      else { const m = Math.hypot(dx, dy); vx = dx / m; vy = dy / m; }
    }
    const mag = Math.hypot(vx, vy);
    this.player.moving = mag > 0;
    if (mag > 0) {
      const step = PLAYER_SPEED * dt / mag;
      this.moveActor(this.player, vx * step, vy * step);
      if (vx) this.player.facing = Math.sign(vx);
    }
    const tile = { x: Math.floor(this.player.x), y: Math.floor(this.player.y) };
    if (tile.x !== this.lastTile.x || tile.y !== this.lastTile.y) {
      this.steps += Math.abs(tile.x - this.lastTile.x) + Math.abs(tile.y - this.lastTile.y);
      this.lastTile = tile;
      this.explore();
      this.events.push({ type: 'step' });
    }
    if (this.player.hurt > 0) this.player.hurt -= dt;

    // Pickups.
    if (!this.hasKey && tile.x === this.key.x && tile.y === this.key.y) {
      this.hasKey = true;
      this.score += SCORE.key;
      this.banner = { text: '🗝 Brass key found — the exit gate is open!', until: this.elapsed + 2.6 };
      this.events.push({ type: 'key' });
    }
    for (const relic of this.relics) {
      if (!relic.taken && tile.x === relic.x && tile.y === relic.y) {
        relic.taken = true;
        this.relicsTaken++;
        this.score += SCORE.relic;
        this.banner = { text: `🌙 Moon-relic ${this.relicsTaken}/${this.relics.length}  +${SCORE.relic}`, until: this.elapsed + 2 };
        this.events.push({ type: 'relic' });
      }
    }
    if (this.hasKey && tile.x === this.exit.x && tile.y === this.exit.y) { this.win(); return; }

    this.updateWardens(dt);
  }

  updateWardens(dt) {
    for (const warden of this.wardens) {
      const kind = WARDEN_KINDS[warden.kind];
      const distToPlayer = Math.hypot(warden.x - this.player.x, warden.y - this.player.y);
      if (warden.stun > 0) { warden.stun -= dt; continue; }
      if (!warden.awake) {
        if (distToPlayer <= kind.sense) {
          warden.awake = true;
          this.banner = { text: `👁 A ${kind.name} wakes!`, until: this.elapsed + 1.8 };
          this.events.push({ type: 'wake', kind: warden.kind });
        } else continue;
      }
      // Stalkers freeze while watched: facing them within sight stops them.
      const watched = warden.kind === 'stalker' && distToPlayer < 6
        && Math.sign(warden.x - this.player.x) === this.player.facing;
      if (watched) continue;

      warden.repath -= dt;
      if (warden.repath <= 0 || !warden.path.length) {
        warden.repath = 0.45;
        let target;
        if (warden.kind === 'patroller' && distToPlayer > kind.sense) {
          const beats = [[warden.home.x, warden.home.y],
            [this.w - 2, warden.home.y], [warden.home.x, this.h - 2], [this.key.x, this.key.y]];
          const beat = beats[warden.beat % beats.length];
          target = { x: beat[0], y: beat[1] };
          if (Math.floor(warden.x) === target.x && Math.floor(warden.y) === target.y) warden.beat++;
        } else if (warden.kind === 'keeper' && distToPlayer > kind.sense) {
          target = { x: this.key.x, y: this.key.y };
        } else if (distToPlayer <= kind.sense || warden.kind === 'hunter' || warden.kind === 'stalker') {
          target = { x: Math.floor(this.player.x), y: Math.floor(this.player.y) };
        } else {
          target = warden.home;
        }
        if (this.isBlocked(target.x, target.y, true)) target = warden.home;
        warden.path = (bfsPath(this.grid, this.w, this.h,
          { x: Math.floor(warden.x), y: Math.floor(warden.y) }, target,
          (x, y) => this.isBlocked(x, y, true)) || []).slice(1);
      }
      if (warden.path.length) {
        const next = warden.path[0];
        const dx = next.x + 0.5 - warden.x, dy = next.y + 0.5 - warden.y;
        const m = Math.hypot(dx, dy);
        if (m < 0.07) warden.path.shift();
        else {
          const speed = this.difficulty.wardenSpeed * kind.speedMul * dt;
          this.moveActor(warden, dx / m * speed, dy / m * speed, 0.3);
          if (dx) warden.facing = Math.sign(dx);
        }
      }
      if (distToPlayer < 0.55 && this.player.hurt <= 0) this.caught(warden);
      if (this.over) return;
    }
  }

  caught(warden) {
    this.hearts--;
    this.events.push({ type: 'caught', kind: warden.kind, hearts: this.hearts });
    if (this.hearts <= 0) { this.over = 'caught'; return; }
    this.banner = { text: `💥 Caught by the ${WARDEN_KINDS[warden.kind].name}! ${this.hearts} hearts left`, until: this.elapsed + 2.4 };
    this.player.x = this.start.x + 0.5;
    this.player.y = this.start.y + 0.5;
    this.player.hurt = 2;
    this.clickPath = [];
    this.lastTile = { ...this.start };
    warden.stun = 2.5;
    this.explore();
  }

  win() {
    this.over = 'win';
    const timeBonus = Math.max(0, Math.round((this.level.par - this.elapsed)) * SCORE.parSecond);
    const stepBonus = Math.max(0, (this.solutionSteps * 2 - this.steps)) * SCORE.stepSaved;
    const heartBonus = this.hearts * SCORE.heartKept;
    this.final = {
      time: this.elapsed, steps: this.steps, relics: this.relicsTaken,
      relicScore: this.relicsTaken * SCORE.relic, keyScore: SCORE.key,
      timeBonus, stepBonus, heartBonus,
      total: this.score + timeBonus + stepBonus + heartBonus,
      par: this.level.par, exploredPct: this.exploredPct, bells: this.bellCount,
    };
    this.score = this.final.total;
    const bestKey = `${this.levelIndex}:${this.difficulty.id}`;
    const prev = this.store.best[bestKey];
    this.final.newBest = !prev || this.elapsed < prev.time;
    if (this.final.newBest) this.store.best[bestKey] = { time: this.elapsed, score: this.score, steps: this.steps };
    this.store.unlocked = Math.max(this.store.unlocked, Math.min(LEVELS.length, this.levelIndex + 2));
    saveStore(this.store);
    this.events.push({ type: 'win', final: this.final });
  }
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
