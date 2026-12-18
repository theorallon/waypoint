import type { Contexto } from './comandos';
const SELETOR =
  'button, input:not([type="hidden"]), select, textarea, a[href], summary, [tabindex="0"], [data-navegavel]';
export function dialogoAtivo(): HTMLDialogElement | undefined {
  return [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1);
}
export function alvoMapa(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>('[data-foco-mapa]') ?? undefined;
}
export function contextoAtual(): Contexto {
  if (dialogoAtivo()) return 'menu';
  const a = document.activeElement;
  const mapa = alvoMapa();
  return mapa && (a === mapa || a?.classList.contains('maplibregl-canvas')) ? 'mapa' : 'menu';
}
export function visivel(e: HTMLElement) {
  if (
    !e.isConnected ||
    e.matches(':disabled,[aria-disabled="true"],[hidden],[tabindex="-1"]') ||
    e.closest('[hidden],[inert],dialog:not([open])') ||
    e.classList.contains('maplibregl-canvas')
  )
    return false;
  // Rejeite filhos ocultos de details fechados, exceto seu próprio summary.
  for (let pai = e.parentElement; pai; pai = pai.parentElement) {
    if (
      pai instanceof HTMLDetailsElement &&
      !pai.open &&
      !e.closest('summary')?.isSameNode(pai.querySelector(':scope > summary'))
    )
      return false;
  }
  return e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
}
export function alvos(escopo: ParentNode = dialogoAtivo() ?? document): HTMLElement[] {
  return [...escopo.querySelectorAll<HTMLElement>(SELETOR)].filter(visivel);
}
export function focar(e: HTMLElement | undefined) {
  if (!e) return;
  e.focus({ preventScroll: true });
  if (e !== alvoMapa()) e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}
export function focoInicial() {
  const d = dialogoAtivo();
  const a = alvos(d ?? document.querySelector('main') ?? document);
  focar(a[0] ?? alvos()[0]);
}
export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';
export function pontuacaoDirecao(
  a: { x: number; y: number },
  b: { x: number; y: number },
  dir: Direcao,
) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const principal = dir === 'direita' ? dx : dir === 'esquerda' ? -dx : dir === 'baixo' ? dy : -dy;
  const lateral = Math.abs(dir === 'cima' || dir === 'baixo' ? dx : dy);
  return principal > 1 ? principal + lateral * 3 + (lateral > principal * 2 ? 150 : 0) : Infinity;
}
function centro(e: HTMLElement) {
  const b = e.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}
export function moverFoco(direcao: Direcao | 'anteriorFoco' | 'proximoFoco') {
  const itens = alvos();
  if (!itens.length) return;
  const atual = document.activeElement as HTMLElement;
  const i = itens.indexOf(atual);
  if (i < 0) {
    focoInicial();
    return;
  }
  if (direcao === 'anteriorFoco' || direcao === 'proximoFoco') {
    focar(itens[(i + (direcao === 'anteriorFoco' ? -1 : 1) + itens.length) % itens.length]);
    return;
  }
  let menor = Infinity,
    alvo: HTMLElement | undefined;
  const origem = centro(atual);
  for (const item of itens) {
    if (item === atual) continue;
    const p = pontuacaoDirecao(origem, centro(item), direcao);
    if (p < menor) {
      alvo = item;
      menor = p;
    }
  }
  // Se nada existe nessa direção, a ordem DOM garante acesso a todos os controles.
  focar(
    alvo ??
      itens[
        (i + (direcao === 'cima' || direcao === 'esquerda' ? -1 : 1) + itens.length) % itens.length
      ],
  );
}
export function rolarFoco(direcao: -1 | 1) {
  let e = document.activeElement as HTMLElement | null;
  while (e) {
    if (e.scrollHeight > e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)) {
      e.scrollBy?.({ top: direcao * 160, behavior: 'auto' });
      return;
    }
    e = e.parentElement;
  }
  window.scrollBy?.({ top: direcao * 160, behavior: 'auto' });
}
export function campoEditavel(
  e: Element | null,
): e is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
  if (e instanceof HTMLSelectElement) return !e.disabled;
  if (e instanceof HTMLTextAreaElement) return !e.disabled && !e.readOnly;
  return (
    e instanceof HTMLInputElement &&
    !e.disabled &&
    !e.readOnly &&
    ['text', 'email', 'password', 'search', 'tel', 'url', 'date', 'number', 'color'].includes(
      e.type,
    )
  );
}
export function aplicarValor(
  e: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  valor: string,
) {
  if (!e.isConnected || e.disabled || ('readOnly' in e && e.readOnly)) return false;
  const proto =
    e instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : e instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLSelectElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (!setter) return false;
  setter.call(e, valor);
  e.dispatchEvent(new Event('input', { bubbles: true }));
  e.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
