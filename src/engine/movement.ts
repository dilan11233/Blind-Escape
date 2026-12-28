// Labirentte komşuluk, duvar kontrolü ve hareket
import { DIRECTIONS } from '../types/game'
import type { Command, Direction, MazeTopology, Movement } from '../types/game'

// Her karenin açık yönleri 4 bitlik bir sayıda tutulur
export const DIRECTION_BIT = { up: 1, right: 2, down: 4, left: 8 }
export const OPPOSITE: Record<Direction, Direction> = { up: 'down', right: 'left', down: 'up', left: 'right' }

export function neighbor(size: number, cell: number, direction: Direction): number | undefined {
  const row = Math.floor(cell / size)
  const column = cell % size
  switch (direction) {
    case 'up': return row > 0 ? cell - size : undefined
    case 'right': return column < size - 1 ? cell + 1 : undefined
    case 'down': return row < size - 1 ? cell + size : undefined
    case 'left': return column > 0 ? cell - 1 : undefined
  }
}

export function isOpen(maze: MazeTopology, cell: number, direction: Direction): boolean {
  return Boolean(maze.openings[cell] & DIRECTION_BIT[direction])
}

export function openNeighbors(maze: MazeTopology, cell: number): number[] {
  return DIRECTIONS.flatMap(direction => {
    const next = neighbor(maze.size, cell, direction)
    return next !== undefined && isOpen(maze, cell, direction) ? [next] : []
  })
}

// Duvar varsa olduğu yerde kalır
export function moveTo(maze: MazeTopology, from: number, direction: Direction): number {
  const next = neighbor(maze.size, from, direction)
  return next !== undefined && isOpen(maze, from, direction) ? next : from
}

export function resolveMovement(maze: MazeTopology, from: number, command: Command): Movement {
  const to = moveTo(maze, from, command.direction)
  return { ...command, from, to, success: from !== to }
}
