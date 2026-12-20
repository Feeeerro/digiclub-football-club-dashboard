import { expect, test } from '@playwright/test'
import { controlla, entra, LARGHEZZE, RUOLI, sborda } from './aiuti'

for (const ruolo of RUOLI) test(`${ruolo}: ogni voce di menu, a ogni larghezza`, async ({ page }) => {
  const problemi = controlla(page)
  await page.setViewportSize({ width: 1440, height: 800 })
  await entra(page, ruolo)
  const voci = await page.locator('aside .menu a').evaluateAll(a => [...new Set(a.map(x => x.getAttribute('href')!))])
  expect(voci.length).toBeGreaterThanOrEqual(6)
  // Una pagina di dettaglio per sezione, quella del primo collegamento.
  const pagine = [...voci, '#/crediti']
  for (const voce of voci) {
    await page.goto('/' + voce)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const primo = await page.locator('main a[href^="#/"]').evaluateAll(a => a.map(x => x.getAttribute('href')!).find(h => h.split('/').length > 2))
    if (primo && !pagine.includes(primo)) pagine.push(primo)
  }
  for (const pagina of pagine) {
    await page.goto('/' + pagina)
    await expect(page.getByRole('heading', { level: 1 }), pagina).toBeVisible()
    await expect(page.getByText('Demo: infortuni, dati e messaggi inventati')).toBeVisible()
    for (const width of LARGHEZZE) {
      await page.setViewportSize({ width, height: 800 })
      expect(await sborda(page), `${pagina} a ${width}px`).toBeLessThanOrEqual(0)
    }
    expect(await page.getByText('non è disponibile per il tuo ruolo').count(), pagina).toBe(0)
  }
  expect(problemi).toEqual([])
})

test('un indirizzo non permesso riporta a Oggi con una spiegazione', async ({ page }) => {
  await entra(page, 'Allenatore')
  await page.goto('/#/area-medica/arrigoni')
  await expect(page.getByText('Questa pagina non è disponibile per il tuo ruolo')).toBeVisible()
  await expect(page).toHaveURL(/#\/oggi$/)
})
test('il menu del telefono si apre, si chiude con Esc e restituisce il focus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await entra(page, 'Giocatore')
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  await menu.click()
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Area medica' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(menu).toBeFocused()
})
test('cambiare ruolo porta alla pagina Oggi del nuovo ruolo', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await entra(page, 'Giocatore')
  await page.getByLabel('Stai guardando come').locator('visible=true').selectOption('Fisioterapista')
  await expect(page.getByRole('heading', { name: 'Ciao Chiara' })).toBeVisible()
})
test('un oggetto lunghissimo senza spazi va a capo sul telefono', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await entra(page, 'Team manager')
  await page.goto('/#/comunicazioni/nuova')
  await page.getByLabel('A chi').selectOption('Tutta la squadra')
  await page.getByLabel('Oggetto').fill('a'.repeat(200))
  await page.getByLabel('Messaggio').fill('b'.repeat(400))
  await page.getByRole('button', { name: 'Invia' }).click()
  await page.getByRole('link', { name: /aaaa/ }).waitFor()
  expect(await sborda(page)).toBeLessThanOrEqual(0)
  await page.getByRole('link', { name: /aaaa/ }).click()
  await expect(page.getByText('Letta da 0 su 24')).toBeVisible()
  expect(await sborda(page)).toBeLessThanOrEqual(0)
})

test('i controlli da telefono sono abbastanza grandi', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await entra(page, 'Giocatore')
  for (const pagina of ['oggi', 'comunicazioni', 'area-medica', 'schede/sc-1', 'allenamenti']) {
    await page.goto('/#/' + pagina)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const piccoli = await page.locator('button:visible, select:visible, input:visible, summary:visible').evaluateAll(e => e.map(x => {
      const r = (x.closest('label') ?? x).getBoundingClientRect()
      return { testo: (x.textContent || x.getAttribute('aria-label') || x.id).slice(0, 30), alto: Math.round(r.height) }
    }).filter(x => x.alto < 44))
    expect(piccoli, pagina).toEqual([])
  }
})
test('su telefono nessun testo va a capo lettera per lettera', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  for (const [ruolo, pagine] of [['Preparatore atletico', ['dati', 'dati/gps', 'dati/test', 'schede/nuova', 'convocazioni']], ['Direttore sportivo', ['oggi', 'andamento', 'squadra']], ['Giocatore', ['schede/sc-1', 'dati', 'oggi']]] as const) {
    await entra(page, ruolo)
    for (const pagina of pagine) {
      await page.goto('/#/' + pagina)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const storti = await page.locator('th:visible, td:visible, button:visible, .riga strong:visible').evaluateAll(e => e.filter(x => {
        const righe = x.getBoundingClientRect().height / 24
        return righe > 3.5 && (x.textContent ?? '').length < 40
      }).map(x => x.textContent))
      expect(storti, pagina).toEqual([])
    }
  }
})
