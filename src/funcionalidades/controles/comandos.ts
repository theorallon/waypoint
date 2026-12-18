export type Contexto = 'menu' | 'mapa';
export type Dispositivo = 'controle' | 'teclado';
type Definicao = {
  rotulo: string;
  controle: string[];
  teclado: string[];
  repeticao?: 'discreta' | 'movimento';
};
const def = (
  rotulo: string,
  controle: string[],
  teclado: string[],
  repeticao?: Definicao['repeticao'],
): Definicao => ({ rotulo, controle, teclado, repeticao });
const comuns = {
  cima: def('Foco acima', ['b:12'], ['ArrowUp'], 'discreta'),
  baixo: def('Foco abaixo', ['b:13'], ['ArrowDown'], 'discreta'),
  esquerda: def('Foco à esquerda', ['b:14'], ['ArrowLeft'], 'discreta'),
  direita: def('Foco à direita', ['b:15'], ['ArrowRight'], 'discreta'),
  anteriorFoco: def('Foco anterior', [], ['Shift+Tab'], 'discreta'),
  proximoFoco: def('Próximo foco', [], ['Tab'], 'discreta'),
  confirmar: def('Confirmar / selecionar', ['b:0'], ['Enter']),
  voltar: def('Voltar / fechar', ['b:1'], ['Escape']),
  secundario: def('Ação rápida / editar', ['b:2'], ['KeyX']),
  adicional: def('Ação adicional', ['b:3'], ['KeyY']),
  abaAnterior: def('Aba anterior', ['b:4'], ['KeyQ']),
  abaSeguinte: def('Próxima aba', ['b:5'], ['KeyE']),
  ajustes: def('Abrir ajustes', ['b:9'], ['KeyM']),
  alternarFoco: def('Alternar mapa / painel', ['b:8'], ['KeyF']),
  editarCampo: def('Abrir teclado virtual', ['b:10'], ['F2']),
};
const menu = {
  ...comuns,
  cima: def('Foco acima', ['b:12', 'a:1:-'], ['ArrowUp'], 'discreta'),
  baixo: def('Foco abaixo', ['b:13', 'a:1:+'], ['ArrowDown'], 'discreta'),
  esquerda: def('Foco à esquerda', ['b:14', 'a:0:-'], ['ArrowLeft'], 'discreta'),
  direita: def('Foco à direita', ['b:15', 'a:0:+'], ['ArrowRight'], 'discreta'),
  rolarCima: def('Rolar para cima', ['b:6'], ['PageUp'], 'discreta'),
  rolarBaixo: def('Rolar para baixo', ['b:7'], ['PageDown'], 'discreta'),
};
const mapa = {
  ...comuns,
  adicional: def('Centralizar mapa', ['b:3'], ['KeyY']),
  moverCima: def('Mover mapa para cima', ['a:1:-'], ['KeyW'], 'movimento'),
  moverBaixo: def('Mover mapa para baixo', ['a:1:+'], ['KeyS'], 'movimento'),
  moverEsquerda: def('Mover mapa à esquerda', ['a:0:-'], ['KeyA'], 'movimento'),
  moverDireita: def('Mover mapa à direita', ['a:0:+'], ['KeyD'], 'movimento'),
  girarEsquerda: def('Girar mapa à esquerda', ['a:2:-'], ['KeyJ'], 'movimento'),
  girarDireita: def('Girar mapa à direita', ['a:2:+'], ['KeyL'], 'movimento'),
  inclinarCima: def('Inclinar mapa', ['a:3:-'], ['KeyI'], 'movimento'),
  inclinarBaixo: def('Reduzir inclinação', ['a:3:+'], ['KeyK'], 'movimento'),
  zoomMais: def('Aproximar', ['b:7'], ['Equal'], 'movimento'),
  zoomMenos: def('Afastar', ['b:6'], ['Minus'], 'movimento'),
};
export type Comando = keyof typeof menu | keyof typeof mapa;
export const CATALOGO: Record<Contexto, Partial<Record<Comando, Definicao>>> = { menu, mapa };
export type Mapeamentos = Record<Contexto, Partial<Record<Comando, Record<Dispositivo, string[]>>>>;
export function padroes(): Mapeamentos {
  return Object.fromEntries(
    (['menu', 'mapa'] as const).map((ctx) => [
      ctx,
      Object.fromEntries(
        Object.entries(CATALOGO[ctx]).map(([cmd, d]) => [
          cmd,
          { controle: [...d.controle], teclado: [...d.teclado] },
        ]),
      ),
    ]),
  ) as Mapeamentos;
}
export function entradaValida(tipo: Dispositivo, entrada: string) {
  return tipo === 'controle'
    ? /^(b:\d{1,2}|a:\d{1,2}:[+-])$/.test(entrada)
    : /^(Shift\+)?(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Enter|Escape|Tab|Space|PageUp|PageDown|Home|End|Equal|Minus|Backspace|Delete|F[2-9]|F10|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash|Numpad[0-9]|NumpadAdd|NumpadSubtract)$/.test(
        entrada,
      );
}
export function teclaFisica(
  e: Pick<KeyboardEvent, 'code' | 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey'>,
) {
  if (e.metaKey || e.ctrlKey || e.altKey) return undefined;
  const codigo = (e.shiftKey ? 'Shift+' : '') + (e.code || e.key);
  return entradaValida('teclado', codigo) ? codigo : undefined;
}
export function comandoDaEntrada(
  m: Mapeamentos,
  ctx: Contexto,
  tipo: Dispositivo,
  entrada: string,
): Comando | undefined {
  return (Object.keys(CATALOGO[ctx]) as Comando[]).find((c) => m[ctx][c]?.[tipo].includes(entrada));
}
export const CHAVE_CONTROLES = 'waypoint:controles:v1';
export function validarMapeamentos(v: unknown): Mapeamentos | undefined {
  if (!v || typeof v !== 'object') return;
  const m = padroes();
  const root = v as Record<string, unknown>;
  for (const ctx of ['menu', 'mapa'] as const) {
    const c = root[ctx];
    if (!c || typeof c !== 'object') return;
    for (const tipo of ['controle', 'teclado'] as const) {
      const usadas = new Set<string>();
      for (const cmd of Object.keys(CATALOGO[ctx]) as Comando[]) {
        const item = (c as Record<string, unknown>)[cmd];
        if (!item || typeof item !== 'object') return;
        const arr = (item as Record<string, unknown>)[tipo];
        if (
          !Array.isArray(arr) ||
          arr.length > 2 ||
          arr.some((e) => typeof e !== 'string' || !entradaValida(tipo, e) || usadas.has(e))
        )
          return;
        // Nunca remover o único acesso a uma ação que já exige entrada padrão.
        if (!arr.length && (CATALOGO[ctx][cmd]?.[tipo].length ?? 0) > 0) return;
        for (const e of arr) {
          if (usadas.has(e)) return;
          usadas.add(e);
        }
        m[ctx][cmd]![tipo] = [...arr];
      }
    }
  }
  return m;
}
export function carregarMapeamentos(): { mapa: Mapeamentos; aviso: string } {
  try {
    const bruto = localStorage.getItem(CHAVE_CONTROLES);
    if (!bruto) return { mapa: padroes(), aviso: '' };
    const mapa = validarMapeamentos(JSON.parse(bruto));
    if (mapa) return { mapa, aviso: '' };
  } catch {
    /* preferências inválidas não alteram os dados das missões. */
  }
  return {
    mapa: padroes(),
    aviso: 'Mapeamento local inválido ou indisponível. Padrões carregados; restaure para gravar.',
  };
}
export type Alteracao = {
  contexto: Contexto;
  tipo: Dispositivo;
  comando: Comando;
  slot: number;
  entrada: string;
};
export function remapear(m: Mapeamentos, p: Alteracao): Mapeamentos {
  if (
    !entradaValida(p.tipo, p.entrada) ||
    !CATALOGO[p.contexto][p.comando] ||
    p.slot < 0 ||
    p.slot > 1
  )
    throw Error('Entrada inválida.');
  const novo = structuredClone(m);
  const atual = novo[p.contexto][p.comando]![p.tipo];
  if (p.slot > atual.length) throw Error('Preencha a primeira entrada antes da alternativa.');
  const anterior = atual[p.slot];
  if (anterior === p.entrada) return novo;
  const outro = comandoDaEntrada(novo, p.contexto, p.tipo, p.entrada);
  if (outro) {
    const lista = novo[p.contexto][outro]![p.tipo];
    const idx = lista.indexOf(p.entrada);
    if (anterior) lista[idx] = anterior;
    else lista.splice(idx, 1);
  }
  // Se a origem estava no mesmo comando, uma troca de posições basta.
  if (outro === p.comando && !anterior) throw Error('Esta entrada já pertence ao comando.');
  atual[p.slot] = p.entrada;
  if (!validarMapeamentos(novo))
    throw Error(
      'A troca deixaria outro comando sem entrada. Altere a entrada principal ou escolha uma entrada livre.',
    );
  return novo;
}
const botoes = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'LS',
  'RS',
  '↑',
  '↓',
  '←',
  '→',
  'Home',
];
export function rotuloEntrada(entrada: string | undefined, tipo: Dispositivo) {
  if (!entrada) return '—';
  if (tipo === 'controle') {
    if (entrada.startsWith('b:'))
      return botoes[Number(entrada.slice(2))] ?? 'Botão ' + entrada.slice(2);
    const [, eixo, sinal] = entrada.split(':');
    const e = Number(eixo);
    const nomes = ['LS ←', 'LS →', 'LS ↑', 'LS ↓', 'RS ←', 'RS →', 'RS ↑', 'RS ↓'];
    return nomes[e * 2 + (sinal === '+' ? 1 : 0)] ?? 'Eixo ' + eixo + ' ' + sinal;
  }
  const nomes: Record<string, string> = {
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Escape: 'Esc',
    Enter: 'Enter',
    Space: 'Espaço',
    Equal: '+',
    Minus: '−',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
    'Shift+Tab': 'Shift+Tab',
  };
  return nomes[entrada] ?? entrada.replace('Key', '').replace('Digit', '');
}
export const EVENTO_MAPA = 'waypoint:comando-mapa';
export type EventoComando = { comando: Comando; intensidade: number; passo: number };
