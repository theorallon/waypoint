import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { coordenadasValidas, type Coordenadas } from '../funcionalidades/mapa/coordenadas';

export type Posicao = Coordenadas & { precisao: number };
type EstadoGPS = 'desligado' | 'buscando' | 'ativo' | 'pausado' | 'erro';
type GPS = {
  solicitado: boolean;
  estado: EstadoGPS;
  posicao?: Posicao;
  mensagem?: string;
  alternar: () => void;
};
const Contexto = createContext<GPS | null>(null);
const opcoes: PositionOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
export function mensagemGPS(erro: GeolocationPositionError) {
  return erro.code === 1
    ? 'Permissão de localização negada. Confira as permissões do navegador.'
    : erro.code === 3
      ? 'Tempo de espera da localização esgotado. Tente novamente.'
      : 'A localização não está disponível neste dispositivo.';
}
function converter({ coords }: GeolocationPosition): Posicao | undefined {
  const c = coordenadasValidas(coords.latitude, coords.longitude);
  return c && Number.isFinite(coords.accuracy) && coords.accuracy >= 0
    ? { ...c, precisao: coords.accuracy }
    : undefined;
}
export function capturarPosicao(): Promise<Posicao> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation || !window.isSecureContext) {
      reject(new Error('Localização exige suporte do navegador e HTTPS ou localhost.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const posicao = converter(p);
        if (posicao) resolve(posicao);
        else reject(new Error('A posição recebida é inválida.'));
      },
      (e) => reject(new Error(mensagemGPS(e))),
      opcoes,
    );
  });
}
export function ProvedorGPS({ children }: { children: ReactNode }) {
  const [solicitado, setSolicitado] = useState(false);
  const [leitura, setLeitura] = useState<Omit<GPS, 'solicitado' | 'alternar'>>({
    estado: 'desligado',
  });
  useEffect(() => {
    if (!solicitado) return;
    let id: number | undefined;
    let geracao = 0;
    function parar() {
      geracao++;
      if (id !== undefined) navigator.geolocation.clearWatch(id);
      id = undefined;
    }
    function observar() {
      parar();
      if (document.hidden) {
        setLeitura({ estado: 'pausado' });
        return;
      }
      if (!navigator.geolocation || !window.isSecureContext) {
        setLeitura({
          estado: 'erro',
          mensagem: 'GPS exige HTTPS ou localhost e suporte do navegador.',
        });
        return;
      }
      const atual = geracao;
      setLeitura({ estado: 'buscando' });
      id = navigator.geolocation.watchPosition(
        (p) => {
          if (atual !== geracao) return;
          const posicao = converter(p);
          setLeitura(
            posicao
              ? { estado: 'ativo', posicao }
              : { estado: 'erro', mensagem: 'Posição inválida.' },
          );
        },
        (e) => {
          if (atual !== geracao) return;
          setLeitura({ estado: 'erro', mensagem: mensagemGPS(e) });
          if (e.code === 1) parar();
        },
        opcoes,
      );
    }
    observar();
    document.addEventListener('visibilitychange', observar);
    return () => {
      parar();
      document.removeEventListener('visibilitychange', observar);
    };
  }, [solicitado]);
  return (
    <Contexto.Provider
      value={{
        ...(solicitado ? leitura : { estado: 'desligado' as const }),
        solicitado,
        alternar: () => {
          if (solicitado) setLeitura({ estado: 'desligado' });
          setSolicitado(!solicitado);
        },
      }}
    >
      {children}
    </Contexto.Provider>
  );
}
export function useGPS() {
  const gps = useContext(Contexto);
  if (!gps) throw Error('Provedor GPS indisponível.');
  return gps;
}
export function rotuloGPS(estado: EstadoGPS) {
  return {
    desligado: 'GPS desligado',
    buscando: 'GPS buscando posição',
    ativo: 'GPS ativo',
    pausado: 'GPS pausado',
    erro: 'GPS indisponível',
  }[estado];
}
