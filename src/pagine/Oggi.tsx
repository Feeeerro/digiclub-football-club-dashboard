import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { finita } from '../dominio/allenamenti'
import { confermaLettura, daLeggere, inEvidenza, mancanti } from '../dominio/comunicazioni'
import { faticaMedia, perReparto, ultimeSedute } from '../dominio/misure'
import type { Comunicazione, Reparto, RuoloId, Seduta } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { ElencoGiocatori } from '../ui/ElencoGiocatori'
import { Questionario } from '../ui/Fastidio'
import { dataBreve, dataLunga, giorno, maiuscola, NOME_REPARTO, numero, quando } from '../ui/formato'
import { Grafico } from '../ui/Grafico'
import { Barbell, CalendarDots, ChartBar, ChatText, FirstAidKit, Plus } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeERuolo, nomeIntero } from '../ui/persone'
import { Riquadro } from '../ui/Riquadro'
import { dettaglioStato, RiepilogoRosa, StatoGiocatore } from '../ui/StatoGiocatore'
import { RigaSeduta } from './Allenamenti'
import { ElencoSegnalazioni } from './AreaMedica'
import { Consiglio } from './Convocazioni'

export function Oggi() {
  const v = useVista(), partita = prossime(v.sedute, v.ora).find(x => x.tipo === 'partita')
  const Corpo = CORPO[v.io.ruolo]
  return (
    <>
      <div><h1>Ciao {v.io.nome}</h1><p className="muto">{maiuscola(dataLunga(v.ora))}{partita && `. Prossima partita ${quando(partita.inizio, v.ora)}`}</p></div>
      {inEvidenza(v).map(c => <InEvidenza key={c.id} c={c} />)}
      <Corpo />
    </>
  )
}

const prossime = (sedute: Seduta[], ora: string) => sedute.filter(x => !x.annullata && !finita(x, ora))

function InEvidenza({ c }: { c: Comunicazione }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  return (
    <section className="carta evidenza" data-guida="evidenza">
      <p className="etichetta">Importante</p>
      <h2>{c.oggetto}</h2>
      <p className="testo">{c.testo}</p>
      <p className="muto">{nomeERuolo(v, c.mittenteId)}, {quando(c.inviata, v.ora)}</p>
      <div className="azioni"><button className="bottone" onClick={() => { if (esegui(s => confermaLettura(s, v.io.id, c.id)).ok) avvisa('Lettura confermata') }}>Ho letto</button><Link to={`/comunicazioni/${c.id}`}>Apri e rispondi</Link></div>
    </section>
  )
}

function DaLeggere() {
  const v = useVista(), nuove = daLeggere(v).filter(c => !c.importante)
  if (!nuove.length) return null
  return (
    <section className="carta"><h2>Da leggere</h2><ul className="righe">{nuove.slice(0, 4).map(c => (
      <li key={c.id}><Link to={`/comunicazioni/${c.id}`} className="riga"><ChatText size={22} aria-hidden /><span><strong>{c.oggetto}</strong><span className="sotto">{nomeIntero(v, c.mittenteId)}, {quando(c.inviata, v.ora)}</span></span></Link></li>
    ))}</ul></section>
  )
}

function Inviate({ titolo }: { titolo: string }) {
  const v = useVista(), attesa = v.comunicazioni.filter(c => c.mittenteId === v.io.id && mancanti(c).length > 0)
  return (
    <section className="carta" data-guida="inviate"><h2>{titolo}</h2>
      {!attesa.length ? <p className="vuoto">Tutti hanno letto le tue comunicazioni.</p> : <ul className="righe">{attesa.slice(0, 4).map(c => {
        const lette = c.destinatari.length - mancanti(c).length
        return <li key={c.id}><Link to={`/comunicazioni/${c.id}`} className="riga" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}><span><strong>{c.oggetto}</strong><span className="sotto">Letta da {lette} su {c.destinatari.length}</span></span><span className="avanza" aria-hidden><i style={{ width: `${lette / c.destinatari.length * 100}%` }} /></span></Link></li>
      })}</ul>}
      <div className="azioni"><Link to="/comunicazioni/nuova" className="bottone secondo">Scrivi una comunicazione</Link></div>
    </section>
  )
}

function Impegni({ titolo, quanti = 3, filtro = () => true }: { titolo: string; quanti?: number; filtro?: (x: Seduta) => boolean }) {
  const v = useVista(), elenco = prossime(v.sedute, v.ora).filter(filtro).slice(0, quanti)
  return <section className="carta"><h2>{titolo}</h2>{elenco.length ? <ul className="righe">{elenco.map(x => <RigaSeduta key={x.id} x={x} conGiorno />)}</ul> : <p className="vuoto">Niente in programma.</p>}</section>
}

