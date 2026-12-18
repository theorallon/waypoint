import { lazy, Suspense, useMemo, useState } from 'react';
import { Botao } from '../componentes/Botao/Botao';
import { Painel } from '../componentes/Painel/Painel';
import { Modal } from '../componentes/Modal/Modal';
import { Selecao } from '../componentes/Selecao/Selecao';
import { PainelMissoes } from './missoes/PainelMissoes';
import { FormularioLocal } from './locais/Formularios';
import { FormularioMissao } from './missoes/FormularioMissao';
import { categoriasDe } from './locais/regras';
import { useDadosAplicacao, useHoje } from '../estado/DadosAplicacao';
import { locaisDaMissao, marcadores, type PontoCartografico } from './mapa/seletores';
import type { Coordenadas } from './mapa/coordenadas';
import estilos from './Mapa.module.css';

const Cartografia = lazy(() => import('./mapa/MapaCartografico'));
type Foco = { pontos: Coordenadas[]; indice: number };
export function Mapa() {
  const { envelope, ocupado, falha } = useDadosAplicacao();
  const hoje = useHoje();
  const dados = envelope?.dados;
  const [localId, setLocalId] = useState<string>();
  const [ponto, setPonto] = useState<PontoCartografico>();
  const [foco, setFoco] = useState<Foco>();
  const [categoria, setCategoria] = useState('');
  const [soMissoes, setSoMissoes] = useState(false);
  const [editor, setEditor] = useState<'local' | 'missao'>();
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const locais = useMemo(
    () => (dados ? marcadores(dados, hoje, categoria, soMissoes) : []),
    [dados, hoje, categoria, soMissoes],
  );
  const local =
    localId && dados?.locais[localId] && !dados.locais[localId].arquivadoEm
      ? dados.locais[localId]
      : undefined;
  const casa = dados?.configuracoes.casaId ? dados.locais[dados.configuracoes.casaId] : undefined;
  const categorias = dados
    ? categoriasDe(dados, 'categoriasLocais', new Date().toISOString()).filter(
        (c) => !c.arquivadoEm,
      )
    : [];
  const categoriaPOI = ponto?.categoriaSugerida
    ? categorias.find(
        (c) =>
          c.nome.toLocaleLowerCase('pt-BR') === ponto.categoriaSugerida?.toLocaleLowerCase('pt-BR'),
      )
    : undefined;
  const bloqueado = ocupado || !!falha || !dados;
  const centralizar = (pontos: Coordenadas[]) =>
    setFoco((a) => ({ pontos, indice: (a?.indice ?? 0) + 1 }));
  const escolherLocal = (id: string) => {
    if (!dados?.locais[id]) return;
    setLocalId(id);
    setPonto(undefined);
    centralizar([dados.locais[id].coordenadas]);
  };
  return (
    <div className={estilos.tela}>
      <h1 className={estilos.titulo}>Mapa</h1>
      <Suspense
        fallback={
          <div className={estilos.aviso}>
            Carregando mapa real…{' '}
            <Botao disabled aria-label="Aproximar">
              +
            </Botao>
          </div>
        }
      >
        <Cartografia
          locais={locais}
          casa={casa?.coordenadas}
          ponto={ponto}
          selecionado={local?.id}
          foco={foco}
          aoPonto={(p) => {
            setLocalId(undefined);
            setPonto(p);
          }}
          aoLocal={escolherLocal}
        />
      </Suspense>
      <div className={estilos.sobreposto}>
        <div className={estilos.lateral}>
          <PainelMissoes
            key={local?.id ?? categoriaPOI?.id ?? 'geral'}
            sobreMapa
            classeLista={estilos.missoes}
            classeDetalhe={estilos.detalhe}
            contextoLocalId={local?.id}
            contextoCategoriaLocalId={categoriaPOI?.id}
            aoSelecionarMissao={(m) => {
              if (local) centralizar([local.coordenadas]);
              else if (categoriaPOI && ponto) centralizar([ponto]);
              else if (dados) centralizar(locaisDaMissao(dados, m).map((l) => l.coordenadas));
            }}
          />
          <Painel titulo="Mapa e locais" recolhivel>
            <div className={estilos.pilha}>
              <Botao onClick={() => setMostrarFiltros((v) => !v)} selecionado={mostrarFiltros}>
                Filtros e locais
              </Botao>
              {mostrarFiltros && (
                <>
                  <Selecao
                    rotulo="Categoria de local"
                    value={categoria}
                    opcoes={[
                      { valor: '', rotulo: 'Todas' },
                      ...categorias.map((c) => ({ valor: c.id, rotulo: c.nome })),
                    ]}
                    onChange={(e) => {
                      setCategoria(e.target.value);
                      setLocalId(undefined);
                    }}
                  />
                  <Botao
                    selecionado={soMissoes}
                    onClick={() => {
                      setSoMissoes((v) => !v);
                      setLocalId(undefined);
                    }}
                  >
                    Somente locais com missões
                  </Botao>
                  <Selecao
                    rotulo="Ir para local"
                    value={local?.id ?? ''}
                    opcoes={[
                      { valor: '', rotulo: 'Selecione um local' },
                      ...locais.map((l) => ({ valor: l.id, rotulo: l.nome })),
                    ]}
                    onChange={(e) => {
                      if (e.target.value) escolherLocal(e.target.value);
                      else setLocalId(undefined);
                    }}
                  />
                </>
              )}
              {(local || ponto) && (
                <>
                  <strong>{local?.nome ?? ponto?.nome ?? 'Ponto selecionado'}</strong>
                  {local && (
                    <span>
                      {dados?.categoriasLocais[local.categoriaId]?.nome} ·{' '}
                      {local.tipo === 'fixo' ? 'Fixo' : 'Temporário'}
                    </span>
                  )}
                  {ponto && (
                    <>
                      <span>
                        {ponto.latitude.toFixed(5)}, {ponto.longitude.toFixed(5)}
                      </span>
                      {categoriaPOI && <span>POI cartográfico · {categoriaPOI.nome}</span>}
                      <Botao disabled={bloqueado} onClick={() => setEditor('local')}>
                        Cadastrar este local
                      </Botao>
                      <Botao disabled={bloqueado} onClick={() => setEditor('missao')}>
                        Nova missão neste ponto
                      </Botao>
                    </>
                  )}
                  <Botao
                    variante="discreto"
                    onClick={() => {
                      setLocalId(undefined);
                      setPonto(undefined);
                    }}
                  >
                    Mostrar todas as missões
                  </Botao>
                </>
              )}
              {!local && !ponto && (
                <span className={estilos.ajuda}>Selecione um ponto no mapa ou um marcador.</span>
              )}
            </div>
          </Painel>
        </div>
      </div>
      {dados && (
        <Modal
          aberto={!!editor}
          titulo={editor === 'local' ? 'Novo local no mapa' : 'Nova missão no mapa'}
          amplo
          bloqueado={ocupado}
          aoFechar={() => setEditor(undefined)}
          rotuloFechar="Cancelar"
        >
          {editor === 'local' && ponto && (
            <FormularioLocal
              dados={dados}
              pontoInicial={ponto}
              aoSalvar={(id) => {
                setEditor(undefined);
                setLocalId(id);
                setPonto(undefined);
              }}
            />
          )}
          {editor === 'missao' && ponto && (
            <FormularioMissao
              dados={dados}
              pontoInicial={ponto}
              aoSalvar={() => {
                setEditor(undefined);
                setPonto(undefined);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
