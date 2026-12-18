# Registro de decisões — fonte consolidada

Data da consolidação: 17/12/2026. As decisões mais recentes do proprietário substituem as propostas anteriores. Aprovado não significa implementado. Pendente = estudar/confirmar, sem remover requisito. Futuro = fora da v1.

## Conceito (etapa 1)

| Área | Estado aprovado |
|---|---|
| Nome | WAYPOINT; substitui nome de trabalho My Jason. |
| Objetivo | Aplicativo individual de missões da vida real, mapa geográfico real, calendário, locais e categorias. |
| Plataforma | PWA em PC, notebook e celular; offline priorizado no celular; sem PC como servidor. |
| Visual | Inspiração GTA VI, original, segundo protótipo aprovado: menos alaranjado, rosa vivo, violeta, ciano e turquesa; fundo escuro. |
| Tela | Mapa como fundo, painel superior esquerdo desktop, expansível no celular; lista geral de missões e calendário mensal. |
| GPS | Manual, indicador visível; não é requisito de uso do app; captura atual nos dois cadastros. |
| Recorrência | Repetição por ocorrência e missão ativa por período, ambas desejadas; diária e dias semanais. |
| Missão | Categoria obrigatória, localização não obrigatória. |
| Sincronização | Nuvem, segura e simples; conta pessoal persistente por dispositivo. |
| Cadastro | Sem cadastro público; decisão posterior: e-mail/senha em Firebase Auth, e não Magic Link. |
| Imagens | Adiadas integralmente na v1; ícones e cores personalizados. |
| Gamificação | Fora da v1. |
| Calendário | Mensal inicialmente; expansão futura possível. |
| Referências | Removida a organização temporal de Ocarina of Time. |

## Arquitetura e regras (etapa 2)

| Seção | Decisões aprovadas |
|---|---|
| 2.1 Arquitetura | Local-first, cada dispositivo usa dados locais, sync por nuvem quando disponível. |
| 2.2 Persistência | JSON + LocalStorage + Firebase Realtime Database, exportar/importar JSON. Não usar IndexedDB/Dexie/SQL; GitHub apenas código/documentos. |
| 2.3 Stack | React, TypeScript, Vite, CSS Modules, Zustand, React Router, React Hook Form, Zod, date-fns, Lucide React, Firebase SDK, MapLibre, MapTiler, Vite PWA, Vitest, Playwright; Geolocation e Gamepad APIs. PMTiles/OPFS é hipótese para mapas offline. |
| 2.4 Missões | Prioridade baixa/normal/alta; atrasadas configuráveis por missão; checklist completo conclui automaticamente; ocorrências não feitas configuráveis; histórico com exclusão automática após período (fixado 90 dias); status pendente/concluída, sem “em andamento”. |
| 2.4 Locais | Fixos e temporários; vínculo por local específico ou categoria de local ou sem localização; categorias de missão/local separadas; nome/ícone/cor personalizáveis; arquivar locais antigos e preservar histórico; favoritos não incluídos. Alterar Casa em mudança. |
| 2.5 Mapa | MapLibre + MapTiler; roteamento interno e Google Maps externo; vista 2D + inclinação e rotação; GPS ativo centraliza posição, senão última região; download offline de regiões na v1; não armazenar história GPS. |
| 2.6 Controle | Machenike G5 Pro, esquema proposto aprovado; indicadores conforme última entrada controle/teclado; teclado virtual v1; sem vibração; remapeamento completo controle e teclado; sensibilidade/dead zone fixas inicialmente. |
| 2.7 Estrutura | Modular simplificada por funcionalidade; CSS Modules próprios; documentação completa; GitHub privado apenas main; bibliotecas propostas aprovadas; código e interface em português. |
| 2.8 Segurança/QA | E-mail e senha; mesclagem inteligente com resolução manual; backups só manuais, sem automáticos; lixeira 30 dias; retenção histórico 90 dias; testes automatizados e manuais sem GitHub Actions; logs locais sem dados pessoais. |
| 2.9 Hosting/custos | Firebase Hosting/Spark, subdomínio gratuito, imagens só atualização futura, fornecedor rota interna avaliado em prototipagem/POC; **custo obrigatório zero**. Sem faturamento ou planos pagos. |

## Propostas complementares (não tratar como aprovação definitiva)

