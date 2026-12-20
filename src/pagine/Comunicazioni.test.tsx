import { screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { confermaLettura, inviaComunicazione } from '../dominio/comunicazioni'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))
const dove = () => screen.getByTestId('dove').textContent

test('un giocatore può scegliere solo le sue sette persone', () => {
  apriPagina('/comunicazioni/nuova', 'arrigoni')
  const opzioni = within(contenuto().getByLabelText('A chi')).getAllByRole('option').map(o => o.textContent)
  expect(opzioni).toHaveLength(8)
  expect(opzioni.join()).toContain('Chiara Longo')
  expect(opzioni.join()).not.toMatch(/De Nicola|squadra/i)
})
test('"Ho letto" toglie la comunicazione importante dalle cose da leggere', async () => {
  const { utente, stato } = apriPagina('/comunicazioni/c-foto', 'arrigoni')
  await utente.click(contenuto().getByRole('button', { name: 'Ho letto' }))
  expect(stato().comunicazioni.find(c => c.id === 'c-foto')!.letture.arrigoni).toBeDefined()
  expect(contenuto().queryByRole('button', { name: 'Ho letto' })).toBeNull()
  expect(contenuto().getByText(/Hai confermato la lettura/)).toBeVisible()
})
test('aprire una comunicazione normale la segna letta', () => {
  const { stato } = apriPagina('/comunicazioni/c-video', 'arrigoni')
  expect(stato().comunicazioni.find(c => c.id === 'c-video')!.letture.arrigoni).toBeDefined()
})
test('chi ha inviato vede quanti hanno letto, chi manca, e può sollecitare', async () => {
  const { utente, stato } = apriPagina('/comunicazioni/c-foto', 'de-luca')
  expect(contenuto().getByText('Letta da 21 su 24')).toBeVisible()
  expect(contenuto().getByText(/Arrigoni/)).toBeInTheDocument()
  await utente.click(contenuto().getByRole('button', { name: 'Sollecita chi manca' }))
  expect(stato().notifiche.filter(n => n.testo.startsWith('Da leggere: Foto'))).toHaveLength(3)
})
test('quando hanno letto tutti non si può sollecitare', () => {
  const letta = ['arrigoni', 'iaccarino', 'melloni'].reduce((s, id) => confermaLettura(s, id, 'c-foto'), statoIniziale())
  apriPagina('/comunicazioni/c-foto', 'de-luca', letta)
  expect(contenuto().getByText('Letta da 24 su 24')).toBeVisible()
  expect(contenuto().queryByRole('button', { name: /Sollecita/ })).toBeNull()
})
test('due clic rapidi su Invia creano una sola comunicazione', async () => {
  const { utente, stato } = apriPagina('/comunicazioni/nuova', 'de-luca')
  await utente.selectOptions(contenuto().getByLabelText('A chi'), 'Tutta la squadra')
  await utente.type(contenuto().getByLabelText('Oggetto'), 'Ritrovo alle 13:30')
  await utente.type(contenuto().getByLabelText('Messaggio'), 'Puntuali')
  await utente.click(contenuto().getByLabelText(/Importante/))
  await utente.dblClick(contenuto().getByRole('button', { name: 'Invia' }))
  expect(stato().comunicazioni.filter(c => c.oggetto === 'Ritrovo alle 13:30')).toMatchObject([{ importante: true, destinazione: { gruppo: 'squadra' } }])
  expect(dove()).toBe('/comunicazioni?scheda=inviate')
})
test('con campi vuoti spiega cosa manca e non perde il testo', async () => {
  const { utente, stato } = apriPagina('/comunicazioni/nuova', 'de-luca')
  await utente.type(contenuto().getByLabelText('Messaggio'), 'Testo già scritto')
  await utente.click(contenuto().getByRole('button', { name: 'Invia' }))
  expect(contenuto().getByText('Scegli a chi scrivere')).toBeVisible()
  expect(contenuto().getByText('Scrivi l’oggetto')).toBeVisible()
  expect(contenuto().getByLabelText('Messaggio')).toHaveValue('Testo già scritto')
  expect(stato().comunicazioni).toHaveLength(10)
})
test('chi scrive alla squadra sa che il team manager è in copia', async () => {
  const { utente } = apriPagina('/comunicazioni/nuova', 'mazzocchetti')
  await utente.selectOptions(contenuto().getByLabelText('A chi'), 'Tutta la squadra')
  expect(contenuto().getByText(/Luigi De Luca, Team manager, riceve una copia/)).toBeVisible()
})
test('il link "scrivi a" prepara il destinatario, se è permesso', () => {
  apriPagina('/comunicazioni/nuova?a=longo', 'arrigoni')
  expect(contenuto().getByLabelText('A chi')).toHaveValue('p:longo')
})
test('filtro "Da leggere" e ricerca, con un testo utile quando non c’è nulla', async () => {
  const { utente } = apriPagina('/comunicazioni', 'arrigoni')
  const titoli = () => contenuto().queryAllByRole('listitem').length
  const tutte = titoli()
  await utente.click(contenuto().getByLabelText('Solo da leggere'))
  expect(titoli()).toBe(3)
  expect(titoli()).toBeLessThan(tutte)
  await utente.type(contenuto().getByLabelText('Cerca'), 'zzz')
  expect(contenuto().getByText(/Nessuna comunicazione corrisponde/)).toBeVisible()
})
test('le comunicazioni importanti non lette stanno in cima anche se sono più vecchie', () => {
  apriPagina('/comunicazioni', 'arrigoni')
  expect(contenuto().getAllByRole('listitem')[0]).toHaveTextContent('Foto ufficiali')
})
test('il destinatario risponde al mittente', async () => {
  const { utente, stato } = apriPagina('/comunicazioni/c-video', 'arrigoni')
  await utente.type(contenuto().getByLabelText('La tua risposta'), 'Vista, grazie')
  await utente.click(contenuto().getByRole('button', { name: 'Rispondi' }))
  expect(stato().comunicazioni.find(c => c.id === 'c-video')!.risposte).toMatchObject([{ autoreId: 'arrigoni', testo: 'Vista, grazie' }])
  expect(contenuto().getByText('Vista, grazie')).toBeVisible()
  expect(contenuto().getByLabelText('La tua risposta')).toHaveValue('')
})
test('una comunicazione che non si può vedere non mostra nulla', () => {
  apriPagina('/comunicazioni/c-mercato', 'arrigoni')
  expect(contenuto().getByText('Questa comunicazione non c’è, o non è per te.')).toBeVisible()
})
test('cambiare ruolo con una comunicazione aperta non la segna letta per la nuova persona', async () => {
  const s = inviaComunicazione(statoIniziale(), 'de-luca', { destinazione: { tipo: 'gruppo', gruppo: 'squadra' }, oggetto: 'Pullman', testo: 'Parte alle 9', importante: false })
  const { utente, stato } = apriPagina(`/comunicazioni/${s.comunicazioni[0].id}`, 'de-luca', s)
  await utente.selectOptions(screen.getAllByLabelText('Stai guardando come')[0], 'giocatore')
  expect(dove()).toBe('/oggi')
  expect(stato().comunicazioni.find(c => c.oggetto === 'Pullman')!.letture).toEqual({})
})
test('un sollecito ripetuto subito dice che è già partito', async () => {
  const { utente } = apriPagina('/comunicazioni/c-foto', 'de-luca')
  const bottone = contenuto().getByRole('button', { name: 'Sollecita chi manca' })
  await utente.click(bottone); await utente.click(bottone)
  expect(screen.getByText('Sollecito già inviato poco fa')).toBeVisible()
})
