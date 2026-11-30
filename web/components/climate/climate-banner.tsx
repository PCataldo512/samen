'use client'
import { useEffect, useState } from 'react'
import { useClimate } from './climate-context'

const DKEY = 'samen.climate.banner-dismissed'

/** First-visit hint on the home page: invites to choose a climate. */
export function ClimateBanner() {
  const { chosen, setSelectorOpen, climate } = useClimate()
  const [dismissed, setDismissed] = useState(true)
  useEffect(() => {
    try { setDismissed(localStorage.getItem(DKEY) === '1') } catch { setDismissed(false) }
  }, [])
  if (chosen || dismissed) return null
  const close = () => {
    setDismissed(true)
    try { localStorage.setItem(DKEY, '1') } catch {}
  }
  return (
    <div role="region" aria-label="Klima wählen" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-secondary px-4 py-3 md:mx-6 lg:mx-auto">
      <span aria-hidden="true" className="text-xl">🌱</span>
      <p className="min-w-0 flex-1 text-sm">
        <strong>Wo gärtnerst du?</strong> Wähle dein Klima, dann passen sich alle Termine an. Bis dahin rechnen wir mit {climate.name}.
      </p>
      <button type="button" onClick={() => setSelectorOpen(true)} className="rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">Klima wählen</button>
      <button type="button" onClick={close} aria-label="Hinweis schließen" className="rounded-full px-2 py-1 text-lg leading-none text-muted-foreground hover:bg-background">×</button>
    </div>
  )
}
