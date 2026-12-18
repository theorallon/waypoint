# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 17/12/2026  
**Estado:** Fases 1–4 aprovadas pelo proprietário; Fase 5 implementada e verificada automaticamente, aguardando teste do proprietário. Missões, locais e categorias reais armazenados localmente; sem integrações externas.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 5 (implementação entregue, aguardando validação). Spike 1 validado parcialmente; PWA offline pendente.

## Entregue até agora

- Conceito, requisitos, arquitetura, modelo de dados proposto, regras de negócio e identidade visual.
- Especificação dos controles, segurança/sync e mapas offline.
- Roadmap, QA, registro de decisões, instruções Claude/Copilot e prompts de início/retomada.

## Entregue na fundação (17/12/2026)

- `package.json` e lockfile; TypeScript estrito, ESLint, Prettier, Vitest e build do Vite.
- `src/app` (tela base e teste) e `src/estilos` (tokens do DESIGN_SYSTEM).
- `docs/FASE0_SPIKES.md` (plano de provas e riscos).

## Fase 2 — primeira fatia (17/12/2026)

- `src/componentes/Botao`: variantes primário, secundário e discreto; foco, hover, pressionado, seleção (`aria-pressed` e ✓) e desabilitado; alvo mínimo de 44 px; `ref` e `data-navegavel`.
- `src/componentes/Painel`: região nomeada, recolhível opcional, `data-grupo-navegacao`.
- Tela base virou demonstração dos componentes, identificada como tal. Sem dependências novas.
- Os atributos `data-*` só preparam o controle: não há leitura de gamepad nem navegação pelo direcional.

## Fase 2 — parte 2 (17/12/2026)

- Parte 1 aprovada pelo proprietário (8 testes, tipagem, lint, formatação e build no Windows 11).
- Novos: `CampoTexto`, `Selecao` e a estrutura interna `Campo` (rótulo, ajuda, erro, obrigatório), com testes.
- `ref`, `name`, `onChange` e `onBlur` são repassados, compatíveis com o `register` do React Hook Form (não instalado).
- `data-navegavel` e `data-teclado-virtual` preparam controle e teclado virtual, ainda inexistentes.
- Token `--borda-campo` (mistura de `--borda` e `--texto-secundario`) para contraste das bordas.
- Alterados: `src/app/`, `src/estilos/tokens.css`, `.gitignore` (`*.tsbuildinfo`). Removida a pasta vazia `src/componentes/{Botao,Painel}`.

## Fase 2 — conclusão da implementação (17/12/2026)

- Partes 1 e 2 aprovadas pelo proprietário.
- Componentes: `Modal`, `Status`, `Icone`, `ListaDetalhe`; tokens semânticos e estilos globais.
- React Router (`BrowserRouter`) com Mapa, Missões, Calendário, Locais e Ajustes; dependências `react-router` e `lucide-react`.
- Telas em `src/funcionalidades/`, com dados fictícios em `demonstracao.ts`. Mapa ilustrativo, sem cartografia.
- A demonstração de componentes da tela base foi substituída pelas telas; `CampoTexto` e `Selecao` seguem com testes, ainda sem uso em tela.

## Fase 3 — núcleo local (17/12/2026)

- Dependências Zod 4.6.7 e Zustand 5.1.0, lockfile atualizado; sem novas contas, serviços ou custos.
- `src/nucleo/dados/contratos.ts`: esquema 1 estrito para entidades do modelo lógico, IDs UUID e ID determinístico de ocorrência, datas/instantes, coordenadas, vínculos, histórico, lixeira, configurações e controles. Validação referencial; snapshots históricos independentes.
- `envelope.ts` e `repositorio.ts`: uma chave JSON por namespace; domínio e fila de operações gravados juntos. Operações têm ID próprio, base local e alterações por registro com valor anterior/posterior. A revisão e o ID de versão previnem escrita baseada em estado anterior. Erros de quota, leitura, versão e corrupção preservam os bytes anteriores; nenhuma substituição destrutiva. Não há envio/ACK remoto.
- Coordenação por Web Locks; o repositório rejeita escrita se não tiver coordenação, em vez de assumir que read-modify-write em LocalStorage é transacional entre abas. Observer de storage para recarregar outra aba. Validação real em navegadores alvo ainda necessária.
- `src/estado/dadosLocais.ts`: store Zustand com leitura, mutação, erro e snapshot; somente reflete escrita confirmada. Estado de interação não é persistido.
- `Ajustes > Demonstração de persistência local`: cria dados fictícios no namespace exclusivo `demonstracao-fase3`, mostra contagem de missões e operações, permite recarga. Nada é sincronizado. As telas de missões e mapa continuam demonstrativas e não leem este namespace.
- Status de erro implementado; restauração de foco no mapa e proteção do modal contra evento de fechamento antigo.
- Verificações: tipagem, lint, formatação, **41 testes em 11 arquivos** e build passaram. Testes incluem LocalStorage simulado e LocalStorage do jsdom, recarga de instância, quota, corrupção, versão futura, referência inválida, namespace, concorrência com lock simulado, estado e UI de demonstração. O Chromium local não estava disponível na revisão anterior; não foi realizado QA físico nesta entrega.

