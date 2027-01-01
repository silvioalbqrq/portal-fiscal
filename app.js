const FAV_KEY = "hubfiscal:favoritos:v1";
// Aliases de IDs renomeados: favorito antigo -> ID atual (migração automática).
const FAV_ALIASES = {
  "danfe-reforma-nt2026-010": "danfe-reforma-nt2026",
  // 30/12/2026: cards individuais das IN RFB consolidados em "IN RFB em Foco".
  "in-rfb-2055-2021": "in-rfb-em-foco",
  "in-rfb-2353-2026": "in-rfb-em-foco",
  "in-rfb-2356-2026": "in-rfb-em-foco",
};
const ALLOWED_ORIGIN = "https://silvioalbqrq.github.io";

function isUrlSegura(url) {
  try {
    const u = new URL(url, ALLOWED_ORIGIN);
    return u.protocol === "https:" && u.origin === ALLOWED_ORIGIN;
  } catch (e) {
    return false;
  }
}

function validarFerramenta(t) {
  if (!t || typeof t !== "object") return false;
  if (typeof t.id !== "string" || !t.id.trim()) return false;
  if (typeof t.nome !== "string" || !t.nome.trim()) return false;
  if (typeof t.url !== "string" || !isUrlSegura(t.url)) return false;
  if (typeof t.categoria !== "string" || !t.categoria.trim()) return false;
  if (t.tipo !== undefined && t.tipo !== "ferramenta" && t.tipo !== "norma") return false;
  if (t.anoPublicacao !== undefined &&
      (!Number.isInteger(t.anoPublicacao) || t.anoPublicacao < 1900 || t.anoPublicacao > 2100)) return false;
  if (t.tags !== undefined && !Array.isArray(t.tags)) return false;
  return true;
}

function sanitizarLista(data) {
  const vistos = new Set();
  const limpa = [];
  (Array.isArray(data) ? data : []).forEach((t) => {
    if (!validarFerramenta(t)) {
      console.warn("[Hub Fiscal] entrada descartada em tools.json:", t && t.id);
      return;
    }
    if (vistos.has(t.id)) {
      console.warn("[Hub Fiscal] id duplicado descartado:", t.id);
      return;
    }
    vistos.add(t.id);
    limpa.push(t);
  });
  return limpa;
}

function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

let TOOLS = [];
let visaoAtual = "ferramenta";
let filtroAtual = "todos";
let anoAtual = "todos"; // sub-aba de ano da visão Normas ("todos" ou ano de publicação)

// Itens antigos sem "tipo" contam como ferramenta (compatibilidade).
function tipoDe(t) {
  return t.tipo === "norma" ? "norma" : "ferramenta";
}
let favoritos = new Set();
let falhouCarga = false;

const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const busca = document.getElementById("busca");
const resultadoInfo = document.getElementById("resultado-info");

const viewer = document.getElementById("viewer");
const viewerFrame = document.getElementById("viewer-frame");
const viewerTitle = document.getElementById("viewer-title");
const viewerUrl = document.getElementById("viewer-url");
const viewerOpen = document.getElementById("viewer-open");
const viewerLoading = document.getElementById("viewer-loading");

function carregarFavoritos() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) favoritos = new Set(arr.filter((x) => typeof x === "string"));
  } catch (e) {
    favoritos = new Set();
  }
}

function salvarFavoritos() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favoritos)));
  } catch (e) {
    console.warn("[Hub Fiscal] localStorage indisponível:", e && e.name);
  }
}

function alternarFavorito(tool, botao) {
  const fav = !favoritos.has(tool.id);
  if (fav) favoritos.add(tool.id);
  else favoritos.delete(tool.id);
  salvarFavoritos();
  // Reordenar no mesmo clique move o card sob o cursor; a ordem nova aparece no próximo carregamento.
  botao.classList.toggle("active", fav);
  botao.setAttribute("aria-pressed", fav ? "true" : "false");
  botao.setAttribute("aria-label", (fav ? "Remover dos favoritos: " : "Favoritar: ") + tool.nome);
  botao.setAttribute("title", fav ? "Remover dos favoritos" : "Favoritar");
  atualizarContadorFavoritos();
  if (filtroAtual === "favoritos") render();
}

function atualizarContadorFavoritos() {
  const el = document.getElementById("count-fav");
  if (el) el.textContent = contarFavoritosValidos();
}

