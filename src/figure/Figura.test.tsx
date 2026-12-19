import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Figura } from './Figura'

const movimento = (ridotto: boolean) => { window.matchMedia = (q: string) => ({ matches: ridotto && q.includes('reduce') }) as MediaQueryList }

test('un esercizio senza figura non mostra nulla', () => {
  const { container } = render(<Figura esercizioId="cerchi-caviglie" nome="Cerchi" />)
  expect(container).toBeEmptyDOMElement()
})
test('il movimento si ferma e riparte', async () => {
  movimento(false)
  render(<Figura esercizioId="squat-bilanciere" nome="Squat con bilanciere" />)
  expect(screen.getByRole('img', { name: /Squat con bilanciere/ })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Ferma il movimento' }))
  expect(screen.getByRole('button', { name: 'Mostra il movimento' })).toBeVisible()
})
test('con il movimento ridotto parte ferma', () => {
  movimento(true)
  render(<Figura esercizioId="squat-bilanciere" nome="Squat" />)
  expect(screen.getByRole('button', { name: 'Mostra il movimento' })).toBeVisible()
})
