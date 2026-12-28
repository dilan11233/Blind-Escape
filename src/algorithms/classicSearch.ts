// BFS, DFS ve A*: üçü de planner.ts içindeki BeliefProblem üzerinde çalışır
import type { AIAction, Direction, PublicMaze, SearchStats } from '../types/game'
import type { BeliefSummary } from './beliefState'
import { BeliefProblem, SCAN } from './planner'
import type { BeliefCells, Planner } from './planner'

export type ClassicStrategy = 'bfs' | 'dfs' | 'astar'

// Bir plan için en fazla açılacak düğüm sayısı
const NODE_LIMIT = 1500

interface Node {
  cells: BeliefCells
  parent: Node | null
  direction: Direction | null
  depth: number
  cost: number
  priority: number
  order: number
}

interface SearchOutcome {
  path: Direction[]
  cost: number
  solved: boolean
  stats: SearchStats
}

// İkili yığın (min-heap) ile öncelik kuyruğu
class PriorityQueue {
  readonly #heap: Node[] = []
  get size() { return this.#heap.length }

  // Eşit öncelikte önce giren önce çıkar, bu yüzden BFS düz FIFO kuyruk gibi çalışır
  #before(left: Node, right: Node) {
    return left.priority < right.priority || (left.priority === right.priority && left.order < right.order)
  }

  push(node: Node) {
    const heap = this.#heap
    let index = heap.push(node) - 1
    while (index > 0) {
      const parent = (index - 1) >> 1
      if (!this.#before(node, heap[parent])) break
      heap[index] = heap[parent]
      index = parent
    }
    heap[index] = node
  }

  pop(): Node | undefined {
    const heap = this.#heap
    const top = heap[0]
    const last = heap.pop()
    if (!last || !heap.length) return top
    let index = 0
    for (;;) {
      let child = 2 * index + 1
      if (child >= heap.length) break
      if (child + 1 < heap.length && this.#before(heap[child + 1], heap[child])) child++
      if (!this.#before(heap[child], last)) break
      heap[index] = heap[child]
      index = child
    }
    heap[index] = last
    return top
  }
}

// Seçilen stratejiyle hedefe kadar arar, bulduğu yolu döndürür
export function classicSearch(problem: BeliefProblem, strategy: ClassicStrategy, limit = NODE_LIMIT): SearchOutcome {
  let expanded = 0
  let frontier = 1
  let order = 0
  const root: Node = { cells: problem.initial, parent: null, direction: null, depth: 0, cost: 0, priority: 0, order: 0 }
  // Düğüm sınırına takılırsa kullanılacak en iyi kısmi plan
  let best: Node | null = null
  let bestSpread = Infinity

  // Düğümü açar ve dört yön için çocuklarını üretir
  const expand = (node: Node): Node[] => {
    expanded++
    return problem.successors(node.cells).map(({ cells, direction, cost }) => {
      const child: Node = {
        cells, direction, parent: node, depth: node.depth + 1, cost: node.cost + cost, priority: 0, order: ++order,
      }
      const spread = problem.spread(cells)
      if (spread < bestSpread) {
        best = child
        bestSpread = spread
      }
      // A*: f = g + h, BFS: derinlik
      child.priority = strategy === 'astar' ? child.cost + problem.farthest(cells) : child.depth
      return child
    })
  }

  // BFS ve A* aynı döngüyü kullanır, yalnızca öncelik farklı
  const bestFirst = (): Node | null => {
    const queue = new PriorityQueue()
    const cheapest = new Map([[problem.key(root.cells), 0]])
    const closed = new Set<string>()
    queue.push(root)
    while (queue.size && expanded < limit) {
      const node = queue.pop()!
      if (problem.isGoal(node.cells)) return node
      const key = problem.key(node.cells)
      if (closed.has(key)) continue
      closed.add(key)
      for (const child of expand(node)) {
        // BFS'te her adım eşit, hedefe ulaşan ilk yol en kısadır
        if (strategy === 'bfs' && problem.isGoal(child.cells)) return child
        const childKey = problem.key(child.cells)
        const known = cheapest.get(childKey)
        const value = strategy === 'bfs' ? child.depth : child.cost
        if (closed.has(childKey) || (known !== undefined && known <= value)) continue
        cheapest.set(childKey, value)
        queue.push(child)
      }
      frontier = Math.max(frontier, queue.size)
    }
    return null
  }

  // DFS: yığın kullanır, son eklenen düğümden devam eder
  const depthFirst = (): Node | null => {
    const stack = [root]
    const visited = new Set<string>()
    while (stack.length && expanded < limit) {
      const node = stack.pop()!
      if (problem.isGoal(node.cells)) return node
      const key = problem.key(node.cells)
      if (visited.has(key)) continue
      visited.add(key)
      stack.push(...expand(node).reverse())
      frontier = Math.max(frontier, stack.length)
    }
    return null
  }

  const goal = strategy === 'dfs' ? depthFirst() : bestFirst()
  const end: Node = goal ?? best!
  // Hedeften köke geri giderek yolu çıkarır
  const path: Direction[] = []
  for (let node: Node = end; node.parent; node = node.parent) path.unshift(node.direction!)
  return { path, cost: end.cost, solved: goal !== null, stats: { expanded, frontier } }
}

// Planı, tarama aday eleyene ya da sahte kapıya girilene kadar izler; sonra yeniden arar.
export class ClassicPlanner implements Planner {
  readonly #maze: PublicMaze
  readonly #strategy: ClassicStrategy
  #plan: Direction[] = []
  #length = 0
  #exits = ''
  #scanned: number | null = null

  constructor(maze: PublicMaze, strategy: ClassicStrategy) {
    this.#maze = maze
    this.#strategy = strategy
  }

  reset() {
    this.#plan = []
  }

  choose(belief: BeliefSummary, cooldown: number): AIAction {
    if (cooldown === 0) {
      this.#scanned = belief.locationCount
      return SCAN
    }
    if (this.#scanned !== null && this.#scanned !== belief.locationCount) this.#plan = []
    this.#scanned = null
    // Sahte kapıya girince olası çıkışlar da değişir
    const exits = belief.possibleExits.join(',')
    if (this.#plan.length && exits === this.#exits) {
      return {
        kind: 'move',
        direction: this.#plan.shift()!,
        explanation: {
          tr: 'Mevcut plana devam: ' + this.#length + ' adımın ' + (this.#length - this.#plan.length) + '. adımı.',
          en: 'Continue the current plan, step ' + (this.#length - this.#plan.length) + ' of ' + this.#length + '.',
        },
        search: { expanded: 0, frontier: 0 },
      }
    }
    const { path, solved, stats } = classicSearch(new BeliefProblem(this.#maze, belief), this.#strategy)
    this.#exits = exits
    this.#length = path.length
    this.#plan = path.slice(1)
    return {
      kind: 'move',
      direction: path[0],
      explanation: solved
        ? {
            tr: 'Tüm adayları olası bir çıkışa götüren ' + path.length + ' hamlelik plan bulundu.',
            en: 'Found a ' + path.length + '-move plan that leads every candidate to a possible exit.',
          }
        : {
            tr: stats.expanded + ' düğümde tam plan bulunamadı. En umut verici kısmi plan izleniyor.',
            en: 'No complete plan within ' + stats.expanded + ' expanded nodes. Follow the most promising partial plan.',
          },
      search: stats,
    }
  }
}