function contarFavoritosValidos() {
  // O chip "Favoritos" existe só em Ferramentas: normas favoritadas não inflam o contador.
  if (!TOOLS.length) return favoritos.size;
  const ids = new Set(TOOLS.filter((t) => tipoDe(t) === "ferramenta").map((t) => t.id));
  let n = 0;
  favoritos.forEach((id) => { if (ids.has(id)) n++; });
  return n;
}

function sincronizarFavoritos() {
  // Só migra aliases; nunca descarta id desconhecido (tools.json pode falhar ou mudar).
  let mudou = false;
  const migrados = new Set();
  favoritos.forEach((id) => {
    const atual = FAV_ALIASES[id] || id;
    if (atual !== id) mudou = true;
    migrados.add(atual);
  });
  if (!mudou) return;
  favoritos = migrados;
  salvarFavoritos();
}

async function carregarFerramentas() {
  carregarFavoritos();
  try {
    // ?v= fixo trocado a cada deploy (como em app.js/styles.css): o Pages guarda 10 min
    // (max-age=600), então sem trocar a versão o CDN seguiria entregando o tools.json velho.
    // Nada de Date.now()/no-store: isso anulava o cache do navegador a cada visita.
    const resp = await fetch("tools.json?v=20261231-01");
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const data = await resp.json();
    const limpa = sanitizarLista(data);
    if (limpa.length === 0) throw new Error("JSON vazio ou inválido");
    TOOLS = limpa;
  } catch (e) {
    console.warn("[Hub Fiscal] tools.json indisponível:", e && e.message);
    falhouCarga = true;
    TOOLS = [];
  }
  sincronizarFavoritos();
  atualizarContadores();
  render();
}

function atualizarContadores() {
  const total = TOOLS.length;
  const nFerramentas = TOOLS.filter((t) => tipoDe(t) === "ferramenta").length;
  const nNormas = total - nFerramentas;
  const setText = (id, valor) => {
    const el = document.getElementById(id);
    if (el) el.textContent = valor;
  };
  setText("stat-ferramentas", nFerramentas);
  setText("stat-normas", nNormas);
  setText("seg-ferramentas", nFerramentas);
  setText("seg-normas", nNormas);
  setText("count-todos", nFerramentas);
  setText("count-normas", nNormas);
  construirSubabasAnos();
  setText("hero-total", total);
  setText("repo-count", total);
  setText("next-site", total + 1);
}

// Sub-abas por ano de publicação das normas: 2026 e 2027 sempre existem
// (2027 começa vazia, pronta para a primeira norma do ano); anos futuros
// entram sozinhos a partir do "anoPublicacao" de cada card em tools.json.
function construirSubabasAnos() {
  const caixa = document.getElementById("subabas-anos");
  if (!caixa) return;
  const normas = TOOLS.filter((t) => tipoDe(t) === "norma");
  const anos = new Set([2026, 2027]);
  normas.forEach((t) => { if (Number.isInteger(t.anoPublicacao)) anos.add(t.anoPublicacao); });
  const ordenados = Array.from(anos).sort((a, b) => a - b);
  caixa.replaceChildren();
  const criar = (valor, rotulo, total) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip chip-ano" + (anoAtual === valor ? " active" : "");
    btn.dataset.ano = valor;
    btn.setAttribute("aria-pressed", anoAtual === valor ? "true" : "false");
    btn.append(document.createTextNode(rotulo + " "));
    const cont = document.createElement("span");
    cont.textContent = total;
    btn.appendChild(cont);
    btn.addEventListener("click", () => {
      anoAtual = valor;
      caixa.querySelectorAll(".chip-ano").forEach((c) => {
        const ativa = c.dataset.ano === anoAtual;
        c.classList.toggle("active", ativa);
        c.setAttribute("aria-pressed", ativa ? "true" : "false");
      });
      render();
    });
    caixa.appendChild(btn);
  };
  criar("todos", "Todos os anos", normas.length);
  ordenados.forEach((ano) =>
    criar(String(ano), String(ano), normas.filter((t) => t.anoPublicacao === ano).length));
}

