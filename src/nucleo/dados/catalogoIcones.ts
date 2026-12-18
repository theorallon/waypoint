/** Catálogo fechado para evitar imports dinâmicos e permitir navegação previsível. */
export const CATALOGO_ICONES = {
  house: 'Casa',
  'shopping-cart': 'Compras',
  'book-open': 'Estudo',
  briefcase: 'Trabalho',
  music: 'Música',
  'user-round': 'Pessoal',
  'list-checks': 'Lista',
  'map-pin': 'Local',
  pharmacy: 'Farmácia',
  dumbbell: 'Academia',
  utensils: 'Alimentação',
  bus: 'Transporte',
  'building-2': 'Edifício',
  school: 'Escola',
  coffee: 'Café',
  heart: 'Cuidados',
  gamepad: 'Lazer',
  trees: 'Parque',
  store: 'Comércio',
  clock: 'Temporário',
  shirt: 'Roupas',
  wrench: 'Manutenção',
  'shopping-bag': 'Bolsa',
  'calendar-days': 'Compromisso',
} as const;
export type NomeIcone = keyof typeof CATALOGO_ICONES;
export function iconeConhecido(valor: string): valor is NomeIcone {
  return Object.hasOwn(CATALOGO_ICONES, valor);
}
export const CORES_CATEGORIA = [
  '#FF83CF',
  '#63E5D7',
  '#C3A0FF',
  '#7ED6FF',
  '#B1B1FF',
  '#FF99D8',
  '#CDBCE6',
  '#F2CF7C',
  '#F8F5FF',
] as const;
