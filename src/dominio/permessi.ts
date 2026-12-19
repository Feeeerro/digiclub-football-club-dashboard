import { membri } from './gruppi'
import type { Destinazione, Gruppo, Persona, RuoloId, StatoApp } from './tipi'

export class ErrorePermesso extends Error {
  constructor(testo = 'Il tuo ruolo non può fare questa operazione') { super(testo); this.name = 'ErrorePermesso' }
}

export function persona(s: Pick<StatoApp, 'persone'>, id: string): Persona {
  const p = s.persone.find(x => x.id === id)
  if (!p) throw new Error(`Persona sconosciuta: ${id}`)
  return p
}

export function richiediRuolo(s: StatoApp, id: string, ...ruoli: RuoloId[]): Persona {
  const p = persona(s, id)
  if (!ruoli.includes(p.ruolo)) throw new ErrorePermesso()
  return p
}

const TUTTI_I_GRUPPI: Gruppo[] = ['squadra', 'portieri', 'staff-tecnico', 'area-medica', 'dirigenza', 'tutti']

export function gruppiPermessi(ruolo: RuoloId): Gruppo[] {
  switch (ruolo) {
    case 'ds': case 'tm': return TUTTI_I_GRUPPI
    case 'allenatore': case 'vice': case 'preparatore': case 'analyst': return ['squadra', 'portieri', 'staff-tecnico']
    case 'all-portieri': return ['portieri', 'staff-tecnico']
    case 'fisio': return ['squadra', 'staff-tecnico']
    case 'capitano': return ['squadra']
    case 'giocatore': return []
  }
}

export function personePermesse(s: Pick<StatoApp, 'persone'>, daId: string): string[] {
  const io = persona(s, daId)
  const puo = (p: Persona): boolean => {
    if (p.ruolo === 'ds') return io.area === 'dirigenza' || io.ruolo === 'allenatore'
    if (io.area === 'dirigenza') return true
    if (p.area !== 'spogliatoio') return true
    if (io.area === 'spogliatoio') return p.ruolo === 'capitano'
    return io.ruolo !== 'all-portieri' || p.reparto === 'portieri'
  }
  return s.persone.filter(p => p.id !== daId && puo(p)).map(p => p.id)
}

export const puoScrivereA = (s: StatoApp, daId: string, d: Destinazione): boolean =>
  d.tipo === 'gruppo' ? gruppiPermessi(persona(s, daId).ruolo).includes(d.gruppo) : personePermesse(s, daId).includes(d.id)

/** I giocatori di cui questa persona vede fatica, GPS, test atletici e schede. */
export function giocatoriVisibili(s: StatoApp, perId: string): string[] {
  const io = persona(s, perId)
  if (io.area === 'spogliatoio') return [io.id]
  return membri(s.persone, io.ruolo === 'all-portieri' ? 'portieri' : 'squadra')
}
