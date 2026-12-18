import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Status } from '../../componentes/Status/Status';

type EventoInstalacao = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
type EstadoCache =
  'desenvolvimento' | 'indisponivel' | 'preparando' | 'pronto' | 'incompleto' | 'erro';
type EstadoPWA = {
  online: boolean;
  cache: EstadoCache;
  instalado: boolean;
  atualizacao: boolean;
  instalar: (() => Promise<void>) | null;
  verificar: () => Promise<void>;
  reparar: () => Promise<boolean>;
  persistir: () => Promise<boolean>;
};
const ContextoPWA = createContext<EstadoPWA | null>(null);

export function verificarCache(worker: ServiceWorker, reparar = false): Promise<boolean> {
  return new Promise((resolve) => {
    const canal = new MessageChannel();
    const finalizar = (ok: boolean) => {
      window.clearTimeout(timer);
      canal.port1.close();
      resolve(ok);
    };
    const timer = window.setTimeout(() => finalizar(false), reparar ? 60_000 : 5000);
    canal.port1.onmessage = (evento) => finalizar(evento.data === true);
    try {
      worker.postMessage(reparar ? 'REPARAR_CACHE' : 'VERIFICAR_CACHE', [canal.port2]);
    } catch {
      finalizar(false);
    }
  });
}

export function ProvedorPWA({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [cache, setCache] = useState<EstadoCache>(
    import.meta.env.DEV ? 'desenvolvimento' : 'preparando',
  );
  const [instalado, setInstalado] = useState(
    () =>
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches) ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  );
  const [evento, setEvento] = useState<EventoInstalacao | null>(null);
  const [atualizacao, setAtualizacao] = useState(false);
  const verificar = async () => {
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
    const worker = navigator.serviceWorker.controller;
    if (worker) setCache((await verificarCache(worker)) ? 'pronto' : 'incompleto');
  };
  useEffect(() => {
    const rede = () => setOnline(navigator.onLine);
    const abrir = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalacao);
    };
    const instaladoAgora = () => {
      setInstalado(true);
      setEvento(null);
    };
    window.addEventListener('online', rede);
    window.addEventListener('offline', rede);
    window.addEventListener('beforeinstallprompt', abrir);
    window.addEventListener('appinstalled', instaladoAgora);
    return () => {
      window.removeEventListener('online', rede);
      window.removeEventListener('offline', rede);
      window.removeEventListener('beforeinstallprompt', abrir);
      window.removeEventListener('appinstalled', instaladoAgora);
    };
  }, []);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let ativo = true;
    let registro: ServiceWorkerRegistration | undefined;
    let lista: ServiceWorker[] = [];
    const sw = navigator.serviceWorker;
    const atualizar = async () => {
      if (!ativo || !registro) return;
      setAtualizacao(Boolean(registro.waiting && sw.controller));
      const worker = sw.controller;
      if (worker) {
        const ok = await verificarCache(worker);
        if (ativo) setCache(ok ? 'pronto' : 'incompleto');
      } else if (!registro.installing && !registro.active && !registro.waiting) setCache('erro');
    };
    const novo = () => {
      const worker = registro?.installing;
      if (worker && !lista.includes(worker)) {
        lista.push(worker);
        worker.addEventListener('statechange', atualizar);
      }
      void atualizar();
    };
    async function registrar() {
      if (!window.isSecureContext || !('serviceWorker' in navigator)) {
        if (ativo) setCache('indisponivel');
        return;
      }
      try {
        registro = await sw.register('/sw.js', { scope: '/', updateViaCache: 'none' });
        if (!ativo) return;
        sw.addEventListener('controllerchange', atualizar);
        registro.addEventListener('updatefound', novo);
        novo();
      } catch {
        if (ativo) {
          const worker = sw.controller;
          setCache(worker && (await verificarCache(worker)) ? 'pronto' : 'erro');
        }
      }
    }
    void registrar();
    return () => {
      ativo = false;
      sw?.removeEventListener('controllerchange', atualizar);
      registro?.removeEventListener('updatefound', novo);
      lista.forEach((w) => w.removeEventListener('statechange', atualizar));
      lista = [];
    };
  }, []);
  const instalar = evento
    ? async () => {
        setEvento(null);
        try {
          await evento.prompt();
          const escolha = await evento.userChoice;
          if (escolha.outcome === 'accepted') setInstalado(true);
        } catch {
          /* Menu nativo permanece disponível. */
        }
      }
    : null;
  return (
    <ContextoPWA.Provider
      value={{
        online,
        cache,
        instalado,
        atualizacao,
        instalar,
        verificar,
        reparar: async () => {
          if (import.meta.env.DEV || !navigator.onLine) return false;
          const worker = navigator.serviceWorker?.controller;
          if (!worker) return false;
          const ok = await verificarCache(worker, true);
          setCache(ok ? 'pronto' : 'incompleto');
          return ok;
        },
        persistir: async () => {
          try {
            return Boolean(await navigator.storage?.persist?.());
          } catch {
            return false;
          }
        },
      }}
    >
      {children}
    </ContextoPWA.Provider>
  );
}

