import type { Item } from '../componentes/ListaDetalhe/ListaDetalhe';

/** Dados fictícios, apenas para compor as telas. Nada é salvo. */
export const MISSOES: (Item & { quando: 'Hoje' | 'Próximas' | 'Concluídas' })[] = [
  {
    id: 'm1',
    nome: 'Fazer compras',
    resumo: 'Prioridade alta',
    quando: 'Hoje',
    detalhe: 'Exemplo com checklist: frutas e café. Local: Mercado.',
  },
  {
    id: 'm2',
    nome: 'Praticar guitarra',
    resumo: 'Prioridade normal',
    quando: 'Próximas',
    detalhe: 'Exemplo sem checklist. Local: Estúdio.',
  },
  {
    id: 'm3',
    nome: 'Organizar a mesa',
    resumo: 'Concluída',
    quando: 'Concluídas',
    detalhe: 'Exemplo sem local.',
  },
];

export const LOCAIS: Item[] = [
  { id: 'l1', nome: 'Casa', resumo: 'Residência', detalhe: 'Local fixo de exemplo.' },
  {
    id: 'l2',
    nome: 'Mercado',
    resumo: '1 missão',
    detalhe: 'Local de exemplo ligado a “Fazer compras”.',
  },
  {
    id: 'l3',
    nome: 'Estúdio',
    resumo: '1 missão',
    detalhe: 'Local de exemplo ligado a “Praticar guitarra”.',
  },
];
