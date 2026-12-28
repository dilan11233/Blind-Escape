import { Activity, ArrowLeft, ArrowRight, ChevronRight, Cpu, Footprints, Grid2X2, Radar, Skull } from 'lucide-react'
import { DIFFICULTIES } from '../config/difficulty'
import type { DifficultyConfig, GameMode } from '../types/game'
import { t, useLanguage } from '../state/language'

export function Difficulty({ mode, back, start }: {
  mode: GameMode
  back: () => void
  start: (config: DifficultyConfig) => void
}) {
  useLanguage()
  const descriptions = { easy: t('easyDescription'), medium: t('mediumDescription'), hard: t('hardDescription'), nightmare: t('nightmareDescription') }
  const labels = { easy: t('easy'), medium: t('medium'), hard: t('hard'), nightmare: t('nightmare') }
  return (
    <main className="shell contained">
      <button className="text-button back" onClick={back}><ArrowLeft size={16} /> {t('home')}</button>
      <div className="page-heading">
        <span className="eyebrow">{mode === 'ai' ? <Cpu size={15} /> : <Footprints size={15} />} {mode === 'ai' ? t('aiMode') : t('playerMode')}</span>
        <h1>{t('chooseDifficulty')}<span>.</span></h1>
        <p>{t('difficultyDescription')}</p>
      </div>
      <div className="difficulty-grid">
        {Object.values(DIFFICULTIES).map(config => (
          <article className={'difficulty-card panel ' + config.id} key={config.id}>
            <div className="flex items-center justify-between"><Grid2X2 size={24} /><span className="mono dim">{config.size} × {config.size}</span></div>
            <h2>{labels[config.id]}</h2><p>{descriptions[config.id]}</p>
            <dl>
              <div><dt><Activity size={15} /> {t('moveBudget')}</dt><dd>{config.budget}</dd></div>
              <div><dt><Radar size={15} /> {t('scanInterval')}</dt><dd>{config.cooldown}</dd></div>
              <div><dt><Skull size={15} /> {t('falseExits')}</dt><dd>{config.falseExits}</dd></div>
              {config.falseExits > 0 && <div><dt><ChevronRight size={15} /> {t('restartPenalty')}</dt><dd>−{config.penalty}</dd></div>}
            </dl>
            <button className="button secondary" onClick={() => start(config)}>{t('enter')} {labels[config.id]}<ArrowRight size={16} /></button>
          </article>
        ))}
      </div>
    </main>
  )
}
