import { membri } from './gruppi'
import { notifica, nuovoId } from './notifiche'
import { ErrorePermesso, persona } from './permessi'
import type { Analisi, Gruppo, StatoApp } from './tipi'

export function gruppiAnalisi(daId: string, s: Pick<StatoApp, 'persone'>): Gruppo[] {
  switch (persona(s, daId).ruolo) {
    case 'analyst': return ['squadra', 'portieri', 'staff-tecnico']
    case 'all-portieri': return ['portieri', 'staff-tecnico']
    default: return []
  }
}

export function salvaAnalisi(s: StatoApp, daId: string, d: Omit<Analisi, 'id' | 'autoreId'>): StatoApp {
  if (!gruppiAnalisi(daId, s).includes(d.condivisaCon)) throw new ErrorePermesso()
  const titolo = d.titolo.trim(), momenti = d.momenti.map(m => ({ minuto: m.minuto.trim(), testo: m.testo.trim() })).filter(m => m.testo)
  if (!titolo) throw new Error('Scrivi un titolo')
  if (!momenti.length) throw new Error('Scrivi almeno un’osservazione')
  const [id, conId] = nuovoId(s, 'an')
  return notifica({ ...conId, analisi: [...s.analisi, { ...d, id, autoreId: daId, titolo, momenti }] }, membri(s.persone, d.condivisaCon).filter(p => p !== daId), `Nuova analisi: ${titolo}`, `/analisi/${id}`)
}
