# Checkpoint de desenvolvimento — WAYPOINT

**Última atualização:** 18/12/2026  
**Estado:** Fases 1–7 aprovadas pelo proprietário, incluindo mapa real e marcador Casa após correção; Fase 8 implementada com offline relatado como aparentemente não funcional; proprietário autorizou adiar correção. Fase 9: controle e teclado virtual confirmados pelo proprietário. Offline ainda não confirmado. Dados de domínio locais; cartografia online com provedor gratuito.  
**Etapa conceitual:** concluída.  
**Planejamento técnico:** concluído como especificação, validações pendentes.  
**Prototipagem visual:** rascunho demonstrativo aprovado na paleta revisada, design documentado; não conectado a serviços reais.  
**Fase atual de desenvolvimento:** Fase 12 — candidata 1.0.0-rc.1, QA e correções. Fases 8, 10, 11 e implantação dependem de validação/decisões; sem aceite final.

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

## Fase 6 — recorrências, calendário e centralização (18/12/2026)

- Proprietário confirmou sucesso da Fase 5 e pediu centralização de telas sem mapa. Missões, Calendário, Locais e Ajustes centralizados com largura máxima responsiva; mapa conserva geometria e painel original. Sem imagens novas.
- `src/funcionalidades/recorrencias/regras.ts`: regras diárias e por dias de semana, início/fim inclusivos (opcional para repetição aberta), geração determinística de ocorrências só até hoje, lotes de até 31 por reconciliação, projeção sem persistir futuras. Missão única por período usa início/prazo e não cria ocorrências.
- `missoes/regras.ts` e formulários: atalho de 7/10/30 dias; política de ocorrência perdida por série; checklist e status próprios por ocorrência; eventos com IDs de série e ocorrência; reabertura conforme política. Filtro Séries para gestão e próxima ocorrência na lista geral; mapa apresenta ocorrências devidas, não previsões.
- Editar série preserva checklists e estados materializados. Mudanças na agenda começam amanhã; partir de hoje, novas ocorrências usam o modelo atual. Metadados gerais são compartilhados, snapshots de eventos não mudam. Exclusão/restauração agrupam modelo, regra e ocorrências; restauração retoma agenda a partir de amanhã sem gerar dias na lixeira. Não editar isoladamente o título/prazo de ocorrência nem converter série em missão única em edição; criar nova quando necessário.
- `calendario/Calendario.tsx`: navegação de meses, dia selecionável, contador e estados, criação contextual, detalhes e ações sobre os mesmos dados. Missões por período aparecem em todos os dias inclusivos. Sem datas/horários artificiais.
- Reconciliação ao abrir/focar e mudança de data, sem servidor; datas interpretadas no fuso local e eventos UTC. LocalStorage/envelope v1 preservados, adição opcional `vigenteDesde` à regra, validação de referências e revisão das ocorrências. Sem dependências novas, sem serviços pagos.
- Verificação: `npm run verificar` passou com 81 testes/14 arquivos, incluindo regressão da Fase 5, séries, calendário, integração e persistência. Os 10 de recorrência também passaram com fusos America/Sao_Paulo e Pacific/Auckland. Build com aviso não bloqueante de bundle >500 kB. QA real indisponível por binário Chromium ausente; mobile/controle ainda não testados. Retenção física e PWA offline fechada continuam nas fases respectivas.

## Ainda não executado

- QA manual no navegador real de cada fluxo desta entrega, teclado/toque e Web Locks em todos os dispositivos; reabertura offline completa depende da Fase 11.
- GPS, cartografia real, POIs, interpretação de links e posição atual, controle/remapeamento, Firebase Auth/RTDB/Hosting e sync, segurança de sessão, backups manuais e purge físico em 90/30 dias.
- Sem integração externa, nenhuma publicação. Não usar dados importantes antes de avaliar o risco de armazenamento apenas local.

## Fase 7 — mapa e GPS (18/12/2026)

