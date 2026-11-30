'use client'
// Global climate selection (persisted in localStorage). Consumers: useClimate().
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { CLIMATE_PRESETS, REFERENCE_CLIMATE, type Climate } from '@/lib/climate'

type Ctx = {
  climate: Climate
  setClimate: (c: Climate) => void
  presets: Climate[]
  /** true once the user (or localStorage) has chosen a climate */
  chosen: boolean
  selectorOpen: boolean
  setSelectorOpen: (o: boolean) => void
  /** unheated greenhouse / polytunnel available (also merged into climate.greenhouse) */
  greenhouse: boolean
  setGreenhouse: (g: boolean) => void
}
const ClimateCtx = createContext<Ctx>({
  climate: REFERENCE_CLIMATE, setClimate: () => {}, presets: CLIMATE_PRESETS, chosen: true, selectorOpen: false, setSelectorOpen: () => {},
  greenhouse: false, setGreenhouse: () => {},
})
const KEY = 'samen.climate'
const GH_KEY = 'samen.greenhouse'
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
  const [greenhouse, setGh] = useState(false)
  useEffect(() => {
    let has = false
    try {
      setGh(localStorage.getItem(GH_KEY) === '1')
      const raw = localStorage.getItem(KEY)
      if (raw) {
        setState(restore(raw))
        has = true
      }
    } catch {}
    setChosen(has)
  }, [])
  const setGreenhouse = useCallback((g: boolean) => {
    setGh(g)
    try {
      localStorage.setItem(GH_KEY, g ? '1' : '0')
    } catch {}
  }, [])
  const setClimate = useCallback((c: Climate) => {
    const { greenhouse: _g, ...rest } = c
    c = rest
    setChosen(true)
    try {
      localStorage.setItem(KEY, JSON.stringify(c))
    } catch {}
  }, [])
  const merged = useMemo(() => (greenhouse ? { ...climate, greenhouse: true } : climate), [climate, greenhouse])
  return (
    <ClimateCtx.Provider value={{ climate: merged, setClimate, presets: CLIMATE_PRESETS, chosen, selectorOpen, setSelectorOpen, greenhouse, setGreenhouse }}>
      {children}
    </ClimateCtx.Provider>
  )
}

export const useClimate = () => useContext(ClimateCtx)