function normalizar(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function filtrar() {
  const termo = normalizar(busca.value.trim());
  const lista = TOOLS.filter((t) => {
    if (tipoDe(t) !== visaoAtual) return false;
    let okFiltro = true;
    if (visaoAtual === "norma") {
      if (filtroAtual !== "todos") okFiltro = t.orgao === filtroAtual;
      if (okFiltro && anoAtual !== "todos") okFiltro = t.anoPublicacao === Number(anoAtual);
    } else if (filtroAtual === "favoritos") okFiltro = favoritos.has(t.id);
    else if (filtroAtual !== "todos") okFiltro = t.categoria === filtroAtual;
    if (!okFiltro) return false;
    if (!termo) return true;
    const alvo = normalizar(t.nome + " " + t.descricao + " " + t.url + " " + (t.tags || []).join(" ") + " " + (t.categoriaLabel || "") + " " + (t.orgao || "") + " " + (t.anoPublicacao || "") + " " + (tipoDe(t) === "norma" ? "norma normas legislacao" : "ferramenta ferramentas"));
    return termo.split(/\s+/).every((p) => alvo.includes(p));
  });
  // favoritos (★) nas primeiras linhas; empate mantém o agrupamento do tools.json
  return lista.sort((a, b) => (favoritos.has(b.id) ? 1 : 0) - (favoritos.has(a.id) ? 1 : 0));
}

function criarCard(t) {
  // Montagem programática (sem innerHTML) evita tratar dados como HTML e segue o guia de segurança.
  const ehNorma = tipoDe(t) === "norma";
  const item = document.createElement("li");
  const article = document.createElement("article");
  article.className = ehNorma ? "card card-norma" : "card";
  article.setAttribute("data-id", t.id);
  item.appendChild(article);

  const top = document.createElement("header");
  top.className = "card-top";
  const badge = document.createElement("span");
  badge.className = ehNorma ? "badge badge-norma" : "badge";
  badge.textContent = ehNorma
    ? "Norma · " + (t.orgao || t.categoriaLabel || t.categoria) + (t.anoPublicacao ? " · " + t.anoPublicacao : "")
    : (t.categoriaLabel || t.categoria);
  const favBtn = document.createElement("button");
  favBtn.className = "fav-btn";
  favBtn.type = "button";
  favBtn.setAttribute("data-fav", "");
  favBtn.setAttribute("aria-pressed", "false");
  favBtn.setAttribute("title", "Favoritar");
  favBtn.textContent = "★";
  top.append(badge, favBtn);

  const h3 = document.createElement("h3");
  const titulo = document.createElement("a");
  titulo.href = t.url;
  titulo.target = "_blank";
  titulo.rel = "noopener noreferrer";
  titulo.textContent = t.nome;
  h3.appendChild(titulo);
  const p = document.createElement("p");
  p.textContent = t.descricao;

  const tagsBox = document.createElement("div");
  tagsBox.className = "tags";
  (t.tags || []).forEach((tag) => {
    const s = document.createElement("span");
    s.textContent = tag;
    tagsBox.appendChild(s);
  });

  const actions = document.createElement("footer");
  actions.className = "card-actions";
  const openBtn = document.createElement("button");
  openBtn.className = "btn btn-primary";
  openBtn.setAttribute("data-open", "");
  openBtn.type = "button";
  openBtn.textContent = ehNorma ? "Consultar norma" : "Abrir";
  actions.append(openBtn);

  const cardUrl = document.createElement("span");
  cardUrl.className = "card-url";
  cardUrl.textContent = t.url.replace("https://", "");

  article.append(top, h3, p, tagsBox, actions, cardUrl);
  return { item, favBtn, openBtn };
}

let renderSeq = 0;

async function cederThread() {
  if ("scheduler" in window && window.scheduler.yield) await window.scheduler.yield();
  else await new Promise((r) => setTimeout(r, 0));
}

async function render() {
  // Sequência impede que uma renderização antiga (busca rápida) sobrescreva a nova.
  const meu = ++renderSeq;
  const lista = filtrar();
  grid.replaceChildren();
  // Lotes de 12 em fragmentos: uma inserção por lote, com respiro entre lotes para não travar a thread.
  let frag = document.createDocumentFragment();
  let exibidos = 0;
  for (let i = 0; i < lista.length; i++) {
    const t = lista[i];
    if (!validarFerramenta(t)) continue;
    const fav = favoritos.has(t.id);
    const { item, favBtn, openBtn } = criarCard(t);
    favBtn.classList.toggle("active", fav);
    favBtn.setAttribute("aria-pressed", fav ? "true" : "false");
    favBtn.setAttribute("aria-label", (fav ? "Remover dos favoritos: " : "Favoritar: ") + t.nome);
    favBtn.setAttribute("title", fav ? "Remover dos favoritos" : "Favoritar");
    favBtn.addEventListener("click", () => alternarFavorito(t, favBtn));
    openBtn.addEventListener("click", () => abrirViewer(t));
    frag.appendChild(item);
    exibidos++;
    if (exibidos % 12 === 0 && i < lista.length - 1) {
      grid.appendChild(frag);
      frag = document.createDocumentFragment();
      await cederThread();
      if (meu !== renderSeq) return;
    }
  }
  if (meu !== renderSeq) return;
  grid.appendChild(frag);
  const rotulo = visaoAtual === "norma" ? "norma" : "ferramenta";
  const doTipo = TOOLS.filter((t) => tipoDe(t) === visaoAtual).length;
  empty.hidden = exibidos > 0;
  const anoVazio = visaoAtual === "norma" && anoAtual !== "todos" &&
    !TOOLS.some((t) => tipoDe(t) === "norma" && t.anoPublicacao === Number(anoAtual));
  document.getElementById("empty-titulo").textContent = falhouCarga
    ? "Não foi possível carregar"
    : anoVazio && !busca.value.trim() && filtroAtual === "todos"
      ? "Nenhuma norma de " + anoAtual + " ainda"
      : "Nenhuma " + rotulo + " encontrada";
  empty.querySelector("p").textContent = falhouCarga
    ? "Não foi possível carregar a lista. Verifique a conexão e recarregue a página."
    : anoVazio && !busca.value.trim() && filtroAtual === "todos"
      ? "A sub-aba de " + anoAtual + " já está pronta: quando a primeira legislação publicada em " + anoAtual + " entrar no catálogo, ela aparece aqui. Por enquanto, veja as normas de 2026."
      : filtroAtual === "favoritos" && !busca.value.trim()
      ? "Você ainda não favoritou nenhum item. Toque na estrela ★ de um card para fixá-lo aqui."
      : "Ajuste a busca ou o filtro.";
  atualizarContadorFavoritos();
  resultadoInfo.textContent = "Exibindo " + exibidos + " de " + doTipo +
    (visaoAtual === "norma"
      ? " normas" + (anoAtual !== "todos" ? " · ano de publicação " + anoAtual : "") + "."
      : " ferramentas.");
}

function abrirViewer(tool) {
  if (!validarFerramenta(tool)) {
    console.warn("[Hub Fiscal] URL bloqueada:", tool && tool.url);
    return;
  }
  viewerTitle.textContent = tool.nome;
  viewerUrl.textContent = tool.url;
  viewerOpen.href = tool.url;
  viewerOpen.setAttribute("rel", "noopener noreferrer");
  viewerLoading.style.display = "grid";
  viewerLoading.textContent = "Carregando " + tool.nome + "…";
  viewerFrame.title = "Visualizador: " + tool.nome;
  viewerFrame.src = tool.url;
  // <dialog> modal já prende o foco, responde ao Esc e deixa o fundo inerte.
  // O scroll por trás é contido via CSS (overscroll-behavior em .viewer:modal e ::backdrop), sem mexer em html/body.
  viewer.showModal();
}

function fecharViewer() {
  if (viewer.open) viewer.close();
  // Limpeza síncrona: o evento "close" do <dialog> não dispara em toda build do Chromium.
  viewerFrame.src = "about:blank"; // descarrega a ferramenta; src="" faria o iframe carregar o próprio Hub
}

viewerFrame.addEventListener("load", () => {
  viewerLoading.style.display = "none";
});
document.getElementById("viewer-close").addEventListener("click", fecharViewer);
viewer.addEventListener("cancel", fecharViewer); // Esc
viewer.addEventListener("close", fecharViewer);

// Light-dismiss (clique no backdrop) para navegadores sem suporte ao atributo closedby (ex.: Safari).
if (!("closedBy" in HTMLDialogElement.prototype)) {
  // Testa a posição do ponteiro, não event.target: o próprio <dialog> é alvo no padding e nos vãos entre filhos.
  const foraDoDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressionouFora = false;
  viewer.addEventListener("pointerdown", (e) => { pressionouFora = foraDoDialog(e, viewer); });
  viewer.addEventListener("pointerup", (e) => { if (pressionouFora && foraDoDialog(e, viewer)) fecharViewer(); });
}
document.getElementById("viewer-reload").addEventListener("click", () => {
  try {
    viewerLoading.style.display = "grid";
    const atual = viewerFrame.getAttribute("src") || viewerOpen.href;
    viewerFrame.src = atual;
  } catch (e) {
    console.warn("[Hub Fiscal] reload via src:", e && e.message);
    viewerFrame.src = viewerOpen.href;
  }
});

function setVisao(visao) {
  visaoAtual = visao === "norma" ? "norma" : "ferramenta";
  filtroAtual = "todos";
  anoAtual = "todos";
  // Termo de busca não atravessa a troca de aba (senão "xml" esconderia todas as normas).
  busca.value = "";
  // Visão na URL: reload, voltar e link compartilhado retomam a aba certa.
  history.replaceState(null, "", visaoAtual === "norma" ? "#normas" : "#ferramentas");
  construirSubabasAnos();
  document.querySelectorAll("[data-visao-btn]").forEach((b) => {
    const ativa = b.dataset.visaoBtn === visaoAtual;
    b.classList.toggle("active", ativa);
    b.setAttribute("aria-pressed", ativa ? "true" : "false");
  });
  document.getElementById("filtros-ferramentas").hidden = visaoAtual !== "ferramenta";
  document.getElementById("filtros-normas").hidden = visaoAtual !== "norma";
  document.getElementById("anos-normas").hidden = visaoAtual !== "norma";
  document.querySelectorAll(".chip[data-filter]").forEach((c) => {
    const ehTodos = c.dataset.filter === "todos" && !c.closest("#filtros-normas") === (visaoAtual === "ferramenta");
    c.classList.toggle("active", ehTodos);
    c.setAttribute("aria-pressed", ehTodos ? "true" : "false");
  });
  document.getElementById("catalogo-titulo").textContent = visaoAtual === "norma" ? "Normas e legislação" : "Ferramentas";
  busca.placeholder = visaoAtual === "norma" ? "Nome, órgão, ano ou tema… (ex: Dirbi, SINIEF, 2026)" : "Nome, tag ou uso… (ex: XML, ISS, DAS)";
  render();
}

document.querySelectorAll("[data-visao-btn]").forEach((btn) => {
  btn.addEventListener("click", () => setVisao(btn.dataset.visaoBtn));
});

// Links da nav trocam a visão e rolam até o catálogo (#normas não tem elemento próprio).
document.querySelectorAll("[data-visao]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    setVisao(link.dataset.visao);
    document.getElementById("ferramentas").scrollIntoView();
  });
});

