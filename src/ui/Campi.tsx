import { WarningCircle } from './icone'
import { cloneElement, useId, type ReactElement, type ReactNode } from 'react'

export const Errore = ({ id, children }: { id?: string; children?: ReactNode }) => children ? <p className="errore" id={id} role="alert"><WarningCircle size={20} aria-hidden />{children}</p> : null

/** Etichetta, aiuto ed errore collegati al controllo che contiene. */
export function Campo({ etichetta, aiuto, errore, children }: { etichetta: string; aiuto?: string; errore?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{etichetta}</label>
      {aiuto && <span className="aiuto" id={id + 'a'}>{aiuto}</span>}
      {cloneElement(children, { id, 'aria-invalid': errore ? true : undefined, 'aria-describedby': [aiuto && id + 'a', errore && id + 'e'].filter(Boolean).join(' ') || undefined })}
      <Errore id={id + 'e'}>{errore}</Errore>
    </div>
  )
}

export function Scelte<T extends string | number>({ legenda, valore, opzioni, onScegli, dieci, guida, legendaNascosta }: { legenda: string; legendaNascosta?: boolean; valore?: T; opzioni: readonly (readonly [T, string])[]; onScegli: (v: T) => void; dieci?: boolean; guida?: string }) {
  const nome = useId()
  return (
    <fieldset className="campo" data-guida={guida}>
      <legend className={legendaNascosta ? 'solo-lettore' : undefined}>{legenda}</legend>
      <div className={dieci ? 'scelte dieci' : 'scelte'}>
        {opzioni.map(([v, testo]) => <label key={v}><input type="radio" name={nome} checked={valore === v} onChange={() => onScegli(v)} />{testo}</label>)}
      </div>
    </fieldset>
  )
}
