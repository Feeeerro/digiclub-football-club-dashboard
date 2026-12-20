import { notifica, nuovoId } from './notifiche'
import { DATA, DATA_E_ORA, dopoMinuti } from './orologio'
import { persona, richiediRuolo } from './permessi'
import type { DatiFastidio, Disponibilita, Segnalazione, StatoApp, StatoFisico } from './tipi'

const conRuolo = (s: StatoApp, ...ruoli: string[]) => s.persone.filter(p => ruoli.includes(p.ruolo)).map(p => p.id)
const aggiornaStato = (s: StatoApp, id: string, f: (x: StatoFisico) => StatoFisico): StatoApp =>
  ({ ...s, statiFisici: s.statiFisici.map(x => x.giocatoreId === id ? f(x) : x) })

export const NOME_STATO: Record<Disponibilita, string> = { disponibile: 'Disponibile', 'a-rischio': 'A rischio', fermo: 'Fermo' }

export function segnalaFastidio(s: StatoApp, giocatoreId: string, d: DatiFastidio): StatoApp {
  const { cognome } = richiediRuolo(s, giocatoreId, 'giocatore')
  if (!d.zona) throw new Error('Indica dove senti fastidio')
  const fermo = s.statiFisici.find(x => x.giocatoreId === giocatoreId)?.stato === 'fermo'
  const [id, conId] = nuovoId(s, 's')
  let n: StatoApp = { ...conId, segnalazioni: [...s.segnalazioni, { ...d, nota: d.nota.trim(), id, giocatoreId, creata: s.ora, stato: 'aperta' }] }
  n = notifica(n, conRuolo(s, 'fisio'), `${cognome} ha segnalato un fastidio`, `/area-medica/${giocatoreId}`)
  if (fermo) return n
  // L'allenatore deve saperlo subito, anche prima della visita.
  n = aggiornaStato(n, giocatoreId, x => ({ ...x, stato: 'a-rischio', inAttesa: true }))
  return notifica(n, conRuolo(s, 'allenatore', 'vice', 'preparatore'), `${cognome} è a rischio, in attesa del fisioterapista`, `/squadra/${giocatoreId}`)
}

const quandoVisita = (s: StatoApp, iso: string) => {
  const [giorno, ora] = iso.split('T')
  return giorno === s.ora.slice(0, 10) ? `oggi alle ${ora}` : `il ${+giorno.slice(8)}/${+giorno.slice(5, 7)} alle ${ora}`
}

export function fissaVisita(s: StatoApp, fisioId: string, d: { giocatoreId: string; quando: string; motivo: string }): StatoApp {
  richiediRuolo(s, fisioId, 'fisio')
  if (!s.persone.some(p => p.id === d.giocatoreId && p.area === 'spogliatoio')) throw new Error('Scegli il giocatore')
  if (!DATA_E_ORA.test(d.quando)) throw new Error('Indica giorno e ora della visita')
  if (d.quando <= s.ora) throw new Error('Scegli un orario futuro')
  const motivo = d.motivo.trim(), gia = s.visite.find(x => x.giocatoreId === d.giocatoreId && x.quando === d.quando)
  // Un secondo tocco arriva con il motivo già svuotato: è la stessa visita.
  if (gia && (!motivo || motivo === gia.motivo)) return s
  if (gia) throw new Error('Il giocatore ha già una visita a quest’ora')
  const [id, conId] = nuovoId(s, 'v')
  return notifica({ ...conId, visite: [...s.visite, { id, ...d, motivo }] }, [d.giocatoreId], `Visita con il fisioterapista ${quandoVisita(s, d.quando)}`, '/area-medica')
}

export function annullaVisita(s: StatoApp, fisioId: string, id: string): StatoApp {
  richiediRuolo(s, fisioId, 'fisio')
  const x = s.visite.find(y => y.id === id)
  if (!x) return s
  return notifica({ ...s, visite: s.visite.filter(y => y.id !== id) }, [x.giocatoreId], `Annullata la visita di ${quandoVisita(s, x.quando).replace(/^il /, '')}`, '/area-medica')
}

