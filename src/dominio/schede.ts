import dati from '../dati/catalogo.json'
import { notifica, nuovoId } from './notifiche'
import { ErrorePermesso, persona, richiediRuolo } from './permessi'
import type { Scheda, StatoApp } from './tipi'

export type Zona = 'gambe' | 'glutei' | 'addome' | 'parte alta' | 'salti' | 'mobilità'
export interface Esercizio {
  id: string; idOrigine: string; nome: string; zona: Zona; attrezzatura: string[]; muscoli: string[]; passaggi: string[]; accorgimenti: string[]
  /** Solo per immagini di cui si possiede una licenza: prende il posto della figura disegnata. */
  immagine?: { file: string; attribuzione: string }
}

export const CATALOGO = dati as Esercizio[]
const PER_ID = new Map(CATALOGO.map(e => [e.id, e]))
export const esercizio = (id: string): Esercizio => PER_ID.get(id)!

export function salvaScheda(s: StatoApp, daId: string, x: Omit<Scheda, 'id' | 'fatti' | 'autoreId'> & { id?: string }): StatoApp {
  richiediRuolo(s, daId, 'preparatore')
  const nome = x.nome.trim()
  if (!nome) throw new Error('Dai un nome alla scheda')
  if (!x.voci.length) throw new Error('Aggiungi almeno un esercizio')
  if (x.voci.some(v => !PER_ID.has(v.esercizioId))) throw new Error('Esercizio non trovato')
  if (x.voci.some(v => !(v.serie > 0) || !(v.quantita > 0) || !(v.recuperoSec >= 0))) throw new Error('Controlla serie, quantità e recupero')
  if (!x.assegnataA.length || x.assegnataA.some(id => persona(s, id).area !== 'spogliatoio')) throw new Error('Scegli almeno un giocatore')

  const prima = s.schede.find(y => y.id === x.id)
  const [id, conId] = prima ? [prima.id, s] : nuovoId(s, 'scheda')
  const rimasti = new Set(x.voci.map(v => v.esercizioId))
  const fatti = Object.fromEntries(Object.entries(prima?.fatti ?? {}).filter(([p]) => x.assegnataA.includes(p)).map(([p, e]) => [p, e.filter(y => rimasti.has(y))]))
  const scheda: Scheda = { id, nome, tipo: x.tipo, autoreId: prima?.autoreId ?? daId, assegnataA: x.assegnataA, voci: x.voci.map(v => ({ ...v, nota: v.nota.trim() })), fatti }
  const schede = prima ? s.schede.map(y => y.id === id ? scheda : y) : [...s.schede, scheda]
  return notifica({ ...conId, schede }, x.assegnataA, `${prima ? 'Scheda aggiornata' : 'Nuova scheda'}: ${nome}`, `/schede/${id}`)
}

export function avanzamento(x: Scheda, giocatoreId: string): { fatti: number; totale: number } {
  const fatti = new Set(x.fatti[giocatoreId] ?? [])
  return { fatti: x.voci.filter(v => fatti.has(v.esercizioId)).length, totale: x.voci.length }
}

export function segnaEsercizio(s: StatoApp, giocatoreId: string, schedaId: string, esercizioId: string, fatto: boolean): StatoApp {
  const x = s.schede.find(y => y.id === schedaId)
  if (!x || !x.assegnataA.includes(giocatoreId)) throw new ErrorePermesso()
  const prima = x.fatti[giocatoreId] ?? []
  if (prima.includes(esercizioId) === fatto) return s
  const dopo: Scheda = { ...x, fatti: { ...x.fatti, [giocatoreId]: fatto ? [...prima, esercizioId] : prima.filter(e => e !== esercizioId) } }
  const n: StatoApp = { ...s, schede: s.schede.map(y => y.id === schedaId ? dopo : y) }
  const { fatti, totale } = avanzamento(dopo, giocatoreId)
  return fatto && fatti === totale ? notifica(n, [x.autoreId], `${persona(s, giocatoreId).cognome} ha completato la scheda ${x.nome}`, `/schede/${schedaId}`) : n
}
