import { screen } from '@testing-library/react'
import { statoIniziale } from '../dati/iniziale'
import { apriPagina } from '../test-aiuti'

test('se "Fallo per me" non riesce, il motivo si legge', async () => {
  const tardi = { ...statoIniziale(), ora: '2026-12-17T18:00' }
  const { utente } = apriPagina('/area-medica/arrigoni', 'longo', tardi, { id: 'fastidio', passo: 2 })
  await utente.click(screen.getByRole('button', { name: 'Fallo per me' }))
  expect(screen.getByText('Scegli un orario futuro')).toBeVisible()
})
