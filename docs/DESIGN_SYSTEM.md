# Design System — identidade aprovada

## Direção

O rascunho navegável do WAYPOINT foi aprovado após uma revisão específica: o primeiro visual estava muito alaranjado. **A versão válida é a de cores mais vivas, rosa, violeta, azul-ciano e turquesa, com fundo escuro**, preservando a composição do protótipo. Atmosfera urbana/tropical de GTA VI como inspiração, não reprodução de uma interface proprietária. Componentes próprios em CSS Modules, tokens compartilhados; não importar imagens, logotipo, sons ou fontes proprietárias do jogo. Não usar Material UI/Bootstrap como identidade visual principal.

Identidade do projeto: WAYPOINT em maiúsculas, palavra WAY em branco/lilás claro e POINT em rosa. Não mostrar XP, nível, moedas ou elementos de gamificação. Somente textos úteis, estados de interação, navigation labels, ações e conteúdo real.

## Paleta de referência (extraída do protótipo revisado aprovado)

Estas cores são a referência prática de v1, não uma medição exata das cores de GTA VI. Aplique tokens sem copiar recursos do jogo; contraste/legibilidade prevalecem sobre fidelidade literal.

| Token | HEX | Uso |
|---|---|---|
| --fundo | #1C192E | fundo e moldura da aplicação, índigo escuro |
| --barra | #1F1A32 | cabeçalho |
| --superficie | #242039 | painel, barra de abas e listas |
| --superficie-elevada | #352747 | detalhes e cartões |
| --selecao-fundo | #3D2A50 | linha selecionada |
| --borda | #56466B | divisórias |
| --texto | #F8F5FF | conteúdo principal |
| --texto-secundario | #CDBCE6 | descrição e contexto |
| --destaque | #FF83CF | rosa vivo para ação primária, foco e aba selecionada |
| --texto-sobre-destaque | #301A35 | texto escuro sobre rosa |
| --sucesso | #63E5D7 | turquesa: sincronizado, GPS ativo, sucesso/mercado no exemplo |
| --violeta | #C3A0FF | categorias/ícones personalizados, música no exemplo |
| --ciano | #7ED6FF | categorias e marcadores |
| --azul-lilas | #B1B1FF | categorias e marcadores |
| --prioridade-alta | #FF99D8 | rótulo de prioridade alta (texto além da cor) |
| --mapa-terra | #7A858D | referência cartográfica fictícia cinza-azulada |
| --mapa-agua | #418FA6 | água azul/ciano |
| --mapa-parque | #599481 | áreas verdes |
| --mapa-via-principal | #E0D9ED | vias principais claras |
| --mapa-via-secundaria | #C3CAD7 | vias secundárias |

Cores de erro/atraso/alerta ainda devem ser testadas (texto/ícone obrigatório além da cor); evitar amarelo ou laranja como destaque geral. Não tornar todo elemento neon; concentração dos acentos em seleção, ação, marcadores e feedback, com legibilidade conferida nos dois tamanhos. Estilo cartográfico online/offline pode exigir adaptação por fontes de dados e licenças, mantendo aparência coerente.

## Tipografia, elementos e interação

- Protótipo utilizou sans-serif de sistema (Arial/Helvetica), marca 21 px, títulos ~23–25 px, lista 13 px, subtítulos 11 px. Na aplicação final, usar fonte livre de boa leitura e pesos sólidos, rem/escala responsiva; aumentar rótulos e hit targets quando necessário, especialmente em toque e TV/monitor com controle.
- Painéis sólidos em índigo/violeta com contornos finos, raio discreto ~6–8 px, sombra moderada. Não usar gradientes saturados excessivos, brilho exagerado ou vidro que prejudique contraste do mapa.
- Aba ativa com texto rosa claro/realce inferior rosa, fundo levemente violeta. Item selecionado realçado por fundo e linha lateral. Focus ring rosa com contraste, independentemente do ponteiro.
- Ação primária rosa viva com texto escuro. Ação secundária em superfície violeta. Ícones Lucide React reconhecíveis, acompanhados de texto quando necessário. Marcadores originais com ícone em superfície escura e cor da categoria, selecionados destacados e rótulo legível, diferenciando locais permanentes, temporários e posição do usuário.
- Transições rápidas, discretas; respeitar preferência de movimento reduzido. Sem sons/vibração obrigatórios.
- Visual: fundo e mapa dominantes, sem dashboard de métricas. Sem decoração textual que não informa ou orienta. Desabilitado/pendente/offline devem ter estado visual e texto explícitos, não só cor.

## Tela principal — composição desktop aprovada

