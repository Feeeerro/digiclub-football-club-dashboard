import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { NOME_STATO } from '../dominio/medica'
import { ultimeSedute } from '../dominio/misure'
import { personePermesse } from '../dominio/permessi'
import type { Disponibilita, Reparto } from '../dominio/tipi'
import { useVista } from '../stato/AppProvider'
import { dataLunga, NOME_REPARTO, NOME_RUOLO, quando } from '../ui/formato'
import { ArrowLeft, CheckCircle } from '../ui/icone'
import { nomeIntero } from '../ui/persone'
import { ElencoGiocatori } from '../ui/ElencoGiocatori'
import { MisureGiocatore, TestGiocatore } from '../ui/MisureGiocatore'
import { Riquadro } from '../ui/Riquadro'
import { NumeroMaglia, RiepilogoRosa, StatoGiocatore } from '../ui/StatoGiocatore'

export function Squadra() {
  const v = useVista(), con = (d: Disponibilita) => v.statiFisici.filter(x => x.stato === d)
  return (
    <>
      <div><h1>Disponibilità</h1><p className="muto">Aggiornata dal fisioterapista. I motivi medici restano riservati.</p></div>
      <section className="carta"><RiepilogoRosa stati={v.statiFisici} /></section>
      <section className="carta"><h2>A rischio</h2><ElencoGiocatori stati={con('a-rischio')} vuoto="Nessun giocatore a rischio." /></section>
      <section className="carta"><h2>Fermi</h2><ElencoGiocatori stati={con('fermo')} vuoto="Nessun giocatore fermo." /></section>
      <Riquadro titolo="Disponibili" icona={CheckCircle} riassunto={`${con('disponibile').length} giocatori`}><ElencoGiocatori stati={con('disponibile')} /></Riquadro>
    </>
  )
}

export function Rosa() {
  const v = useVista(), [reparto, setReparto] = useState<Reparto | ''>(''), [stato, setStato] = useState<Disponibilita | ''>('')
  const reparti = new Map(v.persone.map(p => [p.id, p.reparto]))
  const scelti = v.statiFisici.filter(x => (!reparto || reparti.get(x.giocatoreId) === reparto) && (!stato || x.stato === stato))
  return (
    <>
      <h1>Schede giocatori</h1>
      <div className="carta">
        <div className="filtri">
          <label>Reparto<select value={reparto} onChange={e => setReparto(e.target.value as Reparto | '')}><option value="">Tutti</option>{Object.entries(NOME_REPARTO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <label>Stato<select value={stato} onChange={e => setStato(e.target.value as Disponibilita | '')}><option value="">Tutti</option>{Object.entries(NOME_STATO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        </div>
        <ElencoGiocatori stati={scelti} vuoto="Nessun giocatore con questi filtri." />
      </div>
    </>
  )
}

export function SchedaGiocatore() {
  const { giocatoreId = '' } = useParams(), v = useVista()
  const x = v.statiFisici.find(y => y.giocatoreId === giocatoreId), p = v.persone.find(y => y.id === giocatoreId)
  const indietro = <Link to="/squadra/rosa" className="azioni"><ArrowLeft size={20} aria-hidden />Schede giocatori</Link>
  if (!x || !p) return <>{indietro}<p className="carta">Giocatore non trovato.</p></>
  const visita = v.visite.find(y => y.giocatoreId === giocatoreId && y.quando >= v.ora)
  const conDati = v.gps.some(g => g.giocatoreId === giocatoreId) || ultimeSedute(v).some(y => v.questionari.some(q => q.giocatoreId === giocatoreId && q.sedutaId === y.id))
  return (
    <>
      {indietro}
      <div className="testa-pagina">
        <div className="azioni"><NumeroMaglia numero={p.numero} /><div><h1>{nomeIntero(v, p.id)}</h1><p className="muto">{NOME_REPARTO[p.reparto!]}{p.ruolo === 'capitano' && `, ${NOME_RUOLO.capitano}`}</p></div></div>
        {personePermesse(v, v.io.id).includes(p.id) && <Link to={`/comunicazioni/nuova?a=${p.id}`} className="bottone secondo">Scrivi</Link>}
      </div>
      <section className="carta">
        <h2>Disponibilità</h2>
        <StatoGiocatore stato={x.stato} />
        {x.inAttesa && <p>In attesa del fisioterapista</p>}
        {x.indicazione && !x.inAttesa && <p>{x.indicazione}</p>}
        {x.rientro && <p>Rientro previsto {dataLunga(x.rientro)}</p>}
        {visita && <p>Visita {quando(visita.quando, v.ora)}</p>}
        <p className="muto">I motivi medici restano tra il giocatore e il fisioterapista.</p>
      </section>
      {conDati ? <><MisureGiocatore giocatoreId={p.id} /><TestGiocatore giocatoreId={p.id} /></> : <p className="carta vuoto">Per questo giocatore il tuo ruolo vede solo la disponibilità.</p>}
    </>
  )
}
