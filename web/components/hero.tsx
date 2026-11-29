'use client'

import { useEffect, useState } from 'react'
import { Sprig, SeedPacket, SunDot, Divider } from '@/components/decor/sprigs'

function greeting(m: number): { title: string; text: string } {
  if (m === 11 || m === 0 || m === 1)
    return { title: 'Winterruhe im Garten', text: 'Zeit zum Planen, Sortieren und Träumen – bald geht es mit der Anzucht los.' }
  if (m === 2 || m === 3)
    return { title: 'Die Aussaat beginnt', text: 'Die ersten Tütchen dürfen raus: Anzucht auf der Fensterbank, erste Beete vorbereiten.' }
  if (m === 4 || m === 5)
    return { title: 'Jetzt wird gepflanzt', text: 'Nach den Eisheiligen darf es ins Freie – Zeit für Jungpflanzen und Direktsaat.' }
  if (m >= 6 && m <= 7)
    return { title: 'Hochsommer im Beet', text: 'Gießen, genießen, ernten – und schon an die Herbstaussaat denken.' }
  return { title: 'Erntezeit und Saatgut', text: 'Die Ernte kommt ein, Saatgut wird gesammelt – und der Winterschutz vorbereitet.' }
}

export function Hero({
  seedCount,
  artCount,
  children,
}: {
  seedCount: number
  artCount?: number
  children?: React.ReactNode
}) {
  const [month, setMonth] = useState<number | null>(null)
  useEffect(() => setMonth(new Date().getMonth()), [])
  const g = month === null ? null : greeting(month)

  return (
    <section className="relative mx-auto max-w-6xl px-4 pt-8 pb-2 md:px-6 md:pt-12">
      <SunDot className="sway pointer-events-none absolute -top-2 right-6 hidden size-24 opacity-70 md:block" />
      <div className="rise relative flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="inline-flex min-h-6 items-center gap-2 text-sm font-semibold tracking-widest text-tomato uppercase" style={{ color: 'var(--tomato)' }}>
            {g ? g.title : 'Willkommen im Garten'}
          </p>
          <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight text-balance md:text-6xl">
            Mein <span className="text-primary italic">Samenvorrat</span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground md:text-lg">
            {g ? g.text : 'Aussaat, Ernte und Anbauhinweise – durchsuchbar und filterbar.'}
          </p>
          <p className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-secondary px-3 py-1 font-medium">{seedCount} Samentüten</span>
            {artCount !== undefined && (
              <span className="rounded-full bg-secondary px-3 py-1 font-medium">{artCount} Arten</span>
            )}
          </p>
        </div>
        <SeedPacket className="hidden size-36 shrink-0 -rotate-6 drop-shadow-md transition-transform duration-300 hover:rotate-0 md:block" />
        <Sprig className="pointer-events-none absolute right-40 bottom-0 hidden h-28 opacity-60 lg:block" color="#8fae7e" />
      </div>
      {children && <div className="mt-6">{children}</div>}
      <Divider className="mx-auto mt-8 h-4 w-60" />
    </section>
  )
}
