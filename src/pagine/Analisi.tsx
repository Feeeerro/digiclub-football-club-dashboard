import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { gruppiAnalisi, salvaAnalisi } from '../dominio/analisi'
import type { Analisi as TAnalisi, Gruppo } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore, Scelte } from '../ui/Campi'
import { CampoGioco, Legenda } from '../ui/CampoGioco'
import { NOME_GRUPPO } from '../ui/formato'
import { ArrowLeft, Plus } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero } from '../ui/persone'

const TEMA = { avversaria: 'Prossima avversaria', squadra: 'La nostra squadra' }
const Indietro = () => <Link to="/analisi" className="azioni"><ArrowLeft size={20} aria-hidden />Tutte le analisi</Link>

export function ElencoAnalisi() {
  const v = useVista()
  return (
    <>
      <div className="testa-pagina"><div><h1>Analisi</h1><p className="muto">I video non sono inclusi in questa demo.</p></div>{gruppiAnalisi(v.io.id, v).length > 0 && <Link to="/analisi/nuova" className="bottone"><Plus size={20} aria-hidden />Nuova analisi</Link>}</div>
      {!v.analisi.length && <p className="carta vuoto">Nessuna analisi condivisa con te.</p>}
      <div className="griglia larga">{[...v.analisi].reverse().map(a => (
        <article key={a.id} className="carta"><p className="muto">{TEMA[a.tema]}</p><h2><Link to={`/analisi/${a.id}`}>{a.titolo}</Link></h2><CampoGioco punti={a.campo} /><p className="muto">{nomeIntero(v, a.autoreId)}, per {NOME_GRUPPO[a.condivisaCon].toLowerCase()}</p></article>
      ))}</div>
    </>
  )
}

export function DettaglioAnalisi() {
  const { id } = useParams(), v = useVista(), a = v.analisi.find(x => x.id === id)
  if (!a) return <><Indietro /><p className="carta">Questa analisi non c’è, o non è condivisa con te.</p></>
  return (
    <>
      <Indietro />
      <div><h1>{a.titolo}</h1><p className="muto">{TEMA[a.tema]}. {nomeIntero(v, a.autoreId)}, per {NOME_GRUPPO[a.condivisaCon].toLowerCase()}</p></div>
      <div className="colonne pari">
        <section className="carta"><CampoGioco punti={a.campo} /><Legenda /></section>
        <section className="carta"><h2>Osservazioni</h2><ul className="righe">{a.momenti.map((m, i) => <li key={i} className="riga" style={{ gridTemplateColumns: '52px minmax(0, 1fr)' }}><b>{m.minuto && `${m.minuto}′`}</b><span>{m.testo}</span></li>)}</ul><p className="muto">I video non sono inclusi in questa demo.</p></section>
      </div>
    </>
  )
}

const schiera = (righe: [number, number[]][], nostra: boolean): TAnalisi['campo'] => righe.flatMap(([x, ys]) => ys.map(y => ({ x, y, nostra })))
const DISPOSIZIONI = {
  vuoto: { nome: 'Campo vuoto', punti: [] as TAnalisi['campo'] },
  noi: { nome: 'Noi con il 4-3-3', punti: schiera([[5, [34]], [22, [10, 26, 42, 58]], [42, [18, 34, 50]], [64, [12, 34, 56]]], true) },
  loro: { nome: 'Loro con il 4-4-2', punti: schiera([[95, [34]], [78, [10, 26, 42, 58]], [60, [10, 26, 42, 58]], [44, [26, 42]]], false) },
}

export function NuovaAnalisi() {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), vai = useNavigate(), salvata = useRef(false), gruppi = gruppiAnalisi(v.io.id, v)
  const [titolo, setTitolo] = useState(''), [tema, setTema] = useState<TAnalisi['tema']>('avversaria'), [gruppo, setGruppo] = useState<Gruppo | undefined>(gruppi[0])
  const [momenti, setMomenti] = useState([{ minuto: '', testo: '' }]), [campo, setCampo] = useState<TAnalisi['campo']>([]), [chi, setChi] = useState<'noi' | 'loro'>('noi'), [errore, setErrore] = useState<string>()
  if (!gruppo) return <><Indietro /><p className="carta">Il tuo ruolo non può creare analisi.</p></>
  const invia = (e: FormEvent) => {
    e.preventDefault()
    if (salvata.current) return
    let id = ''
    const esito = esegui(s => { const n = salvaAnalisi(s, v.io.id, { titolo, tema, condivisaCon: gruppo, momenti, campo }); id = n.analisi.at(-1)!.id; return n })
    if (!esito.ok) return setErrore(esito.errore)
    salvata.current = true
    avvisa('Analisi condivisa')
    vai(`/analisi/${id}`)
  }
  return (
    <>
      <Indietro />
      <h1>Nuova analisi</h1>
      <form className="pila" onSubmit={invia} noValidate>
        <div className="colonne pari">
          <section className="carta modulo">
            <Campo etichetta="Titolo"><input value={titolo} maxLength={120} onChange={e => setTitolo(e.target.value)} /></Campo>
            <div className="due">
              <Campo etichetta="Argomento"><select value={tema} onChange={e => setTema(e.target.value as TAnalisi['tema'])}>{Object.entries(TEMA).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
              <Campo etichetta="Condividi con"><select value={gruppo} onChange={e => setGruppo(e.target.value as Gruppo)}>{gruppi.map(g => <option key={g} value={g}>{NOME_GRUPPO[g]}</option>)}</select></Campo>
            </div>
            {momenti.map((m, i) => (
              <div key={i} className="osservazione">
                <Campo etichetta="Minuto"><input inputMode="numeric" maxLength={3} value={m.minuto} onChange={e => setMomenti(momenti.map((x, n) => n === i ? { ...x, minuto: e.target.value.replace(/\D/g, '') } : x))} /></Campo>
                <Campo etichetta={`Osservazione ${i + 1}`}><input value={m.testo} maxLength={300} onChange={e => setMomenti(momenti.map((x, n) => n === i ? { ...x, testo: e.target.value } : x))} /></Campo>
              </div>
            ))}
            {momenti.length < 8 && <div className="azioni"><button type="button" className="bottone secondo" onClick={() => setMomenti([...momenti, { minuto: '', testo: '' }])}><Plus size={20} aria-hidden />Altra osservazione</button></div>}
          </section>
          <section className="carta modulo">
            <Campo etichetta="Disposizione in campo" aiuto="Parti da uno schema, poi tocca il campo per aggiungere giocatori."><select defaultValue="vuoto" onChange={e => setCampo([...DISPOSIZIONI[e.target.value as keyof typeof DISPOSIZIONI].punti])}>{Object.entries(DISPOSIZIONI).map(([k, x]) => <option key={k} value={k}>{x.nome}</option>)}</select></Campo>
            <Scelte legenda="Chi aggiungi" valore={chi} onScegli={setChi} opzioni={[['noi', 'Noi'], ['loro', 'Avversari']] as const} />
            <CampoGioco punti={campo} onTocca={(x, y) => campo.length < 22 && setCampo([...campo, { x: Math.min(100, Math.max(0, x)), y: Math.min(68, Math.max(0, y)), nostra: chi === 'noi' }])} />
            <Legenda />
            <div className="azioni"><button type="button" className="bottone secondo" disabled={!campo.length} onClick={() => setCampo(campo.slice(0, -1))}>Togli l’ultimo</button></div>
          </section>
        </div>
        <Errore>{errore}</Errore>
        <div className="azioni"><button className="bottone">Condividi</button></div>
      </form>
    </>
  )
}
