import { cleanup, screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))

test('carico e fatica: grafico con unità, tabella alternativa e confronto tra giocatori', async () => {
  const { utente } = apriPagina('/dati', 'giovannone')
  expect(contenuto().getByText('Media per seduta')).toBeVisible()
  expect(contenuto().getAllByText('Vedi i valori in tabella').length).toBeGreaterThan(0)
  expect(contenuto().getAllByRole('link', { name: /Ferrari|Perpetuini/ })).toHaveLength(2)
  await utente.selectOptions(contenuto().getByLabelText('Reparto'), 'Portieri')
  expect(contenuto().queryByRole('link', { name: /Ferrari/ })).toBeNull()
})
test('senza risposte lo dice, non mostra zero', () => {
  apriPagina('/dati', 'giovannone', { ...statoIniziale(), questionari: [] })
  expect(contenuto().getByText('Non ci sono ancora dati.')).toBeVisible()
  expect(contenuto().getAllByText('Nessuna risposta').length).toBeGreaterThan(0)
})
test('GPS: si sceglie la seduta', () => {
  apriPagina('/dati/gps', 'giovannone')
  expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-17')
  expect(contenuto().getByRole('row', { name: /Andrea Arrigoni 8,4/ })).toBeInTheDocument()
})
test('test atletici: solo il preparatore aggiunge un risultato', async () => {
  const { utente, stato } = apriPagina('/dati/test', 'giovannone')
  await utente.selectOptions(contenuto().getByLabelText('Giocatore'), 'Roberto Ferrari')
  await utente.type(contenuto().getByLabelText('Risultato in cm'), '48,5')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi risultato' }))
  expect(stato().test.at(-1)).toMatchObject({ giocatoreId: 'ferrari', prova: 'salto', valore: 48.5 })
  expect(contenuto().getByRole('row', { name: /Roberto Ferrari 48,5/ })).toHaveTextContent('Meglio')
})
test('l’allenatore legge i test ma non li aggiunge', () => {
  apriPagina('/dati/test', 'mazzocchetti')
  expect(contenuto().queryByRole('button', { name: 'Aggiungi risultato' })).toBeNull()
})
test('il giocatore vede i propri dati e nessun compagno', () => {
  apriPagina('/dati', 'arrigoni')
  expect(contenuto().getByRole('heading', { name: 'I miei dati' })).toBeVisible()
  expect(contenuto().getByText('Sprint 30 metri')).toBeVisible()
  expect(contenuto().queryByText(/Ferrari|Perpetuini/)).toBeNull()
})
test('il giocatore non apre le pagine dello staff dall’indirizzo', () => {
  apriPagina('/dati/gps', 'arrigoni')
  expect(contenuto().getByRole('heading', { name: 'I miei dati' })).toBeVisible()
})
test('andamento: il direttore sportivo confronta i 24 giocatori e può ordinarli', async () => {
  const { utente } = apriPagina('/andamento', 'de-nicola')
  const righe = () => within(contenuto().getByRole('table', { name: 'Confronto tra i giocatori' })).getAllByRole('row')
  expect(righe()).toHaveLength(25)
  await utente.selectOptions(contenuto().getByLabelText('Ordina per'), 'Presenze, dal più basso')
  expect(righe()[1]).toHaveTextContent('Formiconi')
})
test('analisi: elenco con avviso sui video e dettaglio con il campo', () => {
  apriPagina('/analisi', 'arrigoni')
  expect(contenuto().getByText('I video non sono inclusi in questa demo.')).toBeVisible()
  expect(contenuto().getByText('Roccaverde: calci d’angolo contro')).toBeVisible()
  expect(contenuto().queryByRole('link', { name: 'Nuova analisi' })).toBeNull()
})
test('il match analyst crea un’analisi', async () => {
  const { utente, stato } = apriPagina('/analisi/nuova', 'montini')
  await utente.type(contenuto().getByLabelText('Titolo'), 'Rimesse laterali')
  await utente.type(contenuto().getByLabelText('Osservazione 1'), 'Cercano sempre il numero 9.')
  await utente.selectOptions(contenuto().getByLabelText('Disposizione in campo'), 'Noi con il 4-3-3')
  await utente.dblClick(contenuto().getByRole('button', { name: 'Condividi' }))
  expect(stato().analisi.filter(a => a.titolo === 'Rimesse laterali')).toMatchObject([{ condivisaCon: 'squadra', campo: { length: 11 } }])
  expect(contenuto().getByRole('img', { name: /Campo/ })).toBeVisible()
})

describe('inserire i dati GPS', () => {
  test('il preparatore li inserisce per una seduta svolta e li ritrova nella tabella', async () => {
    const { utente, stato } = apriPagina('/dati/gps', 'giovannone')
    await utente.click(contenuto().getByRole('link', { name: 'Inserisci i dati' }))
    expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-16')
    for (const [campo, valore] of [['Distanza, km', '8,6'], ['Alta velocità, m', '640'], ['Scatti', '22'], ['Massima, km/h', '30,4']]) await utente.type(contenuto().getByLabelText(`${campo}, Roberto Ferrari`), valore)
    await utente.click(contenuto().getByRole('button', { name: 'Salva i dati' }))
    expect(stato().gps.filter(g => g.sedutaId === 'seduta-2026-12-16')).toMatchObject([{ giocatoreId: 'ferrari', distanzaKm: 8.6, velocitaMax: 30.4 }])
    expect(contenuto().getByLabelText('Seduta')).toHaveValue('seduta-2026-12-16')
    expect(contenuto().getByRole('row', { name: /Roberto Ferrari 8,6/ })).toBeInTheDocument()
  })
  test('una riga a metà dice di chi è', async () => {
    const { utente, stato } = apriPagina('/dati/gps/inserisci?seduta=seduta-2026-12-16', 'giovannone'), prima = stato().gps.length
    await utente.type(contenuto().getByLabelText('Scatti, Roberto Ferrari'), '22')
    await utente.click(contenuto().getByRole('button', { name: 'Salva i dati' }))
    expect(contenuto().getByText(/^Ferrari: controlla/)).toBeVisible()
    expect(stato().gps).toHaveLength(prima)
  })
  test('i dati già presenti si correggono partendo da quelli', () => {
    apriPagina('/dati/gps/inserisci?seduta=seduta-2026-12-17', 'giovannone')
    expect(contenuto().getByLabelText('Distanza, km, Andrea Arrigoni')).toHaveValue('8,4')
  })
  test('si arriva anche dalla seduta; gli altri ruoli non possono', () => {
    apriPagina('/allenamenti/seduta-2026-12-16', 'giovannone')
    expect(contenuto().getByRole('link', { name: 'Inserisci i dati GPS' })).toBeVisible()
    cleanup()
    apriPagina('/dati/gps/inserisci', 'mazzocchetti')
    expect(contenuto().getByText('Solo il preparatore atletico può inserire i dati GPS.')).toBeVisible()
  })
})
