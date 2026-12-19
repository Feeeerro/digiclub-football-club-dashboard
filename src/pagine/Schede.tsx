import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { avanzamento, CATALOGO, esercizio, salvaScheda, segnaEsercizio, type Esercizio, type Zona } from '../dominio/schede'
import type { Reparto, Scheda, VoceScheda } from '../dominio/tipi'
import { Figura } from '../figure/Figura'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore } from '../ui/Campi'
import { maiuscola, NOME_REPARTO } from '../ui/formato'
import { ArrowLeft, ArrowRight, Check, CheckCircle, PencilSimple, Plus, X } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero } from '../ui/persone'
import { Riquadro } from '../ui/Riquadro'
import { StatoGiocatore } from '../ui/StatoGiocatore'

const TIPI: Record<Scheda['tipo'], string> = { palestra: 'Palestra', 'pre-allenamento': 'Attivazione prima dell’allenamento', 'pre-gara': 'Attivazione prima della partita' }
const recupero = (s: number) => s >= 60 && s % 30 === 0 ? `${String(s / 60).replace('.', ',')} min` : `${s} s`
const dose = (v: VoceScheda) => `${v.serie} serie da ${v.quantita} ${v.unita}, recupero ${recupero(v.recuperoSec)}`
const elenco = (voci: string[]) => maiuscola(voci.join(', ').toLowerCase())
const Indietro = () => <Link to="/schede" className="azioni"><ArrowLeft size={20} aria-hidden />Tutte le schede</Link>

export function Schede() {
  const v = useVista(), giocatore = v.io.area === 'spogliatoio'
  return (
    <>
      <div className="testa-pagina">
        <h1>{giocatore ? 'Le mie schede' : 'Schede individuali'}</h1>
        {v.io.ruolo === 'preparatore' && <Link to="/schede/nuova" className="bottone"><Plus size={20} aria-hidden />Nuova scheda</Link>}
      </div>
      {!v.schede.length && <p className="carta vuoto">{giocatore ? 'Il preparatore non ti ha ancora assegnato schede.' : 'Non ci sono ancora schede.'}</p>}
      <div className="griglia">{v.schede.map(x => {
        const a = avanzamento(x, v.io.id), finite = x.assegnataA.filter(id => { const y = avanzamento(x, id); return y.fatti === y.totale }).length
        const [parte, intero] = giocatore ? [a.fatti, a.totale] : [finite, x.assegnataA.length]
        return (
          <article key={x.id} className="carta">
            <div><h2>{x.nome}</h2><p className="muto">{TIPI[x.tipo]}, {x.voci.length} esercizi</p></div>
            <p>{giocatore ? `${parte} su ${intero} esercizi fatti` : `Completata da ${parte} su ${intero}`}</p>
            <div className="avanza" aria-hidden><i style={{ width: `${parte / intero * 100}%` }} /></div>
            <div className="azioni"><Link to={`/schede/${x.id}`} className="bottone secondo">{giocatore ? (parte === intero ? 'Rivedi' : parte ? 'Continua' : 'Inizia') : 'Apri'}</Link></div>
          </article>
        )
      })}</div>
    </>
  )
}

export function DettaglioScheda() {
  const { id } = useParams(), v = useVista(), [modifica, setModifica] = useState(false)
  const x = v.schede.find(y => y.id === id)
  if (!x) return <><Indietro /><p className="carta">Questa scheda non c’è, o non è assegnata a te.</p></>
  if (v.io.area === 'spogliatoio') return <Esecuzione x={x} />
  if (modifica) return <ModuloScheda iniziale={x} onFatto={() => setModifica(false)} />
  return (
    <>
      <Indietro />
      <div className="testa-pagina">
        <div><h1>{x.nome}</h1><p className="muto">{TIPI[x.tipo]}</p></div>
        {v.io.ruolo === 'preparatore' && <button className="bottone secondo" onClick={() => setModifica(true)}><PencilSimple size={20} aria-hidden />Modifica</button>}
      </div>
      <div className="colonne pari">
        <section className="carta"><h2>Esercizi</h2><ol className="passi">{x.voci.map(y => <li key={y.esercizioId}><b>{esercizio(y.esercizioId).nome}</b><br /><span className="muto">{dose(y)}</span>{y.nota && <><br />{y.nota}</>}</li>)}</ol></section>
        <section className="carta"><h2>Giocatori</h2><ul className="righe">{x.assegnataA.map(g => {
          const a = avanzamento(x, g)
          return <li key={g} className="testa-pagina" style={{ alignItems: 'center' }}><span>{nomeIntero(v, g)}</span>{a.fatti === a.totale ? <span className="stato disponibile"><CheckCircle size={20} aria-hidden />Completata</span> : <span className="muto">{a.fatti} su {a.totale}</span>}</li>
        })}</ul></section>
      </div>
    </>
  )
}

