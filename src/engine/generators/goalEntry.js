import { goalCells, DIRS, DIR_DELTA } from '../constants.js';

/**
 * Ensure the 2×2 goal area has exactly one external entrance.
 *
 * 1. Open all internal walls within the goal area (make it a connected room).
 * 2. Close every external boundary wall around the goal (fully isolate it).
 * 3. Reconnect any non-goal cells that became isolated (without routing through goal).
 * 4. Open exactly one boundary wall as the entrance — the one whose external
 *    neighbour has the greatest BFS distance from start, so the goal is as
 *    deep in the maze as possible.
 */
export function enforceGoalSingleEntry(maze) {
  const { size } = maze;
  const goals = goalCells(size);
  const goalSet = new Set(goals.map(([x, y]) => y * size + x));

  // 1. Open all internal walls within the 2×2 goal area
  for (const [x, y] of goals) {
    for (const dir of DIRS) {
      const [dx, dy] = DIR_DELTA[dir];
      const nx = x + dx, ny = y + dy;
      if (maze.inBounds(nx, ny) && goalSet.has(ny * size + nx)) {
        maze.removeWall(x, y, dir);
      }
    }
  }

  // 2. Collect all 8 external boundary positions and close them all.
  //    Each goal cell contributes 2 external neighbours (the other 2 are internal).
  const boundary = [];
  for (const [gx, gy] of goals) {
    for (const dir of DIRS) {
      const [dx, dy] = DIR_DELTA[dir];
      const nx = gx + dx, ny = gy + dy;
      if (!maze.inBounds(nx, ny) || goalSet.has(ny * size + nx)) continue;
      boundary.push({ gx, gy, dir, nx, ny });
      maze.addWall(gx, gy, dir);
    }
  }

  // 3. BFS from start (0,0) through non-goal cells to find which cells are still reachable.
  const reachable = new Uint8Array(size * size);
  reachable[0] = 1;
  const queue = [[0, 0]];
  let head = 0;
  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    for (const dir of DIRS) {
      if (maze.hasWall(cx, cy, dir)) continue;
      const [dx, dy] = DIR_DELTA[dir];
      const nx = cx + dx, ny = cy + dy;
      if (!maze.inBounds(nx, ny)) continue;
      const idx = ny * size + nx;
      if (reachable[idx] || goalSet.has(idx)) continue;
      reachable[idx] = 1;
      queue.push([nx, ny]);
    }
  }

  // 4. Reconnect any isolated non-goal cells.
  //    For each isolated component, open one wall to a reachable non-goal cell.
  const processed = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      if (goalSet.has(idx) || reachable[idx] || processed[idx]) continue;

      // Flood-fill the isolated component.
      const component = [];
      processed[idx] = 1;
      const compQ = [[x, y]];
      let cHead = 0;
      while (cHead < compQ.length) {
        const [cx, cy] = compQ[cHead++];
        component.push([cx, cy]);
        for (const dir of DIRS) {
          if (maze.hasWall(cx, cy, dir)) continue;
          const [dx, dy] = DIR_DELTA[dir];
          const nx = cx + dx, ny = cy + dy;
          if (!maze.inBounds(nx, ny)) continue;
          const nidx = ny * size + nx;
          if (processed[nidx] || goalSet.has(nidx)) continue;
          processed[nidx] = 1;
          compQ.push([nx, ny]);
        }
      }

      // Open a wall from this component to any reachable non-goal cell.
      let reconnected = false;
      for (const [cx, cy] of component) {
        if (reconnected) break;
        for (const dir of DIRS) {
          const [dx, dy] = DIR_DELTA[dir];
          const nx = cx + dx, ny = cy + dy;
          if (!maze.inBounds(nx, ny)) continue;
          const nidx = ny * size + nx;
          if (!reachable[nidx] || goalSet.has(nidx)) continue;
          maze.removeWall(cx, cy, dir);
          for (const [compX, compY] of component) {
            reachable[compY * size + compX] = 1;
          }
          reconnected = true;
          break;
        }
      }
    }
  }

  // 5. BFS from start to get distances across the now-reconnected non-goal cells,
  //    then pick the boundary entrance whose external cell is farthest from start.
  const dist = new Int16Array(size * size).fill(-1);
  dist[0] = 0;
  const distQ = [[0, 0]];
  head = 0;
  while (head < distQ.length) {
    const [cx, cy] = distQ[head++];
    const d = dist[cy * size + cx];
    for (const dir of DIRS) {
      if (maze.hasWall(cx, cy, dir)) continue;
      const [dx, dy] = DIR_DELTA[dir];
      const nx = cx + dx, ny = cy + dy;
      if (!maze.inBounds(nx, ny)) continue;
      const nidx = ny * size + nx;
      if (dist[nidx] !== -1 || goalSet.has(nidx)) continue;
      dist[nidx] = d + 1;
      distQ.push([nx, ny]);
    }
  }

  let best = boundary[0];
  let bestD = -1;
  for (const b of boundary) {
    const d = dist[b.ny * size + b.nx];
    if (d > bestD) { bestD = d; best = b; }
  }
  if (best) maze.removeWall(best.gx, best.gy, best.dir);
}
