import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { aggiornaDisponibilita, aggiungiNota, annullaVisita, chiudiSegnalazione, daAggiornarePrima, fissaVisita, NOME_STATO, orarioProposto } from '../dominio/medica'
import type { Disponibilita, Segnalazione, StatoFisico, Visita } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore, Scelte } from '../ui/Campi'
import { ModuloFastidio } from '../ui/Fastidio'
import { maiuscola, quando } from '../ui/formato'
import { ArrowLeft, CalendarDots, ClipboardText, FirstAidKit, Plus } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero, trovaPersona } from '../ui/persone'
import { Riquadro } from '../ui/Riquadro'
import { dettaglioStato, NumeroMaglia, StatoGiocatore } from '../ui/StatoGiocatore'

export const AreaMedica = () => useVista().io.ruolo === 'fisio' ? <Segnalazioni /> : <MiaAreaMedica />

const descrizione = (x: Segnalazione) => `${maiuscola(x.zona)}, ${x.lato}, intensità ${x.intensita}`
const NOME_SEGNALAZIONE = { aperta: 'In attesa del fisioterapista', 'in-gestione': 'Presa in carico', chiusa: 'Chiusa' }

function MiaAreaMedica() {
  const v = useVista(), mio = v.statiFisici[0]
  const future = v.visite.filter(x => x.quando >= v.ora)
  return (
    <>
      <div><h1>Area medica</h1><p className="muto">La leggete solo tu e il fisioterapista.</p></div>
      <section className="carta"><h2>La tua disponibilità</h2><StatoGiocatore stato={mio.stato} />{dettaglioStato(mio) && <p>{dettaglioStato(mio)}</p>}</section>
      <section className="carta"><h2>Segnala un fastidio</h2><ModuloFastidio /></section>
      <Riquadro titolo="Le tue visite" icona={CalendarDots} riassunto={future.length ? quando(future[0].quando, v.ora) : 'Nessuna in programma'} aperto={future.length > 0}><ElencoVisite visite={v.visite} /></Riquadro>
      <Riquadro titolo="Le tue terapie" icona={FirstAidKit} riassunto={String(v.noteMediche.length)} aperto={v.noteMediche.length > 0}><Note tipo="terapia" giocatoreId={v.io.id} /></Riquadro>
      <Riquadro titolo="Le tue segnalazioni" icona={ClipboardText} riassunto={String(v.segnalazioni.length)}>
        {!v.segnalazioni.length && <p className="vuoto">Non hai segnalazioni.</p>}
        <ul className="righe">{[...v.segnalazioni].reverse().map(x => (
          <li key={x.id}><b>{descrizione(x)}</b><br /><span className="muto">{maiuscola(quando(x.creata, v.ora))}. {NOME_SEGNALAZIONE[x.stato]}</span>{x.nota && <p>{x.nota}</p>}</li>
        ))}</ul>
      </Riquadro>
    </>
  )
}

function ElencoVisite({ visite, conNome }: { visite: Visita[]; conNome?: boolean }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const annulla = (id: string) => { const e = esegui(s => annullaVisita(s, v.io.id, id)); avvisa(e.ok ? 'Visita annullata, il giocatore è stato avvisato' : e.errore) }
  if (!visite.length) return <p className="vuoto">Nessuna visita.</p>
  return (
    <ul className="righe">{visite.map(x => (
      <li key={x.id}>
        {conNome && <><Link to={`/area-medica/${x.giocatoreId}`}><b>{nomeIntero(v, x.giocatoreId)}</b></Link><br /></>}
        <span className={conNome ? 'muto' : 'nuovo'}>{maiuscola(quando(x.quando, v.ora))}</span>{x.motivo && <><br />{x.motivo}</>}
        {v.io.ruolo === 'fisio' && x.quando > v.ora && <div className="azioni"><button className="bottone secondo" aria-label={`Annulla la visita di ${nomeIntero(v, x.giocatoreId)}, ${quando(x.quando, v.ora)}`} onClick={() => annulla(x.id)}>Annulla la visita</button></div>}
      </li>
    ))}</ul>
  )
}

function Note({ tipo, giocatoreId }: { tipo: 'terapia' | 'diario'; giocatoreId: string }) {
  const v = useVista(), note = v.noteMediche.filter(n => n.tipo === tipo && n.giocatoreId === giocatoreId).reverse()
  if (!note.length) return <p className="vuoto">{tipo === 'terapia' ? 'Nessuna terapia.' : 'Nessuna nota.'}</p>
  return <>{note.map(n => <div key={n.id} className="scambio"><p className="chi muto">{maiuscola(quando(n.creata, v.ora))}</p><p className="testo">{n.testo}</p></div>)}</>
}

// --- Fisioterapista ---

