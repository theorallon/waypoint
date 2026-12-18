import { Crosshair, Minus, Plus } from 'lucide-react';
import { Botao } from '../componentes/Botao/Botao';
import { Icone } from '../componentes/Icone/Icone';
import { PainelMissoes } from './missoes/PainelMissoes';
import estilos from './Mapa.module.css';

const CONTROLES = [
  { nome: 'Aproximar', icone: Plus },
  { nome: 'Afastar', icone: Minus },
  { nome: 'Centralizar pelo GPS', icone: Crosshair },
];
export function Mapa() {
  return (
    <div className={estilos.tela}>
      <h1 className={estilos.aviso}>Mapa ilustrativo: sem dados geográficos</h1>
      <div className={estilos.mapa} aria-hidden="true" />
      <div
        className={estilos.controles}
        role="group"
        aria-label="Controles do mapa (indisponíveis)"
      >
        {CONTROLES.map((c) => (
          <Botao key={c.nome} disabled aria-label={`${c.nome} (indisponível)`}>
            <Icone de={c.icone} />
          </Botao>
        ))}
      </div>
      <div className={estilos.sobreposto}>
        <PainelMissoes sobreMapa classeLista={estilos.missoes} classeDetalhe={estilos.detalhe} />
      </div>
    </div>
  );
}
