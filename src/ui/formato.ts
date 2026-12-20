import { giorniTra } from '../dominio/orologio'
import type { Gruppo, Reparto, RuoloId } from '../dominio/tipi'

const data = (iso: string) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)))
const formato = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('it-IT', { ...o, timeZone: 'UTC' }); return (iso: string) => f.format(data(iso)) }

export const dataLunga = formato({ weekday: 'long', day: 'numeric', month: 'long' })
export const dataBreve = formato({ day: 'numeric', month: 'short' })
export const giorno = formato({ weekday: 'short' })
export const giornoIntero = formato({ weekday: 'long' })
export const oraBreve = (iso: string) => iso.slice(11, 16)

/** "oggi alle 17:00", "domani alle 10:00", "domenica 20 dicembre alle 14:30" */
export function quando(iso: string, ora: string): string {
  const d = giorniTra(ora, iso), g = d === 0 ? 'oggi' : d === 1 ? 'domani' : d === -1 ? 'ieri' : dataLunga(iso)
  return iso.length > 10 ? `${g} alle ${oraBreve(iso)}` : g
}
export const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const numero = (n: number, decimali = 0) => n.toLocaleString('it-IT', { minimumFractionDigits: decimali, maximumFractionDigits: decimali })

/** I nomi della rosa sono di persone reali: deve essere chiaro che cosa è inventato. */
export const AVVISO_DEMO = 'Demo: infortuni, dati e messaggi inventati'
export const NOME_RUOLO: Record<RuoloId, string> = {
  ds: 'Direttore sportivo', tm: 'Team manager', allenatore: 'Allenatore', vice: 'Allenatore in seconda', 'all-portieri': 'Allenatore dei portieri',
  preparatore: 'Preparatore atletico', analyst: 'Match analyst', fisio: 'Fisioterapista', giocatore: 'Giocatore',
}
export const NOME_GRUPPO: Record<Gruppo, string> = { squadra: 'Tutta la squadra', portieri: 'Portieri', 'staff-tecnico': 'Staff tecnico', 'area-medica': 'Area medica', dirigenza: 'Dirigenza', tutti: 'Tutto il club' }
export const NOME_REPARTO: Record<Reparto, string> = { portieri: 'Portieri', difensori: 'Difensori', centrocampisti: 'Centrocampisti', attaccanti: 'Attaccanti' }