function Segnalazioni() {
  const v = useVista(), con = (s: Segnalazione['stato']) => v.segnalazioni.filter(x => x.stato === s).reverse()
  const aperte = con('aperta')
  return (
    <>
      <h1>Segnalazioni</h1>
      <section className={aperte.length ? 'carta evidenza' : 'carta'} aria-labelledby="da-gestire" data-guida="segnalazioni">
        <h2 id="da-gestire">Da gestire</h2>
        {aperte.length ? <ElencoSegnalazioni elenco={aperte} /> : <p className="vuoto">Nessuna segnalazione nuova.</p>}
      </section>
      <section className="carta"><h2>Prese in carico</h2><ElencoSegnalazioni elenco={con('in-gestione')} /></section>
      <Riquadro titolo="Chiuse" riassunto={String(con('chiusa').length)}><ElencoSegnalazioni elenco={con('chiusa')} /></Riquadro>
    </>
  )
}

export function ElencoSegnalazioni({ elenco }: { elenco: Segnalazione[] }) {
  const v = useVista()
  if (!elenco.length) return <p className="vuoto">Nessuna segnalazione.</p>
  return (
    <ul className="righe">{elenco.map(x => (
      <li key={x.id}>
        <Link to={`/area-medica/${x.giocatoreId}`} className="riga">
          <NumeroMaglia numero={trovaPersona(v, x.giocatoreId).numero} />
          <span><strong>{nomeIntero(v, x.giocatoreId)}</strong><span className="sotto">{descrizione(x)}</span><span className="sotto">{maiuscola(quando(x.creata, v.ora))}</span></span>
          {x.stato === 'aperta' && <span className="segno acceso">Nuova</span>}
        </Link>
      </li>
    ))}</ul>
  )
}

export function Visite() {
  const v = useVista(), ordinate = [...v.visite].sort((a, b) => a.quando.localeCompare(b.quando))
  const passate = ordinate.filter(x => x.quando < v.ora).reverse()
  return (
    <>
      <h1>Visite</h1>
      <ModuloVisita />
      <section className="carta" aria-label="In programma"><h2>In programma</h2><ElencoVisite conNome visite={ordinate.filter(x => x.quando >= v.ora)} /></section>
      <Riquadro titolo="Passate" riassunto={String(passate.length)}><ElencoVisite conNome visite={passate} /></Riquadro>
    </>
  )
}

const ORDINE: Disponibilita[] = ['fermo', 'a-rischio', 'disponibile']

export function GiocatoriMedica() {
  const v = useVista(), stati = [...v.statiFisici].sort((a, b) => ORDINE.indexOf(a.stato) - ORDINE.indexOf(b.stato))
  return (
    <>
      <h1>Giocatori</h1>
      <div className="carta"><ul className="righe">{stati.map(x => (
        <li key={x.giocatoreId}>
          <Link to={`/area-medica/${x.giocatoreId}`} className="riga">
            <NumeroMaglia numero={trovaPersona(v, x.giocatoreId).numero} />
            <span><strong>{nomeIntero(v, x.giocatoreId)}</strong><span className="sotto">{dettaglioStato(x)}</span></span>
            <StatoGiocatore stato={x.stato} />
          </Link>
        </li>
      ))}</ul></div>
    </>
  )
}

export function CartellaGiocatore() {
  const { giocatoreId = '' } = useParams(), v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const stato = v.statiFisici.find(x => x.giocatoreId === giocatoreId)
  const indietro = <Link to="/area-medica" className="azioni"><ArrowLeft size={20} aria-hidden />Segnalazioni</Link>
  if (!stato) return <>{indietro}<p className="carta">Giocatore non trovato.</p></>
  const attive = v.segnalazioni.filter(x => x.giocatoreId === giocatoreId && x.stato !== 'chiusa').reverse()
  const visite = v.visite.filter(x => x.giocatoreId === giocatoreId)
  return (
    <>
      {indietro}
      <div className="testa-pagina">
        <div className="azioni"><NumeroMaglia numero={trovaPersona(v, giocatoreId).numero} /><h1>{nomeIntero(v, giocatoreId)}</h1></div>
        <StatoGiocatore stato={stato.stato} />
      </div>
      {dettaglioStato(stato) && <p>{dettaglioStato(stato)}</p>}
      {attive.map(x => (
        <section key={x.id} className={x.stato === 'aperta' ? 'carta evidenza' : 'carta'}>
          <h2>{descrizione(x)}</h2>
          {x.nota && <p className="testo">“{x.nota}”</p>}
          <p className="muto">Segnalato {quando(x.creata, v.ora)}</p>
          {daAggiornarePrima(x, stato) ? <p>Prima aggiorna la disponibilità qui sotto: lo staff aspetta di sapere come sta.</p>
            : <div className="azioni"><button className="bottone secondo" onClick={() => { if (esegui(s => chiudiSegnalazione(s, v.io.id, x.id)).ok) avvisa('Segnalazione chiusa') }}>Chiudi segnalazione</button></div>}
        </section>
      ))}
      <div className="colonne pari">
        <ModuloVisita giocatoreId={giocatoreId} />
        <ModuloDisponibilita key={stato.stato + stato.indicazione} stato={stato} />
      </div>
      {visite.length > 0 && <Riquadro titolo="Visite" icona={CalendarDots} riassunto={String(visite.length)} aperto><ElencoVisite visite={visite} /></Riquadro>}
      <div className="colonne pari">
        <section className="carta"><h2>Terapie</h2><p className="muto">Le legge anche il giocatore.</p><Note tipo="terapia" giocatoreId={giocatoreId} /><ModuloNota tipo="terapia" giocatoreId={giocatoreId} /></section>
        <section className="carta"><h2>Diario clinico</h2><p className="muto">Lo leggi solo tu.</p><Note tipo="diario" giocatoreId={giocatoreId} /><ModuloNota tipo="diario" giocatoreId={giocatoreId} /></section>
      </div>
    </>
  )
}

