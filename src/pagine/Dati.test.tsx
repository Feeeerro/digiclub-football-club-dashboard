import { cleanup, screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))

test('carico e fatica: grafico con unità, tabella alternativa e confronto tra giocatori', async () => {
  const { utente } = apriPagina('/dati', 'serra')
  expect(contenuto().getByText('Media per seduta')).toBeVisible()
  expect(contenuto().getAllByText('Vedi i valori in tabella').length).toBeGreaterThan(0)
  expect(contenuto().getAllByRole('link', { name: /Neri|Costa/ })).toHaveLength(2)
  await utente.selectOptions(contenuto().getByLabelText('Reparto'), 'Portieri')
  expect(contenuto().queryByRole('link', { name: /Neri/ })).toBeNull()
})
test('senza risposte lo dice, non mostra zero', () => {
  apriPagina('/dati', 'serra', { ...statoIniziale(), questionari: [] })
  expect(contenuto().getByText('Non ci sono ancora dati.')).toBeVisible()
  expect(contenuto().getAllByText('Nessuna risposta').length).toBeGreaterThan(0)
})
test('GPS: si sceglie la seduta', () => {
  apriPagina('/dati/gps', 'serra')
  expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-17')
  expect(contenuto().getByRole('row', { name: /Luca Sartori 8,4/ })).toBeInTheDocument()
})
test('test atletici: solo il preparatore aggiunge un risultato', async () => {
  const { utente, stato } = apriPagina('/dati/test', 'serra')
  await utente.selectOptions(contenuto().getByLabelText('Giocatore'), 'Giacomo Neri')
  await utente.type(contenuto().getByLabelText('Risultato in cm'), '48,5')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi risultato' }))
  expect(stato().test.at(-1)).toMatchObject({ giocatoreId: 'neri', prova: 'salto', valore: 48.5 })
  expect(contenuto().getByRole('row', { name: /Giacomo Neri 48,5/ })).toHaveTextContent('Meglio')
})
test('l’allenatore legge i test ma non li aggiunge', () => {
  apriPagina('/dati/test', 'galli')
  expect(contenuto().queryByRole('button', { name: 'Aggiungi risultato' })).toBeNull()
})
test('il giocatore vede i propri dati e nessun compagno', () => {
  apriPagina('/dati', 'sartori')
  expect(contenuto().getByRole('heading', { name: 'I miei dati' })).toBeVisible()
  expect(contenuto().getByText('Sprint 30 metri')).toBeVisible()
  expect(contenuto().queryByText(/Neri|Costa/)).toBeNull()
})
test('il giocatore non apre le pagine dello staff dall’indirizzo', () => {
  apriPagina('/dati/gps', 'sartori')
  expect(contenuto().getByRole('heading', { name: 'I miei dati' })).toBeVisible()
})
test('andamento: il direttore sportivo confronta i 24 giocatori e può ordinarli', async () => {
  const { utente } = apriPagina('/andamento', 'marchetti')
  const righe = () => within(contenuto().getByRole('table', { name: 'Confronto tra i giocatori' })).getAllByRole('row')
  expect(righe()).toHaveLength(25)
  await utente.selectOptions(contenuto().getByLabelText('Ordina per'), 'Presenze, dal più basso')
  expect(righe()[1]).toHaveTextContent('Vitale')
})
test('analisi: elenco con avviso sui video e dettaglio con il campo', () => {
  apriPagina('/analisi', 'sartori')
  expect(contenuto().getByText('I video non sono inclusi in questa demo.')).toBeVisible()
  expect(contenuto().getByText('Roccaverde: calci d’angolo contro')).toBeVisible()
  expect(contenuto().queryByRole('link', { name: 'Nuova analisi' })).toBeNull()
})
test('il match analyst crea un’analisi', async () => {
  const { utente, stato } = apriPagina('/analisi/nuova', 'motta')
  await utente.type(contenuto().getByLabelText('Titolo'), 'Rimesse laterali')
  await utente.type(contenuto().getByLabelText('Osservazione 1'), 'Cercano sempre il numero 9.')
  await utente.selectOptions(contenuto().getByLabelText('Disposizione in campo'), 'Noi con il 4-3-3')
  await utente.dblClick(contenuto().getByRole('button', { name: 'Condividi' }))
  expect(stato().analisi.filter(a => a.titolo === 'Rimesse laterali')).toMatchObject([{ condivisaCon: 'squadra', campo: { length: 11 } }])
  expect(contenuto().getByRole('img', { name: /Campo/ })).toBeVisible()
})

describe('inserire i dati GPS', () => {
  test('il preparatore li inserisce per una seduta svolta e li ritrova nella tabella', async () => {
    const { utente, stato } = apriPagina('/dati/gps', 'serra')
    await utente.click(contenuto().getByRole('link', { name: 'Inserisci i dati' }))
    expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-16')
    for (const [campo, valore] of [['Distanza, km', '8,6'], ['Alta velocità, m', '640'], ['Scatti', '22'], ['Massima, km/h', '30,4']]) await utente.type(contenuto().getByLabelText(`${campo}, Giacomo Neri`), valore)
    await utente.click(contenuto().getByRole('button', { name: 'Salva i dati' }))
    expect(stato().gps.filter(g => g.sedutaId === 'seduta-2026-12-16')).toMatchObject([{ giocatoreId: 'neri', distanzaKm: 8.6, velocitaMax: 30.4 }])
    expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-16')
    expect(contenuto().getByRole('row', { name: /Giacomo Neri 8,6/ })).toBeInTheDocument()
  })
  test('una riga a metà dice di chi è', async () => {
    const { utente, stato } = apriPagina('/dati/gps/inserisci?seduta=seduta-2026-12-16', 'serra'), prima = stato().gps.length
    await utente.type(contenuto().getByLabelText('Scatti, Giacomo Neri'), '22')
    await utente.click(contenuto().getByRole('button', { name: 'Salva i dati' }))
    expect(contenuto().getByText(/^Neri: controlla/)).toBeVisible()
    expect(stato().gps).toHaveLength(prima)
  })
  test('i dati già presenti si correggono partendo da quelli', () => {
    apriPagina('/dati/gps/inserisci?seduta=seduta-2026-12-17', 'serra')
    expect(contenuto().getByLabelText('Distanza, km, Luca Sartori')).toHaveValue('8,4')
  })
  test('si arriva anche dalla seduta; gli altri ruoli non possono', () => {
    apriPagina('/allenamenti/seduta-2026-12-16', 'serra')
    expect(contenuto().getByRole('link', { name: 'Inserisci i dati GPS' })).toBeVisible()
    cleanup()
    apriPagina('/dati/gps/inserisci', 'galli')
    expect(contenuto().getByText('Solo il preparatore atletico può inserire i dati GPS.')).toBeVisible()
  })
})
