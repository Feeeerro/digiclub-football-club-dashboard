import { statoIniziale } from '../dati/iniziale'
import { archivioBrowser, CHIAVE } from './archivio'

const memoria = (iniziale?: string) => { const m = new Map(iniziale ? [[CHIAVE, iniziale]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
const rotta = { getItem: () => { throw new Error('bloccata') }, setItem: () => { throw new Error('piena') }, removeItem: () => { throw new Error('bloccata') } }

test('salva e ricarica lo stesso stato', () => {
  const a = archivioBrowser(memoria()), stato = { ...statoIniziale(), ora: '2026-12-17T16:10' }
  expect(a.salva({ stato, personaId: 'arrigoni' })).toBe(true)
  expect(a.carica()).toEqual({ stato, personaId: 'arrigoni' })
})
test('la prima volta parte dai dati iniziali, senza avvisi', () => {
  expect(archivioBrowser(memoria()).carica()).toEqual({ stato: statoIniziale() })
})
test.each(['{rotto', 'null', '{}', JSON.stringify({ stato: { ...statoIniziale(), versione: 0 } }), JSON.stringify({ stato: { versione: 1 } })])('dati illeggibili o vecchi: si riparte con un avviso', testo => {
  expect(archivioBrowser(memoria(testo)).carica()).toEqual({ stato: statoIniziale(), avviso: 'ripristinato' })
})
test('una persona salvata che non esiste viene ignorata', () => {
  expect(archivioBrowser(memoria(JSON.stringify({ stato: statoIniziale(), personaId: 'fantasma' }))).carica().personaId).toBeUndefined()
})
test('se il browser non permette di salvare la demo funziona lo stesso', () => {
  const a = archivioBrowser(rotta)
  expect(a.carica().stato).toEqual(statoIniziale())
  expect(a.salva({ stato: statoIniziale() })).toBe(false)
  expect(() => a.svuota()).not.toThrow()
})