function Esecuzione({ x }: { x: Scheda }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const fatti = new Set(x.fatti[v.io.id] ?? []), a = avanzamento(x, v.io.id)
  const [i, setI] = useState(() => Math.max(0, x.voci.findIndex(y => !fatti.has(y.esercizioId))))
  const voce = x.voci[i], e = esercizio(voce.esercizioId), fatto = fatti.has(e.id)
  const titolo = useRef<HTMLHeadingElement>(null), [salto, setSalto] = useState(0), ultimo = useRef(0)
  // I pulsanti stanno in fondo: cambiando esercizio si riparte dal suo titolo.
  useEffect(() => { if (!salto) return; window.scrollTo(0, 0); titolo.current?.focus({ preventScroll: true }) }, [salto])
  const vaiA = (n: number) => { setI(n); setSalto(x => x + 1) }
  const segna = (come: boolean) => {
    // Il pulsante dell'esercizio dopo compare nello stesso punto: un doppio tocco ne segnerebbe due.
    if (Date.now() - ultimo.current < 600) return titolo.current?.focus({ preventScroll: true })
    ultimo.current = Date.now()
    const esito = esegui(s => segnaEsercizio(s, v.io.id, x.id, e.id, come))
    if (!esito.ok) return avvisa(esito.errore)
    if (!come) return
    const altri = x.voci.map((_, n) => n).filter(n => n !== i && !fatti.has(x.voci[n].esercizioId))
    avvisa(altri.length ? `Fatto: ${e.nome}` : 'Scheda completata, ottimo lavoro')
    vaiA(altri.find(n => n > i) ?? altri[0] ?? i)
  }
  return (
    <>
      <Indietro />
      <div><p className="muto">{x.nome}</p><p className="etichetta" aria-live="polite">Esercizio {i + 1} di {x.voci.length}</p><div className="avanza" aria-hidden><i style={{ width: `${a.fatti / a.totale * 100}%` }} /></div></div>
      {a.fatti === a.totale && <p className="carta evidenza stato disponibile" style={{ display: 'flex' }}><CheckCircle size={22} aria-hidden />Scheda completata</p>}
      <h1 ref={titolo} tabIndex={-1}>{e.nome}</h1>
      <div className="colonne pari">
        <div className="pila">
          {e.immagine ? <figure className="figura"><img src={e.immagine.file} alt={e.nome} /><figcaption className="muto">{e.immagine.attribuzione}</figcaption></figure> : <Figura key={e.id} esercizioId={e.id} nome={e.nome} />}
          <DettagliEsercizio e={e} voce={voce} />
        </div>
        <div className="pila">
          {voce.nota && <section className="carta"><h2>Nota del preparatore</h2><p>{voce.nota}</p></section>}
          <Riquadro key={e.id} titolo="Come si fa" riassunto={`${e.passaggi.length} passaggi`} aperto><ol className="passi">{e.passaggi.map(p => <li key={p}>{p}</li>)}</ol></Riquadro>
        </div>
      </div>
      <div className="azioni">
        <button className="bottone secondo" disabled={i === 0} onClick={() => vaiA(i - 1)}><ArrowLeft size={20} aria-hidden />Precedente</button>
        <button className="bottone secondo" disabled={i === x.voci.length - 1} onClick={() => vaiA(i + 1)}>Successivo<ArrowRight size={20} aria-hidden /></button>
        {fatto ? <button className="bottone secondo" onClick={() => segna(false)}>Non l’ho fatto</button> : <button className="bottone" onClick={() => segna(true)}><Check size={20} aria-hidden />Segna come fatto</button>}
      </div>
    </>
  )
}

function DettagliEsercizio({ e, voce }: { e: Esercizio; voce: VoceScheda }) {
  return (
    <>
      <div className="blocchi pieni"><p><b>{voce.serie}</b>serie</p><p><b>{voce.quantita}</b>{voce.unita}</p><p><b>{recupero(voce.recuperoSec)}</b>recupero</p></div>
      <section className="carta evidenza"><h2>Fai attenzione</h2><ul className="punti">{e.accorgimenti.map(t => <li key={t}>{t}</li>)}</ul></section>
      <section className="carta"><h2>Cosa ti serve</h2><p>{elenco(e.attrezzatura)}</p><h2>Muscoli</h2><p>{elenco(e.muscoli)}</p></section>
    </>
  )
}

