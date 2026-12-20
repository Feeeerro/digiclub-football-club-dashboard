import { statoIniziale } from '../dati/iniziale'
import { annullaSeduta, compilaQuestionario, puoGestireSedute, questionarioDaFare, salvaSeduta, salvaSettimana } from './allenamenti'
import { ErrorePermesso } from './permessi'
import type { StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()
const nuova = { tipo: 'allenamento', titolo: 'Scarico', inizio: '2026-12-21T10:00', durataMin: 45, luogo: 'Campo 2', note: '', partecipanti: 'squadra' } as const
const OGGI = 'seduta-2026-12-17'
const nuove = (dopo: StatoApp) => dopo.notifiche.filter(n => !s.notifiche.some(v => v.id === n.id))

describe.each(['galli', 'testa', 'riva'])('%s', chi => {
  test.each(['allenamento', 'partita', 'impegno'] as const)('fissa, sposta e annulla: %s', tipo => {
    const d = salvaSeduta(s, chi, { ...nuova, tipo }), x = d.sedute.find(y => y.titolo === 'Scarico')!
    expect(nuove(d)).toHaveLength(24)
    expect(salvaSeduta(d, chi, { ...x, inizio: '2026-12-22T11:00' }).sedute.find(y => y.id === x.id)!.inizio).toBe('2026-12-22T11:00')
    expect(annullaSeduta(d, chi, x.id).sedute.find(y => y.id === x.id)!.annullata).toBe(true)
  })
})
test.each(['serra', 'poli', 'motta', 'longo', 'marchetti', 'leone', 'sartori'])('%s non fissa né annulla nulla', chi => {
  expect(puoGestireSedute(s.persone.find(p => p.id === chi)!)).toBe(false)
  for (const tipo of ['allenamento', 'partita', 'impegno'] as const) expect(() => salvaSeduta(s, chi, { ...nuova, tipo, partecipanti: 'portieri' })).toThrow(ErrorePermesso)
  expect(() => annullaSeduta(s, chi, 'portieri-2026-12-18')).toThrow(ErrorePermesso)
})
test('una seduta dei soli portieri avvisa solo loro', () => {
  expect(nuove(salvaSeduta(s, 'riva', { ...nuova, partecipanti: 'portieri' })).map(n => n.perId).sort()).toEqual(['bassi', 'carli', 'orlandi'])
})
test('modifica e annullamento avvisano i partecipanti', () => {
  const d = salvaSeduta(s, 'galli', { ...nuova, id: 'seduta-2026-12-18', titolo: 'Tattica' })
  expect(d.sedute.find(x => x.id === 'seduta-2026-12-18')!.titolo).toBe('Tattica')
  expect(d.sedute).toHaveLength(s.sedute.length)
  expect(nuove(d)).toHaveLength(24)
  const a = annullaSeduta(s, 'galli', 'seduta-2026-12-18')
  expect(a.sedute.find(x => x.id === 'seduta-2026-12-18')!.annullata).toBe(true)
  expect(nuove(a)[0].testo).toContain('Annullato')
})
test.each([{ titolo: ' ' }, { inizio: '' }, { durataMin: 0 }, { durataMin: NaN }])('seduta incompleta rifiutata: %j', x => {
  expect(() => salvaSeduta(s, 'galli', { ...nuova, ...x })).toThrow('Completa titolo, data, ora e durata')
})
test('il questionario da fare è quello dell’ultima seduta finita', () => {
  expect(questionarioDaFare(s, 'sartori')?.id).toBe(OGGI)
  expect(vistaPer(s, 'sartori').questionarioDaFare?.id).toBe(OGGI)
  expect(questionarioDaFare(s, 'neri')).toBeUndefined()
  expect(questionarioDaFare(s, 'vitale')).toBeUndefined()
  expect(questionarioDaFare(s, 'galli')).toBeUndefined()
})
test('rispondere registra la fatica; un secondo invio non cambia nulla', () => {
  const d = compilaQuestionario(s, 'sartori', { sedutaId: OGGI, fatica: 7 })
  expect(d.questionari.at(-1)).toMatchObject({ giocatoreId: 'sartori', sedutaId: OGGI, fatica: 7 })
  expect(questionarioDaFare(d, 'sartori')).toBeUndefined()
  const fastidio = { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: '' } as const
  expect(compilaQuestionario(d, 'sartori', { sedutaId: OGGI, fatica: 9, fastidio })).toBe(d)
})
test('con un fastidio parte anche la segnalazione', () => {
  const d = compilaQuestionario(s, 'sartori', { sedutaId: OGGI, fatica: 7, fastidio: { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: '' } })
  expect(d.statiFisici.find(x => x.giocatoreId === 'sartori')).toMatchObject({ stato: 'a-rischio', inAttesa: true })
})
test.each([0, 11, 5.5, NaN])('fatica %s rifiutata', fatica => {
  expect(() => compilaQuestionario(s, 'sartori', { sedutaId: OGGI, fatica })).toThrow('Scegli un valore da 1 a 10')
})
test('non si risponde per una seduta futura o di altri', () => {
  expect(() => compilaQuestionario(s, 'sartori', { sedutaId: 'seduta-2026-12-18', fatica: 5 })).toThrow()
  expect(() => compilaQuestionario(s, 'sartori', { sedutaId: 'portieri-2026-12-16', fatica: 5 })).toThrow(ErrorePermesso)
})
test('una seduta non si crea né si sposta nel passato, ma quella in corso si corregge', () => {
  expect(() => salvaSeduta(s, 'galli', { ...nuova, inizio: '2026-12-16T10:00' })).toThrow('Scegli un orario futuro')
  expect(() => salvaSeduta(s, 'galli', { ...nuova, id: 'seduta-2026-12-18', inizio: '2026-12-16T10:00' })).toThrow('Scegli un orario futuro')
  const x = s.sedute.find(y => y.id === 'seduta-2026-12-18')!, inCorso = { ...s, ora: x.inizio }
  expect(salvaSeduta(inCorso, 'galli', { ...x, luogo: 'Palestra' }).sedute.find(y => y.id === x.id)!.luogo).toBe('Palestra')
})
describe('settimana intera', () => {
  const giorno = (g: string, altro = {}) => ({ ...nuova, titolo: `Seduta ${g}`, inizio: `2026-12-${g}T10:00`, ...altro })
  test.each(['riva', 'galli', 'testa'])('%s fissa più allenamenti insieme e ogni giocatore riceve un solo avviso', chi => {
    const d = salvaSettimana(s, chi, [giorno('22'), giorno('23'), giorno('22', { inizio: '2026-12-22T15:00', partecipanti: 'portieri' })])
    expect(d.sedute).toHaveLength(s.sedute.length + 3)
    expect(d.sedute.map(x => x.inizio)).toEqual([...d.sedute.map(x => x.inizio)].sort())
    expect(nuove(d)).toHaveLength(24)
    expect(nuove(d).find(n => n.perId === 'bassi')).toMatchObject({ testo: '3 nuovi allenamenti dal 22/12 al 23/12', link: '/allenamenti?dal=2026-12-22' })
    expect(nuove(d).find(n => n.perId === 'neri')!.testo).toBe('2 nuovi allenamenti dal 22/12 al 23/12')
  })
  test('un solo allenamento si annuncia al singolare', () => {
    expect(nuove(salvaSettimana(s, 'riva', [giorno('22')]))[0].testo).toBe('Nuovo allenamento il 22/12')
  })
  test('se un giorno è sbagliato non si salva niente, e si sa quale', () => {
    expect(() => salvaSettimana(s, 'riva', [giorno('22'), giorno('23', { titolo: '' })])).toThrow('Mercoledì 23: Completa titolo, data, ora e durata')
    expect(() => salvaSettimana(s, 'riva', [])).toThrow('Aggiungi almeno un allenamento')
    expect(() => salvaSettimana(s, 'serra', [giorno('22')])).toThrow(ErrorePermesso)
  })
})
