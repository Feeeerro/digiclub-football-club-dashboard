import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { annullaSeduta, finita, partecipa, puoGestireSedute, salvaSeduta } from '../dominio/allenamenti'
import { DATA, dopoGiorni, giornoSettimana } from '../dominio/orologio'
import type { Seduta } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore, Scelte } from '../ui/Campi'
import { Questionario } from '../ui/Fastidio'
import { Finestra } from '../ui/Finestra'
import { dataBreve, dataLunga, maiuscola, numero, oraBreve, quando } from '../ui/formato'
import { ArrowLeft, ArrowRight, CalendarDots, ChartBar, PencilSimple, Plus } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero } from '../ui/persone'
import { Programmi } from './Programma'

export const lunedi = (iso: string) => dopoGiorni(iso, -((giornoSettimana(iso) + 6) % 7))
const CHI = (x: Seduta) => x.partecipanti === 'squadra' ? 'Tutta la squadra' : x.partecipanti === 'portieri' ? 'Portieri' : `${x.partecipanti.length} giocatori`

export function Allenamenti() {
  const v = useVista(), [parametri, setParametri] = useSearchParams(), dal = parametri.get('dal')
  const inizio = lunedi(dal && DATA.test(dal) ? dal : v.ora), setInizio = (g: string) => setParametri({ dal: g }, { replace: true })
  const giorni = Array.from({ length: 7 }, (_, i) => dopoGiorni(inizio, i))
  const della = (g: string) => v.sedute.filter(x => x.inizio.startsWith(g))
  const pieni = giorni.filter(g => della(g).length)
  return (
    <>
      <div className="testa-pagina">
        <h1>Allenamenti</h1>
        {puoGestireSedute(v.io) && <div className="azioni"><Link to={`/allenamenti/settimana${inizio > v.ora ? `?dal=${inizio}` : ''}`} className="bottone secondo"><CalendarDots size={20} aria-hidden />Programma la settimana</Link><Link to="/allenamenti/nuova" className="bottone"><Plus size={20} aria-hidden />Aggiungi</Link></div>}
      </div>
      <section className="carta">
        <div className="azioni" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <button className="icona" aria-label="Settimana prima" onClick={() => setInizio(dopoGiorni(inizio, -7))}><ArrowLeft size={22} /></button>
          <h2 aria-live="polite" style={{ textAlign: 'center' }}>Settimana dal {dataBreve(giorni[0])} al {dataBreve(giorni[6])}</h2>
          <button className="icona" aria-label="Settimana dopo" onClick={() => setInizio(dopoGiorni(inizio, 7))}><ArrowRight size={22} /></button>
        </div>
        {!pieni.length && <p className="vuoto">Nessun impegno in questa settimana.</p>}
        {pieni.map(g => (
          <section key={g} className={g === v.ora.slice(0, 10) ? 'giorno oggi' : 'giorno'}>
            <h3>{maiuscola(dataLunga(g))}{g === v.ora.slice(0, 10) && ', oggi'}</h3>
            <ul className="righe">{della(g).map(x => <RigaSeduta key={x.id} x={x} />)}</ul>
          </section>
        ))}
      </section>
    </>
  )
}

export function RigaSeduta({ x, conGiorno }: { x: Seduta; conGiorno?: boolean }) {
  const v = useVista()
  return (
    <li>
      <Link to={`/allenamenti/${x.id}`} className="riga">
        <b className={finita(x, v.ora) ? 'muto' : undefined}>{oraBreve(x.inizio)}</b>
        <span>
          <strong className={x.annullata ? 'annullata' : undefined}>{x.titolo}</strong>
          <span className="sotto">{conGiorno && `${maiuscola(quando(x.inizio.slice(0, 10), v.ora))}, `}{x.luogo}, {x.durataMin} minuti</span>
        </span>
        {x.annullata ? <span className="stato fermo">Annullata</span> : x.tipo === 'partita' ? <span className="segno acceso">Partita</span> : x.partecipanti === 'portieri' && <span className="segno">Portieri</span>}
      </Link>
    </li>
  )
}

const Indietro = () => <Link to="/allenamenti" className="azioni"><ArrowLeft size={20} aria-hidden />Tutti gli allenamenti</Link>

