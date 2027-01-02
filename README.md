# Hub Fiscal — Canivete Suíço da Área Fiscal

Portal que reúne as ferramentas fiscais e os conjuntos de normas comentadas do GitHub Pages em um só lugar, em duas visões: **Ferramentas** e **Normas**.

**Regra de ouro:** o Hub não copia código. Cada card abre a URL oficial ao vivo
(`iframe` interno + botão nova aba). Atualizou o repositório original no GitHub Pages,
atualizou aqui automaticamente.

## A lista oficial é `tools.json`

Um bloco por item (`id`, `nome`, `descricao`, `url`, `categoria`, `categoriaLabel`, `tipo`, `tags`). `tipo` é `"ferramenta"` (padrão) ou `"norma"`; nas normas, `orgao` (`RFB/CGIBS`, `RFB`, `CONFAZ`, `CGSN`, `Congresso Nacional`, `Senado Federal`, `CARF`, `RFB/CNPJ`, `MF/CGIBS`, `CHAT`, `CGIBS`) alimenta o filtro por emissor da visão Normas e `anoPublicacao` (ex.: `2026`) alimenta as **sub-abas por ano de publicação** (2026 e 2027 sempre existem; anos seguintes entram sozinhos a partir do campo). O ano também aparece no selo do card. Atualizado em 30/12/2026, com os cards da Lei nº 15.588/2026 e da Resolução do Senado Federal nº 61/2026 na sub-aba 2026 e os filtros de órgão Congresso Nacional, Senado Federal e CARF. Também em 30/12/2026, os cards individuais das IN RFB nº 2.055/2021, 2.353/2026 e 2.356/2026 foram consolidados no card único "IN RFB em Foco" (`anoPublicacao` 2026, ano da maioria e das INs mais recentes do índice, que reúne também a IN RFB nº 2.355/2026, em ordem crescente de número); sem card publicado em 2021, a sub-aba 2021 deixa de ser gerada (2026 e 2027 sempre existem). Em 31/12/2026, o card "IN RFB em Foco" passou a citar também a IN RFB nº 2.359/2026 (retenção conjunta de 4,65% mantida até 28/02/2027, vigência da IN RFB nº 2.356/2026 em 01/03/2027), incluída no índice depois da nº 2.356/2026, na ordem de número; rodapé atualizado em 31/12/2026.
A ordem do arquivo é a ordem dos cards; favoritos ficam nas primeiras linhas.
Nenhuma outra parte do projeto repete essa lista.

Depois de editar o `tools.json`, rode `node gerar-html.js` antes de publicar: ele pré-renderiza os cards no HTML cru (SEO e quem abre sem JS já veem os links) e regenera o JSON-LD e os contadores do `index.html` a partir do `tools.json` — sem duplicar a lista à mão. A visão Normas tem endereço próprio: `index.html#normas` (o clique grava `#normas`/`#ferramentas` na URL).

## Publicar como `portal-fiscal` no GitHub Pages

1. No GitHub, crie o repositório público `portal-fiscal`.
2. Suba para a raiz: `index.html`, `styles.css`, `app.js`, `tools.json`, `robots.txt`, `sitemap.xml` e `assets/fonts/plus-jakarta-latin.woff2` (fonte auto-hospedada e pré-carregada).
3. Em **Settings → Pages → Deploy from branch → `main` / `/ (root)`**.
4. Acesse `https://silvioalbqrq.github.io/portal-fiscal/`.
5. Mudou `app.js`, `styles.css` ou o conteúdo do `tools.json`? Troque o `?v=` correspondente em `index.html` (no caso do `tools.json`, troque nos dois lugares: o `<link rel="preload">` e o `fetch` em `app.js`).
   O Pages guarda os arquivos por 10 minutos; sem trocar a versão, o visitante continua com o antigo.

Teste local — o `fetch` de `tools.json` não funciona em `file://`, então use um servidor:
`python -m http.server 8000` na pasta e abra `http://localhost:8000/`.

Teste de fumaça (Chrome headless, exige Node): `node teste-fumaca.js`.

Favoritos: estrela ★ em cada card, salvos no `localStorage` (`hubfiscal:favoritos:v1`) + filtro "Favoritos".

