import { cleanup, screen, within } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { consigliaPortiere, pubblicaConvocazioni } from '../dominio/convocazioni'
import { fissaVisita, segnalaFastidio } from '../dominio/medica'
import { annullaSeduta, salvaSeduta } from '../dominio/allenamenti'
import { apriPagina } from '../test-aiuti'

const contenuto = () => within(screen.getByRole('main'))
const FASTIDIO = { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: 'nota-segreta' } as const
const conSegnalazione = () => segnalaFastidio(statoIniziale(), 'sartori', FASTIDIO)
const riepilogo = () => [...document.querySelectorAll('main .riepilogo b')].map(b => b.textContent)
const titoli = () => contenuto().getAllByRole('heading').map(h => h.textContent)

describe('Oggi', () => {
  test('l’allenatore vede 20, 2, 2 e dopo una segnalazione 19, 3, 2 senza dettagli medici', () => {
    apriPagina('/oggi', 'galli')
    expect(riepilogo()).toEqual(['20', '2', '2'])
  })
  test('dopo la segnalazione Sartori compare a rischio, in attesa', () => {
    apriPagina('/oggi', 'galli', fissaVisita(conSegnalazione(), 'longo', { giocatoreId: 'sartori', quando: '2026-12-17T17:00', motivo: 'motivo-segreto' }))
    expect(riepilogo()).toEqual(['19', '3', '2'])
    const riga = contenuto().getByRole('link', { name: /Luca Sartori/ })
    expect(riga).toHaveTextContent('In attesa del fisioterapista')
    expect(riga).toHaveTextContent('Visita oggi alle 17:00')
    expect(document.body.textContent).not.toMatch(/ginocchio|segret/i)
  })
  test('il giocatore vede prima la comunicazione importante, poi il questionario', () => {
    apriPagina('/oggi', 'sartori')
    expect(titoli().slice(0, 3)).toEqual(['Ciao Luca', 'Foto ufficiali sabato alle 9:15', 'Com’è andato l’allenamento?'])
    expect(contenuto().getByText('Prossimo impegno')).toBeVisible()
  })
  test('"Ho letto" funziona anche da Oggi', async () => {
    const { utente } = apriPagina('/oggi', 'sartori')
    await utente.click(contenuto().getByRole('button', { name: 'Ho letto' }))
    expect(contenuto().queryByText('Foto ufficiali sabato alle 9:15')).toBeNull()
  })
  test.each([
    ['marchetti', ['Condizione della rosa', 'Fermi', 'Da leggere']],
    ['riva', ['In attesa di lettura', 'Prossimi impegni', 'Disponibilità']],
    ['testa', ['Chi è disponibile', 'Fatica segnalata']],
    ['poli', ['I tuoi portieri', 'Prossime sedute dei portieri', 'Chi consigli per domenica?']],
    ['serra', ['Fatica segnalata', 'Schede assegnate', 'Chi è disponibile']],
    ['motta', ['Prossima partita', 'Analisi condivise']],
    ['longo', ['Da gestire', 'Visite di oggi', 'A rischio o fermi']],
    ['leone', ['Com’è andato l’allenamento?', 'Prossimo impegno']],
  ])('%s trova in primo piano %j', (chi, attesi) => {
    apriPagina('/oggi', chi)
    for (const t of attesi) expect(titoli()).toContain(t)
  })
  test('il team manager vede chi non ha ancora letto', () => {
    apriPagina('/oggi', 'riva')
    expect(contenuto().getByRole('link', { name: /Foto ufficiali/ })).toHaveTextContent('Letta da 21 su 24')
  })
})

describe('Squadra', () => {
  test('filtri per reparto e stato', async () => {
    const { utente } = apriPagina('/squadra/rosa', 'galli')
    expect(contenuto().getAllByRole('listitem')).toHaveLength(24)
    await utente.selectOptions(contenuto().getByLabelText('Reparto'), 'Difensori')
    expect(contenuto().getAllByRole('listitem')).toHaveLength(8)
    await utente.selectOptions(contenuto().getByLabelText('Stato'), 'Fermo')
    expect(contenuto().getAllByRole('listitem')).toHaveLength(1)
    await utente.selectOptions(contenuto().getByLabelText('Reparto'), 'Portieri')
    expect(contenuto().getByText('Nessun giocatore con questi filtri.')).toBeVisible()
  })
  test('la scheda mostra lo stato e mai la diagnosi', () => {
    apriPagina('/squadra/vitale', 'marchetti')
    expect(contenuto().getByRole('heading', { name: 'Riccardo Vitale' })).toBeVisible()
    expect(contenuto().getByText(/Rientro previsto domenica 10 gennaio/)).toBeVisible()
    expect(document.body.textContent).not.toMatch(/coscia|scatto|Ecografia|isometrici/)
  })
  test('si può scrivere al giocatore solo se il ruolo lo permette', () => {
    apriPagina('/squadra/vitale', 'poli')
    expect(contenuto().queryByRole('link', { name: 'Scrivi' })).toBeNull()
  })
  test('un giocatore sconosciuto non rompe la pagina', () => {
    apriPagina('/squadra/nessuno', 'galli')
    expect(contenuto().getByText('Giocatore non trovato.')).toBeVisible()
  })
})

