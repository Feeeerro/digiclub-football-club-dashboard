import type { AreaId, Persona, Reparto, RuoloId } from '../dominio/tipi'

/** L'id viene dal cognome: minuscole, spazi sostituiti da trattini (Di Teodoro → di-teodoro). */
const idDa = (cognome: string) => cognome.toLowerCase().replace(/\s+/g, '-')
const staff = (nome: string, cognome: string, ruolo: RuoloId, area: AreaId): Persona => ({ id: idDa(cognome), nome, cognome, ruolo, area })
const rosa = (reparto: Reparto, elenco: [number, string, string][]): Persona[] =>
  elenco.map(([numero, nome, cognome]) => ({ id: idDa(cognome), nome, cognome, numero, reparto, ruolo: 'giocatore', area: 'spogliatoio' }))

export const PERSONE: Persona[] = [
  staff('Francesco', 'De Nicola', 'ds', 'dirigenza'),
  staff('Luigi', 'De Luca', 'tm', 'dirigenza'),
  staff('Francesco', 'Mazzocchetti', 'allenatore', 'tecnica'),
  staff('Fabrizio', 'Clemente', 'vice', 'tecnica'),
  staff('Cristian', 'Di Quinzio', 'all-portieri', 'tecnica'),
  staff('Luca', 'Giovannone', 'preparatore', 'tecnica'),
  staff('Andrea', 'Montini', 'analyst', 'tecnica'),
  staff('Chiara', 'Longo', 'fisio', 'medica'),
  ...rosa('portieri', [[1, 'Simone', 'Mercorelli'], [12, 'Andrea', 'Conicella']]),
  ...rosa('difensori', [[2, 'Roberto', 'Taddei'], [3, 'Gianmaria', 'Palazzese'], [5, 'Giovanni', 'Formiconi'], [21, 'Lorenzo', 'Pulsoni'], [24, 'Roberto', 'Ferrari'],
    [33, 'Nicolai', 'Perpetuini'], [36, 'Daniele', 'Di Teodoro'], [72, 'Gabriele', 'Quacquarelli']]),
  ...rosa('centrocampisti', [[6, 'Andrea', 'Arrigoni'], [8, 'Flavio', 'Tataranni'], [9, 'Leonardo', 'Cardilli'], [10, 'Luca', 'Mercuri'],
    [16, 'Davide', 'Di Cairano'], [28, 'Filippo', 'Di Blasio'], [29, 'Manuel', 'Di Palma'], [30, 'Ettore', 'Di Sabatino'],
    [57, 'Riccardo', 'Petrella'], [87, 'Moustapha', 'Gueye']]),
  ...rosa('attaccanti', [[7, 'Pasquale', 'Iaccarino'], [17, 'Federico', 'Moretti'], [32, 'Saveriano', 'Infantino'], [90, 'Lorenzo', 'Melloni']]),
]
