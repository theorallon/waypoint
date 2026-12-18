import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { Campo } from '../../componentes/Campo/Campo';
import { Modal } from '../../componentes/Modal/Modal';
import { useDadosAplicacao } from '../../estado/DadosAplicacao';
import { criarBackup, lerBackup, LIMITE_BACKUP, type Backup } from '../../nucleo/dados/backup';
import {
  limparDiagnostico,
  lerDiagnostico,
  registrarDiagnostico,
} from '../../nucleo/dados/diagnostico';
import estilos from '../sincronizacao/PainelSincronizacao.module.css';

function baixar(texto: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'waypoint-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
type Previa = { backup: Backup; token: string | null };
const contagens = [
  ['missoes', 'Missões'],
  ['locais', 'Locais'],
  ['categoriasMissoes', 'Categorias de missões'],
  ['categoriasLocais', 'Categorias de locais'],
  ['recorrencias', 'Séries'],
  ['ocorrencias', 'Ocorrências'],
  ['historico', 'Histórico'],
  ['lixeira', 'Lixeira'],
] as const;
export function PainelBackup() {
  const { envelope, falha, ocupado, versaoRestauracao, restaurar } = useDadosAplicacao();
  const [modo, setModo] = useState<'exportar' | 'restaurar' | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  function fechar() {
    setModo(null);
    setPrevia(null);
    setArquivo(null);
    setConfirmado(false);
    setErro('');
  }
  function abrir(m: 'exportar' | 'restaurar') {
    fechar();
    setMensagem('');
    setModo(m);
  }
  function exportar() {
    if (!envelope || falha) return;
    try {
      baixar(criarBackup(envelope.dados));
      fechar();
      setMensagem('Download do backup solicitado. Guarde o JSON em um local privado.');
    } catch {
      setErro('Não foi possível gerar o backup. Confira o armazenamento.');
    }
  }
  async function analisar() {
    if (!arquivo || processando) return;
    setProcessando(true);
    setErro('');
    try {
      if (arquivo.size > LIMITE_BACKUP) throw Error('Arquivo acima de 5 MB.');
      const backup = lerBackup(await arquivo.text());
      const token = versaoRestauracao();
      if (!token.ok) throw Error(token.mensagem);
      setPrevia({ backup, token: token.valor });
      setConfirmado(false);
    } catch (e) {
      registrarDiagnostico('backup-invalido');
      setErro(
        e instanceof Error &&
          [
            'Arquivo acima de 5 MB.',
            'Arquivo JSON inválido.',
            'Backup incompatível, inválido ou de versão não suportada.',
          ].includes(e.message)
          ? e.message
          : 'Não foi possível ler ou validar o backup.',
      );
    } finally {
      setProcessando(false);
    }
  }
  async function restaurarAgora() {
    if (!previa || !confirmado || processando) return;
    setProcessando(true);
    setErro('');
    try {
      const r = await restaurar(previa.token, previa.backup.dados);
      if (!r.ok) {
        setErro(r.mensagem + ' Analise o arquivo novamente antes de confirmar.');
        return;
      }
      fechar();
      setMensagem('Backup restaurado. Os dados anteriores foram substituídos.');
    } finally {
      setProcessando(false);
    }
  }
  return (
    <div className={estilos.pilha}>
      <p>
        Faça cópias manuais em JSON e restaure uma versão anterior quando necessário. Sem envio à
        nuvem.
      </p>
      <div className={estilos.acoes}>
        <Botao onClick={() => abrir('exportar')} disabled={!envelope || !!falha || ocupado}>
          Exportar backup JSON
        </Botao>
        <Botao onClick={() => abrir('restaurar')} disabled={ocupado}>
          Restaurar backup
        </Botao>
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
      <Modal
        aberto={modo !== null}
        titulo={modo === 'exportar' ? 'Exportar backup' : 'Restaurar backup local'}
        aoFechar={fechar}
        bloqueado={processando}
        amplo
      >
        <div className={estilos.pilha}>
          {modo === 'exportar' ? (
            <>
              <p>
                O JSON contém suas missões, locais (inclusive coordenadas) e registros ainda
                válidos. Não contém mapas, remapeamentos do aparelho, GPS ao vivo, fila de operações
                ou segredos. O conteúdo não é criptografado; não publique nem envie a outras
                pessoas.
              </p>
              <p>
                Para transferir dados protegidos por senha, use a opção Transferência entre
                dispositivos.
              </p>
              <Botao variante="primario" onClick={exportar}>
                Baixar JSON
              </Botao>
            </>
          ) : !previa ? (
            <>
              <p>
                Restaurar substitui os dados locais e reinicia a base de transferências. Exporte o
                estado atual antes, se desejar guardá-lo.
              </p>
              <Campo rotulo="Arquivo de backup JSON">
                {(atributos) => (
                  <input
                    {...atributos}
                    type="file"
                    accept=".json,application/json"
                    disabled={processando}
                    onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  />
                )}
              </Campo>
              <Botao
                variante="primario"
                disabled={!arquivo || processando}
                onClick={() => void analisar()}
              >
                Analisar backup
              </Botao>
            </>
          ) : (
            <>
              <p>
                Backup de {new Date(previa.backup.exportadoEm).toLocaleString('pt-BR')}. Registros
                já expirados serão ignorados.
              </p>
              <div className={estilos.pilha}>
                {contagens.map(([c, nome]) => (
                  <span key={c}>
                    {nome}: {envelope ? Object.keys(envelope.dados[c]).length : '—'} →{' '}
                    {Object.keys(previa.backup.dados[c]).length}
                  </span>
                ))}
              </div>
              <p>
                Esta ação substitui o conteúdo atual, inclusive as alterações ainda não
                transferidas. Mapas baixados ficam neste aparelho.
              </p>
              <Botao selecionado={confirmado} onClick={() => setConfirmado((v) => !v)}>
                {' '}
                {confirmado ? '✓ ' : ''}Entendo e autorizo a substituição dos dados
              </Botao>
              <Botao
                variante="primario"
                disabled={!confirmado || ocupado || processando}
                onClick={() => void restaurarAgora()}
              >
                Confirmar restauração
              </Botao>
              <Botao
                onClick={() => {
                  setPrevia(null);
                  setConfirmado(false);
                  setErro('');
                }}
              >
                Escolher outro arquivo
              </Botao>
            </>
          )}
          {erro && <p role="alert">{erro}</p>}
        </div>
      </Modal>
    </div>
  );
}
export function PainelDiagnostico() {
  const [lista, setLista] = useState(lerDiagnostico);
  const [mensagem, setMensagem] = useState('');
  return (
    <div className={estilos.pilha}>
      <p>
        Últimos 20 códigos técnicos locais, sem conteúdo de missões, credenciais ou localização.
      </p>
      {lista.length ? (
        <ul>
          {lista
            .slice()
            .reverse()
            .map((r, i) => (
              <li key={r.data + i}>
                {r.codigo} · {new Date(r.data).toLocaleString('pt-BR')}
              </li>
            ))}
        </ul>
      ) : (
        <p>Nenhum erro registrado.</p>
      )}
      <div className={estilos.acoes}>
        <Botao onClick={() => setLista(lerDiagnostico())}>Atualizar diagnóstico</Botao>
        <Botao
          onClick={() => {
            const ok = limparDiagnostico();
            if (ok) setLista([]);
            setMensagem(
              ok ? 'Registros técnicos removidos.' : 'Não foi possível limpar os registros.',
            );
          }}
        >
          Limpar diagnóstico
        </Botao>
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
    </div>
  );
}
