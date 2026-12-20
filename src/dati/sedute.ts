import type { Seduta } from '../dominio/tipi'
import { dividiSquadre } from '../dominio/programma'
import { STATI_FISICI } from './medica'
import { PERSONE } from './persone'
import { dopoGiorni, giornoSettimana } from '../dominio/orologio'

const CAMPO = 'Campo principale'
const avversarie = ['Real Borgo', 'Virtus Pianalta', 'Atletico Fontana', 'Sporting Valdora', 'Polisportiva Roccaverde']

const liberi = PERSONE.filter(p => p.area === 'spogliatoio' && STATI_FISICI.find(f => f.giocatoreId === p.id)!.stato === 'disponibile')
const SQUADRE = dividiSquadre(liberi, 2)

type Voce = [attivita: string, durataMin: number, nota?: string, autoreId?: string]
const blocchi = (sedutaId: string, voci: Voce[], autore: string) => voci.map(([attivita, durataMin, nota = '', autoreId = autore], i) => ({ id: `${sedutaId}-${autore}-${i}`, attivita, durataMin, nota, autoreId, squadre: attivita === 'partitella' && sedutaId === 'seduta-2026-12-18' ? SQUADRE : [] }))

const allenamenti: Record<number, [string, number, string, Voce[]]> = {
  2: ['Forza e possesso palla', 90, CAMPO, [['riscaldamento', 15], ['lavoro-forza', 30, 'In palestra, a gruppi di otto.', 'giovannone'], ['possessi', 35, '6 contro 6 con due jolly.'], ['defaticamento', 10]]],
  3: ['Lavoro atletico e partita', 90, CAMPO, [['riscaldamento', 10], ['lavoro-atletico', 20, 'Corsa intervallata.', 'giovannone'], ['attacco', 20, 'Superiorità numerica sulle fasce.'], ['tutto-campo', 30], ['defaticamento', 10]]],
  4: ['Tattica di reparto', 90, 'Campo 2', [['riscaldamento-tecnico', 15], ['difesa', 25, 'Linea a quattro e uscite.'], ['attacco', 20, 'Sviluppo sulle fasce.'], ['cross', 20], ['defaticamento', 10]]],
  5: ['Tattica e palle inattive', 60, CAMPO, [['riscaldamento', 10], ['tattica', 15, 'Undici contro zero.'], ['palle-inattive', 15, 'Angoli e punizioni, a favore e contro.'], ['partitella', 15], ['defaticamento', 5]]],
  6: ['Rifinitura', 60, CAMPO, [['riscaldamento-tecnico', 15], ['possessi', 15], ['palle-inattive', 15, 'Ripasso, poi rigori.'], ['torneino', 15]]],
}
const PORTIERI: Voce[] = [['riscaldamento', 10], ['presa', 15, 'Presa alta con disturbo.'], ['tiri', 20, 'Dal limite, poi respinta laterale.']]
// Solo le sedute più vicine hanno un programma dedicato ai portieri.
const portieriDi = (id: string, g: string) => g >= '2026-12-15' && g <= '2026-12-18' ? blocchi(id, PORTIERI, 'di-quinzio') : []

function calendario(): Seduta[] {
  const sedute: Seduta[] = []
  let partita = 0
  for (let g = '2026-11-20'; g <= '2026-12-20'; g = dopoGiorni(g, 1)) {
    const giorno = giornoSettimana(g), comune = { id: `seduta-${g}`, partecipanti: 'squadra' as const, note: '', programma: [], programmaPortieri: [] }
    if (giorno === 0) {
      const casa = partita % 2 === 0
      const avversaria = avversarie[partita++]
      sedute.push({ ...comune, tipo: 'partita', titolo: casa ? `In casa con ${avversaria}` : `In trasferta con ${avversaria}`, inizio: `${g}T14:30`, durataMin: 90,
        luogo: casa ? 'Stadio comunale' : `Campo di ${avversaria.split(' ').at(-1)}`, note: 'Campionato.' })
    } else if (allenamenti[giorno]) {
      const [titolo, durataMin, luogo, programma] = allenamenti[giorno]
      sedute.push({ ...comune, tipo: 'allenamento', titolo, durataMin, luogo, programma: blocchi(comune.id, programma, 'mazzocchetti'), programmaPortieri: portieriDi(comune.id, g), inizio: `${g}T10:00` })
    }
  }
  return sedute
}

const ALTRE: Seduta[] = [
  { id: 'portieri-2026-12-16', tipo: 'allenamento', titolo: 'Portieri: uscite alte', inizio: '2026-12-16T09:00', durataMin: 45, luogo: 'Campo 2', note: '', programma: [], programmaPortieri: blocchi('portieri-2026-12-16', [['riscaldamento', 10], ['presa', 15, 'Presa alta con disturbo.'], ['uscite-alte', 20, 'Cross da entrambe le fasce.']], 'di-quinzio'), partecipanti: 'portieri' },
  { id: 'portieri-2026-12-18', tipo: 'allenamento', titolo: 'Portieri: tiri da fuori', inizio: '2026-12-18T09:00', durataMin: 45, luogo: 'Campo 2', note: '', programma: [], programmaPortieri: blocchi('portieri-2026-12-18', [['riscaldamento', 10], ['tiri', 20, 'Posizione e spinta, poi respinta laterale.'], ['piedi', 15]], 'di-quinzio'), partecipanti: 'portieri' },
  { id: 'riunione-2026-12-19', tipo: 'impegno', titolo: 'Riunione prima della partita', inizio: '2026-12-19T11:30', durataMin: 30, luogo: 'Sala riunioni', note: 'Organizzazione della domenica: orari, divise, ospiti.', programma: [], programmaPortieri: [], partecipanti: 'squadra' },
]

export const SEDUTE: Seduta[] = [...calendario(), ...ALTRE].sort((a, b) => a.inizio.localeCompare(b.inizio))
