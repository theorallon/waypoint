import { z } from 'zod';
import { dadosVazios, esquemaDados, type Dados } from './contratos';

export const LIMITE_BASES = 4;
export const esquemaPonto = z.strictObject({ id: z.uuid(), dados: esquemaDados });
export const esquemaTransferencia = z
  .strictObject({
    versao: z.literal(1),
    origem: z.uuid(),
    atual: esquemaPonto,
    ancestrais: z.array(z.uuid()).max(LIMITE_BASES),
    jaImportou: z.boolean(),
  })
  .refine((v) => new Set(v.ancestrais).size === v.ancestrais.length);
export const esquemaSincronizacaoManual = z
  .strictObject({
    identidade: z.uuid().optional(),
    bases: z.array(esquemaPonto).max(LIMITE_BASES),
    jaImportou: z.boolean(),
  })
  .refine((v) => new Set(v.bases.map((p) => p.id)).size === v.bases.length);
export type Ponto = z.infer<typeof esquemaPonto>;
export type Transferencia = z.infer<typeof esquemaTransferencia>;
export type SincronizacaoManual = z.infer<typeof esquemaSincronizacaoManual>;
export const semSincronizacao = (): SincronizacaoManual => ({ bases: [], jaImportou: false });

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
export function iguais(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => iguais(v, b[i]));
  if (!objeto(a) || !objeto(b)) return false;
  const chaves = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...chaves].every((c) =>
    iguais(Object.hasOwn(a, c) ? a[c] : undefined, Object.hasOwn(b, c) ? b[c] : undefined),
  );
}
export function dadosCompartilhados(dados: Dados): Dados {
  // Remapeamento e preferências de hardware pertencem ao dispositivo.
  return { ...structuredClone(dados), controles: {} };
}
export function registrarPonto(
  meta: SincronizacaoManual,
  ponto: Ponto,
  importado = false,
): SincronizacaoManual {
  return {
    identidade: meta.identidade ?? crypto.randomUUID(),
    jaImportou: meta.jaImportou || importado,
    bases: [...meta.bases.filter((p) => p.id !== ponto.id), ponto].slice(-LIMITE_BASES),
  };
}
export function prepararExportacao(
  dados: Dados,
  meta: SincronizacaoManual,
  novoId = () => crypto.randomUUID(),
) {
  const compartilhados = dadosCompartilhados(dados);
  const ultimo = meta.bases.at(-1);
  const atual =
    ultimo && iguais(ultimo.dados, compartilhados)
      ? ultimo
      : { id: novoId(), dados: compartilhados };
  const atualizada = registrarPonto(meta, atual);
  const transferencia: Transferencia = {
    versao: 1,
    origem: atualizada.identidade!,
    atual,
    ancestrais: meta.bases.map((p) => p.id),
    jaImportou: meta.jaImportou,
  };
  return { transferencia, meta: atualizada };
}
export type Conflito = { chave: string; caminho: string[]; local: unknown; recebido: unknown };
export type Escolhas = Record<string, 'local' | 'recebido'>;
const metadados = new Set(['criadaEm', 'atualizadaEm', 'revisao']);
function semMetadados(v: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(v).filter(([c]) => !metadados.has(c)));
}
export function mesclarDados(base: Dados, local: Dados, recebido: Dados, escolhas: Escolhas = {}) {
  const conflitos: Conflito[] = [];
  function juntar(a: unknown, l: unknown, r: unknown, caminho: string[]): unknown {
    if (caminho.length === 3 && caminho[0] === 'recorrencias' && caminho[2] === 'geradaAte') {
      return [a, l, r]
        .filter((v): v is string => typeof v === 'string')
        .sort()
        .at(-1);
    }
    if (iguais(l, r)) return l;
    if (iguais(a, l)) return r;
    if (iguais(a, r)) return l;
    const registro =
      caminho.length === 2 && objeto(l) && objeto(r) && typeof l.id === 'string' && l.id === r.id;
    const unir =
      objeto(l) &&
      objeto(r) &&
      (objeto(a) || (registro && iguais(semMetadados(l), semMetadados(r))));
    if (unir) {
      const origem = objeto(a) ? a : {};
      const chaves = new Set([...Object.keys(origem), ...Object.keys(l), ...Object.keys(r)]);
      const entradas: [string, unknown][] = [];
      for (const c of chaves) {
        const valor = (o: Record<string, unknown>) => (Object.hasOwn(o, c) ? o[c] : undefined);
        let v: unknown;
        if (registro && c === 'revisao') v = Math.max(Number(l[c]), Number(r[c])) + 1;
        else if (registro && (c === 'criadaEm' || c === 'atualizadaEm')) {
          const datas = [String(l[c]), String(r[c])].sort();
          v = c === 'criadaEm' ? datas[0] : datas[1];
        } else v = juntar(valor(origem), valor(l), valor(r), [...caminho, c]);
        if (v !== undefined) entradas.push([c, v]);
      }
      return Object.fromEntries(entradas);
    }
    const chave = JSON.stringify(caminho);
    if (Object.hasOwn(escolhas, chave)) return escolhas[chave] === 'recebido' ? r : l;
    conflitos.push({ chave, caminho, local: l, recebido: r });
    return l;
  }
  const candidato = juntar(
    dadosCompartilhados(base),
    dadosCompartilhados(local),
    dadosCompartilhados(recebido),
    [],
  );
  const validacao = esquemaDados.safeParse({ ...(candidato as Dados), controles: local.controles });
  return { conflitos, dados: validacao.success ? validacao.data : null };
}
export function prepararImportacao(
  dados: Dados,
  meta: SincronizacaoManual,
  arquivo: Transferencia,
) {
  const atual = dadosCompartilhados(dados);
  const conhecido = meta.bases.find((p) => p.id === arquivo.atual.id);
  if (conhecido && !iguais(conhecido.dados, arquivo.atual.dados))
    throw new Error('Arquivo incoerente com a versão conhecida.');
  const ids = [arquivo.atual.id, ...arquivo.ancestrais.slice().reverse()];
  const comum = ids.map((id) => meta.bases.find((p) => p.id === id)).find(Boolean);
  const vazio = iguais(atual, dadosVazios()) && meta.bases.length === 0 && !meta.jaImportou;
  if (
    !comum &&
    !vazio &&
    (meta.jaImportou || arquivo.jaImportou || meta.identidade === arquivo.origem)
  )
    throw new Error(
      'Não há uma versão de origem em comum. Use um arquivo mais recente de um dispositivo já conciliado; nenhum dado foi alterado.',
    );
  const base = comum?.dados ?? dadosVazios();
  return { base, meta: registrarPonto(meta, arquivo.atual, true) };
}