export function DettaglioSeduta() {
  const { id } = useParams(), v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [modifica, setModifica] = useState(false), [chiedi, setChiedi] = useState(false)
  const x = v.sedute.find(y => y.id === id)
  if (!x) return <><Indietro /><p className="carta">Questa seduta non c’è, o non riguarda te.</p></>
  if (modifica) return <ModuloSeduta iniziale={x} onFatto={() => setModifica(false)} />

  const gestisco = puoGestireSedute(v.io) && !x.annullata && !finita(x, v.ora)
  const giocatore = v.io.area === 'spogliatoio', mia = giocatore ? v.questionari.find(q => q.sedutaId === x.id) : undefined
  const annulla = () => {
    const esito = esegui(s => annullaSeduta(s, v.io.id, x.id))
    setChiedi(false)
    avvisa(esito.ok ? 'Seduta annullata' : esito.errore)
  }
  return (
    <>
      <Indietro />
      <article className="carta">
        <h1 className={x.annullata ? 'annullata' : undefined}>{x.titolo}</h1>
        {x.annullata && <p className="stato fermo">Annullata</p>}
        <p>{maiuscola(quando(x.inizio, v.ora))}, {x.durataMin} minuti<br />{x.luogo}<br />{CHI(x)}</p>
        {x.note && <p className="testo">{x.note}</p>}
        {gestisco && (
          <div className="azioni">
            <button className="bottone secondo" onClick={() => setModifica(true)}><PencilSimple size={20} aria-hidden />Modifica</button>
            <button className="bottone secondo" onClick={() => setChiedi(true)}>Annulla seduta</button>
          </div>
        )}
      </article>
      <Programmi x={x} />
      {v.questionarioDaFare?.id === x.id && <Questionario seduta={x} />}
      {mia && <p className="carta">La tua fatica: {mia.fatica} su 10</p>}
      {!giocatore && x.tipo !== 'impegno' && finita(x, v.ora) && !x.annullata && <Risposte x={x} />}
      {v.io.ruolo === 'preparatore' && x.tipo !== 'impegno' && finita(x, v.ora) && !x.annullata && (
        <div className="azioni"><Link to={`/dati/gps/inserisci?seduta=${x.id}`} className="bottone secondo"><ChartBar size={20} aria-hidden />{v.gps.some(g => g.sedutaId === x.id) ? 'Correggi' : 'Inserisci'} i dati GPS</Link></div>
      )}
      <Finestra aperta={chiedi} onChiudi={() => setChiedi(false)} titolo="Annulla seduta">
        <div className="modulo">
          <h2>Annullare “{x.titolo}”?</h2>
          <p>I giocatori coinvolti riceveranno una notifica.</p>
          <div className="azioni"><button className="bottone pericolo" onClick={annulla}>Sì, annulla</button><button className="bottone secondo" onClick={() => setChiedi(false)}>No, lascia com’è</button></div>
        </div>
      </Finestra>
    </>
  )
}

function Risposte({ x }: { x: Seduta }) {
  const v = useVista()
  // L'elenco segue ciò che il ruolo può vedere: per l'allenatore dei portieri, solo i portieri.
  const visibili = new Set(v.questionari.map(q => q.giocatoreId))
  const risposte = v.questionari.filter(q => q.sedutaId === x.id)
  const ultima = v.sedute.filter(y => y.tipo !== 'impegno' && !y.annullata && finita(y, v.ora)).at(-1)
  const fermo = (id: string) => v.statiFisici.find(f => f.giocatoreId === id)?.stato === 'fermo'
  const mancano = x.id !== ultima?.id ? [] : v.persone.filter(p => visibili.has(p.id) && partecipa(p, x) && !fermo(p.id) && !risposte.some(q => q.giocatoreId === p.id))
  return (
    <section className="carta">
      <h2>Fatica segnalata</h2>
      {!risposte.length ? <p className="vuoto">Nessuna risposta.</p> : (
        <>
          <p>Fatica media <b>{numero(risposte.reduce((t, q) => t + q.fatica, 0) / risposte.length, 1)}</b> su 10, {risposte.length} risposte</p>
          <div className="tabella"><table>
            <thead><tr><th>Giocatore</th><th>Fatica</th></tr></thead>
            <tbody>{[...risposte].sort((a, b) => b.fatica - a.fatica).slice(0, 5).map(q => <tr key={q.id}><td>{nomeIntero(v, q.giocatoreId)}</td><td>{q.fatica}</td></tr>)}</tbody>
          </table></div>
          {risposte.length > 5 && <p className="muto">Sono i cinque valori più alti.</p>}
        </>
      )}
      {mancano.length > 0 && <p>Devono ancora rispondere: {mancano.map(p => nomeIntero(v, p.id)).join(', ')}.</p>}
    </section>
  )
}

export function NuovaSeduta() {
  const v = useVista()
  if (!puoGestireSedute(v.io)) return <><Indietro /><p className="carta">{SOLO_LORO}</p></>
  return <ModuloSeduta />
}

