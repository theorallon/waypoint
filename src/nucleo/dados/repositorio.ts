import type { SincronizacaoManual } from './mesclagem';
import { limparRetencao, precisaRetencao } from './retencao';
import { esquemaDados, dadosVazios, type Dados } from './contratos';
import {
  envelopeVazio,
  esquemaEnvelope,
  esquemaNamespace,
  gerarMudancas,
  type Envelope,
} from './envelope';

export type CodigoFalha =
  'armazenamento' | 'quota' | 'corrompido' | 'versao' | 'conflito' | 'validacao' | 'coordenacao';
export type Falha = { ok: false; codigo: CodigoFalha; mensagem: string };
export type Resultado<T> = { ok: true; valor: T } | Falha;
export type AlterarDados = (dados: Dados) => undefined;
export class ConflitoLocal extends Error {
  constructor() {
    super('Revisão local divergente');
  }
}
/** Mensagens de regra de negócio controladas pela aplicação, sem dados pessoais. */
export class RegraLocal extends Error {
  constructor(mensagem: string) {
    super(mensagem);
  }
}
type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>;
type ExclusaoMutua = <T>(chave: string, tarefa: () => T) => Promise<T>;

const MENSAGENS: Record<CodigoFalha, string> = {
  armazenamento: 'O armazenamento local está indisponível. Nenhum dado foi sobrescrito.',
  quota: 'Não há espaço suficiente para salvar. A última versão foi preservada.',
  corrompido: 'Dados locais inválidos. A gravação está bloqueada para evitar perda de dados.',
  versao: 'Versão de dados não suportada. Os dados originais foram preservados.',
  conflito: 'Os dados foram alterados em outra sessão. Recarregue e tente novamente.',
  validacao: 'Alteração inválida. Nenhum dado foi salvo.',
  coordenacao:
    'Este navegador não conseguiu coordenar a gravação entre abas. A leitura continua disponível.',
};
const falha = (codigo: CodigoFalha): Falha => ({ ok: false, codigo, mensagem: MENSAGENS[codigo] });
const sucesso = <T>(valor: T): Resultado<T> => ({ ok: true, valor });

function erroEscrita(erro: unknown): Falha {
  const nome = typeof erro === 'object' && erro !== null && 'name' in erro ? erro.name : undefined;
  return falha(
    nome === 'QuotaExceededError' || nome === 'NS_ERROR_DOM_QUOTA_REACHED'
      ? 'quota'
      : 'armazenamento',
  );
}

function analisarVersao(valor: unknown): Resultado<unknown> {
  if (
    typeof valor !== 'object' ||
    valor === null ||
    !('versaoEnvelope' in valor) ||
    !('dados' in valor)
  )
    return falha('corrompido');
  if (valor.versaoEnvelope !== 1) return falha('versao');
  if (typeof valor.dados !== 'object' || valor.dados === null || !('versaoEsquema' in valor.dados))
    return falha('corrompido');
  if (valor.dados.versaoEsquema !== 1) return falha('versao');
  // Ponto explícito para futuras migrações. Ainda não existe versão anterior ao esquema 1.
  return sucesso(valor);
}

export type OpcoesRepositorio = {
  namespace: string;
  obterArmazenamento?: () => Armazenamento;
  comExclusaoMutua?: ExclusaoMutua;
  novoId?: () => string;
  agora?: () => string;
};

async function comWebLock<T>(chave: string, tarefa: () => T): Promise<T> {
  // Sem lock não é seguro prometer uma transação entre abas.
  if (!navigator.locks) throw new Error('Coordenação indisponível');
  return navigator.locks.request(chave, { mode: 'exclusive' }, tarefa);
}

