import { CATALOGO } from '../dominio/schede'
import catalogo from './catalogo.json'
import { statoIniziale } from './iniziale'

test('il catalogo ha abbastanza esercizi, con id unici', () => {
  expect(CATALOGO.length).toBeGreaterThanOrEqual(35)
  expect(new Set(CATALOGO.map(e => e.id)).size).toBe(CATALOGO.length)
  expect(new Set(CATALOGO.map(e => e.idOrigine)).size).toBe(CATALOGO.length)
})
test.each(CATALOGO.map(e => [e.nome, e] as const))('%s è completo', (_, e) => {
  expect(e.idOrigine).toMatch(/^\d{4}$/)
  expect(['gambe', 'glutei', 'addome', 'parte alta', 'salti', 'mobilità']).toContain(e.zona)
  expect(e.attrezzatura.length).toBeGreaterThan(0)
  expect(e.muscoli.length).toBeGreaterThan(0)
  expect(e.passaggi.length).toBeGreaterThanOrEqual(3)
  expect([1, 2]).toContain(e.accorgimenti.length)
  for (const t of [e.nome, ...e.passaggi, ...e.accorgimenti]) expect(t).toMatch(/^[A-ZÀ-Ú]/)
  for (const t of [...e.passaggi, ...e.accorgimenti]) expect(t).toMatch(/[.]$/)
})
test('nessun errore di traduzione noto e nessun riferimento alle immagini di terzi', () => {
  const testo = JSON.stringify(catalogo)
  expect(testo).not.toMatch(/trappole|tozza|affondamento|ispicchi|sbarra da slitta|macchina da slitta|\bcore\b|ripetizioni desiderat/i)
  expect(testo).not.toMatch(/gymvisual|\.gif|\.jpg|media_id/i)
})
test('i nomi sono quelli originali in inglese', () => {
  const nome = (id: string) => CATALOGO.find(e => e.id === id)!.nome
  expect([nome('squat-bilanciere'), nome('affondi-camminata'), nome('ponte-glutei')]).toEqual(['Barbell full squat', 'Walking lunge', 'Low glute bridge on floor'])
  expect(CATALOGO.map(e => e.nome).join()).not.toMatch(/[à-ú]|\b(con|alla|della|sulle|dei|per)\b/)
})
test('le schede iniziali usano solo esercizi del catalogo', () => {
  const ids = new Set(CATALOGO.map(e => e.id))
  expect(statoIniziale().schede.flatMap(x => x.voci.map(y => y.esercizioId)).filter(id => !ids.has(id))).toEqual([])
})
