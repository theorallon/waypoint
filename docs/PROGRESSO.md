# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 17/12/2026  
**Estado:** fundação aprovada; componentes `Botao` e `Painel` entregues, aguardando revisão. Nenhuma funcionalidade ou integração.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 2, primeira fatia. Spikes da Fase 0 ainda não executados.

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

## Ainda não executado

- Restante da Fase 2: campo, seleção, modal, ícone, status, reset CSS completo, abas/rotas e telas iniciais.
- Spikes da Fase 0; funcionalidades, dados, Firebase, mapas, PWA, controle.
- Testes desta fatia no Windows, toque em celular real e leitor de tela.
- O contorno `--borda` sobre `--superficie` tem contraste abaixo de 3:1; os botões se distinguem pelo texto. Revisar antes de criar campos.

## Próxima entrega exata

1. Proprietário: `npm ci`, `npm run verificar`, `npm run dev`; revisar a demonstração por mouse, toque e teclado.
2. Após aprovação: componentes `CampoTexto` e `Selecao` (rótulo, ajuda, erro em texto, desabilitado), usando apenas elementos nativos e tokens.
   Aceite: rótulo e erro associados ao campo; foco visível; 44 px; sem rolagem lateral em 320 px; `npm run verificar` passa.

## Checklist de fases

- [ ] Fase 0 — preparação e redução de riscos
- [x] Fase 1 — fundação
- [ ] Fase 2 — identidade visual e navegação
- [ ] Fase 3 — núcleo de dados local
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

### Handoff da última sessão

- Última tarefa: `Botao` e `Painel`. Fase 1 aprovada pelo proprietário, com `verificar`, testes e build bem-sucedidos no Windows 11.
- Arquivos: `src/componentes/`, `src/app/`, `docs/PROGRESSO.md`.
- Comandos (Linux): `npm run verificar` passou, 8 testes. Navegador headless: sem rolagem lateral, botões com 44 px ou mais, foco e Enter por teclado em 390 px.
- Testes manuais em hardware: não realizados nesta fatia.
- Git: estado no computador do proprietário não verificado.
- Decisões aguardadas: aprovação visual desta fatia.

Se a sessão foi interrompida, conferir arquivos, git status/diff e testes antes de retomar. Não declarar commit, publicação, configuração de serviço ou teste que não aconteceu.
