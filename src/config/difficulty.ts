import type { DifficultyConfig, DifficultyId } from '../types/game'

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: { id: 'easy', label: 'Easy', size: 5, cooldown: 2, budget: 50, realExits: 1, falseExits: 0, penalty: 0, maxRestarts: 0 },
  medium: { id: 'medium', label: 'Medium', size: 8, cooldown: 4, budget: 80, realExits: 1, falseExits: 0, penalty: 0, maxRestarts: 0 },
  hard: { id: 'hard', label: 'Hard', size: 10, cooldown: 6, budget: 100, realExits: 1, falseExits: 2, penalty: 10, maxRestarts: 3 },
  nightmare: { id: 'nightmare', label: 'Nightmare', size: 15, cooldown: 10, budget: 150, realExits: 1, falseExits: 4, penalty: 20, maxRestarts: 2 },
}
