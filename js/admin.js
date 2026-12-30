const $ = (s) => document.querySelector(s);
const moeda = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const emTexto = (c) => (c / 100).toFixed(2).replace(".", ",");

// Aceita "12,50", "12.50", "1.200" e "R$ 1.200,00". Devolve NaN se não for número.
// Devolve o número com 55, "" se vazio, ou null se estiver incompleto
function lerZap(t) {
  const n = String(t).replace(/\D/g, "");
  if (!n) return "";
  if (n.length === 10 || n.length === 11) return `55${n}`;
  return /^55\d{10,11}$/.test(n) ? n : null;
}

function lerNumero(t) {
  let s = String(t).replace(/R\$|\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

const FORMAS = {
  unidade: { base: 1, unidade: "un." }, cento: { base: 100, unidade: "un." }, quilo: { base: 1, unidade: "kg" },
  hora: { base: 1, unidade: "h" }, servico: { base: 1, unidade: "serv." },
};
const formaDe = (p) => Object.keys(FORMAS).find((f) => FORMAS[f].base === (p.base || 1) && FORMAS[f].unidade === p.unidade) || "unidade";

let dados = window.cadastroInicial;
let editando = null;   // id do item aberto no formulário
let foto = "";
let excluir = null;    // id aguardando o segundo clique
const form = $("#produto");
const campos = form.elements;

// Grava no banco e só então atualiza a tela
let salvando = false;
async function salvar(novo) {
  if (salvando) return false;
  salvando = true;
  $("#estado").textContent = "Salvando...";
  try {
    await Dados.gravar(novo, dados);
    dados = novo;
    $("#estado").textContent = "Salvo.";
    return true;
  } catch (e) {
    $("#estado").textContent = e.status === 409
      ? "Não salvei: o cadastro foi alterado em outro aparelho. Atualize a página e faça de novo."
      : !Banco.logado() || e.status === 401
        ? "Sua sessão terminou. Atualize a página e entre de novo."
        : "Não foi possível salvar. Confira a internet e tente de novo.";
    return false;
  } finally {
    salvando = false;
  }
}

function listar() {
  $("#lista").innerHTML = dados.produtos.map((p) => `
    <li>
      <div><strong>${esc(p.nome)}</strong>
        <small>${esc(p.categoria)} · ${p.sobConsulta ? "Sob consulta" : `${moeda(p.preco)} (${formaDe(p)})`}${p.oculto ? " · escondido" : ""}</small></div>
      <button type="button" data-editar="${p.id}">Editar</button>
      <button type="button" data-excluir="${p.id}">${excluir === p.id ? "Confirmar exclusão" : "Excluir"}</button>
    </li>`).join("") || "<li>Nada cadastrado ainda.</li>";
  $("#categorias").innerHTML = [...new Set(dados.produtos.map((p) => p.categoria))].map((c) => `<option value="${esc(c)}">`).join("");
}

function mostrarFoto() {
  $("#previa").hidden = !foto;
  if (foto) $("#previa img").src = foto;
}

// Uma linha por sabor: nome e quanto custa a mais
function linhaOpcao(o = {}) {
  const linha = document.createElement("div");
  linha.className = "opcao";
  linha.innerHTML = `<label>Nome<input data-nome maxlength="40" placeholder="Ex.: Ninho"></label>
    <label>A mais (R$)<input data-extra inputmode="decimal" placeholder="0,00"></label>
    <button type="button" class="remover">tirar</button>`;
  linha.querySelector("[data-nome]").value = o.nome || "";
  linha.querySelector("[data-extra]").value = o.extra ? emTexto(o.extra) : "";
  $("#opcoes").append(linha);
  return linha;
}
function mostrarQuantidade() {
  const fixa = campos.tipoQtd.value === "fixa";
  $("#qtd-fixa").hidden = !fixa;
  $("#qtd-livre").hidden = fixa;
}

function abrir(p) {
  form.reset();
  editando = p?.id || null;
  foto = p?.foto || "";
  $("#titulo-form").textContent = p ? "Editar cadastro" : "Novo cadastro";
  $("#erro").textContent = "";
  $("#opcoes").replaceChildren();
  if (p) {
    campos.tipoQtd.value = p.quantidades ? "fixa" : "livre";
    (p.opcoes || []).forEach(linhaOpcao);
    for (const nome of ["nome", "categoria", "desc", "rotuloOpcao", "whatsapp"]) campos[nome].value = p[nome] || "";
    campos.sobConsulta.checked = !!p.sobConsulta;
    campos.oculto.checked = !!p.oculto;
    campos.forma.value = formaDe(p);
    campos.preco.value = p.sobConsulta ? "" : emTexto(p.preco);
    campos.min.value = String(p.min).replace(".", ",");
    campos.passo.value = String(p.passo).replace(".", ",");
    campos.quantidades.value = (p.quantidades || []).join(", ");
  }
  $("#campos-preco").hidden = campos.sobConsulta.checked;
  mostrarQuantidade();
  mostrarFoto();
}

// Reduz a foto para não lotar o armazenamento
async function reduzir(arquivo) {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 600 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const ctx = tela.getContext("2d");
  ctx.fillStyle = "#F4E3D3";
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  return tela.toDataURL("image/jpeg", 0.8);
}

campos.foto.addEventListener("change", async () => {
  if (!campos.foto.files[0]) return;
  try { foto = await reduzir(campos.foto.files[0]); mostrarFoto(); }
  catch { $("#erro").textContent = "Não consegui abrir essa foto. Use JPG ou PNG."; }
});
$("#tirar-foto").addEventListener("click", () => { foto = ""; campos.foto.value = ""; mostrarFoto(); });
campos.sobConsulta.addEventListener("change", () => { $("#campos-preco").hidden = campos.sobConsulta.checked; });
form.addEventListener("change", (e) => { if (e.target.name === "tipoQtd") mostrarQuantidade(); });
$("#nova-opcao").addEventListener("click", () => linhaOpcao().querySelector("input").focus());
$("#opcoes").addEventListener("click", (e) => { if (e.target.matches(".remover")) e.target.closest(".opcao").remove(); });
$("#novo").addEventListener("click", () => { abrir(); campos.nome.focus(); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const falhar = (m) => { $("#erro").textContent = m; };
  const nome = campos.nome.value.trim();
  const categoria = campos.categoria.value.trim();
  const sobConsulta = campos.sobConsulta.checked;
  const preco = Math.round(lerNumero(campos.preco.value) * 100);
  const fixa = campos.tipoQtd.value === "fixa";
  const quantidades = fixa ? campos.quantidades.value.split(/[,;\/]|\s+/).filter(Boolean).map(lerNumero).sort((a, b) => a - b) : [];
  if (fixa && (!quantidades.length || quantidades.some((n) => !(n > 0)))) return falhar("Informe os tamanhos. Ex.: 25, 75, 100");
  const min = fixa ? quantidades[0] : lerNumero(campos.min.value);
  const passo = fixa ? quantidades[0] : lerNumero(campos.passo.value);
  if (!nome) return falhar("Informe o nome.");
  if (!categoria) return falhar("Informe a categoria.");
  if (!sobConsulta && !(preco > 0)) return falhar("Informe um preço maior que zero ou marque \"sob consulta\".");
  if (!(min > 0) || !(passo > 0)) return falhar("Quantidade mínima e aumento precisam ser maiores que zero.");

  const opcoes = [];
  for (const linha of $("#opcoes").children) {
    const opcao = linha.querySelector("[data-nome]").value.trim();
    const extra = linha.querySelector("[data-extra]").value.trim();
    if (!opcao && !extra) continue;
    const valor = extra ? Math.round(lerNumero(extra) * 100) : 0;
    if (!opcao || Number.isNaN(valor)) return falhar("Confira o nome e o valor de cada sabor.");
    opcoes.push({ nome: opcao, extra: valor });
  }

  const whatsapp = lerZap(campos.whatsapp.value);
  if (whatsapp === null) return falhar("WhatsApp: informe o DDD e o número.");

  const anterior = dados.produtos.find((p) => p.id === editando);
  const item = {
    id: editando || `item-${Date.now().toString(36)}`,
    nome, categoria, whatsapp, desc: campos.desc.value.trim(),
    arte: anterior?.arte, foto, oculto: campos.oculto.checked,
    sobConsulta, ...FORMAS[campos.forma.value], preco: sobConsulta ? 0 : preco, min, passo,
  };
  if (quantidades.length) item.quantidades = quantidades;
  if (opcoes.length) Object.assign(item, { opcoes, rotuloOpcao: campos.rotuloOpcao.value.trim() || "Opção" });

  const produtos = anterior ? dados.produtos.map((p) => p.id === item.id ? item : p) : [...dados.produtos, item];
  if (!await salvar({ ...dados, produtos })) return;
  abrir();
  listar();
  $("#erro").textContent = `"${item.nome}" salvo.`;
});

$("#lista").addEventListener("click", async (e) => {
  const { editar, excluir: apagar } = e.target.dataset;
  if (editar) {
    excluir = null;
    abrir(dados.produtos.find((p) => p.id === editar));
    listar();
    form.scrollIntoView({ block: "start" });
  } else if (apagar) {
    if (excluir !== apagar) excluir = apagar;
    else {
      if (!await salvar({ ...dados, produtos: dados.produtos.filter((p) => p.id !== apagar) })) return;
      excluir = null;
      if (editando === apagar) abrir();
    }
    listar();
  }
});

const regras = $("#regras").elements;
const NUMEROS = ["antecedenciaDias", "validadeDias", "sinalPercentual"];
function preencherRegras() {
  const c = dados.config;
  regras.whatsapp.value = c.whatsapp;
  NUMEROS.forEach((n) => { regras[n].value = c[n]; });
  regras.pagamento.value = c.pagamento;
  regras.exemplo.checked = c.exemplo;
}

$("#regras").addEventListener("submit", async (e) => {
  e.preventDefault();
  const aviso = (m) => { $("#aviso-regras").textContent = m; };
  const config = {
    whatsapp: lerZap(regras.whatsapp.value),
    exemplo: regras.exemplo.checked,
    pagamento: regras.pagamento.value.trim(),
  };
  NUMEROS.forEach((n) => { config[n] = regras[n].value === "" ? NaN : Math.round(Number(regras[n].value)); });
  if (NUMEROS.some((n) => !(config[n] >= 0)) || config.sinalPercentual > 100) return aviso("Confira os números.");
  if (config.whatsapp === null) return aviso("WhatsApp: informe o DDD e o número.");
  if (await salvar({ ...dados, config })) { preencherRegras(); aviso("Regras salvas."); }
});

$("#exportar").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
  link.download = "dalicia-cadastro.json";
  link.click();
  URL.revokeObjectURL(link.href);
});

