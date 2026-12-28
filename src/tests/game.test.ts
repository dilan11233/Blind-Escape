// Oyun kuralları, inanç durumu ve gizli bilgi testleri
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BeliefState } from '../algorithms/beliefState'
import { BeamSearch } from '../algorithms/beamSearch'
import { generateMaze, reachableCells, validateMaze } from '../algorithms/mazeGenerator'
import { randomRestart } from '../algorithms/randomRestart'
import { BeliefGrid } from '../components/BeliefGrid'
import { DIFFICULTIES } from '../config/difficulty'
import { GameEngine } from '../engine/gameEngine'
import { DIRECTION_BIT, isOpen, moveTo, resolveMovement } from '../engine/movement'
import { sensorReport } from '../engine/sensor'
import { averageAccuracy, predictionAccuracy } from '../engine/scoring'
import { DIRECTIONS } from '../types/game'
import type { DifficultyConfig, Maze, PublicMaze } from '../types/game'

function snake(size: number, start = 0, falseExits: number[] = []): Maze {
  const openings: number[] = Array(size ** 2).fill(0)
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size - 1; column++) {
      const cell = row * size + column
      openings[cell] |= DIRECTION_BIT.right
      openings[cell + 1] |= DIRECTION_BIT.left
    }
    if (row + 1 < size) {
      const end = row * size + (row % 2 === 0 ? size - 1 : 0)
      openings[end] |= DIRECTION_BIT.down
      openings[end + size] |= DIRECTION_BIT.up
    }
  }
  return { size, openings, start, exit: size ** 2 - (size % 2 === 0 ? size : 1), falseExits }
}

function topology(maze: Maze): PublicMaze {
  return { size: maze.size, openings: maze.openings, doors: [maze.exit, ...maze.falseExits].sort((a, b) => a - b) }
}

function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

describe('DFS maze generation', () => {
  it.each(Object.values(DIFFICULTIES))('connects every $label cell and leaves a safe route to the exit', config => {
    const random = generator(9)
    for (let run = 0; run < 12; run++) {
      const maze = generateMaze(config, random)
      expect(validateMaze(maze, config)).toBe(true)
      expect(reachableCells(maze, maze.start).size).toBe(config.size ** 2)
      expect(reachableCells(maze, maze.start, new Set(maze.falseExits)).has(maze.exit)).toBe(true)
      expect([maze.exit, ...maze.falseExits]).not.toContain(maze.start)
    }
  })

  it('rejects broken and asymmetric layouts', () => {
    const maze = snake(5)
    expect(validateMaze({ ...maze, openings: maze.openings.map((mask, index) => index ? mask : 0) }, DIFFICULTIES.easy)).toBe(false)
  })
})

