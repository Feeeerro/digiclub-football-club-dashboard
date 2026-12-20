import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { attivitaDi, orari, programmabile, programmaDi, puoProgrammare, salvaProgramma, type NuovoBlocco, type Parte } from '../dominio/programma'
import type { Seduta } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore } from '../ui/Campi'
import { maiuscola, quando } from '../ui/formato'
import { ArrowDown, ArrowLeft, ArrowUp, PencilSimple, Plus, X } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero, trovaPersona } from '../ui/persone'

const TITOLO: Record<Parte, string> = { squadra: 'Programma', portieri: 'Programma dei portieri' }
const minuti = (b: { durataMin: number }[]) => b.reduce((t, x) => t + (x.durataMin || 0), 0)

/** Le parti del programma che chi guarda può leggere o scrivere. */
export function Programmi({ x }: { x: Seduta }) {
  const v = useVista()
  if (x.tipo !== 'allenamento') return null
  const parti = (['squadra', 'portieri'] as const).filter(p => programmaDi(x, p).length || puoProgrammare(v.io, p) || (p === 'squadra' && x.partecipanti === 'squadra'))
  return <>{parti.map(p => <Programma key={p} x={x} parte={p} />)}</>
}

function Programma({ x, parte }: { x: Seduta; parte: Parte }) {
  const v = useVista(), blocchi = programmaDi(x, parte), ore = orari(x.inizio, blocchi), titolo = TITOLO[parte]
  const scrive = puoProgrammare(v.io, parte) && programmabile(x, v.ora)
  return (
    <section className="carta" aria-label={titolo}>
      <div className="testa-pagina"><h2>{titolo}</h2>{blocchi.length > 0 && <span className="muto">{minuti(blocchi)} minuti</span>}</div>
      {!blocchi.length && <p className="vuoto">Il programma non è ancora pronto.</p>}
      <ol className="righe">{blocchi.map((b, i) => (
        <li key={b.id} className="riga">
          <b className="ora">{ore[i]}</b>
          <span><strong>{attivitaDi(parte)[b.attivita]}</strong>{b.nota && <span className="sotto">{b.nota}</span>}{trovaPersona(v, b.autoreId).ruolo === 'preparatore' && <span className="sotto">Con {nomeIntero(v, b.autoreId)}</span>}</span>
          <span className="muto">{b.durataMin} min</span>
        </li>
      ))}</ol>
      {scrive && <div className="azioni"><Link to={`/allenamenti/${x.id}/programma${parte === 'portieri' ? '-portieri' : ''}`} className="bottone secondo"><PencilSimple size={20} aria-hidden />{blocchi.length ? 'Modifica' : 'Imposta'} il {titolo.toLowerCase()}</Link></div>}
    </section>
  )
}

export function PaginaProgramma({ parte }: { parte: Parte }) {
  const { id } = useParams(), v = useVista(), x = v.sedute.find(y => y.id === id)
  const indietro = <Link to={x ? `/allenamenti/${x.id}` : '/allenamenti'} className="azioni"><ArrowLeft size={20} aria-hidden />{x ? x.titolo : 'Tutti gli allenamenti'}</Link>
  if (!x) return <>{indietro}<p className="carta">Questa seduta non c’è, o non riguarda te.</p></>
  if (!puoProgrammare(v.io, parte)) return <>{indietro}<p className="carta">Il tuo ruolo non può modificare questo programma.</p></>
  if (!programmabile(x, v.ora)) return <>{indietro}<p className="carta">Il programma si può modificare solo prima della fine di un allenamento.</p></>
  return <>{indietro}<ModuloProgramma x={x} parte={parte} /></>
}

type Voce = NuovoBlocco & { chiave: number; autoreId: string }