$("#importar").addEventListener("change", async (e) => {
  try {
    const novo = Dados.importar(JSON.parse(await e.target.files[0].text()));
    if (!await salvar(novo)) return;
    abrir(); listar(); abrirCurso(); listarCursos(); abrirCupom(); listarCupons(); preencherRegras();
    $("#aviso-copia").textContent = "Cadastro restaurado.";
  } catch { $("#aviso-copia").textContent = "Esse arquivo não é uma cópia válida."; }
});

const curso = $("#curso").elements;
let cursoAberto = null;
let cursoExcluir = null;
let datas = new Set();
let mes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

function desenharCalendario() {
  const nome = mes.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  $("#mes").textContent = nome[0].toUpperCase() + nome.slice(1);
  const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const hoje = iso(new Date());
  $("#dias").innerHTML = ["D", "S", "T", "Q", "Q", "S", "S"].map((d) => `<span>${d}</span>`).join("") +
    "<span></span>".repeat(mes.getDay()) +
    Array.from({ length: total }, (_, i) => {
      const dia = iso(new Date(mes.getFullYear(), mes.getMonth(), i + 1));
      return `<button type="button" data-dia="${dia}" aria-pressed="${datas.has(dia)}"${dia < hoje ? " disabled" : ""}>${i + 1}</button>`;
    }).join("");
  const futuras = [...datas].filter((d) => d >= hoje).sort();
  $("#datas-marcadas").textContent = futuras.length
    ? `Marcadas: ${futuras.map((d) => d.split("-").reverse().join("/")).join(", ")}` : "Nenhuma data marcada.";
}
const mudarMes = (n) => { mes = new Date(mes.getFullYear(), mes.getMonth() + n, 1); desenharCalendario(); };
$("#mes-anterior").addEventListener("click", () => mudarMes(-1));
$("#mes-seguinte").addEventListener("click", () => mudarMes(1));
$("#dias").addEventListener("click", (e) => {
  const { dia } = e.target.dataset;
  if (!dia) return;
  if (!datas.delete(dia)) datas.add(dia);
  desenharCalendario();
  $(`[data-dia="${dia}"]`).focus();
});

