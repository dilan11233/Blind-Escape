// Arama algoritmaları ve karşılaştırma testleri
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BeliefState } from '../algorithms/beliefState'
import type { BeliefSummary } from '../algorithms/beliefState'
import { classicSearch } from '../algorithms/classicSearch'
import type { ClassicStrategy } from '../algorithms/classicSearch'
import { generateMaze } from '../algorithms/mazeGenerator'
import { BeliefProblem, exitDistances, seededRandom } from '../algorithms/planner'
import { AttemptComparison } from '../components/Attempts'
import { DIFFICULTIES } from '../config/difficulty'
import { GameEngine } from '../engine/gameEngine'
import { ALGORITHM_IDS } from '../types/game'
import type { AlgorithmId, DifficultyConfig, Maze, PublicMaze } from '../types/game'

const createMazes = (config: DifficultyConfig, count: number, seed: number) =>
  Array.from({ length: count }, (_, index) => generateMaze(config, seededRandom(seed + index * 7919)))
function finishRun(engine: GameEngine) {
  while (!engine.result()) engine.stepAI()
  return engine.result()!
}
const playRun = (config: DifficultyConfig, algorithm: AlgorithmId, maze: Maze) =>
  finishRun(new GameEngine(config, 'ai', { maze, algorithm, relocationSeed: 1 }))
const topology = (maze: Maze): PublicMaze => ({
  size: maze.size, openings: maze.openings, doors: [maze.exit, ...maze.falseExits].sort((a, b) => a - b),
})
const known = (cells: number[], exits: number[]): BeliefSummary => ({
  candidates: cells.map(cell => ({ cell, histories: [''] })), possibleExits: exits,
  hypothesisCount: cells.length, locationCount: cells.length,
})
const strategies: ClassicStrategy[] = ['bfs', 'dfs', 'astar']
const mazes = createMazes(DIFFICULTIES.easy, 8, 11)

function finish(problem: BeliefProblem, path: readonly string[]) {
  return path.reduce((cells, direction) => problem.successors(cells).find(next => next.direction === direction)!.cells, problem.initial)
}

describe('Classic searches', () => {
  it.each(strategies)('%s finds the only route when the position is known', strategy => {
    for (const maze of mazes) {
      const map = topology(maze)
      const problem = new BeliefProblem(map, known([maze.start], [maze.exit]))
      const { path, solved } = classicSearch(problem, strategy)
      expect(solved).toBe(true)
      expect(path).toHaveLength(exitDistances(map, [maze.exit]).get(maze.start)!)
      expect(finish(problem, path)).toEqual([])
    }
  })

  it('keeps the textbook guarantees when several positions are possible', () => {
    for (const maze of mazes) {
      const cells = maze.openings.map((_, cell) => cell).filter(cell => cell !== maze.exit).slice(0, 4)
      const problem = new BeliefProblem(topology(maze), known(cells, [maze.exit]))
      const run = Object.fromEntries(strategies.map(strategy => [strategy, classicSearch(problem, strategy, 200000)]))
      for (const { path, solved } of Object.values(run)) {
        expect(solved).toBe(true)
        expect(finish(problem, path)).toEqual([])
        expect(path.length).toBeGreaterThanOrEqual(run.bfs.path.length)
      }
      for (const { cost } of Object.values(run)) expect(cost).toBeGreaterThanOrEqual(run.astar.cost - 1e-9)
    }
  })
})

