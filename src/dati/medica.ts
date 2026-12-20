import type { NotaMedica, Segnalazione, StatoFisico, Visita } from '../dominio/tipi'
import { PERSONE } from './persone'

const particolari: Record<string, Omit<StatoFisico, 'giocatoreId'>> = {
  pulsoni: { stato: 'a-rischio', indicazione: 'Decisione venerdì', inAttesa: false },
  infantino: { stato: 'a-rischio', indicazione: 'Lavoro ridotto fino a sabato', inAttesa: false },
  formiconi: { stato: 'fermo', indicazione: 'Lavoro individuale in palestra', rientro: '2027-01-10', inAttesa: false },
  petrella: { stato: 'fermo', indicazione: 'Solo corsa leggera dal 22 dicembre', rientro: '2026-12-28', inAttesa: false },
}

export const STATI_FISICI: StatoFisico[] = PERSONE.filter(p => p.area === 'spogliatoio')
  .map(p => ({ giocatoreId: p.id, ...(particolari[p.id] ?? { stato: 'disponibile', indicazione: '', inAttesa: false }) }))

export const SEGNALAZIONI: Segnalazione[] = [
  { id: 's-formiconi', giocatoreId: 'formiconi', zona: 'coscia', lato: 'sinistro', intensita: 'forte', nota: 'Fitta improvvisa durante uno scatto.', creata: '2026-11-28T11:20', stato: 'in-gestione' },
  { id: 's-melloni', giocatoreId: 'melloni', zona: 'schiena', lato: 'centrale', intensita: 'lieve', nota: 'Rigidità al mattino.', creata: '2026-12-02T12:05', stato: 'chiusa' },
  { id: 's-petrella', giocatoreId: 'petrella', zona: 'caviglia', lato: 'destro', intensita: 'forte', nota: 'Distorsione in un contrasto, si è gonfiata subito.', creata: '2026-12-12T11:10', stato: 'in-gestione' },
  { id: 's-infantino', giocatoreId: 'infantino', zona: 'polpaccio', lato: 'destro', intensita: 'media', nota: 'Indurimento negli ultimi venti minuti.', creata: '2026-12-15T11:48', stato: 'in-gestione' },
  { id: 's-pulsoni', giocatoreId: 'pulsoni', zona: 'inguine', lato: 'sinistro', intensita: 'media', nota: 'Lo sento quando calcio di interno.', creata: '2026-12-16T11:42', stato: 'in-gestione' },
]

export const VISITE: Visita[] = [
  { id: 'v-petrella', giocatoreId: 'petrella', quando: '2026-12-14T09:30', motivo: 'Controllo della caviglia e bendaggio' },
  { id: 'v-pulsoni', giocatoreId: 'pulsoni', quando: '2026-12-17T18:00', motivo: 'Test di forza degli adduttori' },
  { id: 'v-formiconi', giocatoreId: 'formiconi', quando: '2026-12-21T10:00', motivo: 'Ecografia di controllo alla coscia' },
]

export const NOTE_MEDICHE: NotaMedica[] = [
  { id: 'n-formiconi-1', giocatoreId: 'formiconi', tipo: 'terapia', testo: 'Esercizi isometrici per i femorali, due volte al giorno. Bicicletta 20 minuti senza resistenza.', creata: '2026-12-10T10:15' },
  { id: 'n-formiconi-2', giocatoreId: 'formiconi', tipo: 'diario', testo: 'Buona risposta al carico. Nessun dolore alla palpazione, ancora prudenza sull’allungamento.', creata: '2026-12-15T10:40' },
  { id: 'n-petrella-1', giocatoreId: 'petrella', tipo: 'terapia', testo: 'Ghiaccio tre volte al giorno. Esercizi di mobilità della caviglia senza carico.', creata: '2026-12-14T09:55' },
  { id: 'n-infantino-1', giocatoreId: 'infantino', tipo: 'terapia', testo: 'Massaggio e allungamento del polpaccio dopo ogni seduta. Niente salti fino a sabato.', creata: '2026-12-16T09:20' },
  { id: 'n-pulsoni-1', giocatoreId: 'pulsoni', tipo: 'diario', testo: 'Forza ridotta rispetto al lato destro. Rivalutare dopo il test di oggi.', creata: '2026-12-17T09:10' },
]
