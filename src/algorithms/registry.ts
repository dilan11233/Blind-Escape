// Seçilen algoritmanın nesnesini oluşturur
import type { AlgorithmId, DifficultyConfig, PublicMaze } from '../types/game'
import { AndOrSearch } from './andOrSearch'
import { BeamSearch } from './beamSearch'
import { ClassicPlanner } from './classicSearch'
import type { Planner } from './planner'

export const DEFAULT_ALGORITHM: AlgorithmId = 'beam'

export function createPlanner(id: AlgorithmId, maze: PublicMaze, config: DifficultyConfig): Planner {
  switch (id) {
    case 'beam': return new BeamSearch(maze)
    case 'andor': return new AndOrSearch(maze, { interval: config.cooldown, penalty: config.penalty })
    default: return new ClassicPlanner(maze, id)
  }
}
