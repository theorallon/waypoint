# WAYPOINT

Aplicativo pessoal de organização da rotina por missões georreferenciadas. Versão candidata 1.0.0-rc.1 — 18/12/2026.

O projeto possui fundação, interface, núcleo local e **missões, locais, categorias, recorrências, calendário mensal, mapa real online, GPS opcional, rotas, regiões offline (pendência Fase 8) e controles/teclado virtual (Fase 9, funcionamento confirmado pelo proprietário) e transferência manual criptografada (Fase 10 parcial)**. Dados em JSON no LocalStorage; cartografia regional em OPFS. Fase 11: PWA instalável, cache de abertura offline, backup manual, retenção e diagnóstico local implementados; testes em aparelhos reais pendentes. Sincronização automática em nuvem e hospedagem ainda pendentes. Estado detalhado em [PROGRESSO.md](docs/PROGRESSO.md).

## Fase 12 — candidata à v1.0

A revisão inclui reparo do cache offline, diagnóstico regional e proteção adicional na transferência. Consulte [QA_FASE12.md](docs/QA_FASE12.md) para validar os dispositivos e [HOSPEDAGEM.md](docs/HOSPEDAGEM.md) para a decisão de implantação. Ainda não há sync automática ou hospedagem publicada; mapa offline/instalação real pendentes.

**Para validar a PWA**, depois de `npm.cmd run verificar`, use `npm.cmd run preview -- --port 5173 --strictPort` (Linux: npm). Abra a origem antiga http://localhost:5173. Não teste abertura offline com o Vite dev.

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

No PowerShell do Windows, se a execução de `npm.ps1` estiver bloqueada, utilize `npm.cmd ci`, `npm.cmd run verificar` e `npm.cmd run dev` (sem alterar a política de execução).

### Testar missões

1. Acesse o endereço de localhost mostrado pelo Vite. Abra Missões ou o painel do Mapa e clique em **Nova missão**.
2. Preencha título, categoria, prioridade, prazo opcional e, se desejar, adicione itens ao checklist. Salve.
3. Marque os itens; ao marcar o último, a missão é concluída. Sem checklist, use Concluir missão. Desmarque um item concluído para reabrir.
4. Recarregue a página, navegue entre Mapa e Missões e confira que as alterações foram persistidas. A mesma missão aparece em ambas as telas.
5. Exclua uma missão de teste, confirme e acesse Ajustes > Lixeira de missões para restaurá-la. Veja Ajustes > Histórico de missões para consultar eventos.
6. A prova da Fase 3 continua isolada em Ajustes > Demonstração de persistência local. O namespace de uso real é `waypoint:local:envelope`. Não limpe os dados da origem/porta do navegador.

### Testar locais e categorias

1. Em **Locais > Novo local**, crie dois mercados fictícios (por exemplo, coordenadas 0, 0 e 0, 1), com a mesma categoria de local Mercado. Nenhuma consulta geográfica é feita.
2. Selecione o primeiro, clique em **Nova missão da categoria**, informe título, categoria de missão e checklist. Selecione o segundo, abra a mesma missão e marque um item. Confira o primeiro e a lista geral: o checklist é compartilhado, não há cópias.
3. Em **Locais > Categorias**, personalize nome, ícone e cor em cada catálogo separado. Um local pode herdar a personalização ou sobrescrevê-la. Crie também um local temporário, que pode ser arquivado manualmente.
4. Defina um local fixo como Casa; defina outro. O antigo continua cadastrado. Arquive um local com missão pendente específica: escolha explicitamente o destino. Histórico e missões concluídas não são alterados. Confira a aba Arquivados e reative.
5. Exclua um local sem referências ou categoria não utilizada; restaure em **Ajustes > Lixeira de locais e categorias**. Registros em uso devem ser arquivados ou desvinculados antes da exclusão.
6. Recarregue no mesmo endereço/porta usado na Fase 4: os dados anteriores e os novos devem permanecer. Links do Google Maps que contêm coordenadas explícitas podem preencher os campos; confirme o ponto antes de salvar.

### Testar recorrências e calendário

