# Requisitos funcionais e não funcionais — v1

**Legenda:** A = aprovado para v1; V = necessário na v1 com solução técnica a validar; P = proposta/decisão em aberto. A/P/V não indicam implementação. Futuro e exclusões em DECISOES.md.

## Aplicativo e navegação

| ID | Requisito | Status |
|---|---|---|
| RF-01 | PWA responsiva, instalável, mesma aplicação em PC, notebook e celular. | A |
| RF-02 | Mapa em fundo de tela; painel de missões no canto superior esquerdo no desktop, expansível sobre o mapa no celular. | A |
| RF-03 | Abas Mapa, Missões, Calendário, Locais, Ajustes; acesso a categorias, histórico, lixeira, login e conflitos por telas/painéis contextuais. Hierarquia de telas secundárias a finalizar. | A/P |
| RF-04 | UI em português, identidade original inspirada na atmosfera GTA VI, paleta viva aprovada. Componentes próprios. | A |
| RF-05 | Navegação completa por controle, teclado, mouse e toque. Foco visível, indicadores de comando que mudam pela última entrada, teclado virtual na v1. | A |
| RF-06 | Remapear todos os comandos de controle/teclado; restaurar padrões como prevenção de configuração inválida; dead zone/sensibilidade iniciais fixas. | A/P (restauração proposta) |

## Missões e calendário

| ID | Requisito | Status |
|---|---|---|
| RF-10 | Criar, visualizar, editar, concluir, excluir/restaurar missão; título obrigatório, detalhes opcionais, categoria obrigatória, localização opcional. | A |
| RF-11 | Prioridade baixa, normal ou alta; status principal apenas pendente e concluída. Atraso calculado a partir do prazo. | A |
| RF-12 | Checklist opcional com itens editáveis. Quando todos os itens existentes forem marcados, concluir automaticamente; sem checklist, concluir manualmente (proposta complementar). | A/P |
| RF-13 | Prazo: sem prazo, hoje, amanhã, em 7 dias ou data personalizada; horário opcional a confirmar. Comportamento configurável por missão ao ultrapassar prazo. | A/P |
| RF-14 | Recorrência: única, diária, dias específicos da semana, repetição de ocorrências em período (ex.: 10 dias), e missão única ativa por período (ex.: 10 dias, sem ocorrência diária). Data final opcional para repetição aberta; sem duplicação. | A |
| RF-15 | Política de ocorrência recorrente não realizada configurável por missão: manter pendente ou registrar não realizada e seguir. Detalhes de expiração e reabertura a validar. | A/P |
| RF-16 | Tela geral de todas as missões, inclusive sem local; filtros por data, categoria, situação, prioridade/local conforme protótipo e necessidades. | A/P |
| RF-17 | Calendário mensal, navegação entre meses, seleção de dia e consulta das missões/ocorrências correspondentes; criação a partir de um dia proposta. Mesma fonte de dados das missões. | A/P |
| RF-18 | Histórico de missões com retenção de 90 dias; lixeira de registros excluídos por 30 dias; arquivamento de locais antigos. | A |

## Locais e categorias

| ID | Requisito | Status |
|---|---|---|
| RF-20 | Cadastro/edição de locais fixos persistentes e temporários (posição avulsa para missão pontual). Local fixo permanece mesmo sem tarefas. | A |
| RF-21 | Local: nome, coordenadas válidas, categoria de local, ícone e cor; endereço, link Google Maps, descrição opcionais. | A/P (campos específicos em MODELO_DADOS) |
| RF-22 | Categorias separadas de missões e de locais, personalizáveis por nome, ícone e cor; CRUD com integridade de referências. | A |
| RF-23 | Missão pode vincular-se a um local específico (fixo ou ponto temporário), a uma categoria de local, ou a nenhum local. Categoria da missão é sempre obrigatória. | A |
| RF-24 | Missão vinculada à categoria Mercado/Farmácia/etc. aparece nos pontos correspondentes cadastrados e, se tecnicamente viável, POIs cartográficos categorizados; é a mesma missão e checklist, não uma cópia por estabelecimento. | A/V |
| RF-25 | Selecionar marcador mostra nome, categoria, missões, checklist e ações contextuais; criar missão vinculada; editar, arquivar/excluir local; painel recolhível. | A |
| RF-26 | Atualizar casa em caso de mudança, preservar registros históricos do endereço anterior pelo período de retenção; não exigir cidade/endereço no perfil. | A |
| RF-27 | Marcadores com ícones distinguindo tipos, cores e estado de missão; filtros, agrupamento no zoom a avaliar. Fotos personalizadas fora da v1. | A/P |

