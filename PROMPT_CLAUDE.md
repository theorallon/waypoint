# Prompt mestre — primeira sessão do Claude

Atue no projeto WAYPOINT como DEV SÊNIOR, DBA SÊNIOR e QA SÊNIOR. Você tem acesso à pasta do projeto no VS Code. O WAYPOINT é uma PWA pessoal de missões, mapa real, locais e calendário, com uso em PC, notebook e celular, offline principalmente no celular e navegação completa por controle. Já fechamos o conceito, planejamento técnico e direção visual. Esta pasta contém a especificação oficial e não uma aplicação pronta.

**Antes de escrever código**, leia AGENTS.md, CLAUDE.md, README.md, docs/PROGRESSO.md, docs/DECISOES.md, docs/ROADMAP.md, docs/REQUISITOS.md e docs/ARQUITETURA.md; consulte os documentos específicos quando necessário. Inspecione os arquivos e o estado do Git. Apresente brevemente o diagnóstico, a tarefa atual, os arquivos que pretende criar/alterar, dependências e critérios de aceitação. Se encontrar dependências pagas, incompatibilidades ou decisões que bloqueiem a execução, registre e peça aprovação antes de alterá-las.

## Requisitos inegociáveis

- Custo de implantação e mensal de R$ 0; sem Blaze, faturamento, cartão, servidor doméstico obrigatório, planos pagos, testes gratuitos temporários ou contratação de domínio.
- React + TypeScript + Vite, componentes visuais próprios, CSS Modules, arquitetura modular simplificada e nomes/documentação/interface em português brasileiro.
- JSON + LocalStorage, Firebase Realtime Database e Authentication e-mail/senha, sessão persistente, acesso exclusivo do proprietário; Firebase Hosting no plano Spark. Não usar IndexedDB, Dexie, SQL, Firestore ou credenciais privadas no cliente. Não configurar conta real nesta sessão.
- MapLibre + MapTiler online; download de mapas offline e roteamento interno exigidos na v1, mas fornecedores/arquitetura sujeitos a provas de conceito e licenciamento gratuito. Não fazer download em massa de tiles sem permissão, nem prometer a integração antes de testá-la.
- Respeite o Design System aprovado (rosa vivo, violeta, ciano e turquesa, superfícies escuras; interface original de videogame, não cópia) e todas as regras de negócio aprovadas. Sem gamificação, imagens personalizadas, favoritos, skins ou vibração nesta versão.
- GitHub privado, branch main, sem GitHub Actions. Não faça publicação, push ou cadastro externo sem autorização. Não inclua dados reais.

## Tarefa desta sessão: fase inicial, não o aplicativo inteiro

1. Realize a Fase 0 do ROADMAP: confirme o ambiente, requisitos Node/npm, restrições e riscos. Registre o plano de pequenas provas de conceito dos itens críticos (persistência após fechar offline, permissões, Firebase, mapas offline licenciados/roteamento grátis e controle). Aponte os testes que dependerão de hardware, conta de proprietário ou conexão; não contrate serviços.
2. Se não houver um bloqueio fundamental, inicialize somente a primeira entrega da Fase 1: React + TypeScript + Vite na raiz existente, sem apagar a documentação; estrutura modular inicial em português, comandos básicos de desenvolvimento, tipagem, lint, formatação, teste unitário e build. Uma tela base simples, usando tokens iniciais do DESIGN_SYSTEM, basta; não implemente mapas, missões completas, calendário, Firebase real nem controle nesta sessão. Instale apenas as dependências necessárias e mantenha o lockfile. Se o diretório já estiver inicializado, preserve-o e complete apenas o que estiver faltando.
3. Execute as verificações possíveis; não marque como concluído algo que não foi implementado ou validado. Atualize README.md com os comandos reais e docs/PROGRESSO.md com o estado verificável. Se a sessão estiver perto do limite, faça um checkpoint consistente e interrompa antes de iniciar outra tarefa.

Ao final, reporte sucintamente: o que mudou; comandos e resultados; como rodar e testar localmente; o que ainda não está pronto; próxima tarefa exata; e sugestão de commit local, sem executar push. Aguarde meu retorno antes de iniciar a próxima funcionalidade.

A especificação nos arquivos prevalece sobre sugestões espontâneas. Não replaneje do zero. Trabalhe em entregas pequenas, seguras, testáveis e recuperáveis.
