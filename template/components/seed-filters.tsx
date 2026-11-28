'use client'

import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { CATEGORIES, DIFFICULTIES, SEASONS, SUN_LEVELS, WATER_NEEDS } from '@/lib/seeds'

export type FilterState = {
  categories: string[]
  sun: string[]
  water: string[]
  difficulty: string[]
  seasons: string[]
  heirloomOnly: boolean
}

export const EMPTY_FILTERS: FilterState = {
  categories: [],
  sun: [],
  water: [],
  difficulty: [],
  seasons: [],
  heirloomOnly: false,
}

type ListKey = Exclude<keyof FilterState, 'heirloomOnly'>

const GROUPS: { key: ListKey; title: string; options: readonly string[] }[] = [
  { key: 'categories', title: 'Plant type', options: CATEGORIES },
  { key: 'seasons', title: 'Sowing season', options: SEASONS },
  { key: 'sun', title: 'Light', options: SUN_LEVELS },
  { key: 'water', title: 'Water needs', options: WATER_NEEDS },
  { key: 'difficulty', title: 'Difficulty', options: DIFFICULTIES },
]

export function SeedFilters({
  filters,
  onChange,
  counts,
}: {
  filters: FilterState
  onChange: (next: FilterState) => void
  counts: Record<string, number>
}) {
  function toggle(key: ListKey, value: string, checked: boolean) {
    const current = filters[key]
    onChange({
      ...filters,
      [key]: checked ? [...current, value] : current.filter((v) => v !== value),
    })
  }

  return (
    <div className="flex flex-col gap-7">
      {GROUPS.map((group) => (
        <fieldset key={group.key} className="flex flex-col gap-3">
          <legend className="mb-3 font-serif text-base font-semibold">{group.title}</legend>
          {group.options.map((option) => {
            const id = `${group.key}-${option}`.replace(/\s+/g, '-').toLowerCase()
            return (
              <div key={option} className="flex items-center gap-3">
                <Checkbox
                  id={id}
                  checked={filters[group.key].includes(option)}
                  onCheckedChange={(checked) => toggle(group.key, option, checked === true)}
                />
                <Label htmlFor={id} className="flex flex-1 cursor-pointer items-center justify-between font-normal">
                  <span>{option}</span>
                  <span className="text-xs text-muted-foreground">{counts[`${group.key}:${option}`] ?? 0}</span>
                </Label>
              </div>
            )
          })}
        </fieldset>
      ))}
      <div className="flex items-center gap-3 border-t border-border pt-5">
        <Checkbox
          id="heirloom-only"
          checked={filters.heirloomOnly}
          onCheckedChange={(checked) => onChange({ ...filters, heirloomOnly: checked === true })}
        />
        <Label htmlFor="heirloom-only" className="cursor-pointer font-normal">
          Heirloom varieties only
        </Label>
      </div>
    </div>
  )
}
