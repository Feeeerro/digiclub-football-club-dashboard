import { statoIniziale } from '../dati/iniziale'
import { compilaQuestionario } from './allenamenti'
import { aggiungiTest, carico, caricoSettimana, confrontoTest, faticaMedia, perReparto, presenze, salvaGps, sedutePerGps, ultimeSedute } from './misure'
import { ErrorePermesso } from './permessi'
import type { StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()

test('il carico è fatica per minuti', () => {
  const d = compilaQuestionario(s, 'arrigoni', { sedutaId: 'seduta-2026-12-17', fatica: 7 })
  expect(carico(vistaPer(d, 'giovannone'), 'arrigoni').at(-1)).toEqual({ data: '2026-12-17', valore: 630 })
})
test('la fatica media usa le risposte ricevute; senza risposte non esiste', () => {
  const v = vistaPer(s, 'mazzocchetti'), r = v.questionari.filter(q => q.sedutaId === 'seduta-2026-12-16').map(q => q.fatica)
  expect(faticaMedia(v, 'seduta-2026-12-16')).toBeCloseTo(r.reduce((a, b) => a + b, 0) / r.length)
  expect(faticaMedia(v, 'seduta-2026-12-18')).toBeUndefined()
})
test('per reparto si contano tutti i 24 giocatori', () => {
  const r = perReparto(vistaPer(s, 'de-nicola'))
  expect(r.difensori).toEqual({ disponibile: 6, 'a-rischio': 1, fermo: 1 })
  expect(Object.values(r).flatMap(x => Object.values(x)).reduce((a, b) => a + b, 0)).toBe(24)
})
test('le presenze contano gli allenamenti di squadra svolti', () => {
  const v = vistaPer(s, 'de-nicola'), formiconi = presenze(v, 'formiconi'), ferrari = presenze(v, 'ferrari')
  expect(ferrari.totale).toBe(formiconi.totale)
  expect(ferrari.presenti).toBeGreaterThan(formiconi.presenti)
  expect(ferrari.presenti).toBeLessThanOrEqual(ferrari.totale)
})
test('ultimeSedute: solo svolte, non annullate, dalla più vecchia', () => {
  const ids = ultimeSedute(vistaPer(s, 'mazzocchetti'), 3).map(x => x.id)
  expect(ids).toEqual(['seduta-2026-12-15', 'seduta-2026-12-16', 'seduta-2026-12-17'])
  const annullata: StatoApp = { ...s, sedute: s.sedute.map(x => x.id === 'seduta-2026-12-16' ? { ...x, annullata: true } : x) }
  expect(ultimeSedute(vistaPer(annullata, 'mazzocchetti'), 2).map(x => x.id)).toEqual(['seduta-2026-12-15', 'seduta-2026-12-17'])
})

describe('test atletici', () => {
  const d = { giocatoreId: 'ferrari', data: '2026-12-17', prova: 'salto', valore: 44.5 } as const
  test('solo il preparatore li aggiunge, con valori validi e non nel futuro', () => {
    expect(aggiungiTest(s, 'giovannone', d).test.at(-1)).toMatchObject(d)
    expect(() => aggiungiTest(s, 'mazzocchetti', d)).toThrow(ErrorePermesso)
    for (const valore of [0, -3, NaN]) expect(() => aggiungiTest(s, 'giovannone', { ...d, valore })).toThrow('Scrivi un risultato maggiore di zero')
    expect(() => aggiungiTest(s, 'giovannone', { ...d, data: '2026-12-25' })).toThrow('La data non può essere nel futuro')
  })
  test('per lo sprint meno secondi è meglio, per salto e resistenza il contrario', () => {
    const con = (prova: 'sprint30' | 'salto', a: number, b: number) => ({ ...s, test: [{ id: 'a', giocatoreId: 'ferrari', data: '2026-10-01', prova, valore: a }, { id: 'b', giocatoreId: 'ferrari', data: '2026-12-01', prova, valore: b }] })
    expect(confrontoTest(vistaPer(con('sprint30', 4.3, 4.2), 'giovannone'), 'ferrari', 'sprint30')).toEqual({ ultimo: 4.2, differenza: -0.1, esito: 'meglio' })
    expect(confrontoTest(vistaPer(con('salto', 40, 38), 'giovannone'), 'ferrari', 'salto')).toEqual({ ultimo: 38, differenza: -2, esito: 'peggio' })
    expect(confrontoTest(vistaPer(con('salto', 40, 40), 'giovannone'), 'ferrari', 'salto')).toMatchObject({ esito: 'uguale' })
    expect(confrontoTest(vistaPer({ ...s, test: [] }, 'giovannone'), 'ferrari', 'salto')).toBeUndefined()
  })
})
test('il carico della settimana somma gli ultimi sette giorni', () => {
  const v = vistaPer(s, 'giovannone'), attesi = carico(v, 'ferrari').filter(x => x.data >= '2026-12-11').reduce((t, x) => t + x.valore, 0)
  expect(attesi).toBeGreaterThan(0)
  expect(caricoSettimana(v, 'ferrari')).toBe(attesi)
})
describe('GPS di una seduta svolta', () => {
  const SENZA = 'seduta-2026-12-16', riga = { giocatoreId: 'ferrari', distanzaKm: 8.6, altaVelocitaM: 640, scatti: 22, velocitaMax: 30.4 }
  test('si parte da una seduta di squadra ancora senza dati, e le presenze la contano lo stesso', () => {
    expect(sedutePerGps(vistaPer(s, 'giovannone')).filter(x => !s.gps.some(g => g.sedutaId === x.id)).map(x => x.id)).toEqual([SENZA, 'portieri-2026-12-16'])
    const v = vistaPer(s, 'giovannone')
    expect(presenze(v, 'ferrari').presenti).toBe(presenze({ ...v, questionari: [] }, 'ferrari').presenti + 1)
  })
  test('il preparatore li aggiunge e può correggerli', () => {
    const d = salvaGps(s, 'giovannone', SENZA, [riga, { ...riga, giocatoreId: 'perpetuini' }])
    expect(d.gps.filter(g => g.sedutaId === SENZA)).toEqual([{ ...riga, sedutaId: SENZA, data: '2026-12-16' }, { ...riga, giocatoreId: 'perpetuini', sedutaId: SENZA, data: '2026-12-16' }])
    const e = salvaGps(d, 'giovannone', SENZA, [{ ...riga, scatti: 25 }])
    expect(e.gps.filter(g => g.sedutaId === SENZA)).toMatchObject([{ giocatoreId: 'ferrari', scatti: 25 }])
    expect(e.gps.map(g => g.data)).toEqual(e.gps.map(g => g.data).sort())
  })
  test('vale anche per una partita giocata', () => {
    expect(salvaGps(s, 'giovannone', 'seduta-2026-12-13', [riga]).gps.filter(g => g.sedutaId === 'seduta-2026-12-13')).toHaveLength(1)
  })
  test('gli altri ruoli no; sedute future, eventi e annullate nemmeno', () => {
    for (const chi of ['mazzocchetti', 'de-luca', 'longo', 'ferrari']) expect(() => salvaGps(s, chi, SENZA, [riga])).toThrow(ErrorePermesso)
    for (const id of ['seduta-2026-12-18', 'riunione-2026-12-19', 'boh']) expect(() => salvaGps(s, 'giovannone', id, [riga])).toThrow('Scegli un allenamento o una partita già svolti')
  })
  test.each([{ distanzaKm: 0 }, { distanzaKm: NaN }, { distanzaKm: 80 }, { altaVelocitaM: -1 }, { altaVelocitaM: 9000 }, { scatti: 2.5 }, { velocitaMax: 60 }])('valori impossibili rifiutati: %j', x => {
    expect(() => salvaGps(s, 'giovannone', SENZA, [{ ...riga, ...x }])).toThrow('Ferrari: controlla')
  })
  test('serve almeno un giocatore, e deve aver partecipato', () => {
    expect(() => salvaGps(s, 'giovannone', SENZA, [])).toThrow('Inserisci i dati di almeno un giocatore')
    expect(() => salvaGps(s, 'giovannone', 'portieri-2026-12-16', [riga])).toThrow('Ferrari non partecipava')
  })
})
