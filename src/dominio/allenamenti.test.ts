import { statoIniziale } from '../dati/iniziale'
import { annullaSeduta, compilaQuestionario, puoGestireSeduta, questionarioDaFare, salvaSeduta } from './allenamenti'
import { ErrorePermesso } from './permessi'
import type { StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()
const nuova = { tipo: 'allenamento', titolo: 'Scarico', inizio: '2026-12-21T10:00', durataMin: 45, luogo: 'Campo 2', programma: 'Corsa leggera', partecipanti: 'squadra' } as const
const OGGI = 'seduta-2026-12-17'
const nuove = (dopo: StatoApp) => dopo.notifiche.filter(n => !s.notifiche.some(v => v.id === n.id))

test.each(['galli', 'testa', 'serra'])('%s crea sedute per la squadra e tutti i giocatori sono avvisati', chi => {
  const d = salvaSeduta(s, chi, nuova)
  expect(d.sedute).toHaveLength(s.sedute.length + 1)
  expect(nuove(d)).toHaveLength(24)
})
test('l’allenatore dei portieri gestisce solo sedute dei portieri', () => {
  expect(nuove(salvaSeduta(s, 'poli', { ...nuova, partecipanti: 'portieri' })).map(n => n.perId).sort()).toEqual(['bassi', 'carli', 'orlandi'])
  expect(() => salvaSeduta(s, 'poli', nuova)).toThrow(ErrorePermesso)
  expect(() => annullaSeduta(s, 'poli', 'seduta-2026-12-18')).toThrow(ErrorePermesso)
})
test('il team manager gestisce solo gli impegni; gli altri ruoli niente', () => {
  expect(salvaSeduta(s, 'riva', { ...nuova, tipo: 'impegno' }).sedute.some(x => x.titolo === 'Scarico')).toBe(true)
  for (const chi of ['riva', 'motta', 'longo', 'marchetti', 'leone', 'sartori']) expect(() => salvaSeduta(s, chi, nuova)).toThrow(ErrorePermesso)
  expect(puoGestireSeduta(s.persone.find(p => p.id === 'riva')!, { tipo: 'allenamento', partecipanti: 'squadra' })).toBe(false)
})
test('modificare un allenamento altrui per trasformarlo in impegno non è permesso al team manager', () => {
  expect(() => salvaSeduta(s, 'riva', { ...nuova, id: 'seduta-2026-12-18', tipo: 'impegno' })).toThrow(ErrorePermesso)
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
