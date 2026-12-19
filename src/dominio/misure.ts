import { finita } from './allenamenti'
import { nuovoId } from './notifiche'
import { dopoGiorni } from './orologio'
import { richiediRuolo } from './permessi'
import type { Disponibilita, Reparto, Seduta, StatoApp, TestAtletico } from './tipi'
import type { Vista } from './vista'

/** Allenamenti e partite di squadra già svolti, dal più vecchio. */
export const ultimeSedute = (v: Vista, quante = Infinity): Seduta[] => {
  const svolte = v.sedute.filter(x => x.tipo !== 'impegno' && x.partecipanti === 'squadra' && !x.annullata && finita(x, v.ora))
  return quante === Infinity ? svolte : svolte.slice(-quante)
}

export function faticaMedia(v: Vista, sedutaId: string): number | undefined {
  const r = v.questionari.filter(q => q.sedutaId === sedutaId)
  return r.length ? r.reduce((t, q) => t + q.fatica, 0) / r.length : undefined
}

export function carico(v: Vista, giocatoreId: string): { data: string; valore: number }[] {
  const minuti = new Map(v.sedute.map(x => [x.id, x]))
  return v.questionari.filter(q => q.giocatoreId === giocatoreId && minuti.has(q.sedutaId))
    .map(q => { const x = minuti.get(q.sedutaId)!; return { data: x.inizio.slice(0, 10), valore: q.fatica * x.durataMin } })
    .sort((a, b) => a.data.localeCompare(b.data))
}

export function presenze(v: Vista, giocatoreId: string): { presenti: number; totale: number } {
  const allenamenti = new Set(ultimeSedute(v).filter(x => x.tipo === 'allenamento').map(x => x.id))
  return { presenti: v.gps.filter(g => g.giocatoreId === giocatoreId && allenamenti.has(g.sedutaId)).length, totale: allenamenti.size }
}

export function perReparto(v: Vista): Record<Reparto, Record<Disponibilita, number>> {
  const zero = () => ({ disponibile: 0, 'a-rischio': 0, fermo: 0 })
  const r = { portieri: zero(), difensori: zero(), centrocampisti: zero(), attaccanti: zero() }
  for (const x of v.statiFisici) { const p = v.persone.find(y => y.id === x.giocatoreId); if (p?.reparto) r[p.reparto][x.stato]++ }
  return r
}

export function caricoSettimana(v: Vista, giocatoreId: string): number {
  const da = dopoGiorni(v.ora, -6)
  return carico(v, giocatoreId).filter(x => x.data >= da).reduce((t, x) => t + x.valore, 0)
}

export type Prova = TestAtletico['prova']
export const PROVE: Record<Prova, { nome: string; unita: string; decimali: number; menoEMeglio?: boolean }> = {
  salto: { nome: 'Salto', unita: 'cm', decimali: 1 },
  sprint30: { nome: 'Sprint 30 metri', unita: 'secondi', decimali: 2, menoEMeglio: true },
  resistenza: { nome: 'Resistenza', unita: 'metri', decimali: 0 },
}

export const storicoTest = (v: Vista, giocatoreId: string, prova: Prova) => v.test.filter(t => t.giocatoreId === giocatoreId && t.prova === prova).sort((a, b) => a.data.localeCompare(b.data))

/** Ultimo risultato rispetto al precedente. Nello sprint un tempo più basso è un miglioramento. */
export function confrontoTest(v: Vista, giocatoreId: string, prova: Prova): { ultimo: number; differenza?: number; esito?: 'meglio' | 'peggio' | 'uguale' } | undefined {
  const t = storicoTest(v, giocatoreId, prova), ultimo = t.at(-1), prima = t.at(-2)
  if (!ultimo) return undefined
  if (!prima) return { ultimo: ultimo.valore }
  const differenza = Math.round((ultimo.valore - prima.valore) * 100) / 100
  return { ultimo: ultimo.valore, differenza, esito: differenza === 0 ? 'uguale' : differenza < 0 === !!PROVE[prova].menoEMeglio ? 'meglio' : 'peggio' }
}

export function aggiungiTest(s: StatoApp, daId: string, d: Omit<TestAtletico, 'id'>): StatoApp {
  richiediRuolo(s, daId, 'preparatore')
  if (!(d.valore > 0) || !Number.isFinite(d.valore)) throw new Error('Scrivi un risultato maggiore di zero')
  if (!d.data || d.data > s.ora.slice(0, 10)) throw new Error('La data non può essere nel futuro')
  const [id, conId] = nuovoId(s, 't')
  return { ...conId, test: [...s.test, { id, ...d }] }
}
