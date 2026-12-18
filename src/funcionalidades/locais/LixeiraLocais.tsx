import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Painel } from '../../componentes/Painel/Painel';
import { useAgora, useDadosAplicacao } from '../../estado/DadosAplicacao';
import { esquemaCategoriaMissao, esquemaLocal } from '../../nucleo/dados/contratos';
import { contextoAtual } from '../missoes/regras';
import { restaurarRegistro } from './regras';
import estilos from './Locais.module.css';
export function LixeiraLocais() {
  const { envelope, alterar, ocupado, falha } = useDadosAplicacao();
  const agora = useAgora();
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);
  const itens = Object.values(envelope?.dados.lixeira ?? {}).flatMap((l) => {
    if (
      l.colecao !== 'locais' &&
      l.colecao !== 'categoriasMissoes' &&
      l.colecao !== 'categoriasLocais'
    )
      return [];
    const r = (l.colecao === 'locais' ? esquemaLocal : esquemaCategoriaMissao).safeParse(
      l.conteudo,
    );
    return r.success ? [{ ...l, nome: r.data.nome }] : [];
  });
  async function restaurar(id: string) {
    const r = await alterar((d) => {
      restaurarRegistro(d, id, contextoAtual());
    });
    setErro(!r.ok);
    setMensagem(r.ok ? 'Registro restaurado.' : r.mensagem);
  }
  return (
    <Painel titulo="Lixeira de locais e categorias" recolhivel inicialmenteAberto={false}>
      <div className={estilos.pilha}>
        {itens.length ? (
          itens.map((l) => (
            <div className={estilos.acoes} key={l.id}>
              <span>
                {l.nome} —{' '}
                {l.colecao === 'locais'
                  ? 'Local'
                  : l.colecao === 'categoriasMissoes'
                    ? 'Categoria de missão'
                    : 'Categoria de local'}
              </span>
              <Botao
                disabled={ocupado || !!falha || Date.parse(l.expiraEm) <= agora}
                onClick={() => void restaurar(l.id)}
                aria-label={'Restaurar ' + l.nome}
              >
                {Date.parse(l.expiraEm) <= agora ? 'Prazo encerrado' : 'Restaurar'}
              </Botao>
            </div>
          ))
        ) : (
          <p>Nenhum local ou categoria excluídos.</p>
        )}
        {mensagem && <p role={erro ? 'alert' : 'status'}>{mensagem}</p>}
      </div>
    </Painel>
  );
}
