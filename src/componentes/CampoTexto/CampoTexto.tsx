import type { ComponentPropsWithRef } from 'react';
import { Campo, type PropriedadesCampo } from '../Campo/Campo';

export type PropriedadesCampoTexto = Omit<ComponentPropsWithRef<'input'>, 'type' | 'className'> &
  PropriedadesCampo & {
    type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'date';
  };

export function CampoTexto({
  rotulo,
  ajuda,
  erro,
  id,
  type = 'text',
  'aria-describedby': descricaoExtra,
  ...propriedades
}: PropriedadesCampoTexto) {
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
        // data-teclado-virtual indica ao futuro teclado virtual que este alvo recebe texto.
        <input {...propriedades} {...atributos} type={type} data-teclado-virtual={type} />
      )}
    </Campo>
  );
}