- Campos de modelo, enums, datas/fuso, IDs e protocolo de sincronização descritos em MODELO_DADOS e SINCRONIZACAO_SEGURANCA são propostas técnicas que precisam de confirmação em testes. Status atrasada/expirada/nao realizada como informação complementar, não terceiro status principal.
- Concluir manualmente sem checklist; reabrir e comportamento ao editar itens de missão concluída; ordenação por prioridade/prazo; atalhos de prazo (hoje, amanhã, 7 dias, sem prazo) e data personalizada, hora opcional.
- Categorias padrão, ícones e cores iniciais; impedir exclusão com referências até reclassificar ou arquivar. Decidir política de nomes duplicados, limpeza e reatribuição de local temporário.
- Vincular locais avulsos por registro temporário ou coordenadas próprias; mudança de Casa preserva snapshot histórico, decidir arquivar anterior/alterar residência principal.
- Projeção de calendário mensal: rótulos/indicadores, criação por dia, tratar tarefa multi-dia, data de início e fim inclusivos, item sem data somente na lista. Definir materialização limitada de ocorrências, edição futura x histórica, fuso local e horário opcional.
- Layout secundário, filtros, agrupamento de pinos conforme zoom; o protótipo visual aprovado é conceitual, não finalizou cada tela/estado.
- Restaurar controles padrões; atalhos de teclado específicos, dead zone e sensibilidade inicial do G5 Pro, mapeamento de índices por modo de conexão. Definir política de remapeamento entre contextos e armazenamento por dispositivo.
- Separar configurações locais/globais; política de cache/sessão offline e logout; usar envelope de operações, revisão e ACK testados; tombstones mínimos ou rebase após purge; lidar com múltiplas abas e corrupção/quota.
- Retenções 90/30 dias aprovadas. Eventual ajuste pelo usuário foi sugerido mas não aprovado como feature, tratar valores padrão fixos inicialmente salvo confirmação. Limpeza durante uso/reconexão, não agendada.
- Importação: mesclar vs substituir (confirmação necessária), tratamento de backups antigos, referências e reaplicação à nuvem.
- Provedor de rota interna e busca de endereços, modo de deslocamento, rota sem GPS via origem manual, resolver links curtos com alternativa manual.
- Mapas offline: fonte licenciada gratuita, distribuição de arquivos, download por região, alcance/zoom, formatos, OPFS compatível e estilos; PMTiles/Protomaps candidatos. Não baixar MapTiler em massa sem autorização. Provar legalidade/custo.
- Primeira abertura sem posição nem região anterior: região escolhida manualmente sem exigir cidade/casa, proposta.
- Detalhes de acessibilidade (fontes tamanhos, contraste, labels, comportamento responsivo) refinados na implementação.
- Compatibilidade browser/dispositivo, Node/npm, limites atuais e termos grátis, projeto/subdomínio Firebase, conta UID, segurança e API keys reais: validar e configurar com autorização futura.

## Fora da versão 1 / descartado

| Item | Situação |
|---|---|
| XP, níveis, moedas, pontos, ranking, loja, streak e conquistas | Adiado, sem regras aprovadas. |
| Skins, temas e customização visual ampla | Futuro após estabilidade. |
| Fotos/imagens por upload ou URL, retratos e mídia sincronizada | Futuro; sem armazenamento de mídia, inclusive Base64 v1. |
| Locais favoritos | Fora da v1. |
| Vibração e ajustes configuráveis de sensibilidade/dead zone | Fora da v1. |
| Calendário semanal/diário | Expansão futura. |
| Histórico de deslocamento, GPS permanente em segundo plano | Não armazenar/não depender disso. |
| Ocarina of Time como referência cronológica | Removido. |
| Banco relacional/SQLite, IndexedDB/Dexie, Supabase, Firestore | Excluídos da arquitetura escolhida para dados do app. |
| PC doméstico como servidor e sincronização automatizada GitHub JSON | Excluídos; Firebase RTDB é sincronização; GitHub apenas código/docs. |
| Magic Link e cadastro público | Substituídos por e-mail/senha, sessão persistente, proprietário único. |
| Backups automáticos, GitHub Actions | Não utilizar. |
| Domínio comprado, planos pagos, cobrança automática, Firebase Blaze | Proibidos pela restrição financeira. |
| Navegação por voz/roteamento novo offline | Não exigidos na v1; rotas internas online inicialmente. |
| Reprodução exata de assets, logotipos ou interface proprietária do jogo | Não utilizar; direção original. |

Ao tomar nova decisão, registrar data, descrição, motivação, impacto em requisito/fase, e confirmação do proprietário quando relevante. Se surgir contradição, não sobrescrever a escolha antiga silenciosamente.

## Decisões de implementação da Fase 4 (reversíveis; sujeitas à revisão do proprietário)

