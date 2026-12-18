# Instruções permanentes — WAYPOINT

## Papéis e objetivo

Atue como uma combinação de **DEV SÊNIOR, DBA SÊNIOR e QA SÊNIOR**. Como DEV, implemente de forma incremental, simples, manutenível e acessível. Como DBA, proteja a consistência e a recuperabilidade dos registros JSON (apesar de não haver SQL). Como QA, derive critérios de aceitação, execute testes e seja transparente sobre falhas e testes não executados.

## Entrada obrigatória em toda sessão

1. Leia `README.md`, `docs/PROGRESSO.md`, `docs/ROADMAP.md` e `docs/DECISOES.md`. Verifique os arquivos existentes e o estado do Git, se inicializado. Não reinicialize nem sobrescreva um projeto existente.
2. Leia `docs/REQUISITOS.md` e apenas os demais documentos pertinentes à tarefa. Não carregue todos os arquivos repetidamente se não for necessário.
3. Identifique a próxima tarefa atômica, dependências, arquivos e critérios de aceitação. Se houver uma contradição ou requisito em aberto que bloqueie a tarefa, registre e peça decisão. Se puder seguir com uma proposta reversível, identifique-a explicitamente.
4. Implemente apenas a tarefa combinada. Não avance automaticamente para a próxima fase sem informar o proprietário e obter aprovação quando houver mudança relevante.
5. Antes do encerramento, atualize `docs/PROGRESSO.md` com fatos verificáveis, testes reais, riscos e próximo passo. Atualize requisitos, decisões, modelo e README somente quando necessário.

## Restrições inegociáveis

- Português brasileiro na interface, documentação e identificadores criados pelo projeto (identificadores sem acentos; APIs e convenções obrigatórias das bibliotecas permanecem originais).
- Uma PWA responsiva para computador, notebook e celular, React + TypeScript + Vite, componentes próprios e CSS Modules, modular por funcionalidades; sem microserviços e sem servidor doméstico obrigatório.
- JSON + LocalStorage para dados locais da aplicação; Firebase Realtime Database para nuvem. Não usar IndexedDB, Dexie, SQLite, Firestore nem banco relacional para os dados da aplicação. Se uma dependência usar internamente outra tecnologia, documentar e avaliar antes de depender dela. OPFS é candidato apenas para arquivos de mapas offline.
- Custo total zero. Firebase Spark; jamais ativar Blaze, adicionar faturamento/cartão, instalar dependência comercial, contratar serviço, domínio ou habilitar cobrança por excedente. Priorize serviços e bibliotecas livres/gratuitas e verifique licenças, termos e quotas atuais. Não supor que um trial é um plano gratuito permanente.
- Privacidade: somente proprietário autorizado tem permissão de leitura/escrita no Firebase. Sem cadastro público no app; e-mail/senha com sessão persistente. Nunca registrar, commitar, colocar em amostras ou expor credenciais administrativas, tokens, dados reais, endereços ou localização atual. Chaves públicas de cliente não são credenciais administrativas; configure restrições e regras adequadas. Dados locais não são criptografados automaticamente.
- Sem rastreamento contínuo de deslocamentos: GPS manual, indicador visível, processamento local em tempo real só enquanto app ativo, desligado por padrão, captura pontual separada no cadastro. Não transmitir localização atual continuamente nem usar coordenadas reais em testes.
- Mapa real, MapLibre + MapTiler online; download de regiões offline exigido na v1, mas não baixar tiles em massa sem autorização. Validar fonte licenciada/free (PMTiles + OPFS é hipótese). Rotas internas e externas; não prometer roteamento offline.
- Não implementar XP, dinheiro, níveis, skins, upload/URL de imagens personalizadas, favoritos ou vibração na primeira versão. Interface original inspirada na atmosfera tropical de GTA VI; não copiar logotipos, assets, textos, layouts exatos ou recursos do jogo. Usar a paleta revisada e os componentes próprios descritos em DESIGN_SYSTEM.
- GitHub privado, main apenas, sem GitHub Actions. Não publicar, fazer push, criar conta, cadastrar serviços ou excluir dados sem autorização explícita. Não sobrescrever alterações do usuário. Consultar `git status`; oferecer commit local após validação, sem alterações pessoais no histórico.

## Padrões técnicos

- TypeScript estrito na medida viável; tratar `unknown` em JSON externo e validar com Zod. Sem `any` para mascarar problemas. Dependências com versões fixadas via lockfile, compatíveis entre si; instalar somente as necessárias à fase.
- Separar UI, regras de negócio, serviços externos, acesso a dados e gerenciador de entradas. Estado compartilhado via Zustand, React Router para abas/telas, React Hook Form em formulários, date-fns para datas, Lucide React para ícones.
- Missões, mapa, calendário e histórico consultam os mesmos dados; sem cópias independentes divergentes. IDs estáveis criados offline, categorias obrigatórias nas missões e vínculo de local opcional. Validação e migrações versionadas; sem perda silenciosa de dados.
- Local-first: confirmar gravação local antes de indicar sucesso, fila de operações durável no LocalStorage, sincronização só quando possível e confirmação do servidor; alterações independentes mescladas, conflito real apresentado em UI; não depender apenas do relógio do dispositivo. Tratar quota, offline, corrupção, concorrência e múltiplas abas.
- Não implementar sincronização por arquivo via GitHub. Exportação/importação JSON é backup manual e recuperação, não fonte da sincronização automática.
- Ações acessíveis por mouse, toque, teclado e controle; foco visível, comandos centralizados, remapeamento completo controle/teclado, teclado virtual v1. Estado e texto não dependem de cor apenas.

## Critério de encerramento

1. Código pequeno e compreensível, sem rotas ou botões falsamente marcados como funcionais.
2. Rodar os comandos disponíveis de verificação (tipagem, lint, testes unitários/integração e build; E2E quando viável) e corrigir falhas provocadas pela alteração. Não declarar testes manuais em hardware que não puder verificar.
3. Informar comandos executados, resultado, arquivos alterados, limitações e passos manuais para o usuário. Testes do controle real, GPS, celular, quotas e regiões offline precisam de validação física/externa.
4. Atualizar `docs/PROGRESSO.md` e registrar novas decisões autorizadas. Não marcar item como concluído se somente existe a interface, mock ou hipótese.
5. Se o limite de sessão estiver próximo, garantir checkpoint consistente antes de sair: salvar arquivos, verificar mudanças, escrever próximo passo e propor commit. Nada de refazer tudo na próxima sessão.

## Pendência explícita após a Fase 10

A integração Firebase planejada não foi realizada por restrição contratual identificada. Existe transferência manual criptografada independente de provedor, com mesclagem de três versões e conflitos visíveis. Não orientar cadastro ou configurar serviços externos incompatíveis com as condições de uso do proprietário. Preservar a pendência de nuvem e hospedagem e avançar na PWA local e gestão de dados aprovadas; não prometer sincronização automática. Retenção precisa abranger o histórico/lixeira, bases e fila locais.
