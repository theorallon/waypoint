import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Map as MapaGL,
  Marker,
  AttributionControl,
  setWorkerUrl,
  type MapGeoJSONFeature,
  type GeoJSONSource,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Crosshair,
  Minus,
  Plus,
  LocateFixed,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Botao } from '../../componentes/Botao/Botao';
import { Icone } from '../../componentes/Icone/Icone';
import { IconeCatalogo } from '../../componentes/Icone/IconeCatalogo';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { useGPS } from '../../estado/GPS';
import {
  CAMERA_INICIAL,
  coordenadasValidas,
  lerCamera,
  salvarCamera,
  type Coordenadas,
  type Ponto,
} from './coordenadas';
import { categoriaPOI, type Marcador, type PontoCartografico } from './seletores';
import { buscarEndereco, provedor } from './provedor';
import estilos from '../Mapa.module.css';
import { EVENTO_MAPA, type EventoComando } from '../controles/comandos';
import type { Rota } from './rotas';
import type { Regiao } from './offline';
import { estiloOffline, instalarProtocoloOffline } from './estiloOffline';

setWorkerUrl(workerUrl);
const lngLat = (p: Coordenadas): [number, number] => [
  p.longitude,
  Math.max(-85, Math.min(85, p.latitude)),
];
function MarcadorHTML({
  mapa,
  ponto,
  children,
  classe,
}: {
  mapa: MapaGL;
  ponto: Coordenadas;
  children: ReactNode;
  classe?: string;
}) {
  const [elemento] = useState(() => document.createElement('div'));
  const objeto = useRef<Marker | null>(null);
  useEffect(() => {
    const m = new Marker({ element: elemento, anchor: 'center' }).setLngLat([0, 0]).addTo(mapa);
    objeto.current = m;
    return () => {
      m.remove();
      objeto.current = null;
    };
  }, [mapa, elemento]);
  useEffect(() => {
    objeto.current?.setLngLat(lngLat(ponto));
  }, [ponto]);
  return createPortal(
    <div className={classe} onClick={(e) => e.stopPropagation()}>
      {children}
    </div>,
    elemento,
  );
}
function pontoPOI(f: MapGeoJSONFeature): PontoCartografico | undefined {
  if (f.geometry.type !== 'Point' || !(/poi/i.test(f.sourceLayer ?? '') || /poi/i.test(f.layer.id)))
    return;
  const c = coordenadasValidas(f.geometry.coordinates[1], f.geometry.coordinates[0]);
  if (!c) return;
  const p = f.properties;
  const nome =
    typeof p['name:pt'] === 'string'
      ? p['name:pt']
      : typeof p.name === 'string'
        ? p.name
        : undefined;
  return {
    ...c,
    nome,
    categoriaSugerida: categoriaPOI(p.class ?? p.kind ?? p.category, p.subclass ?? p.subcategory),
  };
}
function pesquisarVisiveis(mapa: MapaGL, consulta: string): PontoCartografico[] {
  const termo = consulta.toLocaleLowerCase('pt-BR');
  const encontrados = new Map<string, PontoCartografico>();
  for (const f of mapa.queryRenderedFeatures()) {
    const p = pontoPOI(f);
    if (p?.nome?.toLocaleLowerCase('pt-BR').includes(termo))
      encontrados.set(p.nome + p.latitude + p.longitude, p);
    if (encontrados.size >= 8) break;
  }
  return [...encontrados.values()];
}
type Foco = { pontos: Coordenadas[]; indice: number };
type Diagnostico = {
  area: string;
  canvas: string;
  estilo: boolean;
  tiles: boolean;
  erros: number;
};
function medirMapa(mapa: MapaGL, alvo: HTMLElement, erros: number): Diagnostico {
  const canvas = mapa.getCanvas();
  return {
    area: alvo.clientWidth + ' × ' + alvo.clientHeight,
    canvas: canvas.width + ' × ' + canvas.height,
    estilo: mapa.isStyleLoaded() === true,
    tiles: mapa.areTilesLoaded(),
    erros,
  };
}
export default function MapaCartografico({
  locais,
  regiao,
  rota,
  casa,
  ponto,
  selecionado,
  foco,
  aoPonto,
  aoLocal,
}: {
  locais: Marcador[];
  regiao?: Regiao;
  rota?: Rota;
  casa?: Coordenadas;
  ponto?: PontoCartografico;
  selecionado?: string;
  foco?: Foco;
  aoPonto: (p: PontoCartografico) => void;
  aoLocal: (id: string) => void;
}) {
  const gps = useGPS();
  const elemento = useRef<HTMLDivElement>(null);
  const mapaAtual = useRef<MapaGL | null>(null);
  const [diagnostico, setDiagnostico] = useState<Diagnostico>();
  const [mapa, setMapa] = useState<MapaGL>();
  const [falha, setFalha] = useState('');
  const [tentativa, setTentativa] = useState(0);
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState<Ponto[]>([]);
  const [msgBusca, setMsgBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const pedido = useRef<AbortController | null>(null);
  const seguir = useRef(true);
  const estado = useRef({ gps, casa, aoPonto, aoLocal, locais });
  useEffect(() => {
    estado.current = { gps, casa, aoPonto, aoLocal, locais };
  }, [gps, casa, aoPonto, aoLocal, locais]);
  useEffect(() => {
    let m: MapaGL | undefined;
    let limparProtocolo: (() => void) | undefined;
    let manual = false;
    let vivo = true;
    let observador: ResizeObserver | undefined;
    let quadro = 0;
    let espera = 0;
    let erros = 0;
    // O ambiente de testes sem WebGL mantém o painel funcional.
    const alvo = elemento.current;
    if (!alvo || typeof WebGL2RenderingContext === 'undefined') return;
    const inicial =
      lerCamera() ??
      (estado.current.casa
        ? { ...CAMERA_INICIAL, ...estado.current.casa, zoom: 14 }
        : CAMERA_INICIAL);
    try {
      if (regiao) limparProtocolo = instalarProtocoloOffline(regiao);
      const limites = regiao?.limites;
      m = new MapaGL({
        container: alvo,
        style: regiao ? estiloOffline(regiao) : provedor.estilo,
        center: limites
          ? [(limites[0] + limites[2]) / 2, (limites[1] + limites[3]) / 2]
          : lngLat(inicial),
        zoom: regiao ? Math.min(regiao.zoom, 14) : inicial.zoom,
        ...(limites ? { maxBounds: limites } : {}),
        pitch: inicial.inclinacao,
        bearing: inicial.rotacao,
        minZoom: 1,
        maxZoom: 20,
        keyboard: false,
        maxPitch: 60,
        renderWorldCopies: false,
        attributionControl: false,
      });
      const criado = m;
      mapaAtual.current = criado;
      seguir.current = !regiao;
      const medir = () => {
        if (vivo) setDiagnostico(medirMapa(criado, alvo, erros));
      };
      const redimensionar = () => {
        if (!vivo) return;
        // MapLibre pode inicializar antes de o contêiner assumir suas dimensões finais.
        if (alvo.clientWidth > 0 && alvo.clientHeight > 0) {
          criado.resize();
          criado.triggerRepaint();
        }
        medir();
      };
      const agendarAjuste = () => {
        cancelAnimationFrame(quadro);
        quadro = requestAnimationFrame(redimensionar);
      };
      if (typeof ResizeObserver !== 'undefined') {
        observador = new ResizeObserver(agendarAjuste);
        observador.observe(alvo);
      }
      agendarAjuste();
      espera = window.setTimeout(() => {
        if (!vivo) return;
        setFalha('O mapa não terminou de carregar. Verifique rede, WebGL e provedor.');
        medir();
      }, 20000);
      criado.addControl(
        new AttributionControl({
          compact: false,
          customAttribution: regiao ? 'Protomaps · © OpenStreetMap contributors' : 'VersaTiles',
        }),
        'bottom-right',
      );
      criado.on('load', () => {
        if (vivo) {
          window.clearTimeout(espera);
          setMapa(criado);
          if (erros === 0) setFalha('');
          agendarAjuste();
        }
      });
      criado.on('error', () => {
        if (vivo) {
          erros += 1;
          setFalha('Não foi possível carregar parte do mapa. Verifique rede e provedor.');
          medir();
        }
      });
      // Um tile com erro também pode ser considerado encerrado; idle não comprova sucesso.
      criado.on('idle', medir);
      criado.on('webglcontextlost', () => {
        if (vivo) {
          erros += 1;
          setFalha('O contexto gráfico WebGL foi interrompido. Tente recarregar o mapa.');
          medir();
        }
      });
      criado.on('webglcontextrestored', agendarAjuste);
      criado.on('movestart', (e) => {
        if (e.originalEvent) {
          manual = true;
          seguir.current = false;
        }
      });
      criado.on('moveend', () => {
        if (manual && !regiao && !estado.current.gps.solicitado) {
          const c = criado.getCenter().wrap();
          salvarCamera({
            latitude: c.lat,
            longitude: c.lng,
            zoom: criado.getZoom(),
            inclinacao: criado.getPitch(),
            rotacao: criado.getBearing(),
          });
        }
        manual = false;
      });
      criado.on('click', (e) => {
        const poi = criado.queryRenderedFeatures(e.point).map(pontoPOI).find(Boolean);
        const c = e.lngLat.wrap();
        const p = coordenadasValidas(c.lat, c.lng);
        if (p) estado.current.aoPonto(poi ?? p);
      });
    } catch {
      // Não exibir o erro bruto: pode conter URL/chave do provedor.
      queueMicrotask(() => {
        if (vivo) setFalha('WebGL indisponível ou inicialização do mapa falhou.');
      });
    }
    return () => {
      vivo = false;
      window.clearTimeout(espera);
      cancelAnimationFrame(quadro);
      observador?.disconnect();
      mapaAtual.current = null;
      m?.remove();
      limparProtocolo?.();
    };
  }, [tentativa, regiao]);
  useEffect(() => () => pedido.current?.abort(), []);
  useEffect(() => {
    if (mapa && !regiao && gps.posicao && seguir.current)
      mapa.jumpTo({ center: lngLat(gps.posicao), zoom: Math.max(mapa.getZoom(), 15) });
  }, [mapa, gps.posicao, regiao]);
  useEffect(() => {
    if (!mapa || !foco?.pontos.length) return;
    seguir.current = false;
    if (foco.pontos.length === 1)
      mapa.jumpTo({ center: lngLat(foco.pontos[0]!), zoom: Math.max(mapa.getZoom(), 15) });
    else {
      const xs = foco.pontos.map((p) => p.longitude),
        ys = foco.pontos.map((p) => Math.max(-85, Math.min(85, p.latitude)));
      mapa.fitBounds(
        [
          [Math.min(...xs), Math.min(...ys)],
          [Math.max(...xs), Math.max(...ys)],
        ],
        { padding: 70, maxZoom: 15, duration: 0 },
      );
    }
    if (!regiao && !estado.current.gps.solicitado) {
      const c = mapa.getCenter().wrap();
      salvarCamera({
        latitude: c.lat,
        longitude: c.lng,
        zoom: mapa.getZoom(),
        inclinacao: mapa.getPitch(),
        rotacao: mapa.getBearing(),
      });
    }
  }, [mapa, foco, regiao]);
  useEffect(() => {
    if (!mapa) return;
    if (!rota) {
      if (mapa.getSource?.('waypoint-rota')) {
        mapa.removeLayer('waypoint-rota-linha');
        mapa.removeLayer('waypoint-rota-contorno');
        mapa.removeSource('waypoint-rota');
      }
      return;
    }
    const geo: import('geojson').Feature<import('geojson').LineString> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: rota.pontos },
    };
    const fonte = mapa.getSource('waypoint-rota') as GeoJSONSource | undefined;
    if (fonte) fonte.setData(geo);
    else {
      mapa.addSource('waypoint-rota', { type: 'geojson', data: geo });
      mapa.addLayer({
        id: 'waypoint-rota-contorno',
        source: 'waypoint-rota',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#262038', 'line-width': 9 },
      });
      mapa.addLayer({
        id: 'waypoint-rota-linha',
        source: 'waypoint-rota',
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#f766c9', 'line-width': 6 },
      });
    }
    seguir.current = false;
    let oeste = 180,
      leste = -180,
      sul = 85,
      norte = -85;
    for (const [x, y] of rota.pontos) {
      oeste = Math.min(oeste, x);
      leste = Math.max(leste, x);
      sul = Math.min(sul, y);
      norte = Math.max(norte, y);
    }
    mapa.fitBounds(
      [
        [oeste, sul],
        [leste, norte],
      ],
      { padding: 70, maxZoom: 16, duration: 0 },
    );
  }, [mapa, rota]);
  function mover(acao: (m: MapaGL) => void) {
    if (!mapa) return;
    seguir.current = false;
    acao(mapa);
    if (!regiao && !gps.solicitado) {
      const c = mapa.getCenter().wrap();
      salvarCamera({
        latitude: c.lat,
        longitude: c.lng,
        zoom: mapa.getZoom(),
        inclinacao: mapa.getPitch(),
        rotacao: mapa.getBearing(),
      });
    }
  }
  function centrar() {
    seguir.current = true;
    if (gps.posicao && mapa)
      mapa.jumpTo({ center: lngLat(gps.posicao), zoom: Math.max(15, mapa.getZoom()) });
    if (!gps.solicitado) gps.alternar();
  }
  useEffect(() => {
    if (!mapa) return;
    const motor = mapa;
    let salvar = 0;
    let focarPainel = 0;
    const salvarPreferencia = () => {
      if (regiao || estado.current.gps.solicitado) return;
      const c = motor.getCenter().wrap();
      salvarCamera({
        latitude: c.lat,
        longitude: c.lng,
        zoom: motor.getZoom(),
        inclinacao: motor.getPitch(),
        rotacao: motor.getBearing(),
      });
    };
    function receber(evt: Event) {
      const { comando, intensidade, passo } = (evt as CustomEvent<EventoComando>).detail;
      const fator =
        (Math.max(0, Math.min(1, intensidade)) * Math.max(0, Math.min(50, passo))) / 1000;
      if (comando === 'adicional') {
        seguir.current = true;
        const g = estado.current.gps;
        if (g.posicao)
          motor.jumpTo({ center: lngLat(g.posicao), zoom: Math.max(15, motor.getZoom()) });
        else if (estado.current.casa)
          motor.jumpTo({
            center: lngLat(estado.current.casa),
            zoom: Math.max(14, motor.getZoom()),
          });
        else if (!g.solicitado) g.alternar();
        return;
      }
      if (comando === 'confirmar' || comando === 'secundario') {
        const c = motor.getCenter().wrap();
        const central = motor.project(c);
        let perto: Marcador | undefined,
          menor = 44;
        for (const l of estado.current.locais) {
          const p = motor.project(lngLat(l.coordenadas));
          const distancia = Math.hypot(p.x - central.x, p.y - central.y);
          if (distancia < menor) {
            menor = distancia;
            perto = l;
          }
        }
        if (perto) estado.current.aoLocal(perto.id);
        else {
          const poi = motor.queryRenderedFeatures(central).map(pontoPOI).find(Boolean);
          const p = coordenadasValidas(c.lat, c.lng);
          if (p) estado.current.aoPonto(poi ?? p);
        }
        if (comando === 'secundario') {
          cancelAnimationFrame(focarPainel);
          focarPainel = requestAnimationFrame(() => {
            const a =
              document.querySelector<HTMLElement>('[data-foco-acoes-mapa]') ??
              document.querySelector<HTMLElement>('[data-painel-mapa] button:not(:disabled)');
            a?.focus({ preventScroll: true });
            a?.scrollIntoView?.({ block: 'nearest' });
          });
        }
        return;
      }
      seguir.current = false;
      const px = 520 * fator,
        angulo = 90 * fator;
      if (comando === 'moverCima') motor.panBy([0, -px], { duration: 0 });
      else if (comando === 'moverBaixo') motor.panBy([0, px], { duration: 0 });
      else if (comando === 'moverEsquerda') motor.panBy([-px, 0], { duration: 0 });
      else if (comando === 'moverDireita') motor.panBy([px, 0], { duration: 0 });
      else if (comando === 'girarEsquerda') motor.jumpTo({ bearing: motor.getBearing() - angulo });
      else if (comando === 'girarDireita') motor.jumpTo({ bearing: motor.getBearing() + angulo });
      else if (comando === 'inclinarCima')
        motor.jumpTo({ pitch: Math.min(60, motor.getPitch() + angulo) });
      else if (comando === 'inclinarBaixo')
        motor.jumpTo({ pitch: Math.max(0, motor.getPitch() - angulo) });
      else if (comando === 'zoomMais')
        motor.jumpTo({ zoom: Math.min(20, motor.getZoom() + 2.5 * fator) });
      else if (comando === 'zoomMenos')
        motor.jumpTo({ zoom: Math.max(1, motor.getZoom() - 2.5 * fator) });
      else return;
      window.clearTimeout(salvar);
      salvar = window.setTimeout(salvarPreferencia, 350);
    }
    document.addEventListener(EVENTO_MAPA, receber);
    return () => {
      document.removeEventListener(EVENTO_MAPA, receber);
      window.clearTimeout(salvar);
      cancelAnimationFrame(focarPainel);
    };
  }, [mapa, regiao]);
  async function buscar() {
    const termo = consulta.trim();
    if (!termo || !mapa) return;
    pedido.current?.abort();
    const control = new AbortController();
    pedido.current = control;
    setBuscando(true);
    setResultados([]);
    setMsgBusca('');
    const locaisResultados = locais
      .filter((l) => l.nome.toLocaleLowerCase('pt-BR').includes(termo.toLocaleLowerCase('pt-BR')))
      .map((l) => ({ ...l.coordenadas, nome: l.nome }));
    try {
      const visiveis = pesquisarVisiveis(mapa, termo);
      const remotos =
        !regiao && navigator.onLine
          ? await buscarEndereco(termo, control.signal).catch(() => {
              if (!control.signal.aborted)
                setMsgBusca('Busca remota indisponível; mostrando resultados locais.');
              return [];
            })
          : [];
      if (control.signal.aborted) return;
      const r = [...locaisResultados, ...visiveis, ...remotos].slice(0, 12);
      setResultados(r);
      if (!r.length)
        setMsgBusca('Nada nos locais cadastrados, POIs visíveis ou resultados disponíveis.');
    } catch {
      if (!control.signal.aborted)
        setMsgBusca('Busca indisponível. Selecione o ponto manualmente.');
    } finally {
      if (!control.signal.aborted) setBuscando(false);
    }
  }
  const semWebGL = typeof WebGL2RenderingContext === 'undefined';
  return (
    <>
      <div className={estilos.areaMapa}>
        <div
          ref={elemento}
          className={estilos.mapa}
          aria-label="Mapa geográfico"
          tabIndex={mapa ? 0 : -1}
          data-foco-mapa={mapa ? '' : undefined}
          onPointerDown={(e) => {
            if (!(e.target instanceof Element) || !e.target.closest('button,a,summary'))
              elemento.current?.focus({ preventScroll: true });
          }}
        />
        {mapa && (
          <span className={estilos.miraControle} aria-hidden="true">
            <Icone de={Crosshair} />
          </span>
        )}
      </div>
      {(!mapa || falha) && (
        <div className={estilos.aviso} role="status">
          {semWebGL ? 'Mapa indisponível: WebGL2 não suportado.' : falha || 'Carregando mapa real…'}
          {falha && (
            <Botao
              onClick={() => {
                setMapa(undefined);
                setDiagnostico(undefined);
                setFalha('');
                setTentativa((t) => t + 1);
              }}
            >
              Tentar novamente
            </Botao>
          )}
        </div>
      )}
      <div className={estilos.controles} role="group" aria-label="Controles do mapa">
        <Botao
          disabled={!mapa}
          aria-label="Aproximar"
          title="Aproximar"
          onClick={() => mover((m) => m.jumpTo({ zoom: m.getZoom() + 1 }))}
        >
          <Icone de={Plus} />
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Afastar"
          title="Afastar"
          onClick={() => mover((m) => m.jumpTo({ zoom: m.getZoom() - 1 }))}
        >
          <Icone de={Minus} />
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Alternar inclinação"
          title="Alternar inclinação"
          onClick={() => mover((m) => m.jumpTo({ pitch: m.getPitch() > 0 ? 0 : 45 }))}
        >
          <Icone de={Compass} />
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Girar mapa"
          title="Girar mapa"
          onClick={() => mover((m) => m.jumpTo({ bearing: m.getBearing() + 45 }))}
        >
          <Icone de={RotateCcw} />
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Restaurar mapa 2D norte"
          title="Restaurar mapa 2D norte"
          onClick={() => mover((m) => m.jumpTo({ pitch: 0, bearing: 0 }))}
        >
          2D
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Centralizar pelo GPS"
          title="Centralizar pelo GPS"
          onClick={centrar}
        >
          <Icone de={Crosshair} />
        </Botao>
        <Botao
          aria-label={gps.solicitado ? 'Desligar GPS' : 'Ativar GPS'}
          title={gps.solicitado ? 'Desligar GPS' : 'Ativar GPS'}
          selecionado={gps.solicitado}
          onClick={() => {
            seguir.current = true;
            gps.alternar();
          }}
        >
          <Icone de={LocateFixed} />
        </Botao>
        <Botao
          disabled={!mapa}
          aria-label="Selecionar centro do mapa"
          title="Selecionar centro do mapa"
          onClick={() => {
            if (mapa) {
              const c = mapa.getCenter().wrap();
              aoPonto({ latitude: c.lat, longitude: c.lng });
            }
          }}
        >
          <Icone de={MapPin} />
        </Botao>
      </div>
      <details className={estilos.busca}>
        <summary>Buscar no mapa</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void buscar();
          }}
        >
          <CampoTexto
            rotulo="Endereço ou estabelecimento"
            type="search"
            value={consulta}
            maxLength={160}
            onChange={(e) => setConsulta(e.target.value)}
          />
          <Botao type="submit" disabled={!mapa || buscando || !consulta.trim()}>
            <Icone de={Search} /> Buscar
          </Botao>
        </form>
        <p>
          {regiao
            ? 'Busca local: locais cadastrados e POIs visíveis.'
            : 'A consulta explícita pode ser enviada ao geocodificador VersaTiles. Não envie endereços privados.'}
        </p>
        {msgBusca && <p role="status">{msgBusca}</p>}
        {resultados.map((p, i) => (
          <Botao
            key={i}
            onClick={() => {
              mover((m) => m.jumpTo({ center: lngLat(p), zoom: 16 }));
              setResultados([]);
            }}
          >
            {p.nome} — visualizar
          </Botao>
        ))}
        {!regiao && consulta.trim() && (
          <a
            href={
              'https://www.openstreetmap.org/search?query=' + encodeURIComponent(consulta.trim())
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Pesquisar endereço no OpenStreetMap (externo)
          </a>
        )}
        <p>Depois de localizar, selecione o ponto no mapa.</p>
        <details className={estilos.diagnostico}>
          <summary>Diagnóstico do mapa</summary>
          <dl>
            <dt>Provedor</dt>
            <dd>{regiao ? 'Protomaps offline' : provedor.nome}</dd>
            <dt>WebGL2 (API)</dt>
            <dd>{semWebGL ? 'Indisponível' : 'Disponível'}</dd>
            <dt>Área do mapa</dt>
            <dd>{diagnostico?.area ?? '—'} px</dd>
            <dt>Canvas</dt>
            <dd>{diagnostico?.canvas ?? '—'} px</dd>
            <dt>Estilo</dt>
            <dd>{diagnostico?.estilo ? 'Carregado' : 'Aguardando'}</dd>
            <dt>Tiles</dt>
            <dd>{diagnostico?.tiles ? 'Encerrados' : 'Aguardando'}</dd>
            <dt>Erros recebidos</dt>
            <dd>{diagnostico?.erros ?? '—'}</dd>
          </dl>
          {falha && <p>{falha}</p>}
          <Botao
            disabled={semWebGL}
            onClick={() => {
              const atual = mapaAtual.current;
              const alvo = elemento.current;
              if (!atual || !alvo) return;
              atual.resize();
              atual.triggerRepaint();
              setDiagnostico(medirMapa(atual, alvo, diagnostico?.erros ?? 0));
            }}
          >
            Reajustar mapa
          </Botao>
        </details>
      </details>
      {regiao &&
        gps.posicao &&
        (gps.posicao.latitude < regiao.limites[1] ||
          gps.posicao.latitude > regiao.limites[3] ||
          gps.posicao.longitude < regiao.limites[0] ||
          gps.posicao.longitude > regiao.limites[2]) && (
          <p className={estilos.avisoGPS} role="status">
            Posição atual fora da região offline.
          </p>
        )}
      {gps.mensagem && (
        <p className={estilos.avisoGPS} role="status">
          {gps.mensagem}
        </p>
      )}
      {mapa &&
        locais.map((l) => (
          <MarcadorHTML key={l.id} mapa={mapa} ponto={l.coordenadas}>
            <Botao
              className={estilos.marcador}
              aria-label={'Local: ' + l.nome + ' — ' + l.pendentes + ' missões pendentes'}
              selecionado={selecionado === l.id}
              onClick={() => aoLocal(l.id)}
            >
              <IconeCatalogo icone={l.icone} cor={l.cor} />
              <span>{l.nome}</span>
              {l.pendentes > 0 && <span className={estilos.contador}>{l.pendentes}</span>}
            </Botao>
          </MarcadorHTML>
        ))}
      {mapa && ponto && (
        <MarcadorHTML mapa={mapa} ponto={ponto}>
          <span className={estilos.pinoSelecao} aria-label="Ponto selecionado">
            <Icone de={MapPin} />
          </span>
        </MarcadorHTML>
      )}
      {mapa && gps.posicao && (
        <MarcadorHTML mapa={mapa} ponto={gps.posicao}>
          <span
            className={estilos.pinoGPS}
            role="img"
            aria-label={
              'Sua posição, precisão aproximada ' + Math.round(gps.posicao.precisao) + ' metros'
            }
          />
        </MarcadorHTML>
      )}
    </>
  );
}
