import { useState } from 'react';
import { Check, Edit, Trash2, X } from 'lucide-react';
import { Botao } from '../../componentes/Botao/Botao';
import { Icone } from '../../componentes/Icone/Icone';
import { Modal } from '../../componentes/Modal/Modal';
import { Painel } from '../../componentes/Painel/Painel';
import { Status } from '../../componentes/Status/Status';
import { useDadosAplicacao, useHoje } from '../../estado/DadosAplicacao';
import type { Dados, Missao } from '../../nucleo/dados/contratos';
import {
  concluirManual,
  contextoAtual,
  excluirMissao,
  formatarData,
  itensOrdenados,
  marcarItem,
  nomePrioridade,
  nomeVinculo,
  reabrirMissao,
  situacao,
} from './regras';
import {
  DIAS_SEMANA,
  ehSerie,
  ehOcorrencia,
  modeloDe,
  regraDaMissao,
} from '../recorrencias/regras';
import estilos from './Missoes.module.css';

export function DetalhesMissao({
  missao: m,
  dados,
  aoEditar,
  aoFechar,
  aoExcluida,
}: {
  missao: Missao;
  dados: Dados;
  aoEditar: () => void;
  aoFechar: () => void;
  aoExcluida: () => void;
}) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const hoje = useHoje();
  const [confirmar, setConfirmar] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const itens = itensOrdenados(m);
  const marcados = itens.filter(([, i]) => i.concluido).length;
  const serie = ehSerie(m);
  const ocorrencia = ehOcorrencia(m);
  const modelo = modeloDe(dados, m) ?? m;
  const regra = regraDaMissao(dados, modelo);
  const s = situacao(m, hoje);
  const bloqueado = ocupado || !!falha;
  const prevista = ocorrencia && !dados.ocorrencias[m.id];
  const prazoImpedindo =
    !serie && m.politicaAtraso === 'encerrarNaoRealizada' && !!m.dataPrazo && m.dataPrazo < hoje;
  const podeInteragir =
    !bloqueado && !serie && !prevista && !m.encerramento && s !== 'Agendada' && !prazoImpedindo;

  async function acao(mutacao: (d: Dados) => undefined) {
    setMensagem('');
    const r = await alterar(mutacao);
    if (!r.ok) setMensagem(r.mensagem);
    return r.ok;
  }
  return (
    <Painel titulo={m.titulo}>
      <div className={estilos.detalhe}>
        <div className={estilos.acoes}>
          <Status
            tom={
              s === 'Concluída'
                ? 'sucesso'
                : s === 'Atrasada' || s === 'Não realizada'
                  ? 'alerta'
                  : 'neutro'
            }
            texto={serie ? 'Série recorrente' : s}
          />
          <span className={estilos.prioridade} data-prioridade={m.prioridade}>
            Prioridade {nomePrioridade[m.prioridade].toLowerCase()}
          </span>
        </div>
        {regra && (
          <p className={estilos.mutuado}>
            {regra.tipo === 'diaria'
              ? 'Repetição diária'
              : 'Repetição: ' + regra.diasSemana.map((d) => DIAS_SEMANA[d]).join(', ')}{' '}
            · {regra.dataFim ? 'Até ' + formatarData(regra.dataFim) : 'Sem data final'}
            {serie
              ? ' · Edite o modelo para ajustar as próximas ocorrências.'
              : ' · Checklist desta ocorrência.'}
          </p>
        )}
        {m.descricao && <p className={estilos.descricao}>{m.descricao}</p>}
        <dl className={estilos.metadados}>
          <div>
            <dt>Categoria</dt>
            <dd>{dados.categoriasMissoes[m.categoriaId]?.nome ?? 'Indisponível'}</dd>
          </div>
          <div>
            <dt>Localização</dt>
            <dd>
              {m.vinculo.tipo === 'categoriaLocal'
                ? 'Categoria de local: '
                : m.vinculo.tipo === 'local'
                  ? 'Local: '
                  : ''}
              {nomeVinculo(dados, m)}
              {m.vinculo.tipo === 'local' && dados.locais[m.vinculo.localId]?.arquivadoEm
                ? ' (arquivado)'
                : m.vinculo.tipo === 'categoriaLocal' &&
                    dados.categoriasLocais[m.vinculo.categoriaLocalId]?.arquivadoEm
                  ? ' (arquivada)'
                  : ''}
            </dd>
          </div>
          <div>
            <dt>Início</dt>
            <dd>{m.dataInicio ? formatarData(m.dataInicio) : 'Sem data de início'}</dd>
          </div>
          <div>
            <dt>{serie ? 'Fim da série' : 'Prazo'}</dt>
            <dd>{m.dataPrazo ? formatarData(m.dataPrazo) : 'Sem prazo'}</dd>
          </div>
        </dl>
        {!!itens.length && (
          <section className={estilos.checklist} aria-label="Checklist">
            <div className={estilos.tituloChecklist}>
              <h3>Checklist</h3>
              <span>
                {marcados}/{itens.length}
              </span>
            </div>
            <progress value={marcados} max={itens.length} aria-label="Progresso do checklist" />
            {itens.map(([id, item]) => (
              <label className={estilos.itemChecklist} key={id}>
                <input
                  type="checkbox"
                  data-navegavel=""
                  checked={item.concluido}
                  disabled={!podeInteragir}
                  onChange={(evento) => {
                    const marcado = evento.target.checked;
                    void acao((d) => {
                      marcarItem(d, m.id, m.revisao, id, marcado, contextoAtual());
                    });
                  }}
                />
                <span className={item.concluido ? estilos.marcado : undefined}>{item.titulo}</span>
              </label>
            ))}
          </section>
        )}
        {!serie && s === 'Agendada' && (
          <p className={estilos.mutuado}>A missão estará disponível a partir da data de início.</p>
        )}
        {prazoImpedindo && (m.encerramento || m.status === 'concluida') && (
          <p className={estilos.mutuado}>
            {regra
              ? 'Para reabrir, altere a política de perda da série para manter pendente.'
              : 'Para reabrir, edite o prazo ou a política de atraso primeiro.'}
          </p>
        )}
        {!serie && m.encerramento && (
          <Botao
            disabled={bloqueado || prazoImpedindo}
            onClick={() =>
              void acao((d) => {
                reabrirMissao(d, m.id, m.revisao, contextoAtual());
              })
            }
          >
            Reativar missão
          </Botao>
        )}
        {!serie &&
          !m.encerramento &&
          itens.length === 0 &&
          (m.status === 'pendente' ? (
            <Botao
              variante="primario"
              disabled={!podeInteragir}
              onClick={() =>
                void acao((d) => {
                  concluirManual(d, m.id, m.revisao, contextoAtual());
                })
              }
            >
              <Icone de={Check} /> Concluir missão
            </Botao>
          ) : (
            <Botao
              disabled={bloqueado || prazoImpedindo}
              onClick={() =>
                void acao((d) => {
                  reabrirMissao(d, m.id, m.revisao, contextoAtual());
                })
              }
            >
              Reabrir missão
            </Botao>
          ))}
        {m.status === 'concluida' && itens.length > 0 && !prazoImpedindo && (
          <p className={estilos.mutuado}>Desmarque um item para reabrir a missão.</p>
        )}
        {mensagem && (
          <p role="alert">
            <Status tom="erro" texto={mensagem} />
          </p>
        )}
        <div className={estilos.acoes}>
          <Botao data-comando-secundario="" disabled={bloqueado} onClick={aoEditar}>
            <Icone de={Edit} /> {regra ? 'Editar série' : 'Editar'}
          </Botao>
          <Botao variante="discreto" disabled={bloqueado} onClick={() => setConfirmar(true)}>
            <Icone de={Trash2} /> {regra ? 'Excluir série' : 'Excluir'}
          </Botao>
          <Botao data-comando-voltar="" variante="discreto" onClick={aoFechar}>
            <Icone de={X} /> Fechar detalhes
          </Botao>
        </div>
      </div>
      <Modal
        aberto={confirmar}
        titulo={regra ? 'Mover série inteira para a lixeira?' : 'Mover missão para a lixeira?'}
        aoFechar={() => setConfirmar(false)}
        bloqueado={ocupado}
        rotuloFechar="Cancelar"
      >
        <p>
          {regra
            ? 'A regra e todas as ocorrências serão movidas juntas.'
            : 'A missão pode ser restaurada durante 30 dias.'}{' '}
          {regra ? 'Restauração disponível por 30 dias. ' : ''}Seu histórico será preservado.
        </p>
        <Botao
          variante="primario"
          disabled={bloqueado}
          onClick={async () => {
            if (
              await acao((d) => {
                excluirMissao(d, modelo.id, modelo.revisao, contextoAtual());
              })
            ) {
              setConfirmar(false);
              aoExcluida();
            }
          }}
        >
          Mover para lixeira
        </Botao>
        {mensagem && <p role="alert">{mensagem}</p>}
      </Modal>
    </Painel>
  );
}
