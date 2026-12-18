import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { IconeCatalogo } from '../../componentes/Icone/IconeCatalogo';
import { Lista } from '../../componentes/ListaDetalhe/ListaDetalhe';
import { Painel } from '../../componentes/Painel/Painel';
import { Modal } from '../../componentes/Modal/Modal';
import { useAgora, useDadosAplicacao } from '../../estado/DadosAplicacao';
import type { Dados } from '../../nucleo/dados/contratos';
import { contextoAtual } from '../missoes/regras';
import {
  categoriasDe,
  alterarArquivoCategoria,
  excluirCategoria,
  referenciasCategoria,
  type Categoria,
  type ColecaoCategoria,
} from './regras';
import { FormularioCategoria } from './Formularios';
import estilos from './Locais.module.css';
type Dialogo = {
  acao: 'editar' | 'nova' | 'arquivar' | 'reativar' | 'excluir';
  categoria?: Categoria;
};
export function GerenciarCategorias({ dados }: { dados: Dados }) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const agora = useAgora();
  const [colecao, setColecao] = useState<ColecaoCategoria>('categoriasMissoes');
  const [verArquivadas, setVerArquivadas] = useState(false);
  const [id, setId] = useState<string>();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [mensagem, setMensagem] = useState('');
  const categorias = categoriasDe(dados, colecao, new Date(agora).toISOString());
  const selecionada = categorias.find((c) => c.id === id);
  const referencias = selecionada ? referenciasCategoria(dados, colecao, selecionada.id, agora) : 0;
  const ultima =
    !!selecionada &&
    !selecionada.arquivadoEm &&
    categorias.filter((c) => !c.arquivadoEm).length === 1;
  const bloqueado = ocupado || !!falha;
  const abrir = (acao: Dialogo['acao'], categoria?: Categoria) => {
    setMensagem('');
    setDialogo({ acao, categoria: categoria ? structuredClone(categoria) : undefined });
  };
  async function confirmar() {
    if (!dialogo?.categoria) return;
    const { id, revisao } = dialogo.categoria;
    const r = await alterar((d) => {
      if (dialogo.acao === 'excluir') excluirCategoria(d, colecao, id, revisao, contextoAtual());
      else
        alterarArquivoCategoria(
          d,
          colecao,
          id,
          revisao,
          dialogo.acao === 'arquivar',
          contextoAtual(),
        );
    });
    if (r.ok) {
      setDialogo(null);
      setId(undefined);
      if (dialogo.acao !== 'excluir') setVerArquivadas(dialogo.acao === 'arquivar');
    } else setMensagem(r.mensagem);
  }
  return (
    <div className={estilos.pilha}>
      <div role="group" aria-label="Tipo de categoria" className={estilos.acoes}>
        <Botao
          selecionado={colecao === 'categoriasMissoes'}
          onClick={() => {
            setColecao('categoriasMissoes');
            setId(undefined);
          }}
        >
          Categorias de missão
        </Botao>
        <Botao
          selecionado={colecao === 'categoriasLocais'}
          onClick={() => {
            setColecao('categoriasLocais');
            setId(undefined);
          }}
        >
          Categorias de local
        </Botao>
      </div>
      <div className={estilos.colunas}>
        <Painel
          titulo={colecao === 'categoriasMissoes' ? 'Categorias de missão' : 'Categorias de local'}
        >
          <div className={estilos.pilha}>
            <Botao
              data-comando-adicional=""
              variante="primario"
              disabled={bloqueado}
              onClick={() => abrir('nova')}
            >
              Nova categoria
            </Botao>
            <div className={estilos.acoes} role="group" aria-label="Situação das categorias">
              <Botao
                selecionado={!verArquivadas}
                onClick={() => {
                  setVerArquivadas(false);
                  setId(undefined);
                }}
              >
                Ativas
              </Botao>
              <Botao
                selecionado={verArquivadas}
                onClick={() => {
                  setVerArquivadas(true);
                  setId(undefined);
                }}
              >
                Arquivadas
              </Botao>
            </div>
            <Lista
              itens={categorias
                .filter((c) => !!c.arquivadoEm === verArquivadas)
                .map((c) => ({
                  id: c.id,
                  nome: c.nome,
                  icone: <IconeCatalogo icone={c.icone} cor={c.cor} />,
                  resumo: c.arquivadoEm ? 'Arquivada' : 'Ativa',
                  detalhe: '',
                }))}
              escolhido={id}
              aoEscolher={setId}
              textoVazio="Nenhuma categoria nesta situação."
            />
          </div>
        </Painel>
        {selecionada && (
          <Painel titulo={selecionada.nome}>
            <div className={estilos.pilha}>
              <div className={estilos.preview}>
                <IconeCatalogo icone={selecionada.icone} cor={selecionada.cor} />
                {selecionada.cor}
              </div>
              <p>{referencias} vínculo(s) existente(s), incluindo registros restauráveis.</p>
              <div className={estilos.acoes}>
                <Botao
                  data-comando-secundario=""
                  disabled={bloqueado}
                  onClick={() => abrir('editar', selecionada)}
                >
                  Editar categoria
                </Botao>
                <Botao
                  disabled={bloqueado || ultima}
                  onClick={() =>
                    abrir(selecionada.arquivadoEm ? 'reativar' : 'arquivar', selecionada)
                  }
                >
                  {selecionada.arquivadoEm ? 'Reativar categoria' : 'Arquivar categoria'}
                </Botao>
                <Botao
                  disabled={bloqueado || ultima || referencias > 0}
                  onClick={() => abrir('excluir', selecionada)}
                >
                  Excluir categoria
                </Botao>
              </div>
              {ultima && <p className={estilos.info}>Mantenha pelo menos uma categoria ativa.</p>}
              {referencias > 0 && (
                <p className={estilos.info}>
                  Categorias em uso podem ser arquivadas, mas não excluídas. Os vínculos existentes
                  são preservados.
                </p>
              )}
            </div>
          </Painel>
        )}
      </div>
      <Modal
        aberto={!!dialogo}
        titulo={
          dialogo?.acao === 'nova'
            ? 'Nova categoria'
            : dialogo?.acao === 'editar'
              ? 'Editar categoria'
              : dialogo?.acao === 'excluir'
                ? 'Excluir categoria'
                : dialogo?.acao === 'arquivar'
                  ? 'Arquivar categoria'
                  : 'Reativar categoria'
        }
        aoFechar={() => setDialogo(null)}
        bloqueado={ocupado}
        amplo={dialogo?.acao === 'nova' || dialogo?.acao === 'editar'}
        rotuloFechar="Cancelar"
      >
        {dialogo &&
          (dialogo.acao === 'nova' || dialogo.acao === 'editar' ? (
            <FormularioCategoria
              dados={dados}
              colecao={colecao}
              anterior={dialogo.categoria}
              aoSalvar={(salvo) => {
                setDialogo(null);
                setId(salvo);
                setVerArquivadas(!!dialogo.categoria?.arquivadoEm);
              }}
            />
          ) : (
            <div className={estilos.pilha}>
              <p>
                {dialogo.categoria?.nome} —{' '}
                {dialogo.acao === 'excluir'
                  ? 'O registro ficará disponível na lixeira por 30 dias.'
                  : dialogo.acao === 'arquivar'
                    ? 'Vínculos existentes serão preservados; a categoria não estará disponível para novos vínculos.'
                    : 'A categoria poderá receber novos vínculos.'}
              </p>
              {mensagem && <p role="alert">{mensagem}</p>}
              <Botao variante="primario" disabled={bloqueado} onClick={() => void confirmar()}>
                {dialogo.acao === 'excluir'
                  ? 'Mover para lixeira'
                  : dialogo.acao === 'arquivar'
                    ? 'Confirmar arquivamento'
                    : 'Confirmar reativação'}
              </Botao>
            </div>
          ))}
      </Modal>
    </div>
  );
}
