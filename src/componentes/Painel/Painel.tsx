import { useId, useState, type ReactNode } from 'react';
import { Botao } from '../Botao/Botao';
import estilos from './Painel.module.css';

export type PropriedadesPainel = {
  titulo: string;
  children: ReactNode;
  nivelTitulo?: 1 | 2 | 3;
  recolhivel?: boolean;
  inicialmenteAberto?: boolean;
};

export function Painel({
  titulo,
  children,
  nivelTitulo = 2,
  recolhivel = false,
  inicialmenteAberto = true,
}: PropriedadesPainel) {
  const [aberto, setAberto] = useState(inicialmenteAberto);
  const id = useId();
  const idTitulo = `${id}-titulo`;
  const idConteudo = `${id}-conteudo`;
  const Titulo = `h${nivelTitulo}` as const;
  const visivel = !recolhivel || aberto;

  return (
    <section className={estilos.painel} aria-labelledby={idTitulo} data-grupo-navegacao="">
      <header className={estilos.cabecalho}>
        <Titulo id={idTitulo} className={estilos.titulo}>
          {titulo}
        </Titulo>
        {recolhivel && (
          <Botao
            variante="discreto"
            aria-expanded={aberto}
            aria-controls={idConteudo}
            aria-label={`${aberto ? 'Recolher' : 'Expandir'} ${titulo}`}
            onClick={() => setAberto((atual) => !atual)}
          >
            <span aria-hidden="true">{aberto ? '▲' : '▼'}</span>
          </Botao>
        )}
      </header>
      <div id={idConteudo} className={estilos.conteudo} hidden={!visivel}>
        {children}
      </div>
    </section>
  );
}
