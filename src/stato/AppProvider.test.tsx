import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { archivioBrowser } from '../archivio/archivio'
import { confermaLettura, inviaComunicazione } from '../dominio/comunicazioni'
import { AppProvider, useApp } from './AppProvider'

const memoria = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
const apri = (m = memoria()) => renderHook(() => useApp(), { wrapper: ({ children }: { children: ReactNode }) => <AppProvider archivio={archivioBrowser(m)}>{children}</AppProvider> })

test('senza ruolo non c’è nessun dato, scegliendo un ruolo arriva la sua vista', () => {
  const { result } = apri()
  expect(result.current.vista).toBeUndefined()
  expect(result.current.profili).toHaveLength(32)
  act(() => result.current.cambiaPersona('arrigoni'))
  expect(result.current.vista!.io.cognome).toBe('Arrigoni')
})
test('un’azione riuscita cambia i dati, avanza l’orologio e resta dopo la ricarica', () => {
  const m = memoria(), { result } = apri(m)
  act(() => result.current.cambiaPersona('arrigoni'))
  let esito
  act(() => { esito = result.current.esegui(s => confermaLettura(s, 'arrigoni', 'c-foto')) })
  expect(esito).toEqual({ ok: true })
  expect(result.current.vista!.ora).toBe('2026-12-17T15:41')
  const dopo = apri(m).result.current
  expect(dopo.vista!.comunicazioni.find(c => c.id === 'c-foto')!.letture.arrigoni).toBe('2026-12-17T15:40')
})
test('un’azione non permessa lascia tutto com’era e spiega perché', () => {
  const { result } = apri()
  act(() => result.current.cambiaPersona('arrigoni'))
  const prima = result.current.vista
  let esito
  act(() => { esito = result.current.esegui(s => inviaComunicazione(s, 'arrigoni', { destinazione: { tipo: 'gruppo', gruppo: 'tutti' }, oggetto: 'a', testo: 'b', importante: false })) })
  expect(esito).toEqual({ ok: false, errore: 'Il tuo ruolo non può scrivere a questo destinatario' })
  expect(result.current.vista).toBe(prima)
})
test('un’azione senza effetto non sposta l’orologio', () => {
  const { result } = apri()
  act(() => result.current.cambiaPersona('de-luca'))
  act(() => { result.current.esegui(s => s) })
  expect(result.current.vista!.ora).toBe('2026-12-17T15:40')
})
test('azzera riporta ai dati iniziali e mantiene il ruolo', () => {
  const { result } = apri()
  act(() => result.current.cambiaPersona('arrigoni'))
  act(() => { result.current.esegui(s => confermaLettura(s, 'arrigoni', 'c-foto')) })
  expect(result.current.modificato).toBe(true)
  act(() => result.current.azzera())
  expect(result.current.modificato).toBe(false)
  expect(result.current.vista!.io.id).toBe('arrigoni')
  expect(result.current.vista!.comunicazioni.find(c => c.id === 'c-foto')!.letture).toEqual({})
})
test('azzera chiude anche il percorso guidato, che non avrebbe più i suoi dati', () => {
  const { result } = apri()
  act(() => result.current.impostaSessione(x => ({ ...x, personaId: 'de-luca', percorso: { id: 'messaggio', passo: 2 } })))
  act(() => result.current.azzera())
  expect(result.current.sessione.percorso).toBeUndefined()
  expect(result.current.vista!.io.id).toBe('de-luca')
})
test('chi chiama sa se l’azione non ha cambiato nulla', () => {
  const { result } = apri()
  act(() => result.current.cambiaPersona('de-luca'))
  expect(result.current.esegui(s => s)).toEqual({ ok: true, invariato: true })
})
