import { useRef, useState } from 'react';
import { IconeCatalogo } from '../../componentes/Icone/IconeCatalogo';
import { Plus } from 'lucide-react';
import { Botao } from '../../componentes/Botao/Botao';
import { Icone } from '../../componentes/Icone/Icone';
import { Lista } from '../../componentes/ListaDetalhe/ListaDetalhe';
import { Modal } from '../../componentes/Modal/Modal';
import { Painel } from '../../componentes/Painel/Painel';
import { Selecao } from '../../componentes/Selecao/Selecao';
import { useDadosAplicacao, useHoje } from '../../estado/DadosAplicacao';
import type { Dados, Missao } from '../../nucleo/dados/contratos';
import { DetalhesMissao } from './DetalhesMissao';
import { FormularioMissao, opcoesVinculo } from './FormularioMissao';
import { FILTROS, nomePrioridade, selecionarMissoes, situacao, type Filtro } from './regras';
import {
  buscarExibida,
  ehOcorrencia,
  ehSerie,
  missoesNoDia,
  modeloDe,
} from '../recorrencias/regras';
import { formatarData } from './regras';
import estilos from './Missoes.module.css';

type Editor = { anterior?: Missao; vinculoInicial?: string; diaInicial?: string };
function EditorMissao({
  editor,
  dados,
  aoFechar,
  aoSalvar,
}: {
  editor: Editor | null;
  dados: Dados;
  aoFechar: () => void;
  aoSalvar: (id: string, serie: boolean) => void;
}) {
  const { ocupado } = useDadosAplicacao();
  return (
    <Modal
      aberto={!!editor}
      titulo={editor?.anterior ? 'Editar missão' : 'Nova missão'}
      aoFechar={aoFechar}
      bloqueado={ocupado}
      amplo
      rotuloFechar="Cancelar"
    >
      {editor && (
        <FormularioMissao
          dados={dados}
          anterior={editor.anterior}
          vinculoInicial={editor.vinculoInicial}
          diaInicial={editor.diaInicial}
          aoSalvar={aoSalvar}
        />
      )}
    </Modal>
  );
}
export function PainelMissoes({
  sobreMapa = false,
  classeLista,
  classeDetalhe,
  contextoLocalId,
  contextoDia,
  contextoCategoriaLocalId,
  aoSelecionarMissao,
}: {
  sobreMapa?: boolean;
  classeLista?: string;
  classeDetalhe?: string;
  contextoLocalId?: string;
  contextoDia?: string;
  contextoCategoriaLocalId?: string;
  aoSelecionarMissao?: (m: Missao) => void;
}) {
  const { envelope, ocupado, falha } = useDadosAplicacao();
  const hoje = useHoje();
  const [filtro, setFiltro] = useState<Filtro>('Todas');
  const [categoria, setCategoria] = useState('');
  const [prioridade, setPrioridade] = useState('');
  const [local, setLocal] = useState('');
  const [id, setId] = useState<string>();
  const [editor, setEditor] = useState<Editor | null>(null);
  const origem = useRef<HTMLButtonElement>(null);
  const nova = useRef<HTMLButtonElement>(null);
  function fecharDetalhes() {
    setId(undefined);
    if (origem.current?.isConnected && !origem.current.closest('[hidden]')) origem.current.focus();
    if (document.activeElement !== origem.current) {
      if (nova.current?.isConnected && !nova.current.disabled && !nova.current.closest('[hidden]'))
        nova.current.focus();
      else document.getElementById('conteudo')?.focus();
    }
  }
  if (!envelope)
    return (
      <div className={classeLista}>
        <Painel titulo="Missões">
          <p>{falha ? 'Os dados locais não puderam ser carregados.' : 'Carregando missões…'}</p>
        </Painel>
      </div>
    );
  const dados = envelope.dados;
  const contextoLocal = contextoLocalId ? dados.locais[contextoLocalId] : undefined;
  const categoriaLocal = contextoLocal && dados.categoriasLocais[contextoLocal.categoriaId];
  const itensBase = contextoDia
    ? missoesNoDia(dados, contextoDia, hoje)
    : selecionarMissoes(
        dados,
        hoje,
        sobreMapa ? 'Pendentes' : filtro,
        sobreMapa ? '' : categoria,
        sobreMapa ? '' : prioridade,
        contextoLocal ? 'local:' + contextoLocal.id : sobreMapa ? '' : local,
      );
  const itens = (
    sobreMapa
      ? itensBase.filter((m) => !ehOcorrencia(m) || !m.dataInicio || m.dataInicio <= hoje)
      : itensBase
  ).filter(
    (m) =>
      !contextoCategoriaLocalId ||
      (m.vinculo.tipo === 'categoriaLocal' &&
        m.vinculo.categoriaLocalId === contextoCategoriaLocalId),
  );
  // Detalhe permanece disponível após conclusão mesmo que a missão saia do filtro do painel.
  const selecionada = id ? buscarExibida(dados, id, hoje) : undefined;
  const mudarFiltro = (v: Filtro) => {
    setFiltro(v);
    setId(undefined);
  };
  const resumo = (m: Missao) => {
    if (ehSerie(m)) return 'Série recorrente';
    const itens = Object.values(m.checklist);
    const progresso = itens.length
      ? ` · ${itens.filter((i) => i.concluido).length}/${itens.length}`
      : '';
    return `${situacao(m, hoje)} · ${nomePrioridade[m.prioridade]}${ehOcorrencia(m) && m.dataInicio ? ' · ' + formatarData(m.dataInicio) : ''}${progresso}`;
  };
  return (
    <>
      <div className={classeLista}>
        <Painel
          titulo={
            contextoDia
              ? 'Missões de ' + formatarData(contextoDia)
              : contextoLocal
                ? 'Missões neste local'
                : sobreMapa
                  ? 'Missões'
                  : 'Todas as missões'
          }
          recolhivel={sobreMapa}
        >
          <div className={estilos.listaPainel}>
            {!contextoLocal?.arquivadoEm && (
              <Botao
                ref={nova}
                data-comando-adicional=""
                variante="primario"
                disabled={ocupado || !!falha}
                onClick={() => {
                  origem.current = null;
                  setEditor({
                    vinculoInicial: contextoLocal
                      ? 'local:' + contextoLocal.id
                      : contextoCategoriaLocalId
                        ? 'categoriaLocal:' + contextoCategoriaLocalId
                        : undefined,
                    diaInicial: contextoDia,
                  });
                }}
              >
                <Icone de={Plus} /> {contextoDia ? 'Nova missão neste dia' : 'Nova missão'}
              </Botao>
            )}
            {contextoLocal &&
              !contextoLocal.arquivadoEm &&
              categoriaLocal &&
              !categoriaLocal.arquivadoEm && (
                <Botao
                  disabled={ocupado || !!falha}
                  onClick={() =>
                    setEditor({ vinculoInicial: 'categoriaLocal:' + categoriaLocal.id })
                  }
                >
                  Nova missão da categoria
                </Botao>
              )}
            {!sobreMapa && !contextoDia && (
              <>
                <div className={estilos.acoes} role="group" aria-label="Filtros de situação">
                  {FILTROS.map((f) => (
                    <Botao key={f} selecionado={f === filtro} onClick={() => mudarFiltro(f)}>
                      {f}
                    </Botao>
                  ))}
                </div>
                {!contextoLocal && (
                  <div className={estilos.filtros}>
                    <Selecao
                      rotulo="Categoria"
                      value={categoria}
                      opcoes={[
                        { valor: '', rotulo: 'Todas as categorias' },
                        ...Object.values(dados.categoriasMissoes).map((c) => ({
                          valor: c.id,
                          rotulo: c.nome,
                        })),
                      ]}
                      onChange={(e) => {
                        setCategoria(e.target.value);
                        setId(undefined);
                      }}
                    />
                    <Selecao
                      rotulo="Prioridade"
                      value={prioridade}
                      opcoes={[
                        { valor: '', rotulo: 'Todas' },
                        { valor: 'baixa', rotulo: 'Baixa' },
                        { valor: 'normal', rotulo: 'Normal' },
                        { valor: 'alta', rotulo: 'Alta' },
                      ]}
                      onChange={(e) => {
                        setPrioridade(e.target.value);
                        setId(undefined);
                      }}
                    />
                    <Selecao
                      rotulo="Localização"
                      value={local}
                      opcoes={[
                        { valor: '', rotulo: 'Todas as localizações' },
                        ...opcoesVinculo(dados),
                      ]}
                      onChange={(e) => {
                        setLocal(e.target.value);
                        setId(undefined);
                      }}
                    />
                  </div>
                )}
              </>
            )}
            <Lista
              itens={itens.map((m) => ({
                id: m.id,
                nome: contextoDia ? m.titulo + ' — ' + situacao(m, hoje) : m.titulo,
                icone: (
                  <IconeCatalogo
                    icone={dados.categoriasMissoes[m.categoriaId]?.icone}
                    cor={dados.categoriasMissoes[m.categoriaId]?.cor}
                  />
                ),
                resumo: contextoDia ? nomePrioridade[m.prioridade] : resumo(m),
                detalhe: m.descricao ?? '',
              }))}
              escolhido={id}
              aoEscolher={(selecionado, botao) => {
                origem.current = botao;
                setId(selecionado);
                const m = buscarExibida(dados, selecionado, hoje);
                if (m) aoSelecionarMissao?.(m);
              }}
              textoVazio={sobreMapa ? 'Nenhuma missão pendente.' : 'Nenhuma missão neste filtro.'}
            />
          </div>
        </Painel>
      </div>
      {selecionada && (
        <div className={classeDetalhe}>
          <DetalhesMissao
            key={selecionada.id}
            missao={selecionada}
            dados={dados}
            aoEditar={() => setEditor({ anterior: structuredClone(modeloDe(dados, selecionada)) })}
            aoFechar={fecharDetalhes}
            aoExcluida={() => {
              setId(undefined);
              document.getElementById('conteudo')?.focus();
            }}
          />
        </div>
      )}
      <EditorMissao
        editor={editor}
        dados={dados}
        aoFechar={() => setEditor(null)}
        aoSalvar={(salvo, serie) => {
          setEditor(null);
          if (!sobreMapa) {
            setFiltro(serie ? 'Séries' : 'Todas');
            setCategoria('');
            setPrioridade('');
            setLocal('');
          }
          setId(salvo);
        }}
      />
    </>
  );
}
export function TelaMissoes() {
  return (
    <div className={estilos.tela}>
      <h1>Missões</h1>
      <div className={estilos.colunas}>
        <PainelMissoes />
      </div>
    </div>
  );
}
