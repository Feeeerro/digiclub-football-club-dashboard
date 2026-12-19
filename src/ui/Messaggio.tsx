import { CheckCircle } from './icone'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

const Contesto = createContext<(testo: string) => void>(() => {})
/** Conferma breve dopo un'azione, letta anche dagli screen reader. */
export const useMessaggio = () => useContext(Contesto)

export function MessaggioProvider({ children }: { children: ReactNode }) {
  const [m, setM] = useState<{ testo: string; n: number }>()
  const mostra = useCallback((testo: string) => setM(x => ({ testo, n: (x?.n ?? 0) + 1 })), [])
  useEffect(() => { if (!m) return; const t = setTimeout(() => setM(undefined), 4500); return () => clearTimeout(t) }, [m])
  return (
    <Contesto.Provider value={mostra}>
      {children}
      <div className="messaggio" role="status">{m && <><CheckCircle size={22} aria-hidden />{m.testo}</>}</div>
    </Contesto.Provider>
  )
}
