import { z } from 'zod';
import { esquemaDados, type Dados } from './contratos';
import { limparRetencao } from './retencao';
export const LIMITE_BACKUP = 5 * 1024 * 1024;
const esquemaBackup = z.strictObject({
  aplicativo: z.literal('WAYPOINT'),
  formato: z.literal('backup-local-v1'),
  exportadoEm: z.iso.datetime(),
  dados: esquemaDados,
});
export type Backup = z.infer<typeof esquemaBackup>;
export function criarBackup(dados: Dados, agora = new Date()): string {
  const copia = structuredClone(dados);
  limparRetencao(copia, agora.getTime());
  const texto = JSON.stringify(
    esquemaBackup.parse({
      aplicativo: 'WAYPOINT',
      formato: 'backup-local-v1',
      exportadoEm: agora.toISOString(),
      dados: copia,
    }),
    null,
    2,
  );
  if (new Blob([texto]).size > LIMITE_BACKUP) throw Error('Backup acima do limite de 5 MB.');
  return texto;
}
export function lerBackup(texto: string, agora = new Date()): Backup {
  if (new Blob([texto]).size > LIMITE_BACKUP) throw Error('Backup acima do limite de 5 MB.');
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch {
    throw Error('Arquivo JSON inválido.');
  }
  const r = esquemaBackup.safeParse(valor);
  if (!r.success) throw Error('Backup incompatível, inválido ou de versão não suportada.');
  limparRetencao(r.data.dados, agora.getTime());
  return r.data;
}
