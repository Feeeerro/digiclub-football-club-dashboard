import { statoIniziale } from '../dati/iniziale'
import { annullaSeduta } from './allenamenti'
import { consigliaPortiere, impostaConvocati, pubblicaConvocazioni } from './convocazioni'
import { ErrorePermesso } from './permessi'
import { vistaPer } from './vista'

const s = statoIniziale()

test('solo l’allenatore sceglie e pubblica i convocati', () => {
  expect(impostaConvocati(s, 'galli', ['bassi', 'sartori']).convocazione.convocati).toEqual(['bassi', 'sartori'])
  expect(() => impostaConvocati(s, 'testa', ['bassi'])).toThrow(ErrorePermesso)
  expect(() => pubblicaConvocazioni(s, 'testa')).toThrow(ErrorePermesso)
  expect(() => impostaConvocati(s, 'galli', ['longo'])).toThrow()
})
test('pubblicare avvisa la squadra con una comunicazione importante', () => {
  const d = pubblicaConvocazioni(s, 'galli')
  expect(d.convocazione.pubblicata).toBe(s.ora)
  expect(d.comunicazioni[0]).toMatchObject({ mittenteId: 'galli', importante: true, oggetto: 'Convocati per domenica' })
  expect(d.comunicazioni[0].destinatari).toHaveLength(24)
  expect(d.comunicazioni[0].testo).toContain('Sartori')
  expect(vistaPer(d, 'sartori').convocazione!.convocati).toContain('sartori')
})
test('senza convocati non si pubblica; una modifica riporta la lista in bozza', () => {
  expect(() => pubblicaConvocazioni(impostaConvocati(s, 'galli', []), 'galli')).toThrow('Scegli almeno un giocatore')
  expect(impostaConvocati(pubblicaConvocazioni(s, 'galli'), 'galli', ['bassi']).convocazione.pubblicata).toBeUndefined()
})
test('l’allenatore dei portieri consiglia un portiere e avvisa l’allenatore', () => {
  const d = consigliaPortiere(s, 'poli', 'orlandi')
  expect(d.convocazione.portiereConsigliato).toBe('orlandi')
  expect(d.notifiche[0]).toMatchObject({ perId: 'galli', testo: 'Poli consiglia Orlandi in porta' })
  expect(() => consigliaPortiere(s, 'poli', 'sartori')).toThrow('Scegli un portiere')
  expect(() => consigliaPortiere(s, 'galli', 'orlandi')).toThrow(ErrorePermesso)
})
test('con la partita annullata non si pubblica e non si consiglia il portiere', () => {
  const d = annullaSeduta(s, 'galli', s.convocazione.partitaId)
  expect(() => pubblicaConvocazioni(d, 'galli')).toThrow('La partita è stata annullata')
  expect(() => consigliaPortiere(d, 'poli', 'orlandi')).toThrow('La partita è stata annullata')
})
test('una lista ripubblicata si distingue dalla prima; la stessa lista non riparte', () => {
  const una = pubblicaConvocazioni(s, 'galli')
  expect(impostaConvocati(una, 'galli', [...s.convocazione.convocati].reverse())).toBe(una)
  const due = pubblicaConvocazioni(impostaConvocati(una, 'galli', ['bassi', 'sartori']), 'galli')
  expect(due.comunicazioni[0].oggetto).toBe('Convocazioni aggiornate per domenica')
  expect(due.comunicazioni).toHaveLength(s.comunicazioni.length + 2)
})
