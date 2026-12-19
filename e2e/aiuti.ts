import { expect, type Page } from '@playwright/test'

export const RUOLI = ['Direttore sportivo', 'Team manager', 'Allenatore', 'Allenatore in seconda', 'Allenatore dei portieri', 'Preparatore atletico', 'Match analyst', 'Fisioterapista', 'Capitano', 'Giocatore']
export const LARGHEZZE = [360, 768, 1440]

export async function entra(page: Page, ruolo: string) {
  await page.goto('/')
  await page.getByRole('button', { name: ruolo, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^Ciao / })).toBeVisible()
}
/** Raccoglie errori in console e richieste fuori dalla demo. */
export function controlla(page: Page) {
  const problemi: string[] = []
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') problemi.push(m.text()) })
  page.on('pageerror', e => problemi.push(e.message))
  page.on('request', r => { if (!/^(http:\/\/localhost:4199|data:|blob:)/.test(r.url())) problemi.push('richiesta esterna: ' + r.url()) })
  return problemi
}
export const sborda = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