## Fase 4 — missões (17/12/2026)

- Proprietário informou que a Fase 3 funcionou no seu computador e autorizou a Fase 4. Não foi informado o resultado individual de cada teste em múltiplas abas.
- Dependências: React Hook Form 7.93.0, date-fns 4.4.0, somente bibliotecas locais (sem serviços).
- `src/estado/DadosAplicacao.tsx`: store compartilhado real, namespace local separado da demo, observer storage, relógio local (atualização periódica/foco/visibilidade) e reconciliação de vencimentos. Erros de persistência aparecem na interface sem indicar sucesso falso.
- `src/funcionalidades/missoes/regras.ts`: validação de entrada, categoria obrigatória, categorias iniciais persistidas na primeira gravação, vínculos existentes opcionais, edição por revisão, conclusão e reabertura, checklist com IDs estáveis, prioridade, datas e atraso, histórico e lixeira/restauração de missão.
- `FormularioMissao`, `DetalhesMissao`, `PainelMissoes`, `HistoricoLixeira`: formulários, filtros, detalhes, checklist editável, ações de concluir, reabrir, editar, excluir com confirmação e restaurar. Foco e proteção contra fechamento durante gravação. Dados fictícios da Fase 2 não aparecem nessas telas.
- Mapa ilustra a cartografia, mas lista as missões pendentes reais; painel e lista geral usam o mesmo estado. Locais sem cadastro até Fase 5. Calendário inicial do mês atual usa as missões reais com início/prazo no dia; navegação mensal, intervalos e recorrências ainda não implementados.
- Histórico registra conclusão, não realização e reabertura com snapshot; lixeira restaura até 30 dias. Purge físico do histórico/lixeira permanece na Fase 11.
- Verificações: `npm run verificar` aprovado (58 testes em 12 arquivos, tipagem/lint/format/build). Testes unitários e integração jsdom cobrem validação, CRUD, retenção lógica de restauração, conflito de revisão, prazo, checklist, filtros, erro de quota, persistência, mapa/calendário e lixeira.
- Não houve QA visual em Chromium real nesta sessão (executável local indisponível); controle e celular físico não testados. ZIP será conferido por reinstalação limpa e testes.

## Fase 5 — locais e categorias (17/12/2026)

- Proprietário confirmou sucesso da Fase 4. Fase 5 implementada sobre seu pacote aprovado, sem migração de esquema, dependências adicionais, integração externa ou custos. A origem do LocalStorage permanece idêntica.
- `src/funcionalidades/locais/`: CRUD de locais fixos/temporários, validação de coordenadas (decimal ponto ou vírgula), link HTTPS Google Maps opcional (sem resolução), categorias de missão/local separadas, personalização de nome/ícone/cor, herança de estilo, filtros, arquivamento/reativação de categorias e locais, exclusão e restauração em lixeira de 30 dias. Ícones Lucide de catálogo com visualização e cor hexadecimal.
- Casa é uma referência exclusiva a local fixo ativo, substituível/removível; mudar a referência não desloca nem apaga o endereço antigo. Local temporário arquivado manualmente; política automática ainda não definida. Local arquivado com missões específicas pendentes exige reatribuição para outro local ativo, categoria ativa ou sem localização, em uma operação atômica; histórico e missões encerradas/concluídas preservados.
- Missões podem ser atribuídas a uma categoria ainda sem locais cadastrados. Ao selecionar local, a lista contextual reúne missões específicas e da categoria na mesma projeção, com checklist e status únicos; criação contextual preseleciona o vínculo. Categorias arquivadas não são oferecidas para novos vínculos; referências antigas permanecem válidas. Exclusão bloqueada se houver referências atuais/restauráveis ou se for Casa. Lixeira preserva IDs.
- Mapas geográficos, GPS, captura de localização atual, interpretação de links e POIs não implementados, sem dados de localização de terceiros coletados. Sem favoritos ou mídia. Arquivamento manual de temporários e retenção física ficam sujeitos a revisão/purge na fase de gestão de dados.
- Verificação: `npm run verificar` passou com 69 testes em 13 arquivos, incluindo testes de domínio e integração com jsdom. Build passou; aviso de chunk principal acima de 500 kB, otimização futura. QA visual real não executado: lançador Chromium estava presente, binário ausente.

