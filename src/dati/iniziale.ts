import type { StatoApp } from '../dominio/tipi'
import { ORA_INIZIALE, VERSIONE } from '../dominio/orologio'
import { ANALISI, SCHEDE } from './analisi'
import { COMUNICAZIONI, MESSAGGI, NOTIFICHE } from './comunicazioni'
import { NOTE_MEDICHE, SEGNALAZIONI, STATI_FISICI, VISITE } from './medica'
import { GPS, QUESTIONARI, TEST } from './misure'
import { PERSONE } from './persone'
import { SEDUTE } from './sedute'

const CONVOCATI = ['bassi', 'orlandi', 'ferrante', 'neri', 'pagani', 'rinaldi', 'costa', 'guerra', 'leone', 'sartori', 'valenti', 'monti', 'silvestri', 'donati', 'greco', 'barone', 'martini', 'villa', 'colombo']

/** Copia nuova a ogni chiamata, così nessuno può modificare per sbaglio i dati di partenza. */
export const statoIniziale = (): StatoApp => structuredClone({
  versione: VERSIONE, ora: ORA_INIZIALE, contatore: 1,
  persone: PERSONE, comunicazioni: COMUNICAZIONI, messaggi: MESSAGGI, sedute: SEDUTE, questionari: QUESTIONARI,
  segnalazioni: SEGNALAZIONI, statiFisici: STATI_FISICI, visite: VISITE, noteMediche: NOTE_MEDICHE,
  convocazione: { partitaId: 'seduta-2026-12-20', convocati: CONVOCATI },
  gps: GPS, test: TEST, schede: SCHEDE, analisi: ANALISI, notifiche: NOTIFICHE,
})
