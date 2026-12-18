import type { CategoriaMissao } from '../../nucleo/dados/contratos';
const locaisIniciais = [
  ['Residência', 'house', '#63E5D7'],
  ['Trabalho', 'briefcase', '#C3A0FF'],
  ['Mercado', 'shopping-cart', '#FF83CF'],
  ['Farmácia', 'pharmacy', '#7ED6FF'],
  ['Escola', 'school', '#B1B1FF'],
  ['Academia', 'dumbbell', '#FF99D8'],
  ['Estúdio', 'music', '#F2CF7C'],
  ['Outros', 'map-pin', '#CDBCE6'],
] as const;
export function categoriasLocaisIniciais(agora: string): CategoriaMissao[] {
  return locaisIniciais.map(([nome, icone, cor], i) => ({
    id: `b0000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    nome,
    icone,
    cor,
    criadaEm: agora,
    atualizadaEm: agora,
    revisao: 1,
  }));
}
