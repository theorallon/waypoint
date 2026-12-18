import {
  CATALOGO,
  comandoDaEntrada,
  type Comando,
  type Contexto,
  type EventoComando,
  type Mapeamentos,
} from './comandos';
export const ZONA_MORTA = 0.23;
export const LIMIAR_BOTAO = 0.55;
export const ATRASO_REPETICAO = 360;
export const INTERVALO_REPETICAO = 110;
export type Entradas = Map<string, number>;
/** O layout padrão só é presumido quando o navegador informa mapeamento standard. Outros
 * dispositivos expõem os índices brutos e podem ser configurados na tela Controles. */
export function lerEntradas(g: Pick<Gamepad, 'buttons' | 'axes'>): Entradas {
  const entradas: Entradas = new Map();
  g.buttons.forEach((b, i) => {
    if (b.pressed || b.value >= LIMIAR_BOTAO)
      entradas.set('b:' + i, Math.max(LIMIAR_BOTAO, b.value));
  });
  g.axes.forEach((a, i) => {
    if (Number.isFinite(a) && Math.abs(a) > ZONA_MORTA)
      entradas.set(
        'a:' + i + ':' + (a < 0 ? '-' : '+'),
        Math.min(1, (Math.abs(a) - ZONA_MORTA) / (1 - ZONA_MORTA)),
      );
  });
  return entradas;
}
type Pressionado = { desde: number; ultimo: number; bloqueado: boolean; comando?: Comando };
export function criarLeitorGamepad() {
  const pressionados = new Map<string, Pressionado>();
  let contextoAnterior: Contexto | undefined;
  let tempoAnterior: number | undefined;
  let armado = false;
  return {
    reiniciar() {
      pressionados.clear();
      contextoAnterior = undefined;
      tempoAnterior = undefined;
      armado = false;
    },
    quadro(
      entradas: Entradas,
      agora: number,
      contexto: Contexto,
      mapa: Mapeamentos,
    ): EventoComando[] {
      const passo = Math.min(40, Math.max(0, agora - (tempoAnterior ?? agora - 16)));
      tempoAnterior = agora;
      if (!armado) {
        if (!entradas.size) armado = true;
        return [];
      }
      const mudou = contextoAnterior !== undefined && contextoAnterior !== contexto;
      contextoAnterior = contexto;
      for (const tecla of pressionados.keys()) if (!entradas.has(tecla)) pressionados.delete(tecla);
      if (mudou) for (const p of pressionados.values()) p.bloqueado = true;
      const eventos: EventoComando[] = [];
      const emitidos = new Set<Comando>();
      for (const [entrada, intensidade] of entradas) {
        const comando = comandoDaEntrada(mapa, contexto, 'controle', entrada);
        const anterior = pressionados.get(entrada);
        const p = anterior ?? { desde: agora, ultimo: agora, bloqueado: false, comando };
        pressionados.set(entrada, p);
        if (anterior && p.comando !== comando) p.bloqueado = true;
        if (!comando || p.bloqueado || emitidos.has(comando)) continue;
        const rep = CATALOGO[contexto][comando]?.repeticao;
        // Direções de menu por analógico exigem inclinação deliberada; movimento tem intensidade gradual.
        if (entrada.startsWith('a:') && rep !== 'movimento' && intensidade < 0.35) {
          pressionados.delete(entrada);
          continue;
        }
        if (
          !anterior ||
          rep === 'movimento' ||
          (rep === 'discreta' &&
            agora - p.desde >= ATRASO_REPETICAO &&
            agora - p.ultimo >= INTERVALO_REPETICAO)
        ) {
          eventos.push({ comando, intensidade, passo });
          p.ultimo = agora;
          emitidos.add(comando);
        }
      }
      return eventos;
    },
  };
}
