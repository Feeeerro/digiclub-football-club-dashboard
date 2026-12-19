import { useState } from 'react'
import { numero } from './formato'

export interface Punto { etichetta: string; valore: number }
interface Dati { titolo: string; unita: string; punti: Punto[]; decimali?: number; tipo?: 'barre' | 'linea'; /** Le barre partono sempre da zero. */ guida?: string }

/** Una sola serie, nel colore del club. I valori si leggono anche in tabella. */
export function Grafico({ titolo, unita, punti, decimali = 0, tipo = 'barre' }: Dati) {
  const [scelto, setScelto] = useState<number>()
  if (!punti.length) return <p className="vuoto">Non ci sono ancora dati.</p>
  const f = (n: number) => numero(n, decimali), valori = punti.map(p => p.valore), max = Math.max(...valori), pochi = punti.length <= 7
  const attivo = scelto === undefined ? undefined : punti[scelto]
  return (
    <figure className="grafico">
      <figcaption><b>{titolo}</b> <span className="muto">{unita}</span></figcaption>
      <p className="lettura" aria-hidden>{attivo ? <><b>{f(attivo.valore)}</b> {attivo.etichetta}</> : !pochi && <span className="muto">Tocca il grafico per leggere i valori</span>}</p>
      <div aria-hidden onPointerLeave={() => setScelto(undefined)}>
        {tipo === 'barre'
          ? <div className="barre" style={{ gridTemplateColumns: `repeat(${punti.length}, minmax(0, 1fr))` }}>{punti.map((p, i) => (
              <div key={i} className={scelto === i ? 'attiva' : undefined} onPointerEnter={() => setScelto(i)} onPointerDown={() => setScelto(i)}>
                {pochi && <b>{f(p.valore)}</b>}<i style={{ height: max ? `${p.valore / max * 96}px` : 0 }} />{pochi && <span>{p.etichetta}</span>}
              </div>
            ))}</div>
          : <Linea punti={punti} scelto={scelto} onScegli={setScelto} f={f} />}
        {!pochi && <p className="estremi"><span>{punti[0].etichetta}</span><span>{punti.at(-1)!.etichetta}</span></p>}
      </div>
      <details className="valori"><summary>Vedi i valori in tabella</summary>
        <table><thead><tr><th>Data</th><th>{unita}</th></tr></thead><tbody>{punti.map((p, i) => <tr key={i}><td>{p.etichetta}</td><td>{f(p.valore)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  )
}

function Linea({ punti, scelto, onScegli, f }: { punti: Punto[]; scelto?: number; onScegli: (i: number) => void; f: (n: number) => string }) {
  const L = 320, A = 120, valori = punti.map(p => p.valore), min = Math.min(...valori), max = Math.max(...valori), campo = max - min || 1
  const x = (i: number) => punti.length === 1 ? L / 2 : 24 + i * (L - 48) / (punti.length - 1), y = (n: number) => 96 - (n - min) / campo * 66
  const vicino = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * L
    onScegli(punti.reduce((m, _, i) => Math.abs(x(i) - px) < Math.abs(x(m) - px) ? i : m, 0))
  }
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="linea" onPointerMove={vicino} onPointerDown={vicino}>
      <path d="M8 112H312" className="asse" />
      {scelto !== undefined && <path d={`M${x(scelto)} 14V112`} className="asse" />}
      <polyline points={punti.map((p, i) => `${x(i)},${y(p.valore)}`).join(' ')} />
      {punti.map((p, i) => <g key={i}><circle cx={x(i)} cy={y(p.valore)} r={scelto === i ? 6 : 4.5} />{punti.length <= 5 && <text x={x(i)} y={y(p.valore) - 11}>{f(p.valore)}</text>}</g>)}
    </svg>
  )
}
