import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { Aplicativo } from './Aplicativo';
import { criarRepositorio } from '../nucleo/dados/repositorio';
import { armazenamentoFalso, travaFalsa } from '../nucleo/dados/exemplo.test-utils';
import {
  categoriasIniciais,
  entradaPara,
  contextoAtual,
  salvarMissao,
  dataLocal,
} from '../funcionalidades/missoes/regras';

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
    namespace: 'aplicativo-teste',
    obterArmazenamento: () => armazenamento,
    comExclusaoMutua: travaFalsa(),
  });
  const abrir = (rota = '/') =>
    render(
      <MemoryRouter initialEntries={[rota]}>
        <Aplicativo repositorio={repositorio} />
      </MemoryRouter>,
    );
  async function semear(titulo = 'Tarefa fictícia', vencida = false) {
    const ctx = contextoAtual();
    if (vencida) ctx.agora = new Date(2025, 0, 1, 12);
    const r = await repositorio.alterar(undefined, (d) => {
      salvarMissao(
        d,
        {
          ...entradaPara(),
          titulo,
          categoriaId: categoriasIniciais(ctx.agora.toISOString())[0]!.id,
          dataPrazo: vencida ? dataLocal(ctx.agora) : '',
          politicaAtraso: vencida ? 'encerrarNaoRealizada' : 'manterPendente',
        },
        ctx,
      );
    });
    if (!r.ok) throw Error(r.codigo);
  }
  return { armazenamento, repositorio, abrir, semear };
}
const clicar = (papel: 'link' | 'button', nome: string | RegExp) =>
  fireEvent.click(screen.getByRole(papel, { name: nome }));
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent;
const dialogo = () => within(screen.getByRole('dialog'));
const preencher = (nome: string, valor: string) =>
  fireEvent.change(dialogo().getByLabelText(nome), { target: { value: valor } });
async function criarPelaTela(nome: string, itens: string[] = []) {
  clicar('button', 'Nova missão');
  preencher('Título', nome);
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[0]!.id);
  for (const [i, item] of itens.entries()) {
    fireEvent.click(dialogo().getByRole('button', { name: 'Adicionar item' }));
    preencher(`Item ${i + 1}`, item);
  }
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

