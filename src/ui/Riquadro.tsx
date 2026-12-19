import { CaretDown, type Icon } from './icone'
import type { ReactNode } from 'react'

/** Contenuto compresso che si apre con un tocco. */
export function Riquadro({ titolo, riassunto, icona: Icona, aperto = false, children, guida }: { titolo: string; riassunto?: ReactNode; icona?: Icon; aperto?: boolean; children: ReactNode; guida?: string }) {
  return (
    <details className="riquadro" open={aperto} data-guida={guida}>
      <summary>{Icona && <Icona size={22} aria-hidden />}<h2>{titolo}</h2>{riassunto && <span className="muto">{riassunto}</span>}<CaretDown size={20} aria-hidden /></summary>
      <div className="dentro">{children}</div>
    </details>
  )
}
