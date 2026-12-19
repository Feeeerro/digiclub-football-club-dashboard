import { membri } from './gruppi'
import { notifica, nuovoId } from './notifiche'
import { dopoMinuti } from './orologio'
import { ErrorePermesso, persona, puoScrivereA } from './permessi'
import type { Comunicazione, Destinazione, StatoApp } from './tipi'
import type { Vista } from './vista'

export interface NuovaComunicazione { destinazione: Destinazione; oggetto: string; testo: string; importante: boolean }

function trova(s: StatoApp, id: string): Comunicazione {
  const c = s.comunicazioni.find(x => x.id === id)
  if (!c) throw new Error('Comunicazione non trovata')
  return c
}
const aggiorna = (s: StatoApp, id: string, f: (c: Comunicazione) => Comunicazione): StatoApp =>
  ({ ...s, comunicazioni: s.comunicazioni.map(c => c.id === id ? f(c) : c) })

export const mancanti = (c: Comunicazione): string[] => c.destinatari.filter(id => !c.letture[id])
export const daLeggere = (v: Vista): Comunicazione[] => v.comunicazioni.filter(c => c.destinatari.includes(v.io.id) && !c.letture[v.io.id])
export const inEvidenza = (v: Vista): Comunicazione[] => daLeggere(v).filter(c => c.importante)

export function inviaComunicazione(s: StatoApp, daId: string, d: NuovaComunicazione): StatoApp {
  if (!puoScrivereA(s, daId, d.destinazione)) throw new ErrorePermesso('Il tuo ruolo non può scrivere a questo destinatario')
  const oggetto = d.oggetto.trim(), testo = d.testo.trim()
  if (!oggetto || !testo) throw new Error('Scrivi oggetto e testo')

  // Un secondo tocco su "Invia" non deve creare un doppione.
  const appena = dopoMinuti(s.ora, -2)
  const doppia = s.comunicazioni.some(c => c.mittenteId === daId && c.inviata >= appena && c.oggetto === oggetto && c.testo === testo && c.importante === d.importante
    && JSON.stringify(c.destinazione) === JSON.stringify(d.destinazione))
  if (doppia) return s

  const gruppo = d.destinazione.tipo === 'gruppo' ? d.destinazione.gruppo : undefined
  const destinatari = (d.destinazione.tipo === 'gruppo' ? membri(s.persone, d.destinazione.gruppo) : [d.destinazione.id]).filter(id => id !== daId)
  const tm = s.persone.filter(p => p.ruolo === 'tm' && p.id !== daId).map(p => p.id)
  const [id, conId] = nuovoId(s, 'c')
  const nuova: Comunicazione = {
    id, mittenteId: daId, destinazione: d.destinazione, oggetto, testo, importante: d.importante, inviata: s.ora,
    destinatari, copiaA: gruppo === 'squadra' || gruppo === 'portieri' ? tm : [], letture: {}, risposte: [],
  }
  return notifica({ ...conId, comunicazioni: [nuova, ...s.comunicazioni] }, destinatari, d.importante ? `Importante: ${oggetto}` : oggetto, `/comunicazioni/${id}`)
}

/** Aprire basta a leggere una comunicazione normale. Per una importante serve "Ho letto". */
export function apri(s: StatoApp, perId: string, comId: string): StatoApp {
  const c = trova(s, comId)
  return c.importante || !c.destinatari.includes(perId) || c.letture[perId] ? s : confermaLettura(s, perId, comId)
}

export function confermaLettura(s: StatoApp, perId: string, comId: string): StatoApp {
  const c = trova(s, comId)
  if (!c.destinatari.includes(perId)) throw new ErrorePermesso()
  return c.letture[perId] ? s : aggiorna(s, comId, x => ({ ...x, letture: { ...x.letture, [perId]: s.ora } }))
}

export function sollecita(s: StatoApp, daId: string, comId: string): StatoApp {
  const c = trova(s, comId)
  if (c.mittenteId !== daId) throw new ErrorePermesso()
  const chi = mancanti(c)
  if (!chi.length || (c.sollecitata && c.sollecitata >= dopoMinuti(s.ora, -2))) return s
  return notifica(aggiorna(s, comId, x => ({ ...x, sollecitata: s.ora })), chi, `Da leggere: ${c.oggetto}`, `/comunicazioni/${comId}`)
}

export function rispondi(s: StatoApp, daId: string, comId: string, testo: string, filoDi = daId): StatoApp {
  const c = trova(s, comId), mittente = c.mittenteId === daId
  if (!mittente && (!c.destinatari.includes(daId) || filoDi !== daId)) throw new ErrorePermesso()
  if (!c.destinatari.includes(filoDi)) throw new Error('Scegli a chi rispondere')
  if (!testo.trim()) throw new Error('Scrivi una risposta')
  const [id, conId] = nuovoId(s, 'r')
  const con = aggiorna(conId, comId, x => ({ ...x, risposte: [...x.risposte, { id, autoreId: daId, filoDi, testo: testo.trim(), inviata: s.ora }] }))
  return notifica(con, [mittente ? filoDi : c.mittenteId], `${persona(s, daId).cognome} ha risposto: ${c.oggetto}`, `/comunicazioni/${comId}`)
}

export function scriviMessaggio(s: StatoApp, daId: string, testo: string, rispostaA?: string): StatoApp {
  const io = persona(s, daId)
  if (!testo.trim()) throw new Error('Scrivi un messaggio')
  if (rispostaA && !s.messaggi.some(m => m.id === rispostaA && m.area === io.area)) throw new ErrorePermesso()
  const [id, conId] = nuovoId(s, 'm')
  const colleghi = s.persone.filter(p => p.area === io.area && p.id !== daId).map(p => p.id)
  return notifica({ ...conId, messaggi: [...s.messaggi, { id, area: io.area, autoreId: daId, testo: testo.trim(), inviata: s.ora, rispostaA }] },
    colleghi, `${io.cognome} ha scritto nello spazio interno`, '/spazio')
}
