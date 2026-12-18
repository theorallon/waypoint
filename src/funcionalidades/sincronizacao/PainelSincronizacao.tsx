import { useState } from 'react';
import { Botao } from '../../componentes/Botao/Botao';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { Campo } from '../../componentes/Campo/Campo';
import { Modal } from '../../componentes/Modal/Modal';
import { useDadosAplicacao } from '../../estado/DadosAplicacao';
import type { Envelope } from '../../nucleo/dados/envelope';
import { precisaRetencao } from '../../nucleo/dados/retencao';
import { registrarDiagnostico } from '../../nucleo/dados/diagnostico';
import { gerarMudancas } from '../../nucleo/dados/envelope';
import {
  cifrarTransferencia,
  decifrarTransferencia,
  MAX_ARQUIVO,
} from '../../nucleo/dados/criptografia';
import {
  mesclarDados,
  prepararExportacao,
  prepararImportacao,
  semSincronizacao,
  type Escolhas,
  type Transferencia,
} from '../../nucleo/dados/mesclagem';
import estilos from './PainelSincronizacao.module.css';

type Previa = {
  envelope: Envelope;
  arquivo: Transferencia;
  plano: ReturnType<typeof prepararImportacao>;
};
const rotulos: Record<string, string> = {
  missoes: 'Missões',
  locais: 'Locais',
  categoriasMissoes: 'Categorias de missões',
  categoriasLocais: 'Categorias de locais',
  recorrencias: 'Recorrências',
  ocorrencias: 'Ocorrências',
  historico: 'Histórico',
  lixeira: 'Lixeira',
  configuracoes: 'Configurações',
  titulo: 'Título',
  descricao: 'Descrição',
  prioridade: 'Prioridade',
  status: 'Status',
  checklist: 'Checklist',
  nome: 'Nome',
  casaId: 'Casa',
  dataPrazo: 'Prazo',
};
function baixar(texto: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download =
    'waypoint-transferencia-' + new Date().toISOString().replaceAll(':', '-') + '.waypoint';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
function mostrar(valor: unknown) {
  return valor === undefined
    ? 'Removido / não existe'
    : typeof valor === 'string'
      ? valor
      : JSON.stringify(valor, null, 2);
}
export function PainelSincronizacao() {
  const { envelope, alterar, ocupado, falha } = useDadosAplicacao();
  const [modo, setModo] = useState<'exportar' | 'importar' | null>(null);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [processando, setProcessando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const disponivel = Boolean(globalThis.crypto?.subtle && globalThis.crypto?.randomUUID);
  const pronto = Boolean(envelope && !ocupado && !falha && disponivel);
  const resultado = previa
    ? mesclarDados(previa.plano.base, previa.envelope.dados, previa.arquivo.atual.dados, escolhas)
    : null;
  const alteracoes =
    previa && resultado?.dados ? gerarMudancas(previa.envelope.dados, resultado.dados).length : 0;
  function fechar() {
    setModo(null);
    setSenha('');
    setConfirmacao('');
    setArquivo(null);
    setPrevia(null);
    setEscolhas({});
    setErro('');
  }
  function abrir(novoModo: 'exportar' | 'importar') {
    fechar();
    setMensagem('');
    setModo(novoModo);
  }
  async function exportar() {
    if (!envelope || processando) return;
    setErro('');
    if (senha.length < 12 || senha.length > 256 || senha !== confirmacao) {
      setErro('Use pelo menos 12 caracteres e confirme a mesma senha.');
      return;
    }
    setProcessando(true);
    try {
      if (precisaRetencao(envelope, Date.now())) {
        const r = await alterar(() => undefined);
        setErro(r.ok ? 'Registros expirados foram limpos. Gere o arquivo novamente.' : r.mensagem);
        return;
      }
      const preparado = prepararExportacao(
        envelope.dados,
        envelope.sincronizacaoManual ?? semSincronizacao(),
      );
      const cifrado = await cifrarTransferencia(preparado.transferencia, senha);
      const salvo = await alterar(() => undefined, {
        idVersao: envelope.idVersao,
        meta: preparado.meta,
      });
      if (!salvo.ok) {
        setErro(salvo.mensagem);
        return;
      }
      // Uma expiração pode ocorrer enquanto Web Crypto está processando. O rebase
      // invalida a base; não disponibilize um arquivo que não pode ser conciliado depois.
      if (
        !salvo.valor.sincronizacaoManual?.bases.some(
          (p) => p.id === preparado.transferencia.atual.id,
        )
      ) {
        setErro('A retenção dos dados ocorreu durante a exportação. Gere o arquivo novamente.');
        return;
      }
      baixar(cifrado);
      fechar();
      setMensagem(
        'Arquivo criptografado gerado. Transfira-o para o outro dispositivo e importe com a mesma senha.',
      );
    } catch {
      setErro('Não foi possível gerar o arquivo. Confira o espaço disponível e tente novamente.');
    } finally {
      setProcessando(false);
    }
  }
  async function analisar() {
    if (!envelope || !arquivo || processando) return;
    setErro('');
    if (arquivo.size > MAX_ARQUIVO) {
      setErro('Arquivo acima do limite de 5 MB.');
      return;
    }
    setProcessando(true);
    try {
      const recebido = await decifrarTransferencia(await arquivo.text(), senha);
      const plano = prepararImportacao(
        envelope.dados,
        envelope.sincronizacaoManual ?? semSincronizacao(),
        recebido,
      );
      setPrevia({ envelope, arquivo: recebido, plano });
      setSenha('');
      setEscolhas({});
    } catch (e) {
      registrarDiagnostico('transferencia-invalida');
      // Apenas mensagens controladas pelo núcleo são apresentadas; nenhuma telemetria.
      setErro(e instanceof Error ? e.message : 'Não foi possível ler o arquivo.');
    } finally {
      setProcessando(false);
    }
  }
  async function aplicar() {
    if (!previa || !resultado?.dados || resultado.conflitos.length || processando) return;
    const dados = resultado.dados;
    setProcessando(true);
    setErro('');
    try {
      const salvo = await alterar(
        (rascunho) => {
          Object.assign(rascunho, dados);
        },
        { idVersao: previa.envelope.idVersao, meta: previa.plano.meta },
      );
      if (!salvo.ok) {
        setErro(salvo.mensagem + ' Feche e analise o arquivo novamente.');
        return;
      }
      fechar();
      setMensagem(
        'Arquivo conciliado e alterações salvas neste dispositivo. Exporte o resultado para atualizar os demais.',
      );
    } finally {
      setProcessando(false);
    }
  }
  return (
    <div className={estilos.pilha}>
      <p>
        Transfira seus dados por arquivo criptografado. Nenhuma conta, servidor ou conexão com a
        internet é necessária. Não há sincronização automática.
      </p>
      <div className={estilos.acoes}>
        <Botao disabled={!pronto} onClick={() => abrir('exportar')}>
          Exportar arquivo
        </Botao>
        <Botao disabled={!pronto} onClick={() => abrir('importar')}>
          Importar e mesclar
        </Botao>
      </div>
      {!disponivel && (
        <p role="alert">Criptografia requer HTTPS ou localhost em navegador compatível.</p>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      <Modal
        aberto={modo !== null}
        titulo={modo === 'exportar' ? 'Exportar transferência segura' : 'Importar e mesclar dados'}
        aoFechar={fechar}
        bloqueado={processando}
        amplo
      >
        <div className={estilos.pilha}>
          {modo === 'exportar' ? (
            <>
              <p>
                O arquivo inclui missões, locais, categorias e histórico, protegidos por uma senha.
                Mapas baixados, posição atual, controles e dados de demonstração não são incluídos.
                Guarde a senha separadamente: ela não pode ser recuperada.
              </p>
              <CampoTexto
                rotulo="Senha do arquivo"
                type="password"
                autoComplete="new-password"
                maxLength={256}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                disabled={processando}
                ajuda="Use uma frase longa e exclusiva, com pelo menos 12 caracteres."
              />
              <CampoTexto
                rotulo="Confirmar senha"
                type="password"
                autoComplete="new-password"
                maxLength={256}
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                disabled={processando}
              />
              <Botao
                variante="primario"
                disabled={!pronto || processando}
                onClick={() => void exportar()}
              >
                {processando ? 'Criptografando…' : 'Gerar arquivo'}
              </Botao>
            </>
          ) : !previa ? (
            <>
              <p>
                Selecione um arquivo de transferência gerado pelo WAYPOINT. Seus dados atuais não
                serão alterados até confirmar a mesclagem.
              </p>
              <Campo rotulo="Arquivo .waypoint">
                {(atributos) => (
                  <input
                    {...atributos}
                    type="file"
                    accept=".waypoint"
                    disabled={processando}
                    onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  />
                )}
              </Campo>
              <CampoTexto
                rotulo="Senha do arquivo"
                type="password"
                autoComplete="off"
                maxLength={256}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                disabled={processando}
              />
              <Botao
                variante="primario"
                disabled={!pronto || !arquivo || !senha || processando}
                onClick={() => void analisar()}
              >
                {processando ? 'Analisando…' : 'Analisar arquivo'}
              </Botao>
            </>
          ) : (
            <>
              <p role="status">
                {resultado?.conflitos.length ?? 0} conflito(s) ainda sem decisão. {alteracoes}{' '}
                registro(s) serão alterados neste dispositivo.
              </p>
              {resultado?.conflitos.map((conflito) => (
                <section key={conflito.chave} className={estilos.conflito}>
                  <strong>{conflito.caminho.map((c) => rotulos[c] ?? c).join(' / ')}</strong>
                  <div className={estilos.opcoes}>
                    <div>
                      <b>Neste dispositivo</b>
                      <pre>{mostrar(conflito.local)}</pre>
                      <Botao
                        onClick={() => setEscolhas((e) => ({ ...e, [conflito.chave]: 'local' }))}
                      >
                        Manter local
                      </Botao>
                    </div>
                    <div>
                      <b>No arquivo recebido</b>
                      <pre>{mostrar(conflito.recebido)}</pre>
                      <Botao
                        onClick={() => setEscolhas((e) => ({ ...e, [conflito.chave]: 'recebido' }))}
                      >
                        Usar recebido
                      </Botao>
                    </div>
                  </div>
                </section>
              ))}
              {Object.keys(escolhas).length > 0 && (
                <Botao onClick={() => setEscolhas({})}>Rever todas as escolhas</Botao>
              )}
              {resultado && !resultado.dados && !resultado.conflitos.length && (
                <p role="alert">
                  A combinação deixaria referências ou regras inválidas. Reveja as escolhas ou edite
                  os registros no dispositivo antes de importar. Nada foi salvo.
                </p>
              )}
              <Botao
                variante="primario"
                disabled={
                  !pronto || processando || !resultado?.dados || !!resultado.conflitos.length
                }
                onClick={() => void aplicar()}
              >
                Confirmar mesclagem
              </Botao>
            </>
          )}
          {erro && <p role="alert">{erro}</p>}
        </div>
      </Modal>
    </div>
  );
}
