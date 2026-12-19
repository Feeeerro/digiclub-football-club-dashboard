import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { apri, confermaLettura, inEvidenza, inviaComunicazione, mancanti, rispondi, sollecita } from '../dominio/comunicazioni'
import { gruppiPermessi, personePermesse } from '../dominio/permessi'
import type { AreaId, Comunicazione, Destinazione, Gruppo } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Scelte } from '../ui/Campi'
import { NOME_GRUPPO, NOME_RUOLO, quando } from '../ui/formato'
import { ArrowLeft, CheckCircle, Plus } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { aChi, nomeERuolo, nomeIntero } from '../ui/persone'

export function ElencoComunicazioni() {
  const v = useVista(), [parametri, setParametri] = useSearchParams()
  const scheda = parametri.get('scheda') === 'inviate' ? 'inviate' : 'ricevute'
  const [cerca, setCerca] = useState(''), [soloNuove, setSoloNuove] = useState(false)
  const nuova = (c: Comunicazione) => c.destinatari.includes(v.io.id) && !c.letture[v.io.id]
  const sopra = new Set(inEvidenza(v).map(c => c.id))
  const testo = cerca.trim().toLowerCase()
  const elenco = v.comunicazioni
    .filter(c => (c.mittenteId === v.io.id) === (scheda === 'inviate'))
    .filter(c => scheda === 'inviate' || !soloNuove || nuova(c))
    .filter(c => !testo || `${c.oggetto} ${c.testo} ${nomeIntero(v, c.mittenteId)}`.toLowerCase().includes(testo))
    .sort((a, b) => +sopra.has(b.id) - +sopra.has(a.id) || b.inviata.localeCompare(a.inviata))

  return (
    <>
      <div className="testa-pagina"><h1>Comunicazioni</h1><Link to="/comunicazioni/nuova" className="bottone" data-guida="scrivi"><Plus size={20} aria-hidden />Scrivi</Link></div>
      <div className="carta">
        <Scelte legenda="Mostra" legendaNascosta valore={scheda} opzioni={[['ricevute', 'Ricevute'], ['inviate', 'Inviate']] as const} onScegli={s => setParametri(s === 'inviate' ? { scheda: s } : {}, { replace: true })} />
        <div className="filtri">
          <label>Cerca<input type="search" value={cerca} onChange={e => setCerca(e.target.value)} /></label>
        </div>
        {scheda === 'ricevute' && <label className="spunta"><input type="checkbox" checked={soloNuove} onChange={e => setSoloNuove(e.target.checked)} />Solo da leggere</label>}
        {elenco.length === 0
          ? <p className="vuoto">{testo || soloNuove ? 'Nessuna comunicazione corrisponde. Prova a togliere i filtri.' : scheda === 'inviate' ? 'Non hai ancora inviato comunicazioni.' : 'Non hai ancora ricevuto comunicazioni.'}</p>
          : <ul className="righe">{elenco.map(c => (
              <li key={c.id}>
                <Link to={`/comunicazioni/${c.id}`} className="riga" data-guida={sopra.has(c.id) ? 'evidenza' : undefined}>
                  <span style={{ width: 10 }}>{nuova(c) && <span className="punto"><span className="solo-lettore">Da leggere</span></span>}</span>
                  <span>
                    {c.importante && <span className={sopra.has(c.id) ? 'segno acceso' : 'segno'}>Importante</span>}
                    <strong className={nuova(c) ? 'nuovo' : undefined} style={nuova(c) ? undefined : { fontWeight: 500 }}>{c.oggetto}</strong>
                    <span className="sotto">{scheda === 'inviate' ? `A: ${aChi(v, c)}` : nomeIntero(v, c.mittenteId)}{c.copiaA.includes(v.io.id) && ', in copia'}</span>
                    <span className="sotto">{quando(c.inviata, v.ora)}</span>
                  </span>
                  {c.mittenteId === v.io.id && <span className="muto">Letta da {c.destinatari.length - mancanti(c).length} su {c.destinatari.length}</span>}
                </Link>
              </li>
            ))}</ul>}
      </div>
    </>
  )
}

const AREE: [AreaId, string][] = [['dirigenza', 'Dirigenza'], ['tecnica', 'Staff tecnico'], ['medica', 'Area medica'], ['spogliatoio', 'Giocatori']]

