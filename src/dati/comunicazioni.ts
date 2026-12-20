import type { Comunicazione, Gruppo, Messaggio, Notifica, Risposta } from '../dominio/tipi'
import { membri } from '../dominio/gruppi'
import { dopoMinuti, ORA_INIZIALE } from '../dominio/orologio'
import { PERSONE } from './persone'

interface Bozza { id: string; da: string; a: string | { gruppo: Gruppo }; oggetto: string; testo: string; inviata: string; importante?: boolean; nonLetta?: string[]; risposte?: Risposta[] }

function comunicazione({ id, da, a, oggetto, testo, inviata, importante = false, nonLetta = [], risposte = [] }: Bozza): Comunicazione {
  const gruppo = typeof a === 'string' ? undefined : a.gruppo
  const destinatari = gruppo ? membri(PERSONE, gruppo).filter(p => p !== da) : [a as string]
  const dopo = dopoMinuti(inviata, 25), letta = dopo < ORA_INIZIALE ? dopo : ORA_INIZIALE
  return {
    id, mittenteId: da, oggetto, testo, inviata, importante, risposte, destinatari,
    destinazione: gruppo ? { tipo: 'gruppo', gruppo } : { tipo: 'persona', id: a as string },
    copiaA: (gruppo === 'squadra' || gruppo === 'portieri') && da !== 'de-luca' ? ['de-luca'] : [],
    letture: Object.fromEntries(destinatari.filter(p => !nonLetta.includes(p)).map(p => [p, letta])),
  }
}

export const COMUNICAZIONI: Comunicazione[] = [
  comunicazione({ id: 'c-foto', da: 'de-luca', a: { gruppo: 'squadra' }, oggetto: 'Foto ufficiali sabato alle 9:15', importante: true, inviata: '2026-12-16T18:10', nonLetta: ['arrigoni', 'iaccarino', 'melloni'],
    testo: 'Sabato facciamo le foto prima della rifinitura. Presentatevi alle 9:15 in sala stampa con la tuta di rappresentanza blu.' }),
  comunicazione({ id: 'c-societa', da: 'de-nicola', a: { gruppo: 'tutti' }, oggetto: 'Cena di fine anno il 22 dicembre', inviata: '2026-12-16T12:00', nonLetta: ['arrigoni', 'moretti', 'clemente'],
    testo: 'La società vi aspetta martedì 22 alle 20:00 al ristorante del circolo. Confermate la presenza a Luigi entro lunedì.' }),
  comunicazione({ id: 'c-mercato', da: 'mazzocchetti', a: 'de-nicola', oggetto: 'Difensori: siamo corti fino a gennaio', inviata: '2026-12-17T12:30', nonLetta: ['de-nicola'],
    testo: 'Formiconi rientra il 10 gennaio e Pulsoni è in dubbio. Restano cinque difensori per tre partite: possiamo parlarne prima di domenica?' }),
  comunicazione({ id: 'c-video', da: 'montini', a: { gruppo: 'squadra' }, oggetto: 'Analisi della Roccaverde pronta', inviata: '2026-12-17T13:05', nonLetta: ['arrigoni', 'mercuri', 'melloni', 'gueye', 'ferrari', 'perpetuini'],
    testo: 'Trovate la scheda nella sezione Analisi. Guardate soprattutto come difendono sui calci d’angolo.' }),
  comunicazione({ id: 'c-carico', da: 'giovannone', a: { gruppo: 'staff-tecnico' }, oggetto: 'Carico della settimana', inviata: '2026-12-17T12:10', nonLetta: ['clemente', 'mazzocchetti'],
    testo: 'Mercoledì è stato più pesante del previsto. Domani propongo di restare sui 60 minuti e togliere la corsa finale.' }),
  comunicazione({ id: 'c-pulsoni', da: 'longo', a: { gruppo: 'staff-tecnico' }, oggetto: 'Pulsoni: decisione venerdì', inviata: '2026-12-17T09:30', importante: true, nonLetta: ['clemente'],
    testo: 'Oggi lavora a parte. Venerdì mattina vi dico se può giocare domenica.' }),
  comunicazione({ id: 'c-permesso', da: 'gueye', a: 'de-luca', oggetto: 'Permesso per venerdì pomeriggio', inviata: '2026-12-16T14:20',
    testo: 'Ho un esame all’università alle 15. Riesco a esserci al mattino, ma non alle attività del pomeriggio. Va bene?',
    risposte: [{ id: 'r-permesso', autoreId: 'de-luca', filoDi: 'de-luca', testo: 'Nessun problema, in bocca al lupo per l’esame.', inviata: '2026-12-16T14:52' }] }),
  comunicazione({ id: 'c-portieri', da: 'di-quinzio', a: { gruppo: 'portieri' }, oggetto: 'Domani in campo alle 9:00', inviata: '2026-12-17T11:50', nonLetta: ['conicella'],
    testo: 'Lavoriamo sui tiri da fuori prima dell’allenamento con la squadra. Portate i guanti da bagnato.' }),
  comunicazione({ id: 'c-scheda', da: 'giovannone', a: 'arrigoni', oggetto: 'Nuova scheda di forza', inviata: '2026-12-15T16:00',
    testo: 'Ti ho assegnato la scheda Forza gambe. Falla due volte questa settimana, mai il giorno prima della partita.',
    risposte: [{ id: 'r-scheda', autoreId: 'arrigoni', filoDi: 'arrigoni', testo: 'Ricevuto, faccio la prima oggi.', inviata: '2026-12-15T16:20' }] }),
  comunicazione({ id: 'c-divise', da: 'mazzocchetti', a: { gruppo: 'squadra' }, oggetto: 'Divise lavate per domenica', inviata: '2026-12-15T19:30', nonLetta: ['melloni'],
    testo: 'Lasciate la divisa da gara nella cesta dello spogliatoio entro venerdì, così è pronta per domenica.' }),
].sort((a, b) => b.inviata.localeCompare(a.inviata))

