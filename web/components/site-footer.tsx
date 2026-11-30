import Link from 'next/link'
import { LeafLogo } from '@/components/decor/leaf-logo'
import { Sprig } from '@/components/decor/sprigs'
import { withBase } from '@/lib/url'
import { CLIMATE_CREDITS } from '@/lib/climate'

export function SiteFooter() {
  const repo = process.env.NEXT_PUBLIC_GITHUB_REPO
  return (
    <footer className="relative mt-24 overflow-hidden border-t-2 border-dashed border-border bg-secondary/70">
      <Sprig className="pointer-events-none absolute -bottom-4 right-6 hidden h-40 opacity-25 md:block" />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex max-w-md flex-col gap-2">
          <div className="flex items-center gap-2">
            <LeafLogo className="size-6" />
            <span className="font-serif text-lg font-semibold">Samen-Datenbank</span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            Eigene Saatgut-Tüten mit Anbauhinweisen. Die Angaben sind eine allgemeine Orientierung – prüfe immer die
            Bedingungen vor Ort.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Klimadaten (Frostdaten):{' '}
            {CLIMATE_CREDITS.map((c, i) => (
              <span key={c.name + i}>
                {i > 0 && '; '}
                {c.dataset_url ? <a className="underline-offset-4 hover:text-foreground hover:underline" href={c.dataset_url} rel="noopener noreferrer">{c.name}</a> : c.name}
                {c.attribution && <> – {c.attribution}</>}
                {c.licence && <>{' '}(Lizenz: {c.licence_url ? <a className="underline-offset-4 hover:text-foreground hover:underline" href={c.licence_url} rel="noopener noreferrer">{c.licence}</a> : c.licence})</>}
              </span>
            ))}
          </p>
        </div>
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          <li>
            <a className="underline-offset-4 hover:text-foreground hover:underline" href={withBase('/pflanzen.json')}>
              Daten für Apps (pflanzen.json)
            </a>
          </li>
          <li>
            <Link className="underline-offset-4 hover:text-foreground hover:underline" href="/pruefen">Prüfliste</Link>
          </li>
          {repo && (
            <li>
              <a
                className="underline-offset-4 hover:text-foreground hover:underline"
                href={`https://github.com/${repo}`}
                rel="noopener"
              >
                Quellcode auf GitHub
              </a>
            </li>
          )}
        </ul>
      </div>
    </footer>
  )
}
