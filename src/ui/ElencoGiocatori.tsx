import { Link } from 'react-router-dom'
import type { StatoFisico } from '../dominio/tipi'
import { useVista } from '../stato/AppProvider'
import { quando } from './formato'
import { nomeIntero, trovaPersona } from './persone'
import { dettaglioStato, NumeroMaglia, StatoGiocatore } from './StatoGiocatore'

export function ElencoGiocatori({ stati, vuoto }: { stati: StatoFisico[]; vuoto?: string }) {
  const v = useVista()
  if (!stati.length) return <p className="vuoto">{vuoto}</p>
  return (
    <ul className="righe">{stati.map(x => {
      const visita = v.visite.find(y => y.giocatoreId === x.giocatoreId && y.quando >= v.ora), dettaglio = dettaglioStato(x)
      return (
        <li key={x.giocatoreId}>
          <Link to={`/squadra/${x.giocatoreId}`} className="riga" data-guida={`giocatore-${x.giocatoreId}`}>
            <NumeroMaglia numero={trovaPersona(v, x.giocatoreId).numero} />
            <span><strong>{nomeIntero(v, x.giocatoreId)}</strong>{dettaglio && <span className="sotto">{dettaglio}</span>}{visita && <span className="sotto">Visita {quando(visita.quando, v.ora)}</span>}</span>
            <StatoGiocatore stato={x.stato} />
          </Link>
        </li>
      )
    })}</ul>
  )
}