export function NuovaComunicazione() {
  const v = useVista(), { esegui } = useApp(), vai = useNavigate(), avvisa = useMessaggio(), [parametri] = useSearchParams()
  const gruppi = gruppiPermessi(v.io.ruolo), permesse = personePermesse(v, v.io.id)
  const proposto = parametri.get('a'), gruppo = parametri.get('gruppo') as Gruppo | null
  const [a, setA] = useState(proposto && permesse.includes(proposto) ? `p:${proposto}` : gruppo && gruppi.includes(gruppo) ? `g:${gruppo}` : '')
  const [oggetto, setOggetto] = useState(parametri.get('oggetto') ?? ''), [testo, setTesto] = useState(parametri.get('testo') ?? ''), [importante, setImportante] = useState(parametri.has('importante'))
  const [errori, setErrori] = useState<{ a?: string; oggetto?: string; testo?: string; invio?: string }>({})
  const tm = v.persone.find(p => p.ruolo === 'tm')!

  const invia = (e: FormEvent) => {
    e.preventDefault()
    const n = { a: a ? undefined : 'Scegli a chi scrivere', oggetto: oggetto.trim() ? undefined : 'Scrivi l’oggetto', testo: testo.trim() ? undefined : 'Scrivi il messaggio' }
    setErrori(n)
    if (n.a || n.oggetto || n.testo) return
    const valore = a.slice(2)
    const destinazione: Destinazione = a[0] === 'g' ? { tipo: 'gruppo', gruppo: valore as Gruppo } : { tipo: 'persona', id: valore }
    const esito = esegui(s => inviaComunicazione(s, v.io.id, { destinazione, oggetto, testo, importante }))
    if (!esito.ok) return setErrori({ invio: esito.errore })
    avvisa(esito.invariato ? 'Comunicazione già inviata poco fa' : 'Comunicazione inviata')
    vai('/comunicazioni?scheda=inviate')
  }

  return (
    <>
      <Link to="/comunicazioni" className="azioni"><ArrowLeft size={20} aria-hidden />Tutte le comunicazioni</Link>
      <h1>Nuova comunicazione</h1>
      <form className="carta modulo" onSubmit={invia} noValidate>
        <Campo etichetta="A chi" errore={errori.a}>
          <select value={a} onChange={e => setA(e.target.value)} data-guida="destinatario">
            <option value="">Scegli…</option>
            {gruppi.length > 0 && <optgroup label="Gruppi">{gruppi.map(g => <option key={g} value={`g:${g}`}>{NOME_GRUPPO[g]}</option>)}</optgroup>}
            {AREE.map(([area, nome]) => {
              const persone = v.persone.filter(p => p.area === area && permesse.includes(p.id))
              return persone.length > 0 && <optgroup key={area} label={nome}>{persone.map(p => <option key={p.id} value={`p:${p.id}`}>{p.nome} {p.cognome}{p.ruolo === 'giocatore' ? '' : `, ${NOME_RUOLO[p.ruolo]}`}</option>)}</optgroup>
            })}
          </select>
        </Campo>
        {(a === 'g:squadra' || a === 'g:portieri') && v.io.ruolo !== 'tm' && <p className="muto">{tm.nome} {tm.cognome}, Team manager, riceve una copia.</p>}
        <Campo etichetta="Oggetto" errore={errori.oggetto}><input value={oggetto} maxLength={200} onChange={e => setOggetto(e.target.value)} /></Campo>
        <Campo etichetta="Messaggio" errore={errori.testo}><textarea value={testo} onChange={e => setTesto(e.target.value)} /></Campo>
        <label className="spunta"><input type="checkbox" checked={importante} onChange={e => setImportante(e.target.checked)} /><span>Importante<br /><span className="muto">Resta in evidenza finché chi la riceve non preme “Ho letto”.</span></span></label>
        {errori.invio && <p className="errore" role="alert">{errori.invio}</p>}
        <div className="azioni"><button className="bottone" data-guida="invia">Invia</button></div>
      </form>
    </>
  )
}

