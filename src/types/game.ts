// Projede ortak kullanılan tipler
export const DIRECTIONS = ['up', 'right', 'down', 'left'] as const
export type Direction = (typeof DIRECTIONS)[number]
export type DifficultyId = 'easy' | 'medium' | 'hard' | 'nightmare'
export type GameMode = 'player' | 'ai'
export type GameStatus = 'playing' | 'won' | 'lost'
export type LossReason = 'budget' | 'restarts'

export const ALGORITHM_IDS = ['beam', 'andor', 'astar', 'bfs', 'dfs'] as const
export type AlgorithmId = (typeof ALGORITHM_IDS)[number]

// Planlayıcının yaptığı iş (tek karar ya da tüm koşu toplamı)
export interface SearchStats {
  expanded: number
  // Aynı anda bekleyen en fazla düğüm
  frontier: number
}

export interface DifficultyConfig {
  id: DifficultyId
  label: string
  size: number
  cooldown: number
  budget: number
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
  walls: Record<Direction, boolean>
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

// İki dilde saklanan metin
export interface Localized {
  tr: string
  en: string
}

export interface AIAction {
  kind: 'move' | 'scan'
  direction?: Direction
  explanation: Localized
  search?: SearchStats
}

// Kâhin'in bir adımında inanç durumundaki değişim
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
  // Koşu bu adımda bittiyse null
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
    algorithm: AlgorithmId
    search: SearchStats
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
  algorithm: AlgorithmId | null
  search: SearchStats | null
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
  maze: Maze
  position: number
  movements: readonly Movement[]
  restartHistory: readonly RestartRecord[]
  predictions: readonly Prediction[]
  aiLog: readonly AILogEntry[]
}
