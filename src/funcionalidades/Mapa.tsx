import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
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
import { PainelRota } from './mapa/PainelRota';
import type { Rota } from './mapa/rotas';
import { GerenciarRegioes } from './mapa/GerenciarRegioes';
import { usePWA } from './pwa/PWA';
import {
  ativarRegiao,
  listarRegioes,
  regiaoAtivaId,
  verificarRegiao,
  type Regiao,
} from './mapa/offline';

const Cartografia = lazy(() => import('./mapa/MapaCartografico'));
type Foco = { pontos: Coordenadas[]; indice: number };
export function Mapa() {
  const { envelope, ocupado, falha } = useDadosAplicacao();
  const hoje = useHoje();
  const { online } = usePWA();
  const dados = envelope?.dados;
  const [rota, setRota] = useState<Rota>();
  const [abrirRota, setAbrirRota] = useState(false);
  const [regioes, setRegioes] = useState<Regiao[]>([]);
  const [ativa, setAtiva] = useState(regiaoAtivaId);
  const [carregandoRegioes, setCarregandoRegioes] = useState(true);
  const [erroRegioes, setErroRegioes] = useState('');
  const [gerenciar, setGerenciar] = useState(false);
  useEffect(() => {
    let vivo = true;
    void listarRegioes()
      .then(
        (r) => {
          if (vivo) setRegioes(r);
        },
        () => {
          if (vivo) setErroRegioes('Mapas offline indisponíveis neste navegador.');
        },
      )
      .finally(() => {
        if (vivo) setCarregandoRegioes(false);
      });
    return () => {
      vivo = false;
    };
  }, []);
  const atualizarRegioes = async () => {
    try {
      setRegioes(await listarRegioes());
      setErroRegioes('');
    } catch {
      setErroRegioes('Não foi possível ler os mapas salvos.');
    }
  };
  const selecionarRegiao = (id: string) => {
    try {
      ativarRegiao(id);
      setAtiva(id);
      setRota(undefined);
      setAbrirRota(false);
      setFoco(undefined);
    } catch {
      setErroRegioes('Não foi possível gravar a preferência de mapa.');
    }
  };
  const regiao = regioes.find((r) => r.id === ativa);
  const [validacaoRegiao, setValidacaoRegiao] = useState<{ regiao: Regiao; ok: boolean }>();
  useEffect(() => {
    if (!regiao) return;
    let vivo = true;
    void verificarRegiao(regiao).then(
      (ok) => {
        if (vivo) setValidacaoRegiao({ regiao, ok });
      },
      () => {
        if (vivo) setValidacaoRegiao({ regiao, ok: false });
      },
    );
    return () => {
      vivo = false;
    };
  }, [regiao]);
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
    setRota(undefined);
    setAbrirRota(false);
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
        {(carregandoRegioes && (ativa || !online)) ||
        (regiao && validacaoRegiao?.regiao !== regiao) ? (
          <div className={estilos.aviso}>Carregando região offline…</div>
        ) : ativa && !regiao ? (
          <div className={estilos.aviso}>
            Região offline indisponível. Escolha outra região ou volte ao mapa online.
          </div>
        ) : regiao && !validacaoRegiao?.ok ? (
          <div className={estilos.aviso} role="alert">
            Região offline incompleta. Em Gerenciar regiões, remova-a e baixe novamente. Suas
            missões e locais estão preservados.
          </div>
        ) : !online && !regiao ? (
          <div className={estilos.aviso} role="status">
            Sem internet. Selecione uma região baixada em Mapas offline para ver a cartografia.
            Missões e locais continuam disponíveis.
          </div>
        ) : (
          <Cartografia
            key={regiao?.id ?? 'online'}
            regiao={regiao}
            rota={rota}
            locais={locais}
            casa={casa?.coordenadas}
            ponto={ponto}
            selecionado={local?.id}
            foco={foco}
            aoPonto={(p) => {
              setRota(undefined);
              setAbrirRota(false);
              setLocalId(undefined);
              setPonto(p);
            }}
            aoLocal={escolherLocal}
          />
        )}
      </Suspense>
      <div className={estilos.sobreposto}>
        <div className={estilos.lateral} data-painel-mapa="">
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
                      setRota(undefined);
                      setAbrirRota(false);
                      setLocalId(undefined);
                    }}
                  />
                  <Botao
                    selecionado={soMissoes}
                    onClick={() => {
                      setSoMissoes((v) => !v);
                      setRota(undefined);
                      setAbrirRota(false);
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
                      else {
                        setLocalId(undefined);
                        setRota(undefined);
                        setAbrirRota(false);
                      }
                    }}
                  />
                </>
              )}
              {(local || ponto) && (
                <>
                  <strong>{local?.nome ?? ponto?.nome ?? 'Ponto selecionado'}</strong>
                  {regiao &&
                    (() => {
                      const destino = local?.coordenadas ?? ponto!;
                      const [o, s, l, n] = regiao.limites;
                      return (
                        (destino.longitude < o ||
                          destino.longitude > l ||
                          destino.latitude < s ||
                          destino.latitude > n) && (
                          <p role="status">
                            Este ponto está fora da região baixada. Use outra região ou volte ao
                            mapa online.
                          </p>
                        )
                      );
                    })()}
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
                      <Botao
                        disabled={bloqueado}
                        data-comando-adicional=""
                        onClick={() => setEditor('missao')}
                      >
                        Nova missão neste ponto
                      </Botao>
                    </>
                  )}
                  <Botao
                    data-foco-acoes-mapa=""
                    selecionado={abrirRota}
                    onClick={() => {
                      setAbrirRota((v) => !v);
                      setRota(undefined);
                    }}
                  >
                    Traçar rota
                  </Botao>
                  {abrirRota && (local || ponto) && (
                    <PainelRota
                      key={local?.id ?? 'ponto'}
                      destino={local?.coordenadas ?? ponto!}
                      locais={Object.values(dados?.locais ?? {}).filter((l) => !l.arquivadoEm)}
                      rota={rota}
                      aoRota={setRota}
                      offline={!!ativa}
                    />
                  )}
                  <Botao
                    variante="discreto"
                    data-comando-voltar=""
                    onClick={() => {
                      setRota(undefined);
                      setAbrirRota(false);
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
          <Painel titulo="Mapas offline" recolhivel>
            <div className={estilos.pilha}>
              {ativa && <strong>Offline · {regiao?.nome ?? 'Região indisponível'}</strong>}
              {!online &&
                !ativa &&
                regioes.map((r) => (
                  <Botao key={r.id} onClick={() => selecionarRegiao(r.id)}>
                    Usar offline: {r.nome}
                  </Botao>
                ))}
              <Botao selecionado={gerenciar} onClick={() => setGerenciar((v) => !v)}>
                {gerenciar ? 'Ocultar regiões' : 'Gerenciar regiões'}
              </Botao>
              {gerenciar && (
                <GerenciarRegioes
                  centro={local?.coordenadas ?? ponto ?? casa?.coordenadas}
                  regioes={regioes}
                  ativa={ativa}
                  aoAtivar={selecionarRegiao}
                  aoAtualizar={atualizarRegioes}
                  erro={erroRegioes}
                />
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
