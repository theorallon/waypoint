import { useEffect, useMemo } from 'react';
import { useStore } from 'zustand';
import { Botao } from '../../componentes/Botao/Botao';
import { Painel } from '../../componentes/Painel/Painel';
import { Status } from '../../componentes/Status/Status';
import { criarEstadoDados } from '../../estado/dadosLocais';
import { criarRepositorio, type Repositorio } from '../../nucleo/dados/repositorio';
import estilos from './PainelPersistencia.module.css';

const repositorioDemo = criarRepositorio({ namespace: 'demonstracao-fase3' });

export function PainelPersistencia({
  repositorio = repositorioDemo,
}: {
  repositorio?: Repositorio;
}) {
  const estadoDados = useMemo(() => criarEstadoDados(repositorio), [repositorio]);
  const { envelope, falha, ocupado, recarregar, alterar } = useStore(estadoDados);

  useEffect(() => {
    recarregar();
    return repositorio.observar(recarregar);
  }, [repositorio, recarregar]);

  async function adicionarExemplo() {
    await alterar((dados) => {
      const agora = new Date().toISOString();
      let categoria = Object.values(dados.categoriasMissoes)[0];
      if (!categoria) {
        const id = crypto.randomUUID();
        categoria = {
          id,
          nome: 'Demonstração',
          cor: '#63E5D7',
          icone: 'list-checks',
          criadaEm: agora,
          atualizadaEm: agora,
          revisao: 1,
        };
        dados.categoriasMissoes[id] = categoria;
      }
      const id = crypto.randomUUID();
      dados.missoes[id] = {
        id,
        titulo: 'Missão fictícia de teste',
        categoriaId: categoria.id,
        vinculo: { tipo: 'nenhum' },
        prioridade: 'normal',
        status: 'pendente',
        checklist: {},
        politicaAtraso: 'manterPendente',
        politicaOcorrenciaPerdida: 'registrarESeguir',
        criadaEm: agora,
        atualizadaEm: agora,
        revisao: 1,
      };
    });
  }

  const total = envelope ? Object.keys(envelope.dados.missoes).length : 0;

  return (
    <Painel titulo="Demonstração de persistência local" recolhivel>
      <div className={estilos.conteudo}>
        <p>
          Crie uma missão fictícia e recarregue esta página. O exemplo fica salvo somente neste
          navegador, em um armazenamento separado dos dados reais do WAYPOINT.
        </p>
        {falha ? (
          <div role="alert">
            <Status tom="erro" texto={falha.mensagem} />
          </div>
        ) : envelope ? (
          <div role="status">
            <Status
              tom={total ? 'sucesso' : 'neutro'}
              texto={
                total
                  ? 'Dados de demonstração carregados do armazenamento local'
                  : 'Nenhum exemplo salvo'
              }
            />
          </div>
        ) : (
          <Status texto="Carregando dados de demonstração" />
        )}
        {envelope && (
          <dl className={estilos.resumo}>
            <div>
              <dt>Missões fictícias</dt>
              <dd>{total}</dd>
            </div>
            <div>
              <dt>Operações locais pendentes</dt>
              <dd>{envelope.operacoesPendentes.length}</dd>
            </div>
          </dl>
        )}
        <div className={estilos.acoes}>
          <Botao
            variante="primario"
            disabled={!envelope || !!falha || ocupado}
            onClick={() => void adicionarExemplo()}
          >
            {ocupado ? 'Salvando…' : 'Adicionar exemplo'}
          </Botao>
          <Botao disabled={ocupado} onClick={recarregar}>
            Recarregar dados
          </Botao>
        </div>
        <small>Nenhuma operação é enviada à nuvem nesta versão.</small>
      </div>
    </Painel>
  );
}
