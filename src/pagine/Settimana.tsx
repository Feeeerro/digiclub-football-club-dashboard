import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { puoGestireSedute, salvaSettimana } from '../dominio/allenamenti'
import { DATA, dopoGiorni, giorniTra } from '../dominio/orologio'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore } from '../ui/Campi'
import { dataBreve, giornoIntero, maiuscola, oraBreve } from '../ui/formato'
import { ArrowLeft, ArrowRight, Copy, Plus, X } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { lunedi, SOLO_LORO } from './Allenamenti'

/** giorno va da 0, lunedì, a 6: cambiando settimana le righe si spostano con lei. */
interface Riga { chiave: number; giorno: number; titolo: string; ora: string; durataMin: number; luogo: string; partecipanti: 'squadra' | 'portieri' }

export function Settimana() {
  const v = useVista()
  const indietro = <Link to="/allenamenti" className="azioni"><ArrowLeft size={20} aria-hidden />Tutti gli allenamenti</Link>
  return <>{indietro}{puoGestireSedute(v.io) ? <ModuloSettimana /> : <p className="carta">{SOLO_LORO}</p>}</>
}

function ModuloSettimana() {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), vai = useNavigate(), [parametri] = useSearchParams(), contatore = useRef(0)
  const oggi = v.ora.slice(0, 10), questa = lunedi(v.ora), dal = parametri.get('dal')
  const [inizio, setInizio] = useState(() => dal && DATA.test(dal) && dal >= questa ? lunedi(dal) : dopoGiorni(questa, 7))
  const [righe, setRighe] = useState<Riga[]>([]), [errore, setErrore] = useState<string>()
  const giorni = Array.from({ length: 7 }, (_, i) => dopoGiorni(inizio, i))
  // Le righe dei giorni già passati non si vedono, quindi non si salvano.
  const attive = righe.filter(r => giorni[r.giorno] >= oggi).sort((a, b) => a.giorno - b.giorno || a.ora.localeCompare(b.ora))
  const nuova = (r: Omit<Riga, 'chiave'>): Riga => ({ ...r, chiave: contatore.current++ })
  const cambia = (chiave: number, d: Partial<Riga>) => setRighe(righe.map(r => r.chiave === chiave ? { ...r, ...d } : r))
  const allenamenti = (da: string) => v.sedute.filter(x => x.tipo === 'allenamento' && !x.annullata && x.inizio >= da && x.inizio < dopoGiorni(da, 7))
  const prima = allenamenti(dopoGiorni(inizio, -7))
  const copia = () => setRighe(prima.map(x => nuova({
    giorno: giorniTra(dopoGiorni(inizio, -7), x.inizio), titolo: x.titolo, ora: oraBreve(x.inizio), durataMin: x.durataMin, luogo: x.luogo, partecipanti: x.partecipanti === 'portieri' ? 'portieri' : 'squadra',
  })))
  const quanti = `${attive.length} ${attive.length === 1 ? 'allenamento' : 'allenamenti'}`

  const salva = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => salvaSettimana(s, v.io.id, attive.map(({ titolo, durataMin, luogo, partecipanti, giorno, ora }) => ({ tipo: 'allenamento', titolo, durataMin, luogo, partecipanti, note: '', inizio: `${giorni[giorno]}T${ora}` }))))
    if (!esito.ok) return setErrore(esito.errore)
    avvisa('Settimana salvata, i giocatori sono stati avvisati')
    vai(`/allenamenti?dal=${inizio}`)
  }
  return (
    <>
      <div><h1>Programma la settimana</h1><p className="muto">Aggiungi gli allenamenti di ogni giorno e salvali tutti insieme.</p></div>
      <form className="carta" onSubmit={salva} noValidate>
        <div className="azioni" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <button type="button" className="icona" aria-label="Settimana prima" disabled={inizio <= questa} onClick={() => setInizio(dopoGiorni(inizio, -7))}><ArrowLeft size={22} /></button>
          <h2 aria-live="polite" style={{ textAlign: 'center' }}>Settimana dal {dataBreve(giorni[0])} al {dataBreve(giorni[6])}</h2>
          <button type="button" className="icona" aria-label="Settimana dopo" onClick={() => setInizio(dopoGiorni(inizio, 7))}><ArrowRight size={22} /></button>
        </div>
        {prima.length > 0 && !righe.length && <div className="azioni"><button type="button" className="bottone secondo" onClick={copia}><Copy size={20} aria-hidden />Copia dalla settimana prima</button></div>}
        {giorni.map((g, i) => {
          const nome = giornoIntero(g), fissate = v.sedute.filter(x => x.inizio.startsWith(g) && !x.annullata)
          return (
            <section key={g} className="giorno pila-stretta">
              <h3>{maiuscola(nome)} {dataBreve(g)}</h3>
              {fissate.map(x => <p key={x.id} className="muto">Già fissato: {oraBreve(x.inizio)} {x.titolo}</p>)}
              {g < oggi ? !fissate.length && <p className="muto">Giorno passato</p> : <>
                {attive.filter(r => r.giorno === i).map(r => (
                  <fieldset key={r.chiave} className="campo riga-settimana">
                    <legend className="solo-lettore">Nuovo allenamento, {nome}</legend>
                    <Campo etichetta="Titolo"><input value={r.titolo} maxLength={120} onChange={e => cambia(r.chiave, { titolo: e.target.value })} /></Campo>
                    <Campo etichetta="Ora"><input type="time" value={r.ora} onChange={e => cambia(r.chiave, { ora: e.target.value })} /></Campo>
                    <Campo etichetta="Minuti"><input type="number" inputMode="numeric" min={5} max={480} value={r.durataMin || ''} onChange={e => cambia(r.chiave, { durataMin: Number(e.target.value) })} /></Campo>
                    <Campo etichetta="Luogo"><input value={r.luogo} maxLength={120} onChange={e => cambia(r.chiave, { luogo: e.target.value })} /></Campo>
                    <Campo etichetta="Chi partecipa"><select value={r.partecipanti} onChange={e => cambia(r.chiave, { partecipanti: e.target.value as Riga['partecipanti'] })}><option value="squadra">Squadra</option><option value="portieri">Portieri</option></select></Campo>
                    <button type="button" className="icona" aria-label={`Togli ${r.titolo || 'allenamento'}, ${nome}`} onClick={() => setRighe(righe.filter(y => y !== r))}><X size={20} /></button>
                  </fieldset>
                ))}
                <div className="azioni"><button type="button" className="bottone secondo" aria-label={`Aggiungi un allenamento, ${nome}`} onClick={() => setRighe([...righe, nuova({ giorno: i, titolo: 'Allenamento', ora: '10:00', durataMin: 90, luogo: 'Campo principale', partecipanti: 'squadra' })])}><Plus size={18} aria-hidden />Aggiungi</button></div>
              </>}
            </section>
          )
        })}
        <Errore>{errore}</Errore>
        <div className="azioni"><button className="bottone" disabled={!attive.length}>{attive.length ? `Salva ${quanti}` : 'Salva'}</button></div>
      </form>
    </>
  )
}
