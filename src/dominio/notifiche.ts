import type { StatoApp } from './tipi'

/** Gli id nascono da un contatore nello stato: stessi passaggi, stesso risultato. */
export const nuovoId = (s: StatoApp, prefisso: string): [string, StatoApp] => [`${prefisso}-${s.contatore}`, { ...s, contatore: s.contatore + 1 }]

/** Il testo lo scrive chi chiama: mai dettagli medici. */
export function notifica(s: StatoApp, perIds: string[], testo: string, link: string): StatoApp {
  const nuove = perIds.map((perId, i) => ({ id: `n-${s.contatore + i}`, perId, testo, link, creata: s.ora, letta: false }))
  return { ...s, contatore: s.contatore + perIds.length, notifiche: [...nuove, ...s.notifiche] }
}

export function segnaNotificheLette(s: StatoApp, perId: string): StatoApp {
  if (!s.notifiche.some(n => n.perId === perId && !n.letta)) return s
  return { ...s, notifiche: s.notifiche.map(n => n.perId === perId ? { ...n, letta: true } : n) }
}
