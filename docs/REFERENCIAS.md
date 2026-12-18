# Referências para validação técnica

Use documentação oficial e termos atuais na fase pertinente. Os links são pontos de partida, não uma garantia de quotas, suporte, compatibilidade ou custo para 2026 em diante. Não gerar contas ou contratar serviços apenas para investigar. A decisão R$ 0 prevalece.

## Firebase — fatos verificados durante planejamento

- [Firebase: planos e faturamento](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans): Spark é o plano sem custo inicial e dispensa informações de pagamento para recursos compatíveis; cada produto tem limites. Verificar franquias e condições vigentes, não ativar Blaze.
- [Firebase: ler/gravar RTDB na Web](https://firebase.google.com/docs/database/web/read-and-write?hl=pt): as APIs Web do RTDB não preservam automaticamente dados offline fora da sessão. Implementar sua própria fila local durável.
- [Firebase: regras de segurança do RTDB](https://firebase.google.com/docs/database/security): regras de leitura, escrita, validação; confirmar UID proprietário, negação padrão e uso do emulador.
- [Firebase: configuração RTDB web](https://firebase.google.com/docs/database/web/start): banco em árvore JSON; não usar modo público de teste para dados reais.

## Fontes cartográficas

- [Termos MapTiler Cloud](https://www.maptiler.com/terms/cloud/): restrições de exportação e downloads em lote ou excessivos sem acordo. Não usar o servidor de tiles online como fonte de download indiscriminado.
- Consultar documentação oficial de MapLibre GL JS e MapTiler Cloud para estilo vetorial, API de busca, atribuições, chaves, limites do plano pessoal gratuito. Validar consumo antes de disponibilizar.
- Consultar documentação de Protomaps/PMTiles, integração com MapLibre e OPFS, e as licenças de cada dataset (inclusive atribuição do OpenStreetMap, se aplicável). PMTiles é formato; acesso legal à fonte e distribuição não estão automaticamente garantidos.
- Comparar documentação e termos atuais de possíveis roteadores gratuitos (openrouteservice ou outros, MapTiler se houver produto aplicável). Verificar limites, autorização web, modo de deslocamento e proteção de chaves.

## Outros pontos de validação oficial durante cada fase

- Firebase Authentication por e-mail/senha, Auth State Persistence e Firebase Hosting.
- MDN: Web Storage API (quotas/erros), Service Worker API, Web App Manifest, Geolocation API, Gamepad API, OPFS.
- React, TypeScript, Vite, Zustand, React Router, React Hook Form, Zod, date-fns, Lucide React, vite-plugin-pwa, Vitest, Playwright, ESLint, Prettier: consultar documentação da versão instalada.
- Rockstar Games — GTA VI: material oficial de referência para atmosfera estética; usar somente como inspiração, não reutilizar assets ou interfaces proprietárias. O design aprovado do WAYPOINT está em DESIGN_SYSTEM.md e não exige novos recursos do jogo.

## Procedimento de validação

Para cada dependência externa, registrar nome/versão, fonte/URL, data de consulta, finalidade, licença/termos, custo/limites, comportamento quando indisponível, plataformas testadas e decisão em DECISOES.md/PROGRESSO.md. Evitar prometer uma integração antes de prova de conceito executada. Nenhum serviço pago permitido.

## Fase 7 — fontes oficiais consultadas

- [OpenFreeMap](https://openfreemap.org/) — instância pública gratuita, estilos, atribuição, dados OSM; [integração oficial MapLibre/Vite](https://openfreemap.org/quick_start/).
- [MapTiler preços Cloud](https://www.maptiler.com/cloud/pricing/) e [medição de franquia](https://docs.maptiler.com/guides/account/sessions-vs-requests/) — plano Free suspende serviço no limite, nenhuma cobrança habilitada.
- [MapTiler atribuição](https://docs.maptiler.com/guides/map-design/attribution/add-attribution/) — manter atribuição e logo no plano Free. [MapTiler geocoding](https://docs.maptiler.com/cloud/api/geocoding/) — busca explícita no navegador, sem guardar resposta remota.
- [Uso Nominatim público](https://operations.osmfoundation.org/policies/nominatim/) — não integrado como geocodificador automático; há limites, restrições específicas para código gerado e orientação de privacidade.

## Fase 8 — referências atuais (18/12/2026)

- [VersaTiles termos](https://versatiles.org/terms/) e [guia de tiles](https://docs.versatiles.org/guides/use_tiles_versatiles_org.html): serviço demo aberto, uso leve, sem raspagem ou download em massa; sem garantia.
- [Geocodificador VersaTiles](https://docs.versatiles.org/guides/use_geocode_versatiles_org.html): Photon, pesquisa explícita, CORS, limites e privacidade.
- [Política e privacidade FOSSGIS](https://routing.openstreetmap.de/about.html): rotas registradas no servidor, máximo uma solicitação por segundo, atribuição e correção do mapa.
- [Protomaps recorte de regiões](https://docs.protomaps.com/guide/getting-started), [camadas](https://docs.protomaps.com/basemaps/layers) e [catálogo diário](https://maps.protomaps.com/builds): dados ODbL, arquivos vetoriais e leituras parciais. Não usar arquivos planetários como serviço online; extração regional limitada.
