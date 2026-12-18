# Roadmap incremental — WAYPOINT 1.0

A implementação avançou até a candidata 1.0.0-rc.1. A aceitação física e a implantação ainda estão pendentes. Conceito, planejamento e protótipo conceitual foram aprovados. O status real fica em PROGRESSO.md. Este roteiro permite sessões pequenas e alternância de IA; cada fase tem subentregas e critérios objetivos. Não gerar todo o projeto em um prompt nem acumular dependências sem necessidade.

## Fase 0 — preparação e redução de riscos

- [ ] Conferir documentação, ambiente Node/npm, VS Code, Git; revisar referências oficiais, limites, licenças e suporte atual nos dispositivos alvo.
- [ ] Planejar spikes curtos para armazenamento durável offline, Firebase Auth/RTDB e regras, PMTiles/OPFS com fonte legal e gratuita, API de roteamento sem cobrança e Gamepad API reconhecendo o G5 Pro. Executar os spikes assim que a infraestrutura base estiver pronta, antes de depender de solução não validada. Usar dados fictícios e emuladores/conta autorizada. Nenhum serviço pago.
- [ ] Registrar resultados, limitações e decisão para cada risco. Se mapa offline ou roteamento grátis inviável na abordagem proposta, pedir opção ao proprietário. Não bloquear a implementação de missões que não dependem deles.

Saída: plano das provas de conceito, comandos/limites que precisam ser verificados, pendências registradas, ambiente apto ou blocker declarado.

## Fase 1 — fundação

- [ ] Inicializar React + TypeScript + Vite na raiz do repositório existente, preservar os docs.
- [ ] Scripts dev/build/lint/typecheck/test, ESLint/Prettier, Vitest, TypeScript, lockfile; atualizar README.
- [ ] Estrutura modular em português, shell inicial mínimo. Não instalar toda stack de uma vez.
- [ ] Teste de renderização/componente simples; build local, abertura no navegador. Git privado main, sem push sem autorização.

Saída: projeto inicia e compila, testes básicos passam, estrutura/documentação consistente. Primeiro prompt termina aqui ou em subtarefa menor conforme tempo/limites.

## Fase 2 — identidade visual e navegação

- [ ] Tokens da paleta revisada, reset CSS, componentes próprios (botão, campo, seleção, painel, modal, ícone, status), foco e responsividade.
- [ ] Shell/abas do React Router, mapa como superfície de placeholder explicitamente fictícia enquanto integração não existe, painel esquerdo desktop e expansível mobile.
- [ ] Tela geral, calendário/locais/ajustes como estruturas iniciais sem simular funcionalidade real.
- [ ] Aprovar layout 320/390/768/1366 px e validar teclado/toque de base.

Saída: UI original coerente com design aprovado; navegação real entre telas; placeholders identificados, não funcionalidades falsamente concluídas.

## Fase 3 — núcleo de dados local

- [ ] Fechar contratos de domínio Zod + TypeScript em português e esquema versionado, gerar IDs offline, validação e migração inicial.
- [ ] Repositório/adaptador LocalStorage, Zustand, dados fictícios opcionais separados de dados reais, tratar quota/corrupção/reabertura e base de operações de forma consistente.
- [ ] Provar gravação e recarga offline; teste de falha e atomicidade. Sem IndexedDB ou SQL.

Saída: CRUD local de teste persistente, dados válidos e falha controlada, API para módulos compartilhados.

## Fase 4 — missões

- [ ] Formulário React Hook Form, categoria obrigatória (categorias iniciais de teste), título, detalhes, prioridade, prazo, vínculo opcional.
- [ ] Lista/filtros/detalhes, editar/excluir, checklist com conclusão automática, conclusão manual sem checklist, reabertura conforme regra.
- [ ] Comportamento atraso configurável; testes de prazo, checklist e validação.

Saída: fluxo CRUD completo local, sem dados fictícios confundidos com reais; integração de repositório, estado, UI e testes.

## Fase 5 — locais e categorias

- [ ] CRUD de categorias separadas, nome/ícone/cor; integridade de referências e arquivamento.
- [ ] Locais fixos/temporários, Casa editável e snapshots de histórico; coordenadas manuais validadas, vínculo específico/categoria/nenhum e checklist único por categoria.
- [ ] Seleção contextual, associação e filtros, sem favoritos/fotos. Mapas reais na fase 7; nesta fase verificar regras sem mapa.
- [ ] Validar lixeira/arquivamento de local com missão ativa.

Saída: relacionamentos estáveis e tarefas derivadas corretas; sem duplicações por lugar.

## Fase 6 — recorrências e calendário

- [ ] Definir regras complementares antes de implementar (fuso, dias inclusivos, futuras/encerradas, perda/atraso).
- [ ] Repetição diária/semanal por período, ocorrência individual e missão única ativa por intervalo; IDs determinísticos e geração em janela.
- [ ] Calendário mensal a partir dos mesmos dados, navegar meses, selecionar dia, criar por data.
- [ ] Testes viradas de mês/ano, fevereiro, fuso e reabertura offline.

Saída: ocorrências únicas e checklists independentes, calendário e lista coerentes.

