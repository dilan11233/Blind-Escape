// Labirent üretimi: rastgele DFS + geri izleme, kapı ve başlangıç yerleşimi
import { DIRECTIONS } from '../types/game'
import type { DifficultyConfig, Maze, MazeTopology } from '../types/game'
import { DIRECTION_BIT, isOpen, neighbor, openNeighbors, OPPOSITE } from '../engine/movement'

export function randomItem<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]
}

// Labirenti üretir: önce geçitler, sonra gerçek çıkış, sahte kapılar ve başlangıç
export function generateMaze(config: DifficultyConfig, random = Math.random): Maze {
  const { size } = config
  const count = size * size
  const openings: number[] = Array(count).fill(0)
  const visited = new Set<number>()
  const root = Math.floor(random() * count)
  const stack = [root]
  visited.add(root)

  // Yığın (stack), özyinelemeli DFS ile aynı geri izlemeyi yapar
  while (stack.length) {
    const current = stack[stack.length - 1]
    const choices = DIRECTIONS.flatMap(direction => {
      const next = neighbor(size, current, direction)
      return next === undefined || visited.has(next) ? [] : [{ direction, next }]
    })
    if (!choices.length) {
      stack.pop()
      continue
    }
    const { direction, next } = randomItem(choices, random)
    openings[current] |= DIRECTION_BIT[direction]
    openings[next] |= DIRECTION_BIT[OPPOSITE[direction]]
    visited.add(next)
    stack.push(next)
  }

  // Gerçek çıkış bir çıkmaz sokağa konur (tek açık yönü olan kare)
  const cells = Array.from({ length: count }, (_, cell) => cell)
  const exit = randomItem(cells.filter(cell => (openings[cell] & (openings[cell] - 1)) === 0), random)
  const layout = { size, openings, exit, falseExits: [], start: exit }
  const reserved = openNeighbors(layout, exit)[0]
  const candidates = cells.filter(cell => cell !== exit && cell !== reserved)
  const falseExits: number[] = []
  for (let index = 0; index < config.falseExits; index++) {
    // Sahte kapılar önce çıkmaz sokaklara konur. Çıkışın komşusu boş bırakılır ki
    // her zaman güvenli bir başlangıç karesi kalsın.
    const leaves = candidates.filter(cell => (openings[cell] & (openings[cell] - 1)) === 0)
    const door = randomItem(leaves.length ? leaves : candidates, random)
    falseExits.push(door)
    candidates.splice(candidates.indexOf(door), 1)
  }
  const populated = { ...layout, falseExits }
  // Başlangıç, sahte kapıdan geçmeden çıkışa ulaşabilen bir kare olmalı
  const start = randomItem([...reachableCells(populated, exit, new Set(falseExits))].filter(cell => cell !== exit), random)
  const maze = { ...populated, start }
  if (!validateMaze(maze, config)) throw new Error('Maze validation failed')
  return maze
}

// Bir kareden ulaşılabilen bütün kareler (BFS)
export function reachableCells(maze: MazeTopology, start: number, excluded: ReadonlySet<number> = new Set()): Set<number> {
  const visited = new Set<number>([start])
  const queue = [start]
  for (let index = 0; index < queue.length; index++) {
    for (const next of openNeighbors(maze, queue[index])) {
      if (excluded.has(next) || visited.has(next)) continue
      visited.add(next)
      queue.push(next)
    }
  }
  return visited
}

// Labirent geçerli mi: duvarlar karşılıklı tutarlı, her kare bağlı, döngü yok, güvenli yol var
export function validateMaze(maze: Maze, config: DifficultyConfig): boolean {
  const count = maze.size ** 2
  const locations = [maze.start, maze.exit, ...maze.falseExits]
  if (maze.size !== config.size || maze.openings.length !== count || maze.falseExits.length !== config.falseExits ||
      new Set(locations).size !== locations.length ||
      locations.some(cell => !Number.isInteger(cell) || cell < 0 || cell >= count)) return false

  let edges = 0
  for (let cell = 0; cell < count; cell++) {
    const mask = maze.openings[cell]
    if (!Number.isInteger(mask) || mask < 0 || mask > 15) return false
    for (const direction of DIRECTIONS) {
      if (!isOpen(maze, cell, direction)) continue
      const next = neighbor(maze.size, cell, direction)
      if (next === undefined || !isOpen(maze, next, OPPOSITE[direction])) return false
      edges++
    }
  }
  const connected = reachableCells(maze, maze.start)
  return edges === 2 * (count - 1) && connected.size === count &&
    reachableCells(maze, maze.start, new Set(maze.falseExits)).has(maze.exit)
}
