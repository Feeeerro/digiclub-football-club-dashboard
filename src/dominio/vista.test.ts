import { statoIniziale } from '../dati/iniziale'
import type { RuoloId, StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()
const id = (r: RuoloId) => s.persone.find(p => p.ruolo === r)!.id
const di = (r: RuoloId) => vistaPer(s, id(r))

const MEDICI = ['ginocchio-segreto', 'motivo-segreto', 'terapia-segreta', 'diario-segreto']
const conDettagli: StatoApp = {
  ...s,
  segnalazioni: [...s.segnalazioni, { id: 'x1', giocatoreId: 'sartori', zona: MEDICI[0], lato: 'destro', intensita: 'forte', nota: '', creata: s.ora, stato: 'aperta' }],
  visite: [...s.visite, { id: 'x2', giocatoreId: 'sartori', quando: '2026-12-17T17:00', motivo: MEDICI[1] }],
  noteMediche: [...s.noteMediche, { id: 'x3', giocatoreId: 'sartori', tipo: 'terapia', testo: MEDICI[2], creata: s.ora }, { id: 'x4', giocatoreId: 'sartori', tipo: 'diario', testo: MEDICI[3], creata: s.ora }],
}
test.each(s.persone.map(p => [p.id, p.ruolo] as const))('dettagli medici di Sartori visti da %s (%s)', (chi, ruolo) => {
  const testo = JSON.stringify(vistaPer(conDettagli, chi))
  expect(MEDICI.filter(m => testo.includes(m))).toEqual(ruolo === 'fisio' ? MEDICI : chi === 'sartori' ? MEDICI.slice(0, 3) : [])
})
test('lo staff vede quando è la visita ma non il motivo, la dirigenza non vede visite', () => {
  const visita = vistaPer(conDettagli, id('allenatore')).visite.find(v => v.id === 'x2')!
  expect(visita).toEqual({ id: 'x2', giocatoreId: 'sartori', quando: '2026-12-17T17:00' })
  expect(vistaPer(conDettagli, id('ds')).visite).toEqual([])
  expect(vistaPer(conDettagli, 'neri').visite).toEqual([])
})
test('il giocatore vede solo la propria disponibilità, fatica, GPS e test', () => {
  const v = vistaPer(s, 'sartori')
  for (const lista of [v.statiFisici, v.questionari, v.gps, v.test]) expect(new Set(lista.map(x => x.giocatoreId))).toEqual(new Set(['sartori']))
})
test('l’allenatore dei portieri vede i dati dei soli portieri ma la disponibilità di tutti', () => {
  const v = di('all-portieri')
  expect(new Set([...v.gps, ...v.test, ...v.questionari].map(x => x.giocatoreId))).toEqual(new Set(['bassi', 'orlandi', 'carli']))
  expect(v.statiFisici).toHaveLength(24)
})
test('convocazioni: lo staff tecnico le vede in bozza, gli altri solo pubblicate e senza il consiglio sul portiere', () => {
  const bozza = { ...s, convocazione: { ...s.convocazione, portiereConsigliato: 'bassi' } }
  expect(vistaPer(bozza, id('analyst')).convocazione?.portiereConsigliato).toBe('bassi')
  for (const r of ['giocatore', 'capitano', 'fisio', 'ds', 'tm'] as const) expect(vistaPer(bozza, id(r)).convocazione).toBeUndefined()
  const pubblica = { ...bozza, convocazione: { ...bozza.convocazione, pubblicata: s.ora } }
  expect(vistaPer(pubblica, 'sartori').convocazione).toMatchObject({ convocati: expect.arrayContaining(['sartori']) })
  expect(vistaPer(pubblica, 'sartori').convocazione).not.toHaveProperty('portiereConsigliato')
})
test('ognuno legge solo la bacheca della propria area e le proprie notifiche', () => {
  for (const p of s.persone) {
    const v = vistaPer(s, p.id)
    expect(v.messaggi.every(m => m.area === p.area)).toBe(true)
    expect(v.notifiche.every(n => n.perId === p.id)).toBe(true)
  }
})
test('comunicazioni: le vedono mittente, destinatari e chi è in copia', () => {
  const ids = (chi: string) => vistaPer(s, chi).comunicazioni.map(c => c.id)
  expect(ids('marchetti')).toContain('c-mercato')
  expect(ids('riva')).toContain('c-capitano')
  expect(ids('riva')).not.toContain('c-mercato')
  expect(ids('neri')).not.toContain('c-scheda')
})
test('una risposta la vedono solo il mittente e chi l’ha scritta; le letture altrui no', () => {
  const r = { id: 'rx', autoreId: 'neri', filoDi: 'neri', testo: 'risposta-privata', inviata: s.ora }
  const con: StatoApp = { ...s, comunicazioni: s.comunicazioni.map(c => c.id === 'c-capitano' ? { ...c, risposte: [r] } : c) }
  const vede = (chi: string) => JSON.stringify(vistaPer(con, chi)).includes('risposta-privata')
  expect([vede('leone'), vede('neri'), vede('sartori'), vede('riva')]).toEqual([true, true, false, false])
  const foto = (chi: string) => Object.keys(vistaPer(s, chi).comunicazioni.find(c => c.id === 'c-foto')!.letture)
  expect(foto('riva')).toHaveLength(21)
  expect(foto('neri')).toEqual(['neri'])
})
test('schede: il giocatore vede le proprie e non i progressi dei compagni; fisioterapista e dirigenza nessuna', () => {
  const v = vistaPer(s, 'sartori')
  expect(v.schede.map(x => x.id)).toEqual(['sc-1', 'sc-2'])
  expect(v.schede[0]).toMatchObject({ assegnataA: ['sartori'], fatti: {} })
  expect(vistaPer(s, 'neri').schede.map(x => x.id)).toEqual(['sc-2'])
  expect(di('all-portieri').schede.map(x => x.assegnataA)).toEqual([['bassi', 'orlandi', 'carli']])
  expect([...di('fisio').schede, ...di('ds').schede]).toEqual([])
})
test('le sedute dei portieri compaiono solo ai portieri e allo staff', () => {
  const ha = (chi: string) => vistaPer(s, chi).sedute.some(x => x.id === 'portieri-2026-12-18')
  expect([ha('bassi'), ha('galli'), ha('sartori')]).toEqual([true, true, false])
})
test('analisi: ognuno vede quelle condivise con lui', () => {
  const ids = (chi: string) => vistaPer(s, chi).analisi.map(a => a.id)
  expect([ids('sartori'), ids('bassi'), ids('galli'), ids('marchetti')]).toEqual([['an-1'], ['an-1', 'an-3'], ['an-1', 'an-2', 'an-3'], []])
})
