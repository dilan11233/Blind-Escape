// Sensör göstergesi ve tarama düğmesi
import { Radar, Radio } from 'lucide-react'
import { DIRECTIONS } from '../types/game'
import type { GameView } from '../types/game'
import { say, t, useLanguage } from '../state/language'

// Türkçede sağ ve sol aynı harfle başladığı için ok kullanılıyor
const arrows = { up: '↑', right: '→', down: '↓', left: '←' }

export function SensorPanel({ view, scan, disabled }: { view: GameView; scan: () => void; disabled: boolean }) {
  useLanguage()
  const { activeReport, cooldown, config, mode } = view
  const charged = config.cooldown - cooldown
  const radarLabel = activeReport
    ? DIRECTIONS.map(direction => t(direction) + ': ' + (activeReport.walls[direction] ? t('wall') : t('open'))).join(', ')
    : say('Etkin tarama yok', 'No active scan')
  return (
    <section className="panel sensor-panel">
      <div className="panel-heading"><h2><Radar size={18} /> {t('sensor')}</h2><span className={cooldown === 0 || activeReport ? 'tag ready' : 'tag'}>
        {activeReport ? t('live') : cooldown === 0 ? t('ready') : t('recharging')}
      </span></div>
      <div role="img" aria-label={radarLabel} className={'radar' + (activeReport ? ' radar-live' : '')}>
        <div className="radar-sweep" />
        <i className="radar-circle circle-one" /><i className="radar-circle circle-two" /><i className="radar-circle circle-three" />
        <i className="radar-axis axis-horizontal" /><i className="radar-axis axis-vertical" />
        <i className="radar-core" />
        {DIRECTIONS.map(direction => <span className={'radar-mark ' + direction + (activeReport ? activeReport.walls[direction] ? ' wall' : ' open' : '')}
          key={direction}>{arrows[direction]}</span>)}
      </div>
      {activeReport ? <div className="radar-legend"><span><i /> {t('openPassage')}</span><span><i /> {say('Duvar', 'Wall')}</span></div>
        : <p className="radar-caption">{cooldown ? say('Sonraki taramaya ' + cooldown + ' komut kaldı', cooldown + ' moves until the next scan') : t('scanAvailable')}</p>}
      <div className="charge-meter" aria-label={t('sensor') + ': ' + charged + ' / ' + config.cooldown}>
        {Array.from({ length: config.cooldown }, (_, index) => <i className={index < charged ? 'charged' : ''} key={index} />)}
      </div>
      {mode === 'player' && <button className="button secondary scan-button" onClick={scan} disabled={disabled || cooldown !== 0}>
        <Radio size={16} /> {t('activateSensor')}
      </button>}
    </section>
  )
}
