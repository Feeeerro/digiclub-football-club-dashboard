// Estrae dal dataset solo i testi (licenza MIT), mai le immagini, che sono di Gym visual.
// Uso: node scripts/estrai-esercizi.mjs percorso/exercises.json 0043 1460 ...
import { readFileSync } from 'node:fs'

const [file, ...ids] = process.argv.slice(2)
const tutti = new Map(JSON.parse(readFileSync(file, 'utf8')).map(x => [x.id, x]))
const mancano = ids.filter(id => !tutti.has(id))
if (!file || !ids.length || mancano.length) { console.error('Uso: estrai-esercizi.mjs exercises.json id…', mancano.length ? `Non trovati: ${mancano.join(', ')}` : ''); process.exit(1) }
console.log(JSON.stringify(ids.map(id => {
  const x = tutti.get(id)
  return { idOrigine: id, nome: x.name, attrezzatura: x.equipment, muscoli: [x.target, ...x.secondary_muscles], passaggi: x.instruction_steps.it }
}), null, 1))
