// İnanç durumu (belief state): ajanın bulunabileceği karelerin takibi
import type { Command, PublicMaze, SensorReport } from '../types/game'
import { DIRECTIONS } from '../types/game'
import { isOpen, moveTo } from '../engine/movement'
import { reachableCells } from './mazeGenerator'

// Bir kareye birden çok geçmişle gelinebilir. Her geçmişin yanında, o geçmişe
// göre hangi kapıların gerçek çıkış olabileceği bit kümesi olarak tutulur.
type Histories = Map<string, number>
type Candidates = Map<number, Histories>

interface Episode {
  after: number
  through: number
  exitsByHistory: Histories
}

export interface BeliefSummary {
  candidates: readonly { cell: number; histories: readonly string[] }[]
  possibleExits: readonly number[]
  hypothesisCount: number
  locationCount: number
}

function mergeHistory(histories: Histories, trace: string, exits: number) {
  histories.set(trace, (histories.get(trace) ?? 0) | exits)
}

function observedTrace(report: SensorReport, after: number, through: number): string {
  return report.outcomes
    .filter(outcome => outcome.number > after && outcome.number <= through)
    .map(outcome => outcome.success ? '1' : '0').join('')
}

export class BeliefState {
  readonly #maze: PublicMaze
  readonly #doorMasks: ReadonlyMap<number, number>
  readonly #spawnMasks: Map<number, number> = new Map()
  #candidates: Candidates
  #episodes: Episode[] = []
  #after = 0
  #summary?: BeliefSummary
  eliminated = 0

  constructor(maze: PublicMaze) {
    this.#maze = maze
    this.#doorMasks = new Map(maze.doors.map((door, index) => [door, 1 << index]))

    // Gerçek kapı bilinmediği için her kapı sırayla gerçek varsayılır ve
    // ona başka kapıdan geçmeden ulaşabilen kareler başlangıç adayı olur.
    for (const [door, bit] of this.#doorMasks) {
      const excluded = new Set(maze.doors.filter(other => other !== door))
      for (const cell of reachableCells(maze, door, excluded)) {
        if (cell !== door) this.#spawnMasks.set(cell, (this.#spawnMasks.get(cell) ?? 0) | bit)
      }
    }
    this.#candidates = this.#spawns(-1)
  }

  #spawns(possibleExits: number): Candidates {
    const candidates: Candidates = new Map()
    for (const [cell, exits] of this.#spawnMasks) {
      const valid = exits & possibleExits
      if (valid) candidates.set(cell, new Map([['', valid]]))
    }
    return candidates
  }

  // Bütün adayları komutun yönünde ilerletir
  #advance(command: Command, fell: boolean): Candidates {
    const next: Candidates = new Map()
    for (const [cell, histories] of this.#candidates) {
      const destination = moveTo(this.#maze, cell, command.direction)
      const door = this.#doorMasks.get(destination) ?? 0
      // Kapıya girmek hamleyi bitirir. Kapı olayı olmadıysa kapıya giren
      // adaylar elenir.
      if (Boolean(door) !== fell) continue
      const outcomes = next.get(destination) ?? new Map()
      const outcome = destination === cell ? '0' : '1'
      for (const [trace, exits] of histories) {
        const valid = exits & ~door
        if (valid) mergeHistory(outcomes, trace + outcome, valid)
      }
      if (outcomes.size) next.set(destination, outcomes)
    }
    return next
  }

  // Normal hamleden sonra güncelleme
  submit(command: Command) {
    this.#candidates = this.#advance(command, false)
    this.#summary = undefined
  }

  // Sahte kapıya düşüldükten sonra: o kapı gerçek olamaz, adaylar baştan kurulur
  restart(command: Command) {
    const exitsByHistory: Histories = new Map()
    let possibleExits = 0
    for (const histories of this.#advance(command, true).values()) {
      for (const [trace, exits] of histories) {
        mergeHistory(exitsByHistory, trace, exits)
        possibleExits |= exits
      }
    }
    this.#episodes.push({ after: this.#after, through: command.number, exitsByHistory })
    this.#after = command.number
    this.#candidates = this.#spawns(possibleExits)
    this.#summary = undefined
  }

  // Tarama gelince uyuşmayan adayları eler (kısıt kontrolü)
  observe(report: SensorReport) {
    const before = this.summary().hypothesisCount
    let possibleExits = -1
    for (const episode of this.#episodes) {
      const trace = observedTrace(report, episode.after, episode.through)
      possibleExits &= episode.exitsByHistory.get(trace) ?? 0
    }

    const trace = observedTrace(report, this.#after, report.afterCommand)
    const survivors: Candidates = new Map()
    for (const [cell, histories] of this.#candidates) {
      const exits = (histories.get(trace) ?? 0) & possibleExits
      if (exits && DIRECTIONS.every(direction => report.walls[direction] === !isOpen(this.#maze, cell, direction))) {
        survivors.set(cell, new Map([['', exits]]))
      }
    }
    this.eliminated += before - survivors.size
    this.#candidates = survivors
    this.#episodes = []
    this.#after = report.afterCommand
    this.#summary = undefined
  }

  // Algoritmalara verilen özet
  summary(): BeliefSummary {
    if (this.#summary) return this.#summary
    let hypothesisCount = 0
    let exits = 0
    const candidates = [...this.#candidates].map(([cell, histories]) => {
      hypothesisCount += histories.size
      for (const possibilities of histories.values()) exits |= possibilities
      return { cell, histories: [...histories.keys()] }
    })

    return this.#summary = {
      candidates,
      possibleExits: this.#maze.doors.filter(door => exits & (this.#doorMasks.get(door) ?? 0)),
      hypothesisCount,
      locationCount: candidates.length,
    }
  }
}
