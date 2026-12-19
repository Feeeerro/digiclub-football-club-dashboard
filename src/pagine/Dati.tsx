import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { aggiungiTest, caricoSettimana, confrontoTest, faticaMedia, PROVE, ultimeSedute, type Prova } from '../dominio/misure'
import type { Reparto } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore } from '../ui/Campi'
import { giorno, maiuscola, NOME_REPARTO, numero, quando } from '../ui/formato'
import { Grafico } from '../ui/Grafico'
import { EsitoTest, MisureGiocatore, TestGiocatore } from '../ui/MisureGiocatore'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero } from '../ui/persone'

const mio = (Pagina: () => React.ReactNode) => () => useVista().io.area === 'spogliatoio' ? <MieiDati /> : <Pagina />
export const DatiCarico = mio(Carico), DatiGps = mio(TabellaGps), DatiTest = mio(TestAtletici)

function MieiDati() {
  const v = useVista()
  return <><h1>I miei dati</h1><MisureGiocatore giocatoreId={v.io.id} /><TestGiocatore giocatoreId={v.io.id} /></>
}

/** I giocatori di cui questo ruolo vede i dati, con il filtro per reparto. */
function useGiocatori() {
  const v = useVista(), [reparto, setReparto] = useState<Reparto | ''>('')
  const visibili = new Set([...v.gps, ...v.questionari, ...v.test].map(x => x.giocatoreId))
  // Se non c'è ancora nessun dato si mostra comunque la rosa, così la pagina non sembra rotta.
  const tutti = v.persone.filter(p => p.reparto && (visibili.size === 0 || visibili.has(p.id))), reparti = [...new Set(tutti.map(p => p.reparto!))]
  const filtro = reparti.length > 1 && <label>Reparto<select value={reparto} onChange={e => setReparto(e.target.value as Reparto | '')}><option value="">Tutti</option>{reparti.map(r => <option key={r} value={r}>{NOME_REPARTO[r]}</option>)}</select></label>
  return { giocatori: tutti.filter(p => !reparto || p.reparto === reparto), filtro }
}

function Carico() {
  const v = useVista(), { giocatori, filtro } = useGiocatori()
  const righe = giocatori.map(p => {
    const r = v.questionari.filter(q => q.giocatoreId === p.id).slice(-5)
    return { id: p.id, media: r.length ? r.reduce((t, q) => t + q.fatica, 0) / r.length : undefined, carico: caricoSettimana(v, p.id) }
  }).sort((a, b) => b.carico - a.carico)
  const punti = ultimeSedute(v, 6).flatMap(x => { const f = faticaMedia(v, x.id); return f === undefined ? [] : [{ etichetta: `${giorno(x.inizio)} ${+x.inizio.slice(8, 10)}`, valore: f }] })
  return (
    <>
      <div><h1>Carico e fatica</h1><p className="muto">Dalle risposte dei giocatori dopo ogni seduta. Il carico è la fatica per i minuti.</p></div>
      <section className="carta"><Grafico titolo="Media per seduta" unita="fatica da 1 a 10" decimali={1} punti={punti} /></section>
      <section className="carta">
        <h2>Confronto tra giocatori</h2>
        {filtro && <div className="filtri">{filtro}</div>}
        <div className="tabella"><table>
          <thead><tr><th>Giocatore</th><th>Carico, 7 giorni</th><th>Fatica, ultime 5</th></tr></thead>
          <tbody>{righe.map(r => <tr key={r.id}><td><Link to={`/squadra/${r.id}`}>{nomeIntero(v, r.id)}</Link></td><td>{r.carico ? numero(r.carico) : '–'}</td><td>{r.media === undefined ? 'Nessuna risposta' : numero(r.media, 1)}</td></tr>)}</tbody>
        </table></div>
      </section>
    </>
  )
}

