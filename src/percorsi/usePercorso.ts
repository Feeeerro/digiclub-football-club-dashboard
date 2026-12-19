import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { statoIniziale } from '../dati/iniziale'
import { useApp, type Esito } from '../stato/AppProvider'
import { entra, PERCORSI, type Passo, type PercorsoId } from './percorsi'

/** Guida il visitatore da un ruolo all'altro. Il passo è salvato: una ricarica non lo perde. */
export function usePercorso() {
  const { sessione, impostaSessione, esegui } = useApp(), vai = useNavigate()
  const id = sessione.percorso?.id as PercorsoId | undefined, percorso = id && PERCORSI[id], indice = sessione.percorso?.passo ?? 0
  const passo: Passo | undefined = percorso?.passi[indice]

  const apri = useCallback((nuovo: PercorsoId, i: number, daCapo: boolean) => {
    const p = PERCORSI[nuovo].passi[i]
    let meta = ''
    impostaSessione(x => {
      const stato = entra(p, daCapo ? statoIniziale() : x.stato)
      meta = p.percorso(stato)
      return { stato, personaId: p.personaId, percorso: { id: nuovo, passo: i } }
    }, true)
    vai(meta)
  }, [impostaSessione, vai])

  return {
    id, percorso, passo, indice,
    finito: !!percorso && indice >= percorso.passi.length,
    fatto: !!passo?.fatto(sessione.stato),
    meta: passo?.percorso(sessione.stato),
    fuori: !!passo && sessione.personaId !== passo.personaId,
    avvia: (nuovo: PercorsoId) => apri(nuovo, 0, true),
    avanti: () => { if (!id || !percorso) return; if (indice + 1 < percorso.passi.length) apri(id, indice + 1, false); else impostaSessione(x => ({ ...x, percorso: { id, passo: indice + 1 } })) },
    falloPerMe: (): Esito => passo ? esegui(passo.falloPerMe) : { ok: true },
    torna: () => { if (passo) { impostaSessione(x => ({ ...x, personaId: passo.personaId }), true); vai(passo.percorso(sessione.stato)) } },
    esci: () => impostaSessione(x => ({ ...x, percorso: undefined })),
  }
}
