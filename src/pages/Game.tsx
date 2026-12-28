// Oyun ekranı: iki mod da burada çizilir
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, DoorOpen, MapPinned, RotateCcw, ScanLine } from 'lucide-react'
import { AIBeliefGrid } from '../components/AIBeliefGrid'
import { AIPanel } from '../components/AIPanel'
import { BeliefGrid } from '../components/BeliefGrid'
import { GameStats } from '../components/GameStats'
import { Mascot } from '../components/Mascot'
import { MovementControls } from '../components/MovementControls'
import { LogPanel } from '../components/LogPanel'
import surprised from '../assets/knight/surprised.svg'
import { CELEBRATIONS } from '../components/Celebration'
import { Particles } from '../components/Particles'
import skull from '../assets/scene/skull.svg'
import { SensorPanel } from '../components/SensorPanel'
import { ActionRail } from '../components/ActionRail'
import { ALGORITHMS } from '../config/algorithms'
import { aiComment, playerComment } from '../config/mascot'
import type { useGame } from '../state/useGame'
import type { Direction } from '../types/game'
import { say, t, useLanguage } from '../state/language'

const arrows: Record<string, Direction> = {
  arrowup: 'up', arrowright: 'right', arrowdown: 'down', arrowleft: 'left',
  w: 'up', d: 'right', s: 'down', a: 'left',
}

export function Game({ game }: { game: ReturnType<typeof useGame> }) {
  useLanguage()
  const { view, perform, start, falling, party } = game
  const isPlayer = view?.mode === 'player'
  const disabled = falling || view?.status !== 'playing'
  const movementDisabled = disabled || (isPlayer && view?.cooldown === 0)
  useEffect(() => {
    if (!isPlayer || movementDisabled) return
    // Ok tuşları ve WASD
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
  useEffect(() => {
    if (party) document.querySelector('.door-party')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [party])
  if (!view) return null
  const hasScan = view.reports.length > 0
  const missionSteps = [
    { label: t('locate'), detail: hasScan ? t('locateReady') : t('locateTodo'), icon: ScanLine, done: hasScan },
    view.ai ? {
      label: t('deduce'), detail: view.ai.locationCount + ' ' + say('olası konum', view.ai.locationCount === 1 ? 'possible position' : 'possible positions'),
      icon: MapPinned, done: view.ai.locationCount === 1,
    } : { label: t('deduce'), detail: view.predictions.length ? view.predictions.length + ' ' + t('deduceReady') : t('deduceTodo'), icon: MapPinned, done: view.predictions.length > 0 },
    { label: t('escape'), detail: view.config.falseExits ? t('escapeRisk') : t('escapeTodo'), icon: DoorOpen, done: false },
  ]

  const sensor = <SensorPanel view={view} disabled={disabled} scan={() => perform(engine => engine.scan())} />
  const steps = <ol className="mission-steps" aria-label={t('mission')}>
    {missionSteps.map(({ label, detail, icon: Icon, done }) => (
      <li className={done ? 'complete' : undefined} key={label}>
        <span className="mission-icon">{done ? <Check size={15} /> : <Icon size={15} />}</span>
        <div><strong>{label}</strong><small>{detail}</small></div>
      </li>
    ))}
  </ol>

  return (
    <main className="shell contained game-page">
      <div className="page-heading game-heading">
        <div>
          <span className="eyebrow"><span className="signal-dot" /> {isPlayer ? t('playerMode') : t('aiMode')}</span>
          <h1>{isPlayer ? t('inTheDark') : view.ai ? ALGORITHMS[view.ai.algorithm].name : t('aiTitle')}<span>.</span></h1>
          <p>{isPlayer ? t('findExit') : t('aiSubtitle')}</p>
        </div>
        {isPlayer && <button className="button secondary small" onClick={() => start(view.config, view.mode)} disabled={falling}>
          <RotateCcw size={16} /> {t('restart')}
        </button>}
      </div>
      <section className="hud scene-dark" aria-label={say('Durum', 'Status')}>
        <Mascot className="hud-mascot" line={party ? { pose: 'laugh', text: isPlayer ? t('youEscapedComment') : t('aiEscapedComment') } : isPlayer ? playerComment(view) : aiComment(view)} />
        <GameStats view={view} />
      </section>
      <div className="game-main">
        {isPlayer ? <BeliefGrid view={view} disabled={disabled} party={party} steps={steps}
          toggle={(cell, mark) => perform(engine => engine.togglePrediction(cell, mark))}
          clear={() => perform(engine => engine.clearPredictions())}
          hint={() => perform(engine => engine.useHint())}
          submit={() => perform(engine => engine.submitPrediction())} />
          : <AIBeliefGrid view={view} party={party} steps={steps} />}
        <ActionRail view={view} />
      </div>
      <div className="game-side">
        {isPlayer ? <>
          <MovementControls disabled={movementDisabled} scanRequired={view.cooldown === 0} move={direction => perform(engine => engine.move(direction))} />
          {sensor}
        </> : <AIPanel game={game} disabled={disabled} />}
      </div>
      <div className="game-log">
        {!isPlayer && sensor}
        <LogPanel view={view} attempts={game.attempts} />
      </div>
      {party && <Particles kind={CELEBRATIONS[party.style % CELEBRATIONS.length].particles} anchor=".door-party" />}
      <AnimatePresence>
        {falling && <motion.div role="alert" className="void-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="void-card" initial={{ y: -15, scale: 1.08 }} animate={{ y: [0, 7, -3, 0], scale: 1 }} transition={{ duration: 0.48 }}>
            {view.restarts % 2 ? <span className="void-fall"><img src={surprised} alt="" /></span> : <img className="void-skull" src={skull} alt="" />}<h2>{say('SAHTE ÇIKIŞ', 'FALSE EXIT')}</h2>
            <p>{isPlayer ? say('BOŞLUĞA DÜŞTÜNÜZ', 'YOU HAVE FALLEN INTO THE VOID') : say('KÂHİN BOŞLUĞA DÜŞTÜ', 'THE ORACLE HAS FALLEN INTO THE VOID')}</p>
            <span>{view.status === 'playing' ? say('Rastgele yeni konum · −', 'Random restart · −') + view.config.penalty + ' ' + t('scanMoves') : t('runTerminated')}</span>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </main>
  )
}