function TabellaGps() {
  const v = useVista(), { giocatori, filtro } = useGiocatori()
  const sedute = ultimeSedute(v).filter(x => v.gps.some(g => g.sedutaId === x.id)).reverse(), [scelta, setScelta] = useState(sedute[0]?.id)
  const di = new Map(v.gps.filter(g => g.sedutaId === scelta).map(g => [g.giocatoreId, g]))
  const righe = giocatori.flatMap(p => di.get(p.id) ?? []).sort((a, b) => b.distanzaKm - a.distanzaKm)
  return (
    <>
      <div><h1>GPS</h1><p className="muto">In questa demo i valori sono inventati. Nella versione reale arrivano dai dispositivi dei giocatori.</p></div>
      <section className="carta">
        {sedute.length === 0 ? <p className="vuoto">Non ci sono ancora dati GPS.</p> : <>
          <div className="filtri"><label>Seduta<select value={scelta} onChange={e => setScelta(e.target.value)}>{sedute.map(x => <option key={x.id} value={x.id}>{maiuscola(quando(x.inizio.slice(0, 10), v.ora))}, {x.titolo}</option>)}</select></label>{filtro}</div>
          <div className="tabella"><table>
            <thead><tr><th>Giocatore</th><th>Distanza, km</th><th>Alta velocità, m</th><th>Scatti</th><th>Massima, km/h</th></tr></thead>
            <tbody>{righe.map(g => <tr key={g.giocatoreId}><td>{nomeIntero(v, g.giocatoreId)}</td><td>{numero(g.distanzaKm, 1)}</td><td>{numero(g.altaVelocitaM)}</td><td>{g.scatti}</td><td>{numero(g.velocitaMax, 1)}</td></tr>)}</tbody>
          </table></div>
        </>}
      </section>
    </>
  )
}

function TestAtletici() {
  const v = useVista(), { giocatori, filtro } = useGiocatori(), [prova, setProva] = useState<Prova>('salto'), p = PROVE[prova]
  const righe = giocatori.map(x => ({ id: x.id, c: confrontoTest(v, x.id, prova) })).sort((a, b) => ((b.c?.ultimo ?? 0) - (a.c?.ultimo ?? 0)) * (p.menoEMeglio ? -1 : 1))
  return (
    <>
      <div><h1>Test atletici</h1><p className="muto">L’ultimo risultato e la differenza rispetto al test precedente.</p></div>
      <div className="colonne">
        <section className="carta">
          <div className="filtri"><label>Prova<select value={prova} onChange={e => setProva(e.target.value as Prova)}>{Object.entries(PROVE).map(([k, x]) => <option key={k} value={k}>{x.nome}</option>)}</select></label>{filtro}</div>
          <div className="tabella"><table>
            <thead><tr><th>Giocatore</th><th>{maiuscola(p.unita)}</th><th>Rispetto a prima</th></tr></thead>
            <tbody>{righe.map(r => <tr key={r.id}><td>{nomeIntero(v, r.id)}</td><td>{r.c ? numero(r.c.ultimo, p.decimali) : '–'}</td><td><EsitoTest c={r.c} prova={prova} /></td></tr>)}</tbody>
          </table></div>
        </section>
        {v.io.ruolo === 'preparatore' && <NuovoTest prova={prova} ids={giocatori.map(x => x.id)} />}
      </div>
    </>
  )
}

function NuovoTest({ prova, ids }: { prova: Prova; ids: string[] }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [chi, setChi] = useState(''), [data, setData] = useState(v.ora.slice(0, 10)), [valore, setValore] = useState(''), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    if (!chi) return setErrore('Scegli un giocatore')
    const esito = esegui(s => aggiungiTest(s, v.io.id, { giocatoreId: chi, data, prova, valore: Number(valore.replace(',', '.')) }))
    if (!esito.ok) return setErrore(esito.errore)
    setErrore(undefined); setValore(''); avvisa('Risultato aggiunto')
  }
  return (
    <form className="carta modulo" onSubmit={invia} noValidate>
      <h2>Aggiungi un risultato</h2>
      <Campo etichetta="Giocatore"><select value={chi} onChange={e => setChi(e.target.value)}><option value="">Scegli…</option>{ids.map(id => <option key={id} value={id}>{nomeIntero(v, id)}</option>)}</select></Campo>
      <div className="due">
        <Campo etichetta="Data"><input type="date" value={data} max={v.ora.slice(0, 10)} onChange={e => setData(e.target.value)} /></Campo>
        <Campo etichetta={`Risultato in ${PROVE[prova].unita}`}><input inputMode="decimal" value={valore} onChange={e => setValore(e.target.value)} /></Campo>
      </div>
      <Errore>{errore}</Errore>
      <div className="azioni"><button className="bottone">Aggiungi risultato</button></div>
    </form>
  )
}
