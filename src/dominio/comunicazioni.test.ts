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
  const d = inviaComunicazione(s, 'de-luca', bozza)
  expect(ultima(d)).toMatchObject({ mittenteId: 'de-luca', inviata: s.ora, letture: {}, copiaA: [] })
  expect(ultima(d).destinatari).toHaveLength(24)
  expect(nuoveNotifiche(d).map(n => n.perId).sort()).toEqual([...ultima(d).destinatari].sort())
  expect(nuoveNotifiche(d)[0]).toMatchObject({ testo: 'Importante: Ritrovo', link: `/comunicazioni/${ultima(d).id}`, letta: false })
})
test('alla squadra o ai portieri il team manager va in copia; a una persona sola no', () => {
  expect(ultima(inviaComunicazione(s, 'mazzocchetti', bozza)).copiaA).toEqual(['de-luca'])
  expect(ultima(inviaComunicazione(s, 'di-quinzio', { ...bozza, destinazione: { tipo: 'gruppo', gruppo: 'portieri' } })).copiaA).toEqual(['de-luca'])
  expect(ultima(inviaComunicazione(s, 'mazzocchetti', { ...bozza, destinazione: { tipo: 'gruppo', gruppo: 'staff-tecnico' } })).copiaA).toEqual([])
  const singola = ultima(inviaComunicazione(s, 'mazzocchetti', { ...bozza, destinazione: { tipo: 'persona', id: 'arrigoni' } }))
  expect([singola.destinatari, singola.copiaA]).toEqual([['arrigoni'], []])
})
test('un invio non permesso viene rifiutato', () => {
  expect(() => inviaComunicazione(s, 'arrigoni', bozza)).toThrow(ErrorePermesso)
  expect(() => inviaComunicazione(s, 'giovannone', { ...bozza, destinazione: { tipo: 'persona', id: 'de-nicola' } })).toThrow(ErrorePermesso)
})
test.each([['', 'testo'], ['oggetto', '   ']])('oggetto e testo sono obbligatori (%j, %j)', (oggetto, testo) => {
  expect(() => inviaComunicazione(s, 'de-luca', { ...bozza, oggetto, testo })).toThrow('Scrivi oggetto e testo')
})
test('un doppio invio ravvicinato crea una sola comunicazione', () => {
  const una = inviaComunicazione(s, 'de-luca', bozza)
  expect(inviaComunicazione({ ...una, ora: '2026-12-17T15:41' }, 'de-luca', bozza).comunicazioni).toHaveLength(una.comunicazioni.length)
  expect(inviaComunicazione({ ...una, ora: '2026-12-17T16:00' }, 'de-luca', bozza).comunicazioni).toHaveLength(una.comunicazioni.length + 1)
})
test('aprire una comunicazione la segna letta solo se non è importante', () => {
  const lettura = (x: StatoApp, id: string) => x.comunicazioni.find(c => c.id === id)!.letture.arrigoni
  expect(lettura(apri(s, 'arrigoni', 'c-video'), 'c-video')).toBe(s.ora)
  expect(apri(s, 'arrigoni', 'c-foto')).toBe(s)
  expect(apri(s, 'de-luca', 'c-divise')).toBe(s)
})
test('"Ho letto" toglie l’evidenza e conserva il primo orario', () => {
  expect(inEvidenza(vistaPer(s, 'arrigoni')).map(c => c.id)).toEqual(['c-foto'])
  const letta = confermaLettura(s, 'arrigoni', 'c-foto')
  expect(inEvidenza(vistaPer(letta, 'arrigoni'))).toEqual([])
  expect(confermaLettura({ ...letta, ora: '2026-12-17T18:00' }, 'arrigoni', 'c-foto').comunicazioni.find(c => c.id === 'c-foto')!.letture.arrigoni).toBe(s.ora)
  expect(daLeggere(vistaPer(letta, 'arrigoni')).map(c => c.id)).toEqual(['c-video', 'c-societa'])
})
test('un estraneo non può confermare né rispondere, chi è in copia neppure', () => {
  expect(() => confermaLettura(s, 'de-luca', 'c-divise')).toThrow(ErrorePermesso)
  expect(() => rispondi(s, 'de-luca', 'c-divise', 'Ok')).toThrow(ErrorePermesso)
  expect(() => rispondi(s, 'ferrari', 'c-scheda', 'Ok')).toThrow(ErrorePermesso)
})
test('il sollecito avvisa solo chi manca e lo può fare solo il mittente', () => {
  const foto = s.comunicazioni.find(c => c.id === 'c-foto')!
  expect(mancanti(foto)).toEqual(['arrigoni', 'iaccarino', 'melloni'])
  const d = sollecita(s, 'de-luca', 'c-foto')
  expect(nuoveNotifiche(d).map(n => n.perId)).toEqual(['arrigoni', 'iaccarino', 'melloni'])
  expect(d.comunicazioni.find(c => c.id === 'c-foto')!.sollecitata).toBe(s.ora)
  expect(() => sollecita(s, 'mazzocchetti', 'c-foto')).toThrow(ErrorePermesso)
})
test('il destinatario risponde nel proprio filo e il mittente può continuare quello scambio', () => {
  const uno = rispondi(s, 'ferrari', 'c-divise', ' Va bene ')
  const due = rispondi(uno, 'mazzocchetti', 'c-divise', 'Grazie', 'ferrari')
  expect(due.comunicazioni.find(c => c.id === 'c-divise')!.risposte).toMatchObject([{ autoreId: 'ferrari', filoDi: 'ferrari', testo: 'Va bene' }, { autoreId: 'mazzocchetti', filoDi: 'ferrari', testo: 'Grazie' }])
  expect(nuoveNotifiche(uno).map(n => n.perId)).toEqual(['mazzocchetti'])
  expect(nuoveNotifiche(due, uno).map(n => n.perId)).toEqual(['ferrari'])
  expect(() => rispondi(s, 'mazzocchetti', 'c-divise', 'A chi?')).toThrow()
  expect(() => rispondi(s, 'ferrari', 'c-divise', ' ')).toThrow('Scrivi una risposta')
})
test('la bacheca: si scrive nella propria area e si avvisano i colleghi', () => {
  const d = scriviMessaggio(s, 'mazzocchetti', 'Riunione alle 9')
  expect(d.messaggi.at(-1)).toMatchObject({ area: 'tecnica', autoreId: 'mazzocchetti', testo: 'Riunione alle 9' })
  expect(nuoveNotifiche(d).map(n => n.perId).sort()).toEqual(['clemente', 'di-quinzio', 'giovannone', 'montini'])
  expect(() => scriviMessaggio(s, 'mazzocchetti', 'Rispondo', 'm-8')).toThrow(ErrorePermesso)
  expect(() => scriviMessaggio(s, 'mazzocchetti', '  ')).toThrow('Scrivi un messaggio')
})
test('rimandare lo stesso testo come importante non è un doppione', () => {
  const normale = inviaComunicazione(s, 'de-luca', { ...bozza, importante: false })
  const d = inviaComunicazione(normale, 'de-luca', bozza)
  expect(d.comunicazioni).toHaveLength(normale.comunicazioni.length + 1)
  expect(ultima(d).importante).toBe(true)
})
test('due solleciti di fila avvisano una volta sola', () => {
  const una = sollecita(s, 'de-luca', 'c-foto')
  expect(sollecita({ ...una, ora: '2026-12-17T15:41' }, 'de-luca', 'c-foto').notifiche).toHaveLength(una.notifiche.length)
  expect(sollecita({ ...una, ora: '2026-12-17T16:00' }, 'de-luca', 'c-foto').notifiche).toHaveLength(una.notifiche.length + 3)
})
