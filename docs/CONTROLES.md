# Controles, teclado e navegação

Controle físico de referência: Machenike G5 Pro. Esquema inicial aprovado, baseado no layout Xbox como convenção de navegação de jogos. Adaptar à leitura real do dispositivo/browser, nunca presumir índices idênticos em USB/Bluetooth. Vibração fora da v1; sensibilidade e zona morta fixas inicialmente; remapeamento completo de comandos do controle e teclado.

## 1. Modo Mapa

| Entrada | Comando |
|---|---|
| Analógico esquerdo | Mover mapa |
| Analógico direito | Rotacionar / inclinar |
| LT | Reduzir zoom |
| RT | Aumentar zoom |
| A | Selecionar marcador/foco |
| B | Voltar / fechar painel |
| X | Ações rápidas contextuais |
| Y | Centralizar mapa |
| LB / RB | Alternar abas principais |
| Direcional | Navegar entre opções e marcadores conforme foco |
| Menu / Start | Abrir configurações |
| View | Alternar foco mapa/painel |

## 2. Modo menus

| Entrada | Comando |
|---|---|
| Direcional ou analógico esquerdo | Navegar entre elementos |
| A | Confirmar |
| B | Voltar |
| X | Ação secundária contextual (ex.: editar) |
| Y | Ação adicional contextual (ex.: nova missão) |
| LB / RB | Alternar abas |
| LT / RT | Rolar listas extensas |

Nos formulários e no calendário, a mesma camada de comandos deve oferecer escolher data, categorias, checklists, alternar campos, salvar/cancelar e abrir teclado virtual. Em diálogo aberto, limitar foco ao diálogo e recuperar foco anterior ao fechar.

## 3. Modo teclado/mouse/toque

Aprovado remapear todos os comandos. Padrões de teclado sugeridos, ainda sujeitos a teste: Enter confirmar, Esc voltar/fechar; setas/Tab e Shift+Tab navegar; Q/E ou teclas configuradas trocar abas; teclas apropriadas para zoom/centralizar/foco (definir mapa padrão final em fase de controle, evitando conflito com atalhos do navegador). No teclado virtual, direções navegam, confirmar digita e voltar retorna. Mouse, toque e teclado físico continuam funcionais e não devem depender do gamepad.

## 4. Camada centralizada de entrada

```text
Gamepad API      eventos teclado      mouse / toque
       \               |              /
        gerenciador de entradas + contexto
        remapeamento, estados pressionado/solto,
        zonas mortas, repetição e última entrada
                         |
                 comandos do app
                         |
         mapa / missão / calendário / formulários
```

Usar nomes de comandos em português (ex.: CONFIRMAR, VOLTAR, PROXIMA_ABA, MOVER_MAPA), sem associar regras de negócio a botão físico. Distinguir entrada discreta (borda pressionada) de movimento contínuo; controlar repetição/hold para impedir duplo clique. Polling com requestAnimationFrame quando ativo e apropriado, parar/limpar em desconexão e aba inativa; não mudar indicadores por ruído analógico. Mapeamento de eixos e dead zone calibrados com G5 Pro em teste, padrão fixo v1. Desconectar controle não bloqueia interface. Restaurar padrões com confirmação e caminho acessível mesmo após mapeamento ruim; sugestão de detectar conflito de teclas/botões e impedir atribuição que deixe confirmar/voltar inacessíveis.

Indicadores de comandos automaticamente refletem última entrada real: controle ou teclado (mouse/toque devem continuar acessíveis e sem indicadores enganosos). Rótulos contextuais, não mostrar ação sem efeito. Foco visível em todos os elementos interativos pelo teclado/controle, incluindo pins do mapa.

## 5. Teclado virtual próprio (v1)

Obrigatório permitir preencher formulários pelo controle, mesmo sem teclado físico. Interface navegada por direcional/analógico e confirmar; QWERTY ou layout definido na fase, letras, números, símbolos, acentos PT-BR, espaço, apagar, maiúscula/minúscula, mover cursor, confirmar e cancelar. Permitir edição de conteúdo inicial. Integrar ao input real e validação, sem armazenar texto de senha em histórico de teclado. Quando senha, mascarar e não sugerir/registrar. Evitar capturar atalhos do app enquanto campo físico estiver em edição.

## 6. Validação

Testes unitários do dispatcher, remapeamento e repetição; teste emulação de comandos no E2E, mais teste manual com o G5 Pro conectado (USB/Bluetooth conforme disponível), Windows e notebook Linux/celular se suportado. Verificar fluxo completo sem mouse: navegar mapa, selecionar pin, criar missão com teclado virtual, escolher categoria e data, checklist, calendário, remapear tecla/botão e retornar a padrão. Não afirmar suporte físico até testado. Registrar limitações específicas do navegador.


## Implementação da Fase 9 — 18/12/2026

- Gerenciador, catálogo, foco e leitura em `src/funcionalidades/controles`. Dois contextos (menu e mapa), ambos remapeáveis. Gamepad API standard para índices Xbox; se não standard, UI exibe índices brutos e avisa que o padrão pode não corresponder. Hardware não validado nesta sessão.
- Menus: A confirma/abre editor, B fecha modal ou volta, X/Y contextuais, LB/RB abas, LT/RT rolagem, View/F alterna foco. Foco espacial com fallback DOM e foco limitado ao diálogo aberto. Mapa: A seleciona ponto/marcador na mira, X abre ações contextuais, Y usa GPS disponível ou Casa, analógicos e gatilhos movimentam câmera. Teclado: setas, Tab/Shift+Tab, Enter/Esc, Q/E e F/M/F2, WASD/IJKL/+/- no mapa. Digitação física preservada. Ctrl/Alt/Meta não são capturados.
- Zona morta fixa 0,23, limiar de botão 0,55; direção discreta por analógico exige inclinação maior; atraso 360 ms, repetição 110 ms; movimento contínuo proporcional com intervalo limitado. Neutralidade exigida após conectar, mudar captura ou retomar. Não há vibração ou registro de entradas.
- Mapeamentos locais por dispositivo: `waypoint:controles:v1`, independente de envelope e de Firebase. Entradas principais e alternativas, remapeamento por captura, troca de conflitos quando preserva acesso obrigatório, restaurar padrões confirmado. Controle não padrão pode exigir remapeamento inicial usando mouse/teclado.
- Editor virtual de texto, senha mascarada, data em AAAA-MM-DD e seleções personalizadas; rascunho só aplicado ao confirmar. Escolher arquivo depende da janela nativa do sistema, não comandável via Gamepad API web. Sem dependência nova.
- QA físico do Machenike G5 Pro e navegadores alvo pendente. A Fase 8 (offline) permanece pendente, não confundida com correções de controles.
- Referências: https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API e https://developer.mozilla.org/en-US/docs/Web/API/Gamepad/mapping.
