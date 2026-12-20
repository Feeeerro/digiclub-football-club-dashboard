import { statoIniziale } from '../dati/iniziale'
import { ErrorePermesso } from './permessi'
import { avanzamento, salvaScheda, segnaEsercizio } from './schede'
import type { StatoApp } from './tipi'

const s = statoIniziale()
const voce = { esercizioId: 'squat-bilanciere', serie: 3, quantita: 8, unita: 'ripetizioni', recuperoSec: 60, nota: '' } as const
const nuova = { nome: 'Richiamo', tipo: 'palestra', assegnataA: ['ferrari', 'perpetuini'], voci: [voce] } as const
const bozza = () => structuredClone(nuova) as unknown as Parameters<typeof salvaScheda>[2]
const nuove = (dopo: StatoApp, prima = s) => dopo.notifiche.filter(n => !prima.notifiche.some(v => v.id === n.id))

test('il preparatore crea una scheda e avvisa i giocatori', () => {
  const d = salvaScheda(s, 'giovannone', bozza())
  expect(d.schede.at(-1)).toMatchObject({ nome: 'Richiamo', autoreId: 'giovannone', fatti: {} })
  expect(nuove(d).map(n => n.perId)).toEqual(['ferrari', 'perpetuini'])
})
test('gli altri ruoli non creano schede', () => {
  for (const chi of ['mazzocchetti', 'longo', 'arrigoni', 'de-luca']) expect(() => salvaScheda(s, chi, bozza())).toThrow(ErrorePermesso)
})
test.each([
  [{ nome: ' ' }, 'Dai un nome alla scheda'], [{ voci: [] }, 'Aggiungi almeno un esercizio'], [{ assegnataA: [] }, 'Scegli almeno un giocatore'],
  [{ voci: [{ ...voce, serie: 0 }] }, 'Controlla serie, quantità e recupero'], [{ voci: [{ ...voce, esercizioId: 'inventato' }] }, 'Esercizio non trovato'],
])('scheda incompleta %j', (x, errore) => {
  expect(() => salvaScheda(s, 'giovannone', { ...bozza(), ...x } as never)).toThrow(errore)
})
test('modificando una scheda restano i progressi sugli esercizi rimasti', () => {
  const sc = s.schede[0], d = salvaScheda(s, 'giovannone', { ...sc, voci: sc.voci.slice(0, 2) })
  expect(d.schede).toHaveLength(2)
  expect(d.schede.find(x => x.id === 'sc-1')!.fatti.mercuri).toEqual(['squat-bilanciere', 'affondi-camminata'])
})
test('completare l’ultimo esercizio avvisa il preparatore una volta sola', () => {
  const ids = s.schede[0].voci.map(v => v.esercizioId)
  let d = s
  for (const id of ids.slice(0, -1)) d = segnaEsercizio(d, 'arrigoni', 'sc-1', id, true)
  expect(nuove(d)).toEqual([])
  const fine = segnaEsercizio(d, 'arrigoni', 'sc-1', ids.at(-1)!, true)
  expect(nuove(fine)).toMatchObject([{ perId: 'giovannone', testo: 'Arrigoni ha completato la scheda Forza gambe' }])
  expect(segnaEsercizio(fine, 'arrigoni', 'sc-1', ids[0], true)).toBe(fine)
  expect(avanzamento(fine.schede[0], 'arrigoni')).toEqual({ fatti: 4, totale: 4 })
  expect(avanzamento(segnaEsercizio(fine, 'arrigoni', 'sc-1', ids[0], false).schede[0], 'arrigoni').fatti).toBe(3)
})
test('si segna solo una scheda assegnata a sé', () => {
  expect(() => segnaEsercizio(s, 'ferrari', 'sc-1', 'squat-bilanciere', true)).toThrow(ErrorePermesso)
})
