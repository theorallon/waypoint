# Persistência, segurança, sincronização e recuperação

## 1. Decisões

- Persistência do domínio em JSON + LocalStorage, sincronização Firebase Realtime Database, Firebase Auth e-mail/senha, sessão persistente, único proprietário. Sem cadastro público no app.
- Mesclagem inteligente de alterações independentes e resolução manual quando incompatíveis. Backups exclusivamente manuais em JSON. Lixeira 30 dias, histórico 90 dias; relatórios de erro locais sem dados pessoais.
- Aplicação e backend somente serviços de custo zero. Não depender de Cloud Functions pagas/tarefas agendadas, computador doméstico ou GitHub como banco.

## 2. Autenticação e privacidade

Configurar manualmente a conta do proprietário no Firebase Authentication quando autorizado. Sem formulário de cadastro público, senha nunca no JSON/LocalStorage próprio, não registrar tokens ou senha em logs. SDK pode gerenciar sessão persistente; avaliar persistência compatível com LocalStorage explicitamente. O primeiro login de cada dispositivo depende de rede; sessões expiradas/revogadas ou armazenamento apagado podem exigir novo login. O cliente não pode garantir autorização remota nova enquanto offline. Definir política para abertura offline de sessão previamente autorizada e proteger dados locais contra troca de conta/deslogar; autorização server-side sempre exigida para sync. Limitar leitura e escrita ao UID exato do proprietário, não somente a qualquer usuário autenticado ou e-mail informado por cliente. Provisionar o UID fora da app; se for possível bloquear cadastro externo sem custo, validar configuração; mesmo se outro usuário autenticar, regras negarão todo dado. Não prometer bloqueio de criação de identidades externas apenas pela ausência da tela.

Configuração inicial Firebase em modo fechado (não modo público de teste). Regras com negação padrão e validação para caminhos/formatos/revisões pertinentes; Firebase Emulator Suite/testes para anônimo, UID diferente e proprietário. App não pode confiar em regras da interface. Publicar as regras revisadas antes dos dados reais. Chaves administrativas ou service accounts nunca entram na aplicação/repositório; configurações públicas de Firebase não substituem autenticação. Restringir chaves de mapas/rotas e API nos limites suportados; não usar serviços que exigem segredo de cliente impossível de proteger.

Transporte HTTPS. LocalStorage não criptografa por padrão e pode ser acessado por scripts da mesma origem ou por perfis do dispositivo; segurança depende igualmente da proteção local do dispositivo e de prevenção de XSS. Evitar HTML não sanitizado, injeção via links/importação, dependências desnecessárias, cache de respostas privadas no Service Worker indiscriminadamente. Considerar CSP compatível com mapas/Firebase na fase de segurança. Não armazenar cidade/endereço obrigatório; posições selecionadas são dados pessoais; nenhuma localização atual enviada continuamente, nenhuma trilha histórica de deslocamento. Logs locais sanitizados: erro/código/módulo/horário, nunca email, senha, tokens, coordenadas, conteúdo de missão ou backup.

## 3. Local-first durável

Firebase RTDB Web não preserva sozinho todas as escritas offline fora da sessão; precisamos de fila local persistente. LocalStorage também tem quota e pode ser limpo; tratar limites, corrupção e erros sem perder a última versão válida. Não guardar mídia ou mapas nele.

Proposta: armazenar um envelope JSON por namespace/dispositivo/UID (ou conjunto transacional equivalente) que inclua os dados de domínio, operações não confirmadas e metadados de versão/rebase. Em toda mutação:

1. Validar entrada e estado atual (Zod + regras).
2. Calcular a mudança e operação, com ID único (mesmo offline).
3. Persistir dados e fila de forma consistente antes de confirmar na UI; evitar estado salvo sem operação pendente. Se ocorrer erro de quota, manter último estado válido e avisar; não indicar sucesso.
4. Atualizar UI/estado. Se online e sessão autorizada, enviar operações.
5. Aguardar confirmação efetiva remota. Não tratar evento especulativo local do SDK como ACK de servidor. Só remover da fila após confirmação rastreável.
6. Reabrir/reconectar: carregar envelope, buscar versão remota, conciliar base e operações pendentes, retentar com backoff, garantir idempotência.
7. Conciliar mudanças de outra aba/dispositivo, evitando escrever snapshot antigo inteiro. Usar estratégia simples testável para concorrência entre abas (evento storage/coordenação ou resolução explícita). Testar o caso de recarregar ou fechar durante uma gravação.

