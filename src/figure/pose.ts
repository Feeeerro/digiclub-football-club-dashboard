/** Figure originali viste di lato, disegnate dal codice. Pavimento a y = 196, caviglia a terra a y = 188. */
export type P2 = [number, number]
export interface Posa {
  anca: P2
  /** Direzione del busto dall'anca alla spalla, in gradi: 90 è in piedi, 180 è sdraiato con la testa a sinistra. */
  busto: number
  mano: P2; piede: P2; piede2: P2
  /** Punta del piede, quando non è appoggiato in piano. */
  punta?: P2; punta2?: P2
}
export type Attrezzo = 'bilanciere-spalle' | 'bilanciere-mani' | 'manubri'
export interface Movimento { a: Posa; b: Posa; attrezzo?: Attrezzo; gomito?: 1 | -1; sdraiato?: boolean; scena?: ('panca' | 'gradino' | 'muro')[] }

export const LUNGHEZZE = { gamba: 46, braccio: 28, busto: 56 }

export const spalla = (p: Posa): P2 => [p.anca[0] + LUNGHEZZE.busto * Math.cos(p.busto * Math.PI / 180), p.anca[1] - LUNGHEZZE.busto * Math.sin(p.busto * Math.PI / 180)]

/** Ginocchio o gomito: il punto alla stessa distanza dai due estremi, dal lato indicato. */
export function articolazione(da: P2, a: P2, lunghezza: number, lato: 1 | -1): P2 {
  const dx = a[0] - da[0], dy = a[1] - da[1], d = Math.hypot(dx, dy) || 1
  const h = Math.sqrt(Math.max(0, lunghezza ** 2 - d ** 2 / 4)) * lato
  return [(da[0] + a[0]) / 2 + dy / d * h, (da[1] + a[1]) / 2 - dx / d * h]
}

const tra = (a: number, b: number, t: number) => a + (b - a) * t
export const tra2 = (a: P2, b: P2, t: number): P2 => [tra(a[0], b[0], t), tra(a[1], b[1], t)]
const inPiano = (p: P2): P2 => [p[0] + 14, 192]

/** Posizione a un certo punto del movimento (0 inizio, 1 fine). Se serve la mano si avvicina, così il braccio non si allunga. */
export function intermedia({ a, b }: Movimento, t: number): Required<Posa> {
  const p = { anca: tra2(a.anca, b.anca, t), busto: tra(a.busto, b.busto, t), mano: tra2(a.mano, b.mano, t), piede: tra2(a.piede, b.piede, t), piede2: tra2(a.piede2, b.piede2, t),
    punta: tra2(a.punta ?? inPiano(a.piede), b.punta ?? inPiano(b.piede), t), punta2: tra2(a.punta2 ?? inPiano(a.piede2), b.punta2 ?? inPiano(b.piede2), t) }
  const s = spalla(p), d = Math.hypot(p.mano[0] - s[0], p.mano[1] - s[1]), max = 2 * LUNGHEZZE.braccio
  return d > max ? { ...p, mano: tra2(s, p.mano, max / d) } : p
}

const inPiedi: Posa = { anca: [114, 97], busto: 88, mano: [120, 93], piede: [114, 188], piede2: [112, 188] }
const plancia: Posa = { anca: [117, 155], busto: 18, mano: [174, 190], piede: [30, 182], piede2: [30, 182], punta: [32, 193], punta2: [32, 193] }
const supino: Posa = { anca: [128, 182], busto: 180, mano: [122, 191], piede: [174, 188], piede2: [172, 188] }
const ponte: Posa = { ...supino, anca: [123, 159], busto: 204 }

