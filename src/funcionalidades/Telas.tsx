import { useState } from 'react';
import { Link } from 'react-router';
import { Botao } from '../componentes/Botao/Botao';
import { LixeiraLocais } from './locais/LixeiraLocais';
import { Modal } from '../componentes/Modal/Modal';
import { Painel } from '../componentes/Painel/Painel';
import { Status } from '../componentes/Status/Status';
import { PainelPersistencia } from './persistencia/PainelPersistencia';
import { HistoricoLixeira } from './missoes/HistoricoLixeira';
import estilos from './Telas.module.css';
import { rotuloGPS, useGPS } from '../estado/GPS';
import { PainelSincronizacao } from './sincronizacao/PainelSincronizacao';
import { PainelBackup, PainelDiagnostico } from './backup/PainelBackup';
import { PainelPWA } from './pwa/PWA';
import { AjustesControles } from './controles/AjustesControles';

export { TelaLocais as Locais } from './locais/TelaLocais';

export { Calendario } from './calendario/Calendario';
const CATEGORIAS = [
  'Instalação e uso offline',
  'GPS',
  'Transferência entre dispositivos',
  'Controles',
  'Mapas offline',
  'Backup',
  'Diagnóstico local',
];
export function Ajustes() {
  const [sobre, setSobre] = useState(false);
  const gps = useGPS();
  return (
    <div className={estilos.tela}>
      <h1>Ajustes</h1>
      <HistoricoLixeira />
      <LixeiraLocais />
      <div className={estilos.cartoes}>
        {CATEGORIAS.map((c) => (
          <Painel key={c} titulo={c}>
            {c === 'Instalação e uso offline' ? (
              <PainelPWA />
            ) : c === 'GPS' ? (
              <>
                <Status texto={rotuloGPS(gps.estado)} />
                <p>
                  Localização opcional, sem histórico. Pausa ao ocultar o aplicativo. A região
                  visualizada pode ser inferida pelas requisições do mapa online.
                </p>
                <Botao selecionado={gps.solicitado} onClick={gps.alternar}>
                  {gps.solicitado ? 'Desligar GPS' : 'Ativar GPS'}
                </Botao>
                {gps.mensagem && <p role="status">{gps.mensagem}</p>}
              </>
            ) : c === 'Controles' ? (
              <AjustesControles />
            ) : c === 'Transferência entre dispositivos' ? (
              <PainelSincronizacao />
            ) : c === 'Mapas offline' ? (
              <>
                <p>
                  Baixe, use e remova regiões no painel Mapas offline da tela Mapa. Os arquivos
                  ficam somente neste dispositivo.
                </p>
                <Link to="/">Abrir mapa</Link>
              </>
            ) : c === 'Backup' ? (
              <PainelBackup />
            ) : (
              <PainelDiagnostico />
            )}
          </Painel>
        ))}
      </div>
      <PainelPersistencia />
      <Botao onClick={() => setSobre(true)}>Sobre o armazenamento</Botao>
      <Modal aberto={sobre} titulo="Sobre o armazenamento" aoFechar={() => setSobre(false)}>
        <p>
          As missões, locais e categorias cadastrados são salvos neste navegador. A demonstração de
          persistência utiliza dados de teste separados. A transferência criptografada é manual, sem
          nuvem.
        </p>
        <p>
          Não limpe os dados deste site se quiser preservar seus dados. Use a transferência manual
          criptografada para uma cópia portátil.
        </p>
      </Modal>
    </div>
  );
}