describe('movement and observation boundary', () => {
  it('locks movement after the configured number of commands until a scan', () => {
    const engine = new GameEngine(DIFFICULTIES.easy, 'player', { maze: snake(5, 0) })
    engine.move('right')
    engine.move('right')
    expect(engine.view().cooldown).toBe(0)
    expect(engine.view().commands).toHaveLength(2)
    engine.move('right')
    expect(engine.view().commands).toHaveLength(2)
    engine.scan()
    expect(engine.view().cooldown).toBe(DIFFICULTIES.easy.cooldown)
    engine.move('right')
    expect(engine.view().commands).toHaveLength(3)
  })

  it('renders actual wall topology and neutral selectable doors without exposing positions or door identities', () => {
    const maze = snake(10, 6, [0, 4])
    const alternate = { ...maze, start: 2, exit: 0, falseExits: [4, maze.exit] }
    const first = new GameEngine(DIFFICULTIES.hard, 'player', { maze })
    const second = new GameEngine(DIFFICULTIES.hard, 'player', { maze: alternate })
    const before = first.view()
    expect(before.maze).toEqual(topology(maze))
    expect(Object.keys(before.maze).sort()).toEqual(['doors', 'openings', 'size'])
    expect(before).not.toHaveProperty('position')
    expect(before).not.toHaveProperty('movements')

    function render(view: typeof before) {
      return renderToStaticMarkup(createElement(BeliefGrid, {
        view, toggle: () => {}, clear: () => {}, submit: () => {}, disabled: false,
      }))
    }

    const html = render(before)
    expect(html).toBe(render(second.view()))
    expect(html.match(/type="checkbox"/g)).toHaveLength(100)
    expect(html.match(/maze-cell belief-cell maze-door/g)).toHaveLength(3)
    expect(html).toContain('border-up border-left')
    expect(html).toContain('class="maze-cell belief-cell border-up"')
    expect(html).not.toMatch(/actual position|final position|false exit|movement trail/i)
    first.togglePrediction(0)
    first.togglePrediction(6)
    expect(render(first.view()).match(/ checked=""/g)).toHaveLength(2)
    first.togglePrediction(0)
    expect(first.view().predictions).toEqual([6])
  })

  it('charges blocked moves and emits indistinguishable views for success and failure', () => {
    const blocked = new GameEngine(DIFFICULTIES.easy, 'player', { maze: snake(5) })
    const moved = new GameEngine(DIFFICULTIES.easy, 'player', { maze: snake(5, 2) })
    blocked.move('left')
    moved.move('left')
    expect({ ...blocked.view(), id: '' }).toEqual({ ...moved.view(), id: '' })
    expect(blocked.view().commands).toEqual([{ number: 1, direction: 'left' }])
    expect(blocked.view().remaining).toBe(49)
    expect(blocked.view().ai).toBeNull()
    expect(blocked.result()).toBeNull()
  })

  it('counts collisions toward cooldown, reports observed walls and hides the radar on the next command', () => {
    const maze = snake(5)
    const engine = new GameEngine(DIFFICULTIES.easy, 'player', { maze })
    engine.scan()
    engine.move('up')
    engine.scan()
    expect(engine.view().reports).toHaveLength(0)
    engine.move('right')
    expect(engine.view().cooldown).toBe(0)
    engine.scan()
    const report = engine.view().activeReport
    expect(engine.view().cooldown).toBe(2)
    expect(report?.outcomes.map(outcome => outcome.success)).toEqual([false, true])
    for (const direction of DIRECTIONS) expect(report?.walls[direction]).toBe(!isOpen(maze, 1, direction))
    engine.move('right')
    expect(engine.view().activeReport).toBeNull()
    expect(engine.view().reports).toEqual([report])
  })

  it('wins on the last move and loses when the budget is exhausted elsewhere', () => {
    const config = { ...DIFFICULTIES.easy, budget: 1 }
    const win = new GameEngine(config, 'player', { maze: snake(5, 23) })
    win.move('right')
    expect(win.result()).toMatchObject({ status: 'won', remaining: 0, successes: 1, collisions: 0 })
    const loss = new GameEngine(config, 'player', { maze: snake(5) })
    loss.move('up')
    expect(loss.result()).toMatchObject({ status: 'lost', reason: 'budget', remaining: 0, successes: 0, collisions: 1 })
    loss.move('right')
    expect(loss.result()?.commands).toBe(1)
  })
})