export const POSE: Record<string, Movimento> = {
  'squat-bilanciere': { attrezzo: 'bilanciere-spalle', gomito: -1, a: { ...inPiedi, busto: 86, mano: [114, 45] }, b: { ...inPiedi, anca: [82, 148], busto: 57, mano: [108, 106], piede: [116, 188], piede2: [116, 188] } },
  'squat-goblet': { attrezzo: 'manubri', gomito: -1, a: { ...inPiedi, mano: [134, 61] }, b: { ...inPiedi, anca: [84, 148], busto: 66, mano: [126, 118], piede: [116, 188], piede2: [116, 188] } },
  'affondi-camminata': { a: { ...inPiedi, anca: [112, 97], busto: 90, mano: [116, 93] }, b: { anca: [112, 140], busto: 88, mano: [118, 136], piede: [160, 188], piede2: [64, 179], punta2: [76, 192] } },
  'affondo-indietro': { attrezzo: 'manubri', a: { ...inPiedi, anca: [148, 97], busto: 90, mano: [150, 94], piede: [150, 188], piede2: [148, 188] }, b: { anca: [106, 140], busto: 86, mano: [112, 137], piede: [150, 188], piede2: [58, 179], punta2: [70, 192] } },
  'squat-bulgaro': { attrezzo: 'manubri', scena: ['panca'], a: { anca: [112, 108], busto: 82, mano: [122, 105], piede: [130, 188], piede2: [58, 145], punta2: [45, 149] }, b: { anca: [104, 142], busto: 76, mano: [119, 140], piede: [130, 188], piede2: [58, 145], punta2: [45, 149] } },
  'salita-gradino': { attrezzo: 'manubri', scena: ['gradino'], a: { anca: [100, 104], busto: 80, mano: [112, 101], piede: [142, 158], piede2: [94, 188], punta: [156, 162] }, b: { anca: [140, 72], busto: 88, mano: [144, 69], piede: [142, 158], piede2: [140, 158], punta: [156, 162], punta2: [154, 162] } },
  'stacco-rumeno': { attrezzo: 'bilanciere-mani', a: { ...inPiedi, mano: [126, 93] }, b: { ...inPiedi, anca: [94, 108], busto: 24, mano: [130, 137] } },
  'stacco-una-gamba': { attrezzo: 'manubri', a: { ...inPiedi, anca: [116, 97], piede: [116, 188], piede2: [112, 187] }, b: { anca: [110, 108], busto: 14, mano: [158, 147], piede: [116, 188], piede2: [19, 100], punta2: [13, 112] } },
  'polpacci-piedi': { scena: ['muro'], a: { anca: [116, 97], busto: 90, mano: [160, 61], piede: [116, 188], piede2: [114, 188], punta: [130, 192], punta2: [128, 192] }, b: { anca: [118, 85], busto: 90, mano: [160, 53], piede: [118, 176], piede2: [116, 176], punta: [130, 192], punta2: [128, 192] } },
  'ponte-glutei': { sdraiato: true, a: supino, b: ponte },
  'ponte-una-gamba': { sdraiato: true, a: { ...supino, piede2: [210, 143], punta2: [218, 131] }, b: { ...ponte, piede2: [208, 125], punta2: [216, 113] } },
  'ponte-marcia': { sdraiato: true, a: ponte, b: { ...ponte, piede2: [152, 118], punta2: [165, 113] } },
  'piegamenti': { gomito: -1, a: plancia, b: { ...plancia, anca: [121, 175], busto: 5 } },
  'scalatore': { gomito: -1, a: plancia, b: { ...plancia, piede: [122, 184], punta: [132, 192] } },
  'squat-salto': { a: { ...inPiedi, anca: [82, 148], busto: 55, mano: [92, 142], piede: [116, 188], piede2: [116, 188] }, b: { anca: [116, 78], busto: 88, mano: [165, 8], piede: [116, 164], piede2: [112, 165], punta: [124, 178], punta2: [120, 179] } },
  'crunch-inverso': { sdraiato: true, a: { ...supino, piede: [168, 142], piede2: [166, 142], punta: [180, 134], punta2: [178, 134] }, b: { ...supino, anca: [122, 168], busto: 195, piede: [112, 108], piede2: [110, 108], punta: [124, 100], punta2: [122, 100] } },
  'insetto-morto': { sdraiato: true, a: { ...supino, mano: [74, 128], piede: [168, 142], piede2: [166, 142], punta: [180, 134], punta2: [178, 134] }, b: { ...supino, mano: [24, 164], piede: [168, 142], piede2: [214, 174], punta: [180, 134], punta2: [222, 163] } },
}
