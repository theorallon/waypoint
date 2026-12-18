# Mapas, GPS, rotas e regiões offline

## Implementação da Fase 8 (substitui propostas de provedor abaixo)

VersaTiles/Photon é o provedor online atual, sem chave, sem conta, uso pessoal leve; não usar tiles online para downloads. A integração pública OpenFreeMap foi removida após revisão dos termos; MapTiler era a escolha inicial, porém não é necessário nesta entrega. O mapa continua MapLibre. Roteamento interno OSRM/FOSSGIS, somente mediante autorização; limite 1 pedido/s e sem rota offline. Documentação oficial: https://versatiles.org/terms/ e https://routing.openstreetmap.de/about.html.

O download regional consulta somente arquivo diário oficial Protomaps (https://docs.protomaps.com/guide/getting-started), ou aceita arquivo regional importado. Leitura Range limitada; até 1000 tiles, 50 MiB por região, 8 regiões por dispositivo. OPFS com manifesto JSON; nenhuma modificação no armazenamento das missões. Estilo offline próprio sem glifos/sprites remotos, portanto sem nomes de vias; marcadores pessoais permanecem. Ativação manual e mapa limitado à área; PWA fechada offline em Fase 11. Testes automáticos simulados; validação online e OPFS físico necessária. Os itens abaixo são o planejamento original, não alegações de recursos testados.

## Direção originalmente aprovada

MapLibre GL JS renderiza mapa geográfico real; MapTiler Cloud é fornecedor online aprovado, disponível via chave pública gratuita autorizada. Fase 7 usa OpenFreeMap como alternativa reversível padrão sem chave; não há garantia de serviço ou direito de download em massa. Estilo 2D com opção de inclinação e rotação, marcadores personalizados com ícone/cor, painel de missões e detalhes. O mapa não é um desenho de cidade fictícia na aplicação final. O rascunho usava geometria ilustrativa apenas para composição de tela.

## Cadastro e GPS

Em ambos os formulários (local e missão), disponibilizar quatro caminhos:

1. Usar minha localização atual, captura pontual autorizada.
2. Selecionar ponto manualmente (mouse/toque/controle/cursor) no mapa e confirmar.
3. Colar link Google Maps: validar URL, tentar reconhecer coordenadas de formatos confiáveis e mostrar prévia; links curtos podem requerer rede/resolução e não há garantia de extração. Não confundir centro do viewport com ponto do estabelecimento. Oferecer ajuste manual.
4. Buscar endereço/estabelecimento com serviço gratuito compatível, mostrar resultado para escolher. Não obrigar busca online se a rede estiver indisponível.

Geolocation API: GPS contínuo desativado por padrão, ativa manualmente, indicador persistente visível e botão para desligar. Atualizações somente enquanto app ativo; cancelar watchers ao desligar/desmontar. GPS atual é efêmero/local, não sincronizar histórico/posição. Captura pontual independente, com permissão; guardar somente coordenada confirmada de local/missão. Mostrar precisão e falha quando pertinente (permissão negada, timeout, indisponibilidade). Centralizar ao abrir pela posição atual se GPS ativo; sem GPS, última região visualizada por dispositivo. Proposta de primeira abertura: escolher área manualmente, sem pedir cidade/residência obrigatória; GPS opcional. Não recapturar automaticamente se estiver desligado. GPS offline depende de dispositivo, navegador e precisão; não prometer disponibilidade.

## Marcadores e camadas

- Local fixo sempre no mapa na área correspondente, mesmo sem missões. Local temporário por missão, e marcador de posição quando GPS ativo.
- Vínculo via categoria de local: todos os locais cadastrados com aquela categoria apresentam a mesma missão. Avaliar POI real de mercado/farmácia reconhecido pelo provedor, com classificação confiável e atribuição (não enriquecer listas com coleta não licenciada).
- Filtros de categorias/locais/missões a partir da UI e agrupamento conforme zoom se necessário. Marcadores acessíveis pelo controle e teclado, além de mouse/toque. Ícones customizados por categoria, sem fotos na v1.

## Rotas

Requisito v1: oferecer duas opções — mostrar rota interna e abrir Google Maps. A rota interna precisa de serviço de roteamento (MapLibre não calcula). Exibir geometria, distância, estimativa de tempo e origem/destino confirmados. Se GPS estiver desligado, permitir origem escolhida manualmente (proposta), ou ativação pontual, sem obrigação de rastreamento. Evitar envio de coordenadas sem necessidade e explicar quando consulta usa terceiro. Validar modo de deslocamento, cotas, licenças, cobertura e uso no browser; comparar MapTiler Routing (se houver oferta gratuita que atenda), openrouteservice e outras opções gratuitas oficiais. Nenhum candidato escolhido definitivamente. Não incluir chave secreta no frontend, não contratar proxy. Roteamento offline e navegação por voz não são escopo obrigatório; novas rotas internas dependem de conexão. Botão Google Maps abre rota externa, deixando navegação para serviço externo.

## Download de regiões offline — requisito obrigatório com validação crítica

O fato de MapTiler ser provedor online não autoriza baixar tiles em lote. Termos oficiais do MapTiler Cloud restringem exportação/download excessivo sem acordo. **Não construir downloader em massa contra MapTiler Cloud** e não presumir que cache temporário equivale a mapa baixável. Proposta: usar fonte de dados cartográficos aberta/licenciada para distribuição offline, gerar/obter pacote regional PMTiles de forma autorizada, MapLibre + protocolo PMTiles e armazenamento OPFS por dispositivo. Avaliar Protomaps e alternativas legais, não copiar dados proprietários. PMTiles é formato de armazenamento/entrega, não licença, provedor automático ou garantia de download local.

### Prova de conceito (alta prioridade)
- Localizar fonte de dados, licenças, atribuição, datas/atualização e formato. Confirmar direito de recortar, redistribuir e baixar offline, sem custo. Incluir licença e atribuição de mapas; não utilizar inventários/serviços pagos.
- Avaliar como usuário seleciona área, zoom máximo/detalhe e tamanho estimado; opção inicial de região predefinida ou importação/download autorizado pode ser proposta para aprovação se seleção dinâmica inviável. Definir distribuição (hospedagem/pacote gratuito compatível com limites), sem sobrecarregar Firebase RTDB ou armazenamento.
- Testar leitura de um pacote real permitido no MapLibre, inclusive sprites, glyphs/fontes e style JSON; não depender de recursos remotos ausentes na área offline.
- Testar capacidade OPFS, disponibilidade em navegadores e PWA alvo, persistência depois fechar/reabrir, quota/limpeza do navegador, cancelamento, falhas parciais e recuperação. Não usar LocalStorage para binários/mapas.
- Exibir seleção de região, tamanho/estado, confirmar download, progresso/erro, listar e remover regiões quando possível. Proteger dados do usuário; não enviar mapas para cloud nem divulgar regiões privadas.
- Ao ficar offline, trocar para fonte autorizada de área disponível sem travar dados. Sem área baixada, manter shell, lista, calendário e coordenadas salvas, com feedback explícito. Fora da área/zoom suportado, informar indisponibilidade.
- Demonstrar pacote legal 100% grátis funcionando offline e estimar custo de distribuição/tráfego a partir de dados de teste. Se não houver solução compatível, **registrar bloqueio e voltar ao proprietário para decidir alternativa gratuita**; não remover silenciosamente requisito nem migrar serviço pago.

## Matriz de funcionamento offline

| Recurso | Offline |
|---|---|
| Abrir PWA após instalar/cachê autorizado | Sim, sujeito à persistência do navegador |
| Missões/checklists/prazos/recorrências/locais/categorias/calendário/configurações | Sim, dados locais |
| Sincronização Firebase | Enfileira até reconectar |
| GPS pontual/atual | Possível conforme dispositivo, sem garantia |
| Nova busca online / resolução de links curtos / nova rota interna | Não garantido, indicar indisponibilidade |
| Mapa em região baixada | Sim, após prova de conceito |
| Mapa de região não baixada | Não garantido |
| Abrir Google Maps | Depende do app/serviço externo e conexão |

Não exigir localização atual para abrir ou usar qualquer funcionalidade que não dependa dela. Sem histórico de percurso, sem rastreamento em segundo plano.

A instância pública OpenFreeMap não equivale a uma licença de download de tiles em lote. O projeto fornece também arquivos de planeta em MBTiles/PMTiles; avaliar recortes/formatos/infraestrutura para a Fase 8, sem inferir que um download regional pequeno existe ou funciona no navegador.
