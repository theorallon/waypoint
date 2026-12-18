# Fase 0 — riscos e provas de conceito

Plano registrado em 17/12/2026. **Spike 1 iniciado na Fase 3; demais ainda não executados.** Limites, quotas e termos ainda precisam ser conferidos nas fontes de REFERENCIAS.md.

Cada prova usa dados fictícios, fica isolada da aplicação e termina com resultado e decisão anotados aqui.

| Ordem / spike | O que provar | Critério de aprovação | Depende de | Quando |
|---|---|---|---|---|
| 1. Persistência offline | JSON e fila no LocalStorage; quota e corrupção; `navigator.storage.persist()` | Dados intactos após fechar e reabrir sem rede; falha de escrita avisada | Celular real e HTTPS para o teste de PWA | Início da Fase 3 |
| 2. Controle | Gamepad API com o G5 Pro em USB e Bluetooth; índices de botões e eixos | Botões e eixos mapeados em cada modo; desconexão detectada | Controle físico e navegadores alvo (o controle só aparece após um botão ser pressionado) | Pode começar já |
| 3. Permissões | GPS concedido, negado, revogado e indisponível | App segue utilizável em todos os casos | Celular real, HTTPS | Antes da Fase 7 |
| 4. Firebase | Auth e-mail/senha, sessão restaurada offline, regras por UID, fila com confirmação do servidor | Outro UID é negado; fila sobrevive à recarga sem duplicar | Emulador (requer Java e firebase-tools); depois conta do proprietário e conexão | Antes da Fase 10 |
| 5. Mapa offline | Fonte com licença que permita baixar regiões; PMTiles + OPFS; estilos e fontes locais | Região reabre sem rede no celular; tamanho e atribuição registrados | Fonte legal e gratuita, celular real | Antes da Fase 7 fechar a escolha de cartografia |
| 6. Roteamento | Provedor gratuito, sem cartão e sem cobrança por excedente, utilizável direto do navegador | Rota com distância e tempo; termos permitem o uso; limite conhecido | Conexão e, possivelmente, chave do proprietário | Antes da Fase 8 |

## Riscos principais

- **Mapa offline e roteamento (alto):** pode não existir opção gratuita e licenciada. Nesse caso, apresentar alternativas ao proprietário antes de mudar o escopo.
- **Sessão do Firebase:** a persistência padrão do SDK web usa IndexedDB. Avaliar `browserLocalPersistence`, coerente com a restrição de não usar IndexedDB nos dados do app, e verificar o que o SDK ainda grava internamente.
- **LocalStorage:** quota pequena, escrita síncrona e possibilidade de limpeza pelo navegador.
- **HTTPS:** no celular, o IP da rede local em HTTP não é contexto seguro. Testes de PWA e GPS precisam de HTTPS; publicar exige autorização.

## Resultado parcial do spike 1 — Fase 3

- Contrato, envelope atômico em uma chave JSON, cópia validada e fila persistente implementados. LocalStorage do jsdom e armazenamento injetado demonstram sobrevivência à recriação do repositório. Simulamos quota, corrupção, versão desconhecida, múltiplos escritores com lock injetado e namespace separado.
- Decisão de implementação reversível: Web Locks exclusivo por chave para coordenar escritores. Se indisponível, leitura permitida e erro explícito de coordenação na escrita, sem risco deliberado de sobrescrita por corrida. A validação em browsers reais é pendente, não garantida.
- `navigator.storage.persist()`, testes de fechar/reabrir sem rede em celular, quota real, duração da retenção e comportamento real de storage/Web Locks ainda não verificados. Fazer teste no computador do proprietário e finalizar fechamento offline após implementar Service Worker. A perda de armazenamento por limpeza do perfil/dispositivo não é recuperável sem backup manual ou sincronização futura.
- O aplicativo não depende de rede para a mutação local; o app shell ainda precisa ser carregado. Não declarar offline/PWA completa.
