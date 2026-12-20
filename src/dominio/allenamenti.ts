import { segnalaFastidio } from './medica'
import { notifica, nuovoId } from './notifiche'
import { DATA_E_ORA, dopoMinuti, giornoSettimana } from './orologio'
import { ErrorePermesso, persona } from './permessi'
import type { DatiFastidio, Persona, Seduta, StatoApp } from './tipi'

export const partecipa = (p: Persona, x: Pick<Seduta, 'partecipanti'>): boolean =>
  Array.isArray(x.partecipanti) ? x.partecipanti.includes(p.id) : x.partecipanti === 'squadra' ? p.area === 'spogliatoio' : p.reparto === 'portieri'

const partecipanti = (s: StatoApp, x: Seduta) => s.persone.filter(p => partecipa(p, x)).map(p => p.id)
export const finita = (x: Seduta, ora: string) => dopoMinuti(x.inizio, x.durataMin) <= ora

/** Allenamenti, partite ed eventi li fissano solo loro. Il programma di un allenamento segue altre regole. */
export const puoGestireSedute = (p: Persona): boolean => ['allenatore', 'vice', 'tm'].includes(p.ruolo)

export type DatiSeduta = Omit<Seduta, 'id' | 'programma' | 'programmaPortieri' | 'annullata'>

/** Il programma non passa da qui: chi fissa una seduta non può cambiarlo. */
function conSeduta(s: StatoApp, x: DatiSeduta & { id?: string }): [Seduta, StatoApp] {
  const prima = s.sedute.find(y => y.id === x.id), titolo = x.titolo.trim()
  if (!titolo || !DATA_E_ORA.test(x.inizio) || !(x.durataMin > 0)) throw new Error('Completa titolo, data, ora e durata')
  if (x.inizio !== prima?.inizio && x.inizio <= s.ora) throw new Error('Scegli un orario futuro')
  const [id, conId] = prima ? [prima.id, s] : nuovoId(s, 'seduta')
  const seduta: Seduta = { ...x, id, titolo, note: x.note.trim(), programma: prima?.programma ?? [], programmaPortieri: prima?.programmaPortieri ?? [], annullata: prima?.annullata }
  return [seduta, { ...conId, sedute: [...s.sedute.filter(y => y.id !== id), seduta].sort((a, b) => a.inizio.localeCompare(b.inizio)) }]
}

export function salvaSeduta(s: StatoApp, daId: string, x: DatiSeduta & { id?: string }): StatoApp {
  if (!puoGestireSedute(persona(s, daId))) throw new ErrorePermesso()
  const [seduta, n] = conSeduta(s, x)
  return notifica(n, partecipanti(s, seduta), `${s.sedute.some(y => y.id === x.id) ? 'Modificato' : 'Nuovo'}: ${seduta.titolo}`, `/allenamenti/${seduta.id}`)
}

const GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']
const dataCorta = (iso: string) => `${+iso.slice(8, 10)}/${+iso.slice(5, 7)}`

/** Tutti o nessuno: un giorno sbagliato non lascia la settimana a metà. Ogni giocatore riceve un solo avviso. */
export function salvaSettimana(s: StatoApp, daId: string, elenco: DatiSeduta[]): StatoApp {
  if (!puoGestireSedute(persona(s, daId))) throw new ErrorePermesso()
  if (!elenco.length) throw new Error('Aggiungi almeno un allenamento')
  let n = s
  const create = elenco.map(x => {
    try {
      const [seduta, dopo] = conSeduta(n, x)
      n = dopo
      return seduta
    } catch (e) {
      const giorno = DATA_E_ORA.test(x.inizio) ? `${GIORNI[giornoSettimana(x.inizio)]} ${+x.inizio.slice(8, 10)}: ` : ''
      throw new Error(giorno + (e as Error).message)
    }
  })
  const giorni = create.map(x => x.inizio).sort(), da = giorni[0], a = giorni.at(-1)!, link = `/allenamenti?dal=${da.slice(0, 10)}`
  const quanti = new Map<number, string[]>()
  for (const p of s.persone) { const k = create.filter(x => partecipa(p, x)).length; if (k) quanti.set(k, [...quanti.get(k) ?? [], p.id]) }
  for (const [k, chi] of quanti) n = notifica(n, chi, k === 1 && create.length === 1 ? `Nuovo allenamento il ${dataCorta(da)}` : `${k} ${k === 1 ? 'nuovo allenamento' : 'nuovi allenamenti'} dal ${dataCorta(da)} al ${dataCorta(a)}`, link)
  return n
}

export function annullaSeduta(s: StatoApp, daId: string, sedutaId: string): StatoApp {
  const x = s.sedute.find(y => y.id === sedutaId)
  if (!x || !puoGestireSedute(persona(s, daId))) throw new ErrorePermesso()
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
