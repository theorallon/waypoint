# Hospedagem — avaliação da Fase 12

Requisito: R$ 0, sem cartão, cobrança automática ou PC funcionando como servidor permanente; código-fonte privado e dados pessoais protegidos. Nenhum serviço configurado e nenhuma conta criada/publicação realizada.

## Situação dos fornecedores (18/12/2026)

| Tecnologia | Decisão e limites |
|---|---|
| Firebase Hosting/Auth/Realtime Database | Plano Spark tem franquias gratuitas, mas os termos de serviço são pré-requisito independente do custo. A integração da fase 10 permanece bloqueada; não configurar serviço restrito nem ativar Blaze. Sem login remoto nem sync automática. |
| GitHub Pages | Alternativa em avaliação, não aprovada. Gratuito para repositório público; hospedagem a partir de repositório privado requer plano elegível pago. Poderia manter repositório de código-fonte privado e publicar exclusivamente o build estático em repositório separado público, usando a origem raiz dedicada e HTTPS, sem dados pessoais ou credenciais. A aplicação compilada (JavaScript) e o site ficariam públicos. Não atende sigilo absoluto do frontend, não acrescenta login/servidor e não sincroniza dados. Limites documentados: site até 1 GB, tráfego indicativo 100 GB/mês, um site de usuário por conta. Requer aprovação expressa de publicidade e verificação de elegibilidade; não criar conta nem publicar agora. |
| VersaTiles | Mapa/consulta online gratuitos, serviço público demo sem garantia de compatibilidade/uptime ou permanência. Manter atribuição, uso moderado; não fazer download em massa de tiles. |
| Protomaps | Fonte diária oficial permite extração de recorte regional para arquivo PMTiles. Limites do app de proteção: 50 MiB, 1000 tiles, 8 regiões. Acesso em navegador, Range/CORS e geometria física ainda precisam ser confirmados. Sem download de planeta inteiro no app. |
| OSRM/FOSSGIS | Rotas sob demanda, sem conta/chave nem cobrança; respeitar termos e frequência limitada, localizações consultadas podem ser registradas no serviço externo. Não transmitir trajeto contínuo. |
| MapTiler | Permanece no planejamento antigo, não é o provedor ativo. Não há conta, chave, contratação ou download de tiles MapTiler; não presumir autorização de cache em massa. |

## Build local e eventual hospedagem estática

`npm run build` gera dist/ com o pacote autocontido do app, manifesto, ícones, worker, `404.html` e `.nojekyll`. O build pressupõe raiz do domínio (Vite/SPA/manifesto/worker), em uma origem dedicada ao WAYPOINT, não subpasta de outro site. O fallback 404 contém o shell de entrada da SPA; o host deve servir seus arquivos sem transformações para preservar hashes. O roteamento direto e o worker precisam de validação no host real. Não publicar o diretório fonte, dados-reais, backups, mapas baixados, .env ou identificadores privados. Nenhum arquivo de workflow de Actions foi adicionado.

A mudança de origem (localhost para HTTPS) cria armazenamento isolado; exportar backup/transferência antes e importar conscientemente na nova origem. As missões, locais e configurações continuam no navegador, não nos arquivos do site. Aplicativo público não é sinônimo de dados públicos; qualquer código executado na mesma origem pode acessar armazenamento local, por isso a origem deve ser dedicada e confiável. Não instalar script/analytics de terceiros. A falta de login não protege os dados de quem tem acesso ao mesmo perfil de navegador.

Antes de decidir qualquer publicação: confirmar consentimento para frontend público, adequação dos termos, origem dedicada, política de privacidade, segurança, custo zero, e executar a matriz QA. Se o frontend precisar ser estritamente privado, procurar outra solução gratuita compatível e manter implantação pendente. Nunca transferir dados pessoais para GitHub, inclusive um repositório privado.

## Referências oficiais

- https://firebase.google.com/terms
- https://firebase.google.com/pricing
- https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site
- https://docs.github.com/pt/site-policy/github-terms/github-terms-of-service
- https://versatiles.org/terms/
- https://docs.protomaps.com/guide/getting-started
- https://routing.openstreetmap.de/about.html
