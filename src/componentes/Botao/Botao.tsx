import type { ComponentPropsWithRef } from 'react';
import estilos from './Botao.module.css';

export type VarianteBotao = 'primario' | 'secundario' | 'discreto';

export type PropriedadesBotao = ComponentPropsWithRef<'button'> & {
  variante?: VarianteBotao;
  /** Informe apenas em botões de alternância ou escolha; anunciado como "pressionado". */
  selecionado?: boolean;
};

export function Botao({
  variante = 'secundario',
  selecionado,
  type = 'button',
  className,
  ...propriedades
}: PropriedadesBotao) {
  return (
    <button
      {...propriedades}
      type={type}
      aria-pressed={selecionado}
      // Marca os alvos que o futuro gerenciador de entradas poderá percorrer.
      data-navegavel=""
      className={[estilos.botao, estilos[variante], className].filter(Boolean).join(' ')}
    />
  );
}
