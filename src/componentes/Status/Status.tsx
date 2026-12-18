import { Check, Info, TriangleAlert, CircleX } from 'lucide-react';
import { Icone } from '../Icone/Icone';
import estilos from './Status.module.css';

const ICONES = { neutro: Info, sucesso: Check, alerta: TriangleAlert, erro: CircleX };

export function Status({ tom = 'neutro', texto }: { tom?: keyof typeof ICONES; texto: string }) {
  return (
    <span className={`${estilos.status} ${estilos[tom]}`}>
      <Icone de={ICONES[tom]} />
      {texto}
    </span>
  );
}
