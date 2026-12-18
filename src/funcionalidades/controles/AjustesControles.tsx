import { useEffect, useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Modal } from '../../componentes/Modal/Modal';
import { Selecao } from '../../componentes/Selecao/Selecao';
import {
  CATALOGO,
  comandoDaEntrada,
  padroes,
  remapear,
  rotuloEntrada,
  type Alteracao,
  type Comando,
  type Contexto,
  type Dispositivo,
} from './comandos';
import { useControles } from './ProvedorControles';
import estilos from './Controles.module.css';
type Alvo = Omit<Alteracao, 'entrada'>;
export function AjustesControles() {
  const api = useControles();
  const [aberto, setAberto] = useState(false);
  const [contexto, setContexto] = useState<Contexto>('menu');
  const [alvo, setAlvo] = useState<Alvo>();
  const [entrada, setEntrada] = useState('');
  const [restaurar, setRestaurar] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  // Garanta que sair da tela nunca deixe a próxima entrada sendo capturada.
  const capturar = api.capturar;
  useEffect(() => () => capturar(undefined), [capturar]);
  function cancelar() {
    api.capturar(undefined);
    setAlvo(undefined);
    setEntrada('');
    setErro('');
  }
  function iniciar(comando: Comando, tipo: Dispositivo, slot: number) {
    setAlvo({ contexto, comando, tipo, slot });
    setEntrada('');
    setErro('');
    api.capturar({ tipo, aoCapturar: setEntrada });
  }
  function aplicar() {
    if (!alvo || !entrada) return;
    try {
      const novo = remapear(api.mapeamentos, { ...alvo, entrada });
      if (api.salvar(novo)) {
        cancelar();
        setMensagem('Comando salvo neste dispositivo.');
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível remapear.');
    }
  }
  const outro =
    alvo && entrada
      ? comandoDaEntrada(api.mapeamentos, alvo.contexto, alvo.tipo, entrada)
      : undefined;
  return (
    <div className={estilos.config}>
      <div className={estilos.diagnostico}>
        <strong>
          {api.controle.conectado
            ? 'Controle conectado'
            : api.controle.disponivel
              ? 'Nenhum controle detectado'
              : 'Gamepad API indisponível'}
        </strong>
        <p className={estilos.status}>
          {api.controle.conectado
            ? (api.controle.padrao
                ? 'Layout padrão Xbox reconhecido.'
                : 'Layout não padrão: confira e remapeie os índices físicos.') +
              ' ' +
              api.controle.botoes +
              ' botões · ' +
              api.controle.eixos +
              ' eixos.'
            : 'Conecte o controle, pressione um botão com a página em foco e aguarde.'}
        </p>
        {api.controle.conectado && (
          <small>Entrada física: {api.controle.ultimaFisica || '—'}</small>
        )}
      </div>
      {api.aviso && <p role="alert">{api.aviso}</p>}
      <Botao onClick={() => setAberto(true)}>Configurar controle e teclado</Botao>
      <Modal
        aberto={aberto}
        titulo="Comandos do WAYPOINT"
        amplo
        aoFechar={() => {
          cancelar();
          setRestaurar(false);
          setAberto(false);
        }}
      >
        <div className={estilos.pilha}>
          <p>
            Os comandos de menus e do mapa são independentes. A configuração fica neste navegador.
            Para alterar, escolha uma entrada e pressione a tecla, botão ou direção do analógico
            desejados.
          </p>
          <Selecao
            rotulo="Contexto dos comandos"
            value={contexto}
            onChange={(e) => setContexto(e.target.value as Contexto)}
            opcoes={[
              { valor: 'menu', rotulo: 'Menus e formulários' },
              { valor: 'mapa', rotulo: 'Mapa em foco' },
            ]}
          />
          <div className={estilos.comando}>
            <strong>Comando</strong>
            <strong>Controle</strong>
            <strong>Teclado</strong>
          </div>
          {(Object.keys(CATALOGO[contexto]) as Comando[]).map((cmd) => (
            <div key={cmd} className={estilos.comando}>
              <span>{CATALOGO[contexto][cmd]?.rotulo}</span>
              {(['controle', 'teclado'] as const).map((tipo) => (
                <div className={estilos.coluna} key={tipo}>
                  {[0, 1].map((slot) => {
                    const entradas = api.mapeamentos[contexto][cmd]?.[tipo] ?? [];
                    return (
                      <Botao
                        key={slot}
                        disabled={slot > entradas.length}
                        aria-label={
                          'Alterar ' +
                          CATALOGO[contexto][cmd]?.rotulo +
                          ' — ' +
                          tipo +
                          (slot ? ' alternativo' : ' principal')
                        }
                        onClick={() => iniciar(cmd, tipo, slot)}
                      >
                        {entradas[slot]
                          ? rotuloEntrada(entradas[slot], tipo)
                          : slot
                            ? 'Alternativa +'
                            : 'Definir +'}
                      </Botao>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
          {mensagem && <p role="status">{mensagem}</p>}
          <Botao onClick={() => setRestaurar(true)}>Restaurar todos os padrões</Botao>
        </div>
      </Modal>
      <Modal aberto={!!alvo} titulo="Remapear comando" aoFechar={cancelar} rotuloFechar="Cancelar">
        {alvo && (
          <div className={estilos.pilha}>
            <strong>
              {CATALOGO[alvo.contexto][alvo.comando]?.rotulo} · {alvo.tipo}
            </strong>
            {!entrada ? (
              <p>
                Solte os botões e pressione{' '}
                {alvo.tipo === 'controle' ? 'um botão ou incline um analógico' : 'a tecla desejada'}
                . Use mouse ou o outro dispositivo para cancelar.
              </p>
            ) : (
              <>
                <p>
                  Nova entrada: <strong>{rotuloEntrada(entrada, alvo.tipo)}</strong>
                </p>
                {outro && outro !== alvo.comando && (
                  <p>
                    A entrada já pertence a {CATALOGO[alvo.contexto][outro]?.rotulo}. Ao aplicar, as
                    entradas serão trocadas quando possível, sem deixar comandos obrigatórios
                    inacessíveis.
                  </p>
                )}
                <Botao variante="primario" onClick={aplicar}>
                  Aplicar remapeamento
                </Botao>
                <Botao onClick={() => iniciar(alvo.comando, alvo.tipo, alvo.slot)}>
                  Capturar outra entrada
                </Botao>
              </>
            )}
            {erro && <p role="alert">{erro}</p>}
          </div>
        )}
      </Modal>
      <Modal
        aberto={restaurar}
        titulo="Restaurar comandos padrão?"
        aoFechar={() => setRestaurar(false)}
        rotuloFechar="Cancelar"
      >
        <p>
          Somente os atalhos deste navegador serão restaurados. Missões, locais e mapas não serão
          alterados.
        </p>
        <Botao
          variante="primario"
          onClick={() => {
            if (api.salvar(padroes())) {
              setRestaurar(false);
              setMensagem('Padrões restaurados.');
            }
          }}
        >
          Confirmar restauração
        </Botao>
      </Modal>
    </div>
  );
}
export function IndicadoresComandos() {
  const { ultima, contexto, mapeamentos, controle } = useControles();
  const tipo = ultima === 'controle' ? 'controle' : 'teclado';
  const a = (c: Comando) => rotuloEntrada(mapeamentos[contexto][c]?.[tipo][0], tipo);
  const itens =
    contexto === 'mapa'
      ? [
          {
            rotulo: 'Mover',
            entrada: [a('moverEsquerda'), a('moverDireita'), a('moverCima'), a('moverBaixo')].join(
              ' ',
            ),
          },
          { rotulo: 'Zoom', entrada: a('zoomMenos') + ' / ' + a('zoomMais') },
          { rotulo: 'Selecionar', entrada: a('confirmar') },
          { rotulo: 'Centralizar', entrada: a('adicional') },
          { rotulo: 'Painel', entrada: a('alternarFoco') },
          { rotulo: 'Abas', entrada: a('abaAnterior') + ' / ' + a('abaSeguinte') },
        ]
      : [
          {
            rotulo: 'Navegar',
            entrada: [a('cima'), a('baixo'), a('esquerda'), a('direita')].join(' '),
          },
          { rotulo: 'Selecionar', entrada: a('confirmar') },
          { rotulo: 'Voltar', entrada: a('voltar') },
          { rotulo: 'Teclado virtual', entrada: a('editarCampo') },
          { rotulo: 'Mapa/painel', entrada: a('alternarFoco') },
          { rotulo: 'Abas', entrada: a('abaAnterior') + ' / ' + a('abaSeguinte') },
        ];
  return (
    <div className={estilos.atalhos} aria-label="Comandos ativos">
      <strong>
        {ultima === 'controle'
          ? controle.conectado
            ? 'Controle'
            : 'Controle desconectado'
          : ultima === 'toque'
            ? 'Toque'
            : ultima === 'mouse'
              ? 'Mouse / teclado'
              : 'Teclado'}{' '}
        · {contexto === 'mapa' ? 'Mapa' : 'Menus'}
      </strong>
      {itens.map((i) => (
        <span key={i.rotulo}>
          <kbd>{i.entrada}</kbd> {i.rotulo}
        </span>
      ))}
    </div>
  );
}