function listarCursos() {
  $("#lista-cursos").innerHTML = dados.cursos.map((c) => `
    <li>
      <div><strong>${esc(c.nome)}</strong><small>${c.preco ? moeda(c.preco) : "Sob consulta"}${c.oculto ? " · escondido" : ""}</small></div>
      <button type="button" data-editar="${c.id}">Editar</button>
      <button type="button" data-excluir="${c.id}">${cursoExcluir === c.id ? "Confirmar exclusão" : "Excluir"}</button>
    </li>`).join("");
}
function abrirCurso(c) {
  $("#curso").reset();
  cursoAberto = c?.id || null;
  $("#erro-curso").textContent = "";
  datas = new Set(c?.datas || []);
  desenharCalendario();
  if (!c) return;
  for (const nome of ["nome", "desc", "quando", "whatsapp"]) curso[nome].value = c[nome] || "";
  curso.preco.value = c.preco ? emTexto(c.preco) : "";
  curso.oculto.checked = !!c.oculto;
}
$("#novo-curso").addEventListener("click", () => abrirCurso());
$("#curso").addEventListener("submit", async (e) => {
  e.preventDefault();
  const falhar = (m) => { $("#erro-curso").textContent = m; };
  const nome = curso.nome.value.trim();
  const preco = curso.preco.value.trim() ? Math.round(lerNumero(curso.preco.value) * 100) : 0;
  if (!nome) return falhar("Informe o nome do curso.");
  if (!(preco >= 0)) return falhar("Confira o valor.");
  const whatsapp = lerZap(curso.whatsapp.value);
  if (whatsapp === null) return falhar("WhatsApp: informe o DDD e o número.");
  const item = { whatsapp, id: cursoAberto || `curso-${Date.now().toString(36)}`, nome, preco,
    desc: curso.desc.value.trim(), quando: curso.quando.value.trim(), oculto: curso.oculto.checked,
    datas: [...datas].sort() };
  const cursos = cursoAberto ? dados.cursos.map((c) => c.id === item.id ? item : c) : [...dados.cursos, item];
  if (!await salvar({ ...dados, cursos })) return falhar("Não foi possível salvar.");
  abrirCurso();
  listarCursos();
  falhar(`"${item.nome}" salvo.`);
});
$("#lista-cursos").addEventListener("click", async (e) => {
  const { editar, excluir: apagar } = e.target.dataset;
  if (editar) { cursoExcluir = null; abrirCurso(dados.cursos.find((c) => c.id === editar)); }
  else if (apagar) {
    if (cursoExcluir !== apagar) cursoExcluir = apagar;
    else if (await salvar({ ...dados, cursos: dados.cursos.filter((c) => c.id !== apagar) })) {
      cursoExcluir = null;
      if (cursoAberto === apagar) abrirCurso();
    }
  } else return;
  listarCursos();
});