1. Em **Missões > Nova missão**, escolha Repetição: Todos os dias, Dias específicos da semana ou Uma missão durante um período. Para uma repetição finita, use a data de fim ou o atalho 10 dias. Sem fim, a série continua aberta.
2. Na repetição diária, inclua um checklist. Salve, abra o filtro Hoje ou o Calendário no dia inicial e marque o checklist. O filtro Próximas mostra o próximo dia agendado com checklist ainda desmarcado; não é possível concluir antecipadamente.
3. Para testar ocorrências perdidas sem alterar o relógio do computador, crie uma série fictícia iniciada há dois dias, com fim hoje: escolha Registrar não realizada e seguir. Veja Encerradas e Histórico. Repita com Manter ocorrência pendente e confira Atrasadas. Começar uma nova série pelo passado está limitado a 90 dias.
4. Crie uma missão única durante 10 dias; navegue por dias do intervalo e verifique o mesmo ID e checklist, sem ocorrências duplicadas. Use Mês anterior/Próximo mês e o botão Hoje. Clique num dia e crie uma missão a partir dele.
5. No filtro Séries, edite o modelo: mudanças de agenda valem a partir de amanhã; checklists já materializados permanecem iguais. Editar título, categoria, prioridade, vínculo e descrição muda a apresentação geral; eventos históricos conservam o snapshot. Para parar a repetição, defina a data final. Exclusão da série move regra e ocorrências para lixeira conjuntamente; ao restaurar, novas datas voltam a ser geradas a partir de amanhã, sem cobrar os dias na lixeira.
6. Confira Missões, Locais, Calendário e Ajustes centralizados e o painel do Mapa preservado no canto. Recarregue na mesma origem para verificar que dados existentes e estados das ocorrências permanecem.

### Testar mapa real e GPS (Fase 7)

1. Abra o app com conexão. O mapa real usa MapLibre GL JS 6.22.0 e VersaTiles, sem chave, cadastro ou cobrança. O estilo é Colorful; o provedor mudou na Fase 8. A inicialização sem Casa/região anterior mostra o Brasil; não é necessário configurar cidade. Verifique se aparecem ruas, água e nomes ao aproximar. Se WebGL2 ou rede falhar, a lista de missões e os demais cadastros permanecem operáveis.
2. Clique em um ponto do mapa ou use o botão Selecionar centro do mapa após mover a câmera. Confira as coordenadas e escolha Cadastrar este local ou Nova missão neste ponto. Na missão, selecione a categoria do ponto; ele será criado como local temporário junto da missão, em uma única gravação. Cancelar não cria registro.
3. Cadastre dois locais fictícios na mesma categoria. Observe os marcadores com ícone, cor e contagem de missões pendentes. Vincule uma missão a essa categoria; selecione cada marcador e confira a mesma missão, checklist e conclusão. A seleção de POI cartográfico reconhecido (Mercado, Farmácia, Escola, Academia) pode exibir a missão de categoria correspondente, sem cadastrar POIs nem duplicar tarefas. Depende dos dados visíveis e dos nomes de categoria; não constitui inventário completo.
4. Use Filtros e locais e a busca. A busca explícita consulta o geocodificador VersaTiles, locais cadastrados e POIs visíveis no mapa; também há pesquisa externa no OpenStreetMap. Resultados remotos servem para localizar visualmente; o ponto deve ser confirmado no mapa. Não envie dados confidenciais na pesquisa.
5. Em Locais > Novo local ou Nova missão > Localização > Novo ponto, experimente Usar posição atual. O navegador solicitará permissão para uma leitura pontual; verifique precisão e coordenadas antes de confirmar. Um link completo com coordenadas como `https://www.google.com/maps/@0.1,0.2,15z` pode ser testado com Extrair coordenadas do link. Links encurtados precisam ser abertos manualmente; copie a URL completa ou as coordenadas.
6. Ative GPS no mapa ou nos Ajustes. O cabeçalho mudará de Buscando para Ativo, Erro ou Pausado. A posição mais recente aparece no mapa e centraliza inicialmente; mover a câmera interrompe o acompanhamento automático, e Centralizar pelo GPS retoma. Desligue, negue permissão e alterne de aba do navegador; a vigilância deve parar ao ocultar. Não há gravação de trajeto. A visualização manual com GPS desligado salva somente a última câmera local, não um histórico; a região visualizada pode ser inferida pelo provedor dos tiles. 
7. Teste zoom, rotação, inclinação e retorno 2D, marcador, filtros, abertura de detalhes e os próximos cadastros no celular. GPS exige HTTPS ou localhost; abrir o servidor Vite pelo IP da rede via HTTP não garante acesso à geolocalização. Desconecte a rede e verifique tratamento de falhas. O mapa offline baixável está em validação na Fase 8.
8. Não é necessária chave ou conta cartográfica. Os serviços públicos são por melhor esforço; preserve atribuições e não use o servidor online para downloads em lote.

