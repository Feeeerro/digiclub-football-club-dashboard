import { CATALOGO } from '../dominio/schede'
import { articolazione, intermedia, LUNGHEZZE, POSE, spalla } from './pose'

const ids = new Set(CATALOGO.map(e => e.id)), dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1])

test.each(Object.entries(POSE))('%s: esiste nel catalogo e il corpo ha misure possibili', (id, f) => {
  expect(ids.has(id)).toBe(true)
  // Anche durante il movimento gli arti non devono allungarsi, e la correzione della mano dev'essere piccola.
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const p = intermedia(f, t), libera = [0, 1].map(i => f.a.mano[i] + (f.b.mano[i] - f.a.mano[i]) * t)
    expect(dist(p.mano, libera)).toBeLessThanOrEqual(7)
    expect(dist(p.anca, p.piede)).toBeLessThanOrEqual(2 * LUNGHEZZE.gamba)
    expect(dist(p.anca, p.piede2)).toBeLessThanOrEqual(2 * LUNGHEZZE.gamba)
    expect(dist(spalla(p), p.mano)).toBeLessThanOrEqual(2 * LUNGHEZZE.braccio + 0.01)
    for (const q of [p.anca, p.mano, p.piede, p.piede2, spalla(p)]) { expect(q[0]).toBeGreaterThan(5); expect(q[0]).toBeLessThan(235); expect(q[1]).toBeLessThanOrEqual(196) }
  }
})
test('le due metà di un arto restano lunghe uguali', () => {
  const g = articolazione([100, 100], [130, 160], 46, 1)
  expect(dist([100, 100], g)).toBeCloseTo(46)
  expect(dist(g, [130, 160])).toBeCloseTo(46)
})
