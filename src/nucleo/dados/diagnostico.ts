import { z } from 'zod';
import type { CodigoFalha } from './repositorio';
const CHAVE = 'waypoint:diagnostico:v1';
const esquema = z
  .array(
    z.strictObject({
      codigo: z.enum([
        'armazenamento',
        'quota',
        'corrompido',
        'versao',
        'conflito',
        'validacao',
        'coordenacao',
        'backup-invalido',
        'transferencia-invalida',
      ]),
      data: z.iso.datetime(),
    }),
  )
  .max(20);
export type RegistroErro = z.infer<typeof esquema>[number];
export function lerDiagnostico(): RegistroErro[] {
  try {
    return esquema.parse(JSON.parse(localStorage.getItem(CHAVE) ?? '[]'));
  } catch {
    return [];
  }
}
export function registrarDiagnostico(
  codigo: CodigoFalha | 'backup-invalido' | 'transferencia-invalida',
) {
  try {
    const lista = lerDiagnostico();
    const agora = new Date();
    const ultimo = lista.at(-1);
    // Nada de conteúdo de registros, URLs, mensagens de exceções, IDs ou coordenadas.
    if (ultimo?.codigo === codigo && agora.getTime() - Date.parse(ultimo.data) < 60_000) return;
    localStorage.setItem(
      CHAVE,
      JSON.stringify([...lista, { codigo, data: agora.toISOString() }].slice(-20)),
    );
  } catch {
    /* Quota/corrupção não pode impedir o aplicativo. */
  }
}
export function limparDiagnostico() {
  try {
    localStorage.removeItem(CHAVE);
    return true;
  } catch {
    return false;
  }
}
