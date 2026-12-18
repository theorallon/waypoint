import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { criarRepositorio, type Repositorio } from '../nucleo/dados/repositorio';
import { precisaRetencao } from '../nucleo/dados/retencao';
import { criarEstadoDados } from './dadosLocais';
import {
  contextoAtual,
  dataLocal,
  precisaReconciliar,
  reconciliarPrazos,
} from '../funcionalidades/missoes/regras';

const repositorioLocal = criarRepositorio({ namespace: 'local' });
const Contexto = createContext<ReturnType<typeof criarEstadoDados> | null>(null);
const ContextoAgora = createContext(0);

export function DadosAplicacao({
  children,
  repositorio = repositorioLocal,
}: {
  children: ReactNode;
  repositorio?: Repositorio;
}) {
  const estado = useMemo(() => criarEstadoDados(repositorio), [repositorio]);
  const { envelope, falha, ocupado, recarregar, alterar } = useStore(estado);
  const [agora, setAgora] = useState(() => Date.now());
  const hoje = dataLocal(new Date(agora));
  useEffect(() => {
    recarregar();
    return repositorio.observar(recarregar);
  }, [repositorio, recarregar]);
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const timer = window.setInterval(atualizar, 30_000);
    window.addEventListener('focus', atualizar);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', atualizar);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, []);
  useEffect(() => {
    if (
      envelope &&
      !falha &&
      !ocupado &&
      (precisaReconciliar(envelope.dados, hoje) || precisaRetencao(envelope, agora))
    ) {
      void alterar((dados) => {
        reconciliarPrazos(dados, { ...contextoAtual(), agora: new Date(agora) });
      });
    }
  }, [envelope, falha, ocupado, alterar, hoje, agora]);
  return (
    <Contexto.Provider value={estado}>
      <ContextoAgora.Provider value={agora}>{children}</ContextoAgora.Provider>
    </Contexto.Provider>
  );
}

export function useDadosAplicacao() {
  const estado = useContext(Contexto);
  if (!estado) throw new Error('Estado de dados indisponível');
  return useStore(estado);
}
export const useAgora = () => useContext(ContextoAgora);
export const useHoje = () => dataLocal(new Date(useAgora()));
