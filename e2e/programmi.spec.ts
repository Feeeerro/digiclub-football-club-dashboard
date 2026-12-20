import { expect, test } from '@playwright/test'
import { controlla, entra, LARGHEZZE, sborda } from './aiuti'

const DOMANI = '/#/allenamenti/seduta-2026-12-18'

// I flussi più densi dell'app: devono restare usabili anche su un telefono stretto.
for (const width of LARGHEZZE) {
  test(`programma, squadre, settimana, GPS e visite a ${width} px`, async ({ page }) => {
    const problemi = controlla(page), foto = (nome: string) => process.env.FOTO && page.screenshot({ path: `${process.env.FOTO}/${nome}-${width}.png`, fullPage: true })
    await page.setViewportSize({ width, height: 800 })

    await entra(page, 'Allenatore')
    await page.goto(DOMANI)
    await expect(page.getByRole('heading', { name: 'Programma', exact: true })).toBeVisible()
    expect(await sborda(page)).toBe(0); await foto('dettaglio')
    await page.getByRole('link', { name: 'Modifica il programma', exact: true }).click()
    await page.getByRole('button', { name: 'Aggiungi Torneino' }).click()
    await expect(page.getByText('Torneino è in fondo al programma, alle 11:00.')).toBeVisible()
    // Nessuna parola spezzata a metà: "Riscaldamento" sta su una riga sola.
    expect(await page.getByRole('group', { name: /Riscaldamento/ }).getByText('Riscaldamento', { exact: true }).last().evaluate(e => e.getClientRects().length)).toBe(1)
    expect(await sborda(page)).toBe(0); await foto('programma')
    await page.getByRole('group', { name: /Torneino/ }).getByRole('button', { name: 'Crea le squadre' }).click()
    const finestra = page.getByRole('dialog', { name: 'Squadre' })
    await expect(finestra).toBeVisible()
    expect(await finestra.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0); await foto('squadre')
    await finestra.getByRole('button', { name: 'Usa queste squadre' }).click()
    await page.getByRole('button', { name: 'Salva il programma' }).click()
    await expect(page.getByRole('main').getByText('Torneino')).toBeVisible()

    await entra(page, 'Team manager')
    await page.goto('/#/allenamenti/settimana')
    await page.getByRole('button', { name: 'Copia dalla settimana prima' }).click()
    expect(await sborda(page)).toBe(0); await foto('settimana')
    await page.getByRole('button', { name: /^Salva \d+ allenamenti$/ }).click()
    await expect(page.getByRole('heading', { name: 'Allenamenti', level: 1 })).toBeVisible()
    expect(await sborda(page)).toBe(0); await foto('allenamenti')

    await entra(page, 'Preparatore atletico')
    await page.goto('/#/dati/gps/inserisci')
    await expect(page.getByLabel('Distanza, km, Roberto Ferrari')).toBeVisible()
    await page.getByLabel('Massima, km/h, Roberto Ferrari').focus()
    // Scorrendo di lato si vede ancora di chi è la riga.
    const nome = await page.getByRole('cell', { name: 'Roberto Ferrari', exact: true }).boundingBox()
    expect(nome!.x).toBeGreaterThanOrEqual(0)
    expect(await sborda(page)).toBe(0); await foto('gps')

    await entra(page, 'Fisioterapista')
    await page.goto('/#/area-medica/visite')
    await expect(page.getByLabel('Giocatore', { exact: true })).toBeVisible()
    expect(await sborda(page)).toBe(0); await foto('visite')

    await entra(page, 'Giocatore')
    await page.goto(DOMANI)
    await expect(page.getByText('Programma dei portieri')).toHaveCount(0)
    expect(await sborda(page)).toBe(0); await foto('giocatore')
    expect(problemi).toEqual([])
  })
}
