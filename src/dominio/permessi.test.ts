import { statoIniziale } from '../dati/iniziale'
import { gruppiPermessi, giocatoriVisibili, personePermesse, puoScrivereA } from './permessi'
import type { RuoloId } from './tipi'

const s = statoIniziale()
const id = (r: RuoloId) => s.persone.find(p => p.ruolo === r)!.id
const ruoloDi = (i: string) => s.persone.find(p => p.id === i)!.ruolo

test.each<[RuoloId, string[]]>([
  ['ds', ['squadra', 'portieri', 'staff-tecnico', 'area-medica', 'dirigenza', 'tutti']],
  ['tm', ['squadra', 'portieri', 'staff-tecnico', 'area-medica', 'dirigenza', 'tutti']],
  ['allenatore', ['squadra', 'portieri', 'staff-tecnico']], ['vice', ['squadra', 'portieri', 'staff-tecnico']],
  ['preparatore', ['squadra', 'portieri', 'staff-tecnico']], ['analyst', ['squadra', 'portieri', 'staff-tecnico']],
  ['all-portieri', ['portieri', 'staff-tecnico']], ['fisio', ['squadra', 'staff-tecnico']],
  ['capitano', ['squadra']], ['giocatore', []],
])('gruppi a cui scrive: %s', (r, g) => expect(gruppiPermessi(r)).toEqual(g))

test('la dirigenza scrive a chiunque, mai a sé stessa', () => {
  expect(personePermesse(s, id('ds'))).toHaveLength(31)
  expect(personePermesse(s, id('tm'))).not.toContain(id('tm'))
})
test('fuori dalla dirigenza solo l’allenatore scrive al direttore sportivo', () => {
  const chi = s.persone.filter(p => p.area !== 'dirigenza' && personePermesse(s, p.id).includes(id('ds'))).map(p => p.ruolo)
  expect(chi).toEqual(['allenatore'])
})
test('il giocatore scrive a team manager, staff, fisioterapista e capitano, non ai compagni', () => {
  expect(personePermesse(s, 'sartori').map(ruoloDi).sort()).toEqual(['all-portieri', 'allenatore', 'analyst', 'capitano', 'fisio', 'preparatore', 'tm', 'vice'])
})
test('il capitano ha gli stessi destinatari di un giocatore, tranne sé stesso', () => {
  expect(personePermesse(s, id('capitano'))).toHaveLength(7)
})
test('l’allenatore dei portieri tra i giocatori scrive solo ai tre portieri', () => {
  const giocatori = personePermesse(s, id('all-portieri')).filter(i => s.persone.find(p => p.id === i)!.area === 'spogliatoio')
  expect(giocatori).toEqual(['bassi', 'orlandi', 'carli'])
})
test('puoScrivereA controlla sia i gruppi sia le persone', () => {
  expect(puoScrivereA(s, 'sartori', { tipo: 'gruppo', gruppo: 'squadra' })).toBe(false)
  expect(puoScrivereA(s, 'sartori', { tipo: 'persona', id: 'longo' })).toBe(true)
  expect(puoScrivereA(s, 'sartori', { tipo: 'persona', id: 'non-esiste' })).toBe(false)
})
test('dati atletici: il giocatore vede i propri, l’allenatore dei portieri solo i portieri, gli altri tutti', () => {
  expect(giocatoriVisibili(s, 'sartori')).toEqual(['sartori'])
  expect(giocatoriVisibili(s, id('all-portieri'))).toEqual(['bassi', 'orlandi', 'carli'])
  for (const r of ['allenatore', 'vice', 'preparatore', 'analyst', 'fisio', 'ds', 'tm'] as const) expect(giocatoriVisibili(s, id(r))).toHaveLength(24)
})
