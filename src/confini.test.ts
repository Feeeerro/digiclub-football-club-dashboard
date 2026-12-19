import { readdirSync, readFileSync } from 'node:fs'

const file = readdirSync('src/pagine').filter(f => f.endsWith('.tsx') && !f.endsWith('.test.tsx'))

test.each(file)('%s legge solo la vista filtrata', f => {
  const testo = readFileSync(`src/pagine/${f}`, 'utf8')
  expect(testo).not.toMatch(/from '\.\.\/dati\//)
  expect(testo).not.toMatch(/StatoApp|sessione\.stato/)
})
test('nessun indirizzo esterno caricato dalle pagine', () => {
  expect(file.length).toBeGreaterThan(0)
  for (const f of file) expect(readFileSync(`src/pagine/${f}`, 'utf8')).not.toMatch(/src=["{]["'`]?https?:/)
})
