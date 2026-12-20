import { cleanup, screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))
const DOMANI = '/allenamenti/seduta-2026-12-18'
const programma = (nome = 'Programma') => within(contenuto().getByRole('region', { name: nome }))

test('il giocatore legge il programma in ordine, con gli orari', () => {
  apriPagina(DOMANI, 'arrigoni')
  const voci = programma().getAllByRole('listitem')
  expect(voci[0]).toHaveTextContent(/10:00.*Riscaldamento.*10 min/)
  expect(voci[1]).toHaveTextContent(/10:10.*Esercitazione tattica/)
  expect(contenuto().queryByText('Programma dei portieri')).toBeNull()
  expect(contenuto().queryByRole('link', { name: /programma/i })).toBeNull()
})
test('portieri, staff, fisioterapista e dirigenza leggono anche il programma dei portieri', () => {
  for (const chi of ['mercorelli', 'mazzocchetti', 'giovannone', 'longo', 'de-nicola', 'de-luca']) {
    apriPagina(DOMANI, chi)
    expect(programma('Programma dei portieri').getByText('Tiri da fuori')).toBeVisible()
    cleanup()
  }
})
test('ognuno modifica solo il programma che gli spetta', () => {
  const link = (chi: string) => { apriPagina(DOMANI, chi); const l = contenuto().queryAllByRole('link', { name: /^Modifica il programma/ }).map(a => a.textContent); cleanup(); return l }
  expect(link('mazzocchetti')).toEqual(['Modifica il programma'])
  expect(link('giovannone')).toEqual(['Modifica il programma'])
  expect(link('di-quinzio')).toEqual(['Modifica il programma dei portieri'])
  expect(link('de-luca')).toEqual([])
})
test('il team manager non apre il programma neppure dall’indirizzo', () => {
  apriPagina(`${DOMANI}/programma`, 'de-luca')
  expect(contenuto().queryByRole('button', { name: 'Salva il programma' })).toBeNull()
  expect(contenuto().getByText(/Il tuo ruolo non può modificare questo programma/)).toBeVisible()
})
test('l’allenatore sceglie un’esercitazione, la sposta, imposta la durata e salva', async () => {
  const { utente, stato } = apriPagina(`${DOMANI}/programma`, 'mazzocchetti')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi Possessi' }))
  const voce = () => within(contenuto().getByRole('group', { name: /Possessi/ }))
  await utente.clear(voce().getByLabelText('Minuti'))
  await utente.type(voce().getByLabelText('Minuti'), '20')
  await utente.type(voce().getByLabelText('Nota'), 'Due tocchi')
  for (let i = 0; i < 4; i++) await utente.click(voce().getByRole('button', { name: 'Sposta su Possessi' }))
  expect(contenuto().getByText(/80 minuti su 60/)).toBeVisible()
  await utente.click(contenuto().getByRole('button', { name: 'Salva il programma' }))
  const p = stato().sedute.find(x => x.id === 'seduta-2026-12-18')!.programma
  expect(p.map(b => b.attivita).slice(0, 3)).toEqual(['riscaldamento', 'possessi', 'tattica'])
  expect(p[1]).toMatchObject({ durataMin: 20, nota: 'Due tocchi', autoreId: 'mazzocchetti' })
  expect(screen.getByTestId('dove')).toHaveTextContent(DOMANI)
})
test('il preparatore vede di chi è ogni blocco e aggiunge il suo', async () => {
  const { utente, stato } = apriPagina(`${DOMANI}/programma`, 'giovannone')
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi Lavoro atletico' }))
  await utente.click(contenuto().getByRole('button', { name: 'Togli Partitella' }))
  await utente.click(contenuto().getByRole('button', { name: 'Salva il programma' }))
  expect(stato().sedute.find(x => x.id === 'seduta-2026-12-18')!.programma.at(-1)).toMatchObject({ attivita: 'lavoro-atletico', autoreId: 'giovannone' })
  expect(programma().getByText(/Con Luca Giovannone/)).toBeVisible()
})
test('l’allenatore dei portieri usa le sue esercitazioni', async () => {
  const { utente, stato } = apriPagina(`${DOMANI}/programma-portieri`, 'di-quinzio')
  expect(contenuto().queryByRole('button', { name: 'Aggiungi Torneino' })).toBeNull()
  await utente.click(contenuto().getByRole('button', { name: 'Aggiungi Uscite alte' }))
  await utente.click(contenuto().getByRole('button', { name: 'Salva il programma' }))
  expect(stato().sedute.find(x => x.id === 'seduta-2026-12-18')!.programmaPortieri.at(-1)).toMatchObject({ attivita: 'uscite-alte', autoreId: 'di-quinzio' })
})
test('una durata vuota spiega cosa correggere', async () => {
  const { utente } = apriPagina(`${DOMANI}/programma`, 'mazzocchetti')
  await utente.clear(contenuto().getAllByLabelText('Minuti')[0])
  await utente.click(contenuto().getByRole('button', { name: 'Salva il programma' }))
  expect(contenuto().getByText(/Controlla la durata/)).toBeVisible()
})
test('senza programma il giocatore lo sa e lo staff può impostarlo', () => {
  const s = statoIniziale(), vuoto = { ...s, sedute: s.sedute.map(x => x.id === 'seduta-2026-12-18' ? { ...x, programma: [] } : x) }
  apriPagina(DOMANI, 'arrigoni', vuoto)
  expect(programma().getByText('Il programma non è ancora pronto.')).toBeVisible()
  cleanup()
  apriPagina(DOMANI, 'mazzocchetti', vuoto)
  expect(contenuto().getByRole('link', { name: 'Imposta il programma' })).toBeVisible()
})

