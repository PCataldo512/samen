'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ANBAU_LABELS, MONTHS_DE, type SeedRecord, type SourceKind } from '@/lib/types'
import {
  CARE_KEYS, CARE_LABELS, LANGS, SEED_MONTH_KEYS, THRESHOLD_KEYS, THRESHOLD_LABELS,
  emptyForm, fromRecord, toJson, toRecord, type FormState,
} from '@/lib/seed-defaults'
import { validateRecord } from '@/lib/seed-validate'
import { normTaxon, normVariety, slugify, suggestId } from '@/lib/slug'
import { withBase } from '@/lib/url'
import { GH_REPO, planHandOff, runHandOff } from '@/lib/github'
import { Field, Section, areaCls, inputCls, type SourceCtx } from './fields'

const DEV_API = process.env.NEXT_PUBLIC_DEV_API ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : '')

type ArtRow = { art: string; taxon: string; name_de?: string; synonyms?: string[] }
type PackRow = { id: string; art?: string; display_pid?: string; seed?: { variety?: string } }
const NEW_ART = '__new__'

const MONTH_LABELS: Record<string, string> = {
  sow_indoor_months: 'Aussaat drinnen', sow_outdoor_months: 'Aussaat draußen', harvest_months: 'Ernte',
}

export function SeedForm({ mode, initial }: { mode: 'new' | 'edit'; initial?: SeedRecord }) {
  const [f, setF] = useState<FormState>(() => (initial ? fromRecord(initial) : emptyForm()))
  const [idTouched, setIdTouched] = useState(mode === 'edit')
  const [submitted, setSubmitted] = useState(false)
  const [apiUp, setApiUp] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string; link?: string } | null>(null)
  const [importText, setImportText] = useState('')

  const [arten, setArten] = useState<ArtRow[]>([])
  const [packs, setPacks] = useState<PackRow[]>([])
  const [artFilter, setArtFilter] = useState('')
  const [newArt, setNewArt] = useState(false)
  const [artTouched, setArtTouched] = useState(mode === 'edit')
  const [dupOk, setDupOk] = useState(false)

  useEffect(() => {
    fetch(withBase('/arten.json')).then((r) => (r.ok ? r.json() : [])).then((j) => Array.isArray(j) && setArten(j)).catch(() => {})
    fetch(withBase('/pflanzen.json')).then((r) => (r.ok ? r.json() : [])).then((j) => Array.isArray(j) && setPacks(j)).catch(() => {})
  }, [])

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

  // suggest art from scientific name (taxon + synonyms, author suffixes ignored)
  useEffect(() => {
    if (artTouched) return
    const n = normTaxon(f.scientific_name)
    if (!n) return
    const hit = arten.find((a) => normTaxon(a.taxon) === n) ?? arten.find((a) => (a.synonyms ?? []).some((s) => normTaxon(s) === n))
    if (hit) { setNewArt(false); setF((p) => (p.art === hit.art ? p : { ...p, art: hit.art })) }
    else if (newArt || !f.art || !arten.some((a) => a.art === f.art)) { setNewArt(true); setF((p) => ({ ...p, art: slugify(normTaxon(p.scientific_name)) })) }
  }, [f.scientific_name, arten, artTouched, newArt, f.art])

  const knownArt = arten.some((a) => a.art === f.art)
  const sameArt = useMemo(() => (f.art ? packs.filter((p) => p.art === f.art && p.id !== f.id) : []), [packs, f.art, f.id])
  const dupVariety = useMemo(() => {
    const v = normVariety(f.seed.variety ?? '')
    return v ? sameArt.find((p) => normVariety(p.seed?.variety ?? '') === v) : undefined
  }, [sameArt, f.seed.variety])
  const filteredArten = useMemo(() => {
    const q = artFilter.trim().toLowerCase()
    return arten.filter((a) => !q || a.art === f.art || `${a.art} ${a.taxon} ${a.name_de ?? ''}`.toLowerCase().includes(q))
  }, [arten, artFilter, f.art])

  const record = useMemo(() => toRecord(f), [f])
  const errors = useMemo(() => validateRecord(record), [record])
  const errCount = Object.keys(errors).length
  const json = useMemo(() => toJson(record), [record])
  const show = (k: string) => (submitted ? errors[k] : undefined)
  const secErr = (pred: (k: string) => boolean) => submitted && Object.keys(errors).some(pred)

  const ctx: SourceCtx = { sources: f.sources, setSource: (p, s: SourceKind) => setF((x) => ({ ...x, sources: { ...x.sources, [p]: s } })) }

  const guard = () => {
    setSubmitted(true)
    if (dupVariety && !dupOk) {
      setMsg({ ok: false, text: `Diese Sorte gibt es schon (Tüte ${dupVariety.display_pid ?? dupVariety.id}) — trotzdem als weitere Tüte speichern? Zum Bestätigen die Checkbox bei „Art“ anhaken.` })
      return false
    }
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
  const saveOnGithub = async () => {
    if (!guard()) return
    const path = `data/${record.id}.json`
    const r = await runHandOff(planHandOff(path, json, mode === 'edit'), json)
    setMsg({ ok: r.ok, text: r.blockedUrl ? `${r.text} Der Browser hat das neue Fenster blockiert, bitte den Link benutzen.` : r.text, link: r.blockedUrl })
  }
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
      setF(fromRecord(r)); setIdTouched(true); setArtTouched(true); setNewArt(false); setImportText('')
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

      <Section title="Grunddaten" defaultOpen hasError={secErr((k) => ['id', 'art', 'display_pid', 'scientific_name'].includes(k))}>
        <Field label="ID (Dateiname) *" error={show('id')}>
          <input className={inputCls} value={f.id} readOnly={mode === 'edit'} aria-invalid={!!show('id')}
            onChange={(e) => { setIdTouched(true); upd({ id: e.target.value }) }} />
        </Field>
        {txt('Anzeigename *', 'display_pid', f.display_pid, (v) => upd({ display_pid: v }), { src: false, err: show('display_pid'), ph: 'z. B. Pomodoro Cuor di Bue (Ochsenherztomate)' })}
        {txt('Alias / Suchbegriffe', 'alias', f.alias, (v) => upd({ alias: v }), { src: false })}
        {txt('Wissenschaftlicher Name *', 'scientific_name', f.scientific_name, (v) => upd({ scientific_name: v }), { err: show('scientific_name') })}
        <Field label="Art (botanisch) *" error={show('art')}>
          <div className="grid gap-2">
            <input className={inputCls} value={artFilter} placeholder="Arten durchsuchen …" onChange={(e) => setArtFilter(e.target.value)} aria-label="Arten filtern" />
            <select className={inputCls} value={newArt ? NEW_ART : knownArt ? f.art : ''} aria-invalid={!!show('art')}
              onChange={(e) => {
                setArtTouched(true); setDupOk(false)
                if (e.target.value === NEW_ART) { setNewArt(true); upd({ art: slugify(normTaxon(f.scientific_name)) }) }
                else { setNewArt(false); upd({ art: e.target.value }) }
              }}>
              <option value="">– Art wählen –</option>
              <option value={NEW_ART}>Neue Art …</option>
              {filteredArten.map((a) => <option key={a.art} value={a.art}>{a.taxon}{a.name_de ? ` (${a.name_de})` : ''} [{a.art}]</option>)}
            </select>
            {(newArt || (!knownArt && f.art)) && (
              <input className={inputCls} value={f.art} placeholder="art-slug, z. B. solanum-lycopersicum" aria-label="Art-Slug" aria-invalid={!!show('art')}
                onChange={(e) => { setArtTouched(true); upd({ art: e.target.value }) }} />
            )}
            {newArt && <p className="text-xs text-muted-foreground">Neue Art: zusätzlich data/arten/{f.art || '<art>'}.json anlegen (Schema: arten/SCHEMA.md).</p>}
            {sameArt.length > 0 && (
              <p className="text-xs text-muted-foreground">Gleiche Art wie: {sameArt.map((p) => `${p.display_pid ?? p.id}${p.seed?.variety ? ` – ${p.seed.variety}` : ''}`).join('; ')}</p>
            )}
            {dupVariety && (
              <label className="flex items-start gap-2 text-sm text-destructive">
                <input type="checkbox" className="mt-1" checked={dupOk} onChange={(e) => setDupOk(e.target.checked)} />
                <span>Diese Sorte gibt es schon (Tüte {dupVariety.display_pid ?? dupVariety.id}) — trotzdem als weitere Tüte speichern?</span>
              </label>
            )}
          </div>
        </Field>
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
        {msg && (
          <p role="status" className={`text-sm ${msg.ok ? 'text-primary' : 'text-destructive'}`}>
            {msg.text}{msg.link && <> <a href={msg.link} target="_blank" rel="noopener noreferrer" className="underline">GitHub öffnen</a></>}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {apiUp && <Button type="button" onClick={save}>In data/ speichern</Button>}
          {GH_REPO && <Button type="button" variant={apiUp ? 'outline' : 'default'} onClick={saveOnGithub}>Auf GitHub speichern</Button>}
          <Button type="button" variant="outline" onClick={copy}>JSON kopieren</Button>
        </div>
        {GH_REPO && (
          <p className="text-xs text-muted-foreground">
            {mode === 'edit'
              ? 'GitHub öffnet sich mit dem Editor der Datei und der geänderte Inhalt ist kopiert: dort alles markieren und einfügen.'
              : 'GitHub öffnet sich mit der neuen Datei; wenn der Inhalt zu lang für den Link ist, ist er kopiert und du fügst ihn nur ein.'}{' '}
            Du prüfst die Änderung und speicherst sie dort („Commit changes…“, direkt auf main oder als Pull Request); danach baut sich die Seite in ca. 2 Minuten neu.
            Dafür musst du bei GitHub angemeldet sein und Schreibrechte auf das Repository haben. Es wird nichts heruntergeladen.
          </p>
        )}
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none">Weitere Optionen</summary>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={download}>JSON herunterladen</Button>
            <span>Erzeugt die Datei nur lokal im Browser; sie ist danach noch nicht im Repository.</span>
          </div>
        </details>
      </div>
    </form>
  )
}
