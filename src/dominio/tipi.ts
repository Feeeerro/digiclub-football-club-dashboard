export type RuoloId = 'ds' | 'tm' | 'allenatore' | 'vice' | 'all-portieri' | 'preparatore' | 'analyst' | 'fisio' | 'giocatore'
export type AreaId = 'dirigenza' | 'tecnica' | 'medica' | 'spogliatoio'
export type Reparto = 'portieri' | 'difensori' | 'centrocampisti' | 'attaccanti'
export type Gruppo = 'squadra' | 'portieri' | 'staff-tecnico' | 'area-medica' | 'dirigenza' | 'tutti'
export type Disponibilita = 'disponibile' | 'a-rischio' | 'fermo'

export interface Persona { id: string; nome: string; cognome: string; ruolo: RuoloId; area: AreaId; numero?: number; reparto?: Reparto }
export type Destinazione = { tipo: 'persona'; id: string } | { tipo: 'gruppo'; gruppo: Gruppo }
/** filoDi: il destinatario a cui appartiene lo scambio. Solo lui e il mittente lo vedono. */
export interface Risposta { id: string; autoreId: string; filoDi: string; testo: string; inviata: string }
export interface Comunicazione {
  id: string; mittenteId: string; destinazione: Destinazione; oggetto: string; testo: string; importante: boolean; inviata: string
  destinatari: string[]; copiaA: string[]; letture: Record<string, string>; sollecitata?: string; risposte: Risposta[]
}
export interface Messaggio { id: string; area: AreaId; autoreId: string; testo: string; inviata: string; rispostaA?: string }
/** Una parte dell'allenamento. I blocchi sono in ordine di esecuzione. */
export interface Blocco { id: string; attivita: string; durataMin: number; nota: string; autoreId: string; /** Id dei giocatori: la prima è la squadra A. */ squadre: string[][] }
export interface Seduta {
  id: string; tipo: 'allenamento' | 'impegno' | 'partita'; titolo: string; inizio: string; durataMin: number; luogo: string
  /** Informazioni pratiche per partite ed eventi. */
  note: string
  programma: Blocco[]
  /** Non arriva ai giocatori di movimento: lo toglie vistaPer. */
  programmaPortieri: Blocco[]
  partecipanti: 'squadra' | 'portieri' | string[]; annullata?: boolean
}
export interface DatiFastidio { zona: string; lato: 'destro' | 'sinistro' | 'centrale'; intensita: 'lieve' | 'media' | 'forte'; nota: string }
export interface Questionario { id: string; sedutaId: string; giocatoreId: string; fatica: number; compilato: string }
export interface Segnalazione extends DatiFastidio { id: string; giocatoreId: string; creata: string; stato: 'aperta' | 'in-gestione' | 'chiusa' }
export interface StatoFisico { giocatoreId: string; stato: Disponibilita; indicazione: string; rientro?: string; inAttesa: boolean }
export interface Visita { id: string; giocatoreId: string; quando: string; motivo?: string }
export interface NotaMedica { id: string; giocatoreId: string; tipo: 'terapia' | 'diario'; testo: string; creata: string }
export interface Convocazione { partitaId: string; convocati: string[]; portiereConsigliato?: string; pubblicata?: string; giaInviata?: boolean }
export interface Gps { giocatoreId: string; sedutaId: string; data: string; distanzaKm: number; altaVelocitaM: number; scatti: number; velocitaMax: number }
export interface TestAtletico { id: string; giocatoreId: string; data: string; prova: 'salto' | 'sprint30' | 'resistenza'; valore: number }
export interface VoceScheda { esercizioId: string; serie: number; quantita: number; unita: 'ripetizioni' | 'secondi'; recuperoSec: number; nota: string }
export interface Scheda {
  id: string; nome: string; tipo: 'palestra' | 'pre-allenamento' | 'pre-gara'; autoreId: string; assegnataA: string[]; voci: VoceScheda[]
  /** id del giocatore → esercizi segnati come fatti */
  fatti: Record<string, string[]>
}
export interface Analisi {
  id: string; autoreId: string; titolo: string; tema: 'avversaria' | 'squadra'; condivisaCon: Gruppo
  momenti: { minuto: string; testo: string }[]; campo: { x: number; y: number; nostra: boolean }[]
}
export interface Notifica { id: string; perId: string; testo: string; link: string; creata: string; letta: boolean }

export interface StatoApp {
  versione: number; ora: string; contatore: number
  persone: Persona[]; comunicazioni: Comunicazione[]; messaggi: Messaggio[]; sedute: Seduta[]; questionari: Questionario[]
  segnalazioni: Segnalazione[]; statiFisici: StatoFisico[]; visite: Visita[]; noteMediche: NotaMedica[]; convocazione: Convocazione
  gps: Gps[]; test: TestAtletico[]; schede: Scheda[]; analisi: Analisi[]; notifiche: Notifica[]
}