describe('Belief State Search', () => {
  it('starts in cells that can reach a possible real door without crossing another door', () => {
    const maze = snake(3, 0, [1, 4])
    const belief = new BeliefState(topology(maze))
    expect(belief.summary().candidates.map(({ cell }) => cell).sort()).toEqual([0, 2, 3, 5, 6, 7])
    expect(belief.summary().possibleExits).toEqual([1, 4, 8])
  })

  it('uses deterministic passages and keeps distinct traces when locations merge', () => {
    const maze = snake(3)
    const belief = new BeliefState(topology(maze))
    belief.submit({ number: 1, direction: 'right' })
    const summary = belief.summary()
    expect(belief.eliminated).toBe(0)
    expect(summary.locationCount).toBe(5)
    expect(summary.hypothesisCount).toBe(7)
    expect(summary.candidates.find(({ cell }) => cell === 2)?.histories.slice().sort()).toEqual(['0', '1'])
    expect(summary.candidates.some(({ cell }) => cell === maze.exit)).toBe(false)
  })

  it('filters merged histories and rejects cells with conflicting adjacent walls', () => {
    const maze = snake(3)
    const belief = new BeliefState(topology(maze))
    const command = { number: 1, direction: 'right' } as const
    belief.submit(command)
    const report = sensorReport(maze, 2, [{ ...command, from: 1, to: 2, success: true }], 1, 1)
    belief.observe(report)
    expect(belief.summary()).toMatchObject({
      candidates: [{ cell: 2, histories: [''] }], locationCount: 1, hypothesisCount: 1,
    })
    expect(belief.eliminated).toBe(6)

    const incompatible = new BeliefState(topology(maze))
    incompatible.submit(command)
    incompatible.observe(sensorReport(maze, 1, [{ ...command, from: 1, to: 1, success: false }], 1, 1))
    expect(incompatible.summary().locationCount).toBe(0)
  })

  it('uses public evidence of a false door to constrain possible relocation cells', () => {
    const maze = { ...snake(3, 2, [1, 8]), exit: 4 }
    const belief = new BeliefState(topology(maze))
    belief.observe(sensorReport(maze, 2, [], 1, 0))
    expect(belief.summary().candidates.map(({ cell }) => cell)).toEqual([2])

    belief.restart({ number: 1, direction: 'left' })
    const { possibleExits, candidates } = belief.summary()
    expect(possibleExits).toEqual([4])
    expect(candidates.map(({ cell }) => cell).sort()).toEqual([2, 3, 5, 6, 7])
  })

  it('uses outcomes from before and after relocation to refine possible doors at the next scan', () => {
    const maze = snake(3, 6, [1, 4])
    const belief = new BeliefState(topology(maze))
    const commands = (['up', 'up', 'right', 'down'] as const).map((direction, index) => ({
      direction, number: index + 1,
    }))
    belief.submit(commands[0])
    belief.submit(commands[1])
    belief.restart(commands[2])
    expect(belief.summary().possibleExits).toEqual([4, 8])
    belief.submit(commands[3])
    const moves = [6, 3, 3, 3].map((cell, index) => resolveMovement(maze, cell, commands[index]))
    belief.observe(sensorReport(maze, 6, moves, 1, 4))
    expect(belief.summary()).toMatchObject({
      possibleExits: [8], candidates: [{ cell: 6, histories: [''] }],
    })
  })

  it('keeps a possible true location throughout autonomous runs and reaches a terminal result', () => {
    for (const config of Object.values(DIFFICULTIES)) {
      const maze = generateMaze(config, generator(77))
      const publicMaze = topology(maze)
      const belief = new BeliefState(publicMaze)
      const planner = new BeamSearch(publicMaze)
      const engine = new GameEngine(config, 'ai', { maze, random: () => 0 })
      let position = maze.start
      let spawn = maze.start
      for (let step = 0; step < config.budget * 2 && engine.view().status === 'playing'; step++) {
        const before = engine.view()
        const expected = planner.choose(belief.summary(), before.cooldown)
        engine.stepAI()
        const next = engine.view()
        if (next.status !== 'playing') break
        expect(next.ai?.actions.at(-1)).toEqual(expected)
        if (next.activeReport) {
          belief.observe(next.activeReport)
        } else {
          const command = next.commands.at(-1)!
          if (next.restarts > before.restarts) {
            belief.restart(command)
            position = spawn = randomRestart(maze, () => 0, spawn, position)
          } else {
            belief.submit(command)
            position = moveTo(maze, position, command.direction)
          }
        }
        const summary = belief.summary()
        expect(summary.candidates.some(({ cell }) => cell === position)).toBe(true)
        expect([...next.ai!.change.added, ...next.ai!.change.retained]).toContain(position)
        expect(summary.possibleExits).toContain(maze.exit)
      }
      expect(engine.result()).not.toBeNull()
    }
  })

  it('makes the same decision for different hidden starts and exit assignments on the same public map', () => {
    const firstMaze = snake(10, 6, [0, 4])
    const secondMaze = { ...firstMaze, start: 2, exit: 0, falseExits: [4, firstMaze.exit] }
    const first = new GameEngine(DIFFICULTIES.hard, 'ai', { maze: firstMaze })
    const second = new GameEngine(DIFFICULTIES.hard, 'ai', { maze: secondMaze })
    expect(first.view().maze).toEqual(second.view().maze)
    first.stepAI()
    second.stepAI()
    expect(first.view().ai?.actions).toHaveLength(1)
    expect(first.view().ai).toEqual(second.view().ai)
  })

  it.each([4, 6])('matches decisions for hidden starts 0 and %i until observations diverge', other => {
    const maze = snake(5)
    const games = [0, other].map(start => new GameEngine(DIFFICULTIES.easy, 'ai', {
      maze: { ...maze, start }, random: generator(42),
    }))
    for (let step = 0; step < 12; step++) {
      const [first, second] = games.map(game => game.view())
      expect(first.maze).toEqual(topology(maze))
      expect(first.ai).toEqual(second.ai)
      expect(first.reports).toEqual(second.reports)
      expect(first).not.toHaveProperty('position')
      expect(first).not.toHaveProperty('movements')
      games.forEach(game => game.stepAI())
      const [left, right] = games.map(game => game.view())
      expect(left.ai!.actions).toEqual(right.ai!.actions)
      if (step === 2 && other === 4) {
        expect(left.reports[0].outcomes).not.toEqual(right.reports[0].outcomes)
      }
      if (step === 2 && other === 6) expect(left.reports).toEqual(right.reports)
      if (left.reports.length && JSON.stringify(left.reports) !== JSON.stringify(right.reports)) break
    }
    expect(games[0].view().reports).not.toEqual(games[1].view().reports)
  })

  it('steps using only public information and waits for the full cooldown', () => {
    const first = new GameEngine(DIFFICULTIES.easy, 'ai', { maze: snake(5) })
    const second = new GameEngine(DIFFICULTIES.easy, 'ai', { maze: snake(5, 6) })
    first.stepAI()
    second.stepAI()
    expect(first.view().ai).toEqual(second.view().ai)
    expect(first.view().reports).toHaveLength(0)
    first.stepAI()
    expect(first.view().cooldown).toBe(0)
    first.stepAI()
    expect(first.view().reports).toHaveLength(1)
    expect(first.view().ai?.actions.map(action => action.kind)).toEqual(['move', 'move', 'scan'])
    expect(first.view().ai?.eliminated).toBeGreaterThan(0)
  })
})