- Proprietário aprovou a Fase 6 e autorizou esta fase. Corrigido alinhamento vertical da tela Locais; demais telas centralizadas e missões no canto superior esquerdo do mapa.
- MapLibre GL JS 6.22.0 fixado no lockfile; carregamento lazy da cartografia e worker do Vite. Mapa real vetorial, visão 2D, zoom, inclinação, rotação, retorno 2D, seleção de ponto e de centro. Não há mapa ilustrativo fingindo carregamento.
- Proposta reversível: OpenFreeMap por padrão sem chave/conta/custo; MapTiler aprovado permanece selecionável com configuração pública gratuita autorizada via ambiente. Atribuição obrigatória preservada. O provedor de dados pode ter indisponibilidade ou mudar termos. Não foi criada chave nem conta, nem contratada infraestrutura. Não foi validada a franquia de uma conta MapTiler real.
- Marcadores ativos com ícone/cor, contagem e filtro de categoria/pendentes; clicar filtra painel local. Missões vinculadas a categoria exibidas no mesmo checklist em locais compatíveis; POI OpenMapTiles reconhecido por classe + categoria pelo nome, sem cadastrar/duplicar. Selecionar missão centraliza o(s) local(is).
- Seleção de ponto, captura pontual e interpretação de URLs HTTPS Google Maps com coordenadas explícitas nos dois cadastros. Confirmação manual; links encurtados sem coordenadas precisam de intervenção. Novo ponto de missão materializa local temporário + missão atomicamente, incluindo recorrências; sem mudança de versão do envelope.
- GPS manual e desligado por padrão; estado visível e precisão aproximada, pausa ao ocultar, sem persistência de fix ou histórico. Centraliza e acompanha enquanto solicitado, pausa acompanhamento ao mover, retoma ao centralizar. A preferência de câmera manual sem GPS tem chave local separada. Requisições de tiles podem revelar a região visualizada. 
- Busca local/POIs visíveis sem chave; endereço/estabelecimento remoto interno somente com chave MapTiler autorizada (resultados transitórios, consultados explicitamente), opção externa OpenStreetMap. Nominatim API pública não foi integrada por restrições de uso. Não automatiza buscas, não resolve URLs curtas remotamente.
- Verificação: **93 testes em 17 arquivos**, tipagem, lint, Prettier e build aprovados. QA unitário/integração com GPS e cartografia simulados (regras e callbacks), falhas e dados anteriores. Tentativa E2E Chromium indisponível: executável real ausente no ambiente. Cartografia WebGL, serviço online e GPS físico precisam ser testados no PC/celular do proprietário. Build alerta sobre bundles grandes, mapa separado por lazy import; não há falha.
- Não implementados: rota, mapa offline, suporte completo a controle, sync e PWA instalável. Mantidos no roadmap.

### Correção da renderização — Fase 7 (18/12/2026)

- Validação do proprietário: GPS obteve posição e o local salvo foi confirmado pelo próprio usuário como correto. O mapa permanecia em branco; a orientação de alterar CSS manualmente ainda não havia sido aplicada.
- Causa provável verificada no CSS compilado: a classe global `.maplibregl-map` carregada junto ao módulo lazy define `position: relative` com a mesma especificidade da classe original de posicionamento absoluto; o contêiner poderia ficar sem altura. A correção separa o invólucro absoluto do elemento do motor, com largura/altura de 100%.
- Ajuste automático de tamanho via ResizeObserver e requestAnimationFrame, reajuste manual e diagnóstico sem coordenadas/chaves (área, canvas, estilo, tiles, erros). Erro de carregamento não é apagado somente pelo evento idle. Limite de espera inicial e mensagem de contexto gráfico interrompido. Corrigida distribuição vertical excessiva dos painéis.
- Testes adicionais com motor simulado: continuidade da área, reajuste após mudança de tamanho, liberação de recursos e erro que permanece visível. Validação do mapa real depende do teste do proprietário. Não avançar para Fase 8 ainda. Sem alteração de schema, dados locais, dependências ou serviços.

## Fase 8 — rotas e regiões offline (18/12/2026)

