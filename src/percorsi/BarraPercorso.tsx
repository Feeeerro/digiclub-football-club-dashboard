import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Finestra } from '../ui/Finestra'
import { ArrowRight, CheckCircle, X } from '../ui/icone'
import { useMessaggio } from '../ui/Messaggio'
import { PERCORSI, type PercorsoId } from './percorsi'
import { usePercorso } from './usePercorso'

export function Confronto({ id }: { id: PercorsoId }) {
  const p = PERCORSI[id]
  return <dl className="confronto"><div><dt>Con la chat</dt><dd>{p.chat}</dd></div><div className="qui"><dt>Qui</dt><dd>{p.qui}</dd></div></dl>
}

/** Mette in risalto l'elemento del passo e lo porta in vista senza coprirlo con la barra. */
function useRisalto(nomi: string[] | undefined, chiave: string) {
  const visto = useRef('')
  useEffect(() => {
    const el = nomi?.map(n => [...document.querySelectorAll<HTMLElement>(`main [data-guida="${n}"]`)].find(e => e.offsetParent)).find(Boolean)
    document.querySelectorAll('.guidato').forEach(e => { if (e !== el) e.classList.remove('guidato') })
    if (!el) return
    el.classList.add('guidato')
    const segno = `${chiave}|${el.dataset.guida}`
    if (visto.current === segno) return
    visto.current = segno
    requestAnimationFrame(() => el.scrollIntoView({
      block: el.offsetHeight > window.innerHeight * 0.5 ? 'start' : 'nearest',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    }))
  })
  useEffect(() => () => document.querySelectorAll('.guidato').forEach(e => e.classList.remove('guidato')), [])
}

export function BarraPercorso() {
  const g = usePercorso(), { pathname } = useLocation(), vai = useNavigate(), avvisa = useMessaggio()
  useRisalto(g.passo?.evidenzia, `${g.id}-${g.indice}-${pathname}`)
  if (!g.percorso || !g.id) return null
  const altro: PercorsoId = g.id === 'fastidio' ? 'messaggio' : 'fastidio'
  // Dentro una sezione si può approfondire (per esempio aprire la comunicazione): il passo resta valido.
  const lontano = !!g.passo && (g.fuori || !pathname.startsWith('/' + (g.meta ?? '').split(/[/?]/)[1]))

  return (
    <>
      {g.passo && (
        <section className="percorso" aria-label="Percorso guidato">
          <div className="testa"><span>Passo {g.indice + 1} di {g.percorso.passi.length}</span><button className="icona" aria-label="Esci dal percorso" onClick={g.esci}><X size={20} /></button></div>
          <div aria-live="polite"><h2>{g.passo.titolo}</h2><p>{g.passo.testo}</p></div>
          <div className="azioni">
            {lontano && <button className="bottone secondo" onClick={g.torna}>Torna al passo</button>}
            {!g.fatto && <button className="bottone secondo" onClick={() => { g.torna(); const e = g.falloPerMe(); if (!e.ok) avvisa(e.errore) }}>Fallo per me</button>}
            <button className="bottone avanti" disabled={!g.fatto} onClick={g.avanti}>Avanti<ArrowRight size={20} aria-hidden /></button>
          </div>
        </section>
      )}
      <Finestra aperta={g.finito} onChiudi={() => { if (g.finito) g.esci() }} titolo="Percorso completato">
        <div className="modulo">
          <h2><CheckCircle size={26} aria-hidden style={{ verticalAlign: '-5px' }} /> Che cosa è cambiato</h2>
          <Confronto id={g.id} />
          <div className="azioni">
            <button className="bottone" onClick={() => g.avvia(altro)}>{PERCORSI[altro].nome}</button>
            <button className="bottone secondo" onClick={() => { g.esci(); vai('/oggi') }}>Prova liberamente</button>
          </div>
        </div>
      </Finestra>
    </>
  )
}
