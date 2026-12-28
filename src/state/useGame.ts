// Oyun motorunu React'e bağlar: başlatma, otomatik oynatma, hız, kutlama süresi
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Party } from '../components/Celebration'
import { GameEngine } from '../engine/gameEngine'
import type { AlgorithmId, DifficultyConfig, GameMode, GameResult, GameView } from '../types/game'

// 1x hızda bir Kâhin adımının süresi
const STEP_MS = 1500
// Kaçıştan sonra labirentin ekranda kalma süresi
const CELEBRATION_MS = 3800
export const SPEEDS = [0.5, 1, 2, 4] as const
export type Speed = (typeof SPEEDS)[number]

export function useGame() {
  const engine = useRef<GameEngine | null>(null)
  const [view, setView] = useState<GameView | null>(null)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  // Bu labirentte biten koşular, algoritma başına bir tane
  const [attempts, setAttempts] = useState<readonly GameResult[]>([])
  const [falling, setFalling] = useState(false)
  // Gerçek çıkışta kutlama sürerken dolu
  const [party, setParty] = useState<Party | null>(null)
  const partyStyle = useRef(Math.floor(Math.random() * 4))
  const partyTimer = useRef<number | undefined>(undefined)
  const fallLock = useRef(false)
  const fallTimer = useRef<number | undefined>(undefined)

  // Motoru değiştirir, eski zamanlayıcıları temizler
  const begin = useCallback((next: GameEngine) => {
    window.clearTimeout(fallTimer.current)
    window.clearTimeout(partyTimer.current)
    setParty(null)
    fallLock.current = false
    setFalling(false)
    setRunning(false)
    engine.current = next
    setView(next.view())
  }, [])
  // Yeni labirent
  const start = useCallback((config: DifficultyConfig, mode: GameMode, algorithm?: AlgorithmId) => {
    setAttempts([])
    begin(new GameEngine(config, mode, { algorithm, relocationSeed: Math.floor(Math.random() * 2 ** 32) }))
  }, [begin])
  // Aynı labirentte başka algoritma
  const rematch = useCallback((algorithm: AlgorithmId) => {
    if (engine.current) begin(engine.current.rematch(algorithm))
  }, [begin])

  // Motorda bir eylem çalıştırır ve ekranı günceller
  const perform = useCallback((action: (current: GameEngine) => void) => {
    const current = engine.current
    if (!current || fallLock.current) return
    const previous = current.view()
    if (previous.status !== 'playing') return
    action(current)
    const next = current.view()
    const result = current.result()
    // Koşu bitince motor inanç durumunu siler, kutlama için son hali saklanır
    setView(result && previous.ai ? { ...next, ai: { ...previous.ai, log: result.aiLog } } : next)
    if (next.restarts > previous.restarts) {
      fallLock.current = true
      setFalling(true)
      fallTimer.current = window.setTimeout(() => {
        fallLock.current = false
        setFalling(false)
      }, 1500)
    }
    if (result) {
      setRunning(false)
      if (result.status === 'won') {
        setParty({ cell: result.position, style: partyStyle.current++ })
        partyTimer.current = window.setTimeout(() => setParty(null), CELEBRATION_MS)
      }
      setAttempts(earlier => [...earlier.filter(run => run.algorithm !== result.algorithm), result])
    }
  }, [])

  const step = useCallback(() => perform(current => current.stepAI()), [perform])
  const getResult = useCallback(() => engine.current?.result() ?? null, [])

  useEffect(() => {
    if (!running || falling || view?.status !== 'playing') return
    // Hız değişince veya duraklatınca bekleme baştan başlar
    const timer = window.setInterval(step, STEP_MS / speed)
    return () => window.clearInterval(timer)
  }, [falling, running, speed, step, view?.status])

  useEffect(() => () => {
    window.clearTimeout(fallTimer.current)
    window.clearTimeout(partyTimer.current)
  }, [])
  return { view, attempts, start, rematch, perform, getResult, step, running, setRunning, speed, setSpeed, falling, party }
}
