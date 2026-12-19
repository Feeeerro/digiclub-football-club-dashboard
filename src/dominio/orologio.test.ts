import { avanza, dopoMinuti, ORA_INIZIALE } from './orologio'
import { statoIniziale } from '../dati/iniziale'

test('la demo parte da giovedì 17 dicembre 2026 alle 15:40', () => {
  expect(ORA_INIZIALE).toBe('2026-12-17T15:40')
  expect(statoIniziale().ora).toBe(ORA_INIZIALE)
})
test('avanza di un minuto, anche a cavallo dell’ora', () => {
  expect(avanza({ ...statoIniziale(), ora: '2026-12-17T15:59' }).ora).toBe('2026-12-17T16:00')
})
test('dopoMinuti attraversa la mezzanotte e l’anno', () => {
  expect(dopoMinuti('2026-12-31T23:30', 45)).toBe('2027-01-01T00:15')
})
