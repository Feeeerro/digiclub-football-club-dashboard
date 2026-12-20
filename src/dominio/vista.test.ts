import { statoIniziale } from '../dati/iniziale'
import type { RuoloId, StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()
const id = (r: RuoloId) => s.persone.find(p => p.ruolo === r)!.id
const di = (r: RuoloId) => vistaPer(s, id(r))

const MEDICI = ['ginocchio-segreto', 'motivo-segreto', 'terapia-segreta', 'diario-segreto']
const conDettagli: StatoApp = {
  ...s,
  segnalazioni: [...s.segnalazioni, { id: 'x1', giocatoreId: 'arrigoni', zona: MEDICI[0], lato: 'destro', intensita: 'forte', nota: '', creata: s.ora, stato: 'aperta' }],
  visite: [...s.visite, { id: 'x2', giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: MEDICI[1] }],
  noteMediche: [...s.noteMediche, { id: 'x3', giocatoreId: 'arrigoni', tipo: 'terapia', testo: MEDICI[2], creata: s.ora }, { id: 'x4', giocatoreId: 'arrigoni', tipo: 'diario', testo: MEDICI[3], creata: s.ora }],
}
test.each(s.persone.map(p => [p.id, p.ruolo] as const))('dettagli medici di Arrigoni visti da %s (%s)', (chi, ruolo) => {
  const testo = JSON.stringify(vistaPer(conDettagli, chi))
  expect(MEDICI.filter(m => testo.includes(m))).toEqual(ruolo === 'fisio' ? MEDICI : chi === 'arrigoni' ? MEDICI.slice(0, 3) : [])
})
test('lo staff vede quando è la visita ma non il motivo, la dirigenza non vede visite', () => {
  const visita = vistaPer(conDettagli, id('allenatore')).visite.find(v => v.id === 'x2')!
  expect(visita).toEqual({ id: 'x2', giocatoreId: 'arrigoni', quando: '2026-12-17T17:00' })
  expect(vistaPer(conDettagli, id('ds')).visite).toEqual([])
  expect(vistaPer(conDettagli, 'ferrari').visite).toEqual([])
})
test('il giocatore vede solo la propria disponibilità, fatica, GPS e test', () => {
  const v = vistaPer(s, 'arrigoni')
  for (const lista of [v.statiFisici, v.questionari, v.gps, v.test]) expect(new Set(lista.map(x => x.giocatoreId))).toEqual(new Set(['arrigoni']))
})
test('l’allenatore dei portieri vede i dati dei soli portieri ma la disponibilità di tutti', () => {
  const v = di('all-portieri')
  expect(new Set([...v.gps, ...v.test, ...v.questionari].map(x => x.giocatoreId))).toEqual(new Set(['mercorelli', 'conicella']))
  expect(v.statiFisici).toHaveLength(24)
})
test('convocazioni: lo staff tecnico le vede in bozza, gli altri solo pubblicate e senza il consiglio sul portiere', () => {
  const bozza = { ...s, convocazione: { ...s.convocazione, portiereConsigliato: 'mercorelli' } }
  expect(vistaPer(bozza, id('analyst')).convocazione?.portiereConsigliato).toBe('mercorelli')
  for (const r of ['giocatore', 'fisio', 'ds', 'tm'] as const) expect(vistaPer(bozza, id(r)).convocazione).toBeUndefined()
  const pubblica = { ...bozza, convocazione: { ...bozza.convocazione, pubblicata: s.ora } }
  expect(vistaPer(pubblica, 'arrigoni').convocazione).toMatchObject({ convocati: expect.arrayContaining(['arrigoni']) })
  expect(vistaPer(pubblica, 'arrigoni').convocazione).not.toHaveProperty('portiereConsigliato')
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
  expect(ids('de-nicola')).toContain('c-mercato')
  expect(ids('de-luca')).toContain('c-divise')
  expect(ids('de-luca')).not.toContain('c-mercato')
  expect(ids('ferrari')).not.toContain('c-scheda')
})
test('una risposta la vedono solo il mittente e chi l’ha scritta; le letture altrui no', () => {
  const r = { id: 'rx', autoreId: 'ferrari', filoDi: 'ferrari', testo: 'risposta-privata', inviata: s.ora }
  const con: StatoApp = { ...s, comunicazioni: s.comunicazioni.map(c => c.id === 'c-divise' ? { ...c, risposte: [r] } : c) }
  const vede = (chi: string) => JSON.stringify(vistaPer(con, chi)).includes('risposta-privata')
  expect([vede('mazzocchetti'), vede('ferrari'), vede('arrigoni'), vede('de-luca')]).toEqual([true, true, false, false])
  const foto = (chi: string) => Object.keys(vistaPer(s, chi).comunicazioni.find(c => c.id === 'c-foto')!.letture)
  expect(foto('de-luca')).toHaveLength(21)
  expect(foto('ferrari')).toEqual(['ferrari'])
})
test('schede: il giocatore vede le proprie e non i progressi dei compagni; fisioterapista e dirigenza nessuna', () => {
  const v = vistaPer(s, 'arrigoni')
  expect(v.schede.map(x => x.id)).toEqual(['sc-1', 'sc-2'])
  expect(v.schede[0]).toMatchObject({ assegnataA: ['arrigoni'], fatti: {} })
  expect(vistaPer(s, 'ferrari').schede.map(x => x.id)).toEqual(['sc-2'])
  expect(di('all-portieri').schede.map(x => x.assegnataA)).toEqual([['mercorelli', 'conicella']])
  expect([...di('fisio').schede, ...di('ds').schede]).toEqual([])
})
test('le sedute dei portieri compaiono solo ai portieri e allo staff', () => {
  const ha = (chi: string) => vistaPer(s, chi).sedute.some(x => x.id === 'portieri-2026-12-18')
  expect([ha('mercorelli'), ha('mazzocchetti'), ha('arrigoni')]).toEqual([true, true, false])
})
test('analisi: ognuno vede quelle condivise con lui', () => {
  const ids = (chi: string) => vistaPer(s, chi).analisi.map(a => a.id)
  expect([ids('arrigoni'), ids('mercorelli'), ids('mazzocchetti'), ids('de-nicola')]).toEqual([['an-1'], ['an-1', 'an-3'], ['an-1', 'an-2', 'an-3'], []])
})
