import { addDays, format, getDay, parseISO } from 'date-fns';
import {
  idOcorrencia,
  type Dados,
  type Missao,
  type Ocorrencia,
  type Recorrencia,
} from '../../nucleo/dados/contratos';
import type { Contexto } from '../missoes/regras';

export const deslocarDia = (dia: string, n: number) =>
  format(addDays(parseISO(dia), n), 'yyyy-MM-dd');
export const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
export const inicioVigente = (r: Recorrencia) =>
  r.vigenteDesde && r.vigenteDesde > r.dataInicio ? r.vigenteDesde : r.dataInicio;
export function correspondeDia(r: Recorrencia, dia: string) {
  return (
    dia >= inicioVigente(r) &&
    (!r.dataFim || dia <= r.dataFim) &&
    (r.tipo === 'diaria' || r.diasSemana.includes(getDay(parseISO(dia))))
  );
}
/** No máximo sete tentativas; não percorre meses/anos para encontrar um dia. */
export function proximaData(r: Recorrencia, desde: string): string | undefined {
  const inicio = inicioVigente(r);
  const primeiro = desde > inicio ? desde : inicio;
  for (let i = 0; i < 7; i++) {
    const dia = deslocarDia(primeiro, i);
    if (r.dataFim && dia > r.dataFim) return undefined;
    if (correspondeDia(r, dia)) return dia;
  }
  return undefined;
}
export const regraDaMissao = (d: Dados, m: Missao) =>
  m.recorrenciaId ? d.recorrencias[m.recorrenciaId] : undefined;
