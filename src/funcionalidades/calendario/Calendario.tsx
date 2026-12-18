import { useState } from 'react';
import { addMonths, format, getDay, getDaysInMonth, parseISO, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Botao } from '../../componentes/Botao/Botao';
import { Icone } from '../../componentes/Icone/Icone';
import { Painel } from '../../componentes/Painel/Painel';
import { useDadosAplicacao, useHoje } from '../../estado/DadosAplicacao';
import { PainelMissoes } from '../missoes/PainelMissoes';
import { missoesNoDia, DIAS_SEMANA } from '../recorrencias/regras';
import { situacao } from '../missoes/regras';
import estilos from './Calendario.module.css';
export function Calendario() {
  const hoje = useHoje();
  const { envelope } = useDadosAplicacao();
  const [dia, setDia] = useState(hoje);
  const mes = startOfMonth(parseISO(dia));
  const dias = getDaysInMonth(mes);
  const mudarMes = (n: number) => setDia(format(addMonths(mes, n), 'yyyy-MM-dd'));
  const dados = envelope?.dados;
  return (
    <div className={estilos.tela}>
      <h1>Calendário</h1>
      <div className={estilos.gradeTelas}>
        <Painel titulo="Visão mensal">
          <div className={estilos.cabecalho}>
            <Botao variante="discreto" aria-label="Mês anterior" onClick={() => mudarMes(-1)}>
              <Icone de={ChevronLeft} />
            </Botao>
            <strong aria-live="polite">{format(mes, "MMMM 'de' yyyy", { locale: ptBR })}</strong>
            <Botao variante="discreto" aria-label="Próximo mês" onClick={() => mudarMes(1)}>
              <Icone de={ChevronRight} />
            </Botao>
            <Botao onClick={() => setDia(hoje)}>Hoje</Botao>
          </div>
          <div className={estilos.grade}>
            {DIAS_SEMANA.map((s) => (
              <span className={estilos.semana} key={s}>
                {s}
              </span>
            ))}
            {Array.from({ length: getDay(mes) }, (_, i) => (
              <span key={'vazio' + i} />
            ))}
            {Array.from({ length: dias }, (_, i) => i + 1).map((n) => {
              const data = format(mes, 'yyyy-MM') + '-' + String(n).padStart(2, '0');
              const ms = dados ? missoesNoDia(dados, data, hoje) : [];
              const concluidas = ms.filter((m) => m.status === 'concluida').length;
              const naoRealizadas = ms.filter((m) => !!m.encerramento).length;
              const pendentes = ms.length - concluidas - naoRealizadas;
              const atrasadas = ms.filter((m) => situacao(m, hoje) === 'Atrasada').length;
              const rotulo = format(parseISO(data), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
              return (
                <Botao
                  key={data}
                  className={estilos.dia}
                  selecionado={data === dia}
                  aria-current={data === hoje ? 'date' : undefined}
                  aria-label={
                    rotulo +
                    (data === hoje ? ', hoje' : '') +
                    (ms.length
                      ? ', ' +
                        ms.length +
                        ' missão(ões), ' +
                        concluidas +
                        ' concluída(s), ' +
                        naoRealizadas +
                        ' não realizada(s), ' +
                        pendentes +
                        ' pendente(s)'
                      : '')
                  }
                  onClick={() => setDia(data)}
                >
                  <span>{n}</span>
                  {!!ms.length && (
                    <small className={estilos.contagem} data-atraso={atrasadas > 0}>
                      {ms.length}
                    </small>
                  )}
                  {!!ms.length && (
                    <span className={estilos.pontos} aria-hidden="true">
                      {pendentes > 0 && <i className={estilos.pendente} />}
                      {concluidas > 0 && <i className={estilos.concluida} />}
                      {naoRealizadas > 0 && <i className={estilos.encerrada} />}
                    </span>
                  )}
                </Botao>
              );
            })}
          </div>
          <div className={estilos.legenda}>
            <span>
              <i className={estilos.pendente} /> Pendentes / agendadas
            </span>
            <span>
              <i className={estilos.concluida} /> Concluídas
            </span>
            <span>
              <i className={estilos.encerrada} /> Não realizadas
            </span>
          </div>
        </Painel>
        <div className={estilos.pilha}>
          <PainelMissoes key={dia} contextoDia={dia} />
        </div>
      </div>
    </div>
  );
}