export function usePWA() {
  const estado = useContext(ContextoPWA);
  if (!estado) throw Error('Provedor da PWA indisponível.');
  return estado;
}
const rotulos: Record<EstadoCache, string> = {
  desenvolvimento: 'Modo de desenvolvimento — offline desativado',
  indisponivel: 'Offline indisponível neste navegador',
  preparando: 'Preparando aplicativo offline…',
  pronto: 'Aplicativo preparado para abertura offline',
  incompleto: 'Cache incompleto — repare com internet',
  erro: 'Não foi possível preparar a abertura offline',
};
export function PainelPWA() {
  const pwa = usePWA();
  const [mensagem, setMensagem] = useState('');
  const [reparando, setReparando] = useState(false);
  return (
    <>
      <Status texto={rotulos[pwa.cache]} tom={pwa.cache === 'pronto' ? 'sucesso' : 'alerta'} />
      <p>
        {pwa.instalado
          ? 'Aplicativo instalado.'
          : 'Instale pelo botão abaixo ou pelo menu do navegador (Adicionar à tela inicial / Instalar aplicativo).'}
      </p>
      {pwa.instalar && !pwa.instalado && (
        <Botao variante="primario" onClick={() => void pwa.instalar?.()}>
          Instalar WAYPOINT
        </Botao>
      )}
      {pwa.atualizacao && (
        <p role="status">
          Nova versão preparada. Salve o que estiver editando, feche todas as janelas do WAYPOINT e
          abra novamente para atualizar.
        </p>
      )}
      <p>
        Missões, locais e calendário usam dados locais. Mapas de rua exigem região baixada; busca e
        rotas externas exigem internet.
      </p>
      <Botao
        disabled={reparando || pwa.cache === 'desenvolvimento' || pwa.cache === 'indisponivel'}
        onClick={() => void pwa.verificar()}
      >
        Verificar cache offline
      </Botao>
      {(pwa.cache === 'incompleto' || reparando) && (
        <Botao
          disabled={!pwa.online || reparando}
          onClick={async () => {
            setReparando(true);
            setMensagem('');
            try {
              setMensagem(
                (await pwa.reparar())
                  ? 'Cache offline restaurado.'
                  : 'Não foi possível reparar. Verifique a conexão ou feche todas as janelas para atualizar.',
              );
            } finally {
              setReparando(false);
            }
          }}
        >
          {reparando ? 'Reparando cache…' : 'Reparar cache offline'}
        </Botao>
      )}
      <Botao
        onClick={async () =>
          setMensagem(
            (await pwa.persistir())
              ? 'O navegador concedeu proteção contra remoção automática de armazenamento.'
              : 'Proteção adicional não concedida. Mantenha backups manuais.',
          )
        }
      >
        Solicitar armazenamento persistente
      </Botao>
      {mensagem && <p role="status">{mensagem}</p>}
    </>
  );
}