- Proprietário confirmou que a correção da Fase 7 resolveu o mapa real e o marcador Casa. Autorizou Fase 8.
- Revisão dos termos: a integração pública OpenFreeMap passou a exigir maioridade; substituímos o provedor padrão por VersaTiles Colorful / geocodificador Photon público sem chave. MapTiler deixa de ser necessário e adaptador é retirado nesta versão; manter o motor MapLibre e envelope JSON.
- Rota interna OSRM/FOSSGIS calculada somente após autorização explícita, origem cadastrada ou captura pontual, destino selecionado, modo a pé/bicicleta/carro passageiro, distância/duração e linha GeoJSON; abrir Google Maps externo. Não há rastreamento, armazenamento de rota, navegação guiada, trânsito em tempo real ou cálculo offline. Serviço público sem SLA; pode registrar consultas.
- Região delimitada por centro selecionado, raio e zoom, com extração parcial de arquivo diário oficial Protomaps via PMTiles, ou importação de arquivo regional compatível. Limites: 1000 tiles, 50 MiB transferidos/armazenados por região, 8 regiões; escrita em OPFS e manifesto JSON somente após conclusão, cancelamento, quota e remoção. Nunca baixa tiles em massa do provedor online. Arquivos não entram no envelope de missões.
- Protocolo e estilo offline próprio sem dependências externas de sprites/fontes; nomes de vias não implementados no estilo offline inicial. Marcadores pessoais permanecem. Modo offline manual explícito, memória por dispositivo, sem fallback remoto oculto. Sem migração/alteração de domínio.
- QA automatizado: 105 testes/21 arquivos, tipagem, lint, formatação e build aprovados. Cobre geometria, link, limite de frequência, consentimento, fonte permitida, Range, validação de regiões e OPFS simulada, manifesto e cancelamento. Testar fonte real, geometria renderizada e armazenamento OPFS físico no PC/celular. O binário Chromium local não está disponível; não afirmar que download e rota já foram validados no serviço real. Abertura offline sem servidor de desenvolvimento depende da Fase 11.

## Fase 9 — controles, teclado e editores virtuais (18/12/2026)

- Proprietário informou que o mapa offline aparentemente ainda não funcionou, mas autorizou seguir com a Fase 9 e retornar à pendência depois. Não considerar Fase 8 concluída ou apagar requisito offline. Retomar diagnóstico de fonte, armazenamento e reabertura antes da entrega 1.0.
- Gerenciador centralizado de entrada: Gamepad API standard e índices físicos brutos para diagnóstico; leitura do primeiro controle; pausa em aba oculta/sem foco, reconexão aguardando neutralidade, zona morta 0,23, gatilho 0,55, repetição 360/110 ms para navegação e movimento proporcional. Sem vibração, sem dependências novas.
- Comandos por contexto menu/mapa; foco espacial e fallback sequencial, modal ativo restringe foco, voltar respeita bloqueio; mouse/toque/teclado continuam funcionais. Indicadores de última entrada e comandos conforme mapeamento. View/F alterna mira/cartografia e painel; movimento, rotação, inclinação, zoom e seleção com MapLibre; Y centraliza GPS ou Casa.
- Remapeamento principal e alternativo de botão, eixo e tecla, por contexto; captura com neutralidade para evitar o botão que abriu a janela; conflitos tratados por troca sem remover acesso obrigatório; restauração confirmada. JSON separado `waypoint:controles:v1` no LocalStorage por dispositivo; nenhuma migração do envelope, nem sync de preferências nesta versão.
- Teclado virtual com edição de rascunho, cursor, apagar, limpar, caixa alta/baixa, símbolos e acentos PT-BR, aplicação/cancelamento; seleção de categorias/opções e datas próprias. Senha mascarada, sem histórico. Seletor de arquivos do sistema requer entrada nativa.
- Validação automatizada: 122 testes em 24 arquivos, tipagem, lint, Prettier e build aprovados (aviso não bloqueante de bundles grandes). Cobertura de remapeamento, repetição, zona morta, foco, editor virtual, fluxo simulado com Gamepad API, cartografia simulada e regressão de todos os módulos anteriores. Hardware G5 Pro real, layout USB/Bluetooth, WebGL e mobile não testados neste ambiente; Chromium executável ausente. Sem afirmar navegação física validada.

