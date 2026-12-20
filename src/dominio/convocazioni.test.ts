import { statoIniziale } from '../dati/iniziale'
import { annullaSeduta } from './allenamenti'
import { consigliaPortiere, impostaConvocati, pubblicaConvocazioni } from './convocazioni'
import { ErrorePermesso } from './permessi'
import { vistaPer } from './vista'

const s = statoIniziale()

test('solo l’allenatore sceglie e pubblica i convocati', () => {
  expect(impostaConvocati(s, 'mazzocchetti', ['mercorelli', 'arrigoni']).convocazione.convocati).toEqual(['mercorelli', 'arrigoni'])
  expect(() => impostaConvocati(s, 'clemente', ['mercorelli'])).toThrow(ErrorePermesso)
  expect(() => pubblicaConvocazioni(s, 'clemente')).toThrow(ErrorePermesso)
  expect(() => impostaConvocati(s, 'mazzocchetti', ['longo'])).toThrow()
})
test('pubblicare avvisa la squadra con una comunicazione importante', () => {
  const d = pubblicaConvocazioni(s, 'mazzocchetti')
  expect(d.convocazione.pubblicata).toBe(s.ora)
  expect(d.comunicazioni[0]).toMatchObject({ mittenteId: 'mazzocchetti', importante: true, oggetto: 'Convocati per domenica' })
  expect(d.comunicazioni[0].destinatari).toHaveLength(24)
  expect(d.comunicazioni[0].testo).toContain('Arrigoni')
  expect(vistaPer(d, 'arrigoni').convocazione!.convocati).toContain('arrigoni')
})
test('senza convocati non si pubblica; una modifica riporta la lista in bozza', () => {
  expect(() => pubblicaConvocazioni(impostaConvocati(s, 'mazzocchetti', []), 'mazzocchetti')).toThrow('Scegli almeno un giocatore')
  expect(impostaConvocati(pubblicaConvocazioni(s, 'mazzocchetti'), 'mazzocchetti', ['mercorelli']).convocazione.pubblicata).toBeUndefined()
})
test('l’allenatore dei portieri consiglia un portiere e avvisa l’allenatore', () => {
  const d = consigliaPortiere(s, 'di-quinzio', 'conicella')
  expect(d.convocazione.portiereConsigliato).toBe('conicella')
  expect(d.notifiche[0]).toMatchObject({ perId: 'mazzocchetti', testo: 'Di Quinzio consiglia Conicella in porta' })
  expect(() => consigliaPortiere(s, 'di-quinzio', 'arrigoni')).toThrow('Scegli un portiere')
  expect(() => consigliaPortiere(s, 'mazzocchetti', 'conicella')).toThrow(ErrorePermesso)
})
test('con la partita annullata non si pubblica e non si consiglia il portiere', () => {
  const d = annullaSeduta(s, 'mazzocchetti', s.convocazione.partitaId)
  expect(() => pubblicaConvocazioni(d, 'mazzocchetti')).toThrow('La partita è stata annullata')
  expect(() => consigliaPortiere(d, 'di-quinzio', 'conicella')).toThrow('La partita è stata annullata')
})
test('una lista ripubblicata si distingue dalla prima; la stessa lista non riparte', () => {
  const una = pubblicaConvocazioni(s, 'mazzocchetti')
  expect(impostaConvocati(una, 'mazzocchetti', [...s.convocazione.convocati].reverse())).toBe(una)
  const due = pubblicaConvocazioni(impostaConvocati(una, 'mazzocchetti', ['mercorelli', 'arrigoni']), 'mazzocchetti')
  expect(due.comunicazioni[0].oggetto).toBe('Convocazioni aggiornate per domenica')
  expect(due.comunicazioni).toHaveLength(s.comunicazioni.length + 2)
})
