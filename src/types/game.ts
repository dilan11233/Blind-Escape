export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const
export type Direction = (typeof DIRECTIONS)[number]
export type DirectionMap<T> = Record<Direction, T>
export type DifficultyId = 'easy' | 'medium' | 'hard' | 'nightmare'
export type GameMode = 'player' | 'ai'
export type GameStatus = 'playing' | 'won' | 'lost'
export type LossReason = 'budget' | 'restarts'

export interface DifficultyConfig {
  id: DifficultyId
  label: string
  size: number
  cooldown: number
  budget: number
  realExits: 1
  falseExits: number
  penalty: number
  maxRestarts: number
}

export interface MazeTopology {
  size: number
  openings: readonly number[]
}

export interface PublicMaze extends MazeTopology {
  doors: readonly number[]
}

export interface Maze extends MazeTopology {
  start: number
  exit: number
  falseExits: readonly number[]
}

export interface Command {
  number: number
  direction: Direction
}

export interface Outcome extends Command {
  success: boolean
}

export interface Movement extends Outcome {
  from: number
  to: number
}

export interface SensorReport {
  number: number
  afterCommand: number
  walls: DirectionMap<boolean>
  outcomes: readonly Outcome[]
}

export interface Prediction {
  scan: number
  afterCommand: number
  selected: readonly number[]
  actual: number
  accuracy: number
}

export interface RestartRecord {
  afterCommand: number
  door: number
  destination: number | null
}

export interface AIAction {
  kind: 'move' | 'scan'
  direction?: Direction
  explanation: string
}

// How the belief state changed in one AI step. After a spawn or relocation,
// every possible cell counts as added.
export interface BeliefChange {
  added: readonly number[]
  retained: readonly number[]
  eliminated: readonly number[]
}

export type AIEvent = 'submitted' | 'scanned' | 'false-exit' | 'escaped' | 'out-of-moves'

export interface AILogEntry {
  step: number
  action: AIAction
  event: AIEvent
  before: number
  /** Null when the run ended on this step and no belief update followed. */
  after: number | null
  added: number
  retained: number
  eliminated: number
  vacated?: number
  converged?: number
  remaining: number
  cost: number
  report: SensorReport | null
}

export type CellMark = 'added' | 'retained' | 'eliminated'

export interface GameView {
  id: string
  config: DifficultyConfig
  mode: GameMode
  maze: PublicMaze
  status: GameStatus
  remaining: number
  cooldown: number
  restarts: number
  commands: readonly Command[]
  reports: readonly SensorReport[]
  activeReport: SensorReport | null
  marks: ReadonlyMap<number, CellMark>
  predictions: readonly number[]
  predictionSubmitted: boolean
  predictionSnapshots: readonly Prediction[]
  hint: {
    charges: number
    candidates: readonly number[]
  }
  ai: null | {
    hypothesisCount: number
    locationCount: number
    eliminated: number
    actions: readonly AIAction[]
    log: readonly AILogEntry[]
    change: BeliefChange
  }
}

export interface GameResult {
  id: string
  difficulty: DifficultyId
  mode: GameMode
  status: 'won' | 'lost'
  reason: LossReason | null
  remaining: number
  commands: number
  successes: number
  collisions: number
  scans: number
  restarts: number
  durationSeconds: number
  score: number
  accuracy: number
  finishedAt: number
  maze: Maze
  position: number
  movements: readonly Movement[]
  restartHistory: readonly RestartRecord[]
  predictions: readonly Prediction[]
  aiLog: readonly AILogEntry[]
}
