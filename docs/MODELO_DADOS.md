# Modelo lógico de dados JSON

O modelo abaixo é a especificação lógica; a Fase 3 implementa o esquema inicial em `src/nucleo/dados/contratos.ts`, com envelope em `envelope.ts`. Regras de negócio operacionais serão fechadas nas suas fases. Campos em português sem acentos. Revisar tipos e restrições com DEV/DBA antes de codificar. Usar objetos indexados por ID para facilitar atualização parcial no Realtime Database; validar JSON por Zod na leitura/importação e por regras na nuvem quando aplicável.

## 1. Estrutura principal

```json
{
  "versaoEsquema": 1,
  "missoes": {},
  "locais": {},
  "categoriasMissoes": {},
  "categoriasLocais": {},
  "recorrencias": {},
  "ocorrencias": {},
  "historico": {},
  "lixeira": {},
  "configuracoes": {},
  "controles": {}
}
```

Remoto sob um caminho de proprietário autenticado (por exemplo `/usuarios/{uid}/dados`); regras limitadas ao UID autorizado. Campos específicos de sincronização/filas e preferências locais não precisam ser copiados no backup ou enviados como dados de domínio. Estrutura de envelope local sugerida: versão, UID/identificador de namespace, dados, operações pendentes, revisão/base de mesclagem e preferências locais. Mantenha apenas metadados de segurança/sync estritamente necessários; não armazenar senhas/tokens no JSON de domínio.

## 2. Relações

| Coleção | Ligação lógica |
|---|---|
| missoes | categoriaId (categoriasMissoes) obrigatório; vinculo opcional (localId, categoriaLocalId ou nenhum); recorrenciaId opcional |
| locais | categoriaId (categoriasLocais); coordenadas; tipo fixo/temporario |
| recorrencias | pertence a uma missão; regra temporal e fim opcional |
| ocorrencias | referencia missaoId + chave determinística por data/instância; status e checklist próprios; apenas para repetição de ocorrências |
| historico | registros de conclusão/expiração e snapshot necessário para reter título, categoria e local históricos |
| lixeira | tipo, ID, conteúdo recuperável até expirar, metadados de exclusão |
| configuracoes / controles | preferências e mapeamentos; separar valores de dispositivo de valores globais |

O calendário não é coleção duplicada. Locais exibem missões específicas e de sua categoria; são consultas derivadas. Se a missão não tem local, aparece na lista geral e calendário quando datada, não como marcador.

## 3. Missão (proposta de contrato)

| Campo | Tipo / regra |
|---|---|
| id | string UUID estável, gerado offline |
| titulo | string não vazia, obrigatório |
| descricao | string opcional |
| categoriaId | ID válido em categoriasMissoes |
| vinculo | união discriminada: nenhum / local / categoriaLocal |
| prioridade | baixa, normal, alta; padrão normal sugerido |
| status | pendente ou concluida |
| checklist | objeto indexado por ID: titulo, concluido, ordem |
| dataInicio, dataPrazo | data local YYYY-MM-DD ou ausente; hora opcional a validar |
| recorrenciaId | ID opcional; modo de período ativo pode ser modelado com datas de início/fim na missão |
| politicaAtraso | manterPendente ou encerrarNaoRealizada |
| politicaOcorrenciaPerdida | manterPendente ou registrarESeguir |
| encerramento | metadado opcional: expirado/naoRealizado, data; não adicionar terceiro status principal |
| criadaEm, atualizadaEm | instantes ISO UTC |
| concluidaEm | instante quando concluída/ausente ao reabrir, com histórico coerente |
| revisao | controle de concorrência/sync proposto (não depender apenas de timestamps) |

Exemplo ilustrativo (IDs fictícios):

```json
{
  "id": "missao-exemplo-001",
  "titulo": "Fazer compras",
  "descricao": "Compras da semana",
  "categoriaId": "cat-compras",
  "vinculo": {
    "tipo": "categoriaLocal",
    "categoriaLocalId": "cat-mercado"
  },
  "prioridade": "alta",
  "status": "pendente",
  "checklist": {
    "item-001": {"titulo": "Leite", "concluido": false, "ordem": 0},
    "item-002": {"titulo": "Pao", "concluido": false, "ordem": 1}
  },
  "dataPrazo": "2026-12-20",
  "politicaAtraso": "manterPendente",
  "politicaOcorrenciaPerdida": "registrarESeguir",
  "criadaEm": "2026-12-17T15:00:00Z",
  "atualizadaEm": "2026-12-17T15:00:00Z",
  "revisao": 1
}
```

