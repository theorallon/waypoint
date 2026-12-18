import { useEffect, useRef, useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { Selecao } from '../../componentes/Selecao/Selecao';
import type { Coordenadas } from './coordenadas';
import {
  areaRegional,
  baixarRegiao,
  enumerarTiles,
  removerRegiao,
  verificarRegiao,
  urlArquivoValida,
  type Regiao,
} from './offline';

export function GerenciarRegioes({
  centro,
  regioes,
  ativa,
  aoAtivar,
  aoAtualizar,
  erro,
}: {
  centro?: Coordenadas;
  regioes: Regiao[];
  ativa: string;
  aoAtivar: (id: string) => void;
  aoAtualizar: () => Promise<void>;
  erro?: string;
}) {
  const [nome, setNome] = useState('');
  const [raio, setRaio] = useState('1');
  const [zoom, setZoom] = useState('14');
  const [url, setUrl] = useState('');
  const [arquivo, setArquivo] = useState<File>();
  const [mensagem, setMensagem] = useState('');
  const [progresso, setProgresso] = useState<{ feito: number; total: number }>();
  const [remocao, setRemocao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aceitou, setAceitou] = useState(false);
  const pedido = useRef<AbortController | null>(null);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      pedido.current?.abort();
    };
  }, []);
  let limites: ReturnType<typeof areaRegional> | undefined;
  let quantidade = 0;
  try {
    if (centro) {
      limites = areaRegional(centro, Number(raio));
      quantidade = enumerarTiles(limites, Number(zoom)).length;
    }
  } catch {
    limites = undefined;
  }
  async function iniciar() {
    if (
      !limites ||
      !quantidade ||
      !nome.trim() ||
      (!arquivo && (!urlArquivoValida(url.trim()) || !aceitou))
    )
      return;
    const control = new AbortController();
    pedido.current = control;
    setOcupado(true);
    setMensagem('');
    setProgresso({ feito: 0, total: quantidade });
    try {
      const regiao = await baixarRegiao({
        nome,
        limites,
        zoom: Number(zoom),
        fonte: arquivo ?? url.trim(),
        sinal: control.signal,
        progresso: (feito, total) => {
          if (vivo.current) setProgresso({ feito, total });
        },
      });
      if (vivo.current) {
        setMensagem('Região salva: ' + regiao.nome + '. Selecione Usar offline.');
        await aoAtualizar();
      }
    } catch (e) {
      if (vivo.current)
        setMensagem(
          control.signal.aborted
            ? 'Download cancelado.'
            : e instanceof DOMException && e.name === 'QuotaExceededError'
              ? 'Sem espaço suficiente para concluir a região.'
              : 'Não foi possível salvar a região. Confira se o arquivo oficial cobre a área e o zoom, se a conexão permite leitura parcial (Range/CORS) e se há espaço disponível.',
        );
    } finally {
      if (vivo.current) {
        setOcupado(false);
        setProgresso(undefined);
      }
    }
  }
  async function conferir(r: Regiao) {
    setOcupado(true);
    setMensagem('Verificando os arquivos locais…');
    try {
      setMensagem(
        (await verificarRegiao(r))
          ? 'Região íntegra: todos os arquivos e o tamanho esperado estão presentes. Use offline e confira a cartografia sem rede.'
          : 'Região incompleta ou corrompida. Remova-a e baixe novamente; suas missões e locais serão preservados.',
      );
    } catch {
      setMensagem('Não foi possível verificar a região.');
    } finally {
      setOcupado(false);
    }
  }
  async function excluir(id: string) {
    setOcupado(true);
    setMensagem('');
    try {
      await removerRegiao(id);
      if (ativa === id) aoAtivar('');
      await aoAtualizar();
      setRemocao('');
      setMensagem('Região removida.');
    } catch {
      setMensagem('Não foi possível remover a região.');
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      {erro && <p role="status">{erro}</p>}
      {ativa && (
        <Botao onClick={() => aoAtivar('')} disabled={ocupado}>
          Voltar ao mapa online
        </Botao>
      )}
      {regioes.length === 0 && <p>Nenhuma região baixada neste dispositivo.</p>}
      {regioes.map((r) => (
        <div
          key={r.id}
          style={{
            display: 'grid',
            gap: '0.25rem',
            padding: '0.5rem',
            border: '1px solid var(--borda)',
            borderRadius: 'var(--raio)',
          }}
        >
          <strong>{r.nome}</strong>
          <small>
            {(r.bytes / 1024 / 1024).toFixed(1)} MB · {r.tiles} tiles
          </small>
          <Botao disabled={ocupado} selecionado={ativa === r.id} onClick={() => aoAtivar(r.id)}>
            {ativa === r.id ? 'Região offline ativa' : 'Usar offline'}
          </Botao>
          <Botao disabled={ocupado} onClick={() => void conferir(r)}>
            Verificar região
          </Botao>
          {remocao === r.id ? (
            <>
              <span>Remover somente os mapas desta região?</span>
              <Botao onClick={() => void excluir(r.id)} disabled={ocupado}>
                Confirmar remoção
              </Botao>
              <Botao onClick={() => setRemocao('')}>Cancelar</Botao>
            </>
          ) : (
            <Botao disabled={ocupado} onClick={() => setRemocao(r.id)}>
              Remover região
            </Botao>
          )}
        </div>
      ))}
      <details>
        <summary>Baixar uma região</summary>
        {!centro ? (
          <p>Selecione um ponto, local ou centro no mapa para delimitar a região.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <p>Centro: ponto/local selecionado ou Casa cadastrada, se não houver seleção.</p>
            <CampoTexto
              rotulo="Nome da região"
              value={nome}
              maxLength={80}
              disabled={ocupado}
              onChange={(e) => setNome(e.target.value)}
            />
            <Selecao
              rotulo="Raio aproximado"
              value={raio}
              disabled={ocupado}
              onChange={(e) => setRaio(e.target.value)}
              opcoes={[1, 3, 5, 10].map((v) => ({ valor: String(v), rotulo: v + ' km' }))}
            />
            <Selecao
              rotulo="Detalhe do mapa"
              value={zoom}
              disabled={ocupado}
              onChange={(e) => setZoom(e.target.value)}
              opcoes={[
                { valor: '12', rotulo: 'Básico (12)' },
                { valor: '14', rotulo: 'Bairro (14)' },
                { valor: '15', rotulo: 'Ruas (15)' },
              ]}
            />
            <p>
              {quantidade
                ? quantidade + ' tiles selecionados · limite de 50 MB por região.'
                : 'Área muito grande ou inválida. Reduza o raio ou detalhe.'}
            </p>
            <p>
              Selecione um{' '}
              <a href="https://maps.protomaps.com/builds" target="_blank" rel="noreferrer">
                arquivo diário oficial do Protomaps
              </a>{' '}
              e copie seu link .pmtiles. Somente os trechos necessários serão extraídos.
            </p>
            <CampoTexto
              rotulo="Link oficial do arquivo PMTiles"
              value={url}
              disabled={ocupado || !!arquivo}
              placeholder="https://build.protomaps.com/AAAAMMDD.pmtiles"
              onChange={(e) => {
                setUrl(e.target.value);
                setAceitou(false);
              }}
            />
            <label>
              <input
                type="checkbox"
                checked={aceitou}
                disabled={ocupado || !!arquivo}
                onChange={(e) => setAceitou(e.target.checked)}
              />{' '}
              Autorizo baixar os dados da região selecionada do Protomaps. A área aproximada pode
              ser inferida pelas requisições.
            </label>
            <label>
              Ou importe um arquivo regional Protomaps (.pmtiles) já baixado (o seletor de arquivos
              do sistema requer teclado, mouse ou toque){' '}
              <input
                type="file"
                accept=".pmtiles"
                disabled={ocupado}
                onChange={(e) => setArquivo(e.target.files?.[0])}
              />
            </label>
            {arquivo && (
              <Botao disabled={ocupado} onClick={() => setArquivo(undefined)}>
                Desmarcar arquivo
              </Botao>
            )}
            <Botao
              disabled={
                ocupado ||
                !quantidade ||
                !nome.trim() ||
                (!arquivo && (!urlArquivoValida(url.trim()) || !aceitou))
              }
              onClick={() => void iniciar()}
            >
              {arquivo ? 'Importar região' : 'Baixar região'}
            </Botao>
          </div>
        )}
      </details>
      {progresso && (
        <>
          <progress
            aria-label="Progresso do download"
            value={progresso.feito}
            max={progresso.total}
          />
          <span>
            {progresso.feito} / {progresso.total} tiles
          </span>
          <Botao onClick={() => pedido.current?.abort()}>Cancelar download</Botao>
        </>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      <small>
        Mapas locais não são sincronizados. Estilo offline simplificado, sem nomes de ruas; os
        locais cadastrados mantêm seus nomes. Teste a reabertura completa com o cache PWA preparado.
      </small>
    </div>
  );
}
