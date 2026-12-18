import type { LucideIcon } from 'lucide-react';

/** Sem rótulo o ícone é decorativo; com rótulo é anunciado como imagem. */
export function Icone({ de: Desenho, rotulo }: { de: LucideIcon; rotulo?: string }) {
  return (
    <Desenho
      size={20}
      focusable="false"
      aria-hidden={rotulo ? undefined : true}
      aria-label={rotulo}
      role={rotulo ? 'img' : undefined}
    />
  );
}
