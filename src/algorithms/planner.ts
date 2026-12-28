// Algoritmaların ortak parçaları: arayüz, çıkış mesafeleri ve arama probleminin tanımı
import { moveTo, openNeighbors } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { AIAction, Direction, PublicMaze } from '../types/game'
import type { BeliefSummary } from './beliefState'

// Bütün algoritmaların uyduğu arayüz: inanç durumunu alır, sonraki eylemi döndürür
export interface Planner {
  choose(belief: BeliefSummary, cooldown: number): AIAction
  // Random Restart sonrası: eski konum için saklanan plan varsa bırakılır
  reset?(): void
}

export interface PlannerRules {
  // İki tarama arasındaki hamle sayısı
  interval: number
  // Sahte çıkışın hamle cezası
  penalty: number
}

export const SCAN: AIAction = {
  kind: 'scan',
  explanation: {
    tr: 'Taramadaki duvarları ve hareket sonuçlarını kalan aday geçmişlerle karşılaştır.',
    en: 'Compare the scan’s wall pattern and movement outcomes with the remaining candidate histories.',
  },
}

// Tohumlu rastgele sayı üreteci: aynı tohum aynı diziyi verir
export function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

// Her kareden en yakın olası çıkışa mesafe (BFS, başka kapıdan geçmeden)
export function exitDistances(maze: PublicMaze, exits: readonly number[]): Map<number, number> {
  const doors = new Set(maze.doors)
  const distances = new Map(exits.map(cell => [cell, 0]))
  const queue = [...exits]
  for (let index = 0; index < queue.length; index++) {
    for (const next of openNeighbors(maze, queue[index])) {
      if (doors.has(next) || distances.has(next)) continue
      distances.set(next, distances.get(queue[index])! + 1)
      queue.push(next)
    }
  }
  return distances
}

// Ajanın bulunabileceği kareler (sıralı)
export type BeliefCells = readonly number[]

interface Successor {
  cells: BeliefCells
  direction: Direction
  cost: number
}

// BFS, DFS ve A*'ın ortak arama problemi.
// Durum: olası kareler kümesi. Eylem: tüm adaylara uygulanan bir yön.
// Hedef: boş küme, yani her aday olası bir çıkışa ulaşmış.
export class BeliefProblem {
  readonly initial: BeliefCells
  readonly #maze: PublicMaze
  readonly #doors: ReadonlySet<number>
  readonly #exits: ReadonlySet<number>
  readonly #distances: ReadonlyMap<number, number>
  readonly #far: number

  constructor(maze: PublicMaze, belief: BeliefSummary) {
    this.#maze = maze
    this.#doors = new Set(maze.doors)
    this.#exits = new Set(belief.possibleExits)
    this.#distances = exitDistances(maze, belief.possibleExits)
    this.#far = 2 * maze.size
    this.initial = belief.candidates.map(({ cell }) => cell).sort((left, right) => left - right)
  }

  key(cells: BeliefCells): string {
    return String.fromCharCode(...cells)
  }

  isGoal(cells: BeliefCells): boolean {
    return cells.length === 0
  }

  // Bir yönü bütün adaylara uygular, yeni durum ve maliyeti döndürür
  successors(cells: BeliefCells): Successor[] {
    return DIRECTIONS.map(direction => {
      const next = new Set<number>()
      let blocked = 0
      let trapped = 0
      for (const cell of cells) {
        // Sahte olduğu bilinen kapıya giren aday orada kalır, plan hedefe ulaşamaz
        const destination = this.#doors.has(cell) ? cell : moveTo(this.#maze, cell, direction)
        if (this.#exits.has(destination)) continue
        if (destination === cell) blocked++
        else if (this.#doors.has(destination)) trapped++
        next.add(destination)
      }
      return {
        cells: [...next].sort((left, right) => left - right),
        direction,
        // Hamle başına 1, duvara çarpan ve sahte kapıya düşen adaylar için ek maliyet
        cost: 1 + (blocked + 5 * trapped) / cells.length,
      }
    })
  }

  #distance(cell: number): number {
    return this.#distances.get(cell) ?? this.#far
  }

  // A* sezgiseli h(n): en uzaktaki adayın çıkışa mesafesi. Kabul edilebilir (admissible).
  farthest(cells: BeliefCells): number {
    return cells.reduce((most, cell) => Math.max(most, this.#distance(cell)), 0)
  }

  // Yarım kalan planları karşılaştırmak için toplam mesafe. Kabul edilebilir değil.
  spread(cells: BeliefCells): number {
    return cells.reduce((sum, cell) => sum + 1 + this.#distance(cell), 0)
  }
}
