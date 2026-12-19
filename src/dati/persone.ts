import type { AreaId, Persona, Reparto, RuoloId } from '../dominio/tipi'

const staff = (nome: string, cognome: string, ruolo: RuoloId, area: AreaId): Persona => ({ id: cognome.toLowerCase(), nome, cognome, ruolo, area })
const rosa = (reparto: Reparto, elenco: [number, string, string][]): Persona[] =>
  elenco.map(([numero, nome, cognome]) => ({ id: cognome.toLowerCase(), nome, cognome, numero, reparto, ruolo: numero === 4 ? 'capitano' : 'giocatore', area: 'spogliatoio' }))

export const PERSONE: Persona[] = [
  staff('Paolo', 'Marchetti', 'ds', 'dirigenza'),
  staff('Elena', 'Riva', 'tm', 'dirigenza'),
  staff('Stefano', 'Galli', 'allenatore', 'tecnica'),
  staff('Marco', 'Testa', 'vice', 'tecnica'),
  staff('Dario', 'Poli', 'all-portieri', 'tecnica'),
  staff('Giulia', 'Serra', 'preparatore', 'tecnica'),
  staff('Andrea', 'Motta', 'analyst', 'tecnica'),
  staff('Chiara', 'Longo', 'fisio', 'medica'),
  ...rosa('portieri', [[1, 'Tommaso', 'Bassi'], [12, 'Pietro', 'Orlandi'], [22, 'Nicolò', 'Carli']]),
  ...rosa('difensori', [[2, 'Davide', 'Ferrante'], [3, 'Simone', 'Morelli'], [5, 'Riccardo', 'Vitale'], [6, 'Giacomo', 'Neri'],
    [13, 'Mattia', 'Pagani'], [14, 'Filippo', 'Rinaldi'], [15, 'Alberto', 'Costa'], [23, 'Samuele', 'Guerra']]),
  ...rosa('centrocampisti', [[4, 'Matteo', 'Leone'], [8, 'Luca', 'Sartori'], [10, 'Diego', 'Valenti'], [16, 'Edoardo', 'Monti'],
    [18, 'Enrico', 'Silvestri'], [19, 'Cesare', 'Fabbri'], [20, 'Michele', 'Donati'], [21, 'Jacopo', 'Greco']]),
  ...rosa('attaccanti', [[7, 'Kevin', 'Barone'], [9, 'Gabriele', 'Martini'], [11, 'Omar', 'Grandi'], [17, 'Christian', 'Villa'], [24, 'Nico', 'Colombo']]),
]