test('navega pelas cinco telas e marca a aba atual', () => {
  ambiente().abrir();
  expect(titulo()).toContain('Mapa');
  for (const aba of ['Missões', 'Calendário', 'Locais', 'Ajustes', 'Mapa'] as const) {
    clicar('link', aba);
    expect(titulo()).toContain(aba);
    expect(screen.getByRole('link', { name: aba }).getAttribute('aria-current')).toBe('page');
  }
});
test('rota desconhecida volta ao mapa, sem dados fictícios', () => {
  ambiente().abrir('/nao-existe');
  expect(titulo()).toContain('Mapa');
  expect(screen.getByText('Nenhuma missão pendente.')).toBeDefined();
});
test('mapa abre e fecha detalhes com restauração de foco; zoom indisponível', async () => {
  const a = ambiente();
  await a.semear();
  a.abrir();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: /Aproximar/ }).disabled).toBe(true);
  const origem = screen.getByRole('button', { name: /Tarefa fictícia/ });
  origem.focus();
  fireEvent.click(origem);
  expect(screen.getByRole('region', { name: 'Tarefa fictícia' })).toBeDefined();
  clicar('button', 'Fechar detalhes');
  expect(screen.queryByRole('region', { name: 'Tarefa fictícia' })).toBeNull();
  expect(document.activeElement).toBe(origem);
});
test('validação exige título e categoria antes de qualquer escrita', async () => {
  const a = ambiente();
  a.abrir('/missoes');
  clicar('button', 'Nova missão');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await screen.findByText(/Informe o título/);
  expect(screen.getByText(/Escolha uma categoria\./)).toBeDefined();
  expect(a.armazenamento.getItem(a.repositorio.chave)).toBeNull();
});
test('cadastra checklist, conclui automaticamente e reabre ao desmarcar; mapa consulta os mesmos registros', async () => {
  const a = ambiente();
  const r = a.abrir('/missoes');
  await criarPelaTela('Comprar material fictício', ['Caderno', 'Caneta']);
  const detalhe = () => within(screen.getByRole('region', { name: 'Comprar material fictício' }));
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Caderno' }));
  await waitFor(() => expect(detalhe().getByText('1/2')).toBeDefined());
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Caneta' }));
  await waitFor(() => expect(detalhe().getByText('Concluída')).toBeDefined());
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Caderno' }));
  await waitFor(() => expect(detalhe().getByText('Pendente')).toBeDefined());
  clicar('link', 'Mapa');
  expect(screen.getByRole('button', { name: /Comprar material fictício/ })).toBeDefined();
  r.unmount();
  a.abrir('/missoes');
  clicar('button', /Comprar material fictício/);
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Caneta' }).checked).toBe(true);
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Caderno' }).checked).toBe(
    false,
  );
});
test('editar checklist preserva item marcado e reabre concluída ao adicionar item pendente', async () => {
  const a = ambiente();
  a.abrir('/missoes');
  await criarPelaTela('Teste de edição', ['Primeiro']);
  const detalhe = () => within(screen.getByRole('region', { name: 'Teste de edição' }));
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Primeiro' }));
  await waitFor(() => expect(detalhe().getByText('Concluída')).toBeDefined());
  fireEvent.click(detalhe().getByRole('button', { name: 'Editar' }));
  fireEvent.click(dialogo().getByRole('button', { name: 'Adicionar item' }));
  preencher('Item 2', 'Segundo');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(detalhe().getByText('Pendente')).toBeDefined();
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Primeiro' }).checked).toBe(
    true,
  );
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Segundo' }).checked).toBe(
    false,
  );
});
test('missão sem checklist: concluir, filtrar, excluir com confirmação, restaurar na lixeira', async () => {
  const a = ambiente();
  a.abrir('/missoes');
  await criarPelaTela('Tarefa sem checklist');
  const detalhe = () => within(screen.getByRole('region', { name: 'Tarefa sem checklist' }));
  fireEvent.click(detalhe().getByRole('button', { name: 'Concluir missão' }));
  await waitFor(() => expect(detalhe().getByText('Concluída')).toBeDefined());
  clicar('button', 'Concluídas');
  clicar('button', /Tarefa sem checklist/);
  fireEvent.click(detalhe().getByRole('button', { name: 'Excluir' }));
  fireEvent.click(dialogo().getByRole('button', { name: 'Mover para lixeira' }));
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Tarefa sem checklist/ })).toBeNull(),
  );
  clicar('link', 'Ajustes');
  clicar('button', 'Expandir Lixeira de missões');
  clicar('button', 'Restaurar Tarefa sem checklist');
  await screen.findByText('Missão restaurada.');
  clicar('link', 'Missões');
  clicar('button', 'Concluídas');
  expect(screen.getByRole('button', { name: /Tarefa sem checklist/ })).toBeDefined();
});
test('ao abrir, missão vencida é reconciliada e não aparece como concluída', async () => {
  const a = ambiente();
  await a.semear('Vencida', true);
  a.abrir('/missoes');
  await waitFor(() => {
    const r = a.repositorio.carregar();
    expect(
      r.ok && Object.values(r.valor.dados.historico).some((h) => h.tipo === 'naoRealizada'),
    ).toBe(true);
  });
  clicar('button', 'Encerradas');
  clicar('button', /Vencida/);
  expect(
    within(screen.getByRole('region', { name: 'Vencida' })).getByText('Não realizada'),
  ).toBeDefined();
});
test('falha de gravação não informa conclusão e preserva estado anterior', async () => {
  const a = ambiente();
  await a.semear();
  a.abrir('/missoes');
  clicar('button', /Tarefa fictícia/);
  a.armazenamento.bloquearEscrita();
  clicar('button', 'Concluir missão');
  await waitFor(() =>
    expect(screen.getAllByText(/Não há espaço suficiente/).length).toBeGreaterThan(0),
  );
  expect(
    within(screen.getByRole('region', { name: 'Tarefa fictícia' })).getByText('Pendente'),
  ).toBeDefined();
});

test('cria a partir do mapa, atalho Hoje e calendário projetam a mesma missão', async () => {
  const a = ambiente();
  a.abrir();
  clicar('button', 'Nova missão');
  preencher('Título', 'Prazo fictício');
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[0]!.id);
  fireEvent.click(dialogo().getByRole('button', { name: 'Hoje' }));
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const dados = a.repositorio.carregar();
  expect(dados.ok && Object.values(dados.valor.dados.missoes)[0]?.dataPrazo).toBe(dataLocal());
  clicar('link', 'Calendário');
  expect(screen.getByText(/Prazo fictício — Pendente/)).toBeDefined();
});

