import { segnalaFastidio } from './medica'
import { notifica, nuovoId } from './notifiche'
import { DATA_E_ORA, dopoMinuti } from './orologio'
import { ErrorePermesso, persona } from './permessi'
import type { DatiFastidio, Persona, Seduta, StatoApp } from './tipi'

export const partecipa = (p: Persona, x: Pick<Seduta, 'partecipanti'>): boolean =>
  Array.isArray(x.partecipanti) ? x.partecipanti.includes(p.id) : x.partecipanti === 'squadra' ? p.area === 'spogliatoio' : p.reparto === 'portieri'

const partecipanti = (s: StatoApp, x: Seduta) => s.persone.filter(p => partecipa(p, x)).map(p => p.id)
export const finita = (x: Seduta, ora: string) => dopoMinuti(x.inizio, x.durataMin) <= ora

export function puoGestireSeduta(p: Persona, x: Pick<Seduta, 'tipo' | 'partecipanti'>): boolean {
  switch (p.ruolo) {
    case 'allenatore': case 'vice': case 'preparatore': return true
    case 'all-portieri': return x.tipo === 'allenamento' && x.partecipanti === 'portieri'
    case 'tm': return x.tipo === 'impegno'
    default: return false
  }
}

export function salvaSeduta(s: StatoApp, daId: string, x: Omit<Seduta, 'id'> & { id?: string }): StatoApp {
  const io = persona(s, daId), prima = s.sedute.find(y => y.id === x.id)
  if (!puoGestireSeduta(io, x) || (prima && !puoGestireSeduta(io, prima))) throw new ErrorePermesso()
  const titolo = x.titolo.trim()
  if (!titolo || !DATA_E_ORA.test(x.inizio) || !(x.durataMin > 0)) throw new Error('Completa titolo, data, ora e durata')
  if (x.inizio !== prima?.inizio && x.inizio <= s.ora) throw new Error('Scegli un orario futuro')
  const [id, conId] = prima ? [prima.id, s] : nuovoId(s, 'seduta')
  const seduta: Seduta = { ...x, id, titolo }
  const sedute = [...s.sedute.filter(y => y.id !== id), seduta].sort((a, b) => a.inizio.localeCompare(b.inizio))
  return notifica({ ...conId, sedute }, partecipanti(s, seduta), `${prima ? 'Modificato' : 'Nuovo'}: ${titolo}`, `/allenamenti/${id}`)
}

export function annullaSeduta(s: StatoApp, daId: string, sedutaId: string): StatoApp {
  const x = s.sedute.find(y => y.id === sedutaId)
  if (!x || !puoGestireSeduta(persona(s, daId), x)) throw new ErrorePermesso()
  if (x.annullata) return s
  return notifica({ ...s, sedute: s.sedute.map(y => y.id === sedutaId ? { ...y, annullata: true } : y) }, partecipanti(s, x), `Annullato: ${x.titolo}`, `/allenamenti/${sedutaId}`)
}

export function questionarioDaFare(s: StatoApp, giocatoreId: string): Seduta | undefined {
  const io = persona(s, giocatoreId)
  if (io.area !== 'spogliatoio' || s.statiFisici.find(x => x.giocatoreId === giocatoreId)?.stato === 'fermo') return undefined
  const ultima = s.sedute.filter(x => x.tipo !== 'impegno' && !x.annullata && partecipa(io, x) && finita(x, s.ora)).at(-1)
  return ultima && !s.questionari.some(q => q.sedutaId === ultima.id && q.giocatoreId === giocatoreId) ? ultima : undefined
}

export function compilaQuestionario(s: StatoApp, giocatoreId: string, d: { sedutaId: string; fatica: number; fastidio?: DatiFastidio }): StatoApp {
  const io = persona(s, giocatoreId), x = s.sedute.find(y => y.id === d.sedutaId)
  if (!x || io.area !== 'spogliatoio' || !partecipa(io, x)) throw new ErrorePermesso()
  if (!finita(x, s.ora)) throw new Error('Potrai rispondere a fine allenamento')
  if (!Number.isInteger(d.fatica) || d.fatica < 1 || d.fatica > 10) throw new Error('Scegli un valore da 1 a 10')
  if (s.questionari.some(q => q.sedutaId === d.sedutaId && q.giocatoreId === giocatoreId)) return s
  const [id, conId] = nuovoId(s, 'q')
  const n: StatoApp = { ...conId, questionari: [...s.questionari, { id, sedutaId: d.sedutaId, giocatoreId, fatica: d.fatica, compilato: s.ora }] }
  return d.fastidio ? segnalaFastidio(n, giocatoreId, d.fastidio) : n
}