```text
┌─────────────────────────────────────────────────────────────────────┐
│ WAYPOINT                                 Sincronizado • GPS desligado│
├─────────────────────────────────────────────────────────────────────┤
│   MAPA      MISSÕES      CALENDÁRIO      LOCAIS      AJUSTES         │
├─────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────┐                                   [+] │
│ │ 17 DE DEZEMBRO           │                                   [-] │
│ │ Missões               [⌄]│                      ○ Casa        [N] │
│ │ Hoje  Próximas  Todas    │                                   [◎] │
│ │ Fazer compras     Alta     │              ○ Mercado                 │
│ │ Praticar guitarra Normal │                                        │
│ │ + Missão      + Local    │       M A P A    R E A L               │
│ └──────────────────────────┘                                        │
│                                   ○ Estúdio         ┌──────────────┐│
│                                                     │ Mercado      ││
│                                                     │ Checklist    ││
│                                  ○ Trabalho         │ + Missão Rota││
│                                                     └──────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│ A/Enter Selecionar   B/Esc Voltar          LB/RB Abas   View Foco    │
└─────────────────────────────────────────────────────────────────────┘
```

O desenho é uma representação da composição, sem dados geográficos reais. Painel ~305 px em desktop, com largura responsiva; lista de missões não deve cobrir toda a cartografia. Detalhe contextual no canto inferior direito no rascunho (fechar ou recolher). Barra de zoom, rotação/inclinação, GPS no canto direito. Botões de adicionar missão/local no painel. Rodapé com dicas contextuais (última entrada utilizada). Não reservar espaço de painel vazio se não houver seleção; mostrar mapa.

## Celular — painel expansível aprovado

```text
┌───────────────────┐
│ WAYPOINT    GPS ✕ │
│ Mapa Missões Cal. │
├───────────────────┤
│                    │
│        MAPA     [+]│
│   ○ Casa        [-]│
│          ○ Mercado │
│                 [◎]│
│                    │
│ ┌────────────────┐ │
│ │ Missões     [⌃]│ │   painel inferior recolhível/expansível
│ │ Hoje | Próximas│ │   permite ver mapa sem lista aberta
│ │ Fazer compras  │ │
│ │ +Missão +Local │ │
│ └────────────────┘ │
└───────────────────┘
```

Mesmo acesso às funcionalidades sem exigir gesto exclusivo. Navegação compacta por abas (Mapa, Missões, Calendário, Locais, Ajustes) em linha responsiva, detalhes contextuais acima ou painel dedicado quando necessário. Alvos de toque confortáveis (~44 px), foco e rolagem previsíveis, evitar sobreposição e clipping.

## Telas secundárias — base do protótipo

- **Missões:** lista completa e filtros Hoje, Próximas, Todas, Concluídas no exemplo; item selecionado com detalhes/checklist, prioridade e local. Atrasadas e filtros adicionais serão acessíveis e coerentes. Sem local aparece normalmente na lista. Em desktop detalhes lado a lado; celular empilha/abre painel. Botão Nova missão.
- **Calendário:** grade mensal de sete colunas, cabeçalho mês/ano e navegação, dia selecionado destacado, indicador de missões, lista do dia e ação de criação. Não usar eventos duplicados.
- **Locais:** lista/grade de locais com ícone, nome, categoria e número de pendentes; seleção abre detalhes e mapa; criar/editar/arquivar/excluir e gerenciar Casa. Categorias acessíveis por gerenciamento de listas.
- **Ajustes:** preferências, GPS, estado de sincronização, sessão, remapeamento, recuperação de padrão, mapas offline, backup JSON, histórico (90 dias) e lixeira (30 dias); acesso a erros locais sem dados pessoais.
- **Formulários:** modal/painel de edição, título, detalhes, categoria, vínculo e opções de localização, checklist, prioridade, prazos, recorrência, políticas. Campos contextuais conforme a escolha. Teclado virtual quando controle pede texto. Validar e exibir erros inline, cancelar sem alterações indevidas; salvar localmente antes de fechar.
- **Login e conflitos:** visual simples, sem cadastro público; e-mail/senha, erro genérico útil. Conflitos com valores local/remoto e escolha explícita, sem opcionalidade enganosa. Estado offline/erro preserva tarefas.
- **Mapas offline:** selecionar região, estimativa de tamanho se viável, confirmar, estado de download, gerenciar áreas disponíveis, remover; pausar/cancelar quando suportado. Não mostrar botão de download que faça operação ilegal ou ainda não integrada.

## Critérios de aceitação visual

Todas as telas e componentes seguem os tokens, são legíveis, não têm sobreposição em tamanhos representativos (320–1920 px), filtros e marcadores têm significado além de cor, modo de controle tem foco visível, e a composição permanece funcional com mapa indisponível. Próximas escolhas de layout de telas secundárias podem ser refinadas durante a implementação sem trocar a paleta aprovada ou copiar UI proprietária. O protótipo anterior era demonstrativo (mapa/estado da rede e GPS simulados, sem integração real); referências aqui guiam o código, não se presume que funcionalidades existam.