- Missões sem checklist são concluídas manualmente; com checklist não vazio, completar os itens conclui. Desmarcar reabre; adicionar item pendente reabre; remover o último item de missão já concluída mantém a conclusão. Eventos são registrados apenas na transição efetiva.
- Prazo de data inteira no fuso local do dispositivo (até o fim do dia). Missão futura é agendada; não permite conclusão/interação no checklist antes do início. A política de encerramento registra não realização sem criar terceiro status principal; encerradas aparecem em filtro separado. Para reativar uma missão com prazo vencido e política de encerramento, alterar prazo/política antes.
- Filtros: Todas (exceto encerradas), Pendentes, Hoje, Próximas, Atrasadas, Concluídas, Encerradas; categoria, prioridade e vínculo. Hoje inclui missões disponíveis sem prazo; Próximas inclui agendadas e prazo futuro. Ordenação por atraso/hoje, depois prioridade e prazo/ID.
- Categorias iniciais Casa, Compras, Estudos, Trabalho, Música, Pessoal, Outros são persistidas na primeira gravação, com IDs estáveis; personalização e criação/arquivamento na Fase 5. Campos de formulário usam limites 150 caracteres título, 3000 descrição, 200 por item e 100 itens por missão para evitar crescimento acidental.
- Histórico/lixeira exibidos em Ajustes; exclusão confirmada armazena snapshot por 30 dias e preserva histórico. Restauração preserva ID original e incrementa revisão. Limpeza física 90/30 na Fase 11. Calendário do mês atual mostra projeção simples de início/prazo, sem implementar recorrência.
- Não criar registros fictícios no namespace real nem incluir vínculos de locais ilustrativos. Na ausência de locais reais, salvar sem localização. Reparo de referência ao excluir/arquivar local será definido na Fase 5.

## Decisões complementares da Fase 5 (reversíveis)

- Categoria de local e categoria de missão são catálogos independentes; sugestões de nomes e ícones iniciais com IDs determinísticos, materializados no primeiro uso. Duplicidade de nome (sem distinção de caixa) bloqueada dentro do mesmo catálogo. Pelo menos uma categoria ativa por catálogo. Catálogo de ícones fechado e cor hexadecimal livre.
- Local fixo ou temporário tem categoria obrigatória e coordenadas válidas; nome, descrição, endereço e link opcional; cor/ícone próprios opcionais, herdados da categoria quando vazios. Link HTTPS de hosts Google Maps admitidos, não interpretado automaticamente até Fase 7. Locais temporários arquivados manualmente; sem prazo automático nesta fase.
- Casa: trocar apenas ID nas configurações, preservar registro anterior. Não transformar Casa em temporário nem excluí-la sem remover a definição. Arquivar Casa remove a definição, com aviso.
- Ao arquivar local, exigir escolha explícita para todas as missões específicas pendentes; destino comum para a operação. Concluídas/encerradas e eventos históricos mantidos. Missões por categoria não mudam. Reativação do local é explícita. Se uma missão antiga for restaurada/reaberta, preserva seu vínculo arquivado identificado e pode ser editada para novo local; sem criação automática de pontos.
- Exclusão de local/categoria só é permitida sem referências atuais ou em lixeira ainda restaurável; caso contrário, editar vínculos ou arquivar. Arquivamento de categoria não destrói referências, mas impede novos vínculos. O snapshot de histórico existente é independente. Lixeira 30 dias, sem mudança de esquema; restauração conflituosa por ID/nome recusada.
- Fase 5 não consulta mapa/GPS ou rota, mantém coordenadas manuais, e seleção contextual usa locais cadastrados (POIs externos ficam na Fase 7). Nenhuma imagem, favorito, gamificação ou serviço novo. Sem mudança de paleta.

## Decisões complementares da Fase 6 (18/12/2026)

- Pedido aprovado de centralizar telas sem mapa, com largura máxima e adaptação responsiva; cabeçalho/abas fixos em largura integral e painel do mapa original.
- Datas ISO sem horário no fuso local do dispositivo, início/fim inclusivos. Instante de eventos UTC. Diária/semanal com fim opcional, atalho 7/10/30 converte em fim inclusivo; missão única por intervalo utiliza os mesmos campos de início/prazo.
- Ocorrência vence ao terminar o dia programado; política de perda substitui a política de atraso comum para séries. Ao reabrir ocorrência encerrada com registro de perda, primeiro alterar a política para manter pendente. Somente ocorrência já devida pode ser concluída. Sem edição de prazo individual nesta fase; checklist de cada ocorrência editável por marcação.
- Geração determinística da próxima data até hoje em lotes de 31, reconciliação reexecutada enquanto houver vencimentos; projeções futuras sob demanda no calendário e uma próxima por série na lista. Início retroativo de nova série limitado aos últimos 90 dias para conter geração acidental. Dados pendentes não descartados; se quota insuficiente, preservar último estado e apresentar falha. Na Fase 11, preservar cursor de geração/retentores antes de purgar ocorrências antigas, para evitar recriá-las.
- Edição de série: manter estados/checklists já persistidos; nova agenda só a partir de amanhã (campo opcional `vigenteDesde`), sem reescrever datas antigas. Metadados gerais e política compartilhados, eventos históricos com snapshots. Tipo único/período pode ser editado entre si; trocar entre repetição e única exige nova missão, para não perder ocorrências. Série pode terminar via data final.
- Exclusão explícita de série remove conjunto modelo/regra/ocorrências para lixeira por 30 dias; restaura o grupo e IDs atomicamente e retoma a agenda a partir do dia seguinte à restauração. Não gerar datas durante a exclusão. Não apagar histórico.
- Fase 6 sem cartografia real, integrações externas, alterações no lockfile ou custos.

