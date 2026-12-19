import { statoIniziale } from '../dati/iniziale'
import { gruppiAnalisi, salvaAnalisi } from './analisi'
import { ErrorePermesso } from './permessi'

const s = statoIniziale()
const d = { titolo: 'Punizioni', tema: 'avversaria', condivisaCon: 'portieri', momenti: [{ minuto: '10', testo: 'Barriera larga' }, { minuto: '', testo: ' ' }], campo: [] } as const
const x = (altro = {}) => ({ ...structuredClone(d), ...altro }) as unknown as Parameters<typeof salvaAnalisi>[2]

test('match analyst e allenatore dei portieri condividono analisi e avvisano chi le riceve', () => {
  const n = salvaAnalisi(s, 'poli', x())
  expect(n.analisi.at(-1)).toMatchObject({ autoreId: 'poli', titolo: 'Punizioni', momenti: [{ minuto: '10', testo: 'Barriera larga' }] })
  expect(n.notifiche.slice(0, 3).map(y => y.perId).sort()).toEqual(['bassi', 'carli', 'orlandi'])
  expect(salvaAnalisi(s, 'motta', x({ condivisaCon: 'squadra' })).analisi).toHaveLength(4)
})
test('l’allenatore dei portieri non condivide con tutta la squadra; gli altri ruoli non scrivono analisi', () => {
  expect(gruppiAnalisi('poli', s)).toEqual(['portieri', 'staff-tecnico'])
  expect(() => salvaAnalisi(s, 'poli', x({ condivisaCon: 'squadra' }))).toThrow(ErrorePermesso)
  for (const chi of ['galli', 'sartori', 'marchetti']) expect(() => salvaAnalisi(s, chi, x())).toThrow(ErrorePermesso)
})
test('servono un titolo e almeno un’osservazione', () => {
  expect(() => salvaAnalisi(s, 'motta', x({ titolo: ' ' }))).toThrow('Scrivi un titolo')
  expect(() => salvaAnalisi(s, 'motta', x({ momenti: [{ minuto: '1', testo: '' }] }))).toThrow('Scrivi almeno un’osservazione')
})
