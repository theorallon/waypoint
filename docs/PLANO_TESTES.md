# Plano de testes e critérios de aceitação

Abordagem QA Sênior: unitários (Vitest), integração, E2E (Playwright) e testes manuais físicos. Sem GitHub Actions; scripts locais executáveis por qualquer agente. Usar dados sintéticos e emuladores; não enviar endereço real, senha, e-mail do usuário, tokens ou histórico a logs/fixtures. Registrar pass/fail/blocked/not-run e evidência. Não classificar mock como integração real.

## Testes de unidade e integração

| ID | Cenário | Resultado esperado |
|---|---|---|
| QA-01 | Criar missão sem título/categoria, categoria inválida | Rejeitar e exibir erro, dados intactos. |
| QA-02 | Missão sem local, baixa/normal/alta | Criar e exibir na lista geral; sem marcador indevido. |
| QA-03 | Checklist parcial/completo/vazio; edição/reabertura | Parcial não conclui; último marca auto; vazio exige ação manual proposta; histórico sem duplicidade. |
| QA-04 | Prazo hoje, amanhã, 7 dias, atraso, sem prazo | Datas locais corretas; política por missão; status principal apenas dois. |
| QA-05 | Repetição diária, dias semanais, período de dez dias, sem fim | Ocorrências distintas, sem duplicação, cada checklist independente, limites definidos. |
| QA-06 | Missão única ativa dez dias | Um registro ativo durante período, uma conclusão, sem gerar tarefas diárias. |
| QA-07 | Ocorrência perdida e reconciliação após dias sem abrir | Política manter/registrar aplicada; próxima ocorrência correta. |
| QA-08 | Virada de mês/ano, fevereiro, fuso, mudança de data | Calendário e regras temporais concordam; sem deslocamento indevido. |
| QA-09 | Missão sem data, dia selecionado, intervalo ativo | Sem data permanece lista; calendário correto e sem duplicação. |
| QA-10 | Local fixo/temporário, coordenadas inválidas | Fixo persiste sem missão; temporário tem ciclo correto; rejeitar inválido. |
| QA-11 | Categoria Mercado em pontos A e B | Exibir mesma missão/checklist; alteração reflete em ambos. Missão específica A não aparece em B. |
| QA-12 | Categorias separadas, nome/ícone/cor, excluir referenciada | Não criar referência quebrada; política de reclassificação/arquivamento. |
| QA-13 | Alterar casa ou arquivar local antigo | Histórico preservado no prazo; referências ativas tratadas, sem delete em cascata. |
| QA-14 | Salvar e fechar offline, reabrir, editar e sincronizar | Estado e fila sobrevivem; ACK e segundo dispositivo corretos. |
| QA-15 | Quota local excedida/corrupção/versão desconhecida | Aviso legível, último estado válido preservado; sem reset destrutivo. |
| QA-16 | Alterações distintas em dois dispositivos | Mesclagem correta, nenhuma perda. |
| QA-17 | Mesmo campo divergente, relógio errado, excluir vs editar | Conflito manual; nenhuma ressurreição silenciosa; revisão-base válida. |
| QA-18 | Reenvio após interrupção/ACK perdido, múltiplas abas | Idempotência, sem duplicar operação/histórico; estado coerente. |
| QA-19 | Conta não autorizada/anônimo/UID correto | Somente proprietário recebe acesso de dados; regras impedem leitura/escrita indevida. |
| QA-20 | Logout/revogação, sessão prévia offline, primeira instalação | Política coerente; sem vazamento de cache entre contas; rede exigida no primeiro login. |
| QA-21 | Exportar/importar válido/inválido/versão antiga; conflito | Validar/migrar, mostrar resumo, confirmar importação e não perder dados; backups sem segredos. |
| QA-22 | Lixeira 29/30/31 dias; histórico 89/90/91 dias | Recuperação durante retenção; purge na abertura/uso; missões ativas preservadas. |
| QA-23 | Reconexão de dispositivo antigo após purge | Não ressuscitar registros excluídos; rebase/tombstone correto. |
| QA-24 | Remapeamento, botões duplicados, dead zone, repetição | Contexto correto, foco, sem dupla confirmação, restaurar padrão. |
| QA-25 | Logs de erros, arquivo malicioso/URL inválida | Sanitização, validação, sem dados pessoais/segredos, sem execução de HTML injetado. |

## E2E com Playwright

| ID | Fluxo |
|---|---|
| E2E-01 | Criar missão com categoria e checklist, concluir itens e ver atualização em lista/calendário/mapa quando integrado. |
| E2E-02 | Criar missão sem local, editar prioridade/prazo, filtro e reabrir conforme regra. |
| E2E-03 | Criar local, selecionar marcador e criar missão pre-vinculada; trocar categoria e arquivar local com dependências. |
| E2E-04 | Duas abas/dispositivos simulados, alterar em offline/recarregar/reconectar e resolver conflito. |
| E2E-05 | Login/negativa de acesso, sessão/caminhos privados, logout e cache; emulador/teste autorizado. |
| E2E-06 | Navegação teclado/foco, abrir modal e teclado virtual, emulação de comandos do controle quando possível. |
| E2E-07 | Calendário mensal, selecionar dia, navegação meses, ocorrência e missão por período. |
| E2E-08 | Import/export JSON e lixeira; erro de validação não destrutivo. |
| E2E-09 | Simular rede indisponível, erro de mapas/roteamento e GPS negado; dados e ações essenciais disponíveis. |
| E2E-10 | Responsividade 320/390/768/1366/1920; ações acessíveis, sem clipping e foco recuperado. |
| E2E-11 | Service Worker/instalação/fallback offline, atualização sem perder alterações. |
| E2E-12 | Mapa região autorizada baixada/reaberta offline; áreas ausentes com feedback; validar serviço roteador sem custo. |

