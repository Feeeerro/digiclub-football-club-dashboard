import { CLUB_BASE, coloreLeggibile, contrasto, iniziali, leggiClub, linkClub } from './club'

test('legge nome e colore dal link', () => {
  expect(leggiClub('?club=Real%20Borgo&colore=7A1432')).toEqual({ nome: 'Real Borgo', colore: '#7A1432' })
})
test.each(['', '?club=&colore=', '?club=%20%20', '?colore=zzz', '?colore=12345', '?club=%E0%A4%A'])('con un link vuoto o rotto si torna al club di base: %s', x => {
  const c = leggiClub(x)
  expect(c.colore).toBe(CLUB_BASE.colore)
  expect(c.nome.length).toBeGreaterThan(0)
})
test('un nome lunghissimo viene tagliato a 40 caratteri, i caratteri di controllo tolti', () => {
  expect(leggiClub('?club=' + 'a'.repeat(200)).nome).toHaveLength(40)
  expect(leggiClub('?club=Real%0A%00Borgo').nome).toBe('Real Borgo')
})
test.each(['#FFE600', '#FFFFFF', '#7FDBFF', '#1D3FA6', '#000000', '#FF0000', '#00AA55'])('%s diventa un colore su cui il testo si legge', hex => {
  const c = coloreLeggibile(hex)
  const mescola = (a: string, b: string, q: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * q + parseInt(b.slice(i, i + 2), 16) * (1 - q)).toString(16).padStart(2, '0')).join('')
  expect(contrasto(c, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
  expect(contrasto(mescola('#FFFFFF', c, 0.07), '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
  expect(contrasto(c, mescola(c, '#FFFFFF', 0.08))).toBeGreaterThanOrEqual(4.5)
})
test('un colore già leggibile non viene toccato', () => {
  for (const c of ['#1D3FA6', '#7A1432', '#0B5D3B']) expect(coloreLeggibile(c)).toBe(c)
})
test('il link creato si rilegge uguale', () => {
  const c = { nome: 'Città & Sport "1920"', colore: '#0B5D3B' }
  const link = linkClub('https://esempio.it/demo/index.html?club=vecchio#/oggi', c)
  expect(leggiClub(new URL(link).search)).toEqual(c)
  expect(link).toMatch(/^https:\/\/esempio\.it\/demo\/index\.html\?[^#]*$/)
})
test.each([['US Montelago', 'UM'], ['Real Borgo Calcio', 'RB'], ['Juve', 'J'], ['1920', '1']])('iniziali di %s: %s', (nome, i) => expect(iniziali(nome)).toBe(i))