describe('Selectable planners', () => {
  it.each(ALGORITHM_IDS)('%s repeats its run and decides from public information only', algorithm => {
    const config = DIFFICULTIES.hard
    const [maze] = createMazes(config, 1, 5)
    const first = playRun(config, algorithm, maze)
    const second = playRun(config, algorithm, maze)
    expect(second.movements).toEqual(first.movements)
    expect(first.algorithm).toBe(algorithm)
    expect(first.search!.expanded).toBeGreaterThan(0)

    // Farklı gizli başlangıç, ilk taramaya kadar aynı kararları vermeli
    const map = topology(maze)
    const other = new BeliefState(map).summary().candidates.map(({ cell }) => cell)
      .filter(start => start !== maze.start && exitDistances(map, [maze.exit]).has(start))
    const engines = [maze.start, ...other.slice(0, 6)].map(start =>
      new GameEngine(config, 'ai', { algorithm, maze: { ...maze, start } }))
    for (const engine of engines) engine.stepAI()
    const decisions = engines.map(engine => engine.view().ai?.actions).filter(Boolean)
    expect(decisions.length).toBeGreaterThan(1)
    for (const decision of decisions) expect(decision).toEqual(decisions[0])
  })

  it('escapes nearly every small maze', () => {
    const trials = createMazes(DIFFICULTIES.easy, 10, 42)
    for (const algorithm of ALGORITHM_IDS) {
      const wins = trials.filter(maze => playRun(DIFFICULTIES.easy, algorithm, maze).status === 'won')
      expect(wins.length, algorithm).toBeGreaterThanOrEqual(9)
    }
  })

  it.each([['bfs', 1], ['dfs', 0], ['astar', 1]] as const)('%s drops its old plan and searches again after a false exit', (algorithm, index) => {
    // Bu labirentlerde sahte kapı olası çıkışları değiştirmez, eski plan bu yüzden sürüyordu
    const config = DIFFICULTIES.nightmare
    const maze = createMazes(config, index + 1, 1000)[index]
    const { aiLog } = finishRun(new GameEngine(config, 'ai', { maze, algorithm, relocationSeed: index + 1 }))
    const next = aiLog.filter((_, step) => aiLog[step - 1]?.event === 'false-exit')
    expect(next.length).toBeGreaterThan(0)
    for (const { action } of next) expect(action.search!.expanded).toBeGreaterThan(0)
  })

  it('rematches on the same maze, start, and relocations', () => {
    const config = DIFFICULTIES.hard
    let falls = 0
    for (const maze of createMazes(config, 6, 5)) {
      const engine = new GameEngine(config, 'ai', { maze, relocationSeed: 7 })
      const first = finishRun(engine)
      const other = finishRun(engine.rematch('dfs'))
      const again = finishRun(engine.rematch('beam'))
      expect(other.algorithm).toBe('dfs')
      expect(other.maze).toEqual(first.maze)
      expect(again.movements).toEqual(first.movements)
      expect(again.restartHistory).toEqual(first.restartHistory)
      const landings = [first, other].map(run => run.restartHistory.map(event => event.destination).filter(cell => cell !== null))
      const shared = Math.min(landings[0].length, landings[1].length)
      expect(landings[0].slice(0, shared)).toEqual(landings[1].slice(0, shared))
      falls += shared
    }
    expect(falls).toBeGreaterThan(0)
  })
})

it('compares the runs the user made and offers only untried algorithms', () => {
  const [maze] = createMazes(DIFFICULTIES.easy, 1, 3)
  const attempts = (['bfs', 'dfs'] as const).map(id => playRun(DIFFICULTIES.easy, id, maze))
  const html = renderToStaticMarkup(createElement(AttemptComparison, { attempts, latest: attempts[1], tryAlgorithm: () => {} }))
  expect(html.match(/<figure/g)).toHaveLength(2)
  const offers = html.slice(html.indexOf('class="untried"'), html.indexOf('<table'))
  for (const name of ['Beam Search', 'AND-OR Search', 'A* Search']) expect(offers).toContain(name)
  expect(offers).not.toMatch(/BFS|DFS/)
})

it('explains every decision in both languages', () => {
  const [maze] = createMazes(DIFFICULTIES.hard, 1, 5)
  for (const algorithm of ALGORITHM_IDS) for (const { action } of playRun(DIFFICULTIES.hard, algorithm, maze).aiLog) {
    expect(action.explanation.tr).toBeTruthy()
    expect(action.explanation.en).toBeTruthy()
    expect(action.explanation.tr).not.toBe(action.explanation.en)
  }
})
