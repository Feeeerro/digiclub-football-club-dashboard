export interface Club { nome: string; colore: string }
export const CLUB_BASE: Club = { nome: 'US Montelago', colore: '#1D3FA6' }
export const COLORI: [string, string][] = [['Blu', '#1D3FA6'], ['Granata', '#7A1432'], ['Verde', '#0B5D3B'], ['Rosso', '#B4121B'], ['Nero', '#22262E'], ['Viola', '#5A2A82'], ['Azzurro', '#0B6FA8'], ['Arancio', '#A8480A']]

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const hex = (c: number[]) => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()
const mescola = (a: number[], b: number[], q: number) => a.map((n, i) => n * q + b[i] * (1 - q))
const luce = (c: number[]) => { const [r, g, b] = c.map(n => n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const rapporto = (a: number[], b: number[]) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
export const contrasto = (a: string, b: string) => rapporto(rgb(a), rgb(b))

const BIANCO = [255, 255, 255]
/** Scurisce il colore finché si leggono il testo bianco sul menu a righe e i link sul fondo chiaro. */
export function coloreLeggibile(colore: string): string {
  let c = rgb(colore)
  const ok = () => rapporto(mescola(BIANCO, c, 0.07), BIANCO) >= 4.52 && rapporto(c, mescola(c, BIANCO, 0.08)) >= 4.52
  if (ok()) return colore.toUpperCase()
  while (!ok()) c = c.map(n => Math.floor(n * 0.96))
  return hex(c)
}

export function leggiClub(ricerca: string): Club {
  const p = new URLSearchParams(ricerca), colore = p.get('colore') ?? ''
  const nome = (p.get('club') ?? '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, 40).trim()
  return { nome: nome || CLUB_BASE.nome, colore: /^[0-9a-f]{6}$/i.test(colore) ? coloreLeggibile('#' + colore) : CLUB_BASE.colore }
}

export function linkClub(base: string, c: Club): string {
  const u = new URL(base)
  u.hash = ''
  u.search = new URLSearchParams({ club: c.nome, colore: c.colore.slice(1) }).toString()
  return u.toString()
}

export const iniziali = (nome: string) => nome.split(' ').filter(Boolean).slice(0, 2).map(p => [...p][0].toUpperCase()).join('')
