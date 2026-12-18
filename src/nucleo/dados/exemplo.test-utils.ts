import type { Dados } from './contratos';
export const ID_CATEGORIA = '00000000-0000-4000-8000-000000000001';
export const ID_MISSAO = '00000000-0000-4000-8000-000000000002';
export const ID_LOCAL = '00000000-0000-4000-8000-000000000003';
export const ID_CATEGORIA_LOCAL = '00000000-0000-4000-8000-000000000004';
export const ID_RECORRENCIA = '00000000-0000-4000-8000-000000000005';
export const INSTANTE = '2026-12-17T12:00:00Z';
export function criarExemplo(dados: Dados): undefined {
  dados.categoriasMissoes[ID_CATEGORIA] = {
    id: ID_CATEGORIA,
    nome: 'Teste',
    icone: 'list-checks',
    cor: '#63E5D7',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
  dados.missoes[ID_MISSAO] = {
    id: ID_MISSAO,
    titulo: 'Missão fictícia',
    categoriaId: ID_CATEGORIA,
    vinculo: { tipo: 'nenhum' },
    prioridade: 'normal',
    status: 'pendente',
    checklist: {},
    politicaAtraso: 'manterPendente',
    politicaOcorrenciaPerdida: 'registrarESeguir',
    criadaEm: INSTANTE,
    atualizadaEm: INSTANTE,
    revisao: 1,
  };
}
export function armazenamentoFalso() {
  const dados = new Map<string, string>();
  let bloquear = false;
  return {
    dados,
    bloquearEscrita: () => {
      bloquear = true;
    },
    getItem: (chave: string) => dados.get(chave) ?? null,
    setItem: (chave: string, valor: string) => {
      if (bloquear) throw new DOMException('Sem espaço', 'QuotaExceededError');
      dados.set(chave, valor);
    },
  };
}
export function travaFalsa() {
  let fila = Promise.resolve();
  return <T>(_chave: string, tarefa: () => T): Promise<T> => {
    const resultado = fila.then(tarefa);
    fila = resultado.then(
      () => undefined,
      () => undefined,
    );
    return resultado;
  };
}
