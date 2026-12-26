import { useCallback, useEffect, useRef, useState } from 'react'
import { GameEngine } from '../engine/gameEngine'
import type { DifficultyConfig, GameMode, GameView } from '../types/game'
import { saveRun } from './statistics'

// One AI step at 1x. Slow enough to compare the belief grid before and after.
const STEP_MS = 1500
export const SPEEDS = [0.5, 1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]

export function useGame() {
  const engine = useRef<GameEngine | null>(null)
  const [view, setView] = useState<GameView | null>(null)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [falling, setFalling] = useState(false)
  const fallLock = useRef(false)
  const fallTimer = useRef<number | undefined>(undefined)

  const start = useCallback((config: DifficultyConfig, mode: GameMode) => {
    window.clearTimeout(fallTimer.current)
    fallLock.current = false
    setFalling(false)
    setRunning(false)
    engine.current = new GameEngine(config, mode)
    setView(engine.current.view())
  }, [])

  const perform = useCallback((action: (current: GameEngine) => void) => {
    const current = engine.current
    if (!current || fallLock.current) return
    const previous = current.view().restarts
    action(current)
    const next = current.view()
    setView(next)
    if (next.restarts > previous) {
      fallLock.current = true
      setFalling(true)
      fallTimer.current = window.setTimeout(() => {
        fallLock.current = false
        setFalling(false)
      }, 1500)
    }
    if (next.status !== 'playing') {
      setRunning(false)
      const result = current.result()
      if (result) saveRun(result)
    }
  }, [])

  const step = useCallback(() => perform(current => current.stepAI()), [perform])
  const getResult = useCallback(() => engine.current?.result() ?? null, [])

  useEffect(() => {
    if (!running || falling || view?.status !== 'playing') return
    // A speed change or a pause clears the pending step, and the full delay
    // starts again, so changing playback never triggers an action by itself.
    const timer = window.setInterval(step, STEP_MS / speed)
    return () => window.clearInterval(timer)
  }, [falling, running, speed, step, view?.status])

  useEffect(() => () => window.clearTimeout(fallTimer.current), [])
  return { view, start, perform, getResult, step, running, setRunning, speed, setSpeed, falling }
}
