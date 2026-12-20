import { expect, test } from '@playwright/test'
import { entra } from './aiuti'

const TELEFONO = { width: 360, height: 740 }

test('dati salvati che rompono una pagina: si riparte da un pulsante', async ({ page }) => {
  await entra(page, 'Giocatore')
  await page.evaluate(() => {
    const x = JSON.parse(localStorage.getItem('club-demo')!)
    x.stato.visite.push({ id: 'v-rotta', giocatoreId: 'arrigoni', quando: 'T17:00', motivo: '' })
    localStorage.setItem('club-demo', JSON.stringify(x))
  })
  await page.goto('/#/area-medica')
  await page.reload()
  await page.getByRole('button', { name: 'Riporta tutto all’inizio' }).click()
  await expect(page.getByRole('button', { name: 'Giocatore', exact: true })).toBeVisible()
  await entra(page, 'Giocatore')
})
test('cambiare ruolo con un messaggio aperto non lo segna letto', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await entra(page, 'Team manager')
  await page.goto('/#/comunicazioni/nuova')
  await page.getByLabel('A chi').selectOption('Tutta la squadra')
  await page.getByLabel('Oggetto').fill('Pullman')
  await page.getByLabel('Messaggio').fill('Parte alle 9')
  await page.getByRole('button', { name: 'Invia' }).click()
  await page.getByRole('link', { name: /Pullman/ }).click()
  await expect(page.getByText('Letta da 0 su 24')).toBeVisible()
  await page.getByLabel('Stai guardando come').locator('visible=true').selectOption('Giocatore')
  await expect(page.getByRole('heading', { name: 'Ciao Andrea' })).toBeVisible()
  const letture = await page.evaluate(() => JSON.parse(localStorage.getItem('club-demo')!).stato.comunicazioni.find((c: { oggetto: string }) => c.oggetto === 'Pullman').letture)
  expect(letture).toEqual({})
  await expect(page.getByRole('main').getByRole('link', { name: /Pullman/ })).toBeVisible()
})
test('riportare tutto all’inizio durante un percorso lo chiude', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Il messaggio finito troppo in alto' }).click()
  const barra = page.getByRole('region', { name: 'Percorso guidato' })
  await barra.getByRole('button', { name: 'Fallo per me' }).click()
  await barra.getByRole('button', { name: 'Avanti' }).click()
  await page.getByRole('button', { name: 'Riporta tutto all’inizio' }).click()
  await page.getByRole('button', { name: 'Sì, ricomincia' }).click()
  await expect(barra).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
test('sul telefono la conferma non copre la barra del percorso', async ({ page }) => {
  await page.setViewportSize(TELEFONO)
  await page.goto('/')
  await page.getByRole('button', { name: 'Il messaggio finito troppo in alto' }).click()
  await page.getByRole('button', { name: 'Invia', exact: true }).click()
  const conferma = page.locator('.messaggio'), barra = page.getByRole('region', { name: 'Percorso guidato' })
  await expect(conferma).toContainText('Comunicazione inviata')
  const m = await conferma.boundingBox(), b = (await barra.boundingBox())!
  expect(!m || m.y + m.height <= b.y || m.y >= b.y + b.height).toBe(true)
})
test('l’avviso sui dati inventati resta in vista scorrendo, senza coprire la testata', async ({ page }) => {
  for (const viewport of [TELEFONO, { width: 1440, height: 800 }]) {
    await page.setViewportSize(viewport)
    await entra(page, 'Giocatore')
    await page.goto('/#/squadra')
    await page.goto('/#/comunicazioni')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 600))
    await page.waitForTimeout(100)
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(50)
    const avviso = (await page.locator('.avviso-demo').boundingBox())!, testata = (await page.locator('.testata').boundingBox())!
    expect(avviso.y).toBe(0)
    expect(await page.locator('.avviso-demo').evaluate(e => e.scrollWidth - e.clientWidth), 'testo tagliato').toBe(0)
    expect(testata.y).toBeGreaterThanOrEqual(avviso.height - 1)
  }
})
test('"Disponibile" sta su una riga sola nel modulo del fisioterapista', async ({ page }) => {
  await page.setViewportSize(TELEFONO)
  await entra(page, 'Fisioterapista')
  await page.goto('/#/area-medica/arrigoni')
  const righe = await page.locator('.scelte label').filter({ hasText: 'Disponibile' }).evaluate(e => {
    const r = document.createRange(); r.selectNodeContents(e)
    return new Set([...r.getClientRects()].filter(x => x.width > 1 && x.height < 40).map(x => Math.round(x.top))).size
  })
  expect(righe).toBe(1)
})
test('segnato un esercizio, sul telefono si vede il titolo del successivo', async ({ page }) => {
  await page.setViewportSize(TELEFONO)
  await entra(page, 'Giocatore')
  await page.goto('/#/schede/sc-1')
  await page.getByRole('button', { name: 'Segna come fatto' }).dblclick()
  await expect(page.getByText('Esercizio 2 di 4')).toBeInViewport()
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
})
test('scelto un ruolo dal telefono, la pagina si apre dall’inizio', async ({ page }) => {
  await page.setViewportSize(TELEFONO)
  for (const ruolo of ['Fisioterapista', 'Allenatore']) {
    await entra(page, ruolo)
    await expect.poll(() => page.evaluate(() => scrollY), { message: ruolo }).toBe(0)
  }
  // Anche restando su Oggi: cambia solo il ruolo, non l'indirizzo.
  await page.evaluate(() => window.scrollTo(0, 500))
  await page.getByLabel('Stai guardando come').locator('visible=true').selectOption('Preparatore atletico')
  await expect(page.getByRole('heading', { name: 'Ciao Luca' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})