## Ainda não executado

- QA manual no navegador real de cada fluxo desta entrega, teclado/toque e Web Locks em todos os dispositivos; reabertura offline completa depende da Fase 11.
- GPS, cartografia real, POIs, interpretação de links e posição atual, recorrências e calendário mensal completo, controle/remapeamento, Firebase Auth/RTDB/Hosting e sync, segurança de sessão, backups manuais e purge físico em 90/30 dias.
- Sem integração externa, nenhuma publicação. Não usar dados importantes antes de avaliar o risco de armazenamento apenas local.

## Próxima entrega exata

1. Proprietário: `npm.cmd ci`, `npm.cmd run verificar`, `npm.cmd run dev`; executar o roteiro de locais e categorias no README. Validar dados anteriores, Casa, dois mercados com checklist único, arquivamento e lixeira. Se aprovado, registrar checkpoint Git local.
2. Fase 6 — recorrências e calendário: fechar as regras complementares e implementar diária/semanal com dias específicos, repetição por período e missão única em intervalo, ocorrências independentes, perda configurável, calendário mensal navegável, criação por data. Não antecipar mapa ou Firebase.

## Checklist de fases

- [ ] Fase 0 — preparação e redução de riscos
- [x] Fase 1 — fundação
- [x] Fase 2 — identidade visual e navegação (aceita para avançar; testes físicos pendentes)
- [x] Fase 3 — núcleo de dados local (aprovada pelo proprietário)
- [x] Fase 4 — missões (aprovada pelo proprietário)
- [ ] Fase 5 — locais e categorias (implementada; aguarda validação do proprietário)
- [ ] Fase 6 — recorrências e calendário
- [ ] Fase 7 — mapa e GPS
- [ ] Fase 8 — rotas e mapas offline
- [ ] Fase 9 — controles
- [ ] Fase 10 — Firebase e sync
- [ ] Fase 11 — PWA e gestão de dados
- [ ] Fase 12 — QA final e implantação

## Registro de sessões (atualizar sempre; manter curto)

| Data / fase | Entrega e arquivos relevantes | Verificações reais | Bloqueios / próximo passo |
|---|---|---|---|
| 17/12/2026 / preparação | Pacote de documentação Markdown e prompts; sem código da aplicação | Revisão estrutural da documentação e do ZIP | Abrir VS Code e iniciar a Fase 0/1. |
| 17/12/2026 / Fase 0-1 | Base do projeto, plano de spikes, README | `npm run verificar` ok (1 teste); preview em Chromium headless 320 e 1366 px sem erros | Validar no computador do proprietário. |
| 17/12/2026 / Fase 2 (parte 1) | `Botao`, `Painel`, demonstração e testes | `verificar` ok (8 testes); Chromium headless 320/390/768/1366 px | Revisão do proprietário. |
| 17/12/2026 / Fase 2 (parte 2) | `CampoTexto`, `Selecao`, testes, demonstração | `verificar` ok (15 testes); Chromium headless 320/390/768/1366 px | Revisão do proprietário. |
| 17/12/2026 / Fase 2 (conclusão) | Modal, status, ícones, rotas e telas | `verificar` ok (19 testes); Chromium headless 320/390/768/1366 px | Revisão do proprietário. |
| 17/12/2026 / Fase 3 | Contratos, envelope, repositório, Zustand, demonstração de persistência e ajustes de foco/status | `npm run verificar` ok (41 testes/11 arquivos); build ok | QA real de duas abas, Windows e mobile ainda pendente. |
| 17/12/2026 / Fase 4 | Missões, checklist, histórico/lixeira, projeções mapa/calendário e estado real | `verificar` ok (58 testes/12 arquivos), build ok | Validação manual no Windows; Fase 5 após aprovação. |
| 17/12/2026 / Fase 5 | Locais, categorias, Casa, vínculos contextuais, arquivamento, lixeira | `verificar` ok (69 testes/13 arquivos); build ok com aviso de bundle | QA do proprietário e Fase 6 após aprovação. |

### Handoff da última sessão

- Última tarefa: Fase 5. Envelope versão 1 e namespace `local` preservados. A demonstração permanece isolada.
- Arquivos principais: `src/funcionalidades/locais/`, `src/funcionalidades/missoes/`, `src/funcionalidades/Telas.tsx`, `src/componentes/Icone/IconeCatalogo.tsx`, `src/nucleo/dados/catalogoIcones.ts`, `src/nucleo/dados/repositorio.ts`.
- Verificação: 69 testes e build aprovados no Linux; QA visual real indisponível. Não equivale a PWA instalada/reaberta offline.
- Próxima ação: QA do proprietário e Fase 6 conforme ROADMAP.md. Preservar armazenamento existente e não antecipar integrações.
