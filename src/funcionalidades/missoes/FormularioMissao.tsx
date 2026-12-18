import { categoriasLocaisIniciais } from '../locais/categoriasIniciais';
import { useState } from 'react';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { Botao } from '../../componentes/Botao/Botao';
import { Campo } from '../../componentes/Campo/Campo';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { Icone } from '../../componentes/Icone/Icone';
import { Selecao } from '../../componentes/Selecao/Selecao';
import { Status } from '../../componentes/Status/Status';
import { useAgora, useDadosAplicacao } from '../../estado/DadosAplicacao';
import type { Dados, Missao } from '../../nucleo/dados/contratos';
import {
  categoriasDisponiveis,
  contextoAtual,
  dataDeslocada,
  entradaPara,
  esquemaEntrada,
  salvarMissao,
  type EntradaMissao,
} from './regras';
import estilos from './Missoes.module.css';

export function opcoesVinculo(dados: Dados, anterior?: Missao) {
  const atual = anterior ? entradaPara(anterior).vinculo : '';
  return [
    { valor: 'nenhum', rotulo: 'Sem localização' },
    ...Object.values(dados.locais)
      .filter((l) => !l.arquivadoEm || atual === 'local:' + l.id)
      .map((l) => ({
        valor: 'local:' + l.id,
        rotulo: 'Local: ' + l.nome + (l.arquivadoEm ? ' (arquivado)' : ''),
      })),
    ...(Object.keys(dados.categoriasLocais).length
      ? Object.values(dados.categoriasLocais)
      : categoriasLocaisIniciais(new Date().toISOString())
    )
      .filter((c) => !c.arquivadoEm || atual === 'categoriaLocal:' + c.id)
      .map((c) => ({
        valor: 'categoriaLocal:' + c.id,
        rotulo: 'Categoria de local: ' + c.nome + (c.arquivadoEm ? ' (arquivada)' : ''),
      })),
  ];
}
export function FormularioMissao({
  dados,
  anterior,
  vinculoInicial,
  aoSalvar,
}: {
  dados: Dados;
  anterior?: Missao;
  vinculoInicial?: string;
  aoSalvar: (id: string) => void;
}) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const [mensagem, setMensagem] = useState('');
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EntradaMissao>({
    defaultValues: {
      ...entradaPara(anterior),
      ...(!anterior && vinculoInicial ? { vinculo: vinculoInicial } : {}),
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });
  const agora = useAgora();
  const categorias = categoriasDisponiveis(dados, new Date(agora).toISOString());
  const categoriaAnterior = anterior && dados.categoriasMissoes[anterior.categoriaId];
  if (categoriaAnterior?.arquivadoEm) categorias.push(categoriaAnterior);
  const ocupadoForm = ocupado || isSubmitting;
  const aoEnviar = handleSubmit(async (valores) => {
    clearErrors();
    setMensagem('');
    const r = esquemaEntrada.safeParse(valores);
    if (!r.success) {
      r.error.issues.forEach((e, i) =>
        setError(
          e.path.join('.') as FieldPath<EntradaMissao>,
          { message: e.message },
          { shouldFocus: i === 0 },
        ),
      );
      return;
    }
    let id = '';
    const resultado = await alterar((estado) => {
      id = salvarMissao(estado, r.data, contextoAtual(), anterior);
    });
    if (resultado.ok) aoSalvar(id);
    else setMensagem(resultado.mensagem);
  });
  return (
    <form className={estilos.formulario} onSubmit={aoEnviar} noValidate>
      <CampoTexto
        rotulo="Título"
        required
        maxLength={150}
        {...register('titulo')}
        erro={errors.titulo?.message}
        disabled={ocupadoForm}
      />
      <Campo rotulo="Descrição" erro={errors.descricao?.message}>
        {(atributos) => (
          <textarea
            {...atributos}
            rows={3}
            maxLength={3000}
            data-teclado-virtual="text"
            {...register('descricao')}
            disabled={ocupadoForm}
          />
        )}
      </Campo>
      <div className={estilos.duasColunas}>
        <Selecao
          rotulo="Categoria da missão"
          required
          textoVazio="Escolha uma categoria"
          opcoes={categorias.map((c) => ({
            valor: c.id,
            rotulo: c.nome + (c.arquivadoEm ? ' (arquivada)' : ''),
          }))}
          {...register('categoriaId')}
          erro={errors.categoriaId?.message}
          disabled={ocupadoForm}
        />
        <Selecao
          rotulo="Prioridade"
          opcoes={[
            { valor: 'baixa', rotulo: 'Baixa' },
            { valor: 'normal', rotulo: 'Normal' },
            { valor: 'alta', rotulo: 'Alta' },
          ]}
          {...register('prioridade')}
          disabled={ocupadoForm}
        />
      </div>
      <Selecao
        rotulo="Localização"
        opcoes={opcoesVinculo(dados, anterior)}
        {...register('vinculo')}
        erro={errors.vinculo?.message}
        ajuda="Escolha um local específico ou uma categoria de locais. A missão será compartilhada entre os locais dessa categoria."
        disabled={ocupadoForm}
      />
      <div className={estilos.duasColunas}>
        <CampoTexto
          rotulo="Data de início"
          type="date"
          {...register('dataInicio')}
          erro={errors.dataInicio?.message}
          disabled={ocupadoForm}
        />
        <CampoTexto
          rotulo="Prazo"
          type="date"
          {...register('dataPrazo')}
          erro={errors.dataPrazo?.message}
          disabled={ocupadoForm}
        />
      </div>
      <div className={estilos.acoes} role="group" aria-label="Atalhos de prazo">
        {[
          ['Sem prazo', ''],
          ['Hoje', '0'],
          ['Amanhã', '1'],
          ['Em 7 dias', '7'],
        ].map(([rotulo, dias]) => (
          <Botao
            key={rotulo}
            variante="discreto"
            disabled={ocupadoForm}
            onClick={() => {
              setValue('dataPrazo', dias === '' ? '' : dataDeslocada(Number(dias)), {
                shouldDirty: true,
              });
              clearErrors('dataPrazo');
            }}
          >
            {rotulo}
          </Botao>
        ))}
      </div>
      <Selecao
        rotulo="Ao ultrapassar o prazo"
        opcoes={[
          { valor: 'manterPendente', rotulo: 'Manter pendente (atrasada)' },
          { valor: 'encerrarNaoRealizada', rotulo: 'Encerrar como não realizada' },
        ]}
        {...register('politicaAtraso')}
        disabled={ocupadoForm}
      />
      <fieldset className={estilos.checklistForm} disabled={ocupadoForm}>
        <legend>Checklist opcional</legend>
        {fields.length === 0 && (
          <p className={estilos.mutuado}>Sem itens: marque a missão como concluída manualmente.</p>
        )}
        {fields.map((campo, i) => (
          <div key={campo.id} className={estilos.itemForm}>
            <CampoTexto
              rotulo={`Item ${i + 1}`}
              required
              maxLength={200}
              {...register(`itens.${i}.titulo`)}
              erro={errors.itens?.[i]?.titulo?.message}
            />
            <Botao
              variante="discreto"
              aria-label={`Remover item ${i + 1}`}
              onClick={() => remove(i)}
            >
              <Icone de={Trash2} />
            </Botao>
          </div>
        ))}
        <Botao
          className={estilos.adicionarItem}
          onClick={() => append({ titulo: '' })}
          disabled={fields.length >= 100}
        >
          <Icone de={Plus} /> Adicionar item
        </Botao>
      </fieldset>
      {mensagem && (
        <p role="alert">
          <Status tom="erro" texto={mensagem} />
        </p>
      )}
      {falha && <p className={estilos.mutuado}>Recarregue os dados antes de tentar novamente.</p>}
      <Botao variante="primario" type="submit" disabled={ocupadoForm || !!falha}>
        {ocupadoForm ? 'Salvando…' : 'Salvar missão'}
      </Botao>
    </form>
  );
}
