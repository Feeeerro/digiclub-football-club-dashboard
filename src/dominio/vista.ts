import { partecipa, questionarioDaFare } from './allenamenti'
import { membri } from './gruppi'
import { giocatoriVisibili, persona } from './permessi'
import type { Analisi, Comunicazione, Convocazione, Gps, Messaggio, NotaMedica, Notifica, Persona, Questionario, Scheda, Seduta, Segnalazione, StatoApp, StatoFisico, TestAtletico, Visita } from './tipi'

/** Tutto e solo ciò che una persona può vedere. Le pagine leggono questo, mai StatoApp. */
export interface Vista {
  io: Persona; ora: string; persone: Persona[]; comunicazioni: Comunicazione[]; messaggi: Messaggio[]; sedute: Seduta[]
  questionari: Questionario[]; segnalazioni: Segnalazione[]; statiFisici: StatoFisico[]; visite: Visita[]; noteMediche: NotaMedica[]
  convocazione?: Convocazione; gps: Gps[]; test: TestAtletico[]; schede: Scheda[]; analisi: Analisi[]; notifiche: Notifica[]
  questionarioDaFare?: Seduta
}

function comunicazionePer(c: Comunicazione, perId: string): Comunicazione | undefined {
  if (c.mittenteId === perId) return c
  if (c.copiaA.includes(perId)) return { ...c, risposte: [] }
  if (!c.destinatari.includes(perId)) return undefined
  return { ...c, letture: c.letture[perId] ? { [perId]: c.letture[perId] } : {}, risposte: c.risposte.filter(r => r.filoDi === perId) }
}

function schedaPer(x: Scheda, visibili: string[]): Scheda | undefined {
  const assegnataA = x.assegnataA.filter(id => visibili.includes(id))
  if (!assegnataA.length) return undefined
  return { ...x, assegnataA, fatti: Object.fromEntries(Object.entries(x.fatti).filter(([id]) => visibili.includes(id))) }
}

export function vistaPer(s: StatoApp, perId: string): Vista {
  const io = persona(s, perId)
  const giocatore = io.area === 'spogliatoio', tecnico = io.area === 'tecnica', fisio = io.ruolo === 'fisio'
  const visibili = giocatoriVisibili(s, perId)
  const mio = (x: { giocatoreId: string }) => x.giocatoreId === perId
  const visibile = (x: { giocatoreId: string }) => visibili.includes(x.giocatoreId)

  return {
    io, ora: s.ora, persone: s.persone,
    comunicazioni: s.comunicazioni.flatMap(c => comunicazionePer(c, perId) ?? []),
    messaggi: s.messaggi.filter(m => m.area === io.area),
    sedute: giocatore ? s.sedute.filter(x => partecipa(io, x)).map(x => io.reparto === 'portieri' ? x : { ...x, programmaPortieri: [] }) : s.sedute,
    questionari: s.questionari.filter(visibile),
    gps: s.gps.filter(visibile),
    test: s.test.filter(visibile),
    statiFisici: giocatore ? s.statiFisici.filter(mio) : s.statiFisici,
    segnalazioni: fisio ? s.segnalazioni : s.segnalazioni.filter(mio),
    visite: fisio ? s.visite : tecnico ? s.visite.map(({ id, giocatoreId, quando }) => ({ id, giocatoreId, quando })) : s.visite.filter(mio),
    noteMediche: fisio ? s.noteMediche : s.noteMediche.filter(n => mio(n) && n.tipo === 'terapia'),
    convocazione: convocazionePer(s.convocazione, tecnico),
    schede: giocatore || tecnico ? s.schede.flatMap(x => schedaPer(x, visibili) ?? []) : [],
    analisi: s.analisi.filter(a => tecnico || membri(s.persone, a.condivisaCon).includes(perId)),
    notifiche: s.notifiche.filter(n => n.perId === perId),
    questionarioDaFare: questionarioDaFare(s, perId),
  }
}

function convocazionePer(c: Convocazione, tecnico: boolean): Convocazione | undefined {
  if (tecnico) return c
  return c.pubblicata ? { partitaId: c.partitaId, convocati: c.convocati, pubblicata: c.pubblicata } : undefined
}