Em 31/12/2026, entrou o card da Portaria Conjunta MF/CGIBS nº 20/2026 (lista de 875 medicamentos com alíquota zero de IBS e CBS) na aba Normas, sub-aba 2026, com órgão MF/CGIBS; o card dos atos foi atualizado para Atos Conjuntos nº 1 a 33 e Técnicos nº 1 a 18, e os cards da Calculadora Regime Regular, da Consulta CST × cClassTrib e do 50 Segmentos passaram a citar a lista de medicamentos, depois da atualização dos sites. Catálogo com 45 itens (35 Ferramentas, 10 Normas).

Em 31/12/2026, entrou o card da Portaria Conjunta MF/CGIBS nº 19/2026 (revisão da lista de 116 insumos para fabricação de defensivos agropecuários com redução de 60% de IBS e CBS, Anexo IX da LC nº 214/2025) na aba Normas, sub-aba 2026, com órgão MF/CGIBS, logo após o card da nº 20/2026; o card dos atos passou a citar as nº 19 e 20/2026. Catálogo com 46 itens (35 Ferramentas, 11 Normas).

Em 31/12/2026, os cards da Calculadora Regime Regular, do 50 Segmentos e da Consulta CST × cClassTrib passaram a citar também a Portaria Conjunta MF/CGIBS nº 19/2026 (lista de 116 insumos para fabricação de defensivos, redução de 60% de IBS e CBS, Anexo IX da LC nº 214/2025), depois da atualização dos sites; o HTML pré-renderizado foi regenerado a partir do `tools.json`. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas).

Em 01/01/2027, o card dos atos passou a citar a Resolução CHAT nº 1/2026 (instalação do Comitê de Harmonização das Administrações Tributárias, em Outras normas) e o Perguntas e Respostas da RFB sobre a transição do PIS/Pasep e da Cofins para a CBS (documento relacionado de orientação), incluídos no site dos atos nessa data; rodapé atualizado em 01/01/2027. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas).

Em 01/01/2027, o card dos atos foi renomeado para "Atos, Atos Técnicos e Portarias Conjuntas", cobrindo expressamente as três séries (Atos Conjuntos nº 1 a 33, Atos Técnicos Conjuntos nº 1 a 18 e as 9 Portarias Conjuntas publicadas no site); os cards individuais das Portarias Conjuntas MF/CGIBS nº 19 e 20/2026 foram removidos para não duplicar a série, com as páginas de análise preservadas no site dos atos e acessíveis pelo card único. Catálogo com 44 itens (35 Ferramentas, 9 Normas); rodapé atualizado em 01/01/2027.

Em 01/01/2027, entraram os cards próprios da Resolução CHAT nº 1/2026 (instalação do Comitê de Harmonização das Administrações Tributárias, órgão CHAT, com filtro próprio) e do Perguntas e Respostas da RFB sobre a Reforma Tributária (orientação, não norma; edição de 30/12/2026, nove questões da transição PIS/Pasep e Cofins para a CBS, com a divergência da Questão 7 registrada), na aba Normas, sub-aba 2026, linkando as páginas do site dos atos; a menção detalhada aos dois itens e as tags exclusivas deles saíram do card "Atos, Atos Técnicos e Portarias Conjuntas" para não duplicar. Catálogo com 46 itens (35 Ferramentas, 11 Normas); rodapé atualizado em 01/01/2027.

Em 01/01/2027, o card das Instruções Normativas da Receita Federal foi renomeado para "Instruções Normativas RFB", mantidos id, link para o índice no site dos atos, categoria, sub-aba 2026, posição, descrição e tags, com as 5 INs analisadas em ordem crescente de número (nº 2.055/2021, 2.353, 2.355, 2.356 e 2.359/2026); rodapé atualizado em 01/01/2027. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas).

Em 01/01/2027, a descrição do card do Perguntas e Respostas da RFB foi ajustada à leitura adotada na página do documento para a Questão 7: valores não recebidos, ainda que de parcelas não vencidas, de operações realizadas até 28/02/2027 na base de fevereiro de 2027, com a divergência com a Resolução CGSN nº 196/2026 mantida registrada; rodapé atualizado em 01/01/2027. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas).

