import { finita, partecipa } from './allenamenti'
import { notifica, nuovoId } from './notifiche'
import { dopoMinuti } from './orologio'
import { persona, richiediRuolo } from './permessi'
import type { Blocco, Persona, Reparto, Seduta, StatoApp } from './tipi'

/** Le esercitazioni tra cui si sceglie. L'ordine è quello dell'elenco sullo schermo. */
export const ATTIVITA: Record<string, string> = {
  riscaldamento: 'Riscaldamento', 'riscaldamento-tecnico': 'Riscaldamento tecnico', tattica: 'Esercitazione tattica', cross: 'Cross e conclusioni',
  attacco: 'Esercitazione attacco', difesa: 'Esercitazione difesa', centrocampo: 'Esercitazione centrocampo', possessi: 'Possessi', costruzioni: 'Costruzioni',
  'lavoro-atletico': 'Lavoro atletico', 'lavoro-forza': 'Lavoro forza', test: 'Test', 'palle-inattive': 'Palle inattive', partitella: 'Partitella',
  'tutto-campo': 'Partita tutto campo', 'a-tema': 'Partite a tema', torneino: 'Torneino', defaticamento: 'Defaticamento',
}
export const ATTIVITA_PORTIERI: Record<string, string> = {
  riscaldamento: 'Riscaldamento', presa: 'Tecnica di presa', 'uscite-alte': 'Uscite alte', 'uscite-basse': 'Uscite basse', tiri: 'Tiri da fuori', 'uno-contro-uno': 'Uno contro uno',
  piedi: 'Gioco con i piedi', rinvii: 'Rinvii e rilanci', rigori: 'Rigori', reattivita: 'Reattività', defaticamento: 'Defaticamento',
}
export type Parte = 'squadra' | 'portieri'
export const attivitaDi = (parte: Parte) => parte === 'squadra' ? ATTIVITA : ATTIVITA_PORTIERI
export const programmaDi = (x: Seduta, parte: Parte): Blocco[] => parte === 'squadra' ? x.programma : x.programmaPortieri

const CHI = { squadra: ['allenatore', 'vice', 'preparatore'], portieri: ['all-portieri'] } as const

export const puoProgrammare = (p: Persona, parte: Parte): boolean => (CHI[parte] as readonly string[]).includes(p.ruolo)
export const programmabile = (x: Seduta, ora: string): boolean => x.tipo === 'allenamento' && !x.annullata && !finita(x, ora)

export const puoFareSquadre = (p: Persona): boolean => p.ruolo === 'allenatore' || p.ruolo === 'vice'
export const nomeSquadra = (i: number) => `Squadra ${'ABCD'[i]}`

/** Chi può stare in una squadra: partecipa alla seduta e non è fermo. */
export const convocabili = (s: Pick<StatoApp, 'persone' | 'statiFisici'>, x: Seduta): Persona[] =>
  s.persone.filter(p => p.area === 'spogliatoio' && partecipa(p, x) && s.statiFisici.find(f => f.giocatoreId === p.id)?.stato !== 'fermo')

const REPARTI: Reparto[] = ['portieri', 'difensori', 'centrocampisti', 'attaccanti']

/** Un giocatore a testa, reparto dopo reparto: le squadre restano pari per numero e per ruolo. */
export function dividiSquadre(giocatori: Persona[], quante: number): string[][] {
  const ordinati = [...giocatori].sort((a, b) => REPARTI.indexOf(a.reparto!) - REPARTI.indexOf(b.reparto!))
  return Array.from({ length: quante }, (_, i) => ordinati.filter((_, n) => n % quante === i).map(p => p.id))
}

function controllaSquadre(s: StatoApp, x: Seduta, squadre: string[][]) {
  if (!squadre.length) return
  if (squadre.length < 2 || squadre.length > 4) throw new Error('Servono da due a quattro squadre')
  if (squadre.some(q => !q.length)) throw new Error('Ogni squadra ha bisogno di almeno un giocatore')
  const tutti = squadre.flat(), ammessi = new Set(convocabili(s, x).map(p => p.id)), fuori = tutti.find(id => !ammessi.has(id))
  if (new Set(tutti).size !== tutti.length) throw new Error('Un giocatore può stare in una sola squadra')
  if (fuori) throw new Error(`${persona(s, fuori).cognome} non è disponibile per questo allenamento`)
}

/** L'ora di inizio di ogni blocco, uno dopo l'altro. */
export function orari(inizio: string, blocchi: { durataMin: number }[]): string[] {
  let minuti = 0
  return blocchi.map(b => { const ora = dopoMinuti(inizio, minuti).slice(11); minuti += b.durataMin || 0; return ora })
}

export type NuovoBlocco = Omit<Blocco, 'id' | 'autoreId'> & { id?: string }

/** Sostituisce il programma con l'elenco ricevuto. I blocchi già presenti conservano id e autore. */
export function salvaProgramma(s: StatoApp, daId: string, sedutaId: string, parte: Parte, blocchi: NuovoBlocco[]): StatoApp {
  const io = richiediRuolo(s, daId, ...CHI[parte]), x = s.sedute.find(y => y.id === sedutaId)
  if (!x || x.tipo !== 'allenamento') throw new Error('Solo gli allenamenti hanno un programma')
  if (x.annullata) throw new Error('Questo allenamento è stato annullato')
  if (finita(x, s.ora)) throw new Error('Questo allenamento è già finito')
  if (blocchi.some(b => !Object.hasOwn(attivitaDi(parte), b.attivita))) throw new Error('Esercitazione non trovata')
  if (blocchi.some(b => !Number.isInteger(b.durataMin) || b.durataMin < 1 || b.durataMin > 240)) throw new Error('Controlla la durata: da 1 a 240 minuti')

  const prima = new Map(programmaDi(x, parte).map(b => [b.id, b]))
  let n = s
  const programma = blocchi.map((b): Blocco => {
    const gia = b.id ? prima.get(b.id) : undefined
    let id = gia?.id
    if (!id) [id, n] = nuovoId(n, 'b')
    // Le squadre le decidono gli allenatori: per gli altri restano quelle di prima.
    const squadre = parte === 'squadra' && puoFareSquadre(io) ? b.squadre : gia?.squadre ?? []
    if (JSON.stringify(squadre) !== JSON.stringify(gia?.squadre ?? [])) controllaSquadre(s, x, squadre)
    return { id, attivita: b.attivita, durataMin: b.durataMin, nota: b.nota.trim(), autoreId: gia?.autoreId ?? daId, squadre }
  })
  if (JSON.stringify(programma) === JSON.stringify(programmaDi(x, parte))) return s

  const aggiornata: Seduta = { ...x, [parte === 'squadra' ? 'programma' : 'programmaPortieri']: programma }
  // Chi guida l'allenamento deve sapere che cosa hanno aggiunto gli altri.
  const avvisati = s.persone.filter(p => p.id !== io.id && (p.ruolo === 'allenatore' || p.ruolo === 'vice' || (partecipa(p, x) && (parte === 'squadra' || p.reparto === 'portieri')))).map(p => p.id)
  return notifica({ ...n, sedute: s.sedute.map(y => y.id === sedutaId ? aggiornata : y) }, avvisati, `${parte === 'squadra' ? 'Programma' : 'Programma dei portieri'} aggiornato: ${x.titolo}`, `/allenamenti/${sedutaId}`)
}
