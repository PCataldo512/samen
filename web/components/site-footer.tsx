import { Sprout } from 'lucide-react'
import { withBase } from '@/lib/url'

export function SiteFooter() {
  const repo = process.env.NEXT_PUBLIC_GITHUB_REPO
  return (
    <footer className="mt-24 border-t border-border bg-secondary/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex max-w-md flex-col gap-2">
          <div className="flex items-center gap-2">
            <Sprout className="size-5 text-primary" aria-hidden="true" />
            <span className="font-serif text-lg font-semibold">Samen-Datenbank</span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            Eigene Saatgut-Tüten mit Anbauhinweisen. Die Angaben sind eine allgemeine Orientierung – prüfe immer die
            Bedingungen vor Ort.
          </p>
        </div>
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          <li>
            <a className="underline-offset-4 hover:text-foreground hover:underline" href={withBase('/pflanzen.json')}>
              Daten für Apps (pflanzen.json)
            </a>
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