describe('Random Restart', () => {
  const maze = snake(10, 5, [1, 4])
  const config: DifficultyConfig = { ...DIFFICULTIES.hard, cooldown: 2, maxRestarts: 1 }

  it('selects a safe cell with a door-free route to the real exit', () => {
    const random = generator(32)
    for (let run = 0; run < 20; run++) {
      const cell = randomRestart(maze, random)
      expect([maze.exit, ...maze.falseExits]).not.toContain(cell)
      expect(reachableCells(maze, cell, new Set(maze.falseExits)).has(maze.exit)).toBe(true)
    }
  })

  it('never reuses the previous spawn or the cell before the door while another safe cell exists', () => {
    const safe = [...reachableCells(maze, maze.exit, new Set(maze.falseExits))].filter(cell => cell !== maze.exit)
    for (const spawn of safe) for (const from of [spawn, 5, 50]) for (const value of [0, 0.5, 0.999999]) {
      const cell = randomRestart(maze, () => value, spawn, from)
      expect(safe).toContain(cell)
      expect([spawn, from]).not.toContain(cell)
    }
    // Tek güvenli kare varsa o kullanılır
    expect(randomRestart(snake(3, 7, [6]), () => 0, 7, 7)).toBe(7)
  })

  it('lands somewhere new on every consecutive restart and keeps the player moving', () => {
    const settings: DifficultyConfig = { ...DIFFICULTIES.hard, budget: 300, penalty: 0, maxRestarts: 5 }
    for (let seed = 0; seed < 40; seed++) {
      const engine = new GameEngine(settings, 'player', { maze, relocationSeed: seed })
      const random = generator(seed)
      while (!engine.result()) {
        if (engine.view().cooldown === 0) engine.scan()
        else engine.move(DIRECTIONS[Math.floor(random() * 4)])
      }
      const { movements, restartHistory, position } = engine.result()!
      let spawn = maze.start
      for (const { afterCommand, door, destination } of restartHistory) {
        expect(maze.falseExits).toContain(door)
        expect(movements[afterCommand - 1].to).toBe(door)
        if (destination === null) continue
        expect([spawn, movements[afterCommand - 1].from, maze.exit, ...maze.falseExits]).not.toContain(destination)
        expect(movements[afterCommand]?.from ?? position).toBe(destination)
        spawn = destination
      }
    }
  })

  it('deducts the penalty, clears predictions, and keeps the same maze', () => {
    const engine = new GameEngine(config, 'player', { maze, random: () => 0.999999 })
    const publicMaze = engine.view().maze
    engine.togglePrediction(12)
    engine.move('left')
    expect(engine.view().maze).toBe(publicMaze)
    expect(engine.view()).toMatchObject({ remaining: 89, cooldown: 2, restarts: 1, predictions: [], activeReport: null })
    expect(engine.result()).toBeNull()
    // Yeni konum 6: başlangıç karesi (5) tekrar seçilmez
    engine.move('left')
    expect(engine.result()).toBeNull()
    engine.move('left')
    expect(engine.result()).toMatchObject({ status: 'lost', reason: 'restarts', restarts: 2, remaining: 77, maze, position: 4 })
  })

  it('preserves prior movement outcomes for the next scan and stops on a fatal penalty', () => {
    const engine = new GameEngine(config, 'player', { maze, random: () => 0.999999 })
    engine.move('left')
    engine.move('up')
    engine.move('up')
    engine.scan()
    expect(engine.view().activeReport?.outcomes.map(outcome => outcome.number)).toEqual([1, 2, 3])
    const fatal = new GameEngine({ ...config, budget: 10 }, 'player', { maze })
    fatal.move('left')
    expect(fatal.result()).toMatchObject({ status: 'lost', reason: 'budget', remaining: 0, restarts: 1 })
  })
})