function Rosa({ titolo }: { titolo: string }) {
  const v = useVista()
  return <section className="carta"><h2>{titolo}</h2><RiepilogoRosa stati={v.statiFisici} /><ElencoGiocatori stati={v.statiFisici.filter(x => x.stato !== 'disponibile').sort((a, b) => +b.inAttesa - +a.inAttesa || a.stato.localeCompare(b.stato))} vuoto="Tutti disponibili." /><Link to="/squadra">Vedi tutta la rosa</Link></section>
}

function Fatica() {
  const v = useVista(), punti = ultimeSedute(v, 6).flatMap(x => { const f = faticaMedia(v, x.id); return f === undefined ? [] : [{ etichetta: `${giorno(x.inizio)} ${+x.inizio.slice(8, 10)}`, valore: f }] })
  return <section className="carta"><h2>Fatica segnalata</h2><Grafico titolo="Media per seduta" unita="da 1 a 10" decimali={1} punti={punti} /></section>
}

const Colonne = ({ a, b }: { a: ReactNode; b: ReactNode }) => <div className="colonne"><div className="pila">{a}</div><div className="pila">{b}</div></div>

function OggiGiocatore() {
  const v = useVista(), mio = v.statiFisici[0], gps = v.gps.at(-1), visita = v.visite.find(x => x.quando >= v.ora)
  return (
    <Colonne
      a={<>{v.questionarioDaFare && <Questionario seduta={v.questionarioDaFare} />}<Impegni titolo="Prossimo impegno" quanti={1} /><DaLeggere /></>}
      b={<>
        <Riquadro titolo="Area medica" icona={FirstAidKit} riassunto={visita ? `Visita ${quando(visita.quando, v.ora)}` : undefined} aperto={mio.stato !== 'disponibile'}>
          <StatoGiocatore stato={mio.stato} />{dettaglioStato(mio) && <p>{dettaglioStato(mio)}</p>}{visita && <p>Visita {quando(visita.quando, v.ora)}</p>}<Link to="/area-medica">Segnala un fastidio o vedi le terapie</Link>
        </Riquadro>
        <Riquadro titolo="Le mie schede" icona={Barbell} riassunto={String(v.schede.length)}><ul className="righe">{v.schede.map(x => <li key={x.id}><Link to={`/schede/${x.id}`}>{x.nome}</Link>, {x.voci.length} esercizi</li>)}</ul></Riquadro>
        {gps && <Riquadro titolo="I miei dati" icona={ChartBar} riassunto={`${numero(gps.distanzaKm, 1)} km`}>
          <p className="muto">Ultima seduta, {dataBreve(gps.data)}</p>
          <div className="blocchi"><p><b>{numero(gps.distanzaKm, 1)}</b>km percorsi</p><p><b>{gps.scatti}</b>scatti</p><p><b>{numero(gps.velocitaMax, 1)}</b>km/h massimi</p></div><Link to="/dati">Vedi tutti i dati</Link>
        </Riquadro>}
        <Riquadro titolo="Prossimi giorni" icona={CalendarDots}><ul className="righe">{prossime(v.sedute, v.ora).slice(1, 5).map(x => <RigaSeduta key={x.id} x={x} conGiorno />)}</ul></Riquadro>
      </>} />
  )
}

function OggiFisio() {
  const v = useVista(), aperte = v.segnalazioni.filter(x => x.stato === 'aperta').reverse(), oggi = v.visite.filter(x => x.quando.slice(0, 10) === v.ora.slice(0, 10)).sort((a, b) => a.quando.localeCompare(b.quando))
  return (
    <Colonne
      a={<>
        <section className={aperte.length ? 'carta evidenza' : 'carta'} data-guida="segnalazioni"><h2>Da gestire</h2>{aperte.length ? <ElencoSegnalazioni elenco={aperte} /> : <p className="vuoto">Nessuna segnalazione nuova.</p>}</section>
        <section className="carta"><h2>Visite di oggi</h2>{oggi.length ? <ul className="righe">{oggi.map(x => <li key={x.id}><Link to={`/area-medica/${x.giocatoreId}`} className="riga"><b>{x.quando.slice(11)}</b><span><strong>{nomeIntero(v, x.giocatoreId)}</strong><span className="sotto">{x.motivo}</span></span></Link></li>)}</ul> : <p className="vuoto">Nessuna visita oggi.</p>}<div className="azioni"><Link to="/area-medica/visite" className="bottone secondo"><Plus size={20} aria-hidden />Nuova visita</Link></div></section>
        <DaLeggere />
      </>}
      b={<section className="carta"><h2>A rischio o fermi</h2><ElencoGiocatori stati={v.statiFisici.filter(x => x.stato !== 'disponibile')} vuoto="Tutti disponibili." /></section>} />
  )
}