## Fase 7 — mapa e GPS

- [ ] Validar MapLibre + MapTiler e quota/licença usando configuração autorizada de custo zero. Estilo original 2D, zoom inclinação rotação, marcadores, filtros e detalhes.
- [ ] Cadastro por mapa/posição atual, busca e links Google Maps; confirmação manual e tratamento de erro.
- [ ] GPS manual, indicador, captura pontual e centralização, nenhum histórico/stream de posições; estado local independente de GPS.
- [ ] Testar desktop/mobile e falhas de rede/permissão.

Saída: pontos reais corretos, UI e dados do mapa integrados, GPS opcional e privacidade verificada.

## Fase 8 — rotas e mapas offline

- [ ] Concluir POC de fonte PMTiles/OPFS ou outra legal/grátis; validar distribuição, cache de estilos, suporte real e atribuição.
- [ ] Selecionar região, baixar/gerenciar/remover, operar sem rede na área baixada e degradar fora dela.
- [ ] Escolher provedor de rota interna grátis, exibir trajeto e distância/tempo; opção Google Maps externa.
- [ ] Testes de tamanho/quota, download parcial, app fechado/reaberto offline, rotas sem rede.

Saída: requisito offline comprovado e duas opções de rota. Se bloqueio legal/custo, decisão do proprietário necessária; não considerar fase completa com fake ou apenas cache online.

## Fase 9 — controles

- [ ] Considerar spike G5 Pro no início; criar gerenciador de comandos, contexto, foco, polling, repetição e dead zone fixas.
- [ ] Mapeamento aprovado, remapear controle/teclado, restaurar padrões, indicadores última entrada.
- [ ] Teclado virtual com PT-BR, formulários e calendário; foco em modal, navegação completa sem mouse.
- [ ] Testar desconexão e ação repetida; QA físico G5 Pro em USB/Bluetooth real quando possível.

Saída: fluxos essenciais operáveis em controle, teclado, mouse/toque; hardware real registrado como testado ou pendente.

## Fase 10 — Firebase e sync

Implementação parcial por alternativa manual sem conta: transferência cifrada, mesclagem e conflitos. Requisitos de nuvem não concluídos; termos do provedor exigem capacidade legal para contratar. A próxima fase pode avançar sem encerrar esta pendência.

- [ ] Conta proprietária provisão manual, Auth e-mail/senha e sessão, UID único, regras fechadas, testes no emulador.
- [ ] Protocolo de fila persistente, ACK real, revisão, mesclagem por campo/grupo, conflitos manuais, exclusão/restauração/tombstones/rebase, status visível.
- [ ] Testar recarga offline, dois dispositivos, conflito, falha, relógio divergente, idempotência e logout.
- [ ] Não habilitar cobrança; sem dados reais até segurança validada.

Saída: sync validada em fluxo real autorizado e acesso indevido negado. Teste de emulador não equivale a integração real.

## Fase 11 — PWA e gestão de dados

- [x] Manifesto, Service Worker, cache app shell/update seguro e fallback offline implementados. Contexto seguro e teste físico pendentes.
- [x] Backup JSON manual e restore validado, lixeira 30 dias, histórico 90 dias, purge transacional com cursor e rebase seguro. Sem backup automático.
- [x] Erros locais sanitizados e tratamento de quota de armazenamento.
- [ ] Testar mobile real, navegador-desktop e notebook Linux, reabrir offline com sessão prévia; garanta configuração local dos mapas.

Saída: PWA instalável, dados sobrevivem a fechamento, backup recuperável, histórico/lixeira consistentes, mapas offline validados.

## Fase 12 — QA final e implantação

- [ ] Rodar matriz de testes, lint/typecheck/build/Vitest/Playwright, testes de integração e manuais; testar regressão, acessibilidade, fluxo real e falhas.
- [x] Rever termos/quotas/custos e alternativas de hospedagem e as fontes cartográficas ativas. Custo zero obrigatório; ver HOSPEDAGEM.md.
- [ ] Implantação HTTPS ainda não autorizada/validada. Firebase bloqueado; avaliar alternativa estática e solução de nuvem compatíveis com privacidade e custo zero.
- [x] Entregar README atualizado, comandos, limitações, lista de validações manuais, procedimento de backup e manutenção (QA_FASE12.md).
- [ ] Somente com aceitação do proprietário, marcar WAYPOINT 1.0 concluído. Gamificação, skins, imagens, favoritos, vibração e expansão calendário ficam fora.

## Gestão de sessões com limite de IA

Cada sessão: ler status + uma ou duas especificações relacionadas, escolher próxima tarefa atômica, mexer apenas nos arquivos pertinentes, executar verificações disponíveis, registrar checkpoint e sugerir commit privado na main. Em sessão interrompida, revisar `git status`, `git diff` e arquivo de progresso; não descartar mudanças não commitadas. Não alterar roadmap automaticamente para ocultar tarefa bloqueada. Guardar fatos, não grandes transcrições. A fase pode ocupar várias sessões/dias; nenhuma estimativa de limite é garantida. Uma prova de conceito deve usar dados fictícios e manter-se isolada até solução escolhida.
