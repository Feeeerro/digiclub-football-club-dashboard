import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Allenamenti, DettaglioSeduta, NuovaSeduta } from './pagine/Allenamenti'
import { ClubProvider } from './club/ClubProvider'
import { DettaglioAnalisi, ElencoAnalisi, NuovaAnalisi } from './pagine/Analisi'
import { Andamento } from './pagine/Andamento'
import { AreaMedica, CartellaGiocatore, GiocatoriMedica, Visite } from './pagine/AreaMedica'
import { DettaglioComunicazione, ElencoComunicazioni, NuovaComunicazione } from './pagine/Comunicazioni'
import { Convocazioni } from './pagine/Convocazioni'
import { Crediti } from './pagine/Crediti'
import { DatiCarico, DatiGps, DatiTest, InserisciGps } from './pagine/Dati'
import { PaginaProgramma } from './pagine/Programma'
import { Settimana } from './pagine/Settimana'
import { Inizio } from './pagine/Inizio'
import { Oggi } from './pagine/Oggi'
import { Spazio } from './pagine/Spazio'
import { DettaglioScheda, NuovaScheda, Schede } from './pagine/Schede'
import { Rosa, SchedaGiocatore, Squadra } from './pagine/Squadra'
import { AppProvider, useApp } from './stato/AppProvider'
import { Protezione } from './stato/Protezione'
import { AVVISO_DEMO } from './ui/formato'
import { Guscio } from './ui/Guscio'
import { percorsoPermesso } from './ui/menu'
import { MessaggioProvider, useMessaggio } from './ui/Messaggio'

function NonPermessa() {
  const avvisa = useMessaggio(), vai = useNavigate()
  // Cambiando ruolo, il ruolo arriva un istante prima del nuovo indirizzo: si aspetta che siano allineati.
  useEffect(() => {
    const t = setTimeout(() => { avvisa('Questa pagina non è disponibile per il tuo ruolo'); vai('/oggi', { replace: true }) }, 60)
    return () => clearTimeout(t)
  }, [avvisa, vai])
  return null
}

export function Pagine() {
  const { vista } = useApp(), { pathname } = useLocation()
  if (pathname === '/') return <Inizio />
  if (!vista) return <Navigate to="/" replace />
  if (!percorsoPermesso(vista.io.ruolo, pathname)) return <NonPermessa />
  return (
    <Guscio>
      {/* La chiave fa ripartire moduli e filtri quando cambia il ruolo. */}
      <Routes key={vista.io.id}>
        <Route path="/oggi" element={<Oggi />} />
        <Route path="/comunicazioni" element={<ElencoComunicazioni />} />
        <Route path="/comunicazioni/nuova" element={<NuovaComunicazione />} />
        <Route path="/comunicazioni/:id" element={<DettaglioComunicazione />} />
        <Route path="/allenamenti" element={<Allenamenti />} />
        <Route path="/allenamenti/nuova" element={<NuovaSeduta />} />
        <Route path="/allenamenti/settimana" element={<Settimana />} />
        <Route path="/allenamenti/:id" element={<DettaglioSeduta />} />
        <Route path="/allenamenti/:id/programma" element={<PaginaProgramma parte="squadra" />} />
        <Route path="/allenamenti/:id/programma-portieri" element={<PaginaProgramma parte="portieri" />} />
        <Route path="/area-medica" element={<AreaMedica />} />
        {vista.io.ruolo === 'fisio' && <>
          <Route path="/area-medica/visite" element={<Visite />} />
          <Route path="/area-medica/giocatori" element={<GiocatoriMedica />} />
          <Route path="/area-medica/:giocatoreId" element={<CartellaGiocatore />} />
        </>}
        <Route path="/squadra" element={<Squadra />} />
        <Route path="/squadra/rosa" element={<Rosa />} />
        <Route path="/squadra/:giocatoreId" element={<SchedaGiocatore />} />
        <Route path="/convocazioni" element={<Convocazioni />} />
        <Route path="/schede" element={<Schede />} />
        <Route path="/schede/nuova" element={<NuovaScheda />} />
        <Route path="/schede/:id" element={<DettaglioScheda />} />
        <Route path="/crediti" element={<Crediti />} />
        <Route path="/dati" element={<DatiCarico />} />
        <Route path="/dati/gps" element={<DatiGps />} />
        {vista.io.area !== 'spogliatoio' && <Route path="/dati/gps/inserisci" element={<InserisciGps />} />}
        <Route path="/dati/test" element={<DatiTest />} />
        <Route path="/andamento" element={<Andamento />} />
        <Route path="/analisi" element={<ElencoAnalisi />} />
        <Route path="/analisi/nuova" element={<NuovaAnalisi />} />
        <Route path="/analisi/:id" element={<DettaglioAnalisi />} />
        <Route path="/spazio" element={<Spazio />} />
        <Route path="*" element={<Navigate to="/oggi" replace />} />
      </Routes>
    </Guscio>
  )
}

export const App = () => (
  <ClubProvider><Protezione><AppProvider><MessaggioProvider><HashRouter>
    <p className="avviso-demo">{AVVISO_DEMO}</p>
    <Pagine />
  </HashRouter></MessaggioProvider></AppProvider></Protezione></ClubProvider>
)
