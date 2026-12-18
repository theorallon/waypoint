import { useState } from 'react';
import { format, getDay, getDaysInMonth, parseISO, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Botao } from '../componentes/Botao/Botao';
import { LixeiraLocais } from './locais/LixeiraLocais';
import { Modal } from '../componentes/Modal/Modal';
import { Painel } from '../componentes/Painel/Painel';
import { Status } from '../componentes/Status/Status';
import { PainelPersistencia } from './persistencia/PainelPersistencia';
import { useDadosAplicacao, useHoje } from '../estado/DadosAplicacao';
import { HistoricoLixeira } from './missoes/HistoricoLixeira';
import { situacao } from './missoes/regras';
import estilos from './Telas.module.css';

export { TelaLocais as Locais } from './locais/TelaLocais';

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export function Calendario() {
  const hoje = useHoje();
  const { envelope } = useDadosAplicacao();
  const mes = parseISO(hoje);
  const total = getDaysInMonth(mes);
  const [dia, setDia] = useState(mes.getDate());
  const selecionado = Math.min(dia, total);
  const dataSelecionada = `${hoje.slice(0, 7)}-${String(selecionado).padStart(2, '0')}`;
  const missoes = Object.values(envelope?.dados.missoes ?? {}).filter(
    (m) => m.dataInicio === dataSelecionada || m.dataPrazo === dataSelecionada,
  );
  return (
    <div className={estilos.calendario}>
      <h1>Calendário — {format(mes, "MMMM 'de' yyyy", { locale: ptBR })}</h1>
      <div className={estilos.grade}>
        {SEMANA.map((s) => (
          <span key={s} aria-hidden="true">
            {s}
          </span>
        ))}
        {Array.from({ length: getDay(startOfMonth(mes)) }, (_, i) => (
          <span key={'vazio' + i} />
        ))}
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
          <Botao
            key={n}
            selecionado={n === selecionado}
            aria-label={`${n} de ${format(mes, 'MMMM', { locale: ptBR })}`}
            onClick={() => setDia(n)}
          >
            {n}
          </Botao>
        ))}
      </div>
      <Painel titulo={`Dia ${selecionado}`}>
        {missoes.length ? (
          <ul>
            {missoes.map((m) => (
              <li key={m.id}>
                {m.titulo} — {situacao(m, hoje)}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma missão com início ou prazo neste dia.</p>
        )}
      </Painel>
      <p className={estilos.aviso}>
        Visualização inicial do mês atual. Navegação entre meses, períodos e recorrências serão
        integrados posteriormente.
      </p>
    </div>
  );
}
const CATEGORIAS = [
  'Preferências',
  'GPS',
  'Sincronização e conta',
  'Controles',
  'Mapas offline',
  'Backup',
];
export function Ajustes() {
  const [sobre, setSobre] = useState(false);
  return (
    <div className={estilos.tela}>
      <h1>Ajustes</h1>
      <HistoricoLixeira />
      <LixeiraLocais />
      <div className={estilos.cartoes}>
        {CATEGORIAS.map((c) => (
          <Painel key={c} titulo={c}>
            <Status texto="Ainda não disponível" />
          </Painel>
        ))}
      </div>
      <PainelPersistencia />
      <Botao onClick={() => setSobre(true)}>Sobre o armazenamento</Botao>
      <Modal aberto={sobre} titulo="Sobre o armazenamento" aoFechar={() => setSobre(false)}>
        <p>
          As missões, locais e categorias cadastrados são salvos neste navegador. A demonstração de
          persistência utiliza dados de teste separados. Nenhum dado é sincronizado nesta versão.
        </p>
        <p>
          Não limpe os dados deste site se quiser preservar seus dados. Backup manual e
          sincronização serão integrados posteriormente.
        </p>
      </Modal>
    </div>
  );
}
