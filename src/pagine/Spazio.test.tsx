import { screen, within } from '@testing-library/react'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))

test('lo spazio interno mostra solo i messaggi della propria area', () => {
  apriPagina('/spazio', 'mazzocchetti')
  expect(contenuto().getByRole('heading', { name: 'Spazio staff' })).toBeVisible()
  expect(contenuto().getByText(/partire con il 4-3-3/)).toBeVisible()
  expect(contenuto().queryByText(/cassa per la musica/)).toBeNull()
})
test('si scrive e si risponde', async () => {
  const { utente, stato } = apriPagina('/spazio', 'arrigoni')
  await utente.type(contenuto().getByLabelText('Nuovo messaggio'), 'Io porto i palloni')
  await utente.click(contenuto().getByRole('button', { name: 'Pubblica' }))
  expect(contenuto().getByText('Io porto i palloni')).toBeVisible()
  await utente.click(contenuto().getAllByRole('button', { name: 'Rispondi' }).at(-1)!)
  await utente.type(contenuto().getByLabelText('Risposta'), 'Ok')
  await utente.click(contenuto().getByRole('button', { name: 'Invia risposta' }))
  expect(stato().messaggi.at(-1)).toMatchObject({ testo: 'Ok', autoreId: 'arrigoni', area: 'spogliatoio', rispostaA: expect.any(String) })
})
test('un messaggio vuoto non parte e viene spiegato', async () => {
  const { utente, stato } = apriPagina('/spazio', 'longo')
  const prima = stato().messaggi.length
  await utente.click(contenuto().getByRole('button', { name: 'Pubblica' }))
  expect(contenuto().getByText('Scrivi un messaggio')).toBeVisible()
  expect(stato().messaggi).toHaveLength(prima)
})