### Testar Fase 8 — rotas e regiões offline

1. Selecione um ponto ou local cadastrado no mapa. Em **Mapa e locais > Traçar rota**, escolha uma origem cadastrada ou capture a posição atual, escolha deslocamento e leia a autorização. Teste com locais fictícios ou públicos, não endereços privados.
2. Calcule a rota interna: a linha rosa deve aparecer sobre o mapa, com distância e tempo estimado. Teste limpar a rota, trocar destino e ausência de conexão. O botão Google Maps abre a rota externa somente ao clicar. OSRM/FOSSGIS pode registrar a consulta. Limite de uma solicitação por segundo; sem atualização automática.
3. Selecione um ponto que represente o centro da área. Abra **Mapas offline > Gerenciar regiões > Baixar uma região**. Dê nome, escolha raio (1/3/5/10 km) e detalhe (12/14/15); para primeiro teste, use 1 km e zoom 14. Abra o catálogo oficial de arquivos diários Protomaps e copie o URL HTTPS direto do arquivo .pmtiles. Não precisa baixar o planeta inteiro. Confirme autorização, clique em Baixar região e espere a conclusão. Alternativa: importação de arquivo regional Protomaps compatível já extraído, que cubra toda a área e níveis escolhidos.
4. Clique em **Usar offline**. Com a página já aberta, desconecte a internet (mantenha o Vite local em execução durante este teste). O estilo próprio, simplificado e sem nomes de ruas, deve mostrar a geografia, vias, edifícios, água e os marcadores pessoais. A área limita a câmera; não há fallback automático para rede. Teste a criação e conclusão de missão. Rotas novas ficam indisponíveis no modo offline.
5. Reconecte a internet, teste Voltar ao mapa online, reaplique a região e remova apenas a região. Locais/missões devem permanecer. Teste cancelamento antes da conclusão; região parcial não deve aparecer.
6. Limites de proteção: até 1000 tiles / 50 MiB por região, 8 regiões por navegador, leitura parcial sequencial, sem download em massa dos servidores de tiles online. OPFS exige HTTPS/localhost e suporte do navegador. O mapa offline fica por dispositivo, não no JSON das missões, GitHub ou Firebase. Limpar dados do site pode apagá-lo.
7. A cartografia e as rotas ainda precisam de teste real no navegador. A reabertura completa com aplicativo fechado e sem rede usa o service worker de produção (Fase 11); teste com o procedimento da Fase 12. Se o download direto falhar por CORS ou indisponibilidade, pode-se usar o CLI oficial Protomaps para extrair região e importar o arquivo; não contorne as restrições do provedor.

