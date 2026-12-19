import { statoIniziale } from '../dati/iniziale'
import { ErrorePermesso } from './permessi'
import { avanzamento, salvaScheda, segnaEsercizio } from './schede'
import type { StatoApp } from './tipi'

const s = statoIniziale()
const voce = { esercizioId: 'squat-bilanciere', serie: 3, quantita: 8, unita: 'ripetizioni', recuperoSec: 60, nota: '' } as const
const nuova = { nome: 'Richiamo', tipo: 'palestra', assegnataA: ['neri', 'costa'], voci: [voce] } as const
const bozza = () => structuredClone(nuova) as unknown as Parameters<typeof salvaScheda>[2]
const nuove = (dopo: StatoApp, prima = s) => dopo.notifiche.filter(n => !prima.notifiche.some(v => v.id === n.id))

test('il preparatore crea una scheda e avvisa i giocatori', () => {
  const d = salvaScheda(s, 'serra', bozza())
  expect(d.schede.at(-1)).toMatchObject({ nome: 'Richiamo', autoreId: 'serra', fatti: {} })
  expect(nuove(d).map(n => n.perId)).toEqual(['neri', 'costa'])
})
test('gli altri ruoli non creano schede', () => {
  for (const chi of ['galli', 'longo', 'sartori', 'riva']) expect(() => salvaScheda(s, chi, bozza())).toThrow(ErrorePermesso)
})
test.each([
  [{ nome: ' ' }, 'Dai un nome alla scheda'], [{ voci: [] }, 'Aggiungi almeno un esercizio'], [{ assegnataA: [] }, 'Scegli almeno un giocatore'],
  [{ voci: [{ ...voce, serie: 0 }] }, 'Controlla serie, quantità e recupero'], [{ voci: [{ ...voce, esercizioId: 'inventato' }] }, 'Esercizio non trovato'],
])('scheda incompleta %j', (x, errore) => {
  expect(() => salvaScheda(s, 'serra', { ...bozza(), ...x } as never)).toThrow(errore)
})
test('modificando una scheda restano i progressi sugli esercizi rimasti', () => {
  const sc = s.schede[0], d = salvaScheda(s, 'serra', { ...sc, voci: sc.voci.slice(0, 2) })
  expect(d.schede).toHaveLength(2)
  expect(d.schede.find(x => x.id === 'sc-1')!.fatti.leone).toEqual(['squat-bilanciere', 'affondi-camminata'])
})
test('completare l’ultimo esercizio avvisa il preparatore una volta sola', () => {
  const ids = s.schede[0].voci.map(v => v.esercizioId)
  let d = s
  for (const id of ids.slice(0, -1)) d = segnaEsercizio(d, 'sartori', 'sc-1', id, true)
  expect(nuove(d)).toEqual([])
  const fine = segnaEsercizio(d, 'sartori', 'sc-1', ids.at(-1)!, true)
  expect(nuove(fine)).toMatchObject([{ perId: 'serra', testo: 'Sartori ha completato la scheda Forza gambe' }])
  expect(segnaEsercizio(fine, 'sartori', 'sc-1', ids[0], true)).toBe(fine)
  expect(avanzamento(fine.schede[0], 'sartori')).toEqual({ fatti: 4, totale: 4 })
  expect(avanzamento(segnaEsercizio(fine, 'sartori', 'sc-1', ids[0], false).schede[0], 'sartori').fatti).toBe(3)
})
test('si segna solo una scheda assegnata a sé', () => {
  expect(() => segnaEsercizio(s, 'neri', 'sc-1', 'squat-bilanciere', true)).toThrow(ErrorePermesso)
})
