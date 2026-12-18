import { useId, type ReactNode } from 'react';
import estilos from './Campo.module.css';

export type PropriedadesCampo = {
  rotulo: string;
  ajuda?: string;
  erro?: string;
};

type AtributosControle = {
  id: string;
  className: string | undefined;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  'data-navegavel': '';
};

type Propriedades = PropriedadesCampo & {
  id?: string;
  obrigatorio?: boolean;
  descricaoExtra?: string;
  children: (atributos: AtributosControle) => ReactNode;
};

/** Estrutura comum de rótulo, ajuda e erro. Uso interno dos campos. */
export function Campo({
  rotulo,
  ajuda,
  erro,
  id,
  obrigatorio,
  descricaoExtra,
  children,
}: Propriedades) {
  const idGerado = useId();
  const idControle = id ?? idGerado;
  const idAjuda = ajuda ? `${idControle}-ajuda` : undefined;
  const idErro = erro ? `${idControle}-erro` : undefined;
  const descricao = [descricaoExtra, idAjuda, idErro].filter(Boolean).join(' ');

  return (
    <div className={estilos.campo}>
      <div>
        <label className={estilos.rotulo} htmlFor={idControle}>
          {rotulo}
        </label>
        {/* Fora do rótulo: o leitor de tela já anuncia "obrigatório" pelo atributo required. */}
        {obrigatorio && (
          <span className={estilos.obrigatorio} aria-hidden="true">
            (obrigatório)
          </span>
        )}
      </div>
      {children({
        id: idControle,
        className: estilos.controle,
        'aria-invalid': erro ? true : undefined,
        'aria-describedby': descricao || undefined,
        'data-navegavel': '',
      })}
      {ajuda && (
        <p id={idAjuda} className={estilos.ajuda}>
          {ajuda}
        </p>
      )}
      {erro && (
        <p id={idErro} className={estilos.erro}>
          <span aria-hidden="true">⚠ </span>
          Erro: {erro}
        </p>
      )}
    </div>
  );
}
