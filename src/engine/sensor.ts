// Sensör raporu: dört yöndeki duvarlar ve son taramadan beri hamle sonuçları
import type { Maze, Movement, SensorReport } from '../types/game'
import { isOpen } from './movement'

export function sensorReport(
  maze: Maze,
  cell: number,
  movements: readonly Movement[],
  number: number,
  afterCommand: number,
): SensorReport {
  return {
    number,
    afterCommand,
    walls: {
      up: !isOpen(maze, cell, 'up'),
      right: !isOpen(maze, cell, 'right'),
      down: !isOpen(maze, cell, 'down'),
      left: !isOpen(maze, cell, 'left'),
    },
    outcomes: movements.map(({ number, direction, success }) => ({ number, direction, success })),
  }
}