Manter cache suficiente para operar após a preparação inicial. Guardar dados diferentes por proprietário/namespace para impedir exposição durante troca de sessão. GPS, arquivos de mapas, último movimento/zoom dependem do dispositivo. A fila é privada e local. Em logout com pendências, avisar e oferecer resolução/exportação sem apagar silenciosamente.

## 4. Conflitos (proposta de protocolo)

IDs estáveis UUID, IDs determinísticos em ocorrências, revisões de registro/campos e opIds. Relógio local pode estar errado; não usar apenas `atualizadaEm` para precedência. Definir versão/base canônica e operação atômica para campos interdependentes (status, conclusão, checklist, histórico; vínculo + tipo; regra + data). Firebase RTDB permite transações/atualizações parciais; validar protocolo e restrições de regras em prova de conceito, não assumir que SDK resolve conflitos sem código.

| Caso | Comportamento |
|---|---|
| Dispositivo A edita título; B edita prioridade | Mesclar se as bases mostram campos independentes. |
| A e B editam título para valores diferentes | Mostrar conflito local/remoto; usuário escolhe/edita valor, confirma. |
| A conclui item 1 e B conclui item 2 | Mesclar itens por ID; recalcular status de conclusão de forma determinística. |
| Mesmo opId reenviado após falha | Aplicar no máximo uma vez; não gerar histórico em dobro. |
| A exclui e B edita registro antigo | Não ressuscitar silenciosamente; conflito e resolução explícita ou rebase. |
| Alteração de regra recorrente + ocorrência concluída | Preservar a conclusão anterior; tratar divergências de regra/instância com política definida. |
| Dispositivo antigo volta após purge | Usar marcador mínimo de exclusão/revisão ou exigir rebase, preservando operações novas compatíveis. |

Mostrar na UI: Sincronizado (nenhuma operação pendente e dados confirmados), Sincronizando, Offline (dados locais/pendências preservados), Erro (retentar), Conflito (resolver). Nenhuma promoção a sincronizado sem ACK. Atualização parcial por entidades evita reescrever todo JSON e consumo de franquia. Medir a performance com volume típico.

## 5. Backup manual e restauração

Formato ilustrativo:
```json
{
  "aplicativo": "WAYPOINT",
  "versaoEsquema": 1,
  "exportadoEm": "2026-12-17T20:00:00Z",
  "dados": {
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
}
```

O backup pode conter dados pessoais e coordenadas de locais cadastrados: avisar para guardar privadamente. Não incluir senha, token, chaves, UID de terceiro, mapa offline, posição ao vivo ou logs. Formato deve capturar estado local atual inclusive alterações ainda não sincronizadas, com aviso; restaurar não deve repetir operações antigas. Validar arquivo tipo/tamanho, parse, schemaVersion, integridade/referências/IDs e migrar versão conhecida. Rejeitar inválidos/versões desconhecidas com mensagem clara, sem alterar nada. Antes de substituir dados, apresentar diferença/resumo e solicitar confirmação, sugerir backup manual atual. Definir modalidade de importação (mesclar vs substituir), política de conflitos e como enfileirar restauração para a nuvem. Não usar sobrescrita integral destrutiva sem confirmação. Após restore, recalcular estado e garantir consistência entre dispositivos.

Backups somente manuais; nenhuma cópia diária/nuvem agendada. Lixeira não é backup independente. Histórico de missões 90 dias, lixeira 30 dias, purge na abertura/uso/sync (pode passar do prazo se app fechado). Não incluir execução automática remota paga. Preservar modelo recorrente/locais ativos e só dados históricos necessários para vínculo. Retenção de tombstone mínima ou rebase está em avaliação.

## 6. Provas de conceito antes da integração definitiva

