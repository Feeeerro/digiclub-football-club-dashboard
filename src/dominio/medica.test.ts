import { statoIniziale } from '../dati/iniziale'
import { aggiornaDisponibilita, aggiungiNota, annullaVisita, chiudiSegnalazione, fissaVisita, segnalaFastidio } from './medica'
import { ErrorePermesso } from './permessi'
import type { StatoApp } from './tipi'

const s = statoIniziale()
const FASTIDIO = { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: 'nota-segreta' } as const
const conta = (x: StatoApp) => (['disponibile', 'a-rischio', 'fermo'] as const).map(d => x.statiFisici.filter(f => f.stato === d).length)
const stato = (x: StatoApp, id: string) => x.statiFisici.find(f => f.giocatoreId === id)!
const nuove = (dopo: StatoApp, prima = s) => dopo.notifiche.filter(n => !prima.notifiche.some(v => v.id === n.id))
const ruoli = (dopo: StatoApp, prima = s) => nuove(dopo, prima).map(n => s.persone.find(p => p.id === n.perId)!.ruolo).sort()

test('una segnalazione porta la rosa a 19, 3, 2 e avvisa le persone giuste senza dettagli', () => {
  const d = segnalaFastidio(s, 'arrigoni', FASTIDIO)
  expect(conta(d)).toEqual([19, 3, 2])
  expect(stato(d, 'arrigoni')).toMatchObject({ stato: 'a-rischio', inAttesa: true })
  expect(d.segnalazioni.at(-1)).toMatchObject({ giocatoreId: 'arrigoni', stato: 'aperta', creata: s.ora, ...FASTIDIO })
  expect(ruoli(d)).toEqual(['allenatore', 'fisio', 'preparatore', 'vice'])
  expect(JSON.stringify(nuove(d))).not.toMatch(/ginocchio|nota-segreta/)
})
test('chi è fermo resta fermo con la stessa data di rientro, ma il fisioterapista riceve la segnalazione', () => {
  const d = segnalaFastidio(s, 'formiconi', FASTIDIO)
  expect(stato(d, 'formiconi')).toEqual(stato(s, 'formiconi'))
  expect(d.segnalazioni).toHaveLength(s.segnalazioni.length + 1)
  expect(ruoli(d)).toEqual(['fisio'])
})
test('solo un giocatore segnala un fastidio e la zona è obbligatoria', () => {
  expect(() => segnalaFastidio(s, 'mazzocchetti', FASTIDIO)).toThrow(ErrorePermesso)
  expect(() => segnalaFastidio(s, 'arrigoni', { ...FASTIDIO, zona: '' })).toThrow('Indica dove senti fastidio')
})
test('il fisioterapista aggiorna la disponibilità: la segnalazione è presa in gestione', () => {
  const uno = segnalaFastidio(s, 'arrigoni', FASTIDIO)
  const d = aggiornaDisponibilita(uno, 'longo', { giocatoreId: 'arrigoni', stato: 'a-rischio', indicazione: 'Niente contrasti fino a sabato' })
  expect(stato(d, 'arrigoni')).toEqual({ giocatoreId: 'arrigoni', stato: 'a-rischio', indicazione: 'Niente contrasti fino a sabato', rientro: undefined, inAttesa: false })
  expect(d.segnalazioni.at(-1)!.stato).toBe('in-gestione')
  expect(ruoli(d, uno)).toEqual(['allenatore', 'ds', 'giocatore', 'preparatore', 'tm', 'vice'])
  expect(() => aggiornaDisponibilita(uno, 'mazzocchetti', { giocatoreId: 'arrigoni', stato: 'disponibile', indicazione: '' })).toThrow(ErrorePermesso)
})
test('per un giocatore fermo serve la data di rientro; tornando disponibile la data sparisce', () => {
  expect(() => aggiornaDisponibilita(s, 'longo', { giocatoreId: 'arrigoni', stato: 'fermo', indicazione: '' })).toThrow('Indica la data di rientro')
  expect(() => aggiornaDisponibilita(s, 'longo', { giocatoreId: 'arrigoni', stato: 'fermo', indicazione: '', rientro: '2026-12-01' })).toThrow('Indica la data di rientro')
  expect(stato(aggiornaDisponibilita(s, 'longo', { giocatoreId: 'formiconi', stato: 'disponibile', indicazione: '', rientro: '2027-01-10' }), 'formiconi').rientro).toBeUndefined()
})
test('una visita si fissa nel futuro e avvisa solo il giocatore, senza il motivo', () => {
  const d = fissaVisita(s, 'longo', { giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: 'motivo-segreto' })
  expect(d.visite.at(-1)).toMatchObject({ giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: 'motivo-segreto' })
  expect(nuove(d)).toMatchObject([{ perId: 'arrigoni' }])
  expect(nuove(d)[0].testo).not.toContain('segreto')
  expect(() => fissaVisita(s, 'longo', { giocatoreId: 'arrigoni', quando: '2026-12-17T09:00', motivo: '' })).toThrow('Scegli un orario futuro')
  expect(() => fissaVisita(s, 'de-luca', { giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: '' })).toThrow(ErrorePermesso)
})
test('la terapia avvisa il giocatore, il diario resta riservato', () => {
  expect(nuove(aggiungiNota(s, 'longo', { giocatoreId: 'arrigoni', tipo: 'terapia', testo: 'Ghiaccio' })).map(n => n.perId)).toEqual(['arrigoni'])
  expect(nuove(aggiungiNota(s, 'longo', { giocatoreId: 'arrigoni', tipo: 'diario', testo: 'Nota' }))).toEqual([])
  expect(() => aggiungiNota(s, 'longo', { giocatoreId: 'arrigoni', tipo: 'diario', testo: ' ' })).toThrow('Scrivi il testo')
})
test('chiudere una segnalazione non cambia la disponibilità', () => {
  const d = chiudiSegnalazione(s, 'longo', 's-infantino')
  expect(d.segnalazioni.find(x => x.id === 's-infantino')!.stato).toBe('chiusa')
  expect(conta(d)).toEqual([20, 2, 2])
})
test.each(['T17:00', '2026-12-28T', '20266-12-28T10:00', ''])('una visita senza giorno e ora validi è rifiutata: %j', quando => {
  expect(() => fissaVisita(s, 'longo', { giocatoreId: 'arrigoni', quando, motivo: '' })).toThrow('Indica giorno e ora della visita')
})
test('un rientro con una data impossibile è rifiutato, anche per chi è a rischio', () => {
  for (const stato of ['fermo', 'a-rischio'] as const) expect(() => aggiornaDisponibilita(s, 'longo', { giocatoreId: 'arrigoni', stato, indicazione: '', rientro: '20266-12-28' })).toThrow('Indica la data di rientro')
})
test('fissare due volte la stessa visita ne crea una sola', () => {
  const d = { giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: 'Controllo' }, una = fissaVisita(s, 'longo', d)
  expect(fissaVisita(una, 'longo', d)).toBe(una)
  expect(fissaVisita(una, 'longo', { ...d, motivo: '' })).toBe(una)
  expect(() => fissaVisita(una, 'longo', { ...d, motivo: 'Altro' })).toThrow('ha già una visita')
})
test('una visita sbagliata si annulla e il giocatore lo sa', () => {
  const una = fissaVisita(s, 'longo', { giocatoreId: 'arrigoni', quando: '2026-12-17T17:00', motivo: 'motivo-segreto' }), id = una.visite.at(-1)!.id
  const d = annullaVisita(una, 'longo', id)
  expect(d.visite).toEqual(s.visite)
  expect(nuove(d, una)).toMatchObject([{ perId: 'arrigoni', testo: 'Annullata la visita di oggi alle 17:00' }])
  expect(() => annullaVisita(una, 'mazzocchetti', id)).toThrow(ErrorePermesso)
  expect(annullaVisita(d, 'longo', id)).toBe(d)
})
test('salvare due volte la stessa disponibilità non avvisa due volte', () => {
  const d = { giocatoreId: 'arrigoni', stato: 'a-rischio', indicazione: 'Lavoro ridotto' } as const
  const una = aggiornaDisponibilita(segnalaFastidio(s, 'arrigoni', FASTIDIO), 'longo', d)
  expect(aggiornaDisponibilita(una, 'longo', d)).toBe(una)
})
test('una segnalazione nuova non si chiude finché lo staff aspetta la disponibilità', () => {
  const uno = segnalaFastidio(s, 'arrigoni', FASTIDIO), id = uno.segnalazioni.at(-1)!.id
  expect(() => chiudiSegnalazione(uno, 'longo', id)).toThrow('Prima aggiorna la disponibilità')
  const due = aggiornaDisponibilita(uno, 'longo', { giocatoreId: 'arrigoni', stato: 'disponibile', indicazione: '' })
  expect(chiudiSegnalazione(due, 'longo', id).segnalazioni.at(-1)!.stato).toBe('chiusa')
})
test('una visita si fissa solo per un giocatore', () => {
  for (const giocatoreId of ['', 'mazzocchetti']) expect(() => fissaVisita(statoIniziale(), 'longo', { giocatoreId, quando: '2026-12-18T15:00', motivo: 'x' })).toThrow('Scegli il giocatore')
})
