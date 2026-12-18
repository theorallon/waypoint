import { cleanup, render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { Aplicativo } from '../../app/Aplicativo';
import { criarRepositorio } from '../../nucleo/dados/repositorio';
import { armazenamentoFalso, travaFalsa } from '../../nucleo/dados/exemplo.test-utils';
import { categoriasIniciais, contextoAtual, entradaPara, salvarMissao } from '../missoes/regras';
import type { Marcador, PontoCartografico } from './seletores';

// O motor cartográfico completo é testado manualmente em WebGL; aqui testamos a integração
// das interações geográficas com os formulários e o repositório real, sem rede.
vi.mock('./MapaCartografico', () => ({
  default: ({
    locais,
    aoPonto,
    aoLocal,
  }: {
    locais: Marcador[];
    aoPonto: (p: PontoCartografico) => void;
    aoLocal: (id: string) => void;
  }) => (
    <>
      <button onClick={() => aoPonto({ latitude: 0.1, longitude: 0.2 })}>
        Selecionar ponto de teste
      </button>
      <button
        onClick={() =>
          aoPonto({
            latitude: 0.3,
            longitude: 0.4,
            nome: 'Mercado cartográfico',
            categoriaSugerida: 'Mercado',
          })
        }
      >
        Selecionar POI de teste
      </button>
      {locais.map((l) => (
        <button key={l.id} onClick={() => aoLocal(l.id)}>
          Marcador de teste: {l.nome}
        </button>
      ))}
    </>
  ),
}));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);
function ambiente() {
  const armazenamento = armazenamentoFalso();
  const repositorio = criarRepositorio({
    namespace: 'mapa-teste',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  return {
    repositorio,
    armazenamento,
    abrir: () =>
      render(
        <MemoryRouter>
          <Aplicativo repositorio={repositorio} />
        </MemoryRouter>,
      ),
  };
}
test('ponto selecionado inicia cadastro com coordenadas e cria marcador ativo', async () => {
  const a = ambiente();
  a.abrir();
  fireEvent.click(await screen.findByRole('button', { name: 'Selecionar ponto de teste' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cadastrar este local' }));
  const d = within(screen.getByRole('dialog'));
  expect(d.getByLabelText<HTMLInputElement>('Latitude').value).toBe('0.1');
  expect(d.getByLabelText<HTMLInputElement>('Longitude').value).toBe('0.2');
  fireEvent.change(d.getByLabelText('Nome do local'), { target: { value: 'Mercado fictício' } });
  fireEvent.change(d.getByLabelText('Categoria de local'), {
    target: { value: 'b0000000-0000-4000-8000-000000000003' },
  });
  fireEvent.click(d.getByRole('button', { name: 'Salvar local' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Marcador de teste: Mercado fictício' }));
  expect(screen.getByRole('region', { name: 'Missões neste local' })).toBeDefined();
});
test('POI reconhecido exibe somente missão vinculada à categoria sem criar cópias', async () => {
  const a = ambiente();
  const ctx = contextoAtual();
  const cat = categoriasIniciais(ctx.agora.toISOString())[0]!.id;
  const r = await a.repositorio.alterar(undefined, (d) => {
    salvarMissao(
      d,
      {
        ...entradaPara(),
        titulo: 'Compras compartilhadas',
        categoriaId: cat,
        vinculo: 'categoriaLocal:b0000000-0000-4000-8000-000000000003',
      },
      ctx,
    );
    salvarMissao(d, { ...entradaPara(), titulo: 'Outra tarefa', categoriaId: cat }, ctx);
  });
  expect(r.ok).toBe(true);
  a.abrir();
  fireEvent.click(await screen.findByRole('button', { name: 'Selecionar POI de teste' }));
  expect(screen.getByRole('button', { name: /Compras compartilhadas/ })).toBeDefined();
  expect(screen.queryByRole('button', { name: /Outra tarefa/ })).toBeNull();
  const v = a.repositorio.carregar();
  expect(v.ok && Object.keys(v.valor.dados.missoes)).toHaveLength(2);
  expect(v.ok && Object.keys(v.valor.dados.locais)).toHaveLength(0);
});

test('sem conexão e sem região ativa, mapa alerta mas missões continuam acessíveis', async () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    const a = ambiente();
    a.abrir();
    await screen.findByText(/Sem internet. Selecione uma região baixada/);
    expect(screen.getByRole('button', { name: 'Nova missão' })).toBeDefined();
    expect(screen.queryByText('Selecionar ponto de teste')).toBeNull();
  } finally {
    online.mockRestore();
  }
});
