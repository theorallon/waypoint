# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 17/12/2026  
**Estado:** base React + TypeScript + Vite criada e verificada; nenhuma funcionalidade ou integração implementada.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 0 com plano registrado (spikes não executados); primeira entrega da Fase 1 feita.

## Entregue até agora

- Conceito, requisitos, arquitetura, modelo de dados proposto, regras de negócio e identidade visual.
- Especificação dos controles, segurança/sync e mapas offline.
- Roadmap, QA, registro de decisões, instruções Claude/Copilot e prompts de início/retomada.

## Entregue na fundação (17/12/2026)

- `package.json` e lockfile; TypeScript estrito, ESLint, Prettier, Vitest e build do Vite.
- `src/app` (tela base e teste) e `src/estilos` (tokens do DESIGN_SYSTEM).
- `docs/FASE0_SPIKES.md` (plano de provas e riscos).

## Ainda não executado

- Spikes da Fase 0; conferência de quotas, licenças e referências oficiais.
- Funcionalidades, rotas, Zustand, Zod, Firebase, mapas, PWA, Playwright no projeto, controle.
- Git, GitHub, deploy. Testes em VS Code, Windows, celular e controle reais.

## Próxima entrega exata

1. No computador do proprietário: `npm ci`, `npm run verificar`, `npm run dev`; conferir a tela; iniciar o Git e fazer o commit local.
2. Depois de aprovação, Fase 2, primeira fatia: componentes `Botao` e `Painel` em `src/componentes`, com CSS Modules e testes.
   Aceite: usam apenas tokens; foco visível por teclado; alvo de toque de pelo menos 44 px; sem rolagem lateral em 320 px; `npm run verificar` passa.
3. Em paralelo, se o G5 Pro estiver disponível: spike 2 (controle).

## Checklist de fases

- [ ] Fase 0 — preparação e redução de riscos
- [ ] Fase 1 — fundação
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

### Handoff da última sessão

- Última tarefa: plano da Fase 0 e primeira entrega da Fase 1.
- Arquivos: configuração na raiz, `src/`, `docs/FASE0_SPIKES.md`, `docs/PROGRESSO.md`, `README.md`.
- Comandos: `npm run verificar` (tipagem, lint, formatação, teste, build) passou; `npm audit` sem vulnerabilidades. Ambiente: Linux, Node 22.23.5, npm 10.9.9.
- Testes manuais: nenhum em hardware real. Só verificação automatizada em Chromium headless.
- Git: o pacote recebido não tinha repositório; nada foi inicializado nem commitado.
- Decisões aguardadas: nenhuma bloqueante.
- Versões fixadas pelo lockfile (TypeScript 5.9, por compatibilidade com typescript-eslint).
- Próxima tarefa: ver "Próxima entrega exata".

Se a sessão foi interrompida, conferir arquivos, git status/diff e testes antes de retomar. Não declarar commit, publicação, configuração de serviço ou teste que não aconteceu.
