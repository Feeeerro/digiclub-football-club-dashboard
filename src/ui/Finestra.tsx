import { useEffect, useRef, type ReactNode } from 'react'

/** Finestra nativa: gestisce da sola focus, tasto Esc e ritorno al pulsante che l'ha aperta. */
export function Finestra({ aperta, onChiudi, classe = 'finestra', titolo, children }: { aperta: boolean; onChiudi: () => void; classe?: string; titolo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (aperta && !d.open) d.showModal()
    if (!aperta && d.open) d.close()
  }, [aperta])
  return (
    <dialog ref={ref} className={classe} aria-label={titolo} onClose={onChiudi} onClick={e => { if (e.target === ref.current) onChiudi() }}>
      {aperta && children}
    </dialog>
  )
}