test('locais compartilham missão e checklist por categoria, com persistência real', async () => {
  const a = ambiente();
  a.abrir('/locais');
  for (const nome of ['Mercado A', 'Mercado B']) {
    clicar('button', 'Novo local');
    preencher('Nome do local', nome);
    preencher('Categoria de local', 'b0000000-0000-4000-8000-000000000003');
    preencher('Latitude', '0');
    preencher('Longitude', '0');
    fireEvent.click(dialogo().getByRole('button', { name: 'Salvar local' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
  clicar('button', 'Nova missão da categoria');
  preencher('Título', 'Lista compartilhada');
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[1]!.id);
  fireEvent.click(dialogo().getByRole('button', { name: 'Adicionar item' }));
  preencher('Item 1', 'Pão');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  clicar('button', /Mercado A Fixo/);
  clicar('button', /Lista compartilhada/);
  const detalhe = () => within(screen.getByRole('region', { name: 'Lista compartilhada' }));
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Pão' }));
  await waitFor(() => expect(detalhe().getByText('Concluída')).toBeDefined());
  clicar('button', /Mercado B Fixo/);
  clicar('button', /Lista compartilhada/);
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Pão' }).checked).toBe(true);
  const r = a.repositorio.carregar();
  expect(r.ok && Object.keys(r.valor.dados.missoes).length).toBe(1);
});

test('cria categoria personalizada, exclui e restaura em Ajustes', async () => {
  const a = ambiente();
  a.abrir('/locais');
  clicar('button', 'Categorias');
  clicar('button', 'Categorias de local');
  clicar('button', 'Nova categoria');
  preencher('Nome da categoria', 'Biblioteca');
  fireEvent.click(dialogo().getByRole('button', { name: 'Ícone: Estudo' }));
  preencher('Cor hexadecimal', '#ABCDEF');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar categoria' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  clicar('button', 'Excluir categoria');
  fireEvent.click(dialogo().getByRole('button', { name: 'Mover para lixeira' }));
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Biblioteca Ativa/ })).toBeNull(),
  );
  clicar('link', 'Ajustes');
  clicar('button', 'Expandir Lixeira de locais e categorias');
  clicar('button', 'Restaurar Biblioteca');
  await screen.findByText('Registro restaurado.');
  const r = a.repositorio.carregar();
  expect(
    r.ok &&
      Object.values(r.valor.dados.categoriasLocais).some(
        (c) => c.nome === 'Biblioteca' && c.icone === 'book-open' && c.cor === '#ABCDEF',
      ),
  ).toBe(true);
});

test('arquiva a Casa com missão pendente somente após indicar novo destino', async () => {
  const a = ambiente();
  a.abrir('/locais');
  clicar('button', 'Novo local');
  preencher('Nome do local', 'Residência fictícia');
  preencher('Categoria de local', 'b0000000-0000-4000-8000-000000000001');
  preencher('Latitude', '0');
  preencher('Longitude', '0');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar local' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  clicar('button', 'Definir como Casa');
  fireEvent.click(dialogo().getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await criarPelaTela('Tarefa da casa');
  clicar('button', 'Arquivar local');
  expect(
    dialogo().getByRole<HTMLButtonElement>('button', { name: 'Confirmar arquivamento' }).disabled,
  ).toBe(true);
  fireEvent.change(dialogo().getByLabelText(/Destino de 1 missão/), {
    target: { value: 'nenhum' },
  });
  fireEvent.click(dialogo().getByRole('button', { name: 'Confirmar arquivamento' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const r = a.repositorio.carregar();
  expect(r.ok && r.valor.dados.configuracoes.casaId).toBeUndefined();
  expect(r.ok && Object.values(r.valor.dados.locais)[0]?.arquivadoEm).toBeTruthy();
  expect(r.ok && Object.values(r.valor.dados.missoes)[0]?.vinculo).toEqual({ tipo: 'nenhum' });
  expect(screen.getByRole('button', { name: /Residência fictícia/ })).toBeDefined();
});

test('cria série de 10 dias e conclui somente a ocorrência de hoje no calendário', async () => {
  const a = ambiente();
  a.abrir('/missoes');
  clicar('button', 'Nova missão');
  preencher('Título', 'Rotina de teste');
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[0]!.id);
  preencher('Repetição', 'diaria');
  fireEvent.click(dialogo().getByRole('button', { name: '10 dias' }));
  fireEvent.click(dialogo().getByRole('button', { name: 'Adicionar item' }));
  preencher('Item 1', 'Revisar');
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  clicar('link', 'Calendário');
  clicar('button', /Rotina de teste — Pendente/);
  const detalhe = () => within(screen.getByRole('region', { name: 'Rotina de teste' }));
  fireEvent.click(detalhe().getByRole('checkbox', { name: 'Revisar' }));
  await waitFor(() => expect(detalhe().getByText('Concluída')).toBeDefined());
  clicar('link', 'Missões');
  clicar('button', 'Próximas');
  clicar('button', /Rotina de teste Agendada/);
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Revisar' }).checked).toBe(
    false,
  );
  expect(detalhe().getByRole<HTMLInputElement>('checkbox', { name: 'Revisar' }).disabled).toBe(
    true,
  );
  expect(a.repositorio.carregar().ok).toBe(true);
});
test('calendário navega mês e cria missão com data selecionada, sem forçar GPS', async () => {
  const a = ambiente();
  a.abrir('/calendario');
  clicar('button', 'Próximo mês');
  const primeiro = screen.getByRole('button', { name: /^1 de .+ de \d{4}/ });
  fireEvent.click(primeiro);
  clicar('button', 'Nova missão neste dia');
  const inicio = dialogo().getByLabelText<HTMLInputElement>('Data de início').value;
  expect(inicio.endsWith('-01')).toBe(true);
  preencher('Título', 'Tarefa futura');
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[0]!.id);
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('button', { name: /Tarefa futura — Agendada/ })).toBeDefined();
  clicar('button', 'Mês anterior');
  expect(screen.queryByRole('button', { name: /Tarefa futura — Agendada/ })).toBeNull();
  clicar('button', 'Próximo mês');
  expect(screen.getByRole('button', { name: /Tarefa futura — Agendada/ })).toBeDefined();
});