- Offline com recarga/fechamento: criar duas missões, fechar, reabrir ainda offline, editar, reconectar, confirmar servidor e segundo dispositivo.
- Autorização: negar desconhecido/anônimo; conta proprietária lê/grava somente seu caminho; revogação/relogin; cache local após logout; validar regras no emulador.
- Dois dispositivos: edição independente, incompatível, relógios diferentes, exclusão/restauração, duplicidade durante reenvio e purge.
- Quota e dados corrompidos; exportação antes de mudanças; recuperação de backup inválido/válido; sessão sem rede; múltiplas abas.
- Sem logs pessoais nem exposição de segredos durante testes. Se execução exigir conta real ou plano pago, só testar depois de autorização/alternativa gratuita; não fingir validação.

## 7. Implementação local na Fase 3

O repositório faz leitura/validação, comparação do ID de versão esperado, mutação da cópia, criação da fila e escrita singular sob Web Locks. O evento storage permite recarregar alterações externas; conflito local é rejeitado explicitamente, não mesclado automaticamente. Falha de quota preserva o JSON anterior; corrupção bloqueia gravações. Não cria backups automáticos nem cifra dados. Não há confirmação remota nem simulação de estado sincronizado. Testes injetados cobrem a concorrência, que ainda exige teste real em duas abas. A abertura offline do app shell, backup manual e protocolo de sincronização seguem pendentes.

## 8. Alternativa provisória implementada na Fase 10

- Transferência manual privada entre instalações por arquivo JSON cifrado, extensão `.waypoint`. Sem login/autorização remota, SDK Firebase, servidor, envio automático, cobrança, GitHub ou dependência adicional. Verificação contratual: https://firebase.google.com/terms (Hosting/RTDB remetem aos termos das APIs Google) e https://developers.google.com/terms/ (seção 1.a, capacidade legal). Plano de nuvem não implementado.
- AES-GCM-256 com salt aleatório de 16 bytes, IV de 12 bytes por exportação e PBKDF2-SHA256 com 600.000 iterações. Web Crypto nativo; senha mínima de 12 caracteres, confirmação de exportação, não persiste senha ou conteúdo exportado em log. A segurança depende de senha exclusiva e do dispositivo. LocalStorage continua em texto claro. Referências: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html e https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams.
- Envelope v1 retrocompatível com metadado opcional `sincronizacaoManual`, quatro snapshots de base recentes e identidade aleatória por instalação, sem mudar chave nem versão anterior. Exportação inclui snapshot atual e IDs de ancestrais, não fila nem bases anteriores. Importação verifica a origem conhecida e mescla a base, dados atuais e importados. IDs não dependem do relógio; diferenças incompatíveis mostram escolhas manuais. Estado inválido referencialmente é rejeitado. A transação Web Locks valida a versão local da prévia e grava dados, metadados e eventual nova operação atomicamente.
- Não há descarte da fila ou ACK por exportação. Arquivo de até 5 MiB, bases limitadas a quatro; quota local pode impedir transferência e preserva o último envelope. Troque arquivos recentes e circule o resultado conciliado. Transferência entre históricos sem ancestral conhecido é bloqueada se já houve importação ou se a origem é a mesma. Instalação vazia pode receber qualquer transferência válida. Remapeamento de controle/teclado permanece local. Não há suporte a sincronização automática.
- Na Fase 11, implementar retenção também em bases de conciliação e fila, avaliando invalidação segura de bases antigas. Evitar ressurgimento de dados após purge e alertar que arquivos já exportados permanecem sob controle do usuário.

## Fase 11 — retenção, backup e PWA

Persistência local mantém os períodos de 90/30 dias e cursor das séries. Ao identificar conteúdo expirado em dados, fila ou bases, a transação compacta operações preservando o estado sobrevivente, invalida bases de transferência e requer ancestral comum para novas mesclagens. É uma decisão conservadora, não confirmação remota: se não houver ancestral, a importação é recusada; o usuário pode fazer backups independentes e escolher explicitamente restaurar/recomeçar. Backups já baixados continuam sob responsabilidade do usuário. O backup manual JSON v1 não é cifrado; proteção por senha continua na transferência da Fase 10. Restauração compara conteúdo bruto sob lock, valida schema e não sobrescreve versão futura. Nenhuma nova conta, nuvem ou envio automático.
