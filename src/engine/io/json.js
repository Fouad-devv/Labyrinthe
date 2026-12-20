import { Maze } from '../maze.js';

/**
 * Serialize a maze to the native JSON format.
 * @param {Maze} maze
 * @param {object} [meta]
 * @returns {object}
 */
export function mazeToJSON(maze, meta = {}) {
  return {
    format: 'micromouse-lab',
    version: 1,
    size: maze.size,
    walls: Array.from(maze.walls),
    start: [0, 0],
    goal: maze.goal.map(([x, y]) => [x, y]),
    meta,
  };
}

/**
 * Deserialize a maze from the native JSON format.
 * @param {object} data
 * @returns {Maze}
 */
export function mazeFromJSON(data) {
  if (data.format !== 'micromouse-lab') throw new Error('Format JSON invalide');
  const { goal, size } = data;
  if (goal !== undefined && !(Array.isArray(goal) && goal.length > 0 &&
      goal.every(cell => Array.isArray(cell) && cell.length === 2 &&
        cell.every(n => Number.isInteger(n) && n >= 0 && n < size)))) {
    throw new Error("Cases d’arrivée invalides");
  }
  const maze = new Maze(size, goal);
  maze.walls.set(data.walls);
  return maze;
}
