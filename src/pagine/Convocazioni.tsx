import { useState } from 'react'
import { consigliaPortiere, impostaConvocati, pubblicaConvocazioni } from '../dominio/convocazioni'
import type { Reparto } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Errore, Scelte } from '../ui/Campi'
import { maiuscola, NOME_REPARTO, quando } from '../ui/formato'
import { CheckCircle, Info, Warning } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { nomeIntero } from '../ui/persone'
import { dettaglioStato, NumeroMaglia, StatoGiocatore } from '../ui/StatoGiocatore'

const REPARTI = Object.keys(NOME_REPARTO) as Reparto[]

export function Convocazioni() {
  const v = useVista(), c = v.convocazione, [modifica, setModifica] = useState(false)
  const partita = v.sedute.find(x => x.id === (c?.partitaId ?? v.sedute.find(y => y.tipo === 'partita' && y.inizio > v.ora)?.id))
  const allenatore = v.io.ruolo === 'allenatore'
  return (
    <>
      <div><h1>Convocazioni</h1>{partita && <p className="muto">{partita.titolo}<br />{maiuscola(quando(partita.inizio, v.ora))}, {partita.luogo}</p>}</div>
      {partita?.annullata ? <p className="avviso"><Warning size={22} aria-hidden /><span>Questa partita è stata annullata, quindi le convocazioni non valgono più.</span></p> : <>
      {v.io.ruolo === 'all-portieri' && <Consiglio />}
      {c?.portiereConsigliato && v.io.ruolo !== 'all-portieri' && <p className="avviso"><Info size={22} aria-hidden /><span>{nomeIntero(v, v.persone.find(p => p.ruolo === 'all-portieri')!.id)} consiglia {nomeIntero(v, c.portiereConsigliato)} in porta.</span></p>}
      {!c ? <p className="carta">Le convocazioni non sono ancora state pubblicate, oppure l’allenatore le sta aggiornando. Riceverai una comunicazione appena ci sono.</p>
        : allenatore && (!c.pubblicata || modifica) ? <Scelta onPubblicata={() => setModifica(false)} />
        : <Lista onModifica={allenatore ? () => setModifica(true) : undefined} />}
      </>}
    </>
  )
}

function AvvisoIncerti({ ids }: { ids: string[] }) {
  const v = useVista()
  if (!ids.length) return null
  return <p className="avviso" role="status" data-guida="avviso-convocati"><Warning size={22} aria-hidden /><span>Nella lista ci sono giocatori a rischio o fermi: {ids.map(id => nomeIntero(v, id)).join(', ')}.</span></p>
}

function Lista({ onModifica }: { onModifica?: () => void }) {
  const v = useVista(), c = v.convocazione!, giocatore = v.io.area === 'spogliatoio', ci_sono = c.convocati.includes(v.io.id)
  // I giocatori non vedono lo stato fisico dei compagni, neppure il proprio in mezzo alla lista.
  const incerti = new Map(giocatore ? [] : v.statiFisici.filter(x => x.stato !== 'disponibile' && c.convocati.includes(x.giocatoreId)).map(x => [x.giocatoreId, x]))
  return (
    <>
      {giocatore && <p className={ci_sono ? 'carta evidenza' : 'carta'}><b>{ci_sono ? 'Sei tra i convocati' : 'Questa volta non sei tra i convocati'}</b></p>}
      <section className="carta">
        <div className="testa-pagina"><h2>{c.convocati.length} convocati</h2>{c.pubblicata ? <span className="stato disponibile"><CheckCircle size={20} aria-hidden />Pubblicata {quando(c.pubblicata, v.ora)}</span> : <span className="segno">Bozza dell’allenatore</span>}</div>
        <AvvisoIncerti ids={v.persone.filter(p => incerti.has(p.id)).map(p => p.id)} />
        {REPARTI.map(r => {
          const p = v.persone.filter(x => x.reparto === r && c.convocati.includes(x.id))
          return p.length > 0 && <div key={r}><h3>{NOME_REPARTO[r]}</h3><ul className="righe">{p.map(x => { const y = incerti.get(x.id); return <li key={x.id} className="riga"><NumeroMaglia numero={x.numero} /><span>{nomeIntero(v, x.id)}{y && <span className="sotto">{dettaglioStato(y)}</span>}</span>{y && <StatoGiocatore stato={y.stato} />}</li> })}</ul></div>
        })}
        {onModifica && <div className="azioni"><button className="bottone secondo" onClick={onModifica}>Modifica la lista</button></div>}
      </section>
    </>
  )
}