export function DettaglioComunicazione() {
  const { id = '' } = useParams(), v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const c = v.comunicazioni.find(x => x.id === id), io = v.io.id
  const visibile = !!c
  useEffect(() => { if (visibile) esegui(s => apri(s, io, id)) }, [visibile, esegui, io, id])

  if (!c) return <><Indietro /><p className="carta">Questa comunicazione non c’è, o non è per te.</p></>
  const mia = c.mittenteId === io, ricevuta = c.destinatari.includes(io), letta = c.letture[io], mancano = mancanti(c)
  const lette = c.destinatari.length - mancano.length, piuPersone = c.destinatari.length > 1
  const fili = mia ? (piuPersone ? [...new Set(c.risposte.map(r => r.filoDi))] : c.destinatari) : ricevuta ? [io] : []

  return (
    <>
      <Indietro />
      <article className={c.importante ? 'carta evidenza' : 'carta'}>
        {c.importante && <p className="etichetta">Importante</p>}
        <h1>{c.oggetto}</h1>
        <p className="muto">Da {nomeERuolo(v, c.mittenteId)}<br />A {aChi(v, c)}, {quando(c.inviata, v.ora)}</p>
        <p className="testo">{c.testo}</p>
        {ricevuta && c.importante && (letta
          ? <p className="stato disponibile" style={{ whiteSpace: 'normal' }}><CheckCircle size={20} weight="bold" aria-hidden />Hai confermato la lettura {quando(letta, v.ora)}</p>
          : <div className="azioni"><button className="bottone" data-guida="ho-letto" onClick={() => { if (esegui(s => confermaLettura(s, io, id)).ok) avvisa('Lettura confermata') }}>Ho letto</button></div>)}
        {c.copiaA.includes(io) && <p className="muto">Hai ricevuto questa comunicazione in copia.</p>}
      </article>

      {(mia || c.copiaA.includes(io)) && (
        <section className="carta" data-guida="letture">
          <h2>Letta da {lette} su {c.destinatari.length}</h2>
          <div className="avanza" aria-hidden><i style={{ width: `${lette / c.destinatari.length * 100}%` }} /></div>
          {mancano.length > 0 && <p>{mancano.length === 1 ? 'Manca' : 'Mancano'}: {mancano.map(p => nomeIntero(v, p)).join(', ')}.</p>}
          {mia && mancano.length > 0 && (
            <div className="azioni">
              <button className="bottone secondo" data-guida="sollecita" onClick={() => { const e = esegui(s => sollecita(s, io, id)); avvisa(!e.ok ? e.errore : e.invariato ? 'Sollecito già inviato poco fa' : 'Sollecito inviato a chi non ha ancora letto') }}>Sollecita chi manca</button>
              {c.sollecitata && <span className="muto">Ultimo sollecito {quando(c.sollecitata, v.ora)}</span>}
            </div>
          )}
        </section>
      )}

      {fili.map(filo => <Filo key={filo} c={c} filoDi={filo} titolo={mia && piuPersone ? `Scambio con ${nomeIntero(v, filo)}` : 'Risposte'} nota={!mia && piuPersone ? `La tua risposta la legge solo ${nomeIntero(v, c.mittenteId)}.` : undefined} />)}
    </>
  )
}

const Indietro = () => <Link to="/comunicazioni" className="azioni"><ArrowLeft size={20} aria-hidden />Tutte le comunicazioni</Link>

function Filo({ c, filoDi, titolo, nota }: { c: Comunicazione; filoDi: string; titolo: string; nota?: string }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [testo, setTesto] = useState(''), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => rispondi(s, v.io.id, c.id, testo, filoDi))
    if (!esito.ok) return setErrore(esito.errore)
    setTesto(''); setErrore(undefined); avvisa('Risposta inviata')
  }
  return (
    <section className="carta">
      <h2>{titolo}</h2>
      {c.risposte.filter(r => r.filoDi === filoDi).map(r => (
        <div key={r.id} className="scambio"><p className="chi"><b>{nomeIntero(v, r.autoreId)}</b> <span className="muto">{quando(r.inviata, v.ora)}</span></p><p className="testo">{r.testo}</p></div>
      ))}
      <form className="modulo" onSubmit={invia} noValidate>
        <Campo etichetta="La tua risposta" aiuto={nota} errore={errore}><textarea style={{ minHeight: 70 }} value={testo} onChange={e => setTesto(e.target.value)} /></Campo>
        <div className="azioni"><button className="bottone secondo">Rispondi</button></div>
      </form>
    </section>
  )
}
