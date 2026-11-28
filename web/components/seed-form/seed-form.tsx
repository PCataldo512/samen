'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ANBAU_LABELS, MONTHS_DE, type SeedRecord, type SourceKind } from '@/lib/types'
import {
  CARE_KEYS, CARE_LABELS, LANGS, SEED_MONTH_KEYS, THRESHOLD_KEYS, THRESHOLD_LABELS,
  emptyForm, fromRecord, toJson, toRecord, type FormState,
} from '@/lib/seed-defaults'
import { validateRecord } from '@/lib/seed-validate'
import { suggestId } from '@/lib/slug'
import { Field, Section, areaCls, inputCls, type SourceCtx } from './fields'

const GH_REPO = process.env.NEXT_PUBLIC_GITHUB_REPO
const DEV_API = process.env.NEXT_PUBLIC_DEV_API ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : '')

const MONTH_LABELS: Record<string, string> = {
  sow_indoor_months: 'Aussaat drinnen', sow_outdoor_months: 'Aussaat draußen', harvest_months: 'Ernte',
}

export function SeedForm({ mode, initial }: { mode: 'new' | 'edit'; initial?: SeedRecord }) {
  const [f, setF] = useState<FormState>(() => (initial ? fromRecord(initial) : emptyForm()))
  const [idTouched, setIdTouched] = useState(mode === 'edit')
  const [submitted, setSubmitted] = useState(false)
  const [apiUp, setApiUp] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [importText, setImportText] = useState('')

  useEffect(() => {
    if (!DEV_API) return
    const ctl = new AbortController()
    fetch(`${DEV_API}/api/ping`, { signal: ctl.signal }).then((r) => setApiUp(r.ok)).catch(() => setApiUp(false))
    return () => ctl.abort()
  }, [])

  const upd = (patch: Partial<FormState>) => setF((p) => ({ ...p, ...patch }))
  const setIn = (key: 'thresholds' | 'care' | 'seed' | 'anbau', k: string, v: string) =>
    setF((p) => ({ ...p, [key]: { ...p[key], [k]: v } }))

  // auto id suggestion while untouched
  useEffect(() => {
    if (idTouched) return
    setF((p) => ({ ...p, id: suggestId(p.display_pid, p.seed.brand ?? '') }))
  }, [f.display_pid, f.seed.brand, idTouched])

  const record = useMemo(() => toRecord(f), [f])
  const errors = useMemo(() => validateRecord(record), [record])
  const errCount = Object.keys(errors).length
  const json = useMemo(() => toJson(record), [record])
  const show = (k: string) => (submitted ? errors[k] : undefined)
  const secErr = (pred: (k: string) => boolean) => submitted && Object.keys(errors).some(pred)

  const ctx: SourceCtx = { sources: f.sources, setSource: (p, s: SourceKind) => setF((x) => ({ ...x, sources: { ...x.sources, [p]: s } })) }

  const guard = () => {
    setSubmitted(true)
    if (errCount) { setMsg({ ok: false, text: `Bitte ${errCount} Fehler beheben.` }); return false }
    return true
  }
  const flash = (ok: boolean, text: string) => setMsg({ ok, text })

  const download = () => {
    if (!guard()) return
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url; a.download = `${record.id}.json`; a.click()
    URL.revokeObjectURL(url)
    flash(true, `${record.id}.json heruntergeladen.`)
  }
  const copy = async () => {
    if (!guard()) return
    try { await navigator.clipboard.writeText(json); flash(true, 'JSON kopiert.') } catch { flash(false, 'Kopieren nicht möglich.') }
  }
  const ghUrl = GH_REPO
    ? `https://github.com/${GH_REPO}/new/main?filename=${encodeURIComponent(`data/${record.id}.json`)}&value=${encodeURIComponent(json)}`
    : ''
  const save = async () => {
    if (!guard()) return
    try {
      const r = await fetch(`${DEV_API}/api/seeds${mode === 'edit' ? '?overwrite=1' : ''}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record),
      })
      const j = await r.json().catch(() => ({}))
      flash(r.ok, r.ok ? `In data/${record.id}.json gespeichert.` : j.error ?? `Fehler ${r.status}`)
    } catch { flash(false, 'Lokale API nicht erreichbar.') }
  }

  const doImport = (text: string) => {
    try {
      const r = JSON.parse(text)
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw new Error('kein Objekt')
      setF(fromRecord(r)); setIdTouched(true); setImportText('')
      flash(true, 'JSON importiert.')
    } catch (e) { flash(false, `Import fehlgeschlagen: ${(e as Error).message}`) }
  }

  const txt = (label: string, path: string, value: string, set: (v: string) => void, opts: { src?: boolean; err?: string; ph?: string; area?: boolean } = {}) => (
    <Field label={label} path={opts.src === false ? undefined : path} filled={!!value.trim()} ctx={ctx} error={opts.err}>
      {opts.area ? (
        <textarea className={areaCls} value={value} onChange={(e) => set(e.target.value)} aria-invalid={!!opts.err} />
      ) : (
        <input className={inputCls} value={value} placeholder={opts.ph} onChange={(e) => set(e.target.value)} aria-invalid={!!opts.err} />
      )}
    </Field>
  )

  const setMonths = (k: (typeof SEED_MONTH_KEYS)[number], m: number) =>
    setF((p) => {
      const cur = p.months[k]
      return { ...p, months: { ...p.months, [k]: cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m] } }
    })

  return (
    <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
      <Section title="Import (JSON einfügen oder Datei laden)">
        <textarea className={areaCls} placeholder="JSON einer Sorte hier einfügen" value={importText} onChange={(e) => setImportText(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" disabled={!importText.trim()} onClick={() => doImport(importText)}>Einfügen übernehmen</Button>
          <input type="file" accept="application/json,.json" className="text-sm"
            onChange={async (e) => { const file = e.target.files?.[0]; if (file) doImport(await file.text()); e.target.value = '' }} />
        </div>
      </Section>

      <Section title="Grunddaten" defaultOpen hasError={secErr((k) => ['id', 'display_pid', 'scientific_name'].includes(k))}>
        <Field label="ID (Dateiname) *" error={show('id')}>
          <input className={inputCls} value={f.id} readOnly={mode === 'edit'} aria-invalid={!!show('id')}
            onChange={(e) => { setIdTouched(true); upd({ id: e.target.value }) }} />
        </Field>
        {txt('Anzeigename *', 'display_pid', f.display_pid, (v) => upd({ display_pid: v }), { src: false, err: show('display_pid'), ph: 'z. B. Pomodoro Cuor di Bue (Ochsenherztomate)' })}
        {txt('Alias / Suchbegriffe', 'alias', f.alias, (v) => upd({ alias: v }), { src: false })}
        {txt('Wissenschaftlicher Name *', 'scientific_name', f.scientific_name, (v) => upd({ scientific_name: v }), { err: show('scientific_name') })}
        <div className="grid gap-4 sm:grid-cols-2">
          {txt('Familie', 'category', f.family, (v) => upd({ family: v }))}
          {txt('Gattung', 'category', f.genus, (v) => upd({ genus: v }), { src: false })}
        </div>
        {txt('Herkunft', 'origin', f.origin, (v) => upd({ origin: v }), { area: true })}
        <Field label="Volksnamen" path="common_names" filled={f.common_names.some((c) => c.name.trim())} ctx={ctx}>
          <div className="grid gap-2">
            {f.common_names.map((c, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} value={c.name} placeholder="Name"
                  onChange={(e) => upd({ common_names: f.common_names.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <select className={`${inputCls} w-20`} value={c.lang} aria-label="Sprache"
                  onChange={(e) => upd({ common_names: f.common_names.map((x, j) => (j === i ? { ...x, lang: e.target.value } : x)) })}>
                  {(LANGS.includes(c.lang as never) ? LANGS : [...LANGS, c.lang]).map((l) => <option key={l}>{l}</option>)}
                </select>
                <Button type="button" variant="ghost" onClick={() => upd({ common_names: f.common_names.filter((_, j) => j !== i) })}>Entfernen</Button>
              </div>
            ))}
            <div><Button type="button" variant="outline" size="sm" onClick={() => upd({ common_names: [...f.common_names, { name: '', lang: 'de' }] })}>+ Name</Button></div>
          </div>
        </Field>
      </Section>

      <Section title="Tüte" defaultOpen hasError={secErr((k) => k.startsWith('seed.'))}>
        <div className="grid gap-4 sm:grid-cols-2">
          {txt('Marke *', 'seed.brand', f.seed.brand, (v) => setIn('seed', 'brand', v), { err: show('seed.brand') })}
          {txt('Sorte', 'seed.variety', f.seed.variety, (v) => setIn('seed', 'variety', v))}
          {txt('EAN', 'seed.ean', f.seed.ean, (v) => setIn('seed', 'ean', v))}
          {txt('Charge', 'seed.lot', f.seed.lot, (v) => setIn('seed', 'lot', v))}
          {txt('Verpackt', 'seed.packed', f.seed.packed, (v) => setIn('seed', 'packed', v), { ph: 'z. B. 2022' })}
          {txt('Haltbar bis (JJJJ-MM)', 'seed.expiry', f.seed.expiry, (v) => setIn('seed', 'expiry', v), { err: show('seed.expiry'), ph: '2025-12' })}
          {txt('Menge', 'seed.quantity', f.seed.quantity, (v) => setIn('seed', 'quantity', v))}
          {txt('Winterhärte', 'seed.hardiness', f.seed.hardiness, (v) => setIn('seed', 'hardiness', v))}
        </div>
        {SEED_MONTH_KEYS.map((k) => (
          <Field key={k} label={MONTH_LABELS[k]} path={`seed.${k}`} filled={f.months[k].length > 0} ctx={ctx} error={show(`seed.${k}`)}>
            <div className="flex flex-wrap gap-1.5">
              {MONTHS_DE.map((m, i) => {
                const on = f.months[k].includes(i + 1)
                return (
                  <button key={m} type="button" aria-pressed={on} onClick={() => setMonths(k, i + 1)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${on ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`}>
                    {m}
                  </button>
                )
              })}
            </div>
          </Field>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          {txt('Reihenabstand (cm)', 'seed.row_spacing_cm', f.seed.row_spacing_cm, (v) => setIn('seed', 'row_spacing_cm', v), { err: show('seed.row_spacing_cm') })}
          {txt('Pflanzabstand (cm)', 'seed.plant_spacing_cm', f.seed.plant_spacing_cm, (v) => setIn('seed', 'plant_spacing_cm', v), { err: show('seed.plant_spacing_cm') })}
          {txt('Saattiefe (cm)', 'seed.depth_cm', f.seed.depth_cm, (v) => setIn('seed', 'depth_cm', v), { err: show('seed.depth_cm') })}
          {txt('Tage bis Ernte', 'seed.days_to_harvest', f.seed.days_to_harvest, (v) => setIn('seed', 'days_to_harvest', v), { err: show('seed.days_to_harvest') })}
        </div>
      </Section>

      <Section title="Schwellenwerte" hasError={secErr((k) => k.startsWith('thresholds.'))}>
        {THRESHOLD_KEYS.map((k) => (
          <div key={k} className="grid gap-4 sm:grid-cols-2">
            {(['min', 'max'] as const).map((w) => {
              const key = `${w}_${k}`
              return txt(`${THRESHOLD_LABELS[k]} ${w === 'min' ? 'min' : 'max'}`, `thresholds.${key}`, f.thresholds[key], (v) => setIn('thresholds', key, v), { err: show(`thresholds.${key}`) })
            })}
          </div>
        ))}
      </Section>

      <Section title="Pflege">
        {CARE_KEYS.map((k) => txt(CARE_LABELS[k], `care.${k}`, f.care[k], (v) => setIn('care', k, v), { area: true }))}
      </Section>

      <Section title="Anbau">
        {Object.keys(f.anbau).map((k) => txt(ANBAU_LABELS[k] ?? k, `anbau.${k}`, f.anbau[k], (v) => setIn('anbau', k, v), { area: true }))}
      </Section>

      <Section title="URLs und Notizen">
        <Field label="URLs">
          <div className="grid gap-2">
            {f.urls.map((u, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} value={u} onChange={(e) => upd({ urls: f.urls.map((x, j) => (j === i ? e.target.value : x)) })} />
                <Button type="button" variant="ghost" onClick={() => upd({ urls: f.urls.filter((_, j) => j !== i) })}>Entfernen</Button>
              </div>
            ))}
            <div><Button type="button" variant="outline" size="sm" onClick={() => upd({ urls: [...f.urls, ''] })}>+ URL</Button></div>
          </div>
        </Field>
        <Field label="Notizen">
          <textarea className={`${areaCls} min-h-32`} value={f.notes} onChange={(e) => upd({ notes: e.target.value })} />
        </Field>
      </Section>

      <div className="sticky bottom-0 -mx-4 mt-2 grid gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur">
        {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-primary' : 'text-destructive'}`}>{msg.text}</p>}
        <div className="flex flex-wrap gap-2">
          {apiUp && <Button type="button" onClick={save}>In data/ speichern</Button>}
          <Button type="button" variant={apiUp ? 'outline' : 'default'} onClick={download}>JSON herunterladen</Button>
          <Button type="button" variant="outline" onClick={copy}>JSON kopieren</Button>
          {GH_REPO && (
            <a href={ghUrl} target="_blank" rel="noreferrer"
              onClick={(e) => { if (!guard()) e.preventDefault() }}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium hover:bg-muted">
              Auf GitHub einreichen
            </a>
          )}
        </div>
        {GH_REPO && ghUrl.length > 7500 && <p className="text-xs text-muted-foreground">Hinweis: Die Daten sind sehr lang; GitHub-Link könnte abgeschnitten werden. Besser JSON herunterladen und hochladen.</p>}
      </div>
    </form>
  )
}
