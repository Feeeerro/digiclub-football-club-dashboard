import { quando } from './formato'

test.each([
  ['2026-12-17T17:00', 'oggi alle 17:00'], ['2026-12-18T10:00', 'domani alle 10:00'], ['2026-12-16T18:10', 'ieri alle 18:10'],
  ['2026-12-20T14:30', 'domenica 20 dicembre alle 14:30'], ['2027-01-10', 'domenica 10 gennaio'],
])('%s diventa "%s"', (iso, testo) => expect(quando(iso, '2026-12-17T15:40')).toBe(testo))
