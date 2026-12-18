# WAYPOINT

Aplicativo pessoal de organização da rotina por missões georreferenciadas. Especificação inicial 1.0 — 17/12/2026.

O projeto possui fundação, interface, núcleo local e **missões, locais, categorias, recorrências, calendário mensal, mapa real online, GPS opcional, rotas e regiões offline (Fase 8, em validação)**. Dados em JSON no LocalStorage; cartografia baixada em OPFS. Controle completo, sincronização, backup e PWA instalável ainda pendentes. Estado detalhado em [PROGRESSO.md](docs/PROGRESSO.md).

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
7. A cartografia e as rotas ainda precisam de teste real no navegador. A reabertura completa com aplicativo fechado e sem rede depende do service worker da Fase 11; o modo offline desta entrega pressupõe app já carregado. Se o download direto falhar por CORS ou indisponibilidade, pode-se usar o CLI oficial Protomaps para extrair região e importar o arquivo; não contorne as restrições do provedor.

Fontes: [VersaTiles — termos](https://versatiles.org/terms/), [Protomaps — recorte de arquivo](https://docs.protomaps.com/guide/getting-started), [FOSSGIS — uso e privacidade](https://routing.openstreetmap.de/about.html).

Use dados fictícios para QA; antes de usar dados importantes, considere que backup manual, sincronização e proteção de sessão ainda não existem. A gravação depende de Web Locks em contexto seguro (localhost e HTTPS); a reabertura totalmente offline do app depende da Fase 11.

Plano das provas de conceito: [FASE0_SPIKES.md](docs/FASE0_SPIKES.md). Não envie dados reais, senhas ou tokens ao repositório.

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
