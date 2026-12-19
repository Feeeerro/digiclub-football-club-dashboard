import type { RuoloId } from '../dominio/tipi'
import { menuPer, percorsoPermesso } from './menu'

const RUOLI: RuoloId[] = ['ds', 'tm', 'allenatore', 'vice', 'all-portieri', 'preparatore', 'analyst', 'fisio', 'capitano', 'giocatore']

test.each(RUOLI)('%s ha Oggi, Messaggi e Allenamenti nella barra in basso e ogni voce porta a una pagina permessa', ruolo => {
  const menu = menuPer(ruolo)
  expect(menu.filter(v => v.inBasso).map(v => v.percorso)).toEqual(['/oggi', '/comunicazioni', '/allenamenti'])
  for (const p of menu.flatMap(v => v.figli?.map(f => f.percorso) ?? [v.percorso])) expect(percorsoPermesso(ruolo, p)).toBe(true)
})
test('le aree riservate restano chiuse agli altri ruoli', () => {
  expect(percorsoPermesso('allenatore', '/area-medica')).toBe(false)
  expect(percorsoPermesso('ds', '/area-medica/sartori')).toBe(false)
  expect(percorsoPermesso('giocatore', '/squadra/neri')).toBe(false)
  expect(percorsoPermesso('galli' as RuoloId, '/boh')).toBe(false)
  expect(percorsoPermesso('fisio', '/area-medica/sartori')).toBe(true)
  expect(percorsoPermesso('giocatore', '/crediti')).toBe(true)
})
test('lo spazio interno ha il nome della propria area', () => {
  const nome = (r: RuoloId) => menuPer(r).find(v => v.percorso === '/spazio')!.etichetta
  expect([nome('ds'), nome('vice'), nome('fisio'), nome('giocatore')]).toEqual(['Spazio dirigenza', 'Spazio staff', 'Spazio medico', 'Spogliatoio'])
})