listar();
listarCursos();
abrirCurso(dados.cursos[0]);
preencherRegras();

const cupom = $("#cupom").elements;
let cupomAberto = null;
let cupomExcluir = null;

function listarCupons() {
  const hoje = iso(new Date());
  $("#lista-cupons").innerHTML = dados.cupons.map((c) => `
    <li>
      <div><strong>${esc(c.codigo)}</strong><small>${c.tipo === "percentual" ? `${emTexto(c.desconto * 100).replace(",00", "")}%` : moeda(c.desconto)} · até ${c.validade.split("-").reverse().join("/")}${
        c.validade < hoje ? " · vencido" : c.oculto ? " · desativado" : ""}</small></div>
      <button type="button" data-editar="${c.codigo}">Editar</button>
      <button type="button" data-excluir="${c.codigo}">${cupomExcluir === c.codigo ? "Confirmar exclusão" : "Excluir"}</button>
    </li>`).join("") || "<li>Nenhum cupom ainda.</li>";
}
function abrirCupom(c) {
  $("#cupom").reset();
  cupomAberto = c?.codigo || null;
  $("#erro-cupom").textContent = "";
  if (!c) return;
  cupom.codigo.value = c.codigo;
  cupom.tipo.value = c.tipo;
  cupom.desconto.value = c.tipo === "valor" ? emTexto(c.desconto) : String(c.desconto).replace(".", ",");
  cupom.validade.value = c.validade;
  cupom.oculto.checked = !!c.oculto;
}
$("#novo-cupom").addEventListener("click", () => abrirCupom());
$("#cupom").addEventListener("submit", async (e) => {
  e.preventDefault();
  const falhar = (m) => { $("#erro-cupom").textContent = m; };
  const codigo = cupom.codigo.value.replace(/\s/g, "").toUpperCase();
  const tipo = cupom.tipo.value;
  const lido = lerNumero(cupom.desconto.value);
  const desconto = tipo === "valor" ? Math.round(lido * 100) : lido;
  if (!/^[A-Z0-9]{3,20}$/.test(codigo)) return falhar("Código: de 3 a 20 letras ou números, sem acento.");
  if (!(desconto > 0) || (tipo === "percentual" && desconto > 100)) return falhar("Confira o desconto.");
  if (!cupom.validade.value) return falhar("Informe até quando o cupom vale.");
  if (codigo !== cupomAberto && dados.cupons.some((c) => c.codigo === codigo)) return falhar("Já existe um cupom com esse código.");
  const item = { codigo, tipo, desconto, validade: cupom.validade.value, oculto: cupom.oculto.checked };
  const cupons = cupomAberto ? dados.cupons.map((c) => c.codigo === cupomAberto ? item : c) : [...dados.cupons, item];
  if (!await salvar({ ...dados, cupons })) return falhar("Não foi possível salvar.");
  abrirCupom();
  listarCupons();
  falhar(`Cupom "${codigo}" salvo.`);
});
$("#lista-cupons").addEventListener("click", async (e) => {
  const { editar, excluir: apagar } = e.target.dataset;
  if (editar) { cupomExcluir = null; abrirCupom(dados.cupons.find((c) => c.codigo === editar)); }
  else if (apagar) {
    if (cupomExcluir !== apagar) cupomExcluir = apagar;
    else if (await salvar({ ...dados, cupons: dados.cupons.filter((c) => c.codigo !== apagar) })) {
      cupomExcluir = null;
      if (cupomAberto === apagar) abrirCupom();
    }
  } else return;
  listarCupons();
});
listarCupons();
