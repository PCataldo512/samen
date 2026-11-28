'use client'

import { useEffect, useState } from 'react'
import { SeedForm } from '@/components/seed-form/seed-form'
import { withBase } from '@/lib/url'
import type { SeedRecord } from '@/lib/types'

export default function BearbeitenPage() {
  const [rec, setRec] = useState<SeedRecord | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id')
    if (!id || !/^[a-z0-9-]+$/.test(id)) { setError('Keine gültige ID angegeben (?id=...).'); return }
    fetch(withBase(`/daten/${id}.json`))
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(setRec)
      .catch((e) => setError(`Sorte "${id}" konnte nicht geladen werden (${e.message}).`))
  }, [])

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Sorte bearbeiten</h1>
      {error && <p className="text-destructive">{error}</p>}
      {!error && !rec && <p className="text-muted-foreground">Lade …</p>}
      {rec && <SeedForm mode="edit" initial={rec} />}
    </main>
  )
}