/** Senza giocatore lo fa scegliere dalla rosa. */
function ModuloVisita({ giocatoreId }: { giocatoreId?: string }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), [giornoP, oraP] = orarioProposto(v.ora).split('T')
  const [data, setData] = useState(giornoP), [ora, setOra] = useState(oraP), [motivo, setMotivo] = useState(''), [errore, setErrore] = useState<string>()
  const [scelto, setScelto] = useState(''), rosa = v.persone.filter(p => p.area === 'spogliatoio').sort((a, b) => a.cognome.localeCompare(b.cognome))
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => fissaVisita(s, v.io.id, { giocatoreId: giocatoreId ?? scelto, quando: `${data}T${ora}`, motivo }))
    if (!esito.ok) return setErrore(esito.errore)
    setErrore(undefined); setMotivo(''); avvisa('Visita fissata, il giocatore è stato avvisato')
  }
  return (
    <form className="carta modulo" onSubmit={invia} noValidate data-guida="visita">
      <h2>{giocatoreId ? 'Fissa una visita' : 'Nuova visita'}</h2>
      {!giocatoreId && <Campo etichetta="Giocatore"><select value={scelto} onChange={e => setScelto(e.target.value)}><option value="">Scegli…</option>{rosa.map(p => <option key={p.id} value={p.id}>{p.nome} {p.cognome}</option>)}</select></Campo>}
      <div className="due">
        <Campo etichetta="Data"><input type="date" value={data} onChange={e => setData(e.target.value)} /></Campo>
        <Campo etichetta="Ora"><input type="time" value={ora} onChange={e => setOra(e.target.value)} /></Campo>
      </div>
      <Campo etichetta="Motivo" aiuto="Lo leggete tu e il giocatore. Lo staff vede solo l’orario."><input value={motivo} onChange={e => setMotivo(e.target.value)} /></Campo>
      <Errore>{errore}</Errore>
      <div className="azioni"><button className="bottone">Fissa la visita</button></div>
    </form>
  )
}

function ModuloDisponibilita({ stato: x }: { stato: StatoFisico }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [stato, setStato] = useState(x.stato), [indicazione, setIndicazione] = useState(x.indicazione), [rientro, setRientro] = useState(x.rientro ?? ''), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => aggiornaDisponibilita(s, v.io.id, { giocatoreId: x.giocatoreId, stato, indicazione, rientro: rientro || undefined }))
    if (!esito.ok) return setErrore(esito.errore)
    setErrore(undefined); avvisa(esito.invariato ? 'La disponibilità è già aggiornata' : 'Disponibilità aggiornata, staff e dirigenza sono stati avvisati')
  }
  return (
    <form className="carta modulo" onSubmit={invia} noValidate data-guida="disponibilita">
      <h2>Aggiorna la disponibilità</h2>
      <Scelte legenda="Stato" valore={stato} onScegli={setStato} opzioni={(['disponibile', 'a-rischio', 'fermo'] as const).map(d => [d, NOME_STATO[d]] as const)} />
      <Campo etichetta="Indicazione per lo staff" aiuto="La leggono staff e dirigenza: non scrivere dettagli medici"><input value={indicazione} maxLength={160} onChange={e => setIndicazione(e.target.value)} /></Campo>
      {stato === 'disponibile' ? <Errore>{errore}</Errore>
        : <Campo etichetta={stato === 'fermo' ? 'Rientro previsto' : 'Rientro previsto, se lo sai'} errore={errore}><input type="date" value={rientro} onChange={e => setRientro(e.target.value)} /></Campo>}
      <div className="azioni"><button className="bottone">Salva disponibilità</button></div>
    </form>
  )
}

function ModuloNota({ tipo, giocatoreId }: { tipo: 'terapia' | 'diario'; giocatoreId: string }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), [testo, setTesto] = useState(''), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => aggiungiNota(s, v.io.id, { giocatoreId, tipo, testo }))
    if (!esito.ok) return setErrore(esito.errore)
    setTesto(''); setErrore(undefined); avvisa(tipo === 'terapia' ? 'Terapia aggiunta, il giocatore è stato avvisato' : 'Nota aggiunta al diario')
  }
  return (
    <form className="modulo" onSubmit={invia} noValidate>
      <Campo etichetta={tipo === 'terapia' ? 'Nuova terapia' : 'Nuova nota di diario'} errore={errore}><textarea style={{ minHeight: 70 }} value={testo} onChange={e => setTesto(e.target.value)} /></Campo>
      <div className="azioni"><button className="bottone secondo"><Plus size={20} aria-hidden />{tipo === 'terapia' ? 'Aggiungi terapia' : 'Aggiungi al diario'}</button></div>
    </form>
  )
}
