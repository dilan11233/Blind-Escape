// Beam Search: varsayılan algoritma. Birkaç hamle ileri bakar, her seviyede en iyi planları tutar.
import { moveTo } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { AIAction, Direction, PublicMaze } from '../types/game'
import type { BeliefSummary } from './beliefState'
import { exitDistances, SCAN } from './planner'
import type { Planner } from './planner'

// İleri bakılan hamle sayısı ve her seviyede tutulan plan sayısı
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

export class BeamSearch implements Planner {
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

  // Çıkış mesafeleri, olası çıkışlar değişene kadar yeniden hesaplanmaz
  #distanceToExit(exits: readonly number[]): ReadonlyMap<number, number> {
    const key = exits.join(',')
    if (key === this.#goals) return this.#distances
    this.#goals = key
    return this.#distances = exitDistances(this.#maze, exits)
  }

  // Sıradaki hamleyi seçer
  choose(belief: BeliefSummary, cooldown: number): AIAction {
    if (cooldown === 0) return SCAN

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
    let nodes = 0
    let frontier = 1
    for (let level = 0; level < depth; level++) {
      const expanded: Plan[] = []
      for (const plan of beam) {
        // Kapıya giren aday için simülasyon biter. Kapının gerçek olup olmadığı
        // ve yeniden başlama yeri bilinmez, burada da kullanılmaz.
        if (!plan.candidates.length && plan.path.length) {
          expanded.push(plan)
          continue
        }
        nodes++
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

          // Taramadan sonra kalması beklenen konum sayısı
          let afterScan = 0
          for (const group of observations.values()) afterScan += group.weight * group.cells.size
          if (activeWeight) afterScan /= activeWeight
          const signature = positionSignature(positions)
          const repeated = plan.seen.has(signature)
          const previousAttempts = level === 0 ? this.#issued.get(initial + '/' + direction) ?? 0 : 0
          const gain = Math.log2((1 + plan.positions) / (1 + positions.size))
          const scanGain = Math.log2((1 + plan.afterScan) / (1 + afterScan))
          // Puan: bilgi kazancı + çıkışa yaklaşma + keşif, eksi çarpma ve tekrar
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
      // Yalnızca en iyi WIDTH plan sonraki seviyeye geçer
      frontier = Math.max(frontier, expanded.length)
      beam = expanded.sort((left, right) => right.score - left.score).slice(0, WIDTH)
    }

    // En iyi planın sadece ilk hamlesi oynanır
    const best = beam[0]
    const direction = best.path[0]
    const key = initial + '/' + direction
    this.#issued.set(key, (this.#issued.get(key) ?? 0) + 1)
    for (const { cell } of belief.candidates) {
      this.#visits.set(cell, (this.#visits.get(cell) ?? 0) + 1 / belief.locationCount)
    }
    const explanation = best.positions < belief.locationCount
      ? { tr: 'Planlanan rota olası konumları azaltabilir.', en: 'The planned route can narrow the remaining locations.' }
      : best.afterScan < best.positions
        ? { tr: 'Bu rotada sonraki tarama, adayları duvarlara ve hareket sonuçlarına göre ayırabilir.', en: 'The next scan can distinguish the wall patterns and outcomes on this route.' }
        : { tr: 'Bu rota olası bir çıkışa yaklaşmayı az denenen kareleri keşfetmekle dengeler.', en: 'This route balances progress toward a possible exit with exploring less-tried cells.' }
    return {
      kind: 'move',
      direction,
      explanation: {
        tr: explanation.tr + ' İleri bakış: ' + best.path.length + ' hamle.',
        en: explanation.en + ' Lookahead: ' + best.path.length + '.',
      },
      search: { expanded: nodes, frontier },
    }
  }
}
