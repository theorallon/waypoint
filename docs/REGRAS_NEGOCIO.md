# Regras de negócio

Aprovado = decisão expressa. Recomendação = comportamento complementar sugerido, revisar se for necessário antes de implementar.

## Missões

1. Criar uma missão exige título e categoria de missão. Localização é opcional. Prioridade baixa/normal/alta (padrão normal recomendado). Estado principal pendente ou concluída.
2. Com checklist não vazio, marcar o último item conclui automaticamente. Com checklist vazio, conclusão manual recomendada; não considerar `every([])` motivo de conclusão automática. Checklist parcial não conclui. Registrar instante/histórico de conclusão de forma idempotente.
3. Reabrir missão: recomendado permitir desfazer conclusão (desmarcar item ou botão Reabrir quando sem checklist); atualizar estado e conclusão de modo coerente sem duplicar histórico. Confirmar regra para acréscimo/remoção de itens em missão concluída.
4. Prioridade afeta destaque/ordenação, não gamificação. Proposta: atrasadas/hoje primeiro, prioridade alta antes da normal/baixa, estabilidade por data/ID; filtros disponíveis. Não ocultar missão sem local da lista geral.
5. Prazo opcional; opções rápidas sem prazo, hoje, amanhã, em 7 dias e data personalizada. Recomenda-se interpretar prazo sem hora até o fim daquele dia local. Não gerar atraso em missão concluída, futura ou sem prazo.
6. Ao vencer: comportamento configurável. Manter pendente (exibe atraso) ou encerrar como não realizada. Encerramento/metadado não é um terceiro estado principal nem falso registro de conclusão. Proposta: excluir das listas ativas se encerrada e registrar no histórico sem marcá-la concluída.
7. Título, categoria, checklist, prazos, vínculo e regras são editáveis. Não apagar automaticamente a definição de uma missão ativa. Exclusão explícita vai à lixeira.
8. Missão pode ser criada a partir de um local (vínculo preselecionado) ou de um dia do calendário (data preselecionada). A seleção é sugestão editável. Campos e erro devem funcionar com teclado, toque e controle.

## Recorrência: duas modalidades distintas

**A. Repetição de ocorrências.** Uma missão modelo cria ocorrências por dia programado. Ex.: estudar todos os dias de 17 a 26/12 inclusive = dez ocorrências distintas. Cada ocorrência tem seu próprio estado/checklist. Concluir o primeiro dia não conclui os dias futuros. Configuração diária, dias específicos da semana e data final opcional. Proposta: cálculo por datas de calendário, início e fim inclusivos.

**B. Período de atividade.** Uma missão única fica disponível do início ao fim (ex.: organizar documentos durante dez dias). Não cria um checklist nem conclusão nova a cada dia. Pode ser concluída uma única vez durante o período. Antes do início, está agendada; depois do fim, aplica política de atraso.

**Perda de uma ocorrência.** Por missão, selecionar: manter ocorrência atrasada pendente ou registrar não realizada e seguir à próxima. A regra de próxima data não depende de ter concluído a anterior. A passagem de tempo deve funcionar mesmo que o app fique fechado/offline: reconciliar ao abrir e após reconexão. IDs de ocorrências determinísticos impedem duplicação.

**Decisões complementares:** janela de materialização, regra de alterações da recorrência e prazos individuais, edição de uma ocorrência isolada e reabertura, dias inclusivos, timezone, ocorrências não realizadas x missão ativa. Confirmar comportamento quando a política de atraso e de ocorrência perdida poderiam se aplicar simultaneamente. Proposta: política de perda governa a ocorrência, prazo da missão governa evento único; interface explica claramente. Registrar escolhas antes de codificar.

## Calendário mensal

- Consultar missões com data de início/prazo e ocorrências programadas em uma projeção comum, sem banco duplicado.
- Mostrar dia selecionado, voltar/avançar mês; indicação visual/textual de tarefas pendentes/concluídas/atrasadas nesse dia.
- Para intervalo ativo, indicar que se trata da mesma missão (faixa/dias, sem duplicar).
- Missões sem data ficam na lista geral, não forçar uma data no calendário. Visualizações semanal/diária ficam para expansão.

## Locais e categorias

