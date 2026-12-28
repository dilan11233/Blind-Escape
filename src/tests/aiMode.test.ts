// Kâhin modu ekranı ve karar günlüğü testleri
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BeliefState } from '../algorithms/beliefState'
import { generateMaze, reachableCells } from '../algorithms/mazeGenerator'
import { AIBeliefGrid } from '../components/AIBeliefGrid'
import { AIHistory } from '../components/AIHistory'
import { aiComment, playerComment } from '../config/mascot'
import { DIFFICULTIES } from '../config/difficulty'
import { GameEngine } from '../engine/gameEngine'
import type { Maze } from '../types/game'

function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const doorsOf = (maze: Maze) => [maze.exit, ...maze.falseExits].sort((a, b) => a - b)
const sorted = (cells: Iterable<number>) => [...cells].sort((a, b) => a - b)

describe('AI Mode map', () => {
  it('draws the maze and belief state without revealing the position or the real door', () => {
    const maze = generateMaze(DIFFICULTIES.hard, generator(21))
    const [door] = maze.falseExits
    const swapped = { ...maze, exit: door, falseExits: [maze.exit, ...maze.falseExits.slice(1)] }
    const reachable = generateMaze(DIFFICULTIES.hard, generator(21)).start
    const render = (layout: Maze) => {
      const engine = new GameEngine(DIFFICULTIES.hard, 'ai', { maze: layout })
      const view = engine.view()
      expect(view).not.toHaveProperty('position')
      expect(engine.result()).toBeNull()
      expect(view.ai!.change.added).toHaveLength(view.ai!.locationCount)
      return renderToStaticMarkup(createElement(AIBeliefGrid, { view }))
    }
    const html = render(maze)
    expect(html.match(/maze-door/g)).toHaveLength(3)
    expect(html.match(/border-up/g)).toHaveLength(maze.openings.filter(mask => !(mask & 1)).length)
    expect(html.match(/border-left/g)).toHaveLength(maze.openings.filter(mask => !(mask & 8)).length)
    const starts = [...reachableCells(swapped, swapped.exit, new Set(swapped.falseExits))].filter(cell => cell !== swapped.exit)
    expect(render({ ...swapped, start: starts.includes(reachable) ? reachable : starts[0] })).toBe(html)
  })
})

it('opens a door only when the escape is celebrated', () => {
  const maze = generateMaze(DIFFICULTIES.hard, generator(21))
  const view = new GameEngine(DIFFICULTIES.hard, 'ai', { maze }).view()
  const render = (party: { cell: number; style: number } | null) => renderToStaticMarkup(createElement(AIBeliefGrid, { view, party }))
  expect(render(null)).not.toContain('door-party')
  const styles = [0, 1, 2, 3].map(style => render({ cell: maze.exit, style }))
  for (const html of styles) expect(html.match(/door-party/g)).toHaveLength(1)
  expect(new Set(styles).size).toBe(4)
})

describe('Player Mode mascot', () => {
  it('comments identically whether a move succeeded or was blocked', () => {
    const maze = generateMaze(DIFFICULTIES.medium, generator(5))
    const lines = [...reachableCells(maze, maze.exit)].filter(cell => cell !== maze.exit).map(start => {
      const engine = new GameEngine(DIFFICULTIES.medium, 'player', { maze: { ...maze, start } })
      engine.move('up')
      return engine.view().status === 'playing' ? playerComment(engine.view()).text : null
    }).filter(Boolean)
    expect(new Set(lines).size).toBe(1)
  })
})

describe('AI step log', () => {
  it('reports the real belief state and its changes at every step', () => {
    let falls = 0
    for (const config of Object.values(DIFFICULTIES)) for (const seed of [3, 77, 104]) {
      const maze = generateMaze(config, generator(seed))
      const belief = new BeliefState({ size: maze.size, openings: maze.openings, doors: doorsOf(maze) })
      const engine = new GameEngine(config, 'ai', { maze, random: generator(seed) })
      for (let step = 1; engine.view().status === 'playing'; step++) {
        const before = new Set(belief.summary().candidates.map(({ cell }) => cell))
        const previous = engine.view()
        engine.stepAI()
        const view = engine.view()
        if (view.status !== 'playing') break
        const entry = view.ai!.log.at(-1)!
        if (entry.report) belief.observe(entry.report)
        else if (entry.event === 'false-exit') belief.restart(view.commands.at(-1)!)
        else belief.submit(view.commands.at(-1)!)
        const after = new Set(belief.summary().candidates.map(({ cell }) => cell))

        expect(view.ai!.log).toHaveLength(step)
        expect(entry).toMatchObject({
          step, before: before.size, after: after.size, remaining: view.remaining,
          cost: previous.remaining - view.remaining, action: view.ai!.actions.at(-1),
        })
        if (entry.event === 'false-exit') {
          falls++
          expect(entry.cost).toBe(config.penalty + 1)
          expect(sorted(view.ai!.change.added)).toEqual(sorted(after))
          continue
        }
        const change = view.ai!.change
        expect(sorted([...change.added, ...change.retained])).toEqual(sorted(after))
        expect(entry.added + entry.retained).toBe(after.size)
        expect(entry.eliminated + entry.vacated! + entry.retained).toBe(before.size)
        expect(view.ai!.eliminated).toBe(belief.eliminated)
        if (!entry.report) {
          expect(entry.eliminated).toBe(0)
          expect(view.ai!.eliminated).toBe(previous.ai!.eliminated)
          expect(entry.converged).toBe(belief.summary().candidates.filter(c => c.histories.length > 1).length)
        }
        expect(sorted(change.eliminated)).toEqual(entry.report ? sorted([...before].filter(cell => !after.has(cell))) : [])
      }
      const result = engine.result()!
      const last = result.aiLog.at(-1)!
      expect(last.after).toBeNull()
      expect(last.event === 'escaped').toBe(result.status === 'won')
      expect(result.aiLog.filter(entry => entry.action.kind === 'scan')).toHaveLength(result.scans)
      expect(result.aiLog.filter(entry => entry.action.kind === 'move')).toHaveLength(result.commands)
    }
    expect(falls).toBeGreaterThan(0)
  })

  it('does not say whether an ordinary move succeeded', () => {
    const engine = new GameEngine(DIFFICULTIES.medium, 'ai', { maze: generateMaze(DIFFICULTIES.medium, generator(5)) })
    engine.stepAI()
    const html = renderToStaticMarkup(createElement(AIHistory, { log: engine.view().ai!.log }))
    expect(html).toContain('stays unknown until the next scan')
    expect(html).not.toMatch(/succeeded|blocked/i)
    expect(aiComment(engine.view()).text).not.toMatch(/\b(row|column|wall)/i)
  })

  it('keeps the log out of Player Mode', () => {
    const engine = new GameEngine(DIFFICULTIES.easy, 'player')
    expect(engine.view().ai).toBeNull()
  })
})
