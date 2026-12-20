import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Protezione } from './Protezione'

test('se una pagina si rompe resta una via d’uscita', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const riparti = vi.fn(), Rotta = () => { throw new RangeError('Invalid time value') }
  render(<Protezione riparti={riparti}><Rotta /></Protezione>)
  expect(screen.getByRole('heading', { name: 'Qualcosa si è bloccato' })).toBeVisible()
  expect(screen.getByText('Demo: infortuni, dati e messaggi inventati')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Riporta tutto all’inizio' }))
  expect(riparti).toHaveBeenCalledOnce()
})
