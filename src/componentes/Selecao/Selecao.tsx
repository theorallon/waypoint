import type { ComponentPropsWithRef } from 'react';
import { Campo, type PropriedadesCampo } from '../Campo/Campo';

export type OpcaoSelecao = { valor: string; rotulo: string; desabilitada?: boolean };

export type PropriedadesSelecao = Omit<
  ComponentPropsWithRef<'select'>,
  'children' | 'className' | 'multiple' | 'size'
> &
  PropriedadesCampo & {
    opcoes: readonly OpcaoSelecao[];
    /** Texto da opção sem valor, como "Escolha uma categoria". */
    textoVazio?: string;
  };

export function Selecao({
  rotulo,
  ajuda,
  erro,
  id,
  opcoes,
  textoVazio,
  'aria-describedby': descricaoExtra,
  ...propriedades
}: PropriedadesSelecao) {
  return (
    <Campo
      rotulo={rotulo}
      ajuda={ajuda}
      erro={erro}
      id={id}
      obrigatorio={propriedades.required}
      descricaoExtra={descricaoExtra}
    >
      {(atributos) => (
        <select {...propriedades} {...atributos}>
          {textoVazio !== undefined && <option value="">{textoVazio}</option>}
          {opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor} disabled={opcao.desabilitada}>
              {opcao.rotulo}
            </option>
          ))}
        </select>
      )}
    </Campo>
  );
}
