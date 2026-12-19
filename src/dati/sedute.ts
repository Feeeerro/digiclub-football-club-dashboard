import type { Seduta } from '../dominio/tipi'
import { dopoGiorni, giornoSettimana } from '../dominio/orologio'

const CAMPO = 'Campo principale'
const avversarie = ['Real Borgo', 'Virtus Pianalta', 'Atletico Fontana', 'Sporting Valdora', 'Polisportiva Roccaverde']

const allenamenti: Record<number, [string, number, string, string]> = {
  2: ['Forza e possesso palla', 90, CAMPO, 'Attivazione 15 minuti. Lavoro di forza in palestra 30 minuti. Possesso palla 6 contro 6 a tema.'],
  3: ['Lavoro atletico e partita', 90, CAMPO, 'Corsa intervallata 20 minuti. Situazioni di superiorità numerica. Partita finale 11 contro 11.'],
  4: ['Tattica di reparto', 90, 'Campo 2', 'Linea difensiva e uscite. Sviluppo sulle fasce. Conclusioni dal limite.'],
  5: ['Tattica e palle inattive', 60, CAMPO, 'Undici contro zero. Calci d’angolo e punizioni, a favore e contro.'],
  6: ['Rifinitura', 60, CAMPO, 'Torello e rapidità. Ripasso delle palle inattive. Rigori a fine seduta.'],
}

function calendario(): Seduta[] {
  const sedute: Seduta[] = []
  let partita = 0
  for (let g = '2026-11-20'; g <= '2026-12-20'; g = dopoGiorni(g, 1)) {
    const giorno = giornoSettimana(g), comune = { id: `seduta-${g}`, partecipanti: 'squadra' as const }
    if (giorno === 0) {
      const casa = partita % 2 === 0
      const avversaria = avversarie[partita++]
      sedute.push({ ...comune, tipo: 'partita', titolo: casa ? `In casa con ${avversaria}` : `In trasferta con ${avversaria}`, inizio: `${g}T14:30`, durataMin: 90,
        luogo: casa ? 'Stadio comunale' : `Campo di ${avversaria.split(' ').at(-1)}`, programma: 'Campionato.' })
    } else if (allenamenti[giorno]) {
      const [titolo, durataMin, luogo, programma] = allenamenti[giorno]
      sedute.push({ ...comune, tipo: 'allenamento', titolo, durataMin, luogo, programma, inizio: `${g}T10:00` })
    }
  }
  return sedute
}

const ALTRE: Seduta[] = [
  { id: 'portieri-2026-12-16', tipo: 'allenamento', titolo: 'Portieri: uscite alte', inizio: '2026-12-16T09:00', durataMin: 45, luogo: 'Campo 2', programma: 'Presa alta con disturbo. Uscite sui cross da entrambe le fasce.', partecipanti: 'portieri' },
  { id: 'portieri-2026-12-18', tipo: 'allenamento', titolo: 'Portieri: tiri da fuori', inizio: '2026-12-18T09:00', durataMin: 45, luogo: 'Campo 2', programma: 'Posizione e spinta. Respinte laterali. Rilancio con i piedi.', partecipanti: 'portieri' },
  { id: 'riunione-2026-12-19', tipo: 'impegno', titolo: 'Riunione prima della partita', inizio: '2026-12-19T11:30', durataMin: 30, luogo: 'Sala riunioni', programma: 'Organizzazione della domenica: orari, divise, ospiti.', partecipanti: 'squadra' },
]

export const SEDUTE: Seduta[] = [...calendario(), ...ALTRE].sort((a, b) => a.inizio.localeCompare(b.inizio))
