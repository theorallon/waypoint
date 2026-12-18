import {
  House,
  ShoppingCart,
  BookOpen,
  Briefcase,
  Music,
  UserRound,
  ListChecks,
  MapPin,
  Pill,
  Dumbbell,
  Utensils,
  Bus,
  Building2,
  School,
  Coffee,
  Heart,
  Gamepad2,
  Trees,
  Store,
  Clock,
  Shirt,
  Wrench,
  ShoppingBag,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react';
import { iconeConhecido, type NomeIcone } from '../../nucleo/dados/catalogoIcones';
import { Icone } from './Icone';

const desenhos: Record<NomeIcone, LucideIcon> = {
  house: House,
  'shopping-cart': ShoppingCart,
  'book-open': BookOpen,
  briefcase: Briefcase,
  music: Music,
  'user-round': UserRound,
  'list-checks': ListChecks,
  'map-pin': MapPin,
  pharmacy: Pill,
  dumbbell: Dumbbell,
  utensils: Utensils,
  bus: Bus,
  'building-2': Building2,
  school: School,
  coffee: Coffee,
  heart: Heart,
  gamepad: Gamepad2,
  trees: Trees,
  store: Store,
  clock: Clock,
  shirt: Shirt,
  wrench: Wrench,
  'shopping-bag': ShoppingBag,
  'calendar-days': CalendarDays,
};
export function IconeCatalogo({ icone, cor }: { icone?: string; cor?: string }) {
  return (
    <span style={{ color: cor, display: 'inline-flex', flexShrink: 0 }}>
      <Icone de={icone && iconeConhecido(icone) ? desenhos[icone] : MapPin} />
    </span>
  );
}
