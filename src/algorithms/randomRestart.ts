// Sahte kapıdan sonra güvenli, rastgele bir kareye taşır (Random Restart)
import type { Maze } from '../types/game'
import { randomItem, reachableCells } from './mazeGenerator'

export function randomRestart(maze: Maze, random = Math.random): number {
  const reachable = reachableCells(maze, maze.exit, new Set(maze.falseExits))
  return randomItem([...reachable].filter(cell => cell !== maze.exit), random)
}
