import { statoIniziale } from '../dati/iniziale'
import { apri, confermaLettura, daLeggere, inEvidenza, inviaComunicazione, mancanti, rispondi, scriviMessaggio, sollecita } from './comunicazioni'
import { ErrorePermesso } from './permessi'
import type { StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale()
const SQUADRA = { tipo: 'gruppo', gruppo: 'squadra' } as const
const bozza = { destinazione: SQUADRA, oggetto: 'Ritrovo', testo: 'Alle 13:30', importante: true }
const ultima = (x: StatoApp) => x.comunicazioni[0]
const nuoveNotifiche = (dopo: StatoApp, prima = s) => dopo.notifiche.filter(n => !prima.notifiche.some(v => v.id === n.id))

test('dal team manager alla squadra: 24 destinatari, nessuna copia, una notifica a testa', () => {
  const d = inviaComunicazione(s, 'riva', bozza)
  expect(ultima(d)).toMatchObject({ mittenteId: 'riva', inviata: s.ora, letture: {}, copiaA: [] })
  expect(ultima(d).destinatari).toHaveLength(24)
  expect(nuoveNotifiche(d).map(n => n.perId).sort()).toEqual([...ultima(d).destinatari].sort())
  expect(nuoveNotifiche(d)[0]).toMatchObject({ testo: 'Importante: Ritrovo', link: `/comunicazioni/${ultima(d).id}`, letta: false })
})
test('alla squadra o ai portieri il team manager va in copia; a una persona sola no', () => {
  expect(ultima(inviaComunicazione(s, 'galli', bozza)).copiaA).toEqual(['riva'])
  expect(ultima(inviaComunicazione(s, 'poli', { ...bozza, destinazione: { tipo: 'gruppo', gruppo: 'portieri' } })).copiaA).toEqual(['riva'])
  expect(ultima(inviaComunicazione(s, 'galli', { ...bozza, destinazione: { tipo: 'gruppo', gruppo: 'staff-tecnico' } })).copiaA).toEqual([])
  const singola = ultima(inviaComunicazione(s, 'galli', { ...bozza, destinazione: { tipo: 'persona', id: 'sartori' } }))
  expect([singola.destinatari, singola.copiaA]).toEqual([['sartori'], []])
})
test('un invio non permesso viene rifiutato', () => {
  expect(() => inviaComunicazione(s, 'sartori', bozza)).toThrow(ErrorePermesso)
  expect(() => inviaComunicazione(s, 'serra', { ...bozza, destinazione: { tipo: 'persona', id: 'marchetti' } })).toThrow(ErrorePermesso)
})
test.each([['', 'testo'], ['oggetto', '   ']])('oggetto e testo sono obbligatori (%j, %j)', (oggetto, testo) => {
  expect(() => inviaComunicazione(s, 'riva', { ...bozza, oggetto, testo })).toThrow('Scrivi oggetto e testo')
})
test('un doppio invio ravvicinato crea una sola comunicazione', () => {
  const una = inviaComunicazione(s, 'riva', bozza)
  expect(inviaComunicazione({ ...una, ora: '2026-12-17T15:41' }, 'riva', bozza).comunicazioni).toHaveLength(una.comunicazioni.length)
  expect(inviaComunicazione({ ...una, ora: '2026-12-17T16:00' }, 'riva', bozza).comunicazioni).toHaveLength(una.comunicazioni.length + 1)
})
test('aprire una comunicazione la segna letta solo se non è importante', () => {
  const lettura = (x: StatoApp, id: string) => x.comunicazioni.find(c => c.id === id)!.letture.sartori
  expect(lettura(apri(s, 'sartori', 'c-video'), 'c-video')).toBe(s.ora)
  expect(apri(s, 'sartori', 'c-foto')).toBe(s)
  expect(apri(s, 'riva', 'c-capitano')).toBe(s)
})
test('"Ho letto" toglie l’evidenza e conserva il primo orario', () => {
  expect(inEvidenza(vistaPer(s, 'sartori')).map(c => c.id)).toEqual(['c-foto'])
  const letta = confermaLettura(s, 'sartori', 'c-foto')
  expect(inEvidenza(vistaPer(letta, 'sartori'))).toEqual([])
  expect(confermaLettura({ ...letta, ora: '2026-12-17T18:00' }, 'sartori', 'c-foto').comunicazioni.find(c => c.id === 'c-foto')!.letture.sartori).toBe(s.ora)
  expect(daLeggere(vistaPer(letta, 'sartori')).map(c => c.id)).toEqual(['c-video', 'c-societa'])
})
test('un estraneo non può confermare né rispondere, chi è in copia neppure', () => {
  expect(() => confermaLettura(s, 'riva', 'c-capitano')).toThrow(ErrorePermesso)
  expect(() => rispondi(s, 'riva', 'c-capitano', 'Ok')).toThrow(ErrorePermesso)
  expect(() => rispondi(s, 'neri', 'c-scheda', 'Ok')).toThrow(ErrorePermesso)
})
test('il sollecito avvisa solo chi manca e lo può fare solo il mittente', () => {
  const foto = s.comunicazioni.find(c => c.id === 'c-foto')!
  expect(mancanti(foto)).toEqual(['sartori', 'barone', 'villa'])
  const d = sollecita(s, 'riva', 'c-foto')
  expect(nuoveNotifiche(d).map(n => n.perId)).toEqual(['sartori', 'barone', 'villa'])
  expect(d.comunicazioni.find(c => c.id === 'c-foto')!.sollecitata).toBe(s.ora)
  expect(() => sollecita(s, 'galli', 'c-foto')).toThrow(ErrorePermesso)
})
test('il destinatario risponde nel proprio filo e il mittente può continuare quello scambio', () => {
  const uno = rispondi(s, 'neri', 'c-capitano', ' Va bene ')
  const due = rispondi(uno, 'leone', 'c-capitano', 'Grazie', 'neri')
  expect(due.comunicazioni.find(c => c.id === 'c-capitano')!.risposte).toMatchObject([{ autoreId: 'neri', filoDi: 'neri', testo: 'Va bene' }, { autoreId: 'leone', filoDi: 'neri', testo: 'Grazie' }])
  expect(nuoveNotifiche(uno).map(n => n.perId)).toEqual(['leone'])
  expect(nuoveNotifiche(due, uno).map(n => n.perId)).toEqual(['neri'])
  expect(() => rispondi(s, 'leone', 'c-capitano', 'A chi?')).toThrow()
  expect(() => rispondi(s, 'neri', 'c-capitano', ' ')).toThrow('Scrivi una risposta')
})
test('la bacheca: si scrive nella propria area e si avvisano i colleghi', () => {
  const d = scriviMessaggio(s, 'galli', 'Riunione alle 9')
  expect(d.messaggi.at(-1)).toMatchObject({ area: 'tecnica', autoreId: 'galli', testo: 'Riunione alle 9' })
  expect(nuoveNotifiche(d).map(n => n.perId).sort()).toEqual(['motta', 'poli', 'serra', 'testa'])
  expect(() => scriviMessaggio(s, 'galli', 'Rispondo', 'm-8')).toThrow(ErrorePermesso)
  expect(() => scriviMessaggio(s, 'galli', '  ')).toThrow('Scrivi un messaggio')
})
test('rimandare lo stesso testo come importante non è un doppione', () => {
  const normale = inviaComunicazione(s, 'riva', { ...bozza, importante: false })
  const d = inviaComunicazione(normale, 'riva', bozza)
  expect(d.comunicazioni).toHaveLength(normale.comunicazioni.length + 1)
  expect(ultima(d).importante).toBe(true)
})
test('due solleciti di fila avvisano una volta sola', () => {
  const una = sollecita(s, 'riva', 'c-foto')
  expect(sollecita({ ...una, ora: '2026-12-17T15:41' }, 'riva', 'c-foto').notifiche).toHaveLength(una.notifiche.length)
  expect(sollecita({ ...una, ora: '2026-12-17T16:00' }, 'riva', 'c-foto').notifiche).toHaveLength(una.notifiche.length + 3)
})
