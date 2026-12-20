import { describe, expect, it } from 'vitest';
import { N, E, S, goalCells } from '../../src/engine/constants.js';
import { Maze } from '../../src/engine/maze.js';
import { mazeFromJSON, mazeToJSON } from '../../src/engine/io/json.js';
import { detectGoalRoom } from '../../src/engine/vision/goalRoom.js';
import { runSimulation } from '../../src/engine/simulation/runSimulation.js';

function openRoom(maze, left, bottom, width) {
  const cells = [];
  for (let y = bottom; y < bottom + width; y++) {
    for (let x = left; x < left + width; x++) {
      cells.push([x, y]);
      if (x + 1 < left + width) maze.removeWall(x, y, E);
      if (y + 1 < bottom + width) maze.removeWall(x, y, N);
    }
  }
  maze.removeWall(left, bottom, S);
  return cells;
}

describe('Imported goal room', () => {
  it('uses the detected room for navigation and preserves it through editing and JSON', () => {
    const maze = new Maze(32);
    const expected = openRoom(maze, 23, 26, 3);
    for (let y = 0; y < 25; y++) maze.removeWall(0, y, N);
    for (let x = 0; x < 23; x++) maze.removeWall(x, 25, E);
    maze.goal = detectGoalRoom(maze);
    expect(maze.goal).toEqual(expected);
    expect(maze.validate()).toEqual([]);
    const restored = mazeFromJSON(mazeToJSON(maze.clone()));
    expect(restored.goal).toEqual(expected);
    expect(runSimulation(restored).results.speedRunPath.at(-1)).toEqual([23, 26]);
  });

  it('keeps the default finish when rooms are ambiguous or none is present', () => {
    const maze = new Maze(32);
    expect(detectGoalRoom(maze)).toEqual(goalCells(32));
    openRoom(maze, 21, 23, 3);
    openRoom(maze, 4, 8, 3);
    expect(detectGoalRoom(maze)).toEqual(goalCells(32));
  });
});
