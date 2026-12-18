# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 17/12/2026  
**Estado:** Fase 2 aceita para avançar; núcleo local da Fase 3 implementado e aprovado nos testes executados, aguardando validação no computador do proprietário. Sem integrações externas ou funcionalidades finais de negócio.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 3 (implementação entregue; validação física pendente). Spike 1 parcialmente validado.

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

## Ainda não executado

- Testes no Windows/celular e navegador real das Web Locks, do evento storage entre abas e da acessibilidade visual.
- Reabertura do app com a rede desligada após fechar: exige app shell offline/Service Worker da Fase 11. O núcleo não depende de rede, mas a PWA ainda não está implementada. Spike 1 ainda não encerrado.
- Migração de versões futuras (nenhuma versão anterior existe), validação do catálogo Lucide, política de duplicidade/arquivamento de categorias, conclusão automática/reabertura, prazos, recorrências, retenção e lixeira operacional, conflitos remotos/ACK e backup manual.
- Fases 4 a 12; sem cadastro real, Firebase, mapa real, controle, PWA ou deployment.

## Próxima entrega exata

1. Proprietário: `npm.cmd ci`, `npm.cmd run verificar`, `npm.cmd run dev`; testar Ajustes > Demonstração de persistência local, recarga F5 e duas abas. Relatar erros. A prova usa dados exclusivamente fictícios.
2. Após aprovação, Fase 4 — Missões: criar serviços/regras do domínio para criar, editar, concluir/reabrir, excluir em lixeira, checklist e atraso; usar namespace local real separado do exemplo. Decidir regras complementares da Fase 4 conforme documentação; disponibilizar categorias mínimas editáveis posteriormente. Implementar formulários e integrar lista, mapa ilustrativo e filtros ao mesmo estado, sem misturar dados demo. Nenhum Firebase ou GPS.

## Checklist de fases

- [ ] Fase 0 — preparação e redução de riscos
- [x] Fase 1 — fundação
- [x] Fase 2 — identidade visual e navegação (aceita para avançar; testes físicos pendentes)
- [ ] Fase 3 — núcleo de dados local (implementado, aguarda validação do proprietário)
- [ ] Fase 4 — missões
- [ ] Fase 5 — locais e categorias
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

### Handoff da última sessão

- Última tarefa: núcleo local, Fase 3. A implementação está pronta para o teste do proprietário.
- Arquivos: `src/nucleo/dados/`, `src/estado/`, `src/funcionalidades/persistencia/`, pequenas alterações de UI, `package.json`/lockfile, documentação.
- Comandos (Linux): `npm run verificar` passou 41 testes e o build. Não houve publicação, commit ou alteração do repositório do proprietário.
- Testes simulados não equivalem a prova de Web Locks ou fechamento offline em celular. Executar QA real no proprietário e completar spike 1 com Service Worker.
- Próximo passo: validar a demonstração, aprovar Fase 3 e implementar Fase 4. Não descarte alterações existentes.
