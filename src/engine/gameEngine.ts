import { BeliefState } from '../algorithms/beliefState'
import type { BeliefSummary } from '../algorithms/beliefState'
import { BeliefSearch } from '../algorithms/beliefSearch'
import { generateMaze, validateMaze } from '../algorithms/mazeGenerator'
import { randomRestart } from '../algorithms/randomRestart'
import { DIFFICULTIES } from '../config/difficulty'
import type {
  AIAction, AIEvent, AILogEntry, BeliefChange, Command, DifficultyConfig, Direction, GameMode, GameResult, GameStatus,
  CellMark, GameView, LossReason, Maze, Movement, Prediction, PublicMaze, RestartRecord, SensorReport,
} from '../types/game'
import { resolveMovement } from './movement'
import { averageAccuracy, finalScore, predictionAccuracy } from './scoring'
import { sensorReport } from './sensor'

interface GameOptions {
  maze?: Maze
  random?: () => number
  now?: () => number
}

export class GameEngine {
  readonly config: DifficultyConfig
  readonly mode: GameMode
  readonly #id = globalThis.crypto.randomUUID()
  readonly #maze: Maze
  readonly #publicMaze: PublicMaze
  readonly #agent?: { belief: BeliefState; search: BeliefSearch }
  readonly #hintBelief: BeliefState
  readonly #random: () => number
  readonly #now: () => number
  readonly #started: number
  #position: number
  #remaining: number
  #cooldown: number
  #status: GameStatus = 'playing'
  #reason: LossReason | null = null
  #finished = 0
  #movements: Movement[] = []
  #commands: Command[] = []
  #reports: SensorReport[] = []
  #restartHistory: RestartRecord[] = []
  #activeReport: SensorReport | null = null
  #marks = new Map<number, CellMark>()

  #predictions = new Map<number, Prediction>()
  #predictionSubmitted = false
  #hintCharges = 2
  #hintCandidates: number[] = []
  #actions: AIAction[] = []
  #log: AILogEntry[] = []
  #change: BeliefChange = { added: [], retained: [], eliminated: [] }

  #selectedCells() {
    return [...this.#marks.keys()].filter(cell => this.#marks.get(cell) !== 'eliminated')
  }

