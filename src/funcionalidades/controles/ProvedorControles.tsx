import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  CATALOGO,
  CHAVE_CONTROLES,
  carregarMapeamentos,
  comandoDaEntrada,
  EVENTO_MAPA,
  teclaFisica,
  validarMapeamentos,
  type Contexto,
  type Dispositivo,
  type EventoComando,
  type Mapeamentos,
} from './comandos';
import { criarLeitorGamepad, lerEntradas } from './gamepad';
import {
  alvoMapa,
  alvos,
  campoEditavel,
  contextoAtual,
  dialogoAtivo,
  focar,
  focoInicial,
  moverFoco,
  rolarFoco,
  visivel,
} from './foco';
import { EditorVirtual, type CampoVirtual } from './EditorVirtual';

type Ultima = 'controle' | 'teclado' | 'mouse' | 'toque';
type ControleInfo = {
  conectado: boolean;
  padrao: boolean;
  botoes: number;
  eixos: number;
  ultimaFisica: string;
  disponivel: boolean;
};
type Captura = { tipo: Dispositivo; aoCapturar: (entrada: string) => void };
type Api = {
  mapeamentos: Mapeamentos;
  aviso: string;
  ultima: Ultima;
  contexto: Contexto;
  controle: ControleInfo;
  salvar: (m: Mapeamentos) => boolean;
  capturar: (c?: Captura) => void;
};
const ContextoControles = createContext<Api | null>(null);
const INFO_INICIAL: ControleInfo = {
  conectado: false,
  padrao: false,
  botoes: 0,
  eixos: 0,
  ultimaFisica: '',
  disponivel: true,
};
const ABAS = ['/', '/missoes', '/calendario', '/locais', '/ajustes'];
const DIRECOES = ['cima', 'baixo', 'esquerda', 'direita', 'anteriorFoco', 'proximoFoco'] as const;
function alvoContextual(atributo: string, global = false) {
  const atual = document.activeElement;
  const dialogo = dialogoAtivo();
  const grupo = atual?.closest('[data-grupo-navegacao]');
  const procurar = (root: ParentNode) =>
    [...root.querySelectorAll<HTMLElement>('[' + atributo + ']')].find(visivel);
  return dialogo
    ? procurar(dialogo)
    : ((grupo ? procurar(grupo) : undefined) ??
        (global ? procurar(document.querySelector('main') ?? document) : undefined));
}
function cancelarDialogo(d: HTMLDialogElement) {
  d.dispatchEvent(new Event('cancel', { cancelable: true }));
}
function alvoEditavel() {
  const a = document.activeElement;
  return campoEditavel(a) ? a : undefined;
}
export function ProvedorControles({ children }: { children: ReactNode }) {
  const [inicial] = useState(carregarMapeamentos);
  const [mapeamentos, setMapeamentos] = useState(inicial.mapa);
  const [aviso, setAviso] = useState(inicial.aviso);
  const [ultima, setUltima] = useState<Ultima>('teclado');
  const [contexto, setContexto] = useState<Contexto>('menu');
  const [controle, setControle] = useState(INFO_INICIAL);
  const [campo, setCampo] = useState<CampoVirtual>();
  const captura = useRef<Captura | undefined>(undefined);
  const capturaArmada = useRef(false);
  const leitura = useRef(criarLeitorGamepad());
  const navegar = useNavigate();
  const local = useLocation();
  const rotaPendente = useRef(false);
  const mapaAtual = useRef(mapeamentos);
  const atual = useRef({ navegar, pathname: local.pathname });
  const origemEditor = useRef<CampoVirtual | undefined>(undefined);
  useEffect(() => {
    atual.current = { navegar, pathname: local.pathname };
  }, [navegar, local.pathname]);
  useEffect(() => {
    if (!rotaPendente.current) return;
    rotaPendente.current = false;
    const quadro = requestAnimationFrame(() => {
      focoInicial();
      setContexto(contextoAtual());
    });
    return () => cancelAnimationFrame(quadro);
  }, [local.pathname]);
  useEffect(() => {
    document.documentElement.dataset.entradaWaypoint = ultima;
    return () => {
      delete document.documentElement.dataset.entradaWaypoint;
    };
  }, [ultima]);
  const salvar = (m: Mapeamentos) => {
    if (!validarMapeamentos(m)) {
      setAviso('Mapeamento inválido. Os comandos anteriores foram preservados.');
      return false;
    }
    try {
      localStorage.setItem(CHAVE_CONTROLES, JSON.stringify(m));
      mapaAtual.current = m;
      setMapeamentos(m);
      leitura.current.reiniciar();
      setAviso('');
      return true;
    } catch {
      setAviso('Não foi possível salvar os controles. A configuração anterior foi preservada.');
      return false;
    }
  };
  const capturar = useCallback((c?: Captura) => {
    captura.current = c;
    capturaArmada.current = false;
    leitura.current.reiniciar();
  }, []);
  function fecharEditor() {
    const alvo = origemEditor.current;
    setCampo(undefined);
    origemEditor.current = undefined;
    requestAnimationFrame(() => {
      if (alvo?.isConnected) focar(alvo);
    });
  }
  const abrirEditor = useCallback((c: CampoVirtual) => {
    origemEditor.current = c;
    setCampo(c);
  }, []);
  useEffect(() => {
    let quadro = 0,
      pausado = document.hidden || !document.hasFocus(),
      indice = -1,
      info = INFO_INICIAL;
    const leituraAtual = leitura.current;
    const alterarInfo = (novo: ControleInfo) => {
      if (JSON.stringify(novo) !== JSON.stringify(info)) {
        info = novo;
        setControle(novo);
      }
    };
    function ir(rota: string) {
      if (rota === atual.current.pathname) {
        focoInicial();
        return;
      }
      rotaPendente.current = true;
      void atual.current.navegar(rota);
    }
    function executar(evt: EventoComando, fonte: Dispositivo) {
      const { comando } = evt;
      const d = dialogoAtivo();
      const ctx = contextoAtual();
      const foco = document.activeElement as HTMLElement | null;
      if ((DIRECOES as readonly string[]).includes(comando)) {
        moverFoco(comando as (typeof DIRECOES)[number]);
        return;
      }
      if (comando === 'rolarCima' || comando === 'rolarBaixo') {
        rolarFoco(comando === 'rolarCima' ? -1 : 1);
        return;
      }
      if (comando === 'voltar') {
        if (d) {
          cancelarDialogo(d);
          return;
        }
        const voltar = alvoContextual('data-comando-voltar', true);
        if (voltar) {
          voltar.click();
          return;
        }
        if (atual.current.pathname !== '/') {
          ir('/');
          return;
        }
        if (ctx === 'mapa')
          focar(
            alvos(
              document.querySelector('[data-painel-mapa]') ??
                document.querySelector('main') ??
                document,
            ).find((e) => e !== alvoMapa()),
          );
        else focar(alvoMapa());
        return;
      }
      if (
        comando === 'editarCampo' ||
        (comando === 'confirmar' && fonte === 'controle' && alvoEditavel())
      ) {
        const c = alvoEditavel();
        if (c) abrirEditor(c);
        return;
      }
      if (
        d &&
        (comando === 'abaAnterior' ||
          comando === 'abaSeguinte' ||
          comando === 'ajustes' ||
          comando === 'alternarFoco')
      )
        return;
      if (comando === 'abaAnterior' || comando === 'abaSeguinte') {
        const i = Math.max(0, ABAS.indexOf(atual.current.pathname));
        ir(ABAS[(i + (comando === 'abaAnterior' ? -1 : 1) + ABAS.length) % ABAS.length]!);
        return;
      }
      if (comando === 'ajustes') {
        ir('/ajustes');
        return;
      }
      if (comando === 'alternarFoco') {
        if (atual.current.pathname !== '/') {
          ir('/');
          return;
        }
        if (ctx === 'mapa')
          focar(
            alvos(
              document.querySelector('[data-painel-mapa]') ??
                document.querySelector('main') ??
                document,
            ).find((e) => e !== alvoMapa()),
          );
        else focar(alvoMapa() ?? alvos()[0]);
        return;
      }
      if (
        ctx === 'mapa' &&
        (comando === 'confirmar' ||
          comando === 'secundario' ||
          comando === 'adicional' ||
          CATALOGO.mapa[comando]?.repeticao === 'movimento')
      ) {
        document.dispatchEvent(new CustomEvent<EventoComando>(EVENTO_MAPA, { detail: evt }));
        return;
      }
      if (comando === 'confirmar') {
        if (!foco || !visivel(foco)) {
          focoInicial();
          return;
        }
        if (foco instanceof HTMLInputElement && foco.type === 'file') {
          if (fonte === 'teclado') foco.click();
          return;
        }
        if (campoEditavel(foco)) {
          if (fonte === 'controle') abrirEditor(foco);
          return;
        }
        foco.click();
        return;
      }
      if (comando === 'secundario' || comando === 'adicional') {
        const a = alvoContextual(
          comando === 'secundario' ? 'data-comando-secundario' : 'data-comando-adicional',
          !d,
        );
        a?.click();
      }
    }
    function teclado(e: KeyboardEvent) {
      if (e.isComposing) return;
      setUltima('teclado');
      if (captura.current?.tipo === 'teclado') {
        const entrada = teclaFisica(e);
        if (!entrada || e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        const c = captura.current;
        captura.current = undefined;
        c.aoCapturar(entrada);
        return;
      }
      const entrada = teclaFisica(e);
      if (!entrada) return;
      const ctx = contextoAtual();
      const comando = comandoDaEntrada(mapaAtual.current, ctx, 'teclado', entrada);
      if (!comando) return;
      const target = e.target instanceof Element ? e.target : null;
      // Não roubar digitação, seleção, data nem atalhos nativos enquanto edita.
      if (
        campoEditavel(target) &&
        (comando !== 'editarCampo' || e.key.length === 1) &&
        comando !== 'voltar'
      )
        return;
      if (e.repeat && !CATALOGO[ctx][comando]?.repeticao) return;
      e.preventDefault();
      e.stopPropagation();
      executar({ comando, intensidade: 1, passo: 45 }, 'teclado');
    }
    function ponteiro(e: PointerEvent) {
      setUltima(e.pointerType === 'touch' ? 'toque' : 'mouse');
    }
    function foco() {
      setContexto(contextoAtual());
    }
    function parar() {
      pausado = true;
      cancelAnimationFrame(quadro);
      leituraAtual.reiniciar();
      capturaArmada.current = false;
    }
    function rodar(agora: number) {
      if (pausado || document.hidden) return;
      try {
        if (!navigator.getGamepads) {
          alterarInfo({ ...INFO_INICIAL, disponivel: false });
          return;
        }
        const lista = navigator.getGamepads();
        const g = Array.from(lista).find((g) => g?.connected);
        if (!g) {
          if (indice !== -1) {
            leituraAtual.reiniciar();
            capturaArmada.current = false;
            indice = -1;
          }
          alterarInfo(INFO_INICIAL);
        } else {
          if (indice !== g.index) {
            indice = g.index;
            leituraAtual.reiniciar();
            capturaArmada.current = false;
          }
          const entradas = lerEntradas(g);
          const forte = [...entradas].filter(([k, v]) => k.startsWith('b:') || v > 0.35);
          const fisica = forte.map(([k]) => k).join(', ');
          alterarInfo({
            conectado: true,
            padrao: g.mapping === 'standard',
            botoes: g.buttons.length,
            eixos: g.axes.length,
            ultimaFisica: fisica,
            disponivel: true,
          });
          if (forte.length) setUltima('controle');
          if (captura.current?.tipo === 'controle') {
            if (!entradas.size) capturaArmada.current = true;
            else if (capturaArmada.current && forte.length) {
              const c = captura.current;
              captura.current = undefined;
              capturaArmada.current = false;
              leituraAtual.reiniciar();
              c.aoCapturar(forte[0]![0]);
            }
          } else {
            const ctx = contextoAtual();
            const eventos = leituraAtual.quadro(entradas, agora, ctx, mapaAtual.current);
            for (const evt of eventos) {
              if (contextoAtual() !== ctx) break;
              executar(evt, 'controle');
            }
          }
        }
      } catch {
        alterarInfo({ ...INFO_INICIAL, disponivel: false });
        leituraAtual.reiniciar();
        indice = -1;
      }
      quadro = requestAnimationFrame(rodar);
    }
    function retomar() {
      if (document.hidden || !document.hasFocus()) return;
      cancelAnimationFrame(quadro);
      pausado = false;
      leituraAtual.reiniciar();
      quadro = requestAnimationFrame(rodar);
    }
    function visibilidade() {
      if (document.hidden) parar();
      else if (document.hasFocus()) retomar();
    }
    document.addEventListener('keydown', teclado, true);
    document.addEventListener('pointerdown', ponteiro, true);
    document.addEventListener('focusin', foco);
    document.addEventListener('visibilitychange', visibilidade);
    window.addEventListener('blur', parar);
    window.addEventListener('focus', retomar);
    window.addEventListener('gamepadconnected', retomar);
    if (!pausado) quadro = requestAnimationFrame(rodar);
    return () => {
      parar();
      document.removeEventListener('keydown', teclado, true);
      document.removeEventListener('pointerdown', ponteiro, true);
      document.removeEventListener('focusin', foco);
      document.removeEventListener('visibilitychange', visibilidade);
      window.removeEventListener('blur', parar);
      window.removeEventListener('focus', retomar);
      window.removeEventListener('gamepadconnected', retomar);
    };
  }, [abrirEditor]);
  return (
    <ContextoControles.Provider
      value={{ mapeamentos, aviso, ultima, contexto, controle, salvar, capturar }}
    >
      {children}
      {campo && <EditorVirtual campo={campo} aoFechar={fecharEditor} />}
    </ContextoControles.Provider>
  );
}
export function useControles() {
  const c = useContext(ContextoControles);
  if (!c) throw Error('Provedor de controles indisponível.');
  return c;
}
