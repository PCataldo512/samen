'use client'
// Global climate selection (persisted in localStorage). Consumers: useClimate().
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { CLIMATE_PRESETS, REFERENCE_CLIMATE, type Climate } from '@/lib/climate'

type Ctx = {
  climate: Climate
  setClimate: (c: Climate) => void
  presets: Climate[]
  /** true once the user (or localStorage) has chosen a climate */
  chosen: boolean
  selectorOpen: boolean
  setSelectorOpen: (o: boolean) => void
}
const ClimateCtx = createContext<Ctx>({
  climate: REFERENCE_CLIMATE, setClimate: () => {}, presets: CLIMATE_PRESETS, chosen: true, selectorOpen: false, setSelectorOpen: () => {},
})
const KEY = 'samen.climate'
const MMDD = /^\d\d-\d\d$/

/** Stored climate -> valid Climate; unknown preset ids (e.g. old 'nordelsass-7b') map to the reference. */
function restore(raw: string): Climate {
  const c = JSON.parse(raw) as Climate
  if (c?.id === 'custom' && MMDD.test(c.lastFrost) && MMDD.test(c.firstFrost)) return c
  return CLIMATE_PRESETS.find((p) => p.id === c?.id) ?? REFERENCE_CLIMATE
}

export function ClimateProvider({ children }: { children: React.ReactNode }) {
  const [climate, setState] = useState<Climate>(REFERENCE_CLIMATE)
  const [chosen, setChosen] = useState(true) // true during SSR/first paint: no banner flash
  const [selectorOpen, setSelectorOpen] = useState(false)
  useEffect(() => {
    let has = false
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        setState(restore(raw))
        has = true
      }
    } catch {}
    setChosen(has)
  }, [])
  const setClimate = useCallback((c: Climate) => {
    setState(c)
    setChosen(true)
    try {
      localStorage.setItem(KEY, JSON.stringify(c))
    } catch {}
  }, [])
  return <ClimateCtx.Provider value={{ climate, setClimate, presets: CLIMATE_PRESETS, chosen, selectorOpen, setSelectorOpen }}>{children}</ClimateCtx.Provider>
}

export const useClimate = () => useContext(ClimateCtx)
