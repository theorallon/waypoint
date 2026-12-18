import type { ReactNode } from 'react';
import { Botao } from '../Botao/Botao';
import estilos from './ListaDetalhe.module.css';

export type Item = { id: string; nome: string; resumo: string; detalhe: string; icone?: ReactNode };

type Propriedades = {
  itens: readonly Item[];
  textoVazio?: string;
  escolhido?: string;
  aoEscolher: (id: string, origem: HTMLButtonElement) => void;
};

export function Lista({
  itens,
  escolhido,
  aoEscolher,
  textoVazio = 'Nenhum registro encontrado.',
}: Propriedades) {
  if (itens.length === 0) return <p>{textoVazio}</p>;
  return (
    <ul className={estilos.lista}>
      {itens.map((item) => (
        <li key={item.id}>
          <Botao
            className={estilos.item}
            aria-label={[item.nome, item.resumo].filter(Boolean).join(' ')}
            selecionado={item.id === escolhido}
            onClick={(evento) => aoEscolher(item.id, evento.currentTarget)}
          >
            <span className={estilos.nome}>
              {item.icone}
              {item.nome}
            </span>
            <small>{item.resumo}</small>
          </Botao>
        </li>
      ))}
    </ul>
  );
}
