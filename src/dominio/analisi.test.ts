import { statoIniziale } from '../dati/iniziale'
import { gruppiAnalisi, salvaAnalisi } from './analisi'
import { ErrorePermesso } from './permessi'

const s = statoIniziale()
const d = { titolo: 'Punizioni', tema: 'avversaria', condivisaCon: 'portieri', momenti: [{ minuto: '10', testo: 'Barriera larga' }, { minuto: '', testo: ' ' }], campo: [] } as const
const x = (altro = {}) => ({ ...structuredClone(d), ...altro }) as unknown as Parameters<typeof salvaAnalisi>[2]

test('match analyst e allenatore dei portieri condividono analisi e avvisano chi le riceve', () => {
  const n = salvaAnalisi(s, 'di-quinzio', x())
  expect(n.analisi.at(-1)).toMatchObject({ autoreId: 'di-quinzio', titolo: 'Punizioni', momenti: [{ minuto: '10', testo: 'Barriera larga' }] })
  expect(n.notifiche.slice(0, 2).map(y => y.perId).sort()).toEqual(['conicella', 'mercorelli'])
  expect(salvaAnalisi(s, 'montini', x({ condivisaCon: 'squadra' })).analisi).toHaveLength(4)
})
test('l’allenatore dei portieri non condivide con tutta la squadra; gli altri ruoli non scrivono analisi', () => {
  expect(gruppiAnalisi('di-quinzio', s)).toEqual(['portieri', 'staff-tecnico'])
  expect(() => salvaAnalisi(s, 'di-quinzio', x({ condivisaCon: 'squadra' }))).toThrow(ErrorePermesso)
  for (const chi of ['mazzocchetti', 'arrigoni', 'de-nicola']) expect(() => salvaAnalisi(s, chi, x())).toThrow(ErrorePermesso)
})
test('servono un titolo e almeno un’osservazione', () => {
  expect(() => salvaAnalisi(s, 'montini', x({ titolo: ' ' }))).toThrow('Scrivi un titolo')
  expect(() => salvaAnalisi(s, 'montini', x({ momenti: [{ minuto: '1', testo: '' }] }))).toThrow('Scrivi almeno un’osservazione')
})
