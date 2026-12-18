import { registrarDiagnostico } from '../nucleo/dados/diagnostico';
import type { Dados } from '../nucleo/dados/contratos';
import { createStore } from 'zustand/vanilla';
import type { SincronizacaoManual } from '../nucleo/dados/mesclagem';
import type { Envelope } from '../nucleo/dados/envelope';
import type { AlterarDados, Falha, Repositorio, Resultado } from '../nucleo/dados/repositorio';

type Estado = {
  envelope: Envelope | null;
  falha: Falha | null;
  ocupado: boolean;
  recarregar: () => void;
  versaoRestauracao: Repositorio['versaoRestauracao'];
  restaurar: (token: string | null, dados: Dados) => Promise<Resultado<Envelope>>;
  alterar: (
    acao: AlterarDados,
    transferencia?: { idVersao?: string; meta: SincronizacaoManual },
  ) => Promise<Resultado<Envelope>>;
};

export function criarEstadoDados(repositorio: Repositorio) {
  return createStore<Estado>((set, get) => ({
    envelope: null,
    falha: null,
    ocupado: false,
    recarregar: () => {
      const resultado = repositorio.carregar();
      // Se o disco mudou para um estado inválido, conservar em memória a última leitura válida.
      if (resultado.ok) set({ envelope: resultado.valor, falha: null });
      else {
        registrarDiagnostico(resultado.codigo);
        set({ falha: resultado });
      }
    },
    versaoRestauracao: repositorio.versaoRestauracao,
    restaurar: async (token, dados) => {
      if (get().ocupado)
        return { ok: false, codigo: 'conflito', mensagem: 'Aguarde a gravação em andamento.' };
      set({ ocupado: true });
      const r = await repositorio.restaurar(token, dados);
      if (r.ok) {
        const atual = repositorio.carregar();
        if (atual.ok) set({ envelope: atual.valor, falha: null });
        else set({ envelope: r.valor, falha: atual });
      } else {
        registrarDiagnostico(r.codigo);
        set({ falha: r });
      }
      set({ ocupado: false });
      return r;
    },
    alterar: async (acao, transferencia) => {
      const estado = get();
      if (!estado.envelope || estado.ocupado || estado.falha) {
        return (
          estado.falha ?? {
            ok: false,
            codigo: 'conflito',
            mensagem: 'Carregue os dados antes de alterar.',
          }
        );
      }
      set({ ocupado: true });
      const resultado = await repositorio.alterar(
        transferencia ? transferencia.idVersao : estado.envelope.idVersao,
        acao,
        transferencia?.meta,
      );
      if (resultado.ok) {
        // Ler novamente para não exibir um snapshot antigo após outra aba ter escrito.
        const maisRecente = repositorio.carregar();
        if (maisRecente.ok) set({ envelope: maisRecente.valor, falha: null });
        else set({ envelope: resultado.valor, falha: maisRecente });
      } else {
        registrarDiagnostico(resultado.codigo);
        set({ falha: resultado });
      }
      set({ ocupado: false });
      return resultado;
    },
  }));
}