- Local fixo é permanente, com coordenadas e categoria. Marcador existe sem missões. Ponto temporário vinculado a compromisso específico não deve se tornar automaticamente local fixo; esconder/arquivar quando não fizer mais sentido, conforme política definida.
- Cada missão possui uma categoria de missão, distinta de categoria de local. Pode se referir a um local específico, uma categoria de local ou nenhum. Ao selecionar local Mercado A, mostrar suas tarefas específicas e missões da categoria Mercado. Mercado B mostra as mesmas tarefas de categoria. Marcar item/concluir em um ponto altera a mesma missão em todos os lugares.
- Se um POI do mapa tiver categoria de mercado/farmácia reconhecida pelo provedor, a intenção é exibir as tarefas da mesma categoria também nele. Fazer isso somente com dados de categoria confiáveis/licenciados e sem duplicar/criar local fixo automaticamente. Na falta de classificação, oferecer marcação manual. Validar disponibilidade em zoom e offline.
- Editar nome/posição/categoria do local atualiza marcadores e vínculos por ID (sem duplicar campos em todos os registros). Local arquivado não aparece como ativo; preservar referência e snapshot históricos. Ao excluir/arquivar local com missões pendentes, oferecer reatribuir, retirar localização ou cancelar operação; não apagar missões em cascata silenciosamente.
- Para mudar casa, o usuário altera o local identificado como residência principal. Preservar dados históricos de missões já concluídas no local anterior (política de retenção 90 dias). Proposta: permitir que local anterior seja arquivado e novo local definido como Casa, ou alteração da posição com snapshot histórico; confirmar estratégia.
- Categorias personalizáveis com nome/ícone/cor. Se apagar categoria usada, não deixar IDs inválidos; propor reclassificação ou arquivamento. Não obrigar cadastro de residência/cidade.
- Ícones na v1. Não criar upload, URL de imagem ou sincronização de mídia agora.

## Histórico e lixeira

Retenção aprovada: histórico de missões 90 dias, lixeira 30 dias. Sem serviço agendado pago; a limpeza ocorre ao abrir/usar/sincronizar, logo pode ocorrer depois desses prazos quando o app ficar fechado. Não excluir histórico antes de completar o período definido. Remoção sem rede deve entrar na fila de sync. Não apagar ocorrências ativas nem modelo recorrente por idade. Restauração válida da lixeira retorna o registro original com ID estável, reconcilia referências e detecta conflitos. Após expiração, remover conteúdo recuperável sem permitir ressurreição por dispositivo antigo. Backups manuais são independentes, podem conter dados históricos exportados e ficam sob responsabilidade do usuário.

## Dados e segurança

- Toda ação que altera domínio deve persistir e validar antes de relatar sucesso. Sem rede, continue usando os dados locais; nunca exigir GPS para missões ou calendário.
- Se a localização atual estiver ativa, indicador visível; uma captura pontual para cadastro registra um único ponto confirmado. Não registrar percurso.
- Se não houver permissão ou precisão adequada, avisar e oferecer entrada manual. Não salvar coordenadas inválidas.
- Backup manual e importação nunca incluem credenciais administrativas ou mapas. Confirmar restauração/mesclagem para evitar perda do estado atual; oferecer backup manual antes de importação destrutiva. Ver detalhes no documento de sincronização.

## Implementação inicial de missões (Fase 4)

Detalhamento técnico e decisões reversíveis em DECISOES.md. Serviços de domínio em `src/funcionalidades/missoes/regras.ts` usam data local sem hora, revisão por missão e histórico dentro da mesma transação; formulário captura a revisão de abertura para rejeitar edições antigas. Exclusão não afeta histórico, restauração não duplica ID. Recorrência e purge físico não implementados.

## Implementação de locais e categorias (Fase 5)

`locais/regras.ts` concentra validação, revisão, integridade, arquivamento e restauração. Os mesmos registros de missão são selecionados por `correspondeLocal`; selecionando um local ativo, são incluídas as missões específicas e da categoria, sem replicar dados. Em local arquivado, somente os vínculos específicos continuam na projeção. A categoria pode existir antes do local. O filtro de categoria de local inclui também missões específicas dos locais pertencentes a ela. Alterar categoria do local muda a associação derivada, sem alterar IDs das missões.

As decisões complementares (Casa, temporários, arquivamento com destino explícito, exclusão e restauração protegidas) constam de DECISOES.md. Não se elimina histórico ao arquivar ou excluir local/categoria. Limpeza física das retenções segue na Fase 11.

## Implementação de recorrências (Fase 6)

A série guarda dados compartilhados e checklist modelo. Ocorrências persistidas possuem data programada, revisão, estado e checklist próprio. `missoesNoDia`, projeção de próxima data e lista geral acessam estes registros, sem criar novas entidades no calendário. Futuro é calculado, não persistido nem concluível; a reconciliação local ao abrir/usar materializa datas devidas e registra perda conforme a política da série. Missão única com intervalo é a mesma missão durante todos os dias. Seguem as decisões específicas de edição, restauração e limite de retroatividade em DECISOES.md. O ciclo de retenção/purge na Fase 11 deve prevenir recriação de ocorrências antigas.
