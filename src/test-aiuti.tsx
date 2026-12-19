import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { Pagine } from './App'
import type { Archivio, Sessione } from './archivio/archivio'
import { statoIniziale } from './dati/iniziale'
import type { StatoApp } from './dominio/tipi'
import { AppProvider } from './stato/AppProvider'
import { MessaggioProvider } from './ui/Messaggio'

const Dove = () => { const l = useLocation(); return <output data-testid="dove">{l.pathname + l.search}</output> }

/** Apre una pagina vera, con regole e permessi veri, per una persona del club. */
export function apriPagina(percorso: string, personaId: string, stato: StatoApp = statoIniziale(), guida?: Sessione['percorso']) {
  let salvato: Sessione = { stato, personaId, percorso: guida }
  const archivio: Archivio = { carica: () => salvato, salva: x => { salvato = x; return true }, svuota: () => {} }
  render(<AppProvider archivio={archivio}><MessaggioProvider><MemoryRouter initialEntries={[percorso]}><Pagine /><Dove /></MemoryRouter></MessaggioProvider></AppProvider>)
  return { utente: userEvent.setup(), stato: () => salvato.stato }
}
