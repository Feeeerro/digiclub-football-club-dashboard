import type { Analisi } from '../dominio/tipi'

type Punto = Analisi['campo'][number]

/** Campo 100 per 68. Noi siamo cerchi pieni, gli avversari quadrati bianchi: si distinguono anche senza colore. */
export function CampoGioco({ punti, onTocca }: { punti: Punto[]; onTocca?: (x: number, y: number) => void }) {
  return (
    <svg className="campo-gioco" viewBox="-2 -2 104 72" role="img" aria-label={`Campo: ${punti.filter(p => p.nostra).length} nostri giocatori e ${punti.filter(p => !p.nostra).length} avversari`}
      onClick={onTocca && (e => { const r = e.currentTarget.getBoundingClientRect(); onTocca(Math.round((e.clientX - r.left) / r.width * 104 - 2), Math.round((e.clientY - r.top) / r.height * 72 - 2)) })}>
      <rect x="-2" y="-2" width="104" height="72" className="erba" />
      <g className="linee"><rect width="100" height="68" /><path d="M50 0V68M0 14H16V54H0M100 14H84V54H100M0 25H5.500V43H0M100 25H94.500V43H100" /><circle cx="50" cy="34" r="9" /></g>
      {punti.map((p, i) => p.nostra ? <circle key={i} cx={p.x} cy={p.y} r="2.300" className="nostro" /> : <rect key={i} x={p.x - 2} y={p.y - 2} width="4" height="4" className="loro" />)}
    </svg>
  )
}
export const Legenda = () => <p className="legenda muto"><span><i className="cerchio" aria-hidden />Noi</span><span><i className="quadrato" aria-hidden />Avversari</span></p>
