import { useState } from 'react';
import { Modal } from '../../componentes/Modal/Modal';
import { Botao } from '../../componentes/Botao/Botao';
import { aplicarValor } from './foco';
import estilos from './Controles.module.css';
export type CampoVirtual = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
export function editarTrecho(texto: string, cursor: number, inserir: string, limite: number) {
  const novo = texto.slice(0, cursor) + inserir + texto.slice(cursor);
  return novo.length <= limite
    ? { texto: novo, cursor: cursor + inserir.length }
    : { texto, cursor };
}
function rotuloCampo(campo: CampoVirtual) {
  return campo.labels?.[0]?.textContent?.trim() || campo.getAttribute('aria-label') || 'Campo';
}
function dataValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = new Date(valor + 'T12:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === valor;
}
function hojeISO() {
  const d = new Date();
  return (
    String(d.getFullYear()).padStart(4, '0') +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
export function EditorVirtual({ campo, aoFechar }: { campo: CampoVirtual; aoFechar: () => void }) {
  if (campo instanceof HTMLSelectElement)
    return <EscolhaVirtual campo={campo} aoFechar={aoFechar} />;
  return <TextoVirtual campo={campo} aoFechar={aoFechar} />;
}
function EscolhaVirtual({ campo, aoFechar }: { campo: HTMLSelectElement; aoFechar: () => void }) {
  return (
    <Modal
      aberto
      titulo={'Escolher: ' + rotuloCampo(campo)}
      aoFechar={aoFechar}
      rotuloFechar="Cancelar"
      amplo
    >
      <div className={estilos.opcoes}>
        {[...campo.options].map((o, i) => (
          <Botao
            key={i}
            selecionado={campo.selectedIndex === i}
            disabled={o.disabled || !!o.closest('optgroup[disabled]')}
            onClick={() => {
              if (aplicarValor(campo, o.value)) aoFechar();
            }}
          >
            {o.label || o.textContent || 'Sem valor'}
          </Botao>
        ))}
      </div>
    </Modal>
  );
}
const LETRAS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const ACENTOS = ['áàâãäéêèë', 'íìîïóòôõö', 'úùûüçñ'];
const SIMBOLOS = ['1234567890', '!@#$%&*()-', '_+=.,:;?/', '\\|[]{}<>~', '^"`\'€£°'];
function TextoVirtual({
  campo,
  aoFechar,
}: {
  campo: HTMLInputElement | HTMLTextAreaElement;
  aoFechar: () => void;
}) {
  const tipo = campo instanceof HTMLInputElement ? campo.type : 'textarea';
  const [rascunho, setRascunho] = useState({ texto: campo.value, cursor: campo.value.length });
  const [pagina, setPagina] = useState<'letras' | 'acentos' | 'simbolos'>(
    tipo === 'date' || tipo === 'number' ? 'simbolos' : 'letras',
  );
  const [maiusculas, setMaiusculas] = useState(false);
  const [erro, setErro] = useState('');
  const limite = campo.maxLength >= 0 ? campo.maxLength : tipo === 'date' ? 10 : 20000;
  const inserir = (char: string) => {
    setErro('');
    setRascunho((r) => editarTrecho(r.texto, r.cursor, char, limite));
  };
  const apagar = () =>
    setRascunho((r) =>
      r.cursor
        ? { texto: r.texto.slice(0, r.cursor - 1) + r.texto.slice(r.cursor), cursor: r.cursor - 1 }
        : r,
    );
  function confirmar() {
    const v = rascunho.texto;
    if (
      tipo === 'date' &&
      v &&
      (!dataValida(v) ||
        (campo instanceof HTMLInputElement &&
          ((campo.min && v < campo.min) || (campo.max && v > campo.max))))
    ) {
      setErro('Use uma data válida no formato AAAA-MM-DD, dentro dos limites do campo.');
      return;
    }
    if (tipo === 'number' && v && !Number.isFinite(Number(v))) {
      setErro('Informe um número válido.');
      return;
    }
    if (tipo === 'color' && !/^#[0-9a-f]{6}$/i.test(v)) {
      setErro('Informe uma cor hexadecimal, como #AABBCC.');
      return;
    }
    if (aplicarValor(campo, v)) aoFechar();
    else setErro('Este campo não está mais disponível.');
  }
  const texto = tipo === 'password' ? '•'.repeat(rascunho.texto.length) : rascunho.texto;
  const linhas =
    tipo === 'date'
      ? ['1234567890', '-']
      : pagina === 'letras'
        ? LETRAS
        : pagina === 'acentos'
          ? ACENTOS
          : SIMBOLOS;
  return (
    <Modal
      aberto
      titulo={'Teclado virtual: ' + rotuloCampo(campo)}
      aoFechar={aoFechar}
      rotuloFechar="Cancelar"
      amplo
    >
      <div className={estilos.teclado}>
        <div
          className={estilos.rascunho}
          aria-label={tipo === 'password' ? 'Senha mascarada' : 'Texto em edição'}
        >
          {texto.slice(0, rascunho.cursor)}
          <span className={estilos.cursor} />
          {texto.slice(rascunho.cursor)}
        </div>
        {tipo === 'date' && <p>Data no formato AAAA-MM-DD. Use os números e o hífen.</p>}
        {tipo !== 'date' && (
          <div className={estilos.acoes}>
            <Botao selecionado={pagina === 'letras'} onClick={() => setPagina('letras')}>
              ABC
            </Botao>
            <Botao selecionado={pagina === 'acentos'} onClick={() => setPagina('acentos')}>
              ÁÉÇ
            </Botao>
            <Botao selecionado={pagina === 'simbolos'} onClick={() => setPagina('simbolos')}>
              123 #
            </Botao>
            <Botao selecionado={maiusculas} onClick={() => setMaiusculas((v) => !v)}>
              Maiúsculas
            </Botao>
          </div>
        )}
        <div className={estilos.linhas}>
          {linhas.map((linha, i) => (
            <div key={i} className={estilos.linha}>
              {[...linha].map((c) => {
                const char = maiusculas ? c.toLocaleUpperCase('pt-BR') : c;
                return (
                  <Botao key={c} aria-label={'Digitar ' + char} onClick={() => inserir(char)}>
                    {char}
                  </Botao>
                );
              })}
            </div>
          ))}
        </div>
        <div className={estilos.acoes}>
          {tipo !== 'date' && <Botao onClick={() => inserir(' ')}>Espaço</Botao>}
          {tipo === 'textarea' && <Botao onClick={() => inserir('\n')}>Nova linha</Botao>}
          <Botao
            aria-label="Mover cursor à esquerda"
            disabled={rascunho.cursor === 0}
            onClick={() => setRascunho((r) => ({ ...r, cursor: Math.max(0, r.cursor - 1) }))}
          >
            ← Cursor
          </Botao>
          <Botao
            aria-label="Mover cursor à direita"
            disabled={rascunho.cursor === rascunho.texto.length}
            onClick={() =>
              setRascunho((r) => ({ ...r, cursor: Math.min(r.texto.length, r.cursor + 1) }))
            }
          >
            Cursor →
          </Botao>
          <Botao onClick={apagar}>Apagar</Botao>
          <Botao
            onClick={() => {
              setErro('');
              setRascunho({ texto: '', cursor: 0 });
            }}
          >
            Limpar
          </Botao>
          {tipo === 'date' && (
            <Botao onClick={() => setRascunho({ texto: hojeISO(), cursor: 10 })}>Hoje</Botao>
          )}
        </div>
        {erro && <p role="alert">{erro}</p>}
        <Botao variante="primario" onClick={confirmar}>
          Aplicar valor
        </Botao>
      </div>
    </Modal>
  );
}