export function checklistNovo(m: Missao) {
  return Object.fromEntries(
    Object.entries(m.checklist).map(([id, i]) => [id, { ...i, concluido: false }]),
  );
}
export function criarOcorrencia(m: Missao, r: Recorrencia, dia: string, agora: string): Ocorrencia {
  return {
    id: idOcorrencia(m.id, dia),
    missaoId: m.id,
    dataProgramada: dia,
    dataPrazo: dia,
    status: 'pendente',
    checklist: checklistNovo(m),
    revisaoRegra: r.revisao,
    revisao: 1,
    criadaEm: agora,
    atualizadaEm: agora,
  };
}
/** A ocorrência tem metadados gerais compartilhados; estado e checklist pertencem só à data. */
export function projetarOcorrencia(d: Dados, o: Ocorrencia): Missao | undefined {
  const m = d.missoes[o.missaoId];
  if (!m) return;
  return {
    ...m,
    id: o.id,
    dataInicio: o.dataProgramada,
    dataPrazo: o.dataPrazo ?? o.dataProgramada,
    politicaAtraso:
      m.politicaOcorrenciaPerdida === 'registrarESeguir'
        ? 'encerrarNaoRealizada'
        : 'manterPendente',
    checklist: structuredClone(o.checklist),
    status: o.status,
    concluidaEm: o.concluidaEm,
    encerramento: o.encerramento,
    revisao: o.revisao,
    criadaEm: o.criadaEm,
    atualizadaEm: o.atualizadaEm,
  };
}
export function atualizarOcorrencia(d: Dados, m: Missao) {
  const o = d.ocorrencias[m.id];
  if (!o) return;
  Object.assign(o, {
    checklist: m.checklist,
    status: m.status,
    concluidaEm: m.concluidaEm,
    encerramento: m.encerramento,
    revisao: m.revisao,
    atualizadaEm: m.atualizadaEm,
  });
}
export const ehOcorrencia = (m: Missao) => m.id.includes(':');
export const ehSerie = (m: Missao) => !!m.recorrenciaId && !ehOcorrencia(m);
export function modeloDe(d: Dados, m: Missao) {
  return ehOcorrencia(m) ? d.missoes[m.id.split(':')[0]!] : m;
}
/** Percorre apenas datas devidas, sem gerar o futuro. Última ocorrência persistida é o cursor. */
export function proximasDevidas(
  d: Dados,
  hoje: string,
  limite = 31,
): { regra: Recorrencia; dia: string }[] {
  const ultimas = new Map<string, string>();
  for (const o of Object.values(d.ocorrencias)) {
    if ((ultimas.get(o.missaoId) ?? '') < o.dataProgramada)
      ultimas.set(o.missaoId, o.dataProgramada);
  }
  const resultado: { regra: Recorrencia; dia: string }[] = [];
  for (const r of Object.values(d.recorrencias)) {
    const ultimaPersistida = ultimas.get(r.missaoId);
    const ultima = [ultimaPersistida, r.geradaAte]
      .filter((v): v is string => !!v)
      .sort()
      .at(-1);
    let dia = proximaData(r, ultima ? deslocarDia(ultima, 1) : inicioVigente(r));
    while (dia && dia <= hoje && resultado.length < limite) {
      resultado.push({ regra: r, dia });
      dia = proximaData(r, deslocarDia(dia, 1));
    }
    if (resultado.length >= limite) break;
  }
  return resultado;
}
export function materializarDevidas(d: Dados, hoje: string, ctx: Contexto, limite = 31) {
  for (const { regra, dia } of proximasDevidas(d, hoje, limite)) {
    const m = d.missoes[regra.missaoId];
    if (!m) continue;
    const o = criarOcorrencia(m, regra, dia, ctx.agora.toISOString());
    if (!d.ocorrencias[o.id]) d.ocorrencias[o.id] = o;
  }
}
export function previstaNoDia(d: Dados, m: Missao, r: Recorrencia, dia: string) {
  const id = idOcorrencia(m.id, dia);
  return projetarOcorrencia(d, d.ocorrencias[id] ?? criarOcorrencia(m, r, dia, m.atualizadaEm));
}
export function buscarExibida(d: Dados, id: string, hoje: string) {
  if (d.missoes[id]) return d.missoes[id];
  if (d.ocorrencias[id]) return projetarOcorrencia(d, d.ocorrencias[id]);
  const [mid, dia, ...resto] = id.split(':');
  const m = mid ? d.missoes[mid] : undefined;
  const r = m && regraDaMissao(d, m);
  if (!m || !r || !dia || resto.length || dia <= hoje || !correspondeDia(r, dia)) return;
  return previstaNoDia(d, m, r, dia);
}
export function projetarLista(d: Dados, hoje: string) {
  const lista = Object.values(d.missoes).filter((m) => !m.recorrenciaId);
  for (const o of Object.values(d.ocorrencias)) {
    const m = projetarOcorrencia(d, o);
    if (m) lista.push(m);
  }
  // Uma próxima ocorrência por série na lista geral, não uma lista infinita.
  for (const r of Object.values(d.recorrencias)) {
    const m = d.missoes[r.missaoId];
    const dia = proximaData(r, deslocarDia(hoje, 1));
    if (m && dia && !d.ocorrencias[idOcorrencia(m.id, dia)]) {
      const prevista = previstaNoDia(d, m, r, dia);
      if (prevista) lista.push(prevista);
    }
  }
  return lista;
}
export function missoesNoDia(d: Dados, dia: string, hoje: string) {
  const lista: Missao[] = [];
  for (const m of Object.values(d.missoes)) {
    if (m.recorrenciaId) {
      const o = d.ocorrencias[idOcorrencia(m.id, dia)];
      const r = regraDaMissao(d, m);
      if (o) {
        const p = projetarOcorrencia(d, o);
        if (p) lista.push(p);
      } else if (dia > hoje && r && correspondeDia(r, dia)) {
        const p = previstaNoDia(d, m, r, dia);
        if (p) lista.push(p);
      }
    } else if (
      m.dataInicio && m.dataPrazo
        ? dia >= m.dataInicio && dia <= m.dataPrazo
        : m.dataInicio === dia || m.dataPrazo === dia
    )
      lista.push(m);
  }
  return lista;
}
