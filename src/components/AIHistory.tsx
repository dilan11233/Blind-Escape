// Kâhin'in karar günlüğü: her adımın nedeni, gözlemi ve inanç durumuna etkisi
import { useEffect, useRef } from 'react'
import { Radio, Terminal } from 'lucide-react'
import { DIRECTIONS } from '../types/game'
import type { AILogEntry } from '../types/game'
import { directionIcon } from './MovementControls'
import { say, t, useLanguage } from '../state/language'

export function actionLabel({ action }: AILogEntry) {
  return action.direction ? t(action.direction) : t('activateSensor')
}

function observation({ event, report, after, cost }: AILogEntry): string {
  if (report) {
    const blocked = report.outcomes.filter(outcome => !outcome.success).length
    const walls = DIRECTIONS.filter(direction => report.walls[direction])
    const names = walls.map(direction => t(direction)).join(', ')
    const moved = report.outcomes.length - blocked
    return say('Duvarlar: ' + (names || 'yok') + '. Son taramadan beri: ' + moved + ' hamle başarılı, ' + blocked + ' engellendi.',
      'Walls: ' + (names || 'none') + '. Moves since last scan: ' + moved + ' succeeded, ' + blocked + ' blocked.')
  }
  switch (event) {
    case 'false-exit': return say('Sahte çıkış! Toplam ' + cost + ' hamleye mal oldu. ', 'Fake exit! Cost ' + cost + ' moves in total. ')
      + (after === null ? say('Koşu sona erdi.', 'The run ended.') : say('Kâhin bilinmeyen bir kareden yeniden başladı.', 'The Oracle restarted at an unknown cell.'))
    case 'escaped': return say('Gerçek çıkışa ulaşıldı.', 'Reached the real exit.')
    case 'out-of-moves': return say('Hamle bütçesi tükendi.', 'The movement budget ran out.')
    default: return say('Yok. Sonuç bir sonraki taramaya kadar bilinmiyor.', 'None. The result stays unknown until the next scan.')
  }
}

function reportLabel(event: AILogEntry['event']) {
  if (event === 'scanned') return say('Eleme', 'Scan filtering')
  if (event === 'submitted') return say('Tahmin', 'Prediction')
  return say('Konumlar', 'Positions')
}

export function AILogDetails({ entry }: { entry: AILogEntry }) {
  const language = useLanguage()
  const { action, event, before, after, added, retained, eliminated, remaining } = entry
  return <dl className="log-details">
    <div><dt>{say('Neden', 'Why')}</dt><dd>{action.explanation[language]}</dd></div>
    <div><dt>{say('Gözlem', 'Observed')}</dt><dd className={event === 'false-exit' || event === 'out-of-moves' ? 'wall-text' : event === 'submitted' ? '' : 'accent'}>{observation(entry)}</dd></div>
    <div><dt>{reportLabel(event)}</dt><dd>{before} → {after ?? say('koşu bitti', 'run over')}
      {after !== null && (event === 'false-exit' ? say(' (inanç durumu sıfırlandı)', ' (belief state reset)')
        : ' (' + added + say(' yeni, ', ' new, ') + retained + say(' korunan, ', ' retained, ') + (event === 'scanned'
          ? eliminated + say(' elenen', ' eliminated') : (entry.vacated ?? eliminated) + say(' boşalan', ' vacated')) + ')')}
      {!!entry.converged && <span> · {say(entry.converged + ' karede birden çok geçmiş birleşti.',
        'Histories share ' + entry.converged + (entry.converged === 1 ? ' cell.' : ' cells.'))}</span>}</dd></div>
    <div><dt>{t('moves')}</dt><dd>{remaining}</dd></div>
  </dl>
}

// Karar günlüğünün listesi
export function AILogList({ log }: { log: readonly AILogEntry[] }) {
  useLanguage()
  const list = useRef<HTMLOListElement>(null)
  const following = useRef(true)
  // Kullanıcı yukarı kaydırmadıysa en yeni adımı göster
  useEffect(() => {
    if (list.current && following.current) list.current.scrollTop = list.current.scrollHeight
  }, [log.length])
  return log.length ? <ol className="history-list ai-log" ref={list} tabIndex={0} aria-label={say('Kâhin’in kararları, eskiden yeniye', 'Oracle decisions, oldest first')} onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
      following.current = scrollHeight - scrollTop - clientHeight < 40
    }}>
      {log.map(entry => {
        const Icon = entry.action.direction ? directionIcon[entry.action.direction] : Radio
        return <li key={entry.step}><span className="mono dim">#{String(entry.step).padStart(2, '0')}</span>
          <div><b className="history-direction"><Icon size={15} /> {actionLabel(entry)}</b><AILogDetails entry={entry} /></div></li>
      })}
    </ol> : <p className="panel-copy">{say('Kararlarını görmek için Kâhin’i başlatın veya bir adım ilerletin.', 'Start the Oracle or step once to see its decisions.')}</p>
}

export function AIHistory({ log }: { log: readonly AILogEntry[] }) {
  useLanguage()
  return <section className="panel history-panel ai-history">
    <div className="panel-heading"><h2><Terminal size={18} /> {say('Kâhin’in karar günlüğü', 'The Oracle’s decision log')}</h2><span className="mono dim">{log.length}</span></div>
    <AILogList log={log} />
  </section>
}
