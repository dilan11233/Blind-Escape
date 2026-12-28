import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { DoorOpen, MapPinned, RotateCcw, ScanLine, TriangleAlert } from 'lucide-react'
import { AIBeliefGrid } from '../components/AIBeliefGrid'
import { AIPanel } from '../components/AIPanel'
import { BeliefGrid } from '../components/BeliefGrid'
import { GameStats } from '../components/GameStats'
import { Mascot } from '../components/Mascot'
import { MovementControls } from '../components/MovementControls'
import { MovementHistory } from '../components/MovementHistory'
import { SensorPanel } from '../components/SensorPanel'
import { ActionRail } from '../components/ActionRail'
import { aiComment, playerComment } from '../config/mascot'
import type { useGame } from '../state/useGame'
import type { Direction } from '../types/game'
import { t, useLanguage } from '../state/language'

const arrows: Record<string, Direction> = {
  arrowup: 'up', arrowright: 'right', arrowdown: 'down', arrowleft: 'left',
  w: 'up', d: 'right', s: 'down', a: 'left',
}

export function Game({ game }: { game: ReturnType<typeof useGame> }) {
  useLanguage()
  const { view, perform, start, falling } = game
  const isPlayer = view?.mode === 'player'
  const disabled = falling || view?.status !== 'playing'
  const movementDisabled = disabled || (isPlayer && view?.cooldown === 0)
  useEffect(() => {
    if (!isPlayer || movementDisabled) return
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
  }, [isPlayer, movementDisabled, perform])
  if (!view) return null
  const hasScan = view.reports.length > 0
  const missionSteps = [
    { label: t('locate'), detail: hasScan ? t('locateReady') : t('locateTodo'), icon: ScanLine, done: hasScan },
    { label: t('deduce'), detail: view.predictions.length ? view.predictions.length + ' ' + t('deduceReady') : t('deduceTodo'), icon: MapPinned, done: view.predictions.length > 0 },
    { label: t('escape'), detail: view.config.falseExits ? t('escapeRisk') : t('escapeTodo'), icon: DoorOpen, done: false },
  ]

  return (
    <main className="shell contained game-page">
      <div className="page-heading game-heading">
        <div>
          <span className="eyebrow"><span className="signal-dot" /> {isPlayer ? t('playerMode') : t('aiMode')}</span>
          <h1>{isPlayer ? t('inTheDark') : t('aiTitle')}<span>.</span></h1>
          <p>{isPlayer ? t('findExit') : 'Watch the agent work out where it might be, using the same map and sensor you get.'}</p>
        </div>
        {isPlayer && <button className="button secondary small" onClick={() => start(view.config, view.mode)} disabled={falling}>
          <RotateCcw size={16} /> {t('restart')}
        </button>}
      </div>
      <section className="mission-strip" aria-label={t('mission')}>
        {missionSteps.map(({ label, detail, icon: Icon, done }, index) => (
          <div className={'mission-step' + (done ? ' complete' : '')} key={label}>
            <span className="mission-number">0{index + 1}</span>
            <span className="mission-icon"><Icon size={18} /></span>
            <div><strong>{label}</strong><small>{detail}</small></div>
          </div>
        ))}
      </section>
      <ActionRail view={view} />
      <GameStats view={view} />
      <Mascot className="mascot-row" line={isPlayer ? playerComment(view) : aiComment(view)} />
      <div className="game-layout">
        {isPlayer ? <BeliefGrid view={view} disabled={disabled}
          toggle={(cell, mark) => perform(engine => engine.togglePrediction(cell, mark))}
          clear={() => perform(engine => engine.clearPredictions())}
            hint={() => perform(engine => engine.useHint())}
          submit={() => perform(engine => engine.submitPrediction())} />
          : <AIBeliefGrid view={view} />}
        <div className="game-side">
          {isPlayer ? <MovementControls disabled={movementDisabled} scanRequired={isPlayer && view.cooldown === 0} move={direction => perform(engine => engine.move(direction))} />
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