const ZONE = [...new Set(CATALOGO.map(e => e.zona))]
const ATTREZZI = [...new Set(CATALOGO.map(e => e.attrezzatura[0]))].sort()
const cerca = (testo: string, e: Esercizio) => `${e.nome} ${e.muscoli.join(' ')}`.toLowerCase().includes(testo.trim().toLowerCase())

export function NuovaScheda() {
  const v = useVista()
  if (v.io.ruolo !== 'preparatore') return <><Indietro /><p className="carta">Solo il preparatore atletico può creare schede.</p></>
  return <ModuloScheda />
}

function ModuloScheda({ iniziale, onFatto }: { iniziale?: Scheda; onFatto?: () => void }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), vai = useNavigate(), salvata = useRef(false)
  const [nome, setNome] = useState(iniziale?.nome ?? ''), [tipo, setTipo] = useState<Scheda['tipo']>(iniziale?.tipo ?? 'palestra')
  const [voci, setVoci] = useState<VoceScheda[]>(iniziale?.voci ?? []), [chi, setChi] = useState(() => new Set(iniziale?.assegnataA))
  const [testo, setTesto] = useState(''), [zona, setZona] = useState<Zona | ''>(''), [attrezzo, setAttrezzo] = useState(''), [tutti, setTutti] = useState(false), [errore, setErrore] = useState<string>()
  const trovati = CATALOGO.filter(e => (!zona || e.zona === zona) && (!attrezzo || e.attrezzatura[0] === attrezzo) && (!testo.trim() || cerca(testo, e)))
  const visti = tutti ? trovati : trovati.slice(0, 8)
  const cambia = (id: string, x: Partial<VoceScheda>) => setVoci(voci.map(y => y.esercizioId === id ? { ...y, ...x } : y))
  const giocatori = v.persone.filter(p => p.area === 'spogliatoio')

  const salva = (e: FormEvent) => {
    e.preventDefault()
    if (salvata.current) return
    let id = iniziale?.id
    const esito = esegui(s => { const n = salvaScheda(s, v.io.id, { id, nome, tipo, voci, assegnataA: giocatori.filter(p => chi.has(p.id)).map(p => p.id) }); id ??= n.schede.at(-1)!.id; return n })
    if (!esito.ok) return setErrore(esito.errore)
    salvata.current = true
    avvisa(iniziale ? 'Scheda aggiornata' : 'Scheda assegnata, i giocatori sono stati avvisati')
    if (onFatto) onFatto()
    else vai(`/schede/${id}`)
  }
  return (
    <>
      <Indietro />
      <h1>{iniziale ? 'Modifica scheda' : 'Nuova scheda'}</h1>
      <form className="pila" onSubmit={salva} noValidate>
        <section className="carta"><div className="due">
          <Campo etichetta="Nome della scheda"><input value={nome} maxLength={80} onChange={e => setNome(e.target.value)} /></Campo>
          <Campo etichetta="Tipo"><select value={tipo} onChange={e => setTipo(e.target.value as Scheda['tipo'])}>{Object.entries(TIPI).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
        </div></section>
        <div className="colonne pari">
          <section className="carta">
            <h2>Scegli gli esercizi</h2>
            <div className="filtri">
              <label>Cerca un esercizio<input type="search" placeholder="Nome o muscolo" value={testo} onChange={e => setTesto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} /></label>
              <label>Zona<select value={zona} onChange={e => setZona(e.target.value as Zona | '')}><option value="">Tutte</option>{ZONE.map(z => <option key={z} value={z}>{maiuscola(z)}</option>)}</select></label>
              <label>Attrezzatura<select value={attrezzo} onChange={e => setAttrezzo(e.target.value)}><option value="">Tutta</option>{ATTREZZI.map(a => <option key={a}>{a}</option>)}</select></label>
            </div>
            {!trovati.length && <p className="vuoto">Nessun esercizio trovato. Prova con un’altra parola.</p>}
            <ul className="righe">{visti.map(e => {
              const gia = voci.some(y => y.esercizioId === e.id)
              return (
                <li key={e.id} className="riga" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                  <span><strong>{e.nome}</strong><span className="sotto">{elenco(e.muscoli)}</span><span className="sotto">{elenco(e.attrezzatura)}</span></span>
                  {gia ? <span className="stato disponibile"><Check size={20} aria-hidden />Scelto</span>
                    : <button type="button" className="bottone secondo" aria-label={`Aggiungi ${e.nome}`} onClick={() => setVoci([...voci, { esercizioId: e.id, serie: 3, quantita: e.zona === 'mobilità' ? 30 : 10, unita: e.zona === 'mobilità' ? 'secondi' : 'ripetizioni', recuperoSec: 60, nota: '' }])}>Aggiungi</button>}
                </li>
              )
            })}</ul>
            {trovati.length > 8 && <div className="azioni"><button type="button" className="bottone secondo" onClick={() => setTutti(!tutti)}>{tutti ? 'Mostra meno' : `Mostra tutti, ${trovati.length}`}</button></div>}
          </section>
          <div className="pila">
            <section className="carta">
              <h2>Nella scheda</h2>
              {!voci.length && <p className="vuoto">Aggiungi gli esercizi dall’elenco.</p>}
              {voci.map(y => (
                <fieldset key={y.esercizioId} className="campo voce">
                  <legend className="solo-lettore">{esercizio(y.esercizioId).nome}</legend>
                  <div className="testa-pagina" style={{ alignItems: 'center', flexWrap: 'nowrap' }}><b aria-hidden>{esercizio(y.esercizioId).nome}</b><button type="button" className="icona" aria-label={`Togli ${esercizio(y.esercizioId).nome}`} onClick={() => setVoci(voci.filter(z => z !== y))}><X size={20} /></button></div>
                  <div className="quattro">
                    <Campo etichetta="Serie"><input type="number" inputMode="numeric" min={1} max={20} value={y.serie || ''} onChange={e => cambia(y.esercizioId, { serie: Number(e.target.value) })} /></Campo>
                    <Campo etichetta="Quantità"><input type="number" inputMode="numeric" min={1} max={600} value={y.quantita || ''} onChange={e => cambia(y.esercizioId, { quantita: Number(e.target.value) })} /></Campo>
                    <Campo etichetta="Unità"><select value={y.unita} onChange={e => cambia(y.esercizioId, { unita: e.target.value as VoceScheda['unita'] })}><option value="ripetizioni">ripetizioni</option><option value="secondi">secondi</option></select></Campo>
                    <Campo etichetta="Recupero, s"><input type="number" inputMode="numeric" min={0} max={600} value={y.recuperoSec} onChange={e => cambia(y.esercizioId, { recuperoSec: Number(e.target.value) })} /></Campo>
                  </div>
                  <Campo etichetta="Nota per il giocatore"><input value={y.nota} maxLength={200} onChange={e => cambia(y.esercizioId, { nota: e.target.value })} /></Campo>
                </fieldset>
              ))}
            </section>
            <section className="carta">
              <h2>A chi la assegni</h2>
              <div className="azioni"><button type="button" className="bottone secondo" onClick={() => setChi(new Set(chi.size === giocatori.length ? [] : giocatori.map(p => p.id)))}>{chi.size === giocatori.length ? 'Togli tutti' : 'Tutta la squadra'}</button><span className="muto">{chi.size} scelti</span></div>
              {(Object.keys(NOME_REPARTO) as Reparto[]).map(r => (
                <Riquadro key={r} titolo={NOME_REPARTO[r]} riassunto={`${giocatori.filter(p => p.reparto === r && chi.has(p.id)).length} scelti`} aperto={r !== 'portieri'}>
                  {giocatori.filter(p => p.reparto === r).map(p => {
                    const stato = v.statiFisici.find(f => f.giocatoreId === p.id)!.stato
                    return <label key={p.id} className="spunta"><input type="checkbox" checked={chi.has(p.id)} onChange={() => { const n = new Set(chi); if (!n.delete(p.id)) n.add(p.id); setChi(n) }} /><span style={{ flex: 1 }}>{p.nome} {p.cognome}</span>{stato !== 'disponibile' && <StatoGiocatore stato={stato} />}</label>
                  })}
                </Riquadro>
              ))}
            </section>
          </div>
        </div>
        <Errore>{errore}</Errore>
        <div className="azioni"><button className="bottone">{iniziale ? 'Salva la scheda' : 'Assegna la scheda'}</button>{onFatto && <button type="button" className="bottone secondo" onClick={onFatto}>Lascia com’era</button>}</div>
      </form>
    </>
  )
}