test('cadastro de local interpreta link sem gravar antes da confirmação', async () => {
  const a = ambiente();
  a.abrir('/locais');
  clicar('button', 'Novo local');
  preencher('Nome do local', 'Local pelo link');
  preencher('Categoria de local', 'b0000000-0000-4000-8000-000000000003');
  preencher('Link do Google Maps (opcional)', 'https://www.google.com/maps/@0.1,0.2,15z');
  fireEvent.click(dialogo().getByRole('button', { name: 'Extrair coordenadas do link' }));
  expect(dialogo().getByLabelText<HTMLInputElement>('Latitude').value).toBe('0.1');
  expect(dialogo().getByLabelText<HTMLInputElement>('Longitude').value).toBe('0.2');
  expect(a.armazenamento.getItem(a.repositorio.chave)).toBeNull();
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar local' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const r = a.repositorio.carregar();
  expect(r.ok && Object.values(r.valor.dados.locais)[0]?.coordenadas).toEqual({
    latitude: 0.1,
    longitude: 0.2,
  });
});
test('missão com novo ponto cria local temporário e vínculo na mesma gravação', async () => {
  const a = ambiente();
  a.abrir('/missoes');
  clicar('button', 'Nova missão');
  preencher('Título', 'Tarefa com ponto');
  preencher('Categoria da missão', categoriasIniciais(new Date().toISOString())[0]!.id);
  preencher('Localização', 'novoPonto');
  preencher('Categoria do ponto', 'b0000000-0000-4000-8000-000000000003');
  preencher('Link do Google Maps (opcional)', 'https://maps.google.com/?q=0.1,0.2');
  fireEvent.click(dialogo().getByRole('button', { name: 'Extrair coordenadas do link' }));
  expect(a.armazenamento.getItem(a.repositorio.chave)).toBeNull();
  fireEvent.click(dialogo().getByRole('button', { name: 'Salvar missão' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  const r = a.repositorio.carregar();
  if (!r.ok) throw Error('Falha ao ler dados');
  const l = Object.values(r.valor.dados.locais)[0]!;
  expect(l.tipo).toBe('temporario');
  expect(l.coordenadas).toEqual({ latitude: 0.1, longitude: 0.2 });
  expect(Object.values(r.valor.dados.missoes)[0]?.vinculo).toEqual({
    tipo: 'local',
    localId: l.id,
  });
  clicar('link', 'Mapa');
  clicar('button', 'Filtros e locais');
  fireEvent.change(screen.getByLabelText('Ir para local'), { target: { value: l.id } });
  expect(screen.getByRole('region', { name: 'Missões neste local' })).toBeDefined();
  expect(screen.getByRole('button', { name: /Tarefa com ponto/ })).toBeDefined();
});
