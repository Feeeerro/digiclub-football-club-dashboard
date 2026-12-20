import { Component, type ReactNode } from 'react'
import { archivioBrowser } from '../archivio/archivio'
import { AVVISO_DEMO } from '../ui/formato'

const ricomincia = () => { archivioBrowser().svuota(); location.hash = '/'; location.reload() }

/** Se una pagina si rompe, al posto dello schermo bianco resta un modo per ripartire. */
export class Protezione extends Component<{ children: ReactNode; riparti?: () => void }, { rotta: boolean }> {
  state = { rotta: false }
  static getDerivedStateFromError = () => ({ rotta: true })
  render() {
    if (!this.state.rotta) return this.props.children
    return (
      <>
        <p className="avviso-demo">{AVVISO_DEMO}</p>
        <main className="contenuto">
          <div className="carta modulo">
            <h1>Qualcosa si è bloccato</h1>
            <p>Puoi ripartire dai dati iniziali. Le modifiche fatte in questa demo andranno perse.</p>
            <div className="azioni"><button className="bottone" onClick={this.props.riparti ?? ricomincia}>Riporta tutto all’inizio</button></div>
          </div>
        </main>
      </>
    )
  }
}
