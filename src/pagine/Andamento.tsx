import { useState } from 'react'
import { Link } from 'react-router-dom'
import { caricoSettimana, faticaMedia, presenze, ultimeSedute } from '../dominio/misure'
import type { Disponibilita, Reparto } from '../dominio/tipi'
import { useVista } from '../stato/AppProvider'
import { giorno, NOME_REPARTO, numero } from '../ui/formato'
import { Grafico } from '../ui/Grafico'
import { nomeIntero } from '../ui/persone'
import { StatoGiocatore } from '../ui/StatoGiocatore'

const ORDINE: Record<Disponibilita, number> = { fermo: 0, 'a-rischio': 1, disponibile: 2 }
const CRITERI = { stato: 'Disponibilità, prima chi è fermo', presenze: 'Presenze, dal più basso', carico: 'Carico, dal più alto', reparto: 'Reparto' }

export function Andamento() {
  const v = useVista(), [criterio, setCriterio] = useState<keyof typeof CRITERI>('stato')
  const reparti = Object.keys(NOME_REPARTO) as Reparto[]
  const righe = v.statiFisici.map(x => {
    const p = presenze(v, x.giocatoreId), reparto = v.persone.find(y => y.id === x.giocatoreId)!.reparto!
    return { id: x.giocatoreId, stato: x.stato, reparto, presenze: p.totale ? p.presenti / p.totale : 0, carico: caricoSettimana(v, x.giocatoreId) }
  })
  righe.sort((a, b) => criterio === 'presenze' ? a.presenze - b.presenze : criterio === 'carico' ? b.carico - a.carico : criterio === 'reparto' ? reparti.indexOf(a.reparto) - reparti.indexOf(b.reparto) : ORDINE[a.stato] - ORDINE[b.stato])
  const punti = ultimeSedute(v, 6).flatMap(x => { const f = faticaMedia(v, x.id); return f === undefined ? [] : [{ etichetta: `${giorno(x.inizio)} ${+x.inizio.slice(8, 10)}`, valore: f }] })
  return (
    <>
      <div><h1>Andamento</h1><p className="muto">Ultime quattro settimane. Apri un giocatore per vedere fatica, GPS e test.</p></div>
      <section className="carta"><Grafico titolo="Fatica media per seduta" unita="da 1 a 10" decimali={1} punti={punti} /></section>
      <section className="carta">
        <div className="filtri"><label>Ordina per<select value={criterio} onChange={e => setCriterio(e.target.value as keyof typeof CRITERI)}>{Object.entries(CRITERI).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
        <div className="tabella"><table aria-label="Confronto tra i giocatori">
          <thead><tr><th>Giocatore</th><th>Stato</th><th>Presenze</th><th>Carico, 7 giorni</th><th>Reparto</th></tr></thead>
          <tbody>{righe.map(r => <tr key={r.id}><td><Link to={`/squadra/${r.id}`}>{nomeIntero(v, r.id)}</Link></td><td><StatoGiocatore stato={r.stato} /></td><td>{numero(r.presenze * 100)}%</td><td>{r.carico ? numero(r.carico) : '–'}</td><td>{NOME_REPARTO[r.reparto]}</td></tr>)}</tbody>
        </table></div>
      </section>
    </>
  )
}
