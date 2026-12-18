import { Botao } from '../Botao/Botao';
import estilos from './ListaDetalhe.module.css';

export type Item = { id: string; nome: string; resumo: string; detalhe: string };

type Propriedades = {
  itens: readonly Item[];
  escolhido?: string;
  aoEscolher: (id: string, origem: HTMLButtonElement) => void;
};

export function Lista({ itens, escolhido, aoEscolher }: Propriedades) {
  if (itens.length === 0) return <p>Nenhum item de demonstração neste filtro.</p>;
  return (
    <ul className={estilos.lista}>
      {itens.map((item) => (
        <li key={item.id}>
          <Botao
            className={estilos.item}
            selecionado={item.id === escolhido}
            onClick={(evento) => aoEscolher(item.id, evento.currentTarget)}
          >
            <span>{item.nome}</span>
            <small>{item.resumo}</small>
          </Botao>
        </li>
      ))}
    </ul>
  );
}
