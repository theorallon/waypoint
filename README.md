# WAYPOINT

Aplicativo pessoal de organização da rotina por missões georreferenciadas. Especificação inicial 1.0 — 17/12/2026.

O projeto tem a **fundação** (React + TypeScript + Vite) com uma tela base. Nenhuma funcionalidade, conta Firebase ou serviço foi criado. Estado detalhado em [PROGRESSO.md](docs/PROGRESSO.md).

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
