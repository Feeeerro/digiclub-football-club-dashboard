import { useState, type FormEvent } from 'react'
import { compilaQuestionario } from '../dominio/allenamenti'
import { segnalaFastidio } from '../dominio/medica'
import type { DatiFastidio, Seduta } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { Campo, Errore, Scelte } from './Campi'
import { maiuscola } from './formato'
import { useMessaggio } from './Messaggio'

const ZONE = ['testa', 'collo', 'spalla', 'schiena', 'inguine', 'anca', 'coscia', 'ginocchio', 'polpaccio', 'caviglia', 'piede', 'altro']
const VUOTO: DatiFastidio = { zona: '', lato: 'destro', intensita: 'media', nota: '' }
const DOVE = 'Indica dove senti fastidio'

function CampiFastidio({ valore, onCambia, errore }: { valore: DatiFastidio; onCambia: (v: DatiFastidio) => void; errore?: string }) {
  const metti = (x: Partial<DatiFastidio>) => onCambia({ ...valore, ...x })
  return (
    <>
      <Campo etichetta="Dove" errore={errore}><select value={valore.zona} onChange={e => metti({ zona: e.target.value })}><option value="">Scegli…</option>{ZONE.map(z => <option key={z} value={z}>{maiuscola(z)}</option>)}</select></Campo>
      <Scelte legenda="Da che lato" valore={valore.lato} onScegli={lato => metti({ lato })} opzioni={[['destro', 'Destro'], ['sinistro', 'Sinistro'], ['centrale', 'Centrale']] as const} />
      <Scelte legenda="Quanto è forte" valore={valore.intensita} onScegli={intensita => metti({ intensita })} opzioni={[['lieve', 'Lieve'], ['media', 'Media'], ['forte', 'Forte']] as const} />
      <Campo etichetta="Vuoi aggiungere altro?" aiuto="Facoltativo. Lo legge solo il fisioterapista."><input value={valore.nota} onChange={e => metti({ nota: e.target.value })} /></Campo>
    </>
  )
}

export function Questionario({ seduta }: { seduta: Seduta }) {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [fatica, setFatica] = useState<number>(), [sente, setSente] = useState<'no' | 'si'>(), [f, setF] = useState(VUOTO), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    if (!fatica || !sente) return setErrore('Scegli un valore da 1 a 10 e indica se hai sentito fastidio')
    const esito = esegui(s => compilaQuestionario(s, v.io.id, { sedutaId: seduta.id, fatica, fastidio: sente === 'si' ? f : undefined }))
    if (!esito.ok) return setErrore(esito.errore)
    avvisa(sente === 'si' ? 'Grazie, abbiamo avvisato il fisioterapista' : 'Grazie, risposta registrata')
  }
  return (
    <form className="carta modulo" onSubmit={invia} noValidate data-guida="questionario">
      <div><h2>Com’è andato l’allenamento?</h2><p className="muto">{seduta.titolo}</p></div>
      <div>
        <Scelte legenda="Quanto è stato faticoso" dieci valore={fatica} onScegli={setFatica} opzioni={Array.from({ length: 10 }, (_, i) => [i + 1, String(i + 1)] as const)} />
        <p className="estremi" aria-hidden><span>leggero</span><span>massimo</span></p>
      </div>
      <Scelte legenda="Hai sentito qualche fastidio?" valore={sente} onScegli={setSente} opzioni={[['no', 'No'], ['si', 'Sì']] as const} />
      {sente === 'si' && <CampiFastidio valore={f} onCambia={setF} errore={errore === DOVE ? errore : undefined} />}
      {errore !== DOVE && <Errore>{errore}</Errore>}
      <div className="azioni"><button className="bottone">Invia</button></div>
    </form>
  )
}

export function ModuloFastidio() {
  const v = useVista(), { esegui } = useApp(), avvisa = useMessaggio()
  const [f, setF] = useState(VUOTO), [errore, setErrore] = useState<string>()
  const invia = (e: FormEvent) => {
    e.preventDefault()
    const esito = esegui(s => segnalaFastidio(s, v.io.id, f))
    if (!esito.ok) return setErrore(esito.errore)
    setF(VUOTO); setErrore(undefined); avvisa('Grazie, abbiamo avvisato il fisioterapista')
  }
  return (
    <form className="modulo" onSubmit={invia} noValidate>
      <CampiFastidio valore={f} onCambia={setF} errore={errore} />
      <div className="azioni"><button className="bottone">Invia segnalazione</button></div>
    </form>
  )
}
