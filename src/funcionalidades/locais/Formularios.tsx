import { useState } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { Botao } from '../../componentes/Botao/Botao';
import { Campo } from '../../componentes/Campo/Campo';
import { CampoTexto } from '../../componentes/CampoTexto/CampoTexto';
import { Selecao } from '../../componentes/Selecao/Selecao';
import { useDadosAplicacao } from '../../estado/DadosAplicacao';
import type { Dados, Local } from '../../nucleo/dados/contratos';
import { contextoAtual } from '../missoes/regras';
import {
  categoriasDe,
  entradaLocal,
  esquemaEntradaCategoria,
  esquemaEntradaLocal,
  nomeCategoriaEmUso,
  salvarCategoria,
  salvarLocal,
  type EntradaCategoria,
  type EntradaLocal,
  type Categoria,
  type ColecaoCategoria,
} from './regras';
import { Personalizacao } from './Personalizacao';
import estilos from './Locais.module.css';
import { CapturaCoordenadas } from '../mapa/CapturaCoordenadas';
import { textoCoordenada, type Ponto } from '../mapa/coordenadas';

export function FormularioCategoria({
  dados,
  colecao,
  anterior,
  aoSalvar,
}: {
  dados: Dados;
  colecao: ColecaoCategoria;
  anterior?: Categoria;
  aoSalvar: (id: string) => void;
}) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const [mensagem, setMensagem] = useState('');
  const {
    register,
    control,
    setValue,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EntradaCategoria>({
    defaultValues: anterior
      ? { nome: anterior.nome, icone: anterior.icone, cor: anterior.cor }
      : { nome: '', icone: 'map-pin', cor: '#FF83CF' },
  });
  const [icone, cor] = useWatch({ control, name: ['icone', 'cor'] });
  const bloqueado = ocupado || isSubmitting || !!falha;
  const enviar = handleSubmit(async (v) => {
    clearErrors();
    setMensagem('');
    const r = esquemaEntradaCategoria.safeParse(v);
    if (!r.success) {
      r.error.issues.forEach((e, i) =>
        setError(
          e.path.join('.') as FieldPath<EntradaCategoria>,
          { message: e.message },
          { shouldFocus: i === 0 },
        ),
      );
      return;
    }
    if (nomeCategoriaEmUso(dados, colecao, r.data.nome, anterior?.id)) {
      setError(
        'nome',
        { message: 'Já existe uma categoria com esse nome.' },
        { shouldFocus: true },
      );
      return;
    }
    let id = '';
    const resultado = await alterar((d) => {
      id = salvarCategoria(d, colecao, r.data, contextoAtual(), anterior);
    });
    if (resultado.ok) aoSalvar(id);
    else setMensagem(resultado.mensagem);
  });
  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <CampoTexto
        rotulo="Nome da categoria"
        required
        {...register('nome')}
        maxLength={80}
        erro={errors.nome?.message}
        disabled={bloqueado}
      />
      <Personalizacao
        icone={icone}
        cor={cor}
        aoIcone={(v) => setValue('icone', v, { shouldDirty: true })}
        aoCor={(v) => setValue('cor', v, { shouldDirty: true })}
        erroIcone={errors.icone?.message}
        erroCor={errors.cor?.message}
        disabled={bloqueado}
      />
      {mensagem && <p role="alert">{mensagem}</p>}
      <Botao variante="primario" type="submit" disabled={bloqueado}>
        {ocupado ? 'Salvando…' : 'Salvar categoria'}
      </Botao>
    </form>
  );
}

