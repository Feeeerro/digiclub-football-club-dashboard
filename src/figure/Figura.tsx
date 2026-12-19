import { useEffect, useState } from 'react'
import { Pause, Play } from '../ui/icone'
import { articolazione, intermedia, LUNGHEZZE, POSE, spalla, tra2, type Movimento, type P2 } from './pose'

const Tratto = ({ p, w, c }: { p: P2[]; w: number; c: string }) => <polyline points={p.map(q => q.map(n => n.toFixed(1)).join()).join(' ')} strokeWidth={w} className={c} />
const Disco = ({ p, r }: { p: P2; r: number }) => <><circle cx={p[0]} cy={p[1]} r={r} className="attrezzo" /><circle cx={p[0]} cy={p[1]} r={r / 5} className="perno" /></>

function Atleta({ m, t, ombra }: { m: Movimento; t: number; ombra?: boolean }) {
  const p = intermedia(m, t), s = spalla(p), { gamba, braccio } = LUNGHEZZE, r = p.busto * Math.PI / 180
  const g = articolazione(p.anca, p.piede, gamba, 1), g2 = articolazione(p.anca, p.piede2, gamba, 1), e = articolazione(s, p.mano, braccio, m.gomito ?? 1)
  const testa: P2 = [s[0] + 23 * Math.cos(r) + (m.sdraiato ? 0 : 3), s[1] - 23 * Math.sin(r)]
  return (
    <g className={ombra ? 'atleta ombra' : 'atleta'}>
      {m.attrezzo === 'bilanciere-spalle' && <Disco p={[s[0] - 7, s[1] - 4]} r={21} />}
      <Tratto p={[p.anca, g2, p.piede2]} w={12} c="lontana" /><Tratto p={[p.piede2, p.punta2]} w={9} c="scarpa" /><Tratto p={[p.anca, tra2(p.anca, g2, 0.5)]} w={16} c="calzone2" />
      <Tratto p={[p.anca, g, p.piede]} w={13} c="pelle" /><Tratto p={[p.piede, p.punta]} w={9} c="scarpa" />
      <Tratto p={[s, p.anca]} w={24} c="maglietta" /><Tratto p={[p.anca, tra2(p.anca, g, 0.5)]} w={18} c="calzone" />
      <circle cx={testa[0]} cy={testa[1]} r="11.5" className="testa-f" />
      {m.attrezzo === 'bilanciere-mani' && <Disco p={p.mano} r={19} />}
      {m.attrezzo === 'manubri' && <><rect x={p.mano[0] - 13} y={p.mano[1] - 3} width="26" height="6" className="perno" /><rect x={p.mano[0] - 15} y={p.mano[1] - 7} width="8" height="14" rx="2" className="attrezzo" /><rect x={p.mano[0] + 7} y={p.mano[1] - 7} width="8" height="14" rx="2" className="attrezzo" /></>}
      <Tratto p={[s, e, p.mano]} w={10} c="pelle" /><Tratto p={[s, tra2(s, e, 0.5)]} w={13} c="maglietta" />
    </g>
  )
}

const Scena = ({ m }: { m: Movimento }) => (
  <g className="scena-f">
    {m.scena?.includes('panca') && <path d="M28 153H72M36 153V196M64 153V196" />}
    {m.scena?.includes('gradino') && <path d="M126 196V167H182V196" />}
    {m.scena?.includes('muro') && <path d="M167 20V196" />}
    <path d="M12 198H228" />
  </g>
)

/** Figura animata di un esercizio. Se non c'è un disegno non mostra nulla: la scheda è completa lo stesso. */
export function Figura({ esercizioId, nome }: { esercizioId: string; nome: string }) {
  const m = POSE[esercizioId]
  const [attiva, setAttiva] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), [t, setT] = useState(0)
  useEffect(() => {
    if (!m || !attiva) return
    let id = 0, inizio: number | undefined
    const passo = (ora: number) => { inizio ??= ora; setT((1 - Math.cos((ora - inizio) / 620)) / 2); id = requestAnimationFrame(passo) }
    id = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(id)
  }, [m, attiva])
  if (!m) return null
  return (
    <figure className="figura">
      <svg viewBox="0 -24 240 228" role="img" aria-label={`${nome}: posizione iniziale e finale`}>
        <Scena m={m} />
        {attiva ? <Atleta m={m} t={t} /> : <><Atleta m={m} t={0} ombra /><Atleta m={m} t={1} /></>}
      </svg>
      <button type="button" className="bottone secondo" onClick={() => setAttiva(!attiva)}>{attiva ? <><Pause size={20} aria-hidden />Ferma il movimento</> : <><Play size={20} aria-hidden />Mostra il movimento</>}</button>
    </figure>
  )
}
