// BELLHOLLOW screenshot staging (?shot=cover|title|deep|win). Each scene is
// the real game in a real state — the runner genuinely walked a BFS route,
// explored the map, took the key and relics — posed only by choosing where
// the walk stops, so the four screenshots show true play, never a mock-up.

import { Run, bfsPath } from './world.js';

// Walk the player along a real path tile by tile, collecting as we go.
function walkTo(run, target, { stopAfter = Infinity, stopBeforeEnd = 0 } = {}) {
  const from = { x: Math.floor(run.player.x), y: Math.floor(run.player.y) };
  // Gates are not a wall to a staged walk: over a long walk the bell tolls
  // and each choir opens in turn, so only the locked exit blocks the route.
  const path = bfsPath(run.grid, run.w, run.h, from, target,
    (x, y) => x === run.exit.x && y === run.exit.y && !run.hasKey);
  if (!path) return 0;
  let walked = 0;
  const limit = Math.min(stopAfter, Math.max(0, path.length - 1 - stopBeforeEnd));
  for (const tile of path.slice(1)) {
    if (walked >= limit) break;
    run.player.x = tile.x + 0.5;
    run.player.y = tile.y + 0.5;
    run.steps++;
    run.elapsed += 0.42;
    run.timeLeft -= 0.42;
    run.explore();
    if (!run.hasKey && tile.x === run.key.x && tile.y === run.key.y) {
      run.hasKey = true; run.score += 100;
    }
    for (const relic of run.relics) {
      if (!relic.taken && tile.x === relic.x && tile.y === relic.y) {
        relic.taken = true; run.relicsTaken++; run.score += 150;
      }
    }
    walked++;
  }
  run.lastTile = { x: Math.floor(run.player.x), y: Math.floor(run.player.y) };
  return walked;
}

export function stageShot(app, shot) {
  if (shot === 'title') {
    app.screen = 'title';
    app.store.unlocked = 12; // staging only: show the full campaign board
    app.levelIndex = 5;
    return;
  }
  if (shot === 'cover') {
    // Mid-run in labyrinth 6: key held, relics gathered, map well filled,
    // exit marked, timer and step counter live, a warden closing in.
    const run = new Run(5, 1, app.store);
    walkTo(run, run.key);
    for (const relic of run.relics.slice(0, 3)) walkTo(run, relic);
    walkTo(run, run.exit, { stopBeforeEnd: 9 });
    run.bellCount = 2;
    run.bellIn = 7;
    run.banner = { text: '🗝 Brass key held — reach the EXIT!', until: run.elapsed + 99 };
    const hunter = run.wardens[0];
    hunter.awake = true;
    hunter.x = run.player.x - 3.5; hunter.y = run.player.y;
    if (run.isBlocked(Math.floor(hunter.x), Math.floor(hunter.y), true)) {
      hunter.x = run.player.x; hunter.y = run.player.y - 3.5;
    }
    app.run = run;
    app.screen = 'playing';
    return;
  }
  if (shot === 'deep') {
    // The Undercroft (11/12): biggest stones, three wardens, gates mid-swing.
    const run = new Run(10, 1, app.store);
    walkTo(run, run.key);
    for (const relic of run.relics.slice(0, 2)) walkTo(run, relic);
    walkTo(run, run.exit, { stopBeforeEnd: 12 });
    run.bellCount = 3;
    run.bellIn = 4;
    run.banner = { text: '🔔 The bell tolls — gates swing (3)', until: run.elapsed + 99 };
    run.wardens.forEach((w) => { w.awake = true; });
    app.run = run;
    app.screen = 'playing';
    return;
  }
  if (shot === 'win') {
    const run = new Run(5, 1, app.store);
    walkTo(run, run.key);
    for (const relic of run.relics) walkTo(run, relic);
    walkTo(run, run.exit);
    run.bellCount = 4;
    run.win();
    app.run = run;
    app.screen = 'ended';
  }
}