export function FormularioLocal({
  dados,
  anterior,
  pontoInicial,
  aoSalvar,
}: {
  dados: Dados;
  anterior?: Local;
  pontoInicial?: Ponto;
  aoSalvar: (id: string) => void;
}) {
  const { alterar, ocupado, falha } = useDadosAplicacao();
  const [mensagem, setMensagem] = useState('');
  const {
    register,
    control,
    setValue,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EntradaLocal>({
    defaultValues: {
      ...entradaLocal(anterior),
      ...(!anterior && pontoInicial
        ? {
            nome: pontoInicial.nome ?? '',
            latitude: textoCoordenada(pontoInicial.latitude),
            longitude: textoCoordenada(pontoInicial.longitude),
          }
        : {}),
    },
  });
  const [categoriaId, icone, cor, urlMaps] = useWatch({
    control,
    name: ['categoriaId', 'icone', 'cor', 'urlMaps'],
  });
  const categorias = categoriasDe(dados, 'categoriasLocais', new Date().toISOString()).filter(
    (c) => !c.arquivadoEm || c.id === anterior?.categoriaId,
  );
  const categoria = categorias.find((c) => c.id === categoriaId);
  const bloqueado = ocupado || isSubmitting || !!falha;
  const enviar = handleSubmit(async (v) => {
    clearErrors();
    setMensagem('');
    const r = esquemaEntradaLocal.safeParse(v);
    if (!r.success) {
      r.error.issues.forEach((e, i) =>
        setError(
          e.path.join('.') as FieldPath<EntradaLocal>,
          { message: e.message },
          { shouldFocus: i === 0 },
        ),
      );
      return;
    }
    if (anterior && dados.configuracoes.casaId === anterior.id && r.data.tipo !== 'fixo') {
      setError('tipo', { message: 'Remova a definição de Casa antes de mudar o tipo.' });
      return;
    }
    let id = '';
    const resultado = await alterar((d) => {
      id = salvarLocal(d, r.data, contextoAtual(), anterior);
    });
    if (resultado.ok) aoSalvar(id);
    else setMensagem(resultado.mensagem);
  });
  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <CampoTexto
        rotulo="Nome do local"
        required
        {...register('nome')}
        maxLength={100}
        erro={errors.nome?.message}
        disabled={bloqueado}
      />
      <div className={estilos.duas}>
        <Selecao
          rotulo="Tipo"
          opcoes={[
            { valor: 'fixo', rotulo: 'Fixo' },
            { valor: 'temporario', rotulo: 'Temporário' },
          ]}
          {...register('tipo')}
          erro={errors.tipo?.message}
          disabled={bloqueado}
        />
        <Selecao
          rotulo="Categoria de local"
          required
          textoVazio="Escolha uma categoria"
          opcoes={categorias.map((c) => ({
            valor: c.id,
            rotulo: c.nome + (c.arquivadoEm ? ' (arquivada)' : ''),
          }))}
          {...register('categoriaId')}
          erro={errors.categoriaId?.message}
          disabled={bloqueado}
        />
      </div>
      <div className={estilos.duas}>
        <CampoTexto
          rotulo="Latitude"
          required
          inputMode="decimal"
          placeholder="-27.0"
          {...register('latitude')}
          erro={errors.latitude?.message}
          disabled={bloqueado}
        />
        <CampoTexto
          rotulo="Longitude"
          required
          inputMode="decimal"
          placeholder="-49.0"
          {...register('longitude')}
          erro={errors.longitude?.message}
          disabled={bloqueado}
        />
      </div>
      <p className={estilos.info}>
        Informe as coordenadas ou escolha um ponto no mapa antes de abrir este cadastro.
      </p>
      <CampoTexto
        rotulo="Endereço (opcional)"
        {...register('endereco')}
        maxLength={300}
        erro={errors.endereco?.message}
        disabled={bloqueado}
      />
      <CampoTexto
        rotulo="Link do Google Maps (opcional)"
        type="url"
        {...register('urlMaps')}
        maxLength={2000}
        erro={errors.urlMaps?.message}
        disabled={bloqueado}
      />
      <CapturaCoordenadas
        link={urlMaps}
        disabled={bloqueado}
        aoCapturar={(p) => {
          setValue('latitude', textoCoordenada(p.latitude), { shouldDirty: true });
          setValue('longitude', textoCoordenada(p.longitude), { shouldDirty: true });
          clearErrors(['latitude', 'longitude']);
        }}
      />
      <Campo rotulo="Descrição" erro={errors.descricao?.message}>
        {(atributos) => (
          <textarea
            {...atributos}
            rows={2}
            maxLength={3000}
            data-teclado-virtual="text"
            {...register('descricao')}
            disabled={bloqueado}
          />
        )}
      </Campo>
      <Personalizacao
        icone={icone}
        cor={cor}
        herdado={categoria ?? { icone: 'map-pin', cor: '#CDBCE6' }}
        aoIcone={(v) => setValue('icone', v, { shouldDirty: true })}
        aoCor={(v) => setValue('cor', v, { shouldDirty: true })}
        erroIcone={errors.icone?.message}
        erroCor={errors.cor?.message}
        disabled={bloqueado}
      />
      {mensagem && <p role="alert">{mensagem}</p>}
      <Botao variante="primario" type="submit" disabled={bloqueado}>
        {ocupado ? 'Salvando…' : 'Salvar local'}
      </Botao>
    </form>
  );
}
