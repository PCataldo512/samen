'use client'

import type { ReactNode } from 'react'
import type { SourceKind } from '@/lib/types'
import { defaultSource } from '@/lib/seed-defaults'

export const inputCls =
  'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30'
export const areaCls = inputCls.replace('h-8 ', 'min-h-16 py-1.5 ')

export function Section({ title, children, defaultOpen = false, hasError }: { title: string; children: ReactNode; defaultOpen?: boolean; hasError?: boolean }) {
  return (
    <details open={defaultOpen || hasError || undefined} className="group rounded-xl border bg-card">
      <summary className="flex cursor-pointer select-none items-center justify-between px-4 py-3 font-medium">
        <span>{title}{hasError && <span className="ml-2 text-xs text-destructive">Fehler</span>}</span>
        <span className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="grid gap-4 border-t px-4 py-4">{children}</div>
    </details>
  )
}

export type SourceCtx = {
  sources: Record<string, SourceKind>
  setSource: (path: string, s: SourceKind) => void
}

export function SourceSelect({ path, ctx }: { path: string; ctx: SourceCtx }) {
  return (
    <select
      aria-label="Quelle"
      title="Quelle der Angabe"
      value={ctx.sources[path] ?? defaultSource(path)}
      onChange={(e) => ctx.setSource(path, e.target.value as SourceKind)}
      className="h-6 rounded-md border border-input bg-transparent px-1 text-xs text-muted-foreground"
    >
      <option value="tuete">Tüte</option>
      <option value="recherche">Recherche</option>
      <option value="schaetzung">Schätzung</option>
    </select>
  )
}

export function Field({ label, path, filled, ctx, error, children, className }: {
  label: string; path?: string; filled?: boolean; ctx?: SourceCtx; error?: string; children: ReactNode; className?: string
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex min-h-6 items-center justify-between gap-2">
        <label className="text-sm font-medium">{label}</label>
        {path && ctx && filled && <SourceSelect path={path} ctx={ctx} />}
      </div>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