describe('Convocazioni', () => {
  test('convocare un giocatore a rischio avvisa ma non blocca', async () => {
    const { utente, stato } = apriPagina('/convocazioni', 'galli', conSegnalazione())
    expect(contenuto().getByText(/Hai scelto giocatori a rischio o fermi: Luca Sartori/)).toBeVisible()
    await utente.click(contenuto().getByLabelText(/Simone Morelli/))
    expect(contenuto().getByText(/Simone Morelli, Luca Sartori/)).toBeVisible()
    await utente.dblClick(contenuto().getByRole('button', { name: 'Pubblica' }))
    expect(stato().convocazione).toMatchObject({ pubblicata: expect.any(String), convocati: expect.arrayContaining(['morelli', 'sartori']) })
    expect(stato().comunicazioni.filter(c => c.oggetto === 'Convocati per domenica')).toHaveLength(1)
    expect(contenuto().getByText(/Pubblicata/)).toBeVisible()
  })
  test('la bozza si salva senza avvisare nessuno', async () => {
    const { utente, stato } = apriPagina('/convocazioni', 'galli')
    await utente.click(contenuto().getByLabelText(/Pietro Orlandi/))
    await utente.click(contenuto().getByRole('button', { name: 'Salva bozza' }))
    expect(stato().convocazione.convocati).not.toContain('orlandi')
    expect(stato().comunicazioni).toHaveLength(10)
  })
  test('l’allenatore legge il portiere consigliato', () => {
    apriPagina('/convocazioni', 'galli', consigliaPortiere(statoIniziale(), 'poli', 'orlandi'))
    expect(contenuto().getByText(/Dario Poli consiglia Pietro Orlandi in porta/)).toBeVisible()
  })
  test('l’allenatore dei portieri lo indica da qui', async () => {
    const { utente, stato } = apriPagina('/convocazioni', 'poli')
    await utente.click(contenuto().getByRole('radio', { name: 'Tommaso Bassi' }))
    await utente.click(contenuto().getByRole('button', { name: 'Invia il consiglio' }))
    expect(stato().convocazione.portiereConsigliato).toBe('bassi')
  })
  test('il giocatore vede la lista solo dopo la pubblicazione', () => {
    apriPagina('/convocazioni', 'sartori')
    expect(contenuto().getByText(/non sono ancora state pubblicate/)).toBeVisible()
  })
  test('a lista pubblicata il giocatore sa subito se è convocato', () => {
    apriPagina('/convocazioni', 'sartori', pubblicaConvocazioni(statoIniziale(), 'galli'))
    expect(contenuto().getByText('Sei tra i convocati')).toBeVisible()
    expect(contenuto().getByText('Tommaso Bassi')).toBeVisible()
  })
  test('a lista pubblicata lo staff vede chi nel frattempo è a rischio, i giocatori no', () => {
    const s = segnalaFastidio(pubblicaConvocazioni(statoIniziale(), 'galli'), 'sartori', { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: '' })
    for (const chi of ['galli', 'testa']) {
      apriPagina('/convocazioni', chi, s)
      expect(contenuto().getByText(/giocatori a rischio o fermi: Luca Sartori/)).toBeVisible()
      expect(contenuto().getByText('A rischio')).toBeVisible()
      cleanup()
    }
    apriPagina('/convocazioni', 'neri', s)
    expect(contenuto().queryByText(/a rischio/i)).toBeNull()
  })
  test('con la partita annullata la pagina lo dice e non si pubblica', () => {
    const iniziale = statoIniziale(), s = annullaSeduta(iniziale, 'galli', iniziale.convocazione.partitaId)
    for (const chi of ['galli', 'poli', 'sartori']) {
      apriPagina('/convocazioni', chi, s)
      expect(contenuto().getByText(/Questa partita è stata annullata/)).toBeVisible()
      expect(contenuto().queryByRole('button')).toBeNull()
      cleanup()
    }
  })
  test('modificando una lista già pubblicata l’allenatore sa che la bozza la ritira', async () => {
    const { utente } = apriPagina('/convocazioni', 'galli', pubblicaConvocazioni(statoIniziale(), 'galli'))
    await utente.click(contenuto().getByRole('button', { name: 'Modifica la lista' }))
    expect(contenuto().getByText(/la squadra non la vede più/)).toBeVisible()
  })
})

test('una seduta appena creata compare tra i prossimi impegni', () => {
  const s = salvaSeduta(statoIniziale(), 'galli', { tipo: 'allenamento', titolo: 'Seduta serale', inizio: '2026-12-17T18:00', durataMin: 45, luogo: 'Campo 2', programma: '', partecipanti: 'squadra' })
  apriPagina('/oggi', 'neri', s)
  expect(contenuto().getByText('Seduta serale')).toBeVisible()
})
