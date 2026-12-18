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
