import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { IconeCatalogo } from '../../componentes/Icone/IconeCatalogo';
import { Lista } from '../../componentes/ListaDetalhe/ListaDetalhe';
import { Modal } from '../../componentes/Modal/Modal';
import { Painel } from '../../componentes/Painel/Painel';
import { Selecao } from '../../componentes/Selecao/Selecao';
import { useAgora, useDadosAplicacao } from '../../estado/DadosAplicacao';
import type { Local } from '../../nucleo/dados/contratos';
import { contextoAtual } from '../missoes/regras';
import { PainelMissoes } from '../missoes/PainelMissoes';
import {
  assinaturaPendentes,
  arquivarLocal,
  definirCasa,
  excluirLocal,
  linkMapsValido,
  pendentesEspecificas,
  reativarLocal,
  referenciasLocal,
} from './regras';
import { FormularioLocal } from './Formularios';
import { GerenciarCategorias } from './GerenciarCategorias';
import estilos from './Locais.module.css';

type Acao = 'novo' | 'editar' | 'arquivar' | 'reativar' | 'excluir' | 'casa' | 'retirarCasa';
type Dialogo = {
  acao: Acao;
  local?: Local;
  assinatura: string;
  casaEsperada?: string;
  quantidade: number;
};
const titulos: Record<Acao, string> = {
  novo: 'Novo local',
  editar: 'Editar local',
  arquivar: 'Arquivar local',
  reativar: 'Reativar local',
  excluir: 'Excluir local',
  casa: 'Definir como Casa',
  retirarCasa: 'Retirar definição de Casa',
};