Em 01/01/2027, os cards da aba Ferramentas ficaram compactos (altura aproximada de metade): descrições resumidas em `tools.json`, com o texto completo preservado no campo `busca` (só para a busca, não exibido), até 4 tags visíveis por card e espaçamentos/botão menores via CSS escopado em `:not(.card-norma)`; a aba Normas não mudou. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas); rodapé atualizado em 01/01/2027.

Em 01/01/2027, os cards da aba Normas ficaram compactos na mesma altura dos de Ferramentas: descrições das 11 Normas resumidas em `tools.json`, com o texto completo preservado no campo `busca` (só para a busca, não exibido), até 4 tags visíveis por card, URL textual oculta e o mesmo CSS compacto nas duas abas. Catálogo segue com 46 itens (35 Ferramentas, 11 Normas); rodapé atualizado em 01/01/2027.

Em 01/01/2027, entrou o card "Resoluções CGIBS" na aba Normas, sub-aba 2026, com órgão CGIBS e filtro próprio, linkando o índice novo no site dos atos com as 24 resoluções vigentes do CGIBS (nº 1 a 26/2026 na lista oficial, revogadas as nº 11 e 19/2026), destaque para a nº 6/2026, o Regulamento do IBS, alterada pelas nº 13 e 23/2026; descrição já no padrão compacto, com o texto completo no campo `busca`. Catálogo com 47 itens (35 Ferramentas, 12 Normas); rodapé atualizado em 01/01/2027.

Em 01/01/2027, entrou o card "Cartilhas Orientativas" na aba Normas, sub-aba 2026, órgão RFB/CGIBS, linkando a página nova de análise completa no site dos atos: cartilha da Receita Federal sobre a CBS, oito páginas de perguntas e respostas divulgada em dezembro de 2026, e cartilhas orientativas do CGIBS sobre o IBS, volume 1 de emissão da NF-e do IBS, de 14/11/2025, e volume 2 do Sistema de Apuração Assistida, de 26/01/2026; orientação, não norma, com ressalva registrada de que o texto oficial da cartilha da CBS ainda fala em CBS de 01/01/2027, sem o marco de cobrança de 01/03/2027. Descrição já no padrão compacto, com o texto completo no campo `busca`. Catálogo com 48 itens (35 Ferramentas, 13 Normas); rodapé atualizado em 01/01/2027.

Em 02/01/2027, o card "Cartilhas Orientativas" foi ajustado à correção da página no site dos atos: links diretos oficiais dos três arquivos incluídos — cartilha da CBS, 8 páginas, e volumes 1 (versão 1.00, base NT 2025.002-RTC v1.30, 51 páginas) e 2 (versão 1.00, MOC-IBS, 38 páginas) do CGIBS —, com as lacunas encerradas e a ressalva de 01/03/2027 mantida; descrição e campo `busca` atualizados, sem duplicar card. Catálogo segue com 48 itens (35 Ferramentas, 13 Normas); rodapé atualizado em 02/01/2027.

Em 02/01/2027, o card dos Ajustes SINIEF foi renomeado para "Ajustes SINIEF", sem complemento, mantidos id, link, posição e categoria; a página de destino teve o título visível ajustado na mesma data, sem mudar a URL. Conferência da série em fonte oficial (CONFAZ e DOU): último pacote é o dos Ajustes nº 41 a 46/2026 (Despacho nº 59/2026, DOU 10/12/2026); Despachos nº 56 a 64/2026 não trazem Ajuste SINIEF e não foi localizado Ajuste nº 47/2026 nem Ajuste de 2027 até 02/01/2027. Descrição e campo `busca` atualizados; catálogo segue com 48 itens (35 Ferramentas, 13 Normas); rodapé atualizado em 02/01/2027.

Em 02/01/2027, o card das Resoluções CGSN foi renomeado para "Resoluções CGSN", sem complemento, mantidos id, link, posição, categoria, conteúdo, descrição (nº 185 a 200/2026, com a nº 200/2026) e campo `busca`; a página de destino não trazia o complemento no título. Catálogo segue com 48 itens (35 Ferramentas, 13 Normas); rodapé atualizado em 02/01/2027.
