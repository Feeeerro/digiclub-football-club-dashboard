import { puoScrivereA } from '../dominio/permessi'
import { statoIniziale } from './iniziale'
import type { Disponibilita, Reparto } from '../dominio/tipi'

const s = statoIniziale()
const giocatori = s.persone.filter(p => p.area === 'spogliatoio')

test('la rosa ha 24 giocatori per reparto, tutti con lo stesso ruolo, e 8 persone di staff', () => {
  const n = (r: Reparto) => giocatori.filter(p => p.reparto === r).length
  expect([n('portieri'), n('difensori'), n('centrocampisti'), n('attaccanti')]).toEqual([2, 8, 10, 4])
  expect(new Set(giocatori.map(p => p.ruolo))).toEqual(new Set(['giocatore']))
  expect(s.persone).toHaveLength(32)
  expect(new Set(giocatori.map(p => p.numero)).size).toBe(24)
  expect(new Set(s.persone.map(p => p.id)).size).toBe(32)
})
test('si parte da 20 disponibili, 2 a rischio e 2 fermi, con Arrigoni disponibile', () => {
  const n = (d: Disponibilita) => s.statiFisici.filter(x => x.stato === d).length
  expect([n('disponibile'), n('a-rischio'), n('fermo')]).toEqual([20, 2, 2])
  expect(s.statiFisici.find(x => x.giocatoreId === 'arrigoni')!.stato).toBe('disponibile')
  expect(s.statiFisici.find(x => x.giocatoreId === 'formiconi')!.rientro).toBe('2027-01-10')
  expect(s.statiFisici.find(x => x.giocatoreId === 'petrella')!.rientro).toBe('2026-12-28')
})
test('Arrigoni deve ancora rispondere sull’allenamento di oggi', () => {
  const oggi = s.sedute.find(x => x.id === 'seduta-2026-12-17')!
  expect(oggi.inizio).toBe('2026-12-17T10:00')
  expect(s.questionari.some(q => q.sedutaId === oggi.id && q.giocatoreId === 'arrigoni')).toBe(false)
  expect(s.questionari.some(q => q.sedutaId === oggi.id)).toBe(true)
})
test('la prossima partita è domenica 20 alle 14:30 ed è quella delle convocazioni', () => {
  expect(s.sedute.find(x => x.id === s.convocazione.partitaId)).toMatchObject({ tipo: 'partita', inizio: '2026-12-20T14:30' })
  expect(s.convocazione.convocati).toContain('arrigoni')
  expect(s.convocazione.pubblicata).toBeUndefined()
})
test('nessuna schermata parte vuota', () => {
  expect(s.comunicazioni.length).toBeGreaterThanOrEqual(8)
  for (const area of ['dirigenza', 'tecnica', 'medica', 'spogliatoio']) expect(s.messaggi.filter(m => m.area === area).length).toBeGreaterThanOrEqual(2)
  expect(s.schede).toHaveLength(2)
  expect(s.analisi).toHaveLength(3)
  expect(s.gps.length).toBeGreaterThan(300)
  expect(s.test).toHaveLength(24 * 3 * 4)
})
test('ogni riferimento esiste', () => {
  const persone = new Set(s.persone.map(p => p.id)), sedute = new Set(s.sedute.map(x => x.id))
  const rifPersone = [
    ...s.comunicazioni.flatMap(c => [c.mittenteId, ...c.destinatari, ...c.copiaA, ...Object.keys(c.letture), ...c.risposte.flatMap(r => [r.autoreId, r.filoDi])]),
    ...s.messaggi.map(m => m.autoreId), ...s.sedute.flatMap(x => Array.isArray(x.partecipanti) ? x.partecipanti : []),
    ...[s.questionari, s.segnalazioni, s.statiFisici, s.visite, s.noteMediche, s.gps, s.test].flatMap(l => l.map(x => x.giocatoreId)),
    ...s.convocazione.convocati, ...s.schede.flatMap(x => [x.autoreId, ...x.assegnataA]), ...s.analisi.map(a => a.autoreId), ...s.notifiche.map(n => n.perId),
  ]
  expect(rifPersone.filter(id => !persone.has(id))).toEqual([])
  expect([...s.questionari, ...s.gps].filter(x => !sedute.has(x.sedutaId))).toEqual([])
})
test('niente arriva dal futuro e i dati sono sempre gli stessi', () => {
  const passato = [...s.comunicazioni.map(c => c.inviata), ...s.messaggi.map(m => m.inviata), ...s.questionari.map(q => q.compilato), ...s.notifiche.map(n => n.creata)]
  expect(passato.filter(d => d > s.ora)).toEqual([])
  expect(statoIniziale()).toEqual(s)
})
test('ogni comunicazione iniziale rispetta i permessi di chi la manda', () => {
  expect(s.comunicazioni.filter(c => !puoScrivereA(s, c.mittenteId, c.destinazione)).map(c => c.id)).toEqual([])
})
