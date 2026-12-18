import { useState } from 'react';
import { Botao } from '../componentes/Botao/Botao';
import { Lista, type Item } from '../componentes/ListaDetalhe/ListaDetalhe';
import { Modal } from '../componentes/Modal/Modal';
import { Painel } from '../componentes/Painel/Painel';
import { Status } from '../componentes/Status/Status';
import { LOCAIS, MISSOES } from './demonstracao';
import { PainelPersistencia } from './persistencia/PainelPersistencia';
import estilos from './Telas.module.css';

function Detalhe({ item }: { item?: Item }) {
  return (
    <Painel titulo={item?.nome ?? 'Detalhes'}>
      <p>{item?.detalhe ?? 'Selecione um item da lista.'}</p>
    </Painel>
  );
}

const FILTROS = ['Todas', 'Hoje', 'Próximas', 'Concluídas'];

export function Missoes() {
  const [filtro, setFiltro] = useState('Todas');
  const [id, setId] = useState<string>();
  const itens = MISSOES.filter((m) => filtro === 'Todas' || m.quando === filtro);

  return (
    <div className={estilos.tela}>
      <h1>Missões (demonstração)</h1>
      <div className={estilos.linha} role="group" aria-label="Filtros">
        {FILTROS.map((f) => (
          <Botao
            key={f}
            selecionado={f === filtro}
            onClick={() => {
              setFiltro(f);
              setId(undefined);
            }}
          >
            {f}
          </Botao>
        ))}
      </div>
      <div className={estilos.colunas}>
        <Lista itens={itens} escolhido={id} aoEscolher={setId} />
        <Detalhe item={itens.find((m) => m.id === id)} />
      </div>
    </div>
  );
}

export function Locais() {
  const [id, setId] = useState<string>();
  return (
    <div className={estilos.tela}>
      <h1>Locais (demonstração)</h1>
      <div className={estilos.colunas}>
        <Lista itens={LOCAIS} escolhido={id} aoEscolher={setId} />
        <Detalhe item={LOCAIS.find((l) => l.id === id)} />
      </div>
    </div>
  );
}

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function Calendario() {
  const [dia, setDia] = useState(17);
  return (
    <div className={estilos.calendario}>
      <h1>Dezembro de 2026 (demonstração)</h1>
      <div className={estilos.grade}>
        {SEMANA.map((s) => (
          <span key={s} aria-hidden="true">
            {s}
          </span>
        ))}
        {/* 01/12/2026 é uma terça-feira: duas casas vazias antes. */}
        <span />
        <span />
        {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => (
          <Botao
            key={n}
            selecionado={n === dia}
            aria-label={`${n} de dezembro`}
            onClick={() => setDia(n)}
          >
            {n}
          </Botao>
        ))}
      </div>
      <p aria-live="polite">
        Dia {dia}: {dia === 17 ? 'Fazer compras (exemplo).' : 'sem exemplos.'} A navegação entre
        meses ainda não está disponível.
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
  'Backup, histórico e lixeira',
];

export function Ajustes() {
  const [sobre, setSobre] = useState(false);
  return (
    <div className={estilos.tela}>
      <h1>Ajustes</h1>
      <div className={estilos.cartoes}>
        {CATEGORIAS.map((c) => (
          <Painel key={c} titulo={c}>
            <Status texto="Ainda não disponível" />
          </Painel>
        ))}
      </div>
      <PainelPersistencia />
      <Botao onClick={() => setSobre(true)}>Sobre esta demonstração</Botao>
      <Modal aberto={sobre} titulo="Sobre esta demonstração" aoFechar={() => setSobre(false)}>
        <p>
          Os dados das telas são fictícios. Apenas a demonstração de persistência salva dados de
          teste neste navegador; nada é sincronizado.
        </p>
      </Modal>
    </div>
  );
}
