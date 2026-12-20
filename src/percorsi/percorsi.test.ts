import { statoIniziale } from '../dati/iniziale'
import { confermaLettura, inEvidenza, mancanti } from '../dominio/comunicazioni'
import { compilaQuestionario } from '../dominio/allenamenti'
import { aggiornaDisponibilita } from '../dominio/medica'
import type { StatoApp } from '../dominio/tipi'
import { vistaPer } from '../dominio/vista'
import { percorsoPermesso } from '../ui/menu'
import { entra, PERCORSI, simulaLetture, trovaRitrovo, type Passo } from './percorsi'

const conta = (s: StatoApp) => (['disponibile', 'a-rischio', 'fermo'] as const).map(d => s.statiFisici.filter(x => x.stato === d).length)
/** Esegue i passi fino a quello indicato (compreso) e restituisce lo stato dopo ciascuno. */
function fino(passi: Passo[], n = passi.length) {
  const stati: StatoApp[] = []
  let s = statoIniziale()
  for (const p of passi.slice(0, n)) {
    s = entra(p, s)
    if (!p.fatto(s)) s = p.falloPerMe(s)
    expect(p.fatto(s), p.id).toBe(true)
    stati.push(s)
  }
  return stati
}

test.each(Object.entries(PERCORSI))('%s: ogni passo apre una pagina permessa al suo ruolo', (_, x) => {
  let s = statoIniziale()
  for (const p of x.passi) {
    s = entra(p, s)
    const ruolo = s.persone.find(y => y.id === p.personaId)!.ruolo
    expect(percorsoPermesso(ruolo, p.percorso(s).split('?')[0])).toBe(true)
    expect(p.testo.length).toBeLessThan(190)
    if (!p.fatto(s)) s = p.falloPerMe(s)
  }
})
test('il fastidio: la rosa passa da 20, 2, 2 a 19, 3, 2 e la visita è alle 17:00', () => {
  const s = fino(PERCORSI.fastidio.passi).at(-1)!
  expect(conta(statoIniziale())).toEqual([20, 2, 2])
  expect(conta(s)).toEqual([19, 3, 2])
  expect(s.visite.at(-1)).toMatchObject({ giocatoreId: 'arrigoni', quando: '2026-12-17T17:00' })
  expect(s.statiFisici.find(x => x.giocatoreId === 'arrigoni')!.inAttesa).toBe(false)
})
test('se il visitatore risponde senza segnalare il fastidio, "Fallo per me" rimedia', () => {
  const primo = PERCORSI.fastidio.passi[0], s = compilaQuestionario(statoIniziale(), 'arrigoni', { sedutaId: 'seduta-2026-12-17', fatica: 3 })
  expect(primo.fatto(s)).toBe(false)
  expect(primo.fatto(primo.falloPerMe(s))).toBe(true)
})
test('se il fisioterapista sceglie "disponibile" il passo non è concluso e "Fallo per me" rimedia', () => {
  const i = PERCORSI.fastidio.passi.findIndex(p => p.id === 'disponibilita'), p = PERCORSI.fastidio.passi[i]
  const s = aggiornaDisponibilita(fino(PERCORSI.fastidio.passi, i).at(-1)!, 'longo', { giocatoreId: 'arrigoni', stato: 'disponibile', indicazione: '' })
  expect(p.fatto(s)).toBe(false)
  expect(p.fatto(p.falloPerMe(s))).toBe(true)
})
test('il messaggio: 20 letture su 24 dopo il giocatore, 24 dopo il sollecito', () => {
  const stati = fino(PERCORSI.messaggio.passi), lette = stati.map(s => 24 - mancanti(trovaRitrovo(s)!).length)
  expect(lette).toEqual([0, 20, 20, 24])
  expect(trovaRitrovo(stati[0])).toMatchObject({ oggetto: 'Ritrovo anticipato alle 13:30', importante: true })
})
test('la comunicazione resta in cima anche se dopo ne arrivano altre tre', () => {
  const [uno, due] = PERCORSI.messaggio.passi, inviata = uno.falloPerMe(statoIniziale()), s = entra(due, inviata), v = vistaPer(s, 'arrigoni')
  const ritrovo = trovaRitrovo(s)!
  expect(v.comunicazioni.filter(c => c.inviata > ritrovo.inviata)).toHaveLength(3)
  expect(v.comunicazioni.every(c => c.inviata <= v.ora)).toBe(true)
  expect(inEvidenza(v).sort((a, b) => b.inviata.localeCompare(a.inviata))[0].id).toBe(ritrovo.id)
})
test('simulaLetture si ferma al numero chiesto e lascia per ultimo Arrigoni', () => {
  const s = PERCORSI.messaggio.passi[0].falloPerMe(statoIniziale()), id = trovaRitrovo(s)!.id
  const d = simulaLetture(s, id, 19)
  expect(Object.keys(trovaRitrovo(d)!.letture)).toHaveLength(19)
  expect(trovaRitrovo(d)!.letture.arrigoni).toBeUndefined()
  expect(Object.keys(trovaRitrovo(simulaLetture(confermaLettura(d, 'arrigoni', id), id, 24))!.letture)).toHaveLength(24)
})
