import { Botao } from '../../componentes/Botao/Botao';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { IconeCatalogo } from '../../componentes/Icone/IconeCatalogo';
import { CATALOGO_ICONES, CORES_CATEGORIA } from '../../nucleo/dados/catalogoIcones';
import estilos from './Locais.module.css';

export function Personalizacao({
  icone,
  cor,
  aoIcone,
  aoCor,
  herdado,
  erroIcone,
  erroCor,
  disabled,
}: {
  icone: string;
  cor: string;
  aoIcone: (v: string) => void;
  aoCor: (v: string) => void;
  herdado?: { icone: string; cor: string };
  erroIcone?: string;
  erroCor?: string;
  disabled: boolean;
}) {
  const corVisivel = /^#[0-9a-f]{6}$/i.test(cor) ? cor : herdado?.cor;
  return (
    <fieldset className={estilos.pilha} disabled={disabled}>
      <legend>Personalização</legend>
      <div className={estilos.preview}>
        <IconeCatalogo icone={icone || herdado?.icone} cor={corVisivel} /> Prévia do marcador
      </div>
      <p className={estilos.info}>Ícone</p>
      {herdado && (
        <Botao selecionado={!icone} onClick={() => aoIcone('')}>
          Herdar ícone da categoria
        </Botao>
      )}
      <div className={estilos.opcoesIcone} role="group" aria-label="Ícones">
        {Object.entries(CATALOGO_ICONES).map(([valor, nome]) => (
          <Botao
            key={valor}
            selecionado={valor === icone}
            aria-label={'Ícone: ' + nome}
            onClick={() => aoIcone(valor)}
          >
            <IconeCatalogo icone={valor} />
            {nome}
          </Botao>
        ))}
      </div>
      {erroIcone && <p role="alert">{erroIcone}</p>}
      <CampoTexto
        rotulo="Cor hexadecimal"
        placeholder={herdado?.cor ?? '#FF83CF'}
        maxLength={7}
        value={cor}
        onChange={(e) => aoCor(e.target.value)}
        erro={erroCor}
      />
      {herdado && (
        <Botao selecionado={!cor} onClick={() => aoCor('')}>
          Herdar cor da categoria
        </Botao>
      )}
      <div className={estilos.acoes} role="group" aria-label="Cores sugeridas">
        {CORES_CATEGORIA.map((c) => (
          <Botao
            key={c}
            aria-label={'Cor ' + c}
            selecionado={c === cor.toUpperCase()}
            onClick={() => aoCor(c)}
          >
            <span className={estilos.amostra} style={{ background: c }} />
          </Botao>
        ))}
      </div>
    </fieldset>
  );
}