export const SOLO_LORO = 'Allenamenti, partite ed eventi li fissano il team manager, l’allenatore e l’allenatore in seconda.'
const TIPI = [['allenamento', 'Allenamento'], ['partita', 'Partita'], ['impegno', 'Evento extra campo']] as const
/** Valori di partenza che cambiano con il tipo. */
const PROPOSTE: Record<Seduta['tipo'], Pick<Bozza, 'ora' | 'durataMin' | 'luogo'>> = {
  allenamento: { ora: '10:00', durataMin: 90, luogo: 'Campo principale' }, partita: { ora: '14:30', durataMin: 90, luogo: 'Stadio comunale' }, impegno: { ora: '15:00', durataMin: 60, luogo: '' },
}
const ESEMPIO: Record<Seduta['tipo'], string> = { allenamento: 'Per esempio: Tattica di reparto', partita: 'Per esempio: In casa con Real Borgo', impegno: 'Per esempio: Visita alla scuola' }
interface Bozza { tipo: Seduta['tipo']; titolo: string; data: string; ora: string; durataMin: number; luogo: string; note: string; partecipanti: Seduta['partecipanti'] }

function ModuloSeduta({ iniziale, onFatto }: { iniziale?: Seduta; onFatto?: () => void }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), vai = useNavigate(), salvata = useRef(false)
  const [d, setD] = useState<Bozza>(() => iniziale
    ? { ...iniziale, data: iniziale.inizio.slice(0, 10), ora: oraBreve(iniziale.inizio) }
    : { tipo: 'allenamento', titolo: '', data: dopoGiorni(v.ora, 1), ...PROPOSTE.allenamento, note: '', partecipanti: 'squadra' })
  const [errore, setErrore] = useState<string>()
  const metti = (x: Partial<Bozza>) => setD({ ...d, ...x })

  const salva = (e: FormEvent) => {
    e.preventDefault()
    if (salvata.current) return
    const { tipo, titolo, durataMin, luogo, note, partecipanti } = d
    let id = iniziale?.id
    const esito = esegui(s => {
      const dopo = salvaSeduta(s, v.io.id, { id, tipo, titolo, durataMin, luogo, note: tipo === 'allenamento' ? '' : note, partecipanti, inizio: `${d.data}T${d.ora}` })
      id ??= dopo.sedute.find(x => !s.sedute.some(y => y.id === x.id))?.id
      return dopo
    })
    if (!esito.ok) return setErrore(esito.errore)
    salvata.current = true
    avvisa(iniziale ? 'Modifiche salvate, i giocatori sono stati avvisati' : 'Seduta creata, i giocatori sono stati avvisati')
    if (onFatto) onFatto()
    else vai(`/allenamenti/${id}`)
  }
  return (
    <>
      <Indietro />
      <h1>{iniziale ? 'Modifica' : 'Nuovo appuntamento'}</h1>
      <form className="carta modulo" onSubmit={salva} noValidate>
        {!iniziale && <Scelte legenda="Che cosa vuoi aggiungere?" valore={d.tipo} opzioni={TIPI} onScegli={tipo => metti({ tipo, ...PROPOSTE[tipo] })} />}
        <Campo etichetta="Titolo" aiuto={ESEMPIO[d.tipo]}><input value={d.titolo} maxLength={120} onChange={e => metti({ titolo: e.target.value })} /></Campo>
        <div className="due">
          <Campo etichetta="Data"><input type="date" value={d.data} onChange={e => metti({ data: e.target.value })} /></Campo>
          <Campo etichetta="Ora"><input type="time" value={d.ora} onChange={e => metti({ ora: e.target.value })} /></Campo>
          <Campo etichetta="Durata in minuti"><input type="number" inputMode="numeric" min={5} max={480} value={d.durataMin || ''} onChange={e => metti({ durataMin: Number(e.target.value) })} /></Campo>
        </div>
        <div className="due">
          <Campo etichetta="Luogo"><input value={d.luogo} maxLength={120} onChange={e => metti({ luogo: e.target.value })} /></Campo>
          {typeof d.partecipanti === 'string' && (
            <Campo etichetta="Chi partecipa"><select value={d.partecipanti} onChange={e => metti({ partecipanti: e.target.value as 'squadra' | 'portieri' })}><option value="squadra">Tutta la squadra</option><option value="portieri">Portieri</option></select></Campo>
          )}
        </div>
        {d.tipo !== 'allenamento' && <Campo etichetta="Informazioni" aiuto="Le leggono i giocatori: ritrovo, divisa, trasporto."><textarea value={d.note} onChange={e => metti({ note: e.target.value })} /></Campo>}
        <Errore>{errore}</Errore>
        <div className="azioni"><button className="bottone">Salva</button>{onFatto && <button type="button" className="bottone secondo" onClick={onFatto}>Lascia com’era</button>}</div>
      </form>
    </>
  )
}
