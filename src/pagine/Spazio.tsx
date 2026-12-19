import { useState, type FormEvent } from 'react'
import { scriviMessaggio } from '../dominio/comunicazioni'
import type { Messaggio } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo } from '../ui/Campi'
import { quando } from '../ui/formato'
import { LockSimple } from '../ui/icone'
import { NOME_SPAZIO } from '../ui/menu'
import { nomeIntero } from '../ui/persone'

const CHI = { dirigenza: 'Direttore sportivo e Team manager', tecnica: 'lo staff tecnico', medica: 'l’area medica', spogliatoio: 'i giocatori' }

export function Spazio() {
  const v = useVista(), area = v.io.area
  const primi = v.messaggi.filter(m => !m.rispostaA).sort((a, b) => b.inviata.localeCompare(a.inviata))
  return (
    <>
      <div><h1>{NOME_SPAZIO[area]}</h1><p className="muto azioni"><LockSimple size={18} aria-hidden />{area === 'medica' ? 'Privato: i tuoi appunti di lavoro, li legge solo l’area medica.' : `Privato: qui leggono solo ${CHI[area]}.`}</p></div>
      <section className="carta"><Scrivi etichetta="Nuovo messaggio" bottone="Pubblica" /></section>
      {primi.map(m => <Conversazione key={m.id} m={m} risposte={v.messaggi.filter(r => r.rispostaA === m.id)} />)}
    </>
  )
}

function Conversazione({ m, risposte }: { m: Messaggio; risposte: Messaggio[] }) {
  const v = useVista(), [aperta, setAperta] = useState(false)
  const riga = (x: Messaggio) => <><p className="chi"><b>{nomeIntero(v, x.autoreId)}</b> <span className="muto">{quando(x.inviata, v.ora)}</span></p><p className="testo">{x.testo}</p></>
  return (
    <article className="carta">
      <div>{riga(m)}</div>
      {risposte.map(r => <div key={r.id} className="scambio">{riga(r)}</div>)}
      {aperta ? <Scrivi etichetta="Risposta" bottone="Invia risposta" rispostaA={m.id} onFatto={() => setAperta(false)} /> : <div className="azioni"><button className="bottone secondo" onClick={() => setAperta(true)}>Rispondi</button></div>}
    </article>
  )
}

function Scrivi({ etichetta, bottone, rispostaA, onFatto }: { etichetta: string; bottone: string; rispostaA?: string; onFatto?: () => void }) {
  const v = useVista(), { esegui } = useApp()
  const [testo, setTesto] = useState(''), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => scriviMessaggio(s, v.io.id, testo, rispostaA))
    if (!esito.ok) return setErrore(esito.errore)
    setTesto(''); setErrore(undefined); onFatto?.()
  }
  return (
    <form className="modulo" onSubmit={invia} noValidate>
      <Campo etichetta={etichetta} errore={errore}><textarea style={{ minHeight: 70 }} value={testo} onChange={e => setTesto(e.target.value)} /></Campo>
      <div className="azioni"><button className="bottone">{bottone}</button></div>
    </form>
  )
}
