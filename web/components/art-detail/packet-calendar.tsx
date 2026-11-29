'use client'
import { SowingCalendar } from '@/components/sowing-calendar'
import { ClimateCalendar } from './climate-calendar'
import type { ArtSummary, SeedSummary } from '@/lib/types'

/** Climate-aware calendar for a packet, with the packet's original months as a toggle. */
export function PacketCalendar({ packet, art }: { packet: SeedSummary; art: ArtSummary }) {
  return (
    <div className="space-y-3">
      <ClimateCalendar packet={packet} art={art} />
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Monate laut Tüte anzeigen</summary>
        <div className="mt-2">
          <SowingCalendar sowIndoor={packet.sowIndoor} sowOutdoor={packet.sowOutdoor} harvest={packet.harvest} />
        </div>
      </details>
    </div>
  )
}