## Mapas, geolocalização e rotas

| ID | Requisito | Status |
|---|---|---|
| RF-30 | Mapa real online MapLibre GL JS + MapTiler; visão inicial 2D, inclinação e rotação opcionais. | A |
| RF-31 | Cadastro de local ou missão por localização atual, seleção manual, link do Google Maps e busca de endereço/estabelecimento; interpretar link de forma confiável ou solicitar confirmação/correção manual. | A/V |
| RF-32 | GPS contínuo manual e opcional, desligado por padrão, indicador visível quando ativo; app utilizável sem GPS. Nenhum histórico de deslocamento. | A |
| RF-33 | Abrir mapa centralizado na posição atual com GPS ativo; caso contrário, última região visualizada. No primeiro uso sem região anterior, escolher região/casa manualmente (proposta). | A/P |
| RF-34 | Roteamento interno em mapa, com trajeto, distância e tempo estimado (cálculo online inicial); botão de rota externa Google Maps. Fornecedor interno grátis a validar. | V |
| RF-35 | Seleção/download de regiões para mapa offline na v1, legal e gratuito; gerenciar/excluir regiões e consultar marcadores das áreas baixadas. | V |
| RF-36 | Sem rede: não prometer busca remota, nova rota ou novas regiões; indicar disponibilidade e oferecer alternativas manuais. | A |

## Dados, conta e recuperação

| ID | Requisito | Status |
|---|---|---|
| RF-40 | E-mail e senha via Firebase Authentication, único proprietário autorizado, sem interface de cadastro público, sessão persistente. | A |
| RF-41 | JSON no LocalStorage; criar, consultar, editar e concluir missões, locais e categorias offline; calendário, configurações, histórico e fila persistentes. | A |
| RF-42 | Firebase Realtime Database sincroniza dados entre dispositivos; gravar localmente primeiro e enviar após reconectar. | A |
| RF-43 | Exibir estado da sincronização (sincronizado, sincronizando, offline, falha, conflito), reprocessar alterações sem duplicação, mesclar alterações independentes e resolver conflitos reais manualmente. | A |
| RF-44 | Backup manual em JSON com versão de esquema, importação validada e confirmação antes de sobrescrever; não incluir segredos ou mapas baixados. | A |
| RF-45 | Recuperar registros excluídos da lixeira por 30 dias. Limpeza efetiva de lixeira/histórico ao usar/sincronizar, conservando integridade e impedindo ressurreição de exclusões. | A/P |
| RF-46 | Configurações de GPS, preferências e controle; decidir quais são por dispositivo e quais sincronizar. Mapas offline e última posição não devem ser compartilhados por padrão. | A/P |
| RF-47 | Registros de erro locais, sem dados pessoais. Tratamento de falhas e importação/backup com feedback claro. | A |

## Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | Custo obrigatório R$ 0, nunca ativar serviço com cobrança automática; operar com franquias gratuitas e degradar com segurança. |
| RNF-02 | Arquitetura modular simplificada; React, TypeScript, Vite, CSS Modules; código e documentação em português. |
| RNF-03 | Sem servidor doméstico, sem banco relacional ou IndexedDB para dados da aplicação; Firebase Hosting + Spark + subdomínio gratuito. |
| RNF-04 | Privacidade: único UID autorizado, regras Firebase fechadas por padrão, HTTPS, sem credenciais privadas no cliente, localização atual efêmera e consentida. |
| RNF-05 | Offline após primeira instalação/autenticação/carga necessária; suporte a falhas de conexão, energia e reabertura do app; mapa offline exige região previamente baixada. |
| RNF-06 | Acessibilidade e responsividade: foco visível, alternativas a cor, fontes legíveis, estados claros, controle/teclado/toque sem bloquear fluxos essenciais. |
| RNF-07 | Qualidade: Vitest, Playwright, validação Zod, testes manuais e de integração, lint/formatação. Sem GitHub Actions. |
| RNF-08 | Versionamento privado, branch main apenas; documentação de arquitetura, regras, design, controles, testes, decisões e progresso junto ao repositório. |
| RNF-09 | Não depender de assets proprietários; preservar atribuição cartográfica e licenças de bibliotecas/dados. |
| RNF-10 | Validação de compatibilidade em Windows, Linux/notebook e celular real; suporte de PWA/gamepad/GPS/OPFS depende do navegador e requer teste. |
| RNF-11 | Escopo v1 sem gamificação, imagens personalizadas, skins, favoritos, vibração e backups automáticos. |
