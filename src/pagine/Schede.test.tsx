import { screen, within } from '@testing-library/react'
import { apriPagina } from '../test-aiuti'

/** Tra un esercizio e l’altro passa del tempo: i tocchi troppo vicini sono ignorati. */
const pausa = () => new Promise(f => setTimeout(f, 650))
const contenuto = () => within(screen.getByRole('main'))

test('il giocatore scorre gli esercizi con attrezzatura, attenzioni, passaggi e nota', async () => {
  const { utente, stato } = apriPagina('/schede/sc-1', 'arrigoni')
  expect(contenuto().getByText('Esercizio 1 di 4')).toBeVisible()
  expect(contenuto().getByRole('heading', { name: 'Barbell full squat' })).toBeVisible()
  expect(screen.queryByRole('img')).toBeNull()
  expect(document.querySelector('main figure')).toBeNull()
  for (const t of ['Cosa ti serve', 'Fai attenzione', 'Nota del preparatore', 'Muscoli']) expect(contenuto().getByText(t)).toBeVisible()
  expect(contenuto().getByText(/Parti leggero/)).toBeVisible()
  await utente.click(contenuto().getByRole('button', { name: 'Segna come fatto' }))
  expect(stato().schede[0].fatti.arrigoni).toEqual(['squat-bilanciere'])
  expect(contenuto().getByText('Esercizio 2 di 4')).toBeVisible()
  await utente.click(contenuto().getByRole('button', { name: 'Precedente' }))
  expect(contenuto().getByRole('button', { name: 'Non l’ho fatto' })).toBeVisible()
})
test('finita la scheda compare la conferma', async () => {
  const { utente } = apriPagina('/schede/sc-2', 'arrigoni')
  for (let i = 0; i < 3; i++) { await utente.click(contenuto().getByRole('button', { name: 'Segna come fatto' })); await pausa() }
  expect(contenuto().getByText('Scheda completata')).toBeVisible()
})
test('il preparatore filtra il catalogo, compone la scheda e la assegna', async () => {
  const { utente, stato } = apriPagina('/schede/nuova', 'giovannone')
  await utente.type(contenuto().getByLabelText('Nome della scheda'), 'Adduttori')
  await utente.type(contenuto().getByLabelText('Cerca un esercizio'), 'adduttori')
  const prima = contenuto().getAllByRole('button', { name: /^Aggiungi/ })
  expect(prima.length).toBeLessThan(10)
  await utente.click(prima[0])
  expect(contenuto().getByLabelText('Serie')).toHaveValue(3)
  await utente.click(contenuto().getByLabelText(/Roberto Ferrari/))
  await utente.dblClick(contenuto().getByRole('button', { name: 'Assegna la scheda' }))
  expect(stato().schede.filter(x => x.nome === 'Adduttori')).toMatchObject([{ assegnataA: ['ferrari'], voci: [{ serie: 3 }] }])
})
test('una scheda incompleta spiega cosa manca', async () => {
  const { utente } = apriPagina('/schede/nuova', 'giovannone')
  await utente.click(contenuto().getByRole('button', { name: 'Assegna la scheda' }))
  expect(contenuto().getByText('Dai un nome alla scheda')).toBeVisible()
})
test('il preparatore vede chi ha completato la scheda', () => {
  apriPagina('/schede/sc-1', 'giovannone')
  expect(contenuto().getByText(/Luca Mercuri/).closest('li')).toHaveTextContent('Completata')
  expect(contenuto().getByText(/Flavio Tataranni/).closest('li')).toHaveTextContent('1 su 4')
})
test('l’allenatore vede le schede ma non può crearne', () => {
  apriPagina('/schede', 'mazzocchetti')
  expect(contenuto().queryByRole('link', { name: 'Nuova scheda' })).toBeNull()
  expect(contenuto().getByText('Forza gambe')).toBeVisible()
})
test('i crediti citano il dataset e la sua licenza', () => {
  apriPagina('/crediti', 'arrigoni')
  expect(contenuto().getByText(/Hasan Emir Yıldırım/)).toBeVisible()
})
test('due tocchi rapidi segnano un solo esercizio, e il successivo si legge dal titolo', async () => {
  const { utente, stato } = apriPagina('/schede/sc-1', 'arrigoni')
  await utente.dblClick(contenuto().getByRole('button', { name: 'Segna come fatto' }))
  expect(stato().schede[0].fatti.arrigoni).toEqual(['squat-bilanciere'])
  expect(contenuto().getByRole('heading', { level: 1 })).toHaveFocus()
  expect(screen.getByText(/^Fatto: Barbell full squat/)).toBeVisible()
})