export function aggiornaDisponibilita(s: StatoApp, fisioId: string, d: { giocatoreId: string; stato: Disponibilita; indicazione: string; rientro?: string }): StatoApp {
  richiediRuolo(s, fisioId, 'fisio')
  const rientro = d.stato === 'disponibile' ? undefined : d.rientro || undefined
  if (rientro ? !DATA.test(rientro) || rientro < s.ora.slice(0, 10) : d.stato === 'fermo') throw new Error('Indica la data di rientro, da oggi in avanti')
  const indicazione = d.indicazione.trim(), prima = s.statiFisici.find(x => x.giocatoreId === d.giocatoreId)
  const uguale = prima && !prima.inAttesa && prima.stato === d.stato && prima.indicazione === indicazione && prima.rientro === rientro
  if (uguale && !s.segnalazioni.some(x => x.giocatoreId === d.giocatoreId && x.stato === 'aperta')) return s
  const n: StatoApp = {
    ...aggiornaStato(s, d.giocatoreId, x => ({ ...x, stato: d.stato, indicazione, rientro, inAttesa: false })),
    segnalazioni: s.segnalazioni.map(x => x.giocatoreId === d.giocatoreId && x.stato === 'aperta' ? { ...x, stato: 'in-gestione' } : x),
  }
  const testo = `${persona(s, d.giocatoreId).cognome}: ${NOME_STATO[d.stato].toLowerCase()}${indicazione ? `. ${indicazione}` : ''}`
  return notifica(notifica(n, conRuolo(s, 'allenatore', 'vice', 'preparatore', 'ds', 'tm'), testo, `/squadra/${d.giocatoreId}`), [d.giocatoreId], `La tua disponibilità: ${NOME_STATO[d.stato].toLowerCase()}`, '/area-medica')
}

export function aggiungiNota(s: StatoApp, fisioId: string, d: { giocatoreId: string; tipo: 'terapia' | 'diario'; testo: string }): StatoApp {
  richiediRuolo(s, fisioId, 'fisio')
  if (!d.testo.trim()) throw new Error('Scrivi il testo')
  const [id, conId] = nuovoId(s, 'n')
  const n: StatoApp = { ...conId, noteMediche: [...s.noteMediche, { id, ...d, testo: d.testo.trim(), creata: s.ora }] }
  return d.tipo === 'terapia' ? notifica(n, [d.giocatoreId], 'Hai una nuova terapia', '/area-medica') : n
}

/** Lo staff legge "in attesa del fisioterapista": chiudere senza aggiornare lo lascerebbe lì per sempre. */
export const daAggiornarePrima = (x: Segnalazione, stato?: StatoFisico) => x.stato === 'aperta' && !!stato?.inAttesa

export function chiudiSegnalazione(s: StatoApp, fisioId: string, id: string): StatoApp {
  richiediRuolo(s, fisioId, 'fisio')
  const questa = s.segnalazioni.find(x => x.id === id)
  if (questa && daAggiornarePrima(questa, s.statiFisici.find(x => x.giocatoreId === questa.giocatoreId))) throw new Error('Prima aggiorna la disponibilità: lo staff aspetta di sapere come sta')
  return { ...s, segnalazioni: s.segnalazioni.map(x => x.id === id ? { ...x, stato: 'chiusa' } : x) }
}

/** Proposta per il modulo della visita: la prossima ora intera, almeno un'ora da adesso. */
export const orarioProposto = (ora: string) => dopoMinuti(ora, 60).slice(0, 13) + ':00' > dopoMinuti(ora, 60) ? dopoMinuti(ora, 60).slice(0, 13) + ':00' : dopoMinuti(ora, 120).slice(0, 13) + ':00'
