import { compilaQuestionario } from '../dominio/allenamenti'
import { confermaLettura, inviaComunicazione, sollecita } from '../dominio/comunicazioni'
import { aggiornaDisponibilita, fissaVisita, segnalaFastidio } from '../dominio/medica'
import { dopoMinuti, ORA_INIZIALE } from '../dominio/orologio'
import type { Comunicazione, StatoApp } from '../dominio/tipi'

export interface Passo {
  id: string; personaId: string; titolo: string; testo: string
  percorso: (s: StatoApp) => string
  /** Elementi da mettere in risalto: vale il primo presente nella pagina (attributo data-guida). */
  evidenzia: string[]
  /** Ciò che nel frattempo succede nel club, quando si entra nel passo. */
  prima?: (s: StatoApp) => StatoApp
  fatto: (s: StatoApp) => boolean
  falloPerMe: (s: StatoApp) => StatoApp
}
export type PercorsoId = 'fastidio' | 'messaggio'
export interface Percorso { nome: string; problema: string; passi: Passo[]; chat: string; qui: string }

export const entra = (p: Passo, s: StatoApp): StatoApp => p.prima ? p.prima(s) : s
const sempre = { fatto: () => true, falloPerMe: (s: StatoApp) => s }

const SEDUTA = 'seduta-2026-12-17'
const FASTIDIO = { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: 'Lo sento quando freno.' } as const
const segnalato = (s: StatoApp) => s.segnalazioni.some(x => x.giocatoreId === 'sartori')
const conVisita = (s: StatoApp) => s.visite.some(x => x.giocatoreId === 'sartori')

const fastidio: Passo[] = [
  { id: 'questionario', personaId: 'sartori', titolo: 'Luca, giocatore', percorso: () => '/oggi', evidenzia: ['questionario'],
    testo: 'L’allenamento è finito e Luca sente un fastidio al ginocchio. Segna 7 di fatica, rispondi Sì, scegli Ginocchio e invia.',
    fatto: segnalato,
    falloPerMe: s => s.questionari.some(q => q.sedutaId === SEDUTA && q.giocatoreId === 'sartori') ? segnalaFastidio(s, 'sartori', FASTIDIO) : compilaQuestionario(s, 'sartori', { sedutaId: SEDUTA, fatica: 7, fastidio: FASTIDIO }) },
  { id: 'arrivo', personaId: 'longo', titolo: 'Chiara, fisioterapista', percorso: () => '/oggi', evidenzia: ['segnalazioni'], ...sempre,
    testo: 'Chiara trova la segnalazione in cima alla sua pagina, con zona e intensità. Resta lì finché non la gestisce.' },
  { id: 'visita', personaId: 'longo', titolo: 'Chiara, fisioterapista', percorso: () => '/area-medica/sartori', evidenzia: ['visita'],
    testo: 'Chiara fissa una visita per oggi alle 17:00. L’orario è già proposto: premi “Fissa la visita”.',
    fatto: conVisita, falloPerMe: s => fissaVisita(s, 'longo', { giocatoreId: 'sartori', quando: '2026-12-17T17:00', motivo: 'Controllo del ginocchio' }) },
  { id: 'disponibilita', personaId: 'longo', titolo: 'Chiara, fisioterapista', percorso: () => '/area-medica/sartori', evidenzia: ['disponibilita'],
    testo: 'Ora conferma “A rischio” e scrive un’indicazione per lo staff, per esempio “Lavoro ridotto fino a sabato”. Poi salva.',
    fatto: s => { const x = s.statiFisici.find(y => y.giocatoreId === 'sartori')!; return x.stato === 'a-rischio' && !x.inAttesa },
    falloPerMe: s => aggiornaDisponibilita(s, 'longo', { giocatoreId: 'sartori', stato: 'a-rischio', indicazione: 'Lavoro ridotto fino a sabato' }) },
  { id: 'allenatore', personaId: 'galli', titolo: 'Stefano, allenatore', percorso: () => '/oggi', evidenzia: ['giocatore-sartori'], ...sempre,
    testo: 'Stefano lo sa già: Luca è a rischio e ha una visita alle 17:00. Il motivo medico resta riservato.' },
  { id: 'convocazioni', personaId: 'galli', titolo: 'Stefano, allenatore', percorso: () => '/convocazioni', evidenzia: ['avviso-convocati'], ...sempre,
    testo: 'Anche preparando le convocazioni di domenica trova l’avviso. Decide lui, ma con l’informazione giusta.' },
  { id: 'direttore', personaId: 'marchetti', titolo: 'Paolo, direttore sportivo', percorso: () => '/oggi', evidenzia: ['riepilogo'], ...sempre,
    testo: 'Paolo vede la rosa aggiornata: i disponibili sono scesi da 20 a 19. Nessuno ha dovuto telefonare a nessuno.' },
]

const RITROVO = { oggetto: 'Ritrovo anticipato alle 13:30', testo: 'Domenica ci troviamo allo stadio alle 13:30, mezz’ora prima del solito. Puntuali.' }

