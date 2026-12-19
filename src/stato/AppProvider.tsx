import { createContext, startTransition, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { archivioBrowser, type Archivio, type Sessione } from '../archivio/archivio'
import { statoIniziale } from '../dati/iniziale'
import { avanza, ORA_INIZIALE } from '../dominio/orologio'
import type { Persona, StatoApp } from '../dominio/tipi'
import { vistaPer, type Vista } from '../dominio/vista'

export type Esito = { ok: true; invariato?: true } | { ok: false; errore: string }
interface App {
  vista?: Vista
  profili: Persona[]
  /** Applica una regola. Se la regola rifiuta, lo stato non cambia e l'errore torna a chi ha chiamato. */
  esegui(f: (s: StatoApp) => StatoApp): Esito
  cambiaPersona(id?: string): void
  azzera(): void
  modificato: boolean
  avviso?: string
  chiudiAvviso(): void
  sessione: Sessione
  /** conPagina: da usare insieme a un cambio di indirizzo, così ruolo e pagina cambiano nello stesso momento. */
  impostaSessione(f: (x: Sessione) => Sessione, conPagina?: boolean): void
}

const Contesto = createContext<App | null>(null)

export function useApp(): App {
  const app = useContext(Contesto)
  if (!app) throw new Error('useApp va usato dentro AppProvider')
  return app
}
/** Per le pagine, che esistono solo quando un ruolo è stato scelto. */
export function useVista(): Vista {
  const { vista } = useApp()
  if (!vista) throw new Error('Nessun ruolo scelto')
  return vista
}

export function AppProvider({ children, archivio: dato }: { children: ReactNode; archivio?: Archivio }) {
  const [archivio] = useState(() => dato ?? archivioBrowser())
  const [iniziale] = useState(() => archivio.carica())
  const [sessione, setSessione] = useState<Sessione>(() => ({ stato: iniziale.stato, personaId: iniziale.personaId, percorso: iniziale.percorso }))
  const [avviso, setAvviso] = useState(iniziale.avviso && 'I dati salvati non erano leggibili: la demo è ripartita dall’inizio.')
  // Il riferimento è sempre aggiornato: due tocchi rapidi vedono ciascuno il risultato del precedente.
  const corrente = useRef(sessione)

  const impostaSessione = useCallback((f: (x: Sessione) => Sessione, conPagina = false) => {
    corrente.current = f(corrente.current)
    archivio.salva(corrente.current)
    // Il router aggiorna l'indirizzo in una transizione: solo nella stessa transizione i due cambi arrivano insieme.
    // Altrimenti la pagina aperta esiste per un istante con la persona nuova, e un messaggio risulterebbe letto da lei.
    if (conPagina) startTransition(() => setSessione(corrente.current))
    else setSessione(corrente.current)
  }, [archivio])

  const esegui = useCallback((f: (s: StatoApp) => StatoApp): Esito => {
    try {
      const prima = corrente.current.stato, dopo = f(prima)
      if (dopo === prima) return { ok: true, invariato: true }
      impostaSessione(x => ({ ...x, stato: avanza(dopo) }))
      return { ok: true }
    } catch (e) {
      return { ok: false, errore: e instanceof Error ? e.message : 'Qualcosa non ha funzionato. Riprova.' }
    }
  }, [impostaSessione])

  const cambiaPersona = useCallback((personaId?: string) => impostaSessione(x => ({ ...x, personaId }), true), [impostaSessione])
  const azzera = useCallback(() => impostaSessione(x => ({ personaId: x.personaId, stato: statoIniziale() }), true), [impostaSessione])
  const chiudiAvviso = useCallback(() => setAvviso(undefined), [])

  const { stato, personaId } = sessione
  const vista = useMemo(() => personaId ? vistaPer(stato, personaId) : undefined, [stato, personaId])
  const app = useMemo<App>(() => ({
    vista, profili: stato.persone, esegui, cambiaPersona, azzera, modificato: stato.ora !== ORA_INIZIALE, avviso, chiudiAvviso, sessione, impostaSessione,
  }), [vista, stato, esegui, cambiaPersona, azzera, avviso, chiudiAvviso, sessione, impostaSessione])
  return <Contesto.Provider value={app}>{children}</Contesto.Provider>
}
