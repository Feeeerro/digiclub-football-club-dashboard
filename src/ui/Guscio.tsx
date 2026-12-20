import { ArrowCounterClockwise, CaretDown, Info, List, SignOut, X } from './icone'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { iniziali } from '../club/club'
import { useClub } from '../club/ClubProvider'
import { Personalizza } from '../club/Personalizza'
import { daLeggere } from '../dominio/comunicazioni'
import type { Persona, RuoloId } from '../dominio/tipi'
import { useApp, useVista } from '../stato/AppProvider'
import { BarraPercorso } from '../percorsi/BarraPercorso'
import { Campana } from './Campana'
import { Finestra } from './Finestra'
import { NOME_RUOLO } from './formato'
import { menuPer } from './menu'
import { useMessaggio } from './Messaggio'

export const Stemma = () => {
  const sigla = iniziali(useClub().nome)
  return <svg className="stemma" viewBox="0 0 36 42" aria-hidden><path d="M2 3h32v20c0 9-8 14-16 18C10 37 2 32 2 23z" fill="var(--club)" stroke="#fff" strokeWidth="2" /><text x="18" y="26" textAnchor="middle" fontSize={sigla.length > 1 ? 14 : 18} fontWeight="800" fill="#fff">{sigla}</text></svg>
}

const Club = () => <Link to="/oggi" className="club"><Stemma /><span>{useClub().nome}</span></Link>

const GRUPPI: [string, RuoloId[]][] = [
  ['Dirigenza', ['ds', 'tm']], ['Area tecnica', ['allenatore', 'vice', 'all-portieri', 'preparatore', 'analyst']], ['Area medica', ['fisio']], ['Spogliatoio', ['giocatore']],
]
export const GIOCATORE_BASE = 'arrigoni'
export const personaDelRuolo = (profili: Persona[], r: RuoloId) => r === 'giocatore' ? GIOCATORE_BASE : profili.find(p => p.ruolo === r)!.id