function ModuloProgramma({ x, parte }: { x: Seduta; parte: Parte }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), vai = useNavigate(), contatore = useRef(0)
  const nomi = attivitaDi(parte)
  const [voci, setVoci] = useState<Voce[]>(() => programmaDi(x, parte).map(b => ({ ...b, chiave: contatore.current++ })))
  const [errore, setErrore] = useState<string>(), [spostato, setSpostato] = useState('')
  const cambia = (chiave: number, d: Partial<Voce>) => setVoci(voci.map(y => y.chiave === chiave ? { ...y, ...d } : y))
  const sposta = (i: number, di: -1 | 1) => {
    const n = [...voci]; [n[i], n[i + di]] = [n[i + di], n[i]]
    setVoci(n); setSpostato(`${nomi[voci[i].attivita]} ora è al posto ${i + di + 1} di ${voci.length}`)
  }
  const ore = orari(x.inizio, voci), totale = minuti(voci)

  const salva = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => salvaProgramma(s, v.io.id, x.id, parte, voci))
    if (!esito.ok) return setErrore(esito.errore)
    avvisa(esito.invariato ? 'Nessuna modifica da salvare' : 'Programma salvato, chi partecipa è stato avvisato')
    vai(`/allenamenti/${x.id}`)
  }
  return (
    <>
      <div><h1>{TITOLO[parte]}</h1><p className="muto">{x.titolo}<br />{maiuscola(quando(x.inizio, v.ora))}, {x.durataMin} minuti</p></div>
      <form className="colonne pari" onSubmit={salva} noValidate>
        <section className="carta">
          <div className="testa-pagina"><h2>Nel programma</h2><span className={totale > x.durataMin ? 'stato a-rischio' : 'muto'} role="status">{totale} minuti su {x.durataMin}</span></div>
          {!voci.length && <p className="vuoto">Scegli un’esercitazione dall’elenco: la trovi qui, in fondo al programma.</p>}
          {voci.map((y, i) => {
            const nome = nomi[y.attivita]
            return (
              <fieldset key={y.chiave} className="campo voce">
                <legend className="solo-lettore">{i + 1}. {nome}</legend>
                <div className="testa-blocco">
                  <b className="ora">{ore[i]}</b>
                  <span><b>{nome}</b>{y.autoreId !== v.io.id && <span className="muto">Inserito da {nomeIntero(v, y.autoreId)}</span>}</span>
                  <button type="button" className="icona" aria-label={`Sposta su ${nome}`} disabled={i === 0} onClick={() => sposta(i, -1)}><ArrowUp size={20} /></button>
                  <button type="button" className="icona" aria-label={`Sposta giù ${nome}`} disabled={i === voci.length - 1} onClick={() => sposta(i, 1)}><ArrowDown size={20} /></button>
                  <button type="button" className="icona" aria-label={`Togli ${nome}`} onClick={() => setVoci(voci.filter(z => z !== y))}><X size={20} /></button>
                </div>
                <div className="minuti-nota">
                  <Campo etichetta="Minuti"><input type="number" inputMode="numeric" min={1} max={240} value={y.durataMin || ''} onChange={e => cambia(y.chiave, { durataMin: Number(e.target.value) })} /></Campo>
                  <Campo etichetta="Nota"><input value={y.nota} maxLength={200} onChange={e => cambia(y.chiave, { nota: e.target.value })} /></Campo>
                </div>
              </fieldset>
            )
          })}
          <p className="solo-lettore" role="status">{spostato}</p>
          <Errore>{errore}</Errore>
          <div className="azioni"><button className="bottone">Salva il programma</button><Link to={`/allenamenti/${x.id}`} className="bottone secondo">Lascia com’era</Link></div>
        </section>
        <section className="carta">
          <h2>Scegli le esercitazioni</h2>
          <div className="azioni">{Object.entries(nomi).map(([id, nome]) => (
            <button key={id} type="button" className="bottone secondo" aria-label={`Aggiungi ${nome}`} onClick={() => setVoci([...voci, { chiave: contatore.current++, attivita: id, durataMin: 15, nota: '', autoreId: v.io.id }])}><Plus size={18} aria-hidden />{nome}</button>
          ))}</div>
        </section>
      </form>
    </>
  )
}
