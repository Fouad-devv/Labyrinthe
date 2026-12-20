import { N, E, S, W, goalCells } from '../constants.js';

// A goal room has open interior passages and a single doorway around its perimeter.
function isGoalRoom(maze, left, bottom, width) {
  const right = left + width - 1;
  const top = bottom + width - 1;
  let doors = 0;
  for (let y = bottom; y <= top; y++) {
    for (let x = left; x <= right; x++) {
      if (x < right && maze.hasWall(x, y, E)) return false;
      if (y < top && maze.hasWall(x, y, N)) return false;
      if (x === left && !maze.hasWall(x, y, W)) doors++;
      if (x === right && !maze.hasWall(x, y, E)) doors++;
      if (y === bottom && !maze.hasWall(x, y, S)) doors++;
      if (y === top && !maze.hasWall(x, y, N)) doors++;
    }
  }
  return doors === 1;
}

export function detectGoalRoom(maze) {
  const fallback = goalCells(maze.size);
  for (const width of maze.size === 32 ? [3, 2] : [2]) {
    let room;
    for (let y = 0; y <= maze.size - width; y++) {
      for (let x = 0; x <= maze.size - width; x++) {
        if (!isGoalRoom(maze, x, y, width)) continue;
        if (room) return fallback;
        room = [];
        for (let dy = 0; dy < width; dy++) {
          for (let dx = 0; dx < width; dx++) room.push([x + dx, y + dy]);
        }
      }
    }
    if (room) return room;
  }
  return fallback;
}
