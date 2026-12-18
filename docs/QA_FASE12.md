# Fase 12 — Plano de aceitação da candidata 1.0.0-rc.1

18/12/2026. A candidata preserva o esquema JSON 1 e as chaves de armazenamento existentes. Não é a versão 1.0 final: falta aprovação das pendências físicas, nuvem e hospedagem. Nenhuma conta, cobrança ou publicação foi configurada.

## Resultado da revisão

- Recuperação explícita do cache do app com arquivos da mesma versão e integridade SHA-256; pacote anterior não é apagado por erro no reparo. O worker limita a navegação offline às rotas do WAYPOINT.
- Regiões são conferidas na abertura/ativação: presença e tamanho dos arquivos; diagnóstico manual com Verificar região. Não é verificação criptográfica da cartografia nem confirmação de renderização; download parcial incompleto ou faixa divergente (quando exposta) são rejeitados. Raio inicial de 1 km e Casa como centro alternativo quando não há seleção.
- Exportação criptografada não disponibiliza arquivo cujo ponto de origem foi invalidado pela retenção durante a cifragem. Cursor de retenção concorrente converge para a data mais avançada. Mantida a proteção contra ressurreição de dados.
- Build com fallback estático `404.html` e `.nojekyll`; não há publicação. Hospedagem e autorização: HOSPEDAGEM.md.

## Preparação segura

1. Faça backup manual dos dados existentes (Ajustes > Backup). O JSON é privado e sem cifragem; guarde localmente; para transferir, use arquivo criptografado.
2. Pare o Vite com Ctrl+C. Extraia o ZIP em uma pasta temporária; copie o conteúdo da pasta waypoint para a raiz existente, substituindo arquivos coincidentes e preservando .git, configurações e alterações suas. Confira `git status --short`. Nunca apague dados do site.
3. No PowerShell: `npm.cmd ci`, `npm.cmd run verificar`, `npm.cmd run preview -- --port 5173 --strictPort`. No Linux: troque npm.cmd por npm. Use a mesma origem anterior, http://localhost:5173 (não 127.0.0.1 nem uma porta diferente). Se houver worker antigo, feche todas as janelas do app e reabra com o preview ativo; não limpe o LocalStorage.
4. Teste com missões e locais fictícios. Se usar perfil descartável do navegador, não confunda seus dados com o perfil usual; perfis/origens são isolados.

## Matriz de aceitação

| Grupo | Procedimento | Critério | Estado |
|---|---|---|---|
| QA-01 a 13 | Criar missão, editar, checklist, prazo, recorrência, calendário, locais/categorias, alterar Casa, arquivar | Sem divergência entre telas ou duplicações; referências válidas | Cobertura automatizada; fases 1–7 aceitas para avançar; repetir em RC |
| QA-14 | Em Ajustes, confirmar cache preparado; criar tarefa fictícia; desligar internet e parar preview; fechar/reabrir PWA | Shell abre sem servidor, dados persistem e edição é possível | Worker simulado; físico pendente |
| QA-15/21/22/23/25 | Backup, restore, arquivo inválido, versão concorrente, retenção, diagnóstico | Sem sobrescrita indevida; prazos e cursores preservados; logs sem conteúdo pessoal | Automatizado; repetir backup/restore fictício |
| QA-16/17/18 | Exportar .waypoint, importar em perfil B; edições independentes; retorno; conflito no mesmo campo | Mesclagem confirmada, conflito explícito, arquivo inválido recusado | Automatizado; dois dispositivos reais pendentes |
| QA-19/20 e QA-14/18 remoto | Login único, regras fechadas, ACK do servidor, revogação, sincronização automática | Apenas proprietário lê/grava | Bloqueado (Firebase não integrado) |
| GPS e mapa online | Navegar, selecionar pontos, capturar posição atual opcional, centrar Casa, desligar GPS | Mapa visível; GPS não salva trajeto, app utilizável sem GPS | Mapa e Casa antes confirmados; reteste RC |
| Rotas | Escolher pontos públicos fictícios/sem dado pessoal; consulta explícita; limpar rota | Trajeto, estimativa, alternativa externa, aviso de falha | Unitários; fornecedor real pendente |
| Mapa regional | Selecionar ponto; raio 1 km, detalhe 14; fonte oficial autorizada; salvar e verificar | Todos arquivos presentes; cartografia visual offline | Testes com OPFS simulada; real pendente |
| QA-24 | G5 Pro, menus, abas, mira, teclado virtual, remapeamento, desligar controle | Ações acessíveis, foco e indicadores corretos | Controle e teclado virtual confirmados antes da RC; reteste físico |
| Responsividade | PC, notebook Linux, celular em retrato/paisagem; painel expansível; telas secundárias centradas | Sem corte, scroll acessível, foco visível | Teste físico e navegador E2E pendentes |
| PWA atualização | Build anterior aberto; novo preview; cache íntegro; fechar todas janelas e voltar | Nova versão ativa depois do uso antigo; dados mantidos | Simulação Node; físico pendente |
| Hospedagem | Origem HTTPS dedicada; instalação; privacidade/custos | R$ 0 e sem PC servidor; publicação autorizada | Não implantada |

## Teste prioritário: mapa e abertura offline

- Faça o teste com o preview de produção e internet inicialmente ligada. Em Mapa > Mapas offline > Gerenciar regiões > Baixar uma região, selecione um ponto fictício numa área urbana ou escolha um local cadastrado. O padrão é 1 km e zoom 14. Copie o endereço direto .pmtiles do catálogo oficial indicado (não baixe o arquivo mundial). Revise o centro e a autorização de leitura parcial.
- Espere a conclusão; clique Verificar região. Se não estiver íntegra, remova apenas a região e tente novamente. Se estiver, clique Usar offline. Veja vias, edifícios e marcadores pessoais. Não há nomes de ruas nem novas rotas offline.
- Em Ajustes > Instalação e uso offline, confirme cache preparado; se incompleto, use Reparar cache offline com internet. Instale pelo navegador, se disponível.
- Desligue a rede e pare o preview. Feche todas as janelas e abra o ícone instalado ou http://localhost:5173. Consulte o mapa regional; crie/edite tarefa teste. Volte online, confira persistência, depois remova só a região de teste se desejar.
- Se falhar: informe navegador/dispositivo, etapa, mensagens exibidas e console com dados pessoais ocultados. Não compartilhe coordenadas de Casa, backups, senhas nem tokens. Se o mapa regional estiver íntegro e ainda em branco, investigar estilo e WebGL; se a leitura parcial falhar, verificar CORS e fonte oficial/região importada. Se a abertura falhar, verificar registro do worker e a origem.

## Aceite e manutenção

Execute os mesmos testes no desktop e notebook. O telefone necessita de uma origem HTTPS compatível para testar a PWA instalada; HTTP na rede local não basta. Após aprovação, resolver hospedagem e sync sem ampliar custos. Preserve o histórico Git privado na main. Não faça downgrade se o esquema local tiver recebido os cursores de retenção das fases 11/12.

Sem aprovação dos critérios em aberto, manter o rótulo RC. Melhorias futuras (gamificação, skins, imagens, favoritos, vibração, calendário expandido) permanecem fora desta entrega.
