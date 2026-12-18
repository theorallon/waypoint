import { createStore } from 'zustand/vanilla';
import type { SincronizacaoManual } from '../nucleo/dados/mesclagem';
import type { Envelope } from '../nucleo/dados/envelope';
import type { AlterarDados, Falha, Repositorio, Resultado } from '../nucleo/dados/repositorio';

type Estado = {
  envelope: Envelope | null;
  falha: Falha | null;
  ocupado: boolean;
  recarregar: () => void;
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
      else set({ falha: resultado });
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
      } else set({ falha: resultado });
      set({ ocupado: false });
      return resultado;
    },
  }));
}
