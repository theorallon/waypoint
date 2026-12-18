import { useEffect, useRef, useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Selecao } from '../../componentes/Selecao/Selecao';
import { capturarPosicao, useGPS } from '../../estado/GPS';
import type { Coordenadas } from './coordenadas';
import {
  calcularRota,
  distanciaTexto,
  duracaoTexto,
  linkGoogleMaps,
  type ModoRota,
  type Rota,
} from './rotas';
type Local = { id: string; nome: string; coordenadas: Coordenadas };
export function PainelRota({
  destino,
  locais,
  rota,
  aoRota,
  offline,
}: {
  destino: Coordenadas;
  locais: Local[];
  rota?: Rota;
  aoRota: (r?: Rota) => void;
  offline: boolean;
}) {
  const gps = useGPS();
  const [selecao, setSelecao] = useState('');
  const [captura, setCaptura] = useState<Coordenadas>();
  const [modo, setModo] = useState<ModoRota>('a-pe');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [consentiu, setConsentiu] = useState(false);
  const pedido = useRef<AbortController | null>(null);
  const ativo = useRef(true);
  useEffect(() => {
    ativo.current = true;
    return () => {
      ativo.current = false;
      pedido.current?.abort();
    };
  }, []);
  const origem = selecao === 'gps' ? captura : locais.find((l) => l.id === selecao)?.coordenadas;
  const limpar = () => {
    pedido.current?.abort();
    setOcupado(false);
    setAviso('');
    aoRota(undefined);
    setConsentiu(false);
  };
  async function gpsAtual() {
    limpar();
    setOcupado(true);
    try {
      const p = gps.posicao ?? (await capturarPosicao());
      if (ativo.current) {
        setCaptura(p);
        setSelecao('gps');
      }
    } catch {
      if (ativo.current) setAviso('Não foi possível obter a posição atual.');
    } finally {
      if (ativo.current) setOcupado(false);
    }
  }
  async function calcular() {
    if (!origem || !consentiu || offline) return;
    pedido.current?.abort();
    const ctrl = new AbortController();
    pedido.current = ctrl;
    setOcupado(true);
    setAviso('');
    aoRota(undefined);
    try {
      const r = await calcularRota(origem, destino, modo, ctrl.signal);
      if (!ctrl.signal.aborted && ativo.current) aoRota(r);
    } catch {
      if (!ctrl.signal.aborted && ativo.current)
        setAviso(
          'Rota indisponível. Verifique a internet, a origem e o destino. Tente novamente depois.',
        );
    } finally {
      if (!ctrl.signal.aborted && ativo.current) setOcupado(false);
    }
  }
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <Selecao
        rotulo="Origem da rota"
        value={selecao}
        disabled={ocupado}
        onChange={(e) => {
          limpar();
          setSelecao(e.target.value);
        }}
        opcoes={[
          { valor: '', rotulo: 'Escolha um local' },
          ...(captura ? [{ valor: 'gps', rotulo: 'Posição capturada' }] : []),
          ...locais.map((l) => ({ valor: l.id, rotulo: l.nome })),
        ]}
      />
      <Botao disabled={ocupado} onClick={() => void gpsAtual()}>
        Usar posição atual como origem
      </Botao>
      <Selecao
        rotulo="Deslocamento"
        value={modo}
        disabled={ocupado}
        onChange={(e) => {
          limpar();
          setModo(e.target.value as ModoRota);
        }}
        opcoes={[
          { valor: 'a-pe', rotulo: 'A pé' },
          { valor: 'bicicleta', rotulo: 'Bicicleta' },
          { valor: 'carro', rotulo: 'Carro (passageiro)' },
        ]}
      />
      {offline ? (
        <p>Mapa offline selecionado. Volte ao mapa online para calcular rotas.</p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={consentiu}
              disabled={ocupado}
              onChange={(e) => setConsentiu(e.target.checked)}
            />{' '}
            Autorizo enviar origem e destino ao provedor de rota escolhido. O servidor de rotas pode
            registrar os pontos; evite endereços privados.
          </label>
          <Botao disabled={!origem || !consentiu || ocupado} onClick={() => void calcular()}>
            {ocupado ? 'Aguarde…' : 'Calcular rota interna'}
          </Botao>
          {origem && consentiu && (
            <a
              href={linkGoogleMaps(origem, destino, modo)}
              target="_blank"
              rel="noreferrer noopener"
            >
              Abrir rota no Google Maps (externo)
            </a>
          )}
        </>
      )}
      {rota && (
        <>
          <strong>
            {distanciaTexto(rota.distancia)} · {duracaoTexto(rota.duracao)}
          </strong>
          <span>Estimativa sem trânsito em tempo real.</span>
          <Botao onClick={limpar}>Limpar rota</Botao>
        </>
      )}
      {aviso && <p role="status">{aviso}</p>}
      <small>
        Rotas: OSRM / FOSSGIS · © OpenStreetMap contributors ·{' '}
        <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">
          Corrigir mapa
        </a>
        .
      </small>
    </div>
  );
}
