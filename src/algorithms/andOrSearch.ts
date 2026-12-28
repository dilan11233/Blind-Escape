// AND-OR Search: tarama sonucuna göre dallanan arama
import { moveTo } from '../engine/movement'
import { DIRECTIONS } from '../types/game'
import type { AIAction, Direction, PublicMaze } from '../types/game'
import type { BeliefSummary } from './beliefState'
import { exitDistances, SCAN } from './planner'
import type { Planner, PlannerRules } from './planner'

const HORIZON = 4
// Olası konum sayısını yarıya indirmenin tahmini hamle maliyeti
const HALVING_COST = 2

interface Particle {
  cell: number
  trace: string
}

// AND-OR arama: OR düğümünde ajan en ucuz yönü seçer,
// AND düğümünde her olası tarama sonucu için ayrı dal açılır.
// AND maliyeti, dalların aday sayısıyla ağırlıklı ortalamasıdır.
export class AndOrSearch implements Planner {
  readonly #maze: PublicMaze
  readonly #rules: PlannerRules
  readonly #doors: ReadonlySet<number>
  readonly #fallCost: number
  #exits: ReadonlySet<number> = new Set()
  #distances: ReadonlyMap<number, number> = new Map()
  #orNodes = 0
  #andNodes = 0

  constructor(maze: PublicMaze, rules: PlannerRules) {
    this.#maze = maze
    this.#rules = rules
    this.#doors = new Set(maze.doors)
    this.#fallCost = rules.penalty + 2 * maze.size
  }

  // Adayları, taramada verecekleri rapora göre gruplar
  #reports(particles: readonly Particle[]): Particle[][] {
    const groups = new Map<string, Particle[]>()
    for (const particle of particles) {
      const report = particle.trace + ':' + this.#maze.openings[particle.cell]
      const group = groups.get(report)
      if (group) group.push(particle)
      else groups.set(report, [particle])
    }
    return [...groups.values()]
  }

  // Derinlik sınırında kalan maliyet tahmini
  #estimate(particles: readonly Particle[]): number {
    // Sonraki tarama adayları gruplara böler, her grup ayrı değerlendirilir
    let total = 0
    for (const group of this.#reports(particles)) {
      for (const { cell } of group) total += this.#distances.get(cell) ?? 2 * this.#maze.size
      total += group.length * HALVING_COST * Math.log2(group.length)
    }
    // Kapı riskini ertelemek yok etmez. Bu terim olmazsa ajan emin olmadığı
    // kapılardan sürekli kaçar.
    return total / particles.length + (1 - 1 / this.#exits.size) * this.#fallCost
  }

  // OR düğümü: dört yönden beklenen maliyeti en düşük olan
  #or(particles: readonly Particle[], cooldown: number, depth: number): { cost: number; direction: Direction } {
    this.#orNodes++
    let best = { cost: Infinity, direction: DIRECTIONS[0] as Direction }
    for (const direction of DIRECTIONS) {
      const next: Particle[] = []
      let falls = 0
      for (const { cell, trace } of particles) {
        const destination = moveTo(this.#maze, cell, direction)
        if (this.#exits.has(destination)) falls += 1 - 1 / this.#exits.size
        else if (this.#doors.has(destination)) falls++
        else next.push({ cell: destination, trace: trace + (destination === cell ? '0' : '1') })
      }
      let cost = 1 + falls * this.#fallCost / particles.length
      if (next.length) cost += this.#and(next, cooldown - 1, depth - 1) * next.length / particles.length
      if (cost < best.cost) best = { cost, direction }
    }
    return best
  }

  // AND düğümü: tarama sonuçlarının her biri için plan
  #and(particles: readonly Particle[], cooldown: number, depth: number): number {
    if (depth === 0) return this.#estimate(particles)
    if (cooldown > 0) return this.#or(particles, cooldown, depth).cost
    this.#andNodes++
    let cost = 0
    for (const group of this.#reports(particles)) {
      const located = group.map(({ cell }) => ({ cell, trace: '' }))
      cost += this.#or(located, this.#rules.interval, depth).cost * group.length
    }
    return cost / particles.length
  }

  // Sıradaki hamleyi seçer
  choose(belief: BeliefSummary, cooldown: number): AIAction {
    if (cooldown === 0) return SCAN
    this.#exits = new Set(belief.possibleExits)
    this.#distances = exitDistances(this.#maze, belief.possibleExits)
    this.#orNodes = this.#andNodes = 0
    const particles = belief.candidates.flatMap(({ cell, histories }) => histories.map(trace => ({ cell, trace })))
    const { cost, direction } = this.#or(particles, cooldown, HORIZON)
    return {
      kind: 'move',
      direction,
      explanation: {
        tr: 'Beklenen maliyeti en düşük hamle (' + cost.toFixed(1) + '). İncelenen: ' + this.#orNodes + ' OR düğümü, '
          + this.#andNodes + ' tarama dalı (AND düğümü).',
        en: 'Lowest expected cost (' + cost.toFixed(1) + ') over ' + this.#orNodes + ' OR nodes and '
          + this.#andNodes + ' scan branches (AND nodes).',
      },
      // Özyineleme bellekte tek yol tutar: seviye başına 4 seçenek
      search: { expanded: this.#orNodes + this.#andNodes, frontier: HORIZON * DIRECTIONS.length },
    }
  }
}
