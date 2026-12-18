# Arquitetura técnica

## 1. Decisões aprovadas

Uma única PWA local-first, arquitetura **modular simplificada por funcionalidades**, com persistência compatível com JSON e sincronização em nuvem. Projeto individual, pequeno: evitar interfaces e camadas repetitivas quando uma abstração simples resolve.

| Camada | Tecnologia |
|---|---|
| UI | React + TypeScript, CSS Modules e componentes próprios |
| Ferramentas | Vite; Vite PWA Plugin (manifesto e Service Worker/Cache API) |
| Navegação e estado | React Router, Zustand |
| Formulários e validação | React Hook Form, Zod |
| Datas e ícones | date-fns, Lucide React |
| Persistência do domínio | JSON serializado no LocalStorage |
| Nuvem | Firebase Realtime Database, Firebase JS SDK |
| Conta | Firebase Authentication, e-mail/senha |
| Hospedagem | Firebase Hosting, plano Spark, subdomínio grátis |
| Mapa | MapLibre GL JS, VersaTiles/Photon (online; revisão Fase 8) |
| Mapas offline | PMTiles + OPFS (candidato; precisa validação de fonte, licença, descarga e suporte) |
| Rotas | fornecedor gratuito a avaliar, Google Maps externo |
| Dispositivo | Geolocation API, Gamepad API, teclado/mouse/toque |
| QA | Vitest, Playwright, testes manuais; ESLint, Prettier |
| Git | repositório privado, main apenas, sem Actions |

Aprovação das bibliotecas não implica instalá-las todas no primeiro dia. Fixar versões compatíveis no lockfile; nada de dependências pagas. Não usar banco relacional, IndexedDB/Dexie ou Supabase para persistência, nem Firestore. Não há servidor próprio em Node/Express em produção; Vite/Node são ferramentas de desenvolvimento. Firebase fornece backend gerenciado. Não usar GitHub como banco remoto.

## 2. Fluxo

```text
PC / notebook / celular (cada um com a mesma PWA instalada)
    interface React + estado e comandos
                       |
    regras puras do domínio + serviços/repositórios
                       |
    dados locais JSON + fila persistente (LocalStorage)
                       |
    adaptador de sincronização, quando online e autorizado
                       |
    Firebase Authentication + Realtime Database (HTTPS)
    
    MapLibre -> cartografia online VersaTiles / arquivo offline Protomaps autorizado
              -> rota calculada por adaptador remoto (quando disponível)
    GPS -> posição efêmera local
```

Interface nunca grava direto no Firebase. Ações de domínio validam e atualizam o armazenamento local de maneira consistente; só então refletem sucesso. O adaptador envia operações e trata eventos remotos sem substituir edições locais não confirmadas. A primeira fase pode usar adaptador local e testes com doubles, mas não comunicar sincronização falsa como real. Calendário, mapa e lista de missões são projeções dos mesmos registros. Configuração de navegador/dispositivo local separada de preferências compartilhadas.

## 3. Organização inicial proposta

```text
waypoint/
├── public/
├── docs/
├── src/
│   ├── app/                 # inicialização, shell e rotas
│   ├── assets/
│   ├── componentes/         # elementos reutilizáveis e acessíveis
│   ├── funcionalidades/
│   │   ├── mapa/
│   │   ├── missoes/
│   │   ├── locais/
│   │   ├── categorias/
│   │   ├── calendario/
│   │   ├── historico/
│   │   ├── lixeira/
│   │   ├── configuracoes/
│   │   └── autenticacao/
│   ├── nucleo/              # regras compartilhadas / contratos
│   │   ├── dados/
│   │   ├── sincronizacao/
│   │   └── entradas/
│   ├── servicos/            # Firebase e APIs externas/adaptadores
│   ├── estado/              # stores Zustand compartilhados
│   ├── estilos/             # tokens e estilos globais mínimos
│   ├── tipos/
│   └── utilitarios/
├── testes/                  # integração e E2E; unitários podem ficar junto do módulo
├── AGENTS.md, CLAUDE.md, README.md
├── .github/copilot-instructions.md
├── .gitignore, .env.example
└── package.json, tsconfig.json, vite.config.ts
```

Criar as pastas na medida em que forem utilizadas. Dentro do módulo, usar componentes, hooks, serviços, tipos e utilitários apenas se necessário. Não criar centenas de arquivos vazios ou camadas artificiais. Preferir identificadores como `Missao`, `salvarMissao`, `PainelMissoes.tsx`, `useMissoes`; nomes sem acentos, métodos de APIs externos originais.

## 4. Limites técnicos e decisões condicionais

- LocalStorage tem quota limitada e operações síncronas; volume de registros deve permanecer pequeno. Histórico, lixeira e imagens adiadas ajudam. Medir consumo, tratar erros de escrita, não apagar dados ativos para liberar espaço sem decisão. O navegador pode limpar armazenamento. Backup manual e recuperação remota são essenciais.
- Firebase Realtime Database Web não garante persistência das operações pendentes depois que a página fecha. A fila JSON local e confirmação explícita de servidor são necessárias (ver referência oficial).
- Auth precisa de sessão restaurável; avaliar configuração explícita de persistência compatível com LocalStorage, sem usar IndexedDB para os dados do app. Validar a abertura offline após sessão autorizada. Primeiro login exige conexão; autorização não é substituída pelo cache.
- Service Worker deve preservar o app shell sem cache de dados privados indiscriminado; usar estratégias adequadas para arquivos estáticos e atualização de versão, testar páginas internas/reload em Hosting. HTTPS em produção; localhost em desenvolvimento. No celular, não assumir que IP HTTP da rede local é contexto seguro.
- MapLibre é renderizador, não fonte de dados nem roteador. MapTiler não deve ser usado para baixar tiles em massa sem permissão; mapa offline separado, legal e sem armazenamento no Firebase. Fase 8 usa PMTiles/OPFS; validação de navegador e fonte real pendente.
- Dependências de mapas e roteamento precisam de medição de franquias e proteção de chave/token. Preferir endpoints/documentação compatíveis com cliente web e restrições de origem. Nunca expor segredo de servidor; se exigir proxy pago, buscar alternativa.
- Estado do controle por polling enquanto necessário, camada de comandos e foco separadas. Validar Gamepad API em browsers e conexões reais.

## 5. Política de custo zero

Firebase Spark + Hosting + RTDB + Auth e-mail/senha, sem Blaze/faturamento. GitHub privado gratuito, subdomínio gratuito. Não depender de domínio, servidor próprio ou armazenamento de imagens. Conferir quotas atuais nos links de REFERENCIAS.md antes da integração; não assumir franquias mencionadas durante a conversa como garantias permanentes. Monitorar consumo e sinalizar degradação de serviço. Quando franquia acabar, manter operações locais e retomar na reconexão/renovação de limite. Qualquer solução que cobre excedentes ou exija pagamento é incompatível; registrar bloqueio e propor solução grátis/revisão de requisito.

## 6. Configuração e implantação

Nome de projeto/subdomínio Firebase a escolher quando criado e disponibilidade verificada. Sem credenciais reais neste pacote. Usar `.env.example` com nomes (não chaves privadas) e valores fictícios; excluir arquivos reais do Git. Configuração pública do Firebase não substitui Security Rules. Proprietário provisionado manualmente; não liberar leitura/escrita pública nem usar modo teste com dados reais. Configurar redirects/SPA, manifest e service worker só após testes. O deploy precisa de autorização do usuário; nenhuma conta/infraestrutura foi criada nesta etapa.
