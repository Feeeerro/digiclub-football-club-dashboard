import { Bell } from './icone'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { segnaNotificheLette } from '../dominio/notifiche'
import { useApp, useVista } from '../stato/AppProvider'
import { quando } from './formato'

export function Campana() {
  const { esegui } = useApp(), v = useVista()
  const [aperta, setAperta] = useState(false)
  const box = useRef<HTMLDivElement>(null), bottone = useRef<HTMLButtonElement>(null)
  const nuove = v.notifiche.filter(n => !n.letta).length

  const chiudi = () => { setAperta(false); esegui(s => segnaNotificheLette(s, v.io.id)) }
  useEffect(() => {
    if (!aperta) return
    const fuori = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) chiudi() }
    document.addEventListener('pointerdown', fuori)
    return () => document.removeEventListener('pointerdown', fuori)
  })

  return (
    <div className="notifiche" ref={box} onKeyDown={e => { if (e.key === 'Escape' && aperta) { chiudi(); bottone.current?.focus() } }}>
      <button ref={bottone} className="icona" aria-expanded={aperta} aria-label={nuove ? `Notifiche, ${nuove} nuove` : 'Notifiche'} onClick={() => aperta ? chiudi() : setAperta(true)}>
        <Bell size={24} aria-hidden />{nuove > 0 && <span className="conta" aria-hidden>{nuove}</span>}
      </button>
      {aperta && (
        <div className="elenco">
          <h2>Notifiche</h2>
          {v.notifiche.length === 0 && <p className="vuoto" style={{ padding: 10 }}>Nessuna notifica per ora.</p>}
          <ul>{v.notifiche.slice(0, 20).map(n => (
            <li key={n.id}><Link to={n.link} onClick={chiudi}><span className={n.letta ? undefined : 'nuova'}>{n.testo}</span><br /><span className="muto">{quando(n.creata, v.ora)}</span></Link></li>
          ))}</ul>
        </div>
      )}
    </div>
  )
}
