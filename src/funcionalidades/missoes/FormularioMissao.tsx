import { categoriasLocaisIniciais } from '../locais/categoriasIniciais';
import { useState } from 'react';
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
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
import { DIAS_SEMANA, deslocarDia, regraDaMissao } from '../recorrencias/regras';
import estilos from './Missoes.module.css';
import { CapturaCoordenadas } from '../mapa/CapturaCoordenadas';
import { textoCoordenada, type Ponto } from '../mapa/coordenadas';
import { categoriasDe, entradaLocal, salvarLocal, esquemaEntradaLocal } from '../locais/regras';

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
  diaInicial,
  pontoInicial,
  aoSalvar,
}: {
  dados: Dados;
  anterior?: Missao;
  vinculoInicial?: string;
  diaInicial?: string;
  pontoInicial?: Ponto;
  aoSalvar: (id: string, serie: boolean) => void;
}) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const [mensagem, setMensagem] = useState('');
  const [ponto, setPonto] = useState(() => ({
    ...entradaLocal(),
    tipo: 'temporario' as const,
    nome: pontoInicial?.nome ?? '',
    latitude: pontoInicial ? textoCoordenada(pontoInicial.latitude) : '',
    longitude: pontoInicial ? textoCoordenada(pontoInicial.longitude) : '',
  }));
  const [erroPonto, setErroPonto] = useState('');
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
      ...entradaPara(anterior, anterior ? regraDaMissao(dados, anterior) : undefined),
      ...(!anterior && diaInicial ? { dataInicio: diaInicial } : {}),
      ...(!anterior && vinculoInicial ? { vinculo: vinculoInicial } : {}),
      ...(!anterior && pontoInicial ? { vinculo: 'novoPonto' } : {}),
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });
  const agora = useAgora();
  const [modalidade, inicio, diasSemana, vinculo] = useWatch({
    control,
    name: ['modalidade', 'dataInicio', 'diasSemana', 'vinculo'],
  });
  const repetida = modalidade === 'diaria' || modalidade === 'semanal';
  const registroModalidade = register('modalidade');
  const categorias = categoriasDisponiveis(dados, new Date(agora).toISOString());
  const categoriaAnterior = anterior && dados.categoriasMissoes[anterior.categoriaId];
  if (categoriaAnterior?.arquivadoEm) categorias.push(categoriaAnterior);
  const ocupadoForm = ocupado || isSubmitting;
  const aoEnviar = handleSubmit(async (valores) => {
    clearErrors();
    setMensagem('');
    setErroPonto('');
    const novo = valores.vinculo === 'novoPonto';
    const validacaoPonto = novo
      ? esquemaEntradaLocal.safeParse({
          ...ponto,
          nome: ponto.nome.trim() || valores.titulo.trim().slice(0, 100),
        })
      : undefined;
    const r = esquemaEntrada.safeParse(novo ? { ...valores, vinculo: 'nenhum' } : valores);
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
    if (repetida && !anterior && r.data.dataInicio < deslocarDia(dataDeslocada(0), -90)) {
      setError(
        'dataInicio',
        { message: 'Uma nova série pode começar até 90 dias atrás.' },
        { shouldFocus: true },
      );
      return;
    }
    if (validacaoPonto && !validacaoPonto.success) {
      setErroPonto(validacaoPonto.error.issues[0]?.message ?? 'Revise o ponto.');
      return;
    }
    let id = '';
    const resultado = await alterar((estado) => {
      const ctx = contextoAtual();
      const local = validacaoPonto?.success
        ? salvarLocal(estado, validacaoPonto.data, ctx)
        : undefined;
      id = salvarMissao(
        estado,
        local ? { ...r.data, vinculo: 'local:' + local } : r.data,
        ctx,
        anterior,
      );
    });
    if (resultado.ok) aoSalvar(id, repetida);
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
        opcoes={[
          ...opcoesVinculo(dados, anterior),
          { valor: 'novoPonto', rotulo: 'Novo ponto (GPS, coordenadas ou link)' },
        ]}
        {...register('vinculo')}
        erro={errors.vinculo?.message}
        ajuda="Escolha um local específico ou uma categoria de locais. A missão será compartilhada entre os locais dessa categoria."
        disabled={ocupadoForm}
      />
      {vinculo === 'novoPonto' && (
        <fieldset className={estilos.checklistForm} disabled={ocupadoForm}>
          <legend>Local temporário da missão</legend>
          <p className={estilos.mutuado}>
            O local só será criado ao salvar a missão. Um único registro será usado por todas as
            suas ocorrências.
          </p>
          <CampoTexto
            rotulo="Nome do ponto (opcional)"
            value={ponto.nome}
            maxLength={100}
            onChange={(e) => setPonto((p) => ({ ...p, nome: e.target.value }))}
          />
          <Selecao
            rotulo="Categoria do ponto"
            required
            textoVazio="Escolha uma categoria"
            value={ponto.categoriaId}
            opcoes={categoriasDe(dados, 'categoriasLocais', new Date(agora).toISOString())
              .filter((c) => !c.arquivadoEm)
              .map((c) => ({ valor: c.id, rotulo: c.nome }))}
            onChange={(e) => setPonto((p) => ({ ...p, categoriaId: e.target.value }))}
          />
          <div className={estilos.duasColunas}>
            <CampoTexto
              rotulo="Latitude"
              required
              inputMode="decimal"
              value={ponto.latitude}
              onChange={(e) => setPonto((p) => ({ ...p, latitude: e.target.value }))}
            />
            <CampoTexto
              rotulo="Longitude"
              required
              inputMode="decimal"
              value={ponto.longitude}
              onChange={(e) => setPonto((p) => ({ ...p, longitude: e.target.value }))}
            />
          </div>
          <CampoTexto
            rotulo="Link do Google Maps (opcional)"
            type="url"
            value={ponto.urlMaps}
            onChange={(e) => setPonto((p) => ({ ...p, urlMaps: e.target.value }))}
            maxLength={2000}
          />
          <CapturaCoordenadas
            link={ponto.urlMaps}
            disabled={ocupadoForm}
            aoCapturar={(c) =>
              setPonto((p) => ({
                ...p,
                latitude: textoCoordenada(c.latitude),
                longitude: textoCoordenada(c.longitude),
              }))
            }
          />
          {erroPonto && <p role="alert">{erroPonto}</p>}
        </fieldset>
      )}
      <Selecao
        rotulo="Repetição"
        opcoes={[
          { valor: 'unica', rotulo: 'Uma vez', desabilitada: !!anterior?.recorrenciaId },
          {
            valor: 'periodo',
            rotulo: 'Uma missão durante um período',
            desabilitada: !!anterior?.recorrenciaId,
          },
          {
            valor: 'diaria',
            rotulo: 'Todos os dias',
            desabilitada: !!anterior && !anterior.recorrenciaId,
          },
          {
            valor: 'semanal',
            rotulo: 'Dias específicos da semana',
            desabilitada: !!anterior && !anterior.recorrenciaId,
          },
        ]}
        {...registroModalidade}
        onChange={(e) => {
          void registroModalidade.onChange(e);
          clearErrors(['dataInicio', 'dataPrazo', 'diasSemana']);
          if (e.target.value !== 'unica' && !inicio)
            setValue('dataInicio', diaInicial ?? dataDeslocada(0));
        }}
        disabled={ocupadoForm}
      />
      {repetida && (
        <p className={estilos.mutuado}>
          Cada dia programado terá seu próprio checklist e conclusão. Deixe o fim vazio para repetir
          sem data final.
        </p>
      )}
      {modalidade === 'periodo' && (
        <p className={estilos.mutuado}>
          Uma única missão e um único checklist para todo o período, inclusive as datas inicial e
          final.
        </p>
      )}
      {anterior?.recorrenciaId && (
        <p className={estilos.mutuado}>
          Editar a série preserva os checklists já gerados; os novos seguem o modelo atualizado.
          Mudanças na agenda entram em vigor a partir de amanhã.
        </p>
      )}
      <div className={estilos.duasColunas}>
        <CampoTexto
          rotulo="Data de início"
          type="date"
          required={modalidade !== 'unica'}
          {...register('dataInicio')}
          erro={errors.dataInicio?.message}
          disabled={ocupadoForm}
        />
        <CampoTexto
          rotulo={
            repetida ? 'Fim da repetição' : modalidade === 'periodo' ? 'Fim do período' : 'Prazo'
          }
          type="date"
          required={modalidade === 'periodo'}
          {...register('dataPrazo')}
          erro={errors.dataPrazo?.message}
          disabled={ocupadoForm}
        />
      </div>
      {modalidade === 'semanal' && (
        <fieldset className={estilos.checklistForm} disabled={ocupadoForm}>
          <legend>Dias da semana</legend>
          <div className={estilos.acoes}>
            {DIAS_SEMANA.map((s, i) => (
              <Botao
                key={s}
                selecionado={diasSemana.includes(i)}
                onClick={() => {
                  setValue(
                    'diasSemana',
                    diasSemana.includes(i) ? diasSemana.filter((d) => d !== i) : [...diasSemana, i],
                    { shouldDirty: true },
                  );
                  clearErrors('diasSemana');
                }}
              >
                {s}
              </Botao>
            ))}
          </div>
          {errors.diasSemana && <p role="alert">{errors.diasSemana.message}</p>}
        </fieldset>
      )}
      {modalidade === 'unica' ? (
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
      ) : (
        <div className={estilos.acoes} role="group" aria-label="Duração do período">
          {[7, 10, 30].map((n) => (
            <Botao
              key={n}
              variante="discreto"
              disabled={ocupadoForm}
              onClick={() => {
                const primeiro = inicio || dataDeslocada(0);
                setValue('dataInicio', primeiro, { shouldDirty: true });
                setValue('dataPrazo', deslocarDia(primeiro, n - 1), { shouldDirty: true });
                clearErrors(['dataInicio', 'dataPrazo']);
              }}
            >
              {n} dias
            </Botao>
          ))}
          {repetida && (
            <Botao
              variante="discreto"
              disabled={ocupadoForm}
              onClick={() => {
                setValue('dataPrazo', '', { shouldDirty: true });
                clearErrors('dataPrazo');
              }}
            >
              Sem fim
            </Botao>
          )}
        </div>
      )}
      {repetida ? (
        <Selecao
          rotulo="Se não realizar uma ocorrência"
          opcoes={[
            { valor: 'registrarESeguir', rotulo: 'Registrar não realizada e seguir' },
            { valor: 'manterPendente', rotulo: 'Manter ocorrência pendente (atrasada)' },
          ]}
          {...register('politicaOcorrenciaPerdida')}
          disabled={ocupadoForm}
        />
      ) : (
        <Selecao
          rotulo="Ao ultrapassar o prazo"
          opcoes={[
            { valor: 'manterPendente', rotulo: 'Manter pendente (atrasada)' },
            { valor: 'encerrarNaoRealizada', rotulo: 'Encerrar como não realizada' },
          ]}
          {...register('politicaAtraso')}
          disabled={ocupadoForm}
        />
      )}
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
