// Teste de fumaça: serve a pasta, abre no Chrome headless e exige um card por
// ferramenta/norma do tools.json nas duas visões (padrão e #normas).
// Um card a menos = entrada descartada, duplicada ou tools.json fora do ar.
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const RAIZ = __dirname;
const CHROME =
  process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

if (!fs.existsSync(CHROME)) {
  console.error("Chrome não encontrado. Defina CHROME_PATH.");
  process.exit(1);
}

const itens = JSON.parse(fs.readFileSync(path.join(RAIZ, "tools.json"), "utf8"));
const ferramentas = itens.filter((t) => t.tipo !== "norma");
const normas = itens.filter((t) => t.tipo === "norma");

const servidor = http.createServer((req, res) => {
  let arquivo = path.join(RAIZ, decodeURIComponent(req.url.split("?")[0]));
  if (arquivo.endsWith(path.sep)) arquivo = path.join(arquivo, "index.html");
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arquivo)] || "application/octet-stream" });
    res.end(dados);
  });
});

function despejarDom(url) {
  return new Promise((resolve, reject) => {
    const chrome = spawn(CHROME, [
      "--headless=new",
      "--disable-gpu",
      "--virtual-time-budget=8000",
      "--dump-dom",
      url,
    ]);
    let dom = "";
    chrome.stdout.on("data", (pedaco) => (dom += pedaco));
    const prazo = setTimeout(() => {
      chrome.kill();
      reject(new Error("Chrome não terminou em 30s"));
    }, 30000);
    chrome.on("close", () => {
      clearTimeout(prazo);
      resolve(dom);
    });
  });
}

function contar(dom, padrao) {
  return (dom.match(padrao) || []).length;
}

servidor.listen(0, "127.0.0.1", async () => {
  const porta = servidor.address().port;
  const erros = [];
  try {
    const domFerramentas = await despejarDom(`http://127.0.0.1:${porta}/`);
    const cards = contar(domFerramentas, /class="card"/g);
    if (cards !== ferramentas.length) erros.push(cards + " cards para " + ferramentas.length + " ferramentas em tools.json");
    if (domFerramentas.includes("Não foi possível carregar a lista")) erros.push("tools.json não carregou");

    // Visão Normas via hash na URL (deep link): exercita a aba inteira.
    const domNormas = await despejarDom(`http://127.0.0.1:${porta}/#normas`);
    const cardsNorma = contar(domNormas, /class="card card-norma"/g);
    if (cardsNorma !== normas.length) erros.push(cardsNorma + " cards de norma para " + normas.length + " normas em tools.json");
    if (!domNormas.includes("Exibindo " + normas.length + " de " + normas.length + " normas.")) erros.push("contador da visão Normas incorreto");
    if (!domNormas.includes("<article")) erros.push("cards sem <article> no DOM renderizado");

    // Sub-abas por ano da visão Normas (2026 e 2027 sempre existem, mesmo vazias).
    const semAno = normas.filter((t) => !Number.isInteger(t.anoPublicacao)).map((t) => t.id);
    if (semAno.length) erros.push("normas sem anoPublicacao: " + semAno.join(", "));
    ["Todos os anos", "2026", "2027"].forEach((rotulo) => {
      if (!domNormas.includes(rotulo)) erros.push("sub-aba de ano ausente no DOM: " + rotulo);
    });

    // HTML cru (sem JS) já traz os links das normas: SEO/preview não dependem do fetch.
    const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
    normas.forEach((t) => {
      if (!html.includes(t.url)) erros.push("URL de norma ausente no HTML cru: " + t.id);
    });
    if (html.includes("fonts.googleapis.com") || html.includes("fonts.gstatic.com")) erros.push("CSP ainda libera Google Fonts sem uso");
    if (!html.includes('rel="canonical"')) erros.push("canonical ausente");
    if (!html.includes("og:title")) erros.push("Open Graph ausente");
    if (!html.includes('application/ld+json')) erros.push("JSON-LD ausente");
    ["robots.txt", "sitemap.xml"].forEach((arq) => {
      if (!fs.existsSync(path.join(RAIZ, arq))) erros.push(arq + " ausente");
    });

    const js = fs.readFileSync(path.join(RAIZ, "app.js"), "utf8");
    if (js.includes('tools.json?v=" + Date.now()')) erros.push("fetch com timestamp (cache do navegador anulado)");
    if (js.includes('cache: "no-store"')) erros.push("fetch com no-store");
    if (!/contarFavoritosValidos\(\) \{[^}]*tipoDe\(t\) === "ferramenta"/.test(js)) erros.push("contador de favoritos soma normas na visão Ferramentas");
    if (!js.includes("viewerFrame.title =")) erros.push("título do iframe não é atualizado ao abrir");
    const iniVisao = js.indexOf("function setVisao");
    const trechoVisao = iniVisao >= 0 ? js.slice(iniVisao, js.indexOf("document.querySelectorAll", iniVisao)) : "";
    if (!trechoVisao.includes('busca.value = ""')) erros.push("setVisao não limpa a busca");
    if (!js.includes('location.hash === "#normas"') && !js.includes("hashNormas")) erros.push("hash #normas não é lido na carga");

    const css = fs.readFileSync(path.join(RAIZ, "styles.css"), "utf8");
    if (css.includes("contain-intrinsic-size: auto 280px")) erros.push("content-visibility nos cards do app.js (página pequena/above-the-fold)");
    if (!css.includes("grid-auto-rows: 1fr")) erros.push("cards sem linhas de mesma altura (grid-auto-rows)");
    if (!css.includes('[data-id="cst-cclasstrib"]') || !css.includes("line-clamp: 8")) erros.push("descrição do Consulta CST sem limite de 8 linhas");
  } catch (e) {
    erros.push(e.message);
  }
  servidor.close();
  if (erros.length) {
    console.error("FALHOU: " + erros.join("; "));
    process.exit(1);
  }
  console.log("OK: " + ferramentas.length + " ferramentas, " + normas.length + " normas, HTML cru com links");
});
