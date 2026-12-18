import { CalendarDays, ListChecks, Map, MapPin, Settings } from 'lucide-react';
import { NavLink, Navigate, Route, Routes } from 'react-router';
import { Icone } from '../componentes/Icone/Icone';
import { Status } from '../componentes/Status/Status';
import { Mapa } from '../funcionalidades/Mapa';
import { Ajustes, Calendario, Locais } from '../funcionalidades/Telas';
import { TelaMissoes } from '../funcionalidades/missoes/PainelMissoes';
import { DadosAplicacao, useDadosAplicacao } from '../estado/DadosAplicacao';
import type { Repositorio } from '../nucleo/dados/repositorio';
import { Botao } from '../componentes/Botao/Botao';
import estilos from './Aplicativo.module.css';
import { ProvedorGPS, rotuloGPS, useGPS } from '../estado/GPS';
import { ProvedorControles } from '../funcionalidades/controles/ProvedorControles';
import { ProvedorPWA, usePWA } from '../funcionalidades/pwa/PWA';
import { IndicadoresComandos } from '../funcionalidades/controles/AjustesControles';

const ABAS = [
  { rota: '/', nome: 'Mapa', icone: Map, tela: <Mapa /> },
  { rota: '/missoes', nome: 'Missões', icone: ListChecks, tela: <TelaMissoes /> },
  { rota: '/calendario', nome: 'Calendário', icone: CalendarDays, tela: <Calendario /> },
  { rota: '/locais', nome: 'Locais', icone: MapPin, tela: <Locais /> },
  { rota: '/ajustes', nome: 'Ajustes', icone: Settings, tela: <Ajustes /> },
];

export function Aplicativo({ repositorio }: { repositorio?: Repositorio }) {
  return (
    <DadosAplicacao repositorio={repositorio}>
      <ProvedorGPS>
        <ProvedorControles>
          <ProvedorPWA>
            <Estrutura />
          </ProvedorPWA>
        </ProvedorControles>
      </ProvedorGPS>
    </DadosAplicacao>
  );
}

function Estrutura() {
  const { falha, ocupado, recarregar } = useDadosAplicacao();
  const gps = useGPS();
  const pwa = usePWA();
  return (
    <div className={estilos.aplicativo}>
      <a className={estilos.pular} href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className={estilos.cabecalho}>
        <span className={estilos.marca}>WAYPOINT</span>
        <span className={estilos.indicadores}>
          <Status
            texto={rotuloGPS(gps.estado)}
            tom={gps.estado === 'ativo' ? 'sucesso' : gps.estado === 'erro' ? 'alerta' : 'neutro'}
          />
          <Status
            tom={pwa.online ? 'neutro' : 'alerta'}
            texto={pwa.online ? 'Online' : 'Offline'}
          />
          <Status tom="alerta" texto={ocupado ? 'Salvando localmente…' : 'Transferência manual'} />
        </span>
      </header>
      <nav className={estilos.abas} aria-label="Principal" data-grupo-navegacao="">
        {ABAS.map((aba) => (
          <NavLink key={aba.rota} to={aba.rota} end className={estilos.aba} data-navegavel="">
            <Icone de={aba.icone} />
            {aba.nome}
          </NavLink>
        ))}
      </nav>
      {falha && (
        <div role="alert" className={estilos.erroDados}>
          <Status tom="erro" texto={falha.mensagem} />
          <Botao disabled={ocupado} onClick={recarregar}>
            Recarregar dados
          </Botao>
        </div>
      )}
      <main id="conteudo" tabIndex={-1} className={estilos.conteudo}>
        <Routes>
          {ABAS.map((aba) => (
            <Route key={aba.rota} path={aba.rota} element={aba.tela} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className={estilos.comandos}>
        <IndicadoresComandos />
      </footer>
    </div>
  );
}