export function criarRepositorio({
  namespace,
  obterArmazenamento = () => window.localStorage,
  comExclusaoMutua = comWebLock,
  novoId = () => crypto.randomUUID(),
  agora = () => new Date().toISOString(),
}: OpcoesRepositorio) {
  esquemaNamespace.parse(namespace);
  const chave = `waypoint:${namespace}:envelope`;

  function carregar(): Resultado<Envelope> {
    let bruto: string | null;
    try {
      bruto = obterArmazenamento().getItem(chave);
    } catch {
      return falha('armazenamento');
    }
    if (bruto === null) return sucesso(envelopeVazio(namespace));
    let valor: unknown;
    try {
      valor = JSON.parse(bruto);
    } catch {
      return falha('corrompido');
    }
    const versao = analisarVersao(valor);
    if (!versao.ok) return versao;
    const resultado = esquemaEnvelope.safeParse(versao.valor);
    if (!resultado.success || resultado.data.namespace !== namespace) return falha('corrompido');
    return sucesso(resultado.data);
  }

  async function alterar(
    idVersaoEsperada: string | undefined,
    alterarDados: AlterarDados,
    sincronizacaoManual?: SincronizacaoManual,
  ): Promise<Resultado<Envelope>> {
    try {
      return await comExclusaoMutua(chave, () => {
        const atual = carregar();
        if (!atual.ok) return atual;
        if (atual.valor.idVersao !== idVersaoEsperada) return falha('conflito');
        // O callback recebe apenas uma cópia. Mudanças inválidas não contaminam o snapshot atual.
        const rascunho = structuredClone(atual.valor.dados);
        let dados: Dados;
        try {
          if (alterarDados(rascunho) !== undefined) return falha('validacao');
          const validacao = esquemaDados.safeParse(rascunho);
          if (!validacao.success) return falha('validacao');
          dados = validacao.data;
        } catch (erro) {
          if (erro instanceof RegraLocal)
            return { ok: false, codigo: 'validacao', mensagem: erro.message };
          return falha(erro instanceof ConflitoLocal ? 'conflito' : 'validacao');
        }
        const instante = agora();
        const referencia = Date.parse(instante);
        const metaProposta = sincronizacaoManual ?? atual.valor.sincronizacaoManual;
        const rebase =
          precisaRetencao(
            { ...atual.valor, dados, sincronizacaoManual: metaProposta },
            referencia,
          ) || precisaRetencao(atual.valor, referencia);
        if (rebase) limparRetencao(dados, referencia);
        // Não há servidor/ACK nesta versão. Ao expirar snapshots, criar uma base local nova
        // com o estado sobrevivente, em vez de manter conteúdo pessoal expirado nas operações.
        const mudancas = gerarMudancas(rebase ? dadosVazios() : atual.valor.dados, dados);
        if (!mudancas.length && !sincronizacaoManual && !rebase) return atual;
        const candidato = {
          ...atual.valor,
          dados,
          idVersao: novoId(),
          revisaoLocal: atual.valor.revisaoLocal + 1,
          sincronizacaoManual: rebase
            ? { identidade: metaProposta?.identidade, bases: [], jaImportou: true }
            : metaProposta,
          operacoesPendentes: [
            ...(rebase ? [] : atual.valor.operacoesPendentes),
            ...(mudancas.length
              ? [
                  {
                    opId: novoId(),
                    criadaEm: instante,
                    revisaoBaseLocal: atual.valor.revisaoLocal,
                    mudancas,
                  },
                ]
              : []),
          ],
        };
        const validado = esquemaEnvelope.safeParse(candidato);
        if (!validado.success) return falha('validacao');
        // Única escrita: domínio e fila são substituídos juntos ou nenhum é alterado.
        try {
          obterArmazenamento().setItem(chave, JSON.stringify(validado.data));
        } catch (erro) {
          return erroEscrita(erro);
        }
        return sucesso(validado.data);
      });
    } catch {
      return falha('coordenacao');
    }
  }

  // Token opaco de concorrência: nunca exibido, exportado ou registrado em logs.
  function versaoRestauracao(): Resultado<string | null> {
    try {
      return sucesso(obterArmazenamento().getItem(chave));
    } catch {
      return falha('armazenamento');
    }
  }
  async function restaurar(token: string | null, entrada: Dados): Promise<Resultado<Envelope>> {
    try {
      return await comExclusaoMutua(chave, () => {
        const atualBruto = versaoRestauracao();
        if (!atualBruto.ok) return atualBruto;
        if (atualBruto.valor !== token) return falha('conflito');
        const validacao = esquemaDados.safeParse(entrada);
        if (!validacao.success) return falha('validacao');
        const dados = validacao.data;
        const instante = agora();
        limparRetencao(dados, Date.parse(instante));
        const anterior = carregar();
        if (!anterior.ok && anterior.codigo === 'versao') return anterior;
        const revisao = anterior.ok ? anterior.valor.revisaoLocal : 0;
        const mudancas = gerarMudancas(dadosVazios(), dados);
        const candidato = esquemaEnvelope.safeParse({
          ...envelopeVazio(namespace),
          dados,
          idVersao: novoId(),
          revisaoLocal: revisao + 1,
          sincronizacaoManual: { bases: [], jaImportou: true },
          operacoesPendentes: mudancas.length
            ? [{ opId: novoId(), criadaEm: instante, revisaoBaseLocal: revisao, mudancas }]
            : [],
        });
        if (!candidato.success) return falha('validacao');
        try {
          obterArmazenamento().setItem(chave, JSON.stringify(candidato.data));
        } catch (erro) {
          return erroEscrita(erro);
        }
        return sucesso(candidato.data);
      });
    } catch {
      return falha('coordenacao');
    }
  }

  function observar(aoMudar: () => void) {
    const ouvinte = (evento: StorageEvent) => {
      if (evento.key === chave || evento.key === null) aoMudar();
    };
    window.addEventListener('storage', ouvinte);
    return () => window.removeEventListener('storage', ouvinte);
  }
  return { chave, carregar, alterar, observar, versaoRestauracao, restaurar };
}
export type Repositorio = ReturnType<typeof criarRepositorio>;
