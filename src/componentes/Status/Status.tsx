import { Check, Info, TriangleAlert } from 'lucide-react';
import { Icone } from '../Icone/Icone';
import estilos from './Status.module.css';

const ICONES = { neutro: Info, sucesso: Check, alerta: TriangleAlert };

export function Status({ tom = 'neutro', texto }: { tom?: keyof typeof ICONES; texto: string }) {
  return (
    <span className={`${estilos.status} ${estilos[tom]}`}>
      <Icone de={ICONES[tom]} />
      {texto}
    </span>
  );
}
