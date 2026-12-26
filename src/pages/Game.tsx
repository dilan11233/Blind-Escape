import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw, TriangleAlert } from 'lucide-react'
import { AIBeliefGrid } from '../components/AIBeliefGrid'
import { AIPanel } from '../components/AIPanel'
import { BeliefGrid } from '../components/BeliefGrid'
import { GameStats } from '../components/GameStats'
import { Mascot } from '../components/Mascot'
import { MovementControls } from '../components/MovementControls'
import { MovementHistory } from '../components/MovementHistory'
import { SensorPanel } from '../components/SensorPanel'
import { aiComment, playerComment } from '../config/mascot'
import type { useGame } from '../state/useGame'
import type { Direction } from '../types/game'

const arrows: Record<string, Direction> = {
  arrowup: 'up', arrowright: 'right', arrowdown: 'down', arrowleft: 'left',
  w: 'up', d: 'right', s: 'down', a: 'left',
}

export function Game({ game }: { game: ReturnType<typeof useGame> }) {
  const { view, perform, start, falling } = game
  const isPlayer = view?.mode === 'player'
  const disabled = falling || view?.status !== 'playing'
  useEffect(() => {
    if (!isPlayer || disabled) return
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.isComposing ||
          (event.target instanceof HTMLElement && event.target.closest('input:not([type="checkbox"]), select, textarea, [contenteditable]'))) return
      const direction = arrows[event.key.toLowerCase()]
      if (!direction) return
      event.preventDefault()
      if (!event.repeat) perform(engine => engine.move(direction))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isPlayer, disabled, perform])
  if (!view) return null

  return (
    <main className="shell contained game-page">
      <div className="page-heading game-heading">
        <div>
          <span className="eyebrow"><span className="signal-dot" /> {isPlayer ? 'PLAYER MODE' : 'AI MODE'}</span>
          <h1>{isPlayer ? 'In the dark' : 'Belief state search'}<span>.</span></h1>
          <p>{isPlayer ? 'Find the real exit. Every command costs one move.' : 'Watch the agent work out where it might be, using the same map and sensor you get.'}</p>
        </div>
        {isPlayer && <button className="button secondary small" onClick={() => start(view.config, view.mode)} disabled={falling}>
          <RotateCcw size={16} /> Restart Game
        </button>}
      </div>
      <GameStats view={view} />
      <Mascot className="mascot-row" line={isPlayer ? playerComment(view) : aiComment(view)} />
      <div className="game-layout">
        {isPlayer ? <BeliefGrid view={view} disabled={disabled}
          toggle={(cell, mark) => perform(engine => engine.togglePrediction(cell, mark))}
          clear={() => perform(engine => engine.clearPredictions())}
          submit={() => perform(engine => engine.submitPrediction())} />
          : <AIBeliefGrid view={view} />}
        <div className="game-side">
          {isPlayer ? <MovementControls disabled={disabled} move={direction => perform(engine => engine.move(direction))} />
          : <AIPanel game={game} disabled={disabled} />}
          <SensorPanel view={view} disabled={disabled} scan={() => perform(engine => engine.scan())} />
        </div>
      </div>
      <MovementHistory view={view} />
      <AnimatePresence>
        {falling && <motion.div role="alert" className="void-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="void-card" initial={{ y: -15, scale: 1.08 }} animate={{ y: [0, 7, -3, 0], scale: 1 }} transition={{ duration: 0.48 }}>
            <TriangleAlert size={34} /><h2>FALSE EXIT</h2><p>{isPlayer ? 'YOU HAVE FALLEN' : 'THE AGENT HAS FALLEN'} INTO THE VOID</p>
            <span>{view.status === 'playing' ? 'Random restart · −' + view.config.penalty + ' moves' : 'Run terminated'}</span>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </main>
  )
}
