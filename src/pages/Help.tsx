// Nasıl oynanır sayfası
import { ArrowLeft, ArrowRight, Eye, Footprints, Grid2X2, Radar, TriangleAlert } from 'lucide-react'
import { Mascot } from '../components/Mascot'
import type { GameMode } from '../types/game'
import { t, useLanguage } from '../state/language'

export function Help({ back, play }: { back: () => void; play: (mode: GameMode) => void }) {
  useLanguage()
  const guide = [
    { icon: Footprints, title: t('submitCommands'), text: t('submitCommandsText') },
    { icon: Radar, title: t('activateSensor'), text: t('activateSensorText') },
    { icon: Grid2X2, title: t('predictLocation'), text: t('predictLocationText') },
    { icon: TriangleAlert, title: t('falseDoors'), text: t('falseDoorsText') },
    { icon: Eye, title: t('observeAI'), text: t('observeAIText') },
  ]
  return <main className="shell contained help-page">
    <button className="text-button back" onClick={back}><ArrowLeft size={16} /> {t('home')}</button>
    <div className="page-heading"><h1>{t('helpTitle')}<span>.</span></h1><p>{t('helpDescription')}</p></div>
    <Mascot className="mascot-row" line={{ pose: 'wave', text: t('mascotHelp') }} />
    <div className="flex flex-col gap-3">{guide.map(({ icon: Icon, title, text }) => <article className="panel feature-card" key={title}>
      <span className="feature-icon"><Icon size={20} /></span><div><h2>{title}</h2><p>{text}</p></div>
    </article>)}</div>
    <details className="panel protocol-details">
      <summary>{t('technicalProtocol')}</summary>
      <div className="protocol-detail-grid">
        <article><b>{t('sensorProtocol')}</b><p>{t('sensorProtocolText')}</p></article>
        <article><b>{t('predictionProtocol')}</b><p>{t('predictionProtocolText')}</p></article>
        <article><b>{t('aiProtocol')}</b><p>{t('aiProtocolText')}</p></article>
      </div>
    </details>
    <div className="page-actions"><button className="button primary" onClick={() => play('player')}>{t('playGame')} <ArrowRight size={17} /></button></div>
  </main>
}
