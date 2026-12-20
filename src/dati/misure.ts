import type { Gps, Questionario, Seduta, TestAtletico } from '../dominio/tipi'
import { dopoMinuti, giornoSettimana, ORA_INIZIALE } from '../dominio/orologio'
import { generatore } from './casuale'
import { PERSONE } from './persone'
import { SEDUTE } from './sedute'

const OGGI = 'seduta-2026-12-17'
/** Il preparatore deve ancora caricare questi dati: nella demo si può provare a farlo. */
const SENZA_GPS = 'seduta-2026-12-16'
const giocatori = PERSONE.filter(p => p.area === 'spogliatoio')
const fermoDal: Record<string, string> = { formiconi: '2026-11-29', petrella: '2026-12-13' }
// fatica media e chilometri tipici per giorno della settimana (0 = domenica, partita)
const tipico: Record<number, [number, number]> = { 0: [7.8, 10.2], 2: [6.1, 6.9], 3: [7.4, 8.6], 4: [5.2, 7.6], 5: [4.8, 5.4], 6: [3.9, 3.8] }
const unDecimale = (n: number) => Math.round(n * 10) / 10

const presenti = (x: Seduta) => giocatori.filter(p =>
  (x.partecipanti === 'squadra' || p.reparto === 'portieri') && !(fermoDal[p.id] && x.inizio.slice(0, 10) >= fermoDal[p.id]))
const svolte = SEDUTE.filter(x => x.tipo !== 'impegno' && dopoMinuti(x.inizio, x.durataMin) <= ORA_INIZIALE)

function misure() {
  const r = generatore(17)
  const carattere = new Map(giocatori.map(p => [p.id, r() - 0.5]))
  const questionari: Questionario[] = [], gps: Gps[] = []
  for (const x of svolte) {
    const [fatica, km] = tipico[giornoSettimana(x.inizio)], fine = dopoMinuti(x.inizio, x.durataMin)
    for (const p of presenti(x)) {
      const c = carattere.get(p.id)!, portiere = p.reparto === 'portieri'
      // Assenza occasionale per chi è in rosa, mai oggi.
      if (r() < 0.04 && x.id !== OGGI) continue
      const distanzaKm = p.id === 'arrigoni' && x.id === OGGI ? 8.4 : unDecimale(km * (portiere ? 0.5 : 1) * (1 + c * 0.14 + (r() - 0.5) * 0.12))
      const dato = {
        giocatoreId: p.id, sedutaId: x.id, data: x.inizio.slice(0, 10), distanzaKm,
        altaVelocitaM: Math.round(distanzaKm * (portiere ? 18 : 78) * (0.85 + r() * 0.3)),
        scatti: Math.round(distanzaKm * (portiere ? 1 : 2.6) * (0.8 + r() * 0.4)),
        velocitaMax: unDecimale((portiere ? 26 : p.reparto === 'attaccanti' ? 31.5 : 30) + c * 2 + r() * 1.6),
      }
      if (x.partecipanti === 'squadra' && x.id !== SENZA_GPS) gps.push(dato)
      // Arrigoni e Mercuri devono ancora rispondere sull'allenamento di oggi.
      if (x.id === OGGI && ['arrigoni', 'mercuri'].includes(p.id)) continue
      questionari.push({
        id: `q-${x.id}-${p.id}`, sedutaId: x.id, giocatoreId: p.id,
        fatica: Math.max(1, Math.min(10, Math.round(fatica + c * 1.6 + (r() - 0.5) * 1.8))), compilato: dopoMinuti(fine, 5 + Math.floor(r() * 90)),
      })
    }
  }
  return { questionari, gps }
}

function testAtletici(): TestAtletico[] {
  const r = generatore(42)
  const date = ['2026-07-20', '2026-09-14', '2026-10-26', '2026-12-07']
  return giocatori.flatMap(p => {
    const salto = 37 + r() * 8, sprint = 4.12 + r() * 0.3, resistenza = 1750 + r() * 500
    return date.flatMap((data, i): TestAtletico[] => [
      { id: `t-salto-${p.id}-${i}`, giocatoreId: p.id, data, prova: 'salto', valore: unDecimale(salto + i * 0.8 + (r() - 0.5) * 1.6) },
      { id: `t-sprint30-${p.id}-${i}`, giocatoreId: p.id, data, prova: 'sprint30', valore: Math.round((sprint - i * 0.02 + (r() - 0.5) * 0.04) * 100) / 100 },
      { id: `t-resistenza-${p.id}-${i}`, giocatoreId: p.id, data, prova: 'resistenza', valore: Math.round((resistenza + i * 70 + (r() - 0.5) * 120) / 20) * 20 },
    ])
  })
}

export const { questionari: QUESTIONARI, gps: GPS } = misure()
export const TEST = testAtletici()