Vínculos possíveis: `{"tipo":"nenhum"}`, `{"tipo":"local","localId":"loc-001"}`, `{"tipo":"categoriaLocal","categoriaLocalId":"loc-cat-001"}`. Local temporário pode ser um registro associado à missão ou uma coordenada própria sob contrato equivalente; preferir forma que não crie marcadores permanentes órfãos. Decisão final antes de implementar. Não duplicar conteúdo da missão por marcador. Não usar `null` sem regra de serialização bem definida: no RTDB, chave em null pode significar remoção; normalizar ausências.

## 4. Local

```json
{
  "id": "loc-exemplo-001",
  "nome": "Mercado A",
  "tipo": "fixo",
  "categoriaId": "cat-mercado",
  "coordenadas": {"latitude": 0.0, "longitude": 0.0},
  "icone": "shopping-cart",
  "cor": "#63E5D7",
  "descricao": "Local ficticio de teste",
  "criadaEm": "2026-12-17T15:00:00Z",
  "atualizadaEm": "2026-12-17T15:00:00Z",
  "revisao": 1
}
```

0,0 é dado de teste, não o endereço de ninguém. Coordenadas obrigatórias em locais salvos; latitude -90..90 e longitude -180..180, números finitos; endereço, URL Maps e descrição opcionais; `arquivadoEm` opcional. Ícone/cor podem vir da categoria e permitir override. Casa identificável sem exigir endereço de cadastro pessoal; mudança de casa deve preservar snapshots históricos pelo período de retenção. Sem favorito ou imagem v1.

## 5. Categorias separadas

`CategoriaMissao` e `CategoriaLocal`: id, nome, icone, cor, revisão e timestamps. Regras: título/nome não vazio, cor hexadecimal válida, ícone de catálogo Lucide conhecido, identidade estável; decidir política de nomes duplicados e exclusão de categoria referenciada (proposta: impedir exclusão direta até reclassificar registros, com opção Arquivar). Categorias iniciais ilustrativas e configuráveis:

- Missões: cozinha, limpeza, roupas, compras, cuidados, pessoal, trabalho, estudos, música, treino, lazer, outros.
- Locais: residência, trabalho, escola, academia, mercado, farmácia, estúdio, outros.

A lista inicial é ilustrativa; o usuário cria e modifica suas próprias categorias.

## 6. Recorrências e ocorrências

| Modo | Campos propostos |
|---|---|
| Única | Sem recorrenciaId; datas opcionais |
| Repetição diária | tipo: diaria; dataInicio obrigatória; dataFim opcional |
| Repetição em dias da semana | tipo: semanal; diasSemana (0..6 com convenção explicitada); início; fim opcional |
| Repetição por período | tipo diária/semanal com dataInicio e dataFim finita ou número de dias convertido para dataFim |
| Período de atividade | missão única com início e fim; não gerar ocorrências |

`Ocorrencia`: id determinístico (por exemplo missaoId + data programada), missaoId, dataProgramada, dataPrazo, status, checklist individual, concluidaEm, encerramento opcional, versão da regra/revisão. Gerar em janela limitada ou derivar sob demanda; não materializar recorrências infinitas; não duplicar após recarga nem sync. Decidir, antes da implementação, como alterações de regra afetam ocorrências futuras e já concluídas. Instantes UTC para eventos; datas sem horário interpretadas no fuso do calendário (proposta: fuso local do usuário, configurável se necessário, sem exigir cidade), evitar `new Date("YYYY-MM-DD")` com deslocamento de dia. Usar date-fns e testes em viradas de mês, ano, fuso e fevereiro.

## 7. Histórico, lixeira e sincronização

