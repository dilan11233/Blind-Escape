// Sahte kapıdan sonra güvenli, rastgele bir kareye taşır (Random Restart)
import type { Maze } from '../types/game'
import { randomItem, reachableCells } from './mazeGenerator'

// Önceki doğma karesi ve kapıdan önceki kare, başka seçenek varken seçilmez
export function randomRestart(maze: Maze, random = Math.random, previousSpawn?: number, previousCell?: number): number {
  const reachable = reachableCells(maze, maze.exit, new Set(maze.falseExits))
  const safe = [...reachable].filter(cell => cell !== maze.exit)
  const fresh = safe.filter(cell => cell !== previousSpawn)
  const cell = randomItem(fresh.length ? fresh : safe, random)
  // Yalnızca çakışmada yeniden çekilir: rövanşlar aynı kareleri almaya devam eder
  const others = fresh.filter(other => other !== previousCell)
  return cell === previousCell && others.length ? randomItem(others, random) : cell
}
