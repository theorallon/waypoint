import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Painel } from '../../componentes/Painel/Painel';
import { Status } from '../../componentes/Status/Status';
import { useAgora, useDadosAplicacao } from '../../estado/DadosAplicacao';
import { esquemaMissao } from '../../nucleo/dados/contratos';
import { contextoAtual, formatarData, restaurarMissao } from './regras';
import estilos from './Missoes.module.css';

const tipos = { conclusao: 'Concluída', naoRealizada: 'Não realizada', reabertura: 'Reaberta' };
const formatoInstante = (s: string) =>
  new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
export function HistoricoLixeira() {
  const { envelope, alterar, ocupado, falha } = useDadosAplicacao();
  const [mensagem, setMensagem] = useState('');
  const agora = useAgora();
  if (!envelope) return null;
  const dados = envelope.dados;
  const historico = Object.values(dados.historico).sort(
    (a, b) => Date.parse(b.data) - Date.parse(a.data),
  );
  const lixeira = Object.values(dados.lixeira)
    .filter((l) => l.colecao === 'missoes')
    .sort((a, b) => Date.parse(b.excluidoEm) - Date.parse(a.excluidoEm));
  return (
    <div className={estilos.secoes}>
      <Painel titulo="Histórico de missões" recolhivel inicialmenteAberto={false}>
        {historico.length === 0 ? (
          <p>Nenhum registro no histórico.</p>
        ) : (
          <ul className={estilos.registros}>
            {historico.map((h) => (
              <li key={h.id}>
                <strong>{h.snapshot.titulo}</strong>
                <span>
                  {tipos[h.tipo]} · {h.snapshot.categoria}
                  {h.ocorrenciaId
                    ? ' · Ocorrência de ' + formatarData(h.ocorrenciaId.split(':')[1]!)
                    : ''}
                </span>
                <small>{formatoInstante(h.data)}</small>
              </li>
            ))}
          </ul>
        )}
        <small className={estilos.mutuado}>
          Limpeza automática de registros após 90 dias ainda em preparação.
        </small>
      </Painel>
      <Painel titulo="Lixeira de missões" recolhivel inicialmenteAberto={false}>
        {lixeira.length === 0 ? (
          <p>Nenhuma missão excluída.</p>
        ) : (
          <ul className={estilos.registros}>
            {lixeira.map((l) => {
              const m = esquemaMissao.safeParse(l.conteudo);
              if (!m.success) return null;
              const expirado = Date.parse(l.expiraEm) <= agora;
              return (
                <li key={l.id}>
                  <strong>
                    {m.data.titulo}
                    {m.data.recorrenciaId ? ' (série)' : ''}
                  </strong>
                  <small>
                    {expirado
                      ? 'Prazo de restauração encerrado'
                      : `Restaurável até ${formatoInstante(l.expiraEm)}`}
                  </small>
                  <Botao
                    disabled={ocupado || !!falha || expirado}
                    onClick={async () => {
                      setMensagem('');
                      const r = await alterar((d) => {
                        restaurarMissao(d, l.id, contextoAtual());
                      });
                      setMensagem(r.ok ? 'Missão restaurada.' : r.mensagem);
                    }}
                  >
                    Restaurar {m.data.titulo}
                  </Botao>
                </li>
              );
            })}
          </ul>
        )}
        <small className={estilos.mutuado}>
          Restauração disponível por 30 dias. A remoção automática dos registros expirados será
          integrada posteriormente.
        </small>
        {mensagem && (
          <p role="status">
            <Status tom={falha ? 'erro' : 'sucesso'} texto={mensagem} />
          </p>
        )}
      </Painel>
    </div>
  );
}
