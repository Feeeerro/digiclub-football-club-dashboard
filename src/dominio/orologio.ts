import type { StatoApp } from './tipi'

export const VERSIONE = 2
export const ORA_INIZIALE = '2026-12-17T15:40'

const inMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), +(iso.slice(11, 13) || 0), +(iso.slice(14, 16) || 0))

export const DATA = /^\d{4}-\d\d-\d\d$/, DATA_E_ORA = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/

/** Le date della demo sono ore locali senza fuso: i calcoli passano da UTC solo per non dipendere dal fuso di chi guarda. */
export const dopoMinuti = (iso: string, minuti: number) => new Date(inMs(iso) + minuti * 60_000).toISOString().slice(0, 16)
export const dopoGiorni = (giorno: string, giorni: number) => dopoMinuti(giorno.slice(0, 10) + 'T00:00', giorni * 1440).slice(0, 10)
export const giornoSettimana = (iso: string) => new Date(inMs(iso)).getUTCDay()
export const giorniTra = (da: string, a: string) => Math.round((inMs(a.slice(0, 10)) - inMs(da.slice(0, 10))) / 86_400_000)

export const avanza = (s: StatoApp): StatoApp => ({ ...s, ora: dopoMinuti(s.ora, 1) })