export function TelaLocais() {
  const { envelope, alterar, ocupado, falha } = useDadosAplicacao();
  const agora = useAgora();
  const [aba, setAba] = useState<'locais' | 'categorias'>('locais');
  const [arquivados, setArquivados] = useState(false);
  const [tipo, setTipo] = useState('');
  const [categoria, setCategoria] = useState('');
  const [id, setId] = useState<string>();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [destino, setDestino] = useState('');
  const [mensagem, setMensagem] = useState('');
  if (!envelope)
    return (
      <div className={estilos.tela}>
        <h1>Locais</h1>
        <p>{falha ? 'Não foi possível carregar os dados.' : 'Carregando locais…'}</p>
      </div>
    );
  const dados = envelope.dados;
  const locais = Object.values(dados.locais);
  const selecionado = id ? dados.locais[id] : undefined;
  const localCategoria = selecionado && dados.categoriasLocais[selecionado.categoriaId];
  const casa = dados.configuracoes.casaId;
  const bloqueado = ocupado || !!falha;
  const referencias = selecionado ? referenciasLocal(dados, selecionado.id, agora) : 0;
  function abrir(acao: Acao, local?: Local) {
    setDestino('');
    setMensagem('');
    setDialogo({
      acao,
      local: local ? structuredClone(local) : undefined,
      assinatura: local ? assinaturaPendentes(dados, local.id) : '',
      casaEsperada: casa,
      quantidade: local ? pendentesEspecificas(dados, local.id).length : 0,
    });
  }
  async function confirmar() {
    if (!dialogo?.local) return;
    const l = dialogo.local;
    const r = await alterar((d) => {
      const ctx = contextoAtual();
      switch (dialogo.acao) {
        case 'arquivar':
          arquivarLocal(d, l.id, l.revisao, dialogo.assinatura, destino, ctx, dialogo.casaEsperada);
          break;
        case 'reativar':
          reativarLocal(d, l.id, l.revisao, ctx);
          break;
        case 'excluir':
          excluirLocal(d, l.id, l.revisao, ctx);
          break;
        case 'casa':
          definirCasa(d, l.id, l.revisao, dialogo.casaEsperada);
          break;
        case 'retirarCasa':
          definirCasa(d, undefined, undefined, dialogo.casaEsperada);
          break;
      }
    });
    if (r.ok) {
      if (dialogo.acao === 'arquivar' || dialogo.acao === 'reativar') {
        setArquivados(dialogo.acao === 'arquivar');
        setId(undefined);
      }
      if (dialogo.acao === 'excluir') setId(undefined);
      setDialogo(null);
    } else setMensagem(r.mensagem);
  }
  return (
    <div className={estilos.tela}>
      <h1>Locais</h1>
      <div className={estilos.acoes} role="group" aria-label="Seções de locais">
        <Botao selecionado={aba === 'locais'} onClick={() => setAba('locais')}>
          Locais cadastrados
        </Botao>
        <Botao selecionado={aba === 'categorias'} onClick={() => setAba('categorias')}>
          Categorias
        </Botao>
      </div>
      {aba === 'categorias' ? (
        <GerenciarCategorias dados={dados} />
      ) : (
        <div className={estilos.colunas}>
          <Painel titulo="Locais cadastrados">
            <div className={estilos.pilha}>
              <Botao
                data-comando-adicional=""
                variante="primario"
                disabled={bloqueado}
                onClick={() => abrir('novo')}
              >
                Novo local
              </Botao>
              <div className={estilos.acoes} role="group" aria-label="Situação dos locais">
                <Botao
                  selecionado={!arquivados}
                  onClick={() => {
                    setArquivados(false);
                    setId(undefined);
                  }}
                >
                  Ativos
                </Botao>
                <Botao
                  selecionado={arquivados}
                  onClick={() => {
                    setArquivados(true);
                    setId(undefined);
                  }}
                >
                  Arquivados
                </Botao>
              </div>
              <div className={estilos.duas}>
                <Selecao
                  rotulo="Tipo de local"
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value);
                    setId(undefined);
                  }}
                  opcoes={[
                    { valor: '', rotulo: 'Todos' },
                    { valor: 'fixo', rotulo: 'Fixos' },
                    { valor: 'temporario', rotulo: 'Temporários' },
                  ]}
                />
                <Selecao
                  rotulo="Filtrar categoria"
                  value={categoria}
                  onChange={(e) => {
                    setCategoria(e.target.value);
                    setId(undefined);
                  }}
                  opcoes={[
                    { valor: '', rotulo: 'Todas' },
                    ...Object.values(dados.categoriasLocais).map((c) => ({
                      valor: c.id,
                      rotulo: c.nome,
                    })),
                  ]}
                />
              </div>
              <Lista
                itens={locais
                  .filter(
                    (l) =>
                      !!l.arquivadoEm === arquivados &&
                      (!tipo || l.tipo === tipo) &&
                      (!categoria || l.categoriaId === categoria),
                  )
                  .map((l) => {
                    const c = dados.categoriasLocais[l.categoriaId];
                    return {
                      id: l.id,
                      nome: l.nome,
                      icone: <IconeCatalogo icone={l.icone ?? c?.icone} cor={l.cor ?? c?.cor} />,
                      resumo: [
                        l.id === casa ? 'Casa' : null,
                        l.tipo === 'fixo' ? 'Fixo' : 'Temporário',
                        c?.nome,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                      detalhe: l.descricao ?? '',
                    };
                  })}
                escolhido={id}
                aoEscolher={setId}
                textoVazio="Nenhum local nesta seleção."
              />
            </div>
          </Painel>
          {selecionado && (
            <div className={estilos.pilha}>
              <Painel titulo={selecionado.nome}>
                <div className={estilos.detalhes}>
                  <div className={estilos.preview}>
                    <IconeCatalogo
                      icone={selecionado.icone ?? localCategoria?.icone}
                      cor={selecionado.cor ?? localCategoria?.cor}
                    />
                    {localCategoria?.nome} · {selecionado.tipo === 'fixo' ? 'Fixo' : 'Temporário'}
                    {selecionado.arquivadoEm ? ' · Arquivado' : ''}
                    {casa === id ? ' · Casa' : ''}
                  </div>
                  {selecionado.descricao && <p>{selecionado.descricao}</p>}
                  {selecionado.endereco && <p>{selecionado.endereco}</p>}
                  <p className={estilos.info}>
                    Coordenadas: {selecionado.coordenadas.latitude},{' '}
                    {selecionado.coordenadas.longitude}
                  </p>
                  {selecionado.urlMaps && linkMapsValido(selecionado.urlMaps) && (
                    <a href={selecionado.urlMaps} target="_blank" rel="noopener noreferrer">
                      Abrir no Google Maps (externo)
                    </a>
                  )}
                  <div className={estilos.acoes}>
                    <Botao
                      data-comando-secundario=""
                      disabled={bloqueado}
                      onClick={() => abrir('editar', selecionado)}
                    >
                      Editar local
                    </Botao>
                    {!selecionado.arquivadoEm && selecionado.tipo === 'fixo' && (
                      <Botao
                        disabled={bloqueado}
                        onClick={() => abrir(casa === id ? 'retirarCasa' : 'casa', selecionado)}
                      >
                        {casa === id ? 'Retirar definição de Casa' : 'Definir como Casa'}
                      </Botao>
                    )}
                    <Botao
                      disabled={bloqueado}
                      onClick={() =>
                        abrir(selecionado.arquivadoEm ? 'reativar' : 'arquivar', selecionado)
                      }
                    >
                      {selecionado.arquivadoEm ? 'Reativar local' : 'Arquivar local'}
                    </Botao>
                    <Botao
                      disabled={bloqueado || referencias > 0 || casa === id}
                      onClick={() => abrir('excluir', selecionado)}
                    >
                      Excluir local
                    </Botao>
                  </div>
                  {(referencias > 0 || casa === id) && (
                    <p className={estilos.info}>
                      Para preservar os vínculos, arquive o local em vez de excluí-lo. Casa deve ser
                      redefinida antes da exclusão.
                    </p>
                  )}
                  {selecionado.tipo === 'temporario' && !selecionado.arquivadoEm && (
                    <p className={estilos.info}>
                      Arquive este local quando não precisar mais dele.
                    </p>
                  )}
                </div>
              </Painel>
              <PainelMissoes key={selecionado.id} contextoLocalId={selecionado.id} />
            </div>
          )}
        </div>
      )}
      <Modal
        aberto={!!dialogo}
        titulo={dialogo ? titulos[dialogo.acao] : ''}
        aoFechar={() => setDialogo(null)}
        bloqueado={ocupado}
        amplo={dialogo?.acao === 'novo' || dialogo?.acao === 'editar'}
        rotuloFechar="Cancelar"
      >
        {dialogo &&
          (dialogo.acao === 'novo' || dialogo.acao === 'editar' ? (
            <FormularioLocal
              dados={dados}
              anterior={dialogo.local}
              aoSalvar={(salvo) => {
                setId(salvo);
                setArquivados(!!dialogo.local?.arquivadoEm);
                setTipo('');
                setCategoria('');
                setDialogo(null);
              }}
            />
          ) : (
            <div className={estilos.pilha}>
              <p>{dialogo.local?.nome}</p>
              {dialogo.acao === 'arquivar' && (
                <>
                  <p>
                    O local será ocultado dos locais ativos. Missões concluídas e histórico
                    permanecem associados a ele.
                    {dialogo.casaEsperada === dialogo.local?.id
                      ? ' A definição de Casa será removida.'
                      : ''}
                  </p>
                  {dialogo.quantidade > 0 && (
                    <Selecao
                      rotulo={`Destino de ${dialogo.quantidade} missão(ões) pendente(s)`}
                      required
                      textoVazio="Escolha o destino"
                      value={destino}
                      onChange={(e) => setDestino(e.target.value)}
                      opcoes={[
                        { valor: 'nenhum', rotulo: 'Sem localização' },
                        ...locais
                          .filter((l) => !l.arquivadoEm && l.id !== dialogo.local?.id)
                          .map((l) => ({ valor: 'local:' + l.id, rotulo: 'Local: ' + l.nome })),
                        ...Object.values(dados.categoriasLocais)
                          .filter((c) => !c.arquivadoEm)
                          .map((c) => ({
                            valor: 'categoriaLocal:' + c.id,
                            rotulo: 'Categoria de local: ' + c.nome,
                          })),
                      ]}
                    />
                  )}
                </>
              )}
              {dialogo.acao === 'casa' && (
                <p>
                  {dialogo.casaEsperada
                    ? 'A Casa atual perderá apenas a definição de Casa. O local anterior e suas missões continuarão disponíveis.'
                    : 'Este local fixo se tornará Casa.'}
                </p>
              )}
              {dialogo.acao === 'retirarCasa' && (
                <p>O local e suas missões continuarão cadastrados.</p>
              )}
              {dialogo.acao === 'excluir' && <p>O local será movido para a lixeira por 30 dias.</p>}
              {dialogo.acao === 'reativar' && <p>O local voltará a aparecer entre os ativos.</p>}
              {mensagem && <p role="alert">{mensagem}</p>}
              <Botao
                variante="primario"
                disabled={
                  bloqueado || (dialogo.acao === 'arquivar' && dialogo.quantidade > 0 && !destino)
                }
                onClick={() => void confirmar()}
              >
                {dialogo.acao === 'excluir'
                  ? 'Mover para lixeira'
                  : dialogo.acao === 'arquivar'
                    ? 'Confirmar arquivamento'
                    : 'Confirmar'}
              </Botao>
            </div>
          ))}
      </Modal>
    </div>
  );
}
