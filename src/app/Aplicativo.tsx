import { useState } from 'react';
import { Botao } from '../componentes/Botao/Botao';
import { Painel } from '../componentes/Painel/Painel';
import estilos from './Aplicativo.module.css';

const OPCOES = ['Rosa', 'Violeta', 'Ciano'];

export function Aplicativo() {
  const [escolha, setEscolha] = useState('Rosa');

  return (
    <div>
      <header className={estilos.cabecalho}>
        <span className={estilos.marca}>WAYPOINT</span>
      </header>
      <main className={estilos.conteudo}>
        <Painel titulo="Fase 2: identidade visual" nivelTitulo={1}>
          <p className={estilos.texto}>
            Demonstração de componentes. Missões, mapa, locais e calendário ainda não foram
            implementados. Nenhum dado é salvo ou sincronizado.
          </p>
        </Painel>
        <Painel titulo="Botões" recolhivel>
          <div className={estilos.linha}>
            <Botao variante="primario">Primário</Botao>
            <Botao>Secundário</Botao>
            <Botao variante="discreto">Discreto</Botao>
            <Botao disabled>Desabilitado</Botao>
          </div>
        </Painel>
        <Painel titulo="Seleção" recolhivel>
          <div className={estilos.linha} role="group" aria-label="Cor de exemplo">
            {OPCOES.map((opcao) => (
              <Botao key={opcao} selecionado={escolha === opcao} onClick={() => setEscolha(opcao)}>
                {opcao}
              </Botao>
            ))}
          </div>
        </Painel>
      </main>
    </div>
  );
}
