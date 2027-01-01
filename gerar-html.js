// Gera o HTML pré-renderizado (cards + JSON-LD + contadores) a partir do tools.json.
// Rode `node gerar-html.js` depois de editar o tools.json e antes de publicar:
// sem isto, o HTML cru volta a nascer vazio e o SEO/preview perdem os links.
// O app.js segue sendo a fonte única em runtime; isto só semeia o estado inicial.
const fs = require("fs");
const path = require("path");

const RAIZ = __dirname;
const itens = JSON.parse(fs.readFileSync(path.join(RAIZ, "tools.json"), "utf8"));
let html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8").replace(/\r\n/g, "\n");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function selo(t) {
  if (t.tipo === "norma") {
    return "Norma · " + (t.orgao || t.categoriaLabel || t.categoria) + (t.anoPublicacao ? " · " + t.anoPublicacao : "");
  }
  return t.categoriaLabel || t.categoria;
}

function card(t) {
  const ehNorma = t.tipo === "norma";
  const tags = (t.tags || []).map((tag) => `<span>${esc(tag)}</span>`).join("");
  const tagsBox = tags ? `<div class="tags">${tags}</div>` : "";
  return [
    `<li><article class="card${ehNorma ? " card-norma" : ""}" data-id="${esc(t.id)}">` +
      `<header class="card-top"><span class="badge${ehNorma ? " badge-norma" : ""}">${esc(selo(t))}</span>` +
      `<button class="fav-btn" type="button" data-fav aria-pressed="false" title="Favoritar">★</button></header>` +
      `<h3><a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">${esc(t.nome)}</a></h3>` +
      `<p>${esc(t.descricao)}</p>${tagsBox}` +
      `<footer class="card-actions"><button class="btn btn-primary" type="button" data-open>${ehNorma ? "Consultar norma" : "Abrir"}</button></footer>` +
      `<span class="card-url">${esc(String(t.url).replace("https://", ""))}</span>` +
      `</article></li>`,
  ].join("\n");
}

// Cards pré-renderizados dentro de <ul id="grid">.
const cards = itens.map(card).join("\n");
if (!/<!-- cards:gerado-inicio -->[\s\S]*<!-- cards:gerado-fim -->/.test(html)) {
  throw new Error("marcadores dos cards não encontrados em index.html");
}
html = html.replace(/<!-- cards:gerado-inicio -->[\s\S]*<!-- cards:gerado-fim -->/, "<!-- cards:gerado-inicio -->\n" + cards + "\n<!-- cards:gerado-fim -->");

// JSON-LD (WebSite + ItemList do catálogo) entre os marcadores do <head>.
const ld = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Hub Fiscal",
      url: "https://silvioalbqrq.github.io/portal-fiscal/",
      inLanguage: "pt-BR",
      description: "Portal que reúne ferramentas fiscais e conjuntos de normas comentadas em um só lugar.",
    },
    {
      "@type": "ItemList",
      name: "Catálogo Hub Fiscal",
      numberOfItems: itens.length,
      itemListElement: itens.map((t, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: t.nome,
        url: t.url,
      })),
    },
  ],
};
const ldHtml = `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2).replace(/</g, "\\u003c")}\n</script>`;
if (!/<!-- jsonld:gerado-inicio -->[\s\S]*<!-- jsonld:gerado-fim -->/.test(html)) {
  throw new Error("marcadores do JSON-LD não encontrados em index.html");
}
html = html.replace(/<!-- jsonld:gerado-inicio -->[\s\S]*<!-- jsonld:gerado-fim -->/, "<!-- jsonld:gerado-inicio -->\n" + ldHtml + "\n<!-- jsonld:gerado-fim -->");

// Contadores iniciais (o app.js recalcula ao carregar; sem JS, o HTML já está certo).
const total = itens.length;
const nFerramentas = itens.filter((t) => t.tipo !== "norma").length;
const nNormas = total - nFerramentas;
function preencher(id, valor) {
  const re = new RegExp(`(id="${id}"[^>]*>)[^<]*(<)`);
  if (!re.test(html)) throw new Error("id não encontrado: " + id);
  html = html.replace(re, `$1${valor}$2`);
}
preencher("stat-ferramentas", nFerramentas);
preencher("stat-normas", nNormas);
preencher("seg-ferramentas", nFerramentas);
preencher("seg-normas", nNormas);
preencher("count-todos", nFerramentas);
preencher("count-normas", nNormas);
preencher("hero-total", total);
preencher("repo-count", total);
preencher("next-site", total + 1);
html = html.replace(/>Carregando itens…</, `>${total} itens no catálogo.<`);

fs.writeFileSync(path.join(RAIZ, "index.html"), html);
console.log("OK: " + total + " cards pré-renderizados (" + nFerramentas + " ferramentas, " + nNormas + " normas)");