## Próxima entrega exata

1. Validar a RC no desktop com preview de produção na porta anterior, shell e mapa regional offline, backup e transferência entre perfis. Seguir docs/QA_FASE12.md.
2. Decidir hospedagem HTTPS elegível/custo zero (docs/HOSPEDAGEM.md), privacidade do frontend e solução para autenticação/sync. Testar em notebook/celular; somente depois do aceite declarar 1.0 final.

## Checklist de fases

- [ ] Fase 0 — preparação e redução de riscos
- [x] Fase 1 — fundação
- [x] Fase 2 — identidade visual e navegação (aceita para avançar; testes físicos pendentes)
- [x] Fase 3 — núcleo de dados local (aprovada pelo proprietário)
- [x] Fase 4 — missões (aprovada pelo proprietário)
- [x] Fase 5 — locais e categorias (aprovada pelo proprietário)
- [x] Fase 6 — recorrências e calendário (aprovada pelo proprietário)
- [x] Fase 7 — mapa e GPS (mapa e localização aprovados pelo proprietário)
- [ ] Fase 8 — rotas e mapas offline (offline aparentemente não funcionou; correção adiada a pedido do proprietário)
- [x] Fase 9 — controles (controle e teclado virtual aprovados pelo proprietário; testes físicos adicionais continuam no QA final)
- [ ] Fase 10 — núcleo de transferência manual implementado; autenticação e nuvem pendentes
- [ ] Fase 11 — PWA e gestão de dados (implementada, teste físico/aceite pendente)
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
| 18/12/2026 / Fase 6 | Recorrências, período único, calendário mensal, centralização | `verificar` ok (81 testes/14 arquivos); build ok com aviso de bundle | QA proprietário, Fase 7 após aprovação. |

| 18/12/2026 / Fase 7 | MapLibre, OpenFreeMap/MapTiler opcional, GPS, marcadores, captura/links, filtros | `verificar` ok (93 testes/17 arquivos); build com aviso de bundle | Validação WebGL/serviço/GPS real pelo proprietário; Fase 8 depois. |

### Fase 10 — transferência manual criptografada (18/12/2026)

- Alternativa provisória de custo zero e independente de provedor, por restrição contratual verificada nos termos do Firebase e Google APIs. Não se alterou a decisão final sobre nuvem; integração, login e hospedagem externos seguem pendentes.
- Núcleo `mesclagem.ts`, `criptografia.ts`, metadados opcionais do envelope e transações existentes (sem migração destrutiva); UI em Ajustes. Criptografia AES-GCM-256, salt/IV aleatórios, PBKDF2-SHA256 com 600.000 iterações, validação Zod e confirmação, sem senha persistida. Arquivos não contêm posição ao vivo, mapas baixados, demonstração ou remapeamento local. Dados locais continuam sem cifragem.
- Mesclagem de três versões por campo, base compartilhada, validação global, conflitos com escolha manual, versionamento por UUID e proteção contra arquivo antigo conhecido. Até quatro bases recentes; sem base comum, bloqueia intercâmbio já conciliado. Não há ACK remoto nem remoção da fila por exportação. Controle do seletor de arquivos do sistema operacional depende do navegador; teste físico pendente.
- Verificação: 132 testes em 27 arquivos, tipagem, lint, Prettier e build; aviso de tamanho de bundles não bloqueante. Testes automatizados para retorno entre dois dispositivos simulados, conflito, edição/exclusão, reimportação, quota, versão concorrente, senha inválida, integridade criptográfica e UI com confirmação. Chromium local não iniciou (executável indisponível); não houve teste em dois aparelhos físicos nem serviço externo.
- A fase 8 offline continua sem confirmação. Retenção efetiva e PWA instalável seguem pendentes; a fase 11 deve incluir expiração também das bases e operações que guardem snapshots antigos. Mapas offline e hospedagem devem ser reavaliados antes da 1.0.