  constructor(config: DifficultyConfig, mode: GameMode, options: GameOptions = {}) {
    this.config = config
    this.mode = mode
    this.#random = options.random ?? Math.random
    this.#now = options.now ?? Date.now
    this.#maze = structuredClone(options.maze ?? generateMaze(config, this.#random))
    if (!validateMaze(this.#maze, config)) throw new Error('Invalid maze')
    this.#publicMaze = Object.freeze({
      size: this.#maze.size,
      openings: Object.freeze([...this.#maze.openings]),
      doors: Object.freeze([this.#maze.exit, ...this.#maze.falseExits].sort((left, right) => left - right)),
    })
    if (mode === 'ai') {
      this.#agent = { belief: new BeliefState(this.#publicMaze), search: new BeliefSearch(this.#publicMaze) }
      const added = this.#agent.belief.summary().candidates.map(({ cell }) => cell)
      this.#change = { added, retained: [], eliminated: [] }
    }
    this.#hintBelief = new BeliefState(this.#publicMaze)
    this.#position = this.#maze.start
    this.#remaining = config.budget
    this.#cooldown = config.cooldown
    this.#started = this.#now()
  }

  view(): GameView {
    const belief = this.#status === 'playing' ? this.#agent?.belief : undefined
    const summary = belief?.summary()
    return {
      id: this.#id,
      config: this.config,
      status: this.#status,
      mode: this.mode,
      maze: this.#publicMaze,
      remaining: this.#remaining,
      cooldown: this.#cooldown,
      restarts: this.#restartHistory.length,
      commands: this.#commands.slice(),
      reports: this.#reports.slice(),
      activeReport: this.#activeReport,
      marks: new Map(this.#marks),
      predictions: this.#selectedCells(),
      predictionSubmitted: this.#predictionSubmitted,
      predictionSnapshots: [...this.#predictions.values()].sort((left, right) => left.scan - right.scan),
      hint: {
        charges: this.#hintCharges,
        candidates: this.#hintCandidates.slice(),
      },
      ai: summary && belief ? {
        hypothesisCount: summary.hypothesisCount,
        locationCount: summary.locationCount,
        eliminated: belief.eliminated,
        actions: this.#actions.slice(),
        log: this.#log.slice(),
        change: this.#change,
      } : null,
    }
  }

  togglePrediction(cell: number, mark: CellMark = 'added') {
    if (this.#status !== 'playing' || this.mode !== 'player' ||
        !Number.isInteger(cell) || cell < 0 || cell >= this.config.size ** 2) return
    if (this.#marks.get(cell) === mark) this.#marks.delete(cell)
    else this.#marks.set(cell, mark)
    this.#predictionSubmitted = false
  }

  clearPredictions() {
    if (this.#status !== 'playing' || this.mode !== 'player') return
    this.#marks.clear()
    this.#predictionSubmitted = false
  }

  useHint() {
    if (this.#status !== 'playing' || this.mode !== 'player' || this.#hintCharges === 0) return
    const candidates = this.#hintBelief.summary().candidates.map(candidate => candidate.cell)
    this.#hintCandidates = [...new Set(candidates)].sort((left, right) => left - right)
    this.#hintCharges--
    this.#marks.clear()
    for (const cell of this.#hintCandidates) this.#marks.set(cell, 'retained')
    this.#predictionSubmitted = false
  }

  submitPrediction() {
    if (!this.#activeReport || this.mode !== 'player' || this.#status !== 'playing') return
    const selected = this.#selectedCells().sort((a, b) => a - b)
    const { number, afterCommand } = this.#activeReport
    this.#predictions.set(number, {
      scan: number,
      afterCommand,
      selected,
      actual: this.#position,
      accuracy: predictionAccuracy(selected, this.#position, this.config.size ** 2),
    })
    this.#predictionSubmitted = true
  }

  move(direction: Direction): void {
    if (this.mode === 'player') this.#move(direction)
  }

  #move(direction: Direction) {
    if (this.#status !== 'playing' || this.#cooldown === 0) return
    if (!this.#predictionSubmitted) this.submitPrediction()
    this.#activeReport = null
    this.#predictionSubmitted = false

    const command = { number: this.#commands.length + 1, direction }
    this.#commands.push(command)
    const movement = resolveMovement(this.#maze, this.#position, command)
    this.#movements.push(movement)
    this.#position = movement.to
    this.#remaining--
    this.#cooldown = Math.max(0, this.#cooldown - 1)

    if (this.#position === this.#maze.exit) {
      this.#finish('won')
    } else if (this.#maze.falseExits.includes(this.#position)) {
      this.#fall(command)
    } else if (this.#remaining === 0) {
      this.#finish('lost', 'budget')
    } else {
      this.#agent?.belief.submit(command)
      this.#hintBelief.submit(command)
    }
  }

  #fall(command: Command) {
    const afterCommand = command.number
    const restartExceeded = this.#restartHistory.length >= this.config.maxRestarts
    const door = this.#position
    this.#remaining = Math.max(0, this.#remaining - this.config.penalty)
    this.#cooldown = this.config.cooldown
    this.#marks.clear()
    if (restartExceeded || this.#remaining === 0) {
      this.#restartHistory.push({ afterCommand, door, destination: null })
      this.#finish('lost', restartExceeded ? 'restarts' : 'budget')
      return
    }
    this.#position = randomRestart(this.#maze, this.#random)
    this.#restartHistory.push({ afterCommand, door, destination: this.#position })
    this.#agent?.belief.restart(command)
    this.#hintBelief.restart(command)
  }

  scan(): void {
    if (this.mode === 'player') this.#scan()
  }

  #scan() {
    if (this.#status !== 'playing' || this.#cooldown !== 0) return
    const previous = this.#reports.at(-1)?.afterCommand ?? 0
    const report = sensorReport(this.#maze, this.#position, this.#movements.slice(previous), this.#reports.length + 1, this.#commands.length)
    this.#reports.push(report)
    this.#activeReport = report
    this.#cooldown = this.config.cooldown
    this.#agent?.belief.observe(report)
    this.#hintBelief.observe(report)
  }

  stepAI(): void {
    if (!this.#agent || this.#status !== 'playing') return
    const { search, belief } = this.#agent
    const before = belief.summary()
    const remaining = this.#remaining
    const falls = this.#restartHistory.length
    const action = search.choose(before, this.#cooldown)
    this.#actions.push(action)
    if (action.kind === 'scan') this.#scan()
    else if (action.direction) this.#move(action.direction)
    this.#record(action, before, remaining, this.#restartHistory.length > falls)
  }

  #record(action: AIAction, before: BeliefSummary, remaining: number, fell: boolean) {
    const playing = this.#status === 'playing'
    const after = playing ? this.#agent!.belief.summary() : null
    const previous = new Set(before.candidates.map(({ cell }) => cell))
    const current = new Set(after?.candidates.map(({ cell }) => cell))
    const added = [...current].filter(cell => !previous.has(cell))
    const retained = [...current].filter(cell => previous.has(cell))
    const removed = [...previous].filter(cell => !current.has(cell))
    const event: AIEvent = fell ? 'false-exit' : action.kind === 'scan' ? 'scanned'
      : playing ? 'submitted' : this.#status === 'won' ? 'escaped' : 'out-of-moves'
    // A fall replaces the belief state instead of refining it, so there is no diff.
    const counted = playing && !fell
    const eliminated = event === 'scanned' ? removed : []
    const converged = event === 'submitted' && after
      ? after.candidates.filter(candidate => candidate.histories.length > 1).length
      : 0
    this.#log.push({
      step: this.#log.length + 1,
      action,
      event,
      before: before.locationCount,
      after: after?.locationCount ?? null,
      added: counted ? added.length : 0,
      retained: counted ? retained.length : 0,
      eliminated: eliminated.length,
      vacated: event === 'submitted' ? removed.length : 0,
      converged,
      remaining: this.#remaining,
      cost: remaining - this.#remaining,
      report: action.kind === 'scan' ? this.#activeReport : null,
    })
    this.#change = fell ? { added: [...current], retained: [], eliminated: [] } : { added, retained, eliminated }
  }

  #finish(status: 'won' | 'lost', reason: LossReason | null = null) {
    this.#status = status
    this.#reason = reason
    this.#finished = this.#now()
  }

  result(): GameResult | null {
    if (this.#status === 'playing') return null
    const predictions = [...this.#predictions.values()]
    const accuracy = averageAccuracy(predictions)
    const successes = this.#movements.filter(move => move.success).length
    return {
      id: this.#id,
      difficulty: this.config.id,
      mode: this.mode,
      status: this.#status,
      reason: this.#reason,
      remaining: this.#remaining,
      commands: this.#movements.length,
      successes,
      collisions: this.#movements.length - successes,
      scans: this.#reports.length,
      restarts: this.#restartHistory.length,
      durationSeconds: Math.max(0, (this.#finished - this.#started) / 1000),
      score: finalScore(this.#status === 'won', this.#remaining, Object.keys(DIFFICULTIES).indexOf(this.config.id), accuracy),
      accuracy,
      finishedAt: this.#finished,
      maze: structuredClone(this.#maze),
      position: this.#position,
      movements: this.#movements.slice(),
      restartHistory: this.#restartHistory.slice(),
      predictions,
      aiLog: this.#log.slice(),
    }
  }
}