function CambioRuolo() {
  const { profili, cambiaPersona } = useApp(), { io } = useVista(), vai = useNavigate()
  const passa = (id: string) => { cambiaPersona(id); vai('/oggi'); window.scrollTo(0, 0) }
  return (
    <div className="ruolo">
      <label>Stai guardando come
        <select value={io.ruolo} onChange={e => passa(personaDelRuolo(profili, e.target.value as RuoloId))}>
          {GRUPPI.map(([area, ruoli]) => <optgroup key={area} label={area}>{ruoli.map(r => <option key={r} value={r}>{NOME_RUOLO[r]}</option>)}</optgroup>)}
        </select>
      </label>
      {io.ruolo === 'giocatore' && (
        <label>Giocatore
          <select value={io.id} onChange={e => passa(e.target.value)}>
            {profili.filter(p => p.ruolo === 'giocatore').map(p => <option key={p.id} value={p.id}>{p.numero} {p.nome} {p.cognome}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}

function Menu({ onVai }: { onVai?: () => void }) {
  const v = useVista(), { azzera, impostaSessione } = useApp(), vai = useNavigate(), avvisa = useMessaggio(), { pathname } = useLocation()
  const [chiedi, setChiedi] = useState(false)
  const nuove = daLeggere(v).length
  const voce = (percorso: string, testo: ReactNode, classe?: string) => <NavLink key={percorso} to={percorso} end={percorso !== '/comunicazioni' && percorso !== '/allenamenti'} className={classe} onClick={onVai}>{testo}</NavLink>
  return (
    <>
      <nav className="menu" aria-label="Menu">
        {menuPer(v.io.ruolo).map(({ percorso, etichetta, icona: Icona, figli }) => figli
          ? <details key={percorso + pathname.startsWith(percorso)} open={figli.some(f => pathname.startsWith(f.percorso))}>
              <summary><Icona size={22} aria-hidden />{etichetta}<CaretDown size={16} aria-hidden /></summary>
              {figli.map(f => voce(f.percorso, f.etichetta, 'figlio'))}
            </details>
          : voce(percorso, <><Icona size={22} aria-hidden />{etichetta}{percorso === '/comunicazioni' && nuove > 0 && <span className="conta">{nuove}<span className="solo-lettore"> da leggere</span></span>}</>))}
      </nav>
      <div className="piede">
        <Personalizza />
        <button onClick={() => setChiedi(true)}><ArrowCounterClockwise size={22} aria-hidden />Riporta tutto all’inizio</button>
        <button onClick={() => { onVai?.(); vai('/crediti') }}><Info size={22} aria-hidden />Crediti</button>
        <button onClick={() => { onVai?.(); impostaSessione(x => ({ stato: x.stato })); vai('/') }}><SignOut size={22} aria-hidden />Esci</button>
      </div>
      <Finestra aperta={chiedi} onChiudi={() => setChiedi(false)} titolo="Riporta tutto all’inizio">
        <div className="modulo">
          <h2>Riportare tutto all’inizio?</h2>
          <p>Le comunicazioni, le segnalazioni e le altre modifiche fatte in questa demo andranno perse.</p>
          <div className="azioni">
            <button className="bottone pericolo" onClick={() => { azzera(); setChiedi(false); onVai?.(); vai('/oggi'); avvisa('La demo è tornata ai dati iniziali') }}>Sì, ricomincia</button>
            <button className="bottone secondo" onClick={() => setChiedi(false)}>Annulla</button>
          </div>
        </div>
      </Finestra>
    </>
  )
}

export function Guscio({ children }: { children: ReactNode }) {
  const v = useVista(), { avviso, chiudiAvviso, sessione } = useApp(), { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const contenuto = useRef<HTMLElement>(null), prima = useRef(pathname)
  // Cambiando pagina chi usa la tastiera o uno screen reader riparte dall'inizio del contenuto.
  useEffect(() => {
    if (prima.current === pathname) return
    prima.current = pathname
    window.scrollTo(0, 0)
    contenuto.current?.focus({ preventScroll: true })
  }, [pathname])
  const basso = menuPer(v.io.ruolo).filter(x => x.inBasso), nuove = daLeggere(v).length

  return (
    <div className={sessione.percorso ? 'guscio in-percorso' : 'guscio'}>
      <aside className="lato su-club"><div><Club /><Menu /></div></aside>
      <header className="testata su-club"><Club /><div className="solo-pc" style={{ flex: 1 }}><CambioRuolo /></div><Campana /></header>
      <div>
        <div className="solo-telefono"><CambioRuolo /></div>
        <main className="contenuto" ref={contenuto} tabIndex={-1}>
          {avviso && <div className="avviso" role="status"><Info size={22} aria-hidden /><span>{avviso}</span><button className="icona" aria-label="Chiudi avviso" onClick={chiudiAvviso}><X size={20} /></button></div>}
          {children}
        </main>
      </div>
      <nav className="barra-basso" aria-label="Menu rapido">
        {basso.map(({ percorso, etichetta, icona: Icona }) => (
          <NavLink key={percorso} to={percorso}><Icona size={24} aria-hidden />{percorso === '/comunicazioni' ? 'Messaggi' : etichetta}
            {percorso === '/comunicazioni' && nuove > 0 && <span className="conta">{nuove}<span className="solo-lettore"> da leggere</span></span>}</NavLink>
        ))}
        <button onClick={() => setMenu(true)} aria-haspopup="dialog"><List size={24} aria-hidden />Menu</button>
      </nav>
      <Finestra aperta={menu} onChiudi={() => setMenu(false)} classe="cassetto su-club" titolo="Menu completo">
        <div className="testa"><Club /><button className="icona" aria-label="Chiudi il menu" onClick={() => setMenu(false)}><X size={24} /></button></div>
        <Menu onVai={() => setMenu(false)} />
      </Finestra>
      <BarraPercorso />
    </div>
  )
}
export { GRUPPI as RUOLI_PER_AREA }