Fontes: [VersaTiles — termos](https://versatiles.org/terms/), [Protomaps — recorte de arquivo](https://docs.protomaps.com/guide/getting-started), [FOSSGIS — uso e privacidade](https://routing.openstreetmap.de/about.html).

Use dados fictícios para QA; antes de usar dados importantes, faça backup manual. Sincronização automática e proteção de sessão ainda não existem. A gravação depende de Web Locks em contexto seguro (localhost e HTTPS); a reabertura totalmente offline do app depende da Fase 11.

Plano das provas de conceito: [FASE0_SPIKES.md](docs/FASE0_SPIKES.md). Não envie dados reais, senhas ou tokens ao repositório.

### Testar Fase 9 — controle, remapeamento e teclado virtual

**A Fase 8 offline não foi aprovada:** o proprietário informou que aparentemente ainda não funcionou e solicitou avançar. O download/cartografia offline permanece uma pendência explícita a retomar antes da versão 1.0, inclusive junto à Fase 11. Nenhum ajuste da Fase 9 promete resolvê-la.

1. Conecte o Machenike G5 Pro ao PC, abra o WAYPOINT em localhost, clique na página, pressione um botão e solte. Em **Ajustes > Controles**, confira se o controle aparece, o número de botões/eixos e a entrada física. O layout padrão é o Xbox/standard da Gamepad API; se o navegador informar layout não padrão, confira os índices e remapeie com o mouse/teclado. Não é necessário instalar bibliotecas de controle.
2. **View** alterna entre o mapa (mira central) e o painel. Com o mapa em foco, analógico esquerdo move; direito gira/inclina; LT/RT afasta/aproxima; A seleciona o marcador próximo da mira ou o ponto central; X seleciona e leva o foco às ações; Y centraliza (GPS ativo ou Casa, quando disponível); B volta/fecha.
3. Em menus, direcional ou analógico esquerdo move foco, A confirma, B volta, X edita quando há ação contextual, Y cria registro quando disponível, LB/RB troca abas, LT/RT rola listas, Menu abre Ajustes. Não manter A acionado para testar repetição de comandos de navegação: A deve disparar apenas uma vez por pressão.
4. Crie uma missão pelo controle. Ao focar um campo e pressionar A, o teclado virtual aparece; navegue entre letras, acentos, símbolos, cursor, apagar, limpar e Aplicar valor. O texto só é aplicado ao confirmar. Categorias e demais seleções abrem lista própria; datas usam AAAA-MM-DD (com atalho Hoje). Caixas de seleção acionam A. B cancela o modal preservando valor original.
5. **Ajustes > Controles > Configurar controle e teclado**: escolha Menus/Formulários ou Mapa. Cada comando possui entrada principal e alternativa (se disponível). Clique na entrada, solte botões, pressione tecla/botão ou incline eixo, confira a proposta e aplique. Se houver conflito, troca apenas quando mantiver comandos acessíveis. Restaure padrões com confirmação. Preferências são por navegador, em JSON separado; não alteram missões nem são enviadas à nuvem.
6. Teclado físico: Enter, Esc, setas, Tab/Shift+Tab; Q/E abas; F alterna foco; M ajustes; F2 abre editor virtual no campo focado. Mapa: WASD movimento, IJKL inclinação/rotação, +/− zoom, X ações, Y centralização. Digitação física mantém teclas nativas; modificadores Ctrl/Alt/Meta do navegador não são capturados. Os atalhos são remapeáveis.
7. Desconecte o controle ou mude de janela; o aplicativo deve continuar acessível pelo teclado e mouse. Teste USB/Bluetooth e o modo que o navegador reconhece no hardware. A captura com controle não automatiza diálogos do sistema operacional, como seleção de arquivo; para esses casos use teclado/mouse/toque. O restante dos formulários tem editores próprios.
8. Esta entrega foi testada com entradas e motor simulados; o G5 Pro físico, o mapa WebGL real e o navegador do celular ainda exigem validação do proprietário.

### Se o mapa ficar em branco (correção da Fase 7)

O invólucro da cartografia agora define a área absoluta e o elemento do MapLibre ocupa 100% dela, evitando o conflito da regra global `.maplibregl-map`. O mapa se reajusta após o carregamento e mudanças de tamanho.

1. Use a mesma origem localhost e porta do projeto anterior para manter os dados existentes. Não limpe o armazenamento do navegador.
2. Atualize com Ctrl+F5. Verifique se aparecem ruas, etiquetas e atribuição do provedor.
3. Se ainda estiver em branco, abra **Buscar no mapa > Diagnóstico do mapa**. Confira o provedor, tamanho da área e canvas, estilo, tiles e quantidade de erros. Clique em Reajustar mapa. O estado dos tiles não comprova sucesso visual; erros de rede continuam visíveis.
4. Informe esses indicadores, sem coordenadas, endereços, URLs com chaves ou outros dados pessoais. Não é necessário ativar GPS para testar o mapa.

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
| [MAPAS_OFFLINE.md](docs/MAPAS_OFFLINE.md) | MapLibre, VersaTiles, GPS, rotas e downloads legais |
| [ROADMAP.md](docs/ROADMAP.md) | Fases, critérios de saída e dependências |
| [PLANO_TESTES.md](docs/PLANO_TESTES.md) | Matriz de QA e verificação manual |
| [DECISOES.md](docs/DECISOES.md) | Decisões aprovadas, propostas, exclusões e pendências |
| [PROGRESSO.md](docs/PROGRESSO.md) | Handoff atualizado a cada sessão |
| [REFERENCIAS.md](docs/REFERENCIAS.md) | Pontos de partida para verificar documentação oficial |

## Retomar outro dia ou em outra ferramenta

Use `PROMPT_RETOMADA.md`. A fonte de verdade será o estado real dos arquivos, Git e documentação neste repositório. Não dependa de uma conversa anterior.

## Custos

**R$ 0 de implantação e R$ 0 mensais, obrigatoriamente.** Firebase Spark e subdomínio gratuito; nenhum plano pago, serviço que cobre excedentes ou infraestrutura doméstica obrigatória. Se uma integração não puder cumprir o requisito gratuitamente, interrompa apenas essa integração, registre o problema e apresente opções antes de alterar o escopo.

### Testar Fase 10 — transferência segura entre dispositivos

**Alternativa provisória, sem nuvem.** Os termos do Firebase Hosting/Realtime Database remetem aos termos das APIs Google, com requisito de idade/capacidade legal para contratar. Nenhum SDK, conta, projeto ou configuração Firebase foi criado. A opção de sincronização automática e autenticação permanece pendente de definição. Consulte https://firebase.google.com/terms e https://developers.google.com/terms/.

1. No PC, abra Ajustes > Transferência entre dispositivos > Exportar arquivo. Escolha uma frase-senha longa e exclusiva (mínimo 12 caracteres) e confirme. Guarde a senha separadamente; ela não é salva pelo WAYPOINT e não há recuperação.
2. Copie o arquivo `.waypoint` para outro dispositivo com esta mesma versão do aplicativo, por um meio privado de sua escolha. Na tela Ajustes desse dispositivo, importe o arquivo, informe a senha, analise a prévia e confirme. Nenhum registro é alterado antes da confirmação.
3. Em uma instalação vazia, as missões/locais devem ser recuperados. Altere o título de uma missão em um dispositivo e a prioridade em outro; exporte o segundo, importe no primeiro. Confira a união dos campos. Exporte o resultado e importe nos outros dispositivos.
4. Altere o mesmo título para dois valores diferentes nos dois dispositivos; exporte/importa para visualizar o conflito e escolher o valor. Reimporte o mesmo arquivo e confira que não duplica missões. Teste uma senha incorreta e um arquivo inválido; nenhum deve gravar dados.
5. A troca é manual. Não há login, upload, servidor, sincronização em segundo plano ou confirmação remota. Prefira trocar o resultado conciliado logo após editar: até quatro bases recentes são guardadas localmente. Se não houver ancestral conhecido após uma importação, a operação é bloqueada em vez de arriscar restaurar dados antigos. Dados locais continuam em JSON não cifrado, com a proteção do perfil do navegador. Arquivo de transferência não deve ir ao Git.
6. O navegador exige contexto seguro (localhost ou HTTPS), Web Crypto, Web Locks e espaço em LocalStorage. O seletor nativo de arquivos pode exigir mouse, toque ou teclado físico. O shell offline e a retenção foram implementados na Fase 11; a validação física continua pendente.

### Testar Fase 11 — instalar o WAYPOINT e abrir offline

**Não use `npm run dev` para testar o Service Worker**: em desenvolvimento ele não é registrado. Para usar os dados que você já tem no navegador, mantenha exatamente a mesma origem (por exemplo, `http://localhost:5173`; não troque por 127.0.0.1, outro protocolo ou outra porta).

1. Pare o servidor anterior com Ctrl+C. Atualize os arquivos do projeto sem apagar a pasta `.git` ou os dados do site. No PowerShell:

   ```powershell
   npm.cmd ci
   npm.cmd run verificar
   npm.cmd run preview -- --port 5173 --strictPort
   ```

2. Abra `http://localhost:5173/` no perfil de navegador em que usava o WAYPOINT. Ajustes > Instalação e uso offline. Aguarde a mensagem de aplicativo preparado. Se o botão de instalação estiver disponível, clique; caso contrário use o menu do navegador para instalar/adicionar à tela inicial (disponibilidade varia).
3. Com dados fictícios, crie uma missão e um local; confirme que são salvos. Feche todas as janelas, desconecte a rede e **pare o servidor preview**. Abra o WAYPOINT instalado ou o mesmo endereço no mesmo perfil. A página, calendário, missões, categorias, locais e ajustes devem abrir sem servidor nem internet. Crie/edite uma missão, feche e reabra. Essa é a validação física do shell, separada do mapa.
4. Para testar mapa offline, volte à rede e siga a seção de regiões da Fase 8. Depois de baixar/selecionar a região, repita o teste de reabertura sem rede. Sem região ativa, o app mostra aviso e permite selecionar uma região previamente salva. Busca e rotas novas dependem da rede; o Service Worker não baixa nem faz cache de tiles externos.
5. Para atualizar, gere um novo build com o servidor preview disponível. Se Ajustes indicar nova versão preparada, salve os formulários, feche todas as janelas antigas e reabra. Sem atualização forçada nem exclusão de dados pessoais. Se o cache for removido pelo navegador, prepare novamente online. Em caso de falha persistente, use as ferramentas do navegador para desregistrar somente o Service Worker e reabrir online; não limpe o LocalStorage.
6. Ao voltar ao modo dev, use uma porta de desenvolvimento distinta (não compartilha o mesmo LocalStorage) ou desregistre apenas o Service Worker na origem original e feche todas as janelas antes de iniciar Vite dev. Nunca limpe os dados do site para atualizar.
7. Celular: o acesso por IP local HTTP não satisfaz o contexto seguro de PWA/Web Locks/GPS. É necessário disponibilizar o build numa origem HTTPS compatível, ou localhost no próprio aparelho. A avaliação de hospedagem da Fase 12 está em docs/HOSPEDAGEM.md; não há link público nesta entrega.

### Backup e retenção

- Ajustes > Backup > Exportar backup JSON: arquivo privado **sem criptografia**, contém o domínio (inclusive coordenadas de locais); não é enviado à nuvem, não coloque no Git. Para transportar dados protegidos por senha, use a transferência criptografada.
- Ajustes > Backup > Restaurar backup: importe JSON gerado pela Fase 11, analise a contagem de registros, confirme explicitamente. Isso substitui o conjunto de dados local e reinicia a fila/base da transferência. Antes, exporte o conjunto atual para guardá-lo, quando possível. A restauração também funciona sobre envelope corrompido; nunca sobrescreve versão futura não suportada, e falhas de quota/concorrência conservam o original. Mapas baixados, remapeamentos por dispositivo, GPS ao vivo, logs e histórico da fila não fazem parte do backup.
- Histórico e ocorrências concluídas/encerradas expiram após 90 dias; lixeira após 30 dias. Não remove missões únicas, modelos de séries, locais ativos ou pendências por idade. A limpeza ocorre na abertura/uso e na gravação; não executa com todas as janelas fechadas. Cursor de séries evita que as ocorrências antigas sejam geradas de novo. Não faça downgrade para versões anteriores após a criação do cursor.
- Por privacidade, ao expirar registros também se descartam as bases antigas e compacta-se a fila como estado atual; não é confirmação remota. Arquivo de transferência sem ancestral em comum será recusado para evitar ressurreição. Se os dispositivos perderem a base comum, guarde backups de todos, escolha conscientemente o estado que deseja conservar e use a restauração explícita para recomeçar; não há mesclagem segura automática nesse caso. Arquivos já exportados ficam sob sua guarda e não são apagados pelo app.
- Ajustes > Diagnóstico local: até 20 códigos técnicos e datas; sem conteúdo de missões, endereços, senhas ou URLs. Nenhum envio externo.

Testes: `npm run verificar` executa tipagem, lint, formatação, Vitest, build/precache e testes Node que simulam o worker (arquivos reais do build, navegação sem rede, atualização interrompida e terceiros não cacheados). Não são prova de instalação física em Windows/Android/iOS.
