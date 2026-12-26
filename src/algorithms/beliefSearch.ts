import { moveTo, openNeighbors } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { AIAction, Direction, PublicMaze } from '../types/game'
import type { BeliefSummary } from './beliefState'

const DEPTH = 3
const WIDTH = 6

interface Trajectory {
  cell: number
  trace: string
  weight: number
}

interface Plan {
  candidates: readonly Trajectory[]
  path: readonly Direction[]
  seen: ReadonlySet<string>
  score: number
  positions: number
  afterScan: number
}

function positionSignature(positions: ReadonlySet<number>): string {
  return [...positions].sort((left, right) => left - right).join(',')
}

export class BeliefSearch {
  readonly #maze: PublicMaze
  readonly #doors: ReadonlySet<number>
  readonly #visits = new Map<number, number>()
  readonly #issued = new Map<string, number>()
  #goals = ''
  #distances = new Map<number, number>()

  constructor(maze: PublicMaze) {
    this.#maze = maze
    this.#doors = new Set(maze.doors)
  }

  #distanceToExit(exits: readonly number[]): ReadonlyMap<number, number> {
    const key = exits.join(',')
    if (key === this.#goals) return this.#distances
    const distances = new Map(exits.map(cell => [cell, 0]))
    const queue = [...exits]
    for (let index = 0; index < queue.length; index++) {
      const cell = queue[index]
      for (const next of openNeighbors(this.#maze, cell)) {
        if (this.#doors.has(next) || distances.has(next)) continue
        distances.set(next, distances.get(cell)! + 1)
        queue.push(next)
      }
    }
    this.#goals = key
    return this.#distances = distances
  }

  choose(belief: BeliefSummary, cooldown: number): AIAction {
    if (cooldown === 0) return {
      kind: 'scan',
      explanation: 'Compare the scan’s wall pattern and movement outcomes with the remaining candidate histories.',
    }

    const distances = this.#distanceToExit(belief.possibleExits)
    const goals = new Set(belief.possibleExits)
    const initial = positionSignature(new Set(belief.candidates.map(candidate => candidate.cell)))
    const candidates = belief.candidates.flatMap(({ cell, histories }) => histories.map(trace => ({
      cell, trace, weight: 1 / (belief.locationCount * histories.length),
    })))
    let beam: Plan[] = [{
      candidates, path: [], seen: new Set([initial]), score: 0,
      positions: belief.locationCount, afterScan: belief.locationCount,
    }]

    const depth = Math.min(DEPTH, cooldown)
    for (let level = 0; level < depth; level++) {
      const expanded: Plan[] = []
      for (const plan of beam) {
        // A door encounter ends this simulated trajectory. Its secret identity
        // and the random restart destination are never consulted.
        if (!plan.candidates.length && plan.path.length) {
          expanded.push(plan)
          continue
        }
        for (const direction of DIRECTIONS) {
          const positions = new Set<number>()
          const observations = new Map<string, { weight: number; cells: Set<number> }>()
          const next: Trajectory[] = []
          let progress = 0
          let exploration = 0
          let blocked = 0
          let activeWeight = 0
          for (const candidate of plan.candidates) {
            const { cell, trace, weight } = candidate
            const destination = moveTo(this.#maze, cell, direction)
            if (this.#doors.has(destination)) {
              progress += (goals.has(destination) ? 3 : -3) * weight
              continue
            }

            const moved = destination !== cell
            if (moved) {
              const before = distances.get(cell)
              const after = distances.get(destination)
              if (before !== undefined && after !== undefined) progress += (before - after) * weight
              exploration += weight / (1 + (this.#visits.get(destination) ?? 0))
            } else {
              blocked += weight
            }
            const history = trace + (moved ? '1' : '0')
            next.push({ cell: destination, trace: history, weight })
            positions.add(destination)
            activeWeight += weight
            const observation = history + ':' + this.#maze.openings[destination]
            const group = observations.get(observation) ?? { weight: 0, cells: new Set() }
            group.weight += weight
            group.cells.add(destination)
            observations.set(observation, group)
          }

          let afterScan = 0
          for (const group of observations.values()) afterScan += group.weight * group.cells.size
          if (activeWeight) afterScan /= activeWeight
          const signature = positionSignature(positions)
          const repeated = plan.seen.has(signature)
          const previousAttempts = level === 0 ? this.#issued.get(initial + '/' + direction) ?? 0 : 0
          const gain = Math.log2((1 + plan.positions) / (1 + positions.size))
          const scanGain = Math.log2((1 + plan.afterScan) / (1 + afterScan))
          const reward = 1.4 * gain + 1.3 * scanGain + 1.3 * progress + 0.55 * exploration
            - 0.75 * blocked - (repeated ? 0.4 : 0) - 0.35 * Math.min(previousAttempts, 4)
          expanded.push({
            candidates: next,
            path: [...plan.path, direction],
            seen: new Set([...plan.seen, signature]),
            score: plan.score + reward * (0.66 ** level),
            positions: positions.size,
            afterScan,
          })
        }
      }
      beam = expanded.sort((left, right) => right.score - left.score).slice(0, WIDTH)
    }

    const best = beam[0]
    const direction = best.path[0]
    const key = initial + '/' + direction
    this.#issued.set(key, (this.#issued.get(key) ?? 0) + 1)
    for (const { cell } of belief.candidates) {
      this.#visits.set(cell, (this.#visits.get(cell) ?? 0) + 1 / belief.locationCount)
    }
    const explanation = best.positions < belief.locationCount
      ? 'The planned route can narrow the remaining locations.'
      : best.afterScan < best.positions
        ? 'The next scan can distinguish the wall patterns and outcomes on this route.'
        : 'This route balances progress toward a possible exit with exploring less-tried cells.'
    return { kind: 'move', direction, explanation: explanation + ' Lookahead: ' + best.path.length + '.' }
  }
}