## Proposta reversível de implementação (Fase 7)

- Sem uma chave MapTiler autorizada disponível, usar OpenFreeMap online por padrão, mantendo MapLibre e o suporte ao MapTiler originalmente aprovado. Confirmar o provedor padrão com o proprietário após o QA. A instância pública OpenFreeMap é gratuita e não exige chave; o serviço pode sofrer mudanças ou indisponibilidade. Preservar atribuição.
- Busca global interna depende da configuração MapTiler; busca de locais/POIs visíveis e pesquisa externa OpenStreetMap são alternativas sem chave. Não integrar automaticamente Nominatim público. Não arquivar os resultados remotos; confirmar ponto explicitamente.
- Câmera inicial Brasil na ausência de Casa/região anterior; salvar somente última câmera manual quando GPS desligado. Não registrar posições de GPS em sequência.
- Missão criada em ponto sem local cadastrado cria um local temporário com categoria de local escolhida e uma única gravação atômica. Sem mudança do contrato JSON. POIs reconhecidos por classes conhecidas não são importados automaticamente.


## Revisão técnica da Fase 8 (pendente de validação do proprietário)

- Substituição do provedor cartográfico online por VersaTiles Colorful e Photon sem chave; preservar MapLibre e os dados. Motivo: termos da instância pública antes usada e simplicidade/custo zero. Não há cobrança nem garantia de uptime.
- Rotas internas por OSRM/FOSSGIS, acesso explícito e baixa frequência; Google Maps externo. Rota e coordenadas de consulta não são armazenadas no app.
- Mapas offline por extração do arquivo diário oficial Protomaps ou importação regional; OPFS local (sem IndexedDB ou relacional), limites descritos no README. Não baixar tiles públicos em massa. Estilo sem nomes de vias nesta fase; seleção manual de região. Não afirmar fase concluída antes de teste real.


## Fase 9 — decisões operacionais reversíveis (18/12/2026)

- Proprietário autorizou avanço apesar de aparente falha do mapa offline. Requisito offline não excluído, pendência antes da versão 1.0.
- Mapeamentos por dispositivo, dois contextos, entrada principal/alternativa, zona morta 0,23, limiar 0,55, repetição 360/110 ms, comandos de mapa no teclado WASD/IJKL, Q/E abas, F View, M Menu, F2 editor. Restaurar os padrões com confirmação. Hardware real ainda precisa ser aprovado.
- Diálogos próprios para texto/select/data; seletores nativos de arquivos dependem do sistema. Nenhuma vibração, conta ou dependência adicional.

## Registro provisório da implementação (Fase 10)

A autenticação, hospedagem e sincronização Firebase estavam aprovadas no planejamento, mas permanecem bloqueadas nesta implementação: os termos dos serviços remetem à necessidade de capacidade legal para contratar. A alternativa entregue, pendente de validação pelo proprietário, é transferência manual criptografada e mesclagem local por arquivo, sem provedor externo. Não substitui silenciosamente o requisito de sincronização automática e não implica autorização para configurar contas, cobrança ou implantação.


## Fase 12 — candidata 1.0.0-rc.1

- Versão candidata, não aceite definitivo. Manter interface e escopo; nenhuma migração de domínio.
- Reparo do cache somente com ação explícita e hashes do pacote atual; validação estrutural/tamanho das regiões antes da exibição e diagnóstico manual. Raio inicial 1 km, Casa apenas como centro alternativo confirmado pelo formulário; sem requisições automáticas.
- Hospedagem estática em origem dedicada avaliada; GitHub Pages é opção somente se proprietário aceitar frontend público e elegibilidade, sem tornar código-fonte privado público. Nenhuma publicação, autenticação, assinatura ou conta nova. Firebase e sync automática permanecem pendentes.
