'use client'
// Global climate selection (persisted in localStorage). Consumers: useClimate().
import { createContext, useContext, useEffect, useState } from 'react'
import { CLIMATE_PRESETS, REFERENCE_CLIMATE, type Climate } from '@/lib/climate'

type Ctx = { climate: Climate; setClimate: (c: Climate) => void; presets: Climate[] }
const ClimateCtx = createContext<Ctx>({ climate: REFERENCE_CLIMATE, setClimate: () => {}, presets: CLIMATE_PRESETS })
const KEY = 'samen.climate'

export function ClimateProvider({ children }: { children: React.ReactNode }) {
  const [climate, setState] = useState<Climate>(REFERENCE_CLIMATE)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setState(JSON.parse(raw) as Climate)
    } catch {}
  }, [])
  const setClimate = (c: Climate) => {
    setState(c)
    try {
      localStorage.setItem(KEY, JSON.stringify(c))
    } catch {}
  }
  return <ClimateCtx.Provider value={{ climate, setClimate, presets: CLIMATE_PRESETS }}>{children}</ClimateCtx.Provider>
}

export const useClimate = () => useContext(ClimateCtx)
