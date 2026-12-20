import { screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { segnalaFastidio } from '../dominio/medica'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))
const conSegnalazione = () => segnalaFastidio(statoIniziale(), 'arrigoni', { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: 'Dopo uno scatto' })

test('il giocatore segnala un fastidio anche senza questionario', async () => {
  const { utente, stato } = apriPagina('/area-medica', 'ferrari')
  await utente.selectOptions(contenuto().getByLabelText('Dove'), 'caviglia')
  await utente.click(contenuto().getByRole('button', { name: 'Invia segnalazione' }))
  expect(stato().segnalazioni.at(-1)).toMatchObject({ giocatoreId: 'ferrari', zona: 'caviglia' })
  expect(contenuto().getByText('A rischio')).toBeVisible()
})
test('il giocatore vede terapie e visite proprie, mai il diario', () => {
  apriPagina('/area-medica', 'formiconi')
  expect(contenuto().getByText(/Esercizi isometrici/)).toBeInTheDocument()
  expect(contenuto().getByText(/Ecografia di controllo/)).toBeInTheDocument()
  expect(contenuto().queryByText(/palpazione/)).toBeNull()
})
test('il fisioterapista trova in cima le segnalazioni nuove', () => {
  apriPagina('/area-medica', 'longo', conSegnalazione())
  const nuove = within(contenuto().getByRole('region', { name: 'Da gestire' }))
  expect(nuove.getByText('Andrea Arrigoni')).toBeVisible()
  expect(nuove.getByText(/Ginocchio, destro, intensità media/)).toBeVisible()
})
test('fissa la visita all’orario proposto e aggiorna la disponibilità', async () => {
  const { utente, stato } = apriPagina('/area-medica/arrigoni', 'longo', conSegnalazione())
  expect(contenuto().getByLabelText('Ora')).toHaveValue('17:00')
  await utente.type(contenuto().getByLabelText('Motivo'), 'Controllo')
  await utente.click(contenuto().getByRole('button', { name: 'Fissa la visita' }))
  expect(stato().visite.at(-1)).toMatchObject({ giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: 'Controllo' })
  expect(contenuto().getByText('La leggono staff e dirigenza: non scrivere dettagli medici')).toBeVisible()
  await utente.click(contenuto().getByRole('radio', { name: 'A rischio' }))
  await utente.type(contenuto().getByLabelText('Indicazione per lo staff'), 'Lavoro ridotto')
  await utente.click(contenuto().getByRole('button', { name: 'Salva disponibilità' }))
  expect(stato().statiFisici.find(x => x.giocatoreId === 'arrigoni')).toMatchObject({ stato: 'a-rischio', indicazione: 'Lavoro ridotto', inAttesa: false })
  expect(stato().segnalazioni.at(-1)!.stato).toBe('in-gestione')
})
test('per "fermo" la data di rientro è obbligatoria', async () => {
  const { utente, stato } = apriPagina('/area-medica/arrigoni', 'longo')
  await utente.click(contenuto().getByRole('radio', { name: 'Fermo' }))
  await utente.click(contenuto().getByRole('button', { name: 'Salva disponibilità' }))
  expect(contenuto().getByText('Indica la data di rientro, da oggi in avanti')).toBeVisible()
  expect(stato().statiFisici.find(x => x.giocatoreId === 'arrigoni')!.stato).toBe('disponibile')
})
test('terapia e diario si aggiungono, la segnalazione si chiude', async () => {
  const { utente, stato } = apriPagina('/area-medica/infantino', 'longo')
  await utente.type(contenuto().getByLabelText('Nuova terapia'), 'Riposo')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi terapia' }))
  await utente.type(contenuto().getByLabelText('Nuova nota di diario'), 'Migliora')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi al diario' }))
  expect(stato().noteMediche.slice(-2)).toMatchObject([{ tipo: 'terapia', testo: 'Riposo' }, { tipo: 'diario', testo: 'Migliora' }])
  await utente.click(contenuto().getByRole('button', { name: 'Chiudi segnalazione' }))
  expect(stato().segnalazioni.find(x => x.id === 's-infantino')!.stato).toBe('chiusa')
})
test('visite e giocatori', () => {
  apriPagina('/area-medica/visite', 'longo')
  expect(within(contenuto().getByRole('region', { name: 'In programma' })).getByText('Lorenzo Pulsoni')).toBeVisible()
  expect(contenuto().getByText(/Oggi alle 18:00/)).toBeVisible()
})
test('elenco dei giocatori per il fisioterapista', () => {
  apriPagina('/area-medica/giocatori', 'longo')
  expect(contenuto().getAllByRole('listitem')).toHaveLength(24)
})
test('un giocatore sconosciuto non rompe la pagina', () => {
  apriPagina('/area-medica/nessuno', 'longo')
  expect(contenuto().getByText('Giocatore non trovato.')).toBeVisible()
})
test('una visita senza data spiega cosa manca e non rompe la pagina', async () => {
  const { utente, stato } = apriPagina('/area-medica/arrigoni', 'longo'), prima = stato().visite.length
  await utente.clear(contenuto().getByLabelText('Data'))
  await utente.click(contenuto().getByRole('button', { name: 'Fissa la visita' }))
  expect(contenuto().getByText('Indica giorno e ora della visita')).toBeVisible()
  expect(stato().visite).toHaveLength(prima)
})
test('due tocchi su "Fissa la visita" ne fissano una; una visita futura si può annullare', async () => {
  const { utente, stato } = apriPagina('/area-medica/arrigoni', 'longo'), prima = stato().visite.length
  await utente.type(contenuto().getByLabelText('Motivo'), 'Controllo')
  await utente.dblClick(contenuto().getByRole('button', { name: 'Fissa la visita' }))
  expect(stato().visite).toHaveLength(prima + 1)
  await utente.click(contenuto().getByRole('button', { name: /^Annulla la visita/ }))
  expect(stato().visite).toHaveLength(prima)
})
test('finché lo staff aspetta, la segnalazione chiede prima la disponibilità', async () => {
  const { utente } = apriPagina('/area-medica/arrigoni', 'longo', conSegnalazione())
  expect(contenuto().queryByRole('button', { name: 'Chiudi segnalazione' })).toBeNull()
  expect(contenuto().getByText(/Prima aggiorna la disponibilità/)).toBeVisible()
  await utente.click(contenuto().getByRole('button', { name: 'Salva disponibilità' }))
  expect(contenuto().getByRole('button', { name: 'Chiudi segnalazione' })).toBeVisible()
})