- Histórico de conclusões/não realizacoes: tipo de evento, ID de missão/ocorrência, data UTC, snapshot mínimo de título/categoria/local necessário para histórico. Retenção 90 dias para registros históricos; não apagar definições ativas/recorrências ou ocorrências ainda pendentes.
- Lixeira: registro excluído com tipo, ID, conteúdo recuperável, excluidoEm, expiraEm 30 dias; restauração consciente. Não duplicar registro original e lixeira em listas ativas.
- Após purge, manter apenas marcador de exclusão/revisão estritamente necessário ao controle de dispositivos antigos (sem conteúdo pessoal) ou exigir rebase para impedir ressurreição. Escolher estratégia e testar antes de sync.
- Proposta sincronização: operações com opId, entidade, registroId, revisão-base, campos alterados, valores necessários/base, criação local e estado de confirmação. Mesclagem por campo/grupo atômico, conflitos em alterações divergentes da mesma propriedade e exclusão vs edição. Veja SINCRONIZACAO_SEGURANCA.
- Validação de referências, IDs, enums, limites e migração em toda importação. Determinar tamanho máximo real do LocalStorage (incluindo fila), lidar com quota e preservar último snapshot válido.

## 8. Configurações

Globais candidatas: categorias, preferências de prazos/retenção (90/30 dias aprovados como padrão; alteração futura a decidir), mapeamentos compartilháveis. Locais por dispositivo: GPS ativo (desligado por padrão, não persistir posição ao vivo), região/zoom/rotação, mapas baixados, estado de conexão, modo de entrada, fila pendente e dados de autenticação gerenciados pelo SDK. Decidir quais controles são por dispositivo antes de sincronizar, sem misturar configurações incompatíveis.

## 9. Contratos efetivamente implementados na Fase 3

- IDs UUID (exemplos anteriores com nomes legíveis são meramente ilustrativos e não passam no schema); ocorrência usa `missaoId:dataProgramada`. Datas de calendário ISO válidas; instantes UTC ISO; dias semana domingo=0, sábado=6.
- Campos nomeados conforme código estrito Zod; configuração global inicial aceita casaId/fusoHorario, controles aceita mapas opcionais de teclado/controle. A definição de catálogos e regras de edição de domínio continua pendente; tipo de local temporário é registro com coordenadas e vínculo, sem ciclo de vida automático nesta fase.
- Envelope: versaoEnvelope, namespace, revisaoLocal, idVersao opcional na ausência de gravação, dados, operacoesPendentes. Operação agrupa mudanças de um comando em uma escrita única; o ID de versão previne ABA após recarga. Não equivale a revisão do servidor. O conteúdo anterior/posterior é validado pelo contrato de cada coleção. A Fase 10 fechará o protocolo de envio, merge/ACK e redução de fila.
- Metadados de revisão/timestamps do registro devem ser atualizados pelos serviços de domínio das fases seguintes. Não há exclusão/purge, conclusão, sync ou exportação nesta etapa.
- Espaço de nomes de demonstração separado; produção inicial deve receber seu próprio namespace e futura vinculação segura ao UID. Não usar a demonstração como base real.

## 10. Implementação de recorrências na Fase 6

O envelope v1 e coleções anteriores permanecem. `Recorrencia.vigenteDesde` (ISO data opcional) limita nova agenda após edição/restauração sem apagar as ocorrências anteriores. Ocorrências exigem referência a uma série existente e revisão de regra não superior à atual. O modelo continua com status pendente e checklist não marcado, enquanto cada ocorrência tem os estados próprios. Identificadores determinísticos `missaoId:dataProgramada` e última data persistida coordenam a geração limitada; eventos históricos têm `ocorrenciaId` e snapshot. Lixeira move modelo/regra/ocorrências em uma transação e restaura pelo grupo de exclusão. Dados anteriores sem recorrência continuam válidos; não voltar a versão anterior após criar dados com a extensão da regra. Retenção física futura precisará persistir cursor de geração antes de eliminar ocorrências que servem como referência.

### Extensão compatível da Fase 11

O envelope continua v1; `Recorrencia.geradaAte` é um campo de data opcional que preserva a fronteira de geração quando ocorrências encerradas são removidas por retenção. O cursor não altera a agenda futura e não apaga ocorrências pendentes. Não retornar a código de fase anterior após gravar esse campo. O backup v1 contém somente o domínio, não a fila, bases, mapa regional ou remapeamento local separado. Purge e restauração explícita compactam a fila em snapshot local a partir do estado sobrevivente, invalidam bases antigas e requerem rebase sem ACK remoto. Não permitem importação de versão desconhecida nem mesclagem sem ancestral de instalação anteriormente conciliada.