// Voltar/avançar do navegador e deep link (#normas) retomam a visão da URL.
window.addEventListener("hashchange", () => {
  const alvo = location.hash === "#normas" ? "norma" : "ferramenta";
  if (alvo !== visaoAtual) setVisao(alvo);
});

document.querySelectorAll(".chip[data-filter]").forEach((chip) => {
  chip.addEventListener("click", () => {
    chip.closest(".filters").querySelectorAll(".chip[data-filter]").forEach((c) => {
      c.classList.remove("active");
      c.setAttribute("aria-pressed", "false");
    });
    chip.classList.add("active");
    chip.setAttribute("aria-pressed", "true");
    filtroAtual = chip.dataset.filter;
    render();
  });
});
busca.addEventListener("input", debounce(render, 150));
document.getElementById("limpar").addEventListener("click", () => {
  busca.value = "";
  filtroAtual = "todos";
  anoAtual = "todos";
  construirSubabasAnos();
  document.querySelectorAll(".chip[data-filter]").forEach((c) => {
    const ehTodos = c.dataset.filter === "todos" && !c.closest("#filtros-normas") === (visaoAtual === "ferramenta");
    c.classList.toggle("active", ehTodos);
    c.setAttribute("aria-pressed", ehTodos ? "true" : "false");
  });
  render();
  busca.focus();
});

