import { Crosshair, Minus, Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Botao } from '../componentes/Botao/Botao';
import { Icone } from '../componentes/Icone/Icone';
import { Lista } from '../componentes/ListaDetalhe/ListaDetalhe';
import { Painel } from '../componentes/Painel/Painel';
import { LOCAIS, MISSOES } from './demonstracao';
import estilos from './Mapa.module.css';

const CONTROLES = [
  { nome: 'Aproximar', icone: Plus },
  { nome: 'Afastar', icone: Minus },
  { nome: 'Centralizar pelo GPS', icone: Crosshair },
];

export function Mapa() {
  const [id, setId] = useState<string>();
  const origem = useRef<HTMLButtonElement>(null);

  function fecharDetalhes() {
    setId(undefined);
    if (origem.current?.isConnected && !origem.current.closest('[hidden]')) origem.current.focus();
    if (!origem.current || document.activeElement !== origem.current) {
      document.getElementById('conteudo')?.focus();
    }
  }
  const missao = MISSOES.find((m) => m.id === id);

  return (
    <div className={estilos.tela}>
      <h1 className={estilos.aviso}>Mapa ilustrativo: sem dados geográficos</h1>
      <div className={estilos.mapa} aria-hidden="true">
        {LOCAIS.map((local) => (
          <span key={local.id} className={estilos.marcador}>
            ◆ {local.nome}
          </span>
        ))}
      </div>
      <div
        className={estilos.controles}
        role="group"
        aria-label="Controles do mapa (indisponíveis)"
      >
        {CONTROLES.map((c) => (
          <Botao key={c.nome} disabled aria-label={`${c.nome} (indisponível)`}>
            <Icone de={c.icone} />
          </Botao>
        ))}
      </div>
      <div className={estilos.sobreposto}>
        <div className={estilos.missoes}>
          <Painel titulo="Missões de demonstração" recolhivel>
            <Lista
              itens={MISSOES}
              escolhido={id}
              aoEscolher={(selecionado, botao) => {
                origem.current = botao;
                setId(selecionado);
              }}
            />
          </Painel>
        </div>
        {missao && (
          <div className={estilos.detalhe}>
            <Painel titulo={missao.nome}>
              <p>{missao.detalhe}</p>
              <Botao onClick={fecharDetalhes}>
                <Icone de={X} /> Fechar detalhes
              </Botao>
            </Painel>
          </div>
        )}
      </div>
    </div>
  );
}
