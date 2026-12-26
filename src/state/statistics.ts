import type { GameResult } from '../types/game'

const STORAGE_KEY = 'blind-escape.statistics.v1'
export type RunRecord = Pick<GameResult, 'id' | 'difficulty' | 'mode' | 'status' | 'score' | 'commands' | 'finishedAt'>

function isRun(value: unknown): value is RunRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<RunRecord>
  return typeof record.id === 'string' && typeof record.score === 'number' &&
    typeof record.commands === 'number' && typeof record.finishedAt === 'number' &&
    ['easy', 'medium', 'hard', 'nightmare'].some(level => level === record.difficulty) &&
    (record.mode === 'player' || record.mode === 'ai') &&
    (record.status === 'won' || record.status === 'lost')
}

export function readRuns(): RunRecord[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(stored) ? stored.filter(isRun) : []
  } catch {
    return []
  }
}

export function saveRun(result: GameResult) {
  const runs = readRuns()
  const { id, difficulty, mode, status, score, commands, finishedAt } = result
  if (runs.some(run => run.id === id)) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...runs, { id, difficulty, mode, status, score, commands, finishedAt }]))
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

export function summarize(runs: readonly RunRecord[]) {
  const wins = runs.filter(run => run.status === 'won').length
  return {
    total: runs.length,
    wins,
    winRate: runs.length ? wins / runs.length : 0,
    best: runs.reduce((best, run) => Math.max(best, run.score), 0),
    average: runs.length ? runs.reduce((total, run) => total + run.commands, 0) / runs.length : 0,
  }
}
