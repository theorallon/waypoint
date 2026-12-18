import type { Dados, Missao } from '../../nucleo/dados/contratos';
import { selecionarMissoes } from '../missoes/regras';
import { ehOcorrencia } from '../recorrencias/regras';
import type { Ponto } from './coordenadas';

export function locaisDaMissao(dados: Dados, missao: Missao) {
  const v = missao.vinculo;
  return Object.values(dados.locais).filter(
    (l) =>
      !l.arquivadoEm &&
      ((v.tipo === 'local' && v.localId === l.id) ||
        (v.tipo === 'categoriaLocal' && v.categoriaLocalId === l.categoriaId)),
  );
}
export function marcadores(dados: Dados, hoje: string, categoria: string, somenteMissoes: boolean) {
  const pendentes = selecionarMissoes(dados, hoje, 'Pendentes').filter(
    (m) => !ehOcorrencia(m) || !m.dataInicio || m.dataInicio <= hoje,
  );
  const contagem = new Map<string, number>();
  for (const m of pendentes)
    for (const l of locaisDaMissao(dados, m)) contagem.set(l.id, (contagem.get(l.id) ?? 0) + 1);
  return Object.values(dados.locais)
    .filter((l) => !l.arquivadoEm && (!categoria || l.categoriaId === categoria))
    .map((l) => ({
      ...l,
      icone: l.icone ?? dados.categoriasLocais[l.categoriaId]?.icone,
      cor: l.cor ?? dados.categoriasLocais[l.categoriaId]?.cor,
      pendentes: contagem.get(l.id) ?? 0,
    }))
    .filter((l) => !somenteMissoes || l.pendentes > 0);
}
export type Marcador = ReturnType<typeof marcadores>[number];
export type PontoCartografico = Ponto & { categoriaSugerida?: string };
/** Classes OpenMapTiles conhecidas. Não supõe que um POI esteja cadastrado pelo usuário. */
export function categoriaPOI(classe: unknown, subclasse: unknown) {
  const valores = [classe, subclasse];
  if (valores.some((v) => v === 'supermarket' || v === 'grocery')) return 'Mercado';
  if (valores.some((v) => v === 'pharmacy' || v === 'chemist')) return 'Farmácia';
  if (valores.some((v) => v === 'school' || v === 'college')) return 'Escola';
  if (valores.some((v) => v === 'fitness_centre' || v === 'fitness_center' || v === 'gym'))
    return 'Academia';
  return undefined;
}
