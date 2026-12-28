// Zorluk seçimi
import { Activity, ArrowLeft, ArrowRight, ChevronRight, Eye, Footprints, Radar, Skull } from 'lucide-react'
import easy from '../assets/scene/door-easy.svg'
import hard from '../assets/scene/door-hard.svg'
import medium from '../assets/scene/door-medium.svg'
import nightmare from '../assets/scene/door-nightmare.svg'
import { DIFFICULTIES } from '../config/difficulty'
import type { DifficultyConfig, GameMode } from '../types/game'
import { t, useLanguage } from '../state/language'

const doors = { easy, medium, hard, nightmare }

export function Difficulty({ mode, back, start }: {
  mode: GameMode
  back: () => void
  start: (config: DifficultyConfig) => void
}) {
  useLanguage()
  const descriptions = { easy: t('easyDescription'), medium: t('mediumDescription'), hard: t('hardDescription'), nightmare: t('nightmareDescription') }
  const labels = { easy: t('easy'), medium: t('medium'), hard: t('hard'), nightmare: t('nightmare') }
  return (
    <main className="shell contained difficulty-page">
      <button className="text-button back" onClick={back}><ArrowLeft size={16} /> {t('home')}</button>
      <div className="page-heading">
        <span className="eyebrow">{mode === 'ai' ? <Eye size={15} /> : <Footprints size={15} />} {mode === 'ai' ? t('aiMode') : t('playerMode')}</span>
        <h1>{t('chooseDifficulty')}<span>.</span></h1>
        <p>{t('difficultyDescription')}</p>
      </div>
      <div className="difficulty-grid">
        {Object.values(DIFFICULTIES).map((config, level) => (
          <article className={'difficulty-card panel ' + config.id} key={config.id}>
            <div className="alcove scene-dark">
              <img src={doors[config.id]} alt="" />
              <span className="tag">{config.size} × {config.size}</span>
              <span className="threat" aria-hidden="true">{[0, 1, 2, 3].map(index => <Skull className={index <= level ? 'lit' : undefined} size={15} key={index} />)}</span>
            </div>
            <h2>{labels[config.id]}</h2><p>{descriptions[config.id]}</p>
            <dl>
              <div><dt><Activity size={15} /> {t('moveBudget')}</dt><dd>{config.budget}</dd></div>
              <div><dt><Radar size={15} /> {t('scanInterval')}</dt><dd>{config.cooldown}</dd></div>
              <div><dt><Skull size={15} /> {t('falseExits')}</dt><dd>{config.falseExits}</dd></div>
              <div><dt><ChevronRight size={15} /> {t('restartPenalty')}</dt><dd>{config.falseExits ? '−' + config.penalty : '–'}</dd></div>
            </dl>
            <button className="button primary" onClick={() => start(config)}>{t('enter')} {labels[config.id]}<ArrowRight size={16} /></button>
          </article>
        ))}
      </div>
    </main>
  )
}