/** La comunicazione del percorso: importante, del team manager, a tutta la squadra, inviata durante la demo. */
export const trovaRitrovo = (s: StatoApp): Comunicazione | undefined => s.comunicazioni.find(c =>
  c.mittenteId === 'riva' && c.importante && c.inviata >= ORA_INIZIALE && c.destinazione.tipo === 'gruppo' && c.destinazione.gruppo === 'squadra')

/** Le letture dei compagni sono simulate solo nei percorsi. Sartori è lasciato al visitatore. */
export function simulaLetture(s: StatoApp, comId: string, quanti: number): StatoApp {
  const c = s.comunicazioni.find(x => x.id === comId)!, gia = Object.keys(c.letture).length
  const nuovi = c.destinatari.filter(id => id !== 'sartori' && !c.letture[id]).slice(0, Math.max(0, quanti - gia))
  return { ...s, comunicazioni: s.comunicazioni.map(x => x.id === comId ? { ...x, letture: { ...x.letture, ...Object.fromEntries(nuovi.map(id => [id, s.ora])) } } : x) }
}

function arrivanoAltriMessaggi(s: StatoApp): StatoApp {
  const squadra = { tipo: 'gruppo', gruppo: 'squadra' } as const
  const altri = [
    ['motta', 'Roccaverde, le rimesse laterali', 'Ho aggiunto due note alla scheda. Guardatele con calma.'],
    ['serra', 'Bottigliette d’acqua', 'Domani ognuno porti la propria borraccia, per favore.'],
    ['longo', 'Fasciature prima della rifinitura', 'Sabato chi ne ha bisogno venga da me alle 9:30.'],
  ]
  let n = simulaLetture(s, trovaRitrovo(s)!.id, 19)
  for (const [da, oggetto, testo] of altri) n = inviaComunicazione({ ...n, ora: dopoMinuti(n.ora, 4) }, da, { destinazione: squadra, oggetto, testo, importante: false })
  return n
}
const paginaRitrovo = (s: StatoApp) => `/comunicazioni/${trovaRitrovo(s)?.id ?? ''}`

const messaggio: Passo[] = [
  { id: 'invio', personaId: 'riva', titolo: 'Elena, team manager', evidenzia: ['invia'],
    percorso: () => `/comunicazioni/nuova?${new URLSearchParams({ gruppo: 'squadra', importante: '1', ...RITROVO })}`,
    testo: 'Il ritrovo di domenica è anticipato. Elena scrive a tutta la squadra e segna la comunicazione come importante. Premi “Invia”.',
    fatto: s => !!trovaRitrovo(s), falloPerMe: s => inviaComunicazione(s, 'riva', { destinazione: { tipo: 'gruppo', gruppo: 'squadra' }, importante: true, ...RITROVO }) },
  { id: 'lettura', personaId: 'sartori', titolo: 'Luca, giocatore', percorso: () => '/comunicazioni', evidenzia: ['ho-letto', 'evidenza'], prima: arrivanoAltriMessaggi,
    testo: 'Intanto sono arrivati altri tre messaggi, ma quella importante resta in cima. Aprila e premi “Ho letto”.',
    fatto: s => !!trovaRitrovo(s)?.letture.sartori, falloPerMe: s => confermaLettura(s, 'sartori', trovaRitrovo(s)!.id) },
  { id: 'sollecito', personaId: 'riva', titolo: 'Elena, team manager', percorso: paginaRitrovo, evidenzia: ['sollecita', 'letture'],
    testo: 'Elena vede che hanno letto in 20 su 24, e chi manca. Non deve richiamare tutti: premi “Sollecita chi manca”.',
    fatto: s => !!trovaRitrovo(s)?.sollecitata, falloPerMe: s => sollecita(s, 'riva', trovaRitrovo(s)!.id) },
  { id: 'tutti', personaId: 'riva', titolo: 'Elena, team manager', percorso: paginaRitrovo, evidenzia: ['letture'], ...sempre, prima: s => simulaLetture(s, trovaRitrovo(s)!.id, 24),
    testo: 'Dopo il sollecito hanno letto tutti. Domenica alle 13:30 nessuno potrà dire “non lo sapevo”.' },
]

export const PERCORSI: Record<PercorsoId, Percorso> = {
  fastidio: { nome: 'Il fastidio che nessuno sapeva', problema: 'Un giocatore sente dolore in settimana. Fisioterapista e allenatore lo scoprono troppo tardi.', passi: fastidio,
    chat: 'Luca lo dice a un compagno, o non lo dice. L’allenatore lo scopre domenica, durante il riscaldamento.',
    qui: 'Luca risponde a due domande. In pochi minuti lo sanno il fisioterapista e l’allenatore, ognuno con le informazioni che gli servono.' },
  messaggio: { nome: 'Il messaggio finito troppo in alto', problema: 'L’orario cambia, ma l’avviso sparisce nella chat sotto decine di altri messaggi.', passi: messaggio,
    chat: 'L’avviso scorre via in dieci minuti. Chi non l’ha visto arriva in ritardo, e nessuno sapeva chi mancava.',
    qui: 'L’avviso resta in cima finché non viene letto. Elena sa chi manca e sollecita solo loro.' },
}