const OggiAllenatore = () => <Colonne a={<><Rosa titolo="Chi è disponibile" /><Impegni titolo="Prossimi impegni" /></>} b={<><DaLeggere /><Fatica /><Inviate titolo="Le tue comunicazioni in attesa" /></>} />

function OggiPreparatore() {
  const v = useVista()
  return (
    <Colonne
      a={<><Fatica /><section className="carta"><h2>Schede assegnate</h2><ul className="righe">{v.schede.map(x => {
        const finite = x.assegnataA.filter(id => x.voci.every(y => x.fatti[id]?.includes(y.esercizioId))).length
        return <li key={x.id}><Link to={`/schede/${x.id}`} className="riga"><Barbell size={22} aria-hidden /><span><strong>{x.nome}</strong><span className="sotto">Completata da {finite} su {x.assegnataA.length}</span></span></Link></li>
      })}</ul><Link to="/schede">Tutte le schede</Link></section><Impegni titolo="Prossimi impegni" /></>}
      b={<><Rosa titolo="Chi è disponibile" /><DaLeggere /><Inviate titolo="Le tue comunicazioni in attesa" /></>} />
  )
}

function OggiPortieri() {
  const v = useVista(), miei = new Set(v.persone.filter(p => p.reparto === 'portieri').map(p => p.id))
  return <Colonne a={<><section className="carta"><h2>I tuoi portieri</h2><ElencoGiocatori stati={v.statiFisici.filter(x => miei.has(x.giocatoreId))} /></section><Consiglio /></>} b={<><Impegni titolo="Prossime sedute dei portieri" filtro={x => x.partecipanti === 'portieri'} /><Impegni titolo="Con la squadra" filtro={x => x.partecipanti === 'squadra'} /><DaLeggere /></>} />
}

function OggiAnalyst() {
  const v = useVista(), miei = v.analisi.filter(a => a.autoreId === v.io.id)
  return (
    <Colonne
      a={<><Impegni titolo="Prossima partita" quanti={1} filtro={x => x.tipo === 'partita'} /><section className="carta"><h2>Analisi condivise</h2><ul className="righe">{miei.map(a => <li key={a.id}><Link to={`/analisi/${a.id}`}>{a.titolo}</Link></li>)}</ul><div className="azioni"><Link to="/analisi/nuova" className="bottone secondo">Nuova analisi</Link></div></section></>}
      b={<><DaLeggere /><Rosa titolo="Chi è disponibile" /></>} />
  )
}

const OggiTeamManager = () => <Colonne a={<><Inviate titolo="In attesa di lettura" /><Impegni titolo="Prossimi impegni" quanti={5} /></>} b={<><Rosa titolo="Disponibilità" /><DaLeggere /></>} />

function OggiDirettore() {
  const v = useVista(), reparti = perReparto(v)
  return (
    <Colonne
      a={<>
        <section className="carta"><h2>Condizione della rosa</h2><RiepilogoRosa stati={v.statiFisici} />
          <div className="tabella"><table><thead><tr><th>Reparto</th><th>Disponibili</th><th>A rischio</th><th>Fermi</th></tr></thead><tbody>
            {(Object.keys(reparti) as Reparto[]).map(r => <tr key={r}><td>{NOME_REPARTO[r]}</td><td>{reparti[r].disponibile}</td><td>{reparti[r]['a-rischio']}</td><td>{reparti[r].fermo}</td></tr>)}
          </tbody></table></div><Link to="/andamento">Vedi l’andamento dei giocatori</Link></section>
        <section className="carta"><h2>Fermi</h2><ElencoGiocatori stati={v.statiFisici.filter(x => x.stato === 'fermo')} vuoto="Nessun giocatore fermo." /></section>
      </>}
      b={<><DaLeggere /><section className="carta"><h2>A rischio</h2><ElencoGiocatori stati={v.statiFisici.filter(x => x.stato === 'a-rischio')} vuoto="Nessun giocatore a rischio." /></section><Fatica /><Inviate titolo="Le tue comunicazioni in attesa" /></>} />
  )
}

const CORPO: Record<RuoloId, () => ReactNode> = {
  ds: OggiDirettore, tm: OggiTeamManager, allenatore: OggiAllenatore, vice: OggiAllenatore, 'all-portieri': OggiPortieri,
  preparatore: OggiPreparatore, analyst: OggiAnalyst, fisio: OggiFisio, giocatore: OggiGiocatore,
}