describe('squadre', () => {
  test('l’allenatore parte da una divisione pronta, la corregge e la salva', async () => {
    const { utente, stato } = apriPagina(`${DOMANI}/programma`, 'mazzocchetti')
    await utente.click(within(contenuto().getByRole('group', { name: /Esercitazione tattica/ })).getByRole('button', { name: 'Crea le squadre' }))
    const f = within(screen.getByRole('dialog', { name: 'Squadre' }))
    expect(f.getByText('Squadra A: 10. Squadra B: 10.')).toBeVisible()
    expect(f.queryByLabelText(/Formiconi/)).toBeNull()
    expect(f.getByLabelText(/Lorenzo Pulsoni/)).toHaveValue('')
    await utente.click(f.getByRole('radio', { name: '3' }))
    await utente.click(f.getByRole('button', { name: 'Dividi in modo equilibrato' }))
    await utente.selectOptions(f.getByLabelText(/Lorenzo Pulsoni/), 'Squadra C')
    await utente.click(f.getByRole('button', { name: 'Usa queste squadre' }))
    await utente.click(contenuto().getByRole('button', { name: 'Salva il programma' }))
    const b = stato().sedute.find(x => x.id === 'seduta-2026-12-18')!.programma[1]
    expect(b.squadre).toHaveLength(3)
    expect(b.squadre[2]).toContain('pulsoni')
    expect(b.squadre.flat()).toHaveLength(21)
  })
  test('il preparatore non può crearle', () => {
    apriPagina(`${DOMANI}/programma`, 'giovannone')
    expect(contenuto().queryByRole('button', { name: /le squadre/ })).toBeNull()
  })
  test('il giocatore trova subito la sua squadra; lo staff vede chi nel frattempo si è fermato', () => {
    apriPagina(DOMANI, 'arrigoni')
    expect(programma().getByText(/Sei nella squadra [AB]/)).toBeVisible()
    cleanup()
    const s = statoIniziale()
    apriPagina(DOMANI, 'mazzocchetti', { ...s, statiFisici: s.statiFisici.map(f => f.giocatoreId === 'arrigoni' ? { ...f, stato: 'fermo', rientro: '2026-12-30' } : f) })
    expect(programma().getByText(/Non più disponibili: Andrea Arrigoni/)).toBeVisible()
  })
})