describe('manual prediction accuracy', () => {
  it('rewards correct small sets, rejects incorrect and full-grid choices, and averages snapshots', () => {
    expect(predictionAccuracy([6], 6, 25)).toBe(1)
    expect(predictionAccuracy([5, 6, 7, 8], 6, 25)).toBe(0.25)
    expect(predictionAccuracy([7], 6, 25)).toBe(0)
    expect(predictionAccuracy(Array.from({ length: 25 }, (_, cell) => cell), 6, 25)).toBe(0)
    const base = { afterCommand: 2, actual: 6, selected: [6] }
    expect(averageAccuracy([{ ...base, scan: 1, accuracy: 1 }, { ...base, scan: 2, accuracy: 0.25 }])).toBe(0.625)
  })

  it('scores the latest manual selection at the scan location only after a run ends', () => {
    const engine = new GameEngine({ ...DIFFICULTIES.easy, budget: 3 }, 'player', { maze: snake(5) })
    engine.move('right')
    engine.move('right')
    engine.scan()
    engine.togglePrediction(4)
    engine.submitPrediction()
    engine.clearPredictions()
    engine.togglePrediction(2)
    expect(engine.result()).toBeNull()
    engine.move('right')
    expect(engine.result()?.predictions).toEqual([{ scan: 1, afterCommand: 2, selected: [2], actual: 2, accuracy: 1 }])
  })
})
