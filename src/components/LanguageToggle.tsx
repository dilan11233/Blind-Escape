import { Languages } from 'lucide-react'
import { toggleLanguage, useLanguage } from '../state/language'

export function LanguageToggle() {
  const language = useLanguage()
  const next = language === 'tr' ? 'English' : 'Türkçe'
  return <button className="language-toggle" onClick={toggleLanguage} aria-label={'Change language to ' + next} title={'Change language to ' + next}>
    <Languages size={16} /><span>{language === 'tr' ? 'TR' : 'EN'}</span>
  </button>
}
