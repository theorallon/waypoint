# WAYPOINT — Conceito consolidado

Status: conceito aprovado após revisões do planejamento; protótipo visual aprovado com a paleta mais viva. A implementação ainda não começou.

## Visão

WAYPOINT é um gerenciador pessoal de tarefas e compromissos que transforma a rotina em missões organizadas por localização, categoria e data. O mapa geográfico real é a tela principal; o aplicativo tem apresentação e navegação de videogame, inspirado na atmosfera de Grand Theft Auto VI (sem copiar a interface, identidade ou recursos proprietários). A referência anterior a Ocarina of Time foi retirada.

Exemplos: criar uma lista de compras, escolher qualquer estabelecimento da categoria Mercado, ver as informações da mesma missão naquele marcador e concluir os itens pelo celular; cadastrar casa, trabalho, estúdio ou escola como locais fixos; marcar um compromisso pontual no mapa; visualizar todas as missões do mês, inclusive as que não possuem localização.

## Público e dispositivos

- Uso individual, por um único proprietário, no PC principal, notebook e celular. Não é produto multiusuário nem serviço público.
- Uma PWA instalável, responsiva, utilizável no navegador. Desktop: mapa de fundo e painel superior esquerdo sobreposto. Celular: mapa e painel expansível.
- Navegável por mouse, teclado, toque e controle Machenike G5 Pro; todas as ações essenciais operáveis pelo controle, inclusive formulários.
- A aplicação funciona offline, principalmente no celular, após preparação inicial, com dados locais; não depende de computador ligado em casa. Pode sincronizar automaticamente com a nuvem ao reconectar.

## Prioridades e limites

1. Funcionalidades, integridade dos dados, segurança, usabilidade e custo **R$ 0**.
2. Identidade visual de jogo, paleta viva rosa/violeta/ciano/turquesa e interface original, já aprovada em rascunho.
3. Futuras expansões somente após estabilidade: imagens personalizadas (upload e URL, inclusive retratos sem fundo compartilháveis); skins/temas; gamificação (XP/moedas/níveis/conquistas, se aprovada); visualizações semanal/diária; favoritos; vibração e ajuste fino dos analógicos. Não criar dependência dessas ideias no modelo inicial.

Não exigir cidade ou endereço residencial como dado de perfil. Casa é um local opcional e editável. Autenticação individual por e-mail/senha, provisionada de forma privada, sem cadastro público. Sessão persistente por dispositivo, quando possível, sem login repetitivo. Não guardar histórico de deslocamento.
