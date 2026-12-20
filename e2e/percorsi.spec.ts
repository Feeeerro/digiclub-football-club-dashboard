import { expect, test, type Page } from '@playwright/test'
import { controlla, entra, sborda } from './aiuti'

const barra = (p: Page) => p.getByRole('region', { name: 'Percorso guidato' })
const avanti = (p: Page) => barra(p).getByRole('button', { name: 'Avanti' })
const perMe = (p: Page) => barra(p).getByRole('button', { name: 'Fallo per me' })
const PERCORSI = [['Il fastidio che nessuno sapeva', 7], ['Il messaggio finito troppo in alto', 4]] as const

for (const width of [360, 1440]) for (const [nome, passi] of PERCORSI) {
  test(`${nome}, tutto con "Fallo per me" a ${width}px`, async ({ page }) => {
    const problemi = controlla(page)
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await page.getByRole('button', { name: nome }).click()
    for (let i = 1; i <= passi; i++) {
      await expect(barra(page)).toContainText(`Passo ${i} di ${passi}`)
      await expect(page.locator('.guidato')).toBeInViewport()
      expect(await sborda(page)).toBeLessThanOrEqual(0)
      if (await perMe(page).isVisible()) await perMe(page).click()
      await avanti(page).click()
      await page.waitForTimeout(150)
      expect(await page.getByText('non è disponibile per il tuo ruolo').count(), `avviso fuori posto dopo il passo ${i}`).toBe(0)
    }
    await expect(page.getByRole('heading', { name: 'Che cosa è cambiato' })).toBeVisible()
    await page.getByRole('button', { name: 'Prova liberamente' }).click()
    await expect(barra(page)).toBeHidden()
    expect(problemi).toEqual([])
  })
}

test('il fastidio con le proprie mani, dal telefono', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await page.getByRole('button', { name: PERCORSI[0][0] }).click()
  await expect(avanti(page)).toBeDisabled()
  await page.getByText('7', { exact: true }).click()
  await page.getByText('Sì', { exact: true }).click()
  await page.getByLabel('Dove').selectOption('Ginocchio')
  await page.getByRole('button', { name: 'Invia', exact: true }).click()
  await avanti(page).click()
  await expect(page.getByRole('link', { name: /Andrea Arrigoni/ }).first()).toBeVisible()
  await avanti(page).click()
  await page.getByRole('button', { name: 'Fissa la visita' }).click()
  await avanti(page).click()
  await page.getByLabel('Indicazione per lo staff').fill('Lavoro ridotto fino a sabato')
  await page.getByRole('button', { name: 'Salva disponibilità' }).click()
  await avanti(page).click()
  await expect(page.locator('.riepilogo')).toContainText('19')
  await expect(page.locator('main')).not.toContainText(/ginocchio/i)
})

test('il messaggio con le proprie mani', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: PERCORSI[1][0] }).click()
  await page.getByRole('button', { name: 'Invia', exact: true }).click()
  await avanti(page).click()
  await page.getByRole('main').getByRole('listitem').first().getByRole('link').click()
  await page.getByRole('button', { name: 'Ho letto' }).click()
  await avanti(page).click()
  await expect(page.getByText('Letta da 20 su 24')).toBeVisible()
  await page.getByRole('button', { name: 'Sollecita chi manca' }).click()
  await avanti(page).click()
  await expect(page.getByText('Letta da 24 su 24')).toBeVisible()
})

test('ricarica, Indietro ed Esci non bloccano il percorso', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: PERCORSI[0][0] }).click()
  await perMe(page).click()
  await avanti(page).click()
  await expect(barra(page)).toContainText('Passo 2 di 7')
  await page.reload()
  await expect(barra(page)).toContainText('Passo 2 di 7')
  await avanti(page).click()
  await page.goBack()
  await barra(page).getByRole('button', { name: 'Torna al passo' }).click()
  await expect(page.locator('.guidato')).toBeInViewport()
  await barra(page).getByRole('button', { name: 'Esci dal percorso' }).click()
  await expect(barra(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('se ci sono modifiche, avverte prima di azzerarle', async ({ page }) => {
  await entra(page, 'Giocatore')
  await page.getByRole('button', { name: 'Ho letto' }).click()
  await page.goto('/#/')
  await page.getByRole('button', { name: PERCORSI[0][0] }).click()
  await expect(page.getByText('Le modifiche fatte finora verranno azzerate.')).toBeVisible()
  await page.getByRole('button', { name: 'Annulla' }).click()
  await expect(barra(page)).toBeHidden()
  await page.getByRole('button', { name: PERCORSI[0][0] }).click()
  await page.getByRole('button', { name: 'Inizia il percorso' }).click()
  await expect(barra(page)).toContainText('Passo 1 di 7')
})

test('il primo passo si completa con la sola tastiera', async ({ page }) => {
  await page.goto('/')
  const vaiA = async (nome: string | RegExp, ruolo: 'button' | 'radio' | 'combobox') => {
    const meta = page.getByRole(ruolo, { name: nome, exact: typeof nome === 'string' })
    for (let i = 0; i < 60; i++) {
      if (await meta.evaluate(e => e === document.activeElement).catch(() => false)) return
      await page.keyboard.press('Tab')
    }
    throw new Error(`Con Tab non si raggiunge: ${nome}`)
  }
  await vaiA(PERCORSI[0][0], 'button')
  await page.keyboard.press('Enter')
  await expect(barra(page)).toBeVisible()
  await vaiA('1', 'radio')
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight')
  await vaiA('No', 'radio')
  await page.keyboard.press('ArrowRight')
  await vaiA('Dove', 'combobox')
  await page.keyboard.type('Gin')
  await vaiA('Invia', 'button')
  await page.keyboard.press('Enter')
  await vaiA('Avanti', 'button')
  await page.keyboard.press('Enter')
  await expect(barra(page)).toContainText('Passo 2 di 7')
})
