import type { NotaMedica, Segnalazione, StatoFisico, Visita } from '../dominio/tipi'
import { PERSONE } from './persone'

const particolari: Record<string, Omit<StatoFisico, 'giocatoreId'>> = {
  morelli: { stato: 'a-rischio', indicazione: 'Decisione venerdì', inAttesa: false },
  grandi: { stato: 'a-rischio', indicazione: 'Lavoro ridotto fino a sabato', inAttesa: false },
  vitale: { stato: 'fermo', indicazione: 'Lavoro individuale in palestra', rientro: '2027-01-10', inAttesa: false },
  fabbri: { stato: 'fermo', indicazione: 'Solo corsa leggera dal 22 dicembre', rientro: '2026-12-28', inAttesa: false },
}

export const STATI_FISICI: StatoFisico[] = PERSONE.filter(p => p.area === 'spogliatoio')
  .map(p => ({ giocatoreId: p.id, ...(particolari[p.id] ?? { stato: 'disponibile', indicazione: '', inAttesa: false }) }))

export const SEGNALAZIONI: Segnalazione[] = [
  { id: 's-vitale', giocatoreId: 'vitale', zona: 'coscia', lato: 'sinistro', intensita: 'forte', nota: 'Fitta improvvisa durante uno scatto.', creata: '2026-11-28T11:20', stato: 'in-gestione' },
  { id: 's-villa', giocatoreId: 'villa', zona: 'schiena', lato: 'centrale', intensita: 'lieve', nota: 'Rigidità al mattino.', creata: '2026-12-02T12:05', stato: 'chiusa' },
  { id: 's-fabbri', giocatoreId: 'fabbri', zona: 'caviglia', lato: 'destro', intensita: 'forte', nota: 'Distorsione in un contrasto, si è gonfiata subito.', creata: '2026-12-12T11:10', stato: 'in-gestione' },
  { id: 's-grandi', giocatoreId: 'grandi', zona: 'polpaccio', lato: 'destro', intensita: 'media', nota: 'Indurimento negli ultimi venti minuti.', creata: '2026-12-15T11:48', stato: 'in-gestione' },
  { id: 's-morelli', giocatoreId: 'morelli', zona: 'inguine', lato: 'sinistro', intensita: 'media', nota: 'Lo sento quando calcio di interno.', creata: '2026-12-16T11:42', stato: 'in-gestione' },
]

export const VISITE: Visita[] = [
  { id: 'v-fabbri', giocatoreId: 'fabbri', quando: '2026-12-14T09:30', motivo: 'Controllo della caviglia e bendaggio' },
  { id: 'v-morelli', giocatoreId: 'morelli', quando: '2026-12-17T18:00', motivo: 'Test di forza degli adduttori' },
  { id: 'v-vitale', giocatoreId: 'vitale', quando: '2026-12-21T10:00', motivo: 'Ecografia di controllo alla coscia' },
]

export const NOTE_MEDICHE: NotaMedica[] = [
  { id: 'n-vitale-1', giocatoreId: 'vitale', tipo: 'terapia', testo: 'Esercizi isometrici per i femorali, due volte al giorno. Bicicletta 20 minuti senza resistenza.', creata: '2026-12-10T10:15' },
  { id: 'n-vitale-2', giocatoreId: 'vitale', tipo: 'diario', testo: 'Buona risposta al carico. Nessun dolore alla palpazione, ancora prudenza sull’allungamento.', creata: '2026-12-15T10:40' },
  { id: 'n-fabbri-1', giocatoreId: 'fabbri', tipo: 'terapia', testo: 'Ghiaccio tre volte al giorno. Esercizi di mobilità della caviglia senza carico.', creata: '2026-12-14T09:55' },
  { id: 'n-grandi-1', giocatoreId: 'grandi', tipo: 'terapia', testo: 'Massaggio e allungamento del polpaccio dopo ogni seduta. Niente salti fino a sabato.', creata: '2026-12-16T09:20' },
  { id: 'n-morelli-1', giocatoreId: 'morelli', tipo: 'diario', testo: 'Forza ridotta rispetto al lato destro. Rivalutare dopo il test di oggi.', creata: '2026-12-17T09:10' },
]