### Fase 11 — PWA e gestão de dados (18/12/2026)

- Manifesto, ícones próprios 192/512, registro Service Worker apenas no build, precache versionado por SHA-256 e integridade de cada arquivo incluindo chunks lazy e worker cartográfico. Cache da versão atual serve todas as rotas SPA; espera término de janelas antigas para atualizar, sem skipWaiting. Não intercepta serviços/mapas externos, POST ou Range. Indicadores de rede, instalação, integridade do cache e atualização em Ajustes; pedido opcional de armazenamento persistente.
- Backup JSON manual v1, limite 5 MiB, sem criptografia, prévia de contagem e confirmação, leitura/schema/referências validados. Restauração atômica comparando envelope bruto, inclusive recuperação de corrupção; nunca sobrescreve versão futura ou estado alterado após prévia. Não contém mapas, remapeamentos separados, GPS ao vivo, senha, fila ou bases. Sem backups automáticos.
- Retenção 90 dias dos eventos históricos e ocorrências encerradas/concluídas; 30 dias na lixeira. Mantém modelos, missões únicas, pendências, locais e categorias atuais. Campo opcional geradaAte impede regeneração de ocorrências purgadas. Quando houver conteúdo expirado no domínio, bases ou fila, compacta e invalida bases na mesma transação; bloqueia arquivos sem ancestral mesmo se o domínio ficar vazio. Sem ACK fictício; restauração consciente para rebase se necessário. Não apaga backups exportados.
- Diagnóstico local limitado a código e instante, sem telemetria; mantém 20 registros. Quota/concorrência tratadas sem sobrescrever última versão válida. Sem região ativa e sem conexão, mapa não tenta carregar provedor; restantes telas funcionam.
- Validação: 143 testes Vitest em 31 arquivos + 2 testes Node do Service Worker simulado, tipagem, lint, Prettier, build aprovado (aviso de bundles grandes). Executável Chromium ausente; instalação/fechamento offline reais, WebGL/OPFS, navegador móvel, hardware e sincronização real não validados. Dependências da Fase 10, sem novos pacotes; npm ci offline não foi possível por cache incompleto. A fonte regional e nuvem permanecem pendentes. Nenhum envio de dados.

### Fase 12 — revisão e candidata à versão final (18/12/2026)

- Reparo explícito do cache com SRI, sem misturar versões; fallback de hospedagem estática e worker restrito a rotas conhecidas. Diagnóstico regional por presença e tamanho dos tiles, bloqueio de região incompleta antes de renderizar, raio padrão de 1 km e opção de usar Casa sem ponto selecionado. Range truncado ou divergente rejeitado. Correção de exportação quando retenção invalida uma base durante criptografia; mesclagem de cursores concorrentes. Dados existentes e identidade visual preservados.
- Resultados automatizados: 146 testes Vitest em 31 arquivos e 3 testes Node do worker; tipagem, lint, formatação e build passaram. Aviso de tamanho de bundles não bloqueante. Reutilizadas as dependências exatas do lock anterior; nenhum pacote novo. Preview HTTP de produção conferido: raiz, quatro rotas SPA, worker e manifesto retornaram os arquivos esperados. Chromium local sem binário; não houve E2E real, teste de serviços externos, celular, WebGL ou OPFS físicos.
- Revisão de fornecedores e alternativa estática documentadas; nenhuma conta, push ou publicação. R$ 0. Login/sync automática, mapa regional real, rota real, instalação e offline em aparelhos reais pendentes. QA_FASE12.md registra matriz e HOSPEDAGEM.md registra decisão em aberto.

### Handoff da última sessão

- Última tarefa: candidata 1.0.0-rc.1 entregue para QA do proprietário. Não declarar produção final.
- Próximo: validar matriz QA, corrigir falhas relatadas e decidir origem HTTPS/privacidade e nuvem elegíveis. Preservar app local e custo zero.
