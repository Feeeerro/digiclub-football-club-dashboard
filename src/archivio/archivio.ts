import { statoIniziale } from '../dati/iniziale'
import { VERSIONE } from '../dominio/orologio'
import type { StatoApp } from '../dominio/tipi'

export interface Sessione { stato: StatoApp; personaId?: string; percorso?: { id: string; passo: number } }
/** Unico punto di contatto con il salvataggio: in futuro può diventare un server. */
export interface Archivio {
  carica(): Sessione & { avviso?: 'ripristinato' }
  salva(x: Sessione): boolean
  svuota(): void
}
type Memoria = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const CHIAVE = 'club-demo'

function leggi(testo: string): Sessione | undefined {
  try {
    const x = JSON.parse(testo) as Sessione | null
    const modello = statoIniziale()
    if (x?.stato?.versione !== VERSIONE) return undefined
    const completo = (Object.keys(modello) as (keyof StatoApp)[]).every(k => Array.isArray(modello[k]) ? Array.isArray(x.stato[k]) : typeof x.stato[k] === typeof modello[k])
    if (!completo) return undefined
    return { ...x, personaId: x.stato.persone.some(p => p.id === x.personaId) ? x.personaId : undefined }
  } catch { return undefined }
}

export function archivioBrowser(memoria?: Memoria): Archivio {
  // L'accesso a localStorage può lanciare eccezioni, per esempio con i dati dei siti bloccati.
  const m = () => memoria ?? window.localStorage
  return {
    carica() {
      let testo: string | null = null
      try { testo = m().getItem(CHIAVE) } catch { /* si lavora senza salvataggio */ }
      if (testo === null) return { stato: statoIniziale() }
      return leggi(testo) ?? { stato: statoIniziale(), avviso: 'ripristinato' }
    },
    salva(x) { try { m().setItem(CHIAVE, JSON.stringify(x)); return true } catch { return false } },
    svuota() { try { m().removeItem(CHIAVE) } catch { /* niente da togliere */ } },
  }
}