export const MESSAGGI: Messaggio[] = [
  { id: 'm-1', area: 'dirigenza', autoreId: 'de-nicola', testo: 'La proprietà chiede un riepilogo della rosa prima della pausa. Lo preparo con i dati di Andamento.', inviata: '2026-12-16T10:00' },
  { id: 'm-2', area: 'dirigenza', autoreId: 'de-luca', testo: 'Perfetto. Io confermo pullman e orari per la prima trasferta di gennaio.', inviata: '2026-12-16T10:25', rispostaA: 'm-1' },
  { id: 'm-3', area: 'tecnica', autoreId: 'mazzocchetti', testo: 'Domenica vorrei partire con il 4-3-3. Ne parliamo domani prima dell’allenamento.', inviata: '2026-12-17T12:40' },
  { id: 'm-4', area: 'tecnica', autoreId: 'montini', testo: 'D’accordo. La Roccaverde soffre i cambi di gioco, porto qualche esempio.', inviata: '2026-12-17T12:58', rispostaA: 'm-3' },
  { id: 'm-5', area: 'tecnica', autoreId: 'di-quinzio', testo: 'Sui portieri vi dico entro venerdì chi vedo meglio per domenica.', inviata: '2026-12-17T13:20' },
  { id: 'm-6', area: 'medica', autoreId: 'longo', testo: 'Ordinare bende elastiche e ghiaccio spray prima della pausa.', inviata: '2026-12-15T09:00' },
  { id: 'm-7', area: 'medica', autoreId: 'longo', testo: 'Prenotata l’ecografia di Formiconi per lunedì 21 alle 10.', inviata: '2026-12-16T11:15' },
  { id: 'm-8', area: 'spogliatoio', autoreId: 'mercuri', testo: 'Domenica maglia sotto tutta bianca, mi raccomando.', inviata: '2026-12-16T20:10' },
  { id: 'm-9', area: 'spogliatoio', autoreId: 'iaccarino', testo: 'Chi porta la cassa per la musica?', inviata: '2026-12-16T20:32' },
  { id: 'm-10', area: 'spogliatoio', autoreId: 'mercorelli', testo: 'La porto io.', inviata: '2026-12-16T20:35', rispostaA: 'm-9' },
]

const avviso = (id: string, perId: string, testo: string, link: string, creata: string, letta = false): Notifica => ({ id, perId, testo, link, creata, letta })

export const NOTIFICHE: Notifica[] = [
  avviso('a-1', 'arrigoni', 'Com’è andato l’allenamento di oggi?', '/oggi', '2026-12-17T11:30'),
  avviso('a-2', 'arrigoni', 'Analisi della Roccaverde pronta', '/comunicazioni/c-video', '2026-12-17T13:05'),
  avviso('a-3', 'mercuri', 'Com’è andato l’allenamento di oggi?', '/oggi', '2026-12-17T11:30'),
  avviso('a-4', 'de-nicola', 'Difensori: siamo corti fino a gennaio', '/comunicazioni/c-mercato', '2026-12-17T12:30'),
  avviso('a-5', 'mazzocchetti', 'Carico della settimana', '/comunicazioni/c-carico', '2026-12-17T12:10'),
  avviso('a-6', 'longo', 'Pulsoni ha visita oggi alle 18:00', '/area-medica/pulsoni', '2026-12-17T08:00'),
  avviso('a-7', 'de-luca', 'Permesso per venerdì pomeriggio', '/comunicazioni/c-permesso', '2026-12-16T14:20', true),
  avviso('a-8', 'clemente', 'Pulsoni: decisione venerdì', '/comunicazioni/c-pulsoni', '2026-12-17T09:30'),
]