function Scelta({ onPubblicata }: { onPubblicata: () => void }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [scelti, setScelti] = useState(() => new Set(v.convocazione!.convocati)), [errore, setErrore] = useState<string>()
  const stato = new Map(v.statiFisici.map(x => [x.giocatoreId, x]))
  const ids = v.persone.filter(p => scelti.has(p.id)).map(p => p.id), incerti = ids.filter(id => stato.get(id)?.stato !== 'disponibile')
  const cambia = (id: string) => setScelti(x => { const n = new Set(x); if (!n.delete(id)) n.add(id); return n })
  const salva = (pubblica: boolean) => {
    const esito = esegui(s => { const n = impostaConvocati(s, v.io.id, ids); return pubblica ? pubblicaConvocazioni(n, v.io.id) : n })
    if (!esito.ok) return setErrore(esito.errore)
    setErrore(undefined)
    avvisa(!pubblica && esito.invariato && v.convocazione!.pubblicata ? 'Nessuna modifica, la lista resta pubblicata' : pubblica ? 'Convocazioni pubblicate, la squadra è stata avvisata' : 'Bozza salvata')
    if (pubblica) onPubblicata()
  }
  return (
    <section className="carta">
      <h2>{ids.length} giocatori scelti</h2>
      {incerti.length > 0 && <p className="avviso" role="status" data-guida="avviso-convocati"><Warning size={22} aria-hidden /><span>Hai scelto giocatori a rischio o fermi: {incerti.map(id => nomeIntero(v, id)).join(', ')}. Puoi convocarli lo stesso.</span></p>}
      {v.convocazione!.pubblicata && <p className="avviso"><Info size={22} aria-hidden /><span>La lista è già pubblicata. Se salvi una bozza diversa, la squadra non la vede più finché non la pubblichi di nuovo.</span></p>}
      {REPARTI.map(r => (
        <fieldset key={r} className="campo">
          <legend><h3>{NOME_REPARTO[r]}</h3></legend>
          <ul className="righe">{v.persone.filter(p => p.reparto === r).map(p => {
            const x = stato.get(p.id)!
            return <li key={p.id}><label className="spunta"><input type="checkbox" checked={scelti.has(p.id)} onChange={() => cambia(p.id)} /><NumeroMaglia numero={p.numero} /><span style={{ flex: 1, minWidth: 0 }}>{nomeIntero(v, p.id)}{x.stato !== 'disponibile' && <><br /><span className="muto">{dettaglioStato(x)}</span></>}</span>{x.stato !== 'disponibile' && <StatoGiocatore stato={x.stato} />}</label></li>
          })}</ul>
        </fieldset>
      ))}
      <Errore>{errore}</Errore>
      <div className="azioni"><button className="bottone" onClick={() => salva(true)}>Pubblica</button><button className="bottone secondo" onClick={() => salva(false)}>Salva bozza</button></div>
      <p className="muto">Pubblicando, la squadra riceve una comunicazione importante.</p>
    </section>
  )
}

export function Consiglio() {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio(), attuale = v.convocazione?.portiereConsigliato
  const annullata = v.sedute.find(x => x.id === v.convocazione?.partitaId)?.annullata
  const [scelto, setScelto] = useState(attuale), [errore, setErrore] = useState<string>()
  const invia = () => {
    if (!scelto) return setErrore('Scegli un portiere')
    const esito = esegui(s => consigliaPortiere(s, v.io.id, scelto))
    if (!esito.ok) return setErrore(esito.errore)
    setErrore(undefined); avvisa('Consiglio inviato all’allenatore')
  }
  if (annullata) return null
  return (
    <section className="carta">
      <h2>Chi consigli per domenica?</h2>
      {attuale && <p>Hai consigliato {nomeIntero(v, attuale)}.</p>}
      <Scelte legenda="Portiere" legendaNascosta valore={scelto} onScegli={setScelto} opzioni={v.persone.filter(p => p.reparto === 'portieri').map(p => [p.id, nomeIntero(v, p.id)] as const)} />
      <Errore>{errore}</Errore>
      <div className="azioni"><button className="bottone secondo" onClick={invia}>Invia il consiglio</button></div>
    </section>
  )
}