describe('nuova visita per un giocatore scelto', () => {
  test('il fisioterapista la fissa dall’elenco delle visite', async () => {
    const { utente, stato } = apriPagina('/area-medica/visite', 'longo')
    const giocatore = contenuto().getByLabelText('Giocatore')
    expect(within(giocatore).getAllByRole('option')).toHaveLength(25)
    await utente.selectOptions(giocatore, 'Roberto Ferrari')
    await utente.type(contenuto().getByLabelText('Motivo'), 'Controllo del ginocchio')
    await utente.click(contenuto().getByRole('button', { name: 'Fissa la visita' }))
    expect(stato().visite.at(-1)).toMatchObject({ giocatoreId: 'ferrari', quando: '2026-12-17T17:00', motivo: 'Controllo del ginocchio' })
    expect(within(contenuto().getByRole('region', { name: 'In programma' })).getByText('Roberto Ferrari')).toBeVisible()
  })
  test('senza giocatore non si salva e si capisce perché', async () => {
    const { utente, stato } = apriPagina('/area-medica/visite', 'longo'), prima = stato().visite.length
    await utente.click(contenuto().getByRole('button', { name: 'Fissa la visita' }))
    expect(contenuto().getByText('Scegli il giocatore')).toBeVisible()
    expect(stato().visite).toHaveLength(prima)
  })
  test('ci si arriva anche dalla pagina di oggi', () => {
    apriPagina('/oggi', 'longo')
    expect(contenuto().getByRole('link', { name: 'Nuova visita' })).toHaveAttribute('href', expect.stringContaining('/area-medica/visite'))
  })
})
