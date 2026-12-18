import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { capturarPosicao } from '../../estado/GPS';
import { coordenadasDoLink, type Coordenadas } from './coordenadas';

export function CapturaCoordenadas({
  aoCapturar,
  link,
  disabled,
}: {
  aoCapturar: (p: Coordenadas) => void;
  link: string;
  disabled?: boolean;
}) {
  const [mensagem, setMensagem] = useState('');
  const [buscando, setBuscando] = useState(false);
  async function capturar() {
    setBuscando(true);
    setMensagem('');
    try {
      const p = await capturarPosicao();
      aoCapturar(p);
      setMensagem(
        'Posição recebida (precisão aproximada: ' +
          Math.round(p.precisao) +
          ' m). Confira antes de salvar.',
      );
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : 'Não foi possível obter a posição.');
    } finally {
      setBuscando(false);
    }
  }
  function extrair() {
    try {
      const p = coordenadasDoLink(link.trim());
      if (p) {
        aoCapturar(p);
        setMensagem(
          'Coordenadas extraídas. Confirme o ponto: alguns links indicam o centro da câmera, não o estabelecimento.',
        );
        return;
      }
    } catch {
      /* link malformado */
    }
    setMensagem(
      'O link não contém coordenadas legíveis. Abra o link no Google Maps, copie o endereço completo com coordenadas ou informe o ponto manualmente.',
    );
  }
  return (
    <div style={{ display: 'grid', gap: '.5rem' }}>
      <Botao onClick={() => void capturar()} disabled={disabled || buscando}>
        {buscando ? 'Obtendo posição…' : 'Usar posição atual'}
      </Botao>
      <Botao onClick={extrair} disabled={disabled || !link.trim()}>
        Extrair coordenadas do link
      </Botao>
      {mensagem && <p role="status">{mensagem}</p>}
    </div>
  );
}
