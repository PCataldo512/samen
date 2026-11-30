'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { GH_REPO, planHandOff, runHandOff } from '@/lib/github'
import { REVIEW_GROUPS, REVIEW_STATE_LABELS, fmtDate, reviewState } from '@/lib/review'

type Props = {
  art: string
  status?: string | null
  checkedBy?: string | null
  checkedOn?: string | null
  /** field groups already checked by hand */
  fields?: string[]
  note?: string
  /** data/reviews/<art>.json exists already (then GitHub's edit page + clipboard is used) */
  hasFile: boolean
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function ReviewPanel({ art, status, checkedBy, checkedOn, fields, note, hasFile }: Props) {
  const state = reviewState(status, checkedBy)
  const [sel, setSel] = useState<string[]>(state === 'mensch' ? fields ?? [] : [])
  const [text, setText] = useState(state === 'mensch' ? note ?? '' : '')
  const [msg, setMsg] = useState<{ ok: boolean; text: string; link?: string } | null>(null)
  const toggle = (k: string) => setSel((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))

  const save = async () => {
    const rec: Record<string, unknown> = { art, status: 'geprueft', checked_by: 'mensch', checked_on: today() }
    if (text.trim()) rec.note = text.trim()
    if (sel.length) rec.fields = REVIEW_GROUPS.map((g) => g.key).filter((k) => sel.includes(k))
    const json = JSON.stringify(rec, null, 2) + '\n'
    const r = await runHandOff(planHandOff(`data/reviews/${art}.json`, json, hasFile), json)
    setMsg({ ok: r.ok, text: r.blockedUrl ? `${r.text} Der Browser hat das neue Fenster blockiert, bitte den Link benutzen.` : r.text, link: r.blockedUrl })
  }

  return (
    <section aria-labelledby="selbst-pruefen" className="rounded-2xl border bg-card p-4 sm:p-5">
      <h2 id="selbst-pruefen" className="font-serif text-xl font-semibold">Selbst prüfen</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Aktueller Stand: <strong className="text-foreground">{REVIEW_STATE_LABELS[state]}</strong>
        {state === 'mensch' && checkedOn && <> am {fmtDate(checkedOn)}</>}
        {state === 'mensch' && fields && fields.length > 0 && <> ({REVIEW_GROUPS.filter((g) => fields.includes(g.key)).map((g) => g.label).join(', ')})</>}
        {state === 'ki' && checkedOn && <> am {fmtDate(checkedOn)}</>}
        . Hake ab, was du selbst nachgeprüft hast.
      </p>
      <fieldset className="mt-3">
        <legend className="sr-only">Geprüfte Bereiche</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {REVIEW_GROUPS.map((g) => (
            <label key={g.key} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={sel.includes(g.key)} onChange={() => toggle(g.key)} />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block text-sm">
        Notiz (optional)
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="z. B. Aussaatzeiten mit eigener Erfahrung abgeglichen"
          className="mt-1 w-full rounded-lg border border-input bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      {GH_REPO ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={save}>Als geprüft auf GitHub speichern</Button>
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">
            GitHub öffnet sich ({hasFile ? 'Editor der vorhandenen Prüfdatei, Inhalt ist kopiert: alles markieren und einfügen' : 'neue Datei, vorausgefüllt'}).
            Du prüfst und speicherst dort; danach baut sich die Seite in ca. 2 Minuten neu. Anmeldung bei GitHub mit Schreibrechten nötig.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Speichern auf GitHub ist in dieser Umgebung nicht eingerichtet.</p>
      )}
      {msg && (
        <p role="status" className={`mt-2 text-sm ${msg.ok ? 'text-primary' : 'text-destructive'}`}>
          {msg.text}{msg.link && <> <a href={msg.link} target="_blank" rel="noopener noreferrer" className="underline">GitHub öffnen</a></>}
        </p>
      )}
    </section>
  )
}
