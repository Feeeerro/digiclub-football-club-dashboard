import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { CLUB_BASE, coloreLeggibile, leggiClub, linkClub, type Club } from './club'

const Contesto = createContext<{ club: Club; cambia: (c: Club) => void }>({ club: CLUB_BASE, cambia: () => {} })
export const useClub = () => useContext(Contesto).club
export const useCambiaClub = () => useContext(Contesto).cambia

/** Nome e colore arrivano dall'indirizzo, così basta inviare un link per mostrare la demo già personalizzata. */
export function ClubProvider({ children }: { children: ReactNode }) {
  const [club, setClub] = useState(() => leggiClub(window.location.search))
  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--club', club.colore)
    document.title = `${club.nome}, demo`
  }, [club])
  const cambia = (c: Club) => {
    const nuovo = { nome: c.nome.trim().slice(0, 40) || CLUB_BASE.nome, colore: coloreLeggibile(c.colore) }
    setClub(nuovo)
    const url = new URL(linkClub(window.location.href, nuovo))
    window.history.replaceState(window.history.state, '', url.pathname + url.search + window.location.hash)
  }
  return <Contesto.Provider value={{ club, cambia }}>{children}</Contesto.Provider>
}