document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-copy");
    const el = document.getElementById(id);
    if (!el) return;
    const texto = (el.getAttribute("data-full") || el.textContent || "").trim();
    if (!texto || texto === "a informar") return;
    try {
      await navigator.clipboard.writeText(texto);
      btn.textContent = "Copiado!";
      setTimeout(() => { btn.textContent = "Copiar"; }, 1500);
    } catch (e) {
      console.warn("[Hub Fiscal] clipboard indisponível:", e && e.name);
    }
  });
});

document.querySelectorAll("[data-reveal]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const el = document.getElementById(link.getAttribute("data-reveal"));
    if (!el) return;
    const full = el.getAttribute("data-full") || "";
    if (!el.getAttribute("data-short")) el.setAttribute("data-short", el.textContent);
    const short = el.getAttribute("data-short");
    const mostrandoTudo = el.textContent === full;
    el.textContent = mostrandoTudo ? short : full;
    link.textContent = mostrandoTudo ? "ver chave completa" : "ocultar";
    link.setAttribute("aria-expanded", mostrandoTudo ? "false" : "true");
    // Mantém o texto visível dentro do nome acessível (Label in Name).
  });
});

// Deep link: abrir com #normas já cai na visão Normas (a carga abaixo renderiza de novo).
if (location.hash === "#normas") setVisao("norma");
carregarFerramentas();
