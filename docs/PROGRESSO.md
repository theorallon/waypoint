# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 17/12/2026  
**Estado:** Fase 2 implementada, aguardando revisão do proprietário. Sem persistência, integrações ou funcionalidades de negócio.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 2 (implementada, não aprovada). Spikes da Fase 0 ainda não executados.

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

## Ainda não executado

- Aprovação visual; Windows, celular real (toque), Firefox, Safari e leitor de tela.
- Controle: só marcações `data-*`. GPS, zoom e sincronização aparecem como indisponíveis.
- Publicação: rotas internas vão exigir regra de reescrita no Hosting.
- Spikes da Fase 0; dados, missões reais, Firebase, mapas, PWA.
- Cor de erro definitiva a confirmar.

## Próxima entrega exata

Após aprovação, Fase 3: contratos Zod versionados, IDs offline, repositório LocalStorage e Zustand, com testes de quota, corrupção e recarga (spike 1).
Aceite: dados fictícios persistem após recarregar; falha de escrita ou JSON corrompido é informada sem perda silenciosa; `npm run verificar` passa.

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
| 17/12/2026 / Fase 2 (parte 2) | `CampoTexto`, `Selecao`, testes, demonstração | `verificar` ok (15 testes); Chromium headless 320/390/768/1366 px | Revisão do proprietário. |
| 17/12/2026 / Fase 2 (conclusão) | Modal, status, ícones, rotas e telas | `verificar` ok (19 testes); Chromium headless 320/390/768/1366 px | Revisão do proprietário. |

### Handoff da última sessão

- Última tarefa: implementação da Fase 2 (detalhes acima).
- Comandos (Linux): `npm run verificar` passou, 19 testes; `npm audit` sem vulnerabilidades.
- Navegador headless: sem rolagem lateral nas cinco telas; foco no modal e devolução após Esc; toque emulado em 390 px.
- Git: estado no computador do proprietário não verificado.
- Decisões aguardadas: aprovação da Fase 2 (marcar no checklist só depois). Não iniciar a Fase 3 antes disso.

Se a sessão foi interrompida, conferir arquivos, git status/diff e testes antes de retomar. Não declarar commit, publicação, configuração de serviço ou teste que não aconteceu.
