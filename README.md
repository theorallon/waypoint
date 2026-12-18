# WAYPOINT

Aplicativo pessoal de organização da rotina por missões georreferenciadas. Especificação inicial 1.0 — 17/12/2026.

O projeto possui fundação, interface, núcleo local e **cadastro funcional de missões, locais e categorias (Fase 5)**. Missões, checklists, locais, categorias, filtros, histórico e lixeira utilizam JSON no LocalStorage. Mapa ainda ilustrativo, calendário inicial do mês atual, recorrências, GPS e sincronização pendentes. Estado detalhado em [PROGRESSO.md](docs/PROGRESSO.md).

## Como rodar

Requisitos: Node 22.22.2 ou superior da linha 22 (ou 24.15+) e npm 10+. Abra a pasta `waypoint` no VS Code.

```bash
npm ci              # instala as versões do lockfile
npm run dev         # desenvolvimento (abra o endereço mostrado)
npm run verificar   # tipagem, lint, formatação, testes e build
```

| Comando | O que faz |
|---|---|
| `npm run typecheck` | Verifica os tipos |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Aplica / confere o Prettier |
| `npm test` / `npm run test:watch` | Vitest |
| `npm run build` / `npm run preview` | Gera `dist/` / serve o build localmente |

No PowerShell do Windows, se a execução de `npm.ps1` estiver bloqueada, utilize `npm.cmd ci`, `npm.cmd run verificar` e `npm.cmd run dev` (sem alterar a política de execução).

### Testar missões

1. Acesse o endereço de localhost mostrado pelo Vite. Abra Missões ou o painel do Mapa e clique em **Nova missão**.
2. Preencha título, categoria, prioridade, prazo opcional e, se desejar, adicione itens ao checklist. Salve.
3. Marque os itens; ao marcar o último, a missão é concluída. Sem checklist, use Concluir missão. Desmarque um item concluído para reabrir.
4. Recarregue a página, navegue entre Mapa e Missões e confira que as alterações foram persistidas. A mesma missão aparece em ambas as telas.
5. Exclua uma missão de teste, confirme e acesse Ajustes > Lixeira de missões para restaurá-la. Veja Ajustes > Histórico de missões para consultar eventos.
6. A prova da Fase 3 continua isolada em Ajustes > Demonstração de persistência local. O namespace de uso real é `waypoint:local:envelope`. Não limpe os dados da origem/porta do navegador.

### Testar locais e categorias

1. Em **Locais > Novo local**, crie dois mercados fictícios (por exemplo, coordenadas 0, 0 e 0, 1), com a mesma categoria de local Mercado. Nenhuma consulta geográfica é feita.
2. Selecione o primeiro, clique em **Nova missão da categoria**, informe título, categoria de missão e checklist. Selecione o segundo, abra a mesma missão e marque um item. Confira o primeiro e a lista geral: o checklist é compartilhado, não há cópias.
3. Em **Locais > Categorias**, personalize nome, ícone e cor em cada catálogo separado. Um local pode herdar a personalização ou sobrescrevê-la. Crie também um local temporário, que pode ser arquivado manualmente.
4. Defina um local fixo como Casa; defina outro. O antigo continua cadastrado. Arquive um local com missão pendente específica: escolha explicitamente o destino. Histórico e missões concluídas não são alterados. Confira a aba Arquivados e reative.
5. Exclua um local sem referências ou categoria não utilizada; restaure em **Ajustes > Lixeira de locais e categorias**. Registros em uso devem ser arquivados ou desvinculados antes da exclusão.
6. Recarregue no mesmo endereço/porta usado na Fase 4: os dados anteriores e os novos devem permanecer. Link Google Maps é apenas informativo/externo; não substitui as coordenadas manuais nesta etapa.

Use dados fictícios para QA; antes de usar dados importantes, considere que backup manual, sincronização e proteção de sessão ainda não existem. A gravação depende de Web Locks em contexto seguro (localhost e HTTPS); a reabertura totalmente offline do app depende da Fase 11.

Plano das provas de conceito: [FASE0_SPIKES.md](docs/FASE0_SPIKES.md). Não envie dados reais, senhas ou tokens ao repositório.

## Leitura por necessidade

| Arquivo | Para quê |
|---|---|
| [CONCEITO.md](docs/CONCEITO.md) | Objetivos, escopo e identidade do produto |
| [REQUISITOS.md](docs/REQUISITOS.md) | Requisitos funcionais e não funcionais rastreáveis |
| [ARQUITETURA.md](docs/ARQUITETURA.md) | Stack, organização, integrações e custo zero |
| [MODELO_DADOS.md](docs/MODELO_DADOS.md) | Contratos lógicos JSON em português |
| [REGRAS_NEGOCIO.md](docs/REGRAS_NEGOCIO.md) | Regras e casos extremos de missões, locais e calendário |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Paleta aprovada, composição e comportamento das telas |
| [CONTROLES.md](docs/CONTROLES.md) | Controle, teclado, foco e teclado virtual |
| [SINCRONIZACAO_SEGURANCA.md](docs/SINCRONIZACAO_SEGURANCA.md) | Persistência local, segurança, conflitos e recuperação |
| [MAPAS_OFFLINE.md](docs/MAPAS_OFFLINE.md) | MapLibre, MapTiler, GPS, rotas e downloads legais |
| [ROADMAP.md](docs/ROADMAP.md) | Fases, critérios de saída e dependências |
| [PLANO_TESTES.md](docs/PLANO_TESTES.md) | Matriz de QA e verificação manual |
| [DECISOES.md](docs/DECISOES.md) | Decisões aprovadas, propostas, exclusões e pendências |
| [PROGRESSO.md](docs/PROGRESSO.md) | Handoff atualizado a cada sessão |
| [REFERENCIAS.md](docs/REFERENCIAS.md) | Pontos de partida para verificar documentação oficial |

## Retomar outro dia ou em outra ferramenta

Use `PROMPT_RETOMADA.md`. A fonte de verdade será o estado real dos arquivos, Git e documentação neste repositório. Não dependa de uma conversa anterior.

## Custos

**R$ 0 de implantação e R$ 0 mensais, obrigatoriamente.** Firebase Spark e subdomínio gratuito; nenhum plano pago, serviço que cobre excedentes ou infraestrutura doméstica obrigatória. Se uma integração não puder cumprir o requisito gratuitamente, interrompa apenas essa integração, registre o problema e apresente opções antes de alterar o escopo.
