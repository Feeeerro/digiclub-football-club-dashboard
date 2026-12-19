import { inviaComunicazione } from './comunicazioni'
import { notifica } from './notifiche'
import { giornoSettimana } from './orologio'
import { persona, richiediRuolo } from './permessi'
import type { StatoApp } from './tipi'

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']

const partitaDi = (s: StatoApp) => {
  const x = s.sedute.find(y => y.id === s.convocazione.partitaId)!
  if (x.annullata) throw new Error('La partita è stata annullata')
  return x
}

/** Una modifica dopo la pubblicazione riporta la lista in bozza: la squadra vede solo liste confermate. */
export function impostaConvocati(s: StatoApp, daId: string, ids: string[]): StatoApp {
  richiediRuolo(s, daId, 'allenatore')
  if (ids.some(id => persona(s, id).area !== 'spogliatoio')) throw new Error('Si convocano solo i giocatori')
  const scelti = new Set(ids), ora = s.convocazione.convocati
  if (scelti.size === ora.length && ora.every(id => scelti.has(id))) return s
  return { ...s, convocazione: { ...s.convocazione, convocati: [...scelti], pubblicata: undefined } }
}

export function consigliaPortiere(s: StatoApp, daId: string, portiereId: string): StatoApp {
  const io = richiediRuolo(s, daId, 'all-portieri'), portiere = persona(s, portiereId)
  partitaDi(s)
  if (portiere.reparto !== 'portieri') throw new Error('Scegli un portiere')
  const allenatore = s.persone.filter(p => p.ruolo === 'allenatore').map(p => p.id)
  return notifica({ ...s, convocazione: { ...s.convocazione, portiereConsigliato: portiereId } }, allenatore, `${io.cognome} consiglia ${portiere.cognome} in porta`, '/convocazioni')
}

export function pubblicaConvocazioni(s: StatoApp, daId: string): StatoApp {
  richiediRuolo(s, daId, 'allenatore')
  const { convocati, pubblicata, giaInviata } = s.convocazione
  const partita = partitaDi(s)
  if (pubblicata) return s
  if (!convocati.length) throw new Error('Scegli almeno un giocatore')
  const nomi = s.persone.filter(p => convocati.includes(p.id)).map(p => p.cognome).join(', ')
  return inviaComunicazione({ ...s, convocazione: { ...s.convocazione, pubblicata: s.ora, giaInviata: true } }, daId, {
    destinazione: { tipo: 'gruppo', gruppo: 'squadra' }, importante: true,
    oggetto: `${giaInviata ? 'Convocazioni aggiornate' : 'Convocati'} per ${GIORNI[giornoSettimana(partita.inizio)]}`,
    testo: `${partita.titolo}, ore ${partita.inizio.slice(11)}. Convocati: ${nomi}.`,
  })
}
