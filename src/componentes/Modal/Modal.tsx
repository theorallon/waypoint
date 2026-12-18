import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Botao } from '../Botao/Botao';
import estilos from './Modal.module.css';

type Propriedades = { aberto: boolean; titulo: string; aoFechar: () => void; children: ReactNode };

export function Modal({ aberto, titulo, aoFechar, children }: Propriedades) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!aberto || !dialogo) return;
    const anterior = document.activeElement as HTMLElement | null;
    // showModal torna o resto da página inerte e fecha com Esc.
    dialogo.showModal();
    return () => {
      dialogo.close();
      anterior?.focus();
    };
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      className={estilos.modal}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault();
        aoFechar();
      }}
      // Alguns navegadores fecham no segundo Esc sem emitir "cancel".
      onClose={() => aberto && aoFechar()}
    >
      <h2 id={idTitulo}>{titulo}</h2>
      {children}
      <Botao variante="primario" onClick={aoFechar}>
        Fechar
      </Botao>
    </dialog>
  );
}
