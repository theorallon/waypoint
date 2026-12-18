import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Botao } from '../Botao/Botao';
import estilos from './Modal.module.css';

type Propriedades = {
  aberto: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
  bloqueado?: boolean;
  amplo?: boolean;
  rotuloFechar?: string;
};

export function Modal({
  aberto,
  titulo,
  aoFechar,
  children,
  bloqueado = false,
  amplo = false,
  rotuloFechar = 'Fechar',
}: Propriedades) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!aberto || !dialogo) return;
    const anterior = document.activeElement as HTMLElement | null;
    // showModal torna o resto da página inerte e fecha com Esc.
    if (!dialogo.open) dialogo.showModal();
    return () => {
      if (dialogo.open) dialogo.close();
      if (anterior?.isConnected) anterior.focus();
    };
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className={amplo ? estilos.modal + ' ' + estilos.amplo : estilos.modal}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault();
        if (!bloqueado) aoFechar();
      }}
      // Alguns navegadores fecham no segundo Esc sem emitir "cancel".
      onClose={() => {
        if (aberto && !ref.current?.open) aoFechar();
      }}
    >
      <h2 id={idTitulo}>{titulo}</h2>
      {children}
      <Botao variante="secundario" disabled={bloqueado} onClick={aoFechar}>
        {rotuloFechar}
      </Botao>
    </dialog>
  );
}