## QA manual obrigatório

- Windows 11 no PC, notebook Linux Mint e celular real (Android/iOS a confirmar com proprietário); navegadores alvo definidos após testes. Instalar PWA e reabrir após desligar rede. Não prometer suporte universal.
- G5 Pro real USB e/ou Bluetooth; navegação do mapa, inclinação/rotação/zoom, seleção de marcadores, abas, todos os formulários, teclado virtual, calendário, remapeamento e restauração. Desconectar/reconectar. Testar ruído analógico e repetição.
- GPS: negar/permitir, ativar/desativar, capturar local pontual e verificar indicação; não coletar trajeto, nenhum stream/backup de posição ao vivo; testes com posição simulada sempre que possível.
- Mapa: coordenadas reais não pessoais de demo, link de exemplo que inclui coordenadas e link curto/ambíguo, seleção manual, estilos/atribuição, rotas interna/externa, área offline real licenciada e ausência de internet.
- Simular queda de energia (fechar navegador/aba e retornar sem rede, não cortar eletricidade fisicamente), conferir dados e alterações não enviadas; conferir depois do segundo dispositivo.
- Testes visual: composição desktop/mobile aprovada, painel expansível, estados selecionados e foco, contraste texto/destaque, tamanho de alvos, sem elementos cobrindo ações; leitores/teclado quando viáveis.
- Conferir quotas e custo R$ 0 com planos/serviços escolhidos; sem faturamento ativo. Teste de rede/serviço externo deve ser autorizado e usar dados fictícios.

## Processo por tarefa

Antes: registrar IDs de requisitos e critérios relevantes. Depois: executar scripts efetivamente disponíveis (por exemplo `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e` após serem criados); anotar comando exato, resultado, falhas e limitações. Não instalar browser sem informar se houver bloqueio de rede; E2E não executado fica pendente. Emulador não substitui validação física. Atualizar PROGRESSO.md; regressões críticas impedem conclusão; nenhuma integração real declarada até comprovada.

## Template de registro

- Data / tarefa / requisitos:
- Ambiente (sistema, navegador, controle):
- Comandos / testes automatizados:
- Teste manual realizado e resultado:
- Falhas, limitações e não executados:
- Evidência segura (sem dados pessoais):
- Próxima ação:

## Evidências Fase 4

`npm run verificar`: 58 testes (12 arquivos), com testes adicionais para criação, campos inválidos, categorias e vínculos, conclusão automática/manual, reabertura, edição de checklist, conflitos de revisão, atraso e não realização, exclusão/restauração, recarga, falha de quota e projeções Mapa/Calendário. Os testes de interação usam jsdom, armazenamento/lock injetados e simulação de dialog. QA manual: em navegador real, repetir os fluxos em 320/390/768/1366 px, teclado e duas abas, confirmar foco, persistência e lixeira.

## Evidências Fase 5

- `locais/regras.test.ts`: separação de categorias, nomes duplicados, coordenadas e links, Casa fixa e troca, categoria compartilhada, arquivo com assinatura de revisão, referência da lixeira, restauração com mesmo ID, expiração e categoria mínima.
- `app/Aplicativo.test.tsx`: criação de dois mercados, missão compartilhada e checklist único, ícone/cor de categoria personalizada, exclusão/restauração e arquivamento de Casa com missão pendente após escolha de destino.
- Regressão automatizada: tipagem, lint, formatação, 69 testes e build. Bundle principal ultrapassa levemente 500 kB minificado (aviso não bloqueante). Nenhuma dependência nova.
- QA manual ainda necessário: roteiro do README, responsividade 320/390/768/1366, navegação teclado/toque, Web Locks e persistência na origem anterior. Navegador real não estava executável nesta sessão; não declarar validação física.

## Evidências Fase 6

- `recorrencias/regras.test.ts`: 10 testes de dias inclusivos, independência por ocorrência, perda/reativação, semana e virada do ano, bissexto, projeção sem materialização futura, período único, edição sem apagar progresso, lixeira agrupada, lotes e recarga persistente.
- `app/Aplicativo.test.tsx`: criar diária de 10 dias, concluir ocorrência no calendário, verificar próxima independente, navegar mês e criar pelo dia. Regressão das 69 verificações anteriores.
- Verificação completa: tipagem, lint, formatação, 81 testes/14 arquivos e build. QA físico de layouts, navegação por teclado/controle e navegador mobile pendente. Build alerta tamanho do bundle, sem erro.

- Os 10 testes de recorrência também passaram isoladamente com `TZ=America/Sao_Paulo` e `TZ=Pacific/Auckland`. São testes de fuso local distinto, não sincronização entre fusos.
