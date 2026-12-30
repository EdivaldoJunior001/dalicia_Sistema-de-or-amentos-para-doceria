const $ = (s) => document.querySelector(s);
const moeda = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = (n) => n.toLocaleString("pt-BR");
const produto = (id) => PRODUTOS.find((p) => p.id === id);
const extraDe = (p, opcao) => (p.opcoes?.find((o) => o.nome === opcao)?.extra) || 0;
const precoDe = (p, opcao) => p.preco + extraDe(p, opcao);
const rotuloBase = (p) => p.base === 100 ? "o cento" : p.unidade === "kg" ? "o quilo" : p.unidade === "h" ? "a hora" : p.unidade === "serv." ? "por serviço" : "a unidade";

const CHAVE = "dalicia-orcamento";
let itens = carregar();
let categoria = "Todos";

// Só recupera itens que ainda existem no cardápio e têm quantidade válida
function carregar() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)).filter((i) => {
      const p = produto(i.id);
      return p && (p.quantidades ? p.quantidades.includes(i.qtd) : i.qtd >= p.min) && (!p.opcoes || p.opcoes.some((o) => o.nome === i.opcao));
    });
  } catch { return []; }
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* navegação privada */ }
}

function valorDe(item) {
  const p = produto(item.id);
  return p.sobConsulta ? 0 : Math.round(precoDe(p, item.opcao) * item.qtd / p.base);
}
const codigoDigitado = () => $("#dados").elements.cupom.value.replace(/\s/g, "").toUpperCase();
// Vale até o fim do dia marcado
function cupomAtivo() {
  const hoje = daquiA(0);
  return CUPONS.find((c) => c.codigo === codigoDigitado() && c.validade >= hoje) || null;
}
function descontoDe(cupom, subtotal) {
  if (!cupom) return 0;
  return Math.min(subtotal, cupom.tipo === "percentual" ? Math.round(subtotal * cupom.desconto / 100) : cupom.desconto);
}
// Pergunta ao banco pelo código, um instante depois de o cliente parar de digitar
let esperaCupom;
function procurarCupom() {
  clearTimeout(esperaCupom);
  $("#aviso-cupom").textContent = "";
  const codigo = codigoDigitado();
  if (codigo.length < 3) return;
  esperaCupom = setTimeout(async () => {
    try {
      const achados = await Banco.publico("/rest/v1/rpc/conferir_cupom", { metodo: "POST", corpo: { codigo_digitado: codigo } });
      CUPONS.splice(0, CUPONS.length, ...achados);
    } catch {
      $("#aviso-cupom").textContent = "Não consegui conferir o cupom. Verifique a internet.";
      return;
    }
    if (codigo !== codigoDigitado()) return;
    avisarCupom();
    desenharOrcamento();
  }, 500);
}
function avisarCupom() {
  const c = cupomAtivo();
  $("#aviso-cupom").textContent = !c ? "Cupom não encontrado ou vencido."
    : `Cupom de ${c.tipo === "percentual" ? `${numero(c.desconto)}%` : moeda(c.desconto)} aplicado. Vale até ${br(c.validade)}.`;
}

function totais() {
  const subtotal = itens.reduce((s, i) => s + valorDe(i), 0);
  const cupom = cupomAtivo();
  const desconto = descontoDe(cupom, subtotal); // a entrega não tem desconto
  return { subtotal, cupom, desconto, total: subtotal - desconto }; // a entrega é combinada à parte
}

function contador(qtd, unidade, menos, mais, nome) {
  return `<span class="contador">
    <button type="button" ${menos} aria-label="Diminuir ${esc(nome)}">−</button>
    <output>${numero(qtd)} ${esc(unidade)}</output>
    <button type="button" ${mais} aria-label="Aumentar ${esc(nome)}">+</button></span>`;
}

// Lista de tamanhos (25, 75, 100...) com o valor de cada um
function tamanhos(p, opcao, escolhida) {
  return p.quantidades.map((q) => `<option value="${q}"${q === escolhida ? " selected" : ""}>${numero(q)} ${esc(p.unidade)}${
    p.sobConsulta ? "" : ` · ${moeda(Math.round(precoDe(p, opcao) * q / p.base))}`}</option>`).join("");
}

function desenharCardapio() {
  $("#filtros").innerHTML = ["Todos", ...CATEGORIAS].map((c) =>
    `<button type="button" data-categoria="${esc(c)}" aria-pressed="${c === categoria}">${esc(c)}</button>`).join("");

  $("#grade").innerHTML = PRODUTOS.filter((p) => categoria === "Todos" || p.categoria === categoria).map((p) => `
    <article class="cartao" data-id="${p.id}" data-qtd="${p.quantidades ? p.quantidades[0] : p.min}">
      <div class="figura">${p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nome)}">` : desenho(p.arte)}</div>
      <h3>${esc(p.nome)}</h3>
      <p>${esc(p.desc)}</p>
      ${p.opcoes ? `<label>${esc(p.rotuloOpcao)}<select data-opcao>${p.opcoes.map((o) =>
        `<option value="${esc(o.nome)}">${esc(o.nome)}${o.extra ? ` (+ ${moeda(o.extra)})` : ""}</option>`).join("")}</select></label>` : ""}
      <p class="preco">${p.sobConsulta ? "Sob consulta" : `<span>${moeda(p.preco)}</span> ${rotuloBase(p)}`}</p>
      <div class="acao">
        ${p.quantidades
          ? `<select data-quantidade aria-label="Quantidade de ${esc(p.nome)}">${tamanhos(p, p.opcoes?.[0].nome, p.quantidades[0])}</select>`
          : contador(p.min, p.unidade, 'data-passo="-1"', 'data-passo="1"', p.nome)}
        <button type="button" class="botao" data-adicionar>Adicionar</button>
      </div>
    </article>`).join("");
}

function desenharOrcamento() {
  $("#partes").innerHTML = "";
  $("#itens").innerHTML = itens.map((item, n) => {
    const p = produto(item.id);
    return `<li>
      <strong>${esc(p.nome)}<small>${esc(item.opcao)}</small></strong>
      <span class="valor">${p.sobConsulta ? "Sob consulta" : moeda(valorDe(item))}</span>
      ${p.quantidades
        ? `<select data-item="${n}" aria-label="Quantidade de ${esc(p.nome)}">${tamanhos(p, item.opcao, item.qtd)}</select>`
        : contador(item.qtd, p.unidade, `data-item="${n}" data-passo="-1"`, `data-item="${n}" data-passo="1"`, p.nome)}
      <button type="button" class="remover" data-remover="${n}">remover</button>
    </li>`;
  }).join("");

  const t = totais();
  const temConsulta = itens.some((i) => produto(i.id).sobConsulta);
  $("#vazio").hidden = itens.length > 0;
  $("#subtotal").textContent = moeda(t.subtotal);
  $("#desconto").textContent = `− ${moeda(t.desconto)}`;
  $("#linha-desconto").hidden = !t.desconto;
  $("#linha-entrega").hidden = $("#dados").elements.modo.value !== "entrega";
  $("#total").textContent = moeda(t.total);
  $("#nota-consulta").hidden = !temConsulta;
  $("#barra").hidden = !itens.length;
  $("#barra").textContent = `Ver orçamento (${itens.length} ${itens.length === 1 ? "item" : "itens"}) · ${moeda(t.total)}`;
  salvar();
}

$("#filtros").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-categoria]");
  if (!botao) return;
  categoria = botao.dataset.categoria;
  desenharCardapio();
});

$("#grade").addEventListener("click", (e) => {
  const cartao = e.target.closest(".cartao");
  if (!cartao) return;
  const p = produto(cartao.dataset.id);
  const passo = e.target.closest("[data-passo]");
  if (passo) {
    const qtd = Math.max(p.min, Number(cartao.dataset.qtd) + p.passo * Number(passo.dataset.passo));
    cartao.dataset.qtd = qtd;
    cartao.querySelector("output").textContent = `${numero(qtd)} ${p.unidade}`;
    return;
  }
  const botao = e.target.closest("[data-adicionar]");
  if (!botao) return;
  const opcao = cartao.querySelector("[data-opcao]")?.value || "";
  const qtd = Number(cartao.dataset.qtd);
  const existente = itens.find((i) => i.id === p.id && i.opcao === opcao);
  if (existente) existente.qtd = p.quantidades ? qtd : existente.qtd + qtd;
  else itens.push({ id: p.id, opcao, qtd });
  desenharOrcamento();
  $("#erro").textContent = "";
  botao.textContent = "Adicionado ✓";
  setTimeout(() => { botao.textContent = "Adicionar"; }, 1200);
});

// O preço do cartão acompanha a opção escolhida
$("#grade").addEventListener("change", (e) => {
  const cartao = e.target.closest(".cartao");
  const p = produto(cartao.dataset.id);
  if (e.target.matches("[data-quantidade]")) { cartao.dataset.qtd = e.target.value; return; }
  const preco = cartao.querySelector(".preco span");
  if (preco) preco.textContent = moeda(precoDe(p, e.target.value));
  const lista = cartao.querySelector("[data-quantidade]");
  if (lista) lista.innerHTML = tamanhos(p, e.target.value, Number(cartao.dataset.qtd));
});

$("#itens").addEventListener("change", (e) => {
  itens[Number(e.target.dataset.item)].qtd = Number(e.target.value);
  desenharOrcamento();
});

$("#itens").addEventListener("click", (e) => {
  const remover = e.target.closest("[data-remover]");
  const passo = e.target.closest("[data-passo]");
  if (remover) itens.splice(Number(remover.dataset.remover), 1);
  else if (passo) {
    const item = itens[Number(passo.dataset.item)];
    const p = produto(item.id);
    item.qtd = Math.max(p.min, item.qtd + p.passo * Number(passo.dataset.passo));
  } else return;
  desenharOrcamento();
});

$("#dados").addEventListener("submit", (e) => e.preventDefault());
$("#dados").addEventListener("input", (e) => {
  e.target.removeAttribute("aria-invalid");
  $("#erro").textContent = "";
  if (e.target.name === "modo") {
    $("#campo-endereco").hidden = e.target.value !== "entrega";
    desenharOrcamento();
  }
  if (e.target.name === "cupom") { procurarCupom(); desenharOrcamento(); }
});

const isoLocal = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const br = (iso) => iso.split("-").reverse().join("/");
const daquiA = (dias) => { const d = new Date(); d.setDate(d.getDate() + dias); return isoLocal(d); };

// Confere o pedido e devolve tudo formatado, ou null se faltar algo
function montarPedido() {
  const campos = $("#dados").elements;
  const falhar = (mensagem, campo) => {
    $("#erro").textContent = mensagem;
    if (campo) { campo.setAttribute("aria-invalid", "true"); campo.focus(); }
    return null;
  };
  const entrega = campos.modo.value === "entrega";
  if (!itens.length) return falhar("Adicione pelo menos um item do cardápio.");
  if (!campos.nome.value.trim()) return falhar("Informe seu nome.", campos.nome);
  if (campos.telefone.value.replace(/\D/g, "").length < 10) return falhar("Informe o WhatsApp com DDD.", campos.telefone);
  if (!campos.data.value || campos.data.value < daquiA(CONFIG.antecedenciaDias))
    return falhar(`Escolha uma data a partir de ${br(daquiA(CONFIG.antecedenciaDias))}.`, campos.data);
  if (entrega && !campos.endereco.value.trim()) return falhar("Informe o endereço de entrega.", campos.endereco);
  $("#erro").textContent = "";

  const t = totais();
  const sinal = Math.round(t.total * CONFIG.sinalPercentual / 100);
  return {
    numero: `${daquiA(0).replaceAll("-", "")}-${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`,
    emissao: br(daquiA(0)),
    validade: br(daquiA(CONFIG.validadeDias)),
    cliente: {
      nome: campos.nome.value.trim(), telefone: campos.telefone.value.trim(), data: br(campos.data.value),
      entrega, endereco: campos.endereco.value.trim(), obs: campos.obs.value.trim(),
    },
    itens: itens.map((i) => {
      const p = produto(i.id);
      return {
        nome: p.nome, opcao: i.opcao, whatsapp: p.whatsapp || CONFIG.whatsapp, quantidade: `${numero(i.qtd)} ${p.unidade}`,
        preco: p.sobConsulta ? "-" : `${moeda(precoDe(p, i.opcao))}${p.base === 100 ? "/cento" : p.unidade === "kg" ? "/kg" : ""}`,
        valor: p.sobConsulta ? "Sob consulta" : moeda(valorDe(i)),
      };
    }),
    cupom: t.desconto ? { codigo: t.cupom.codigo, validade: br(t.cupom.validade) } : null,
    desconto: moeda(t.desconto),
    subtotal: moeda(t.subtotal), total: moeda(t.total),
    sinal: moeda(sinal), sinalPercentual: CONFIG.sinalPercentual,
    temConsulta: itens.some((i) => produto(i.id).sobConsulta),
    pagamento: formasDePagamento(),
    exemplo: CONFIG.exemplo,
  };
}

const formasDePagamento = () => CONFIG.pagamento.split("\n").map((l) => l.trim()).filter(Boolean);

function mensagem(p) {
  const c = p.cliente;
  return [
    `Olá! Fiz um orçamento no site (nº ${p.numero}).`, "",
    ...p.itens.map((i) => `• ${i.quantidade} de ${i.nome}${i.opcao ? ` (${i.opcao})` : ""}: ${i.valor}`), "",
    p.cupom ? `Cupom ${p.cupom.codigo}: -${p.desconto}` : null,
    `*Total: ${p.total}*${p.temConsulta ? " + itens sob consulta" : ""}${c.entrega ? " + entrega a combinar" : ""}`,
    `Nome: ${c.nome}`, `Contato: ${c.telefone}`, `Data: ${c.data}`,
    c.entrega ? `Entrega em: ${c.endereco}` : "Vou retirar",
    c.obs ? `Obs.: ${c.obs}` : "",
    p.pdf ? `PDF do orçamento: ${p.pdf}` : "",
  ].filter((l) => l !== null).join("\n").trim();
}

// Guarda o orçamento para a dona acompanhar. Se falhar, o cliente não é atrapalhado.
let ultimoEnviado = "";
function registrar(pedido) {
  const marca = JSON.stringify([pedido.cliente, pedido.itens, pedido.total]);
  if (marca === ultimoEnviado) return; // baixar e depois enviar conta uma vez só
  ultimoEnviado = marca;
  Banco.publico("/rest/v1/orcamentos", { metodo: "POST", corpo: { dados: pedido }, prefer: "return=minimal" })
    .catch(() => { ultimoEnviado = ""; });
}

const linkZap = (numeroZap, texto) => `https://wa.me/${numeroZap}?text=${encodeURIComponent(texto)}`;

// Resumo só dos itens atendidos por um dos números
function mensagemParte(p, itensDaParte) {
  const c = p.cliente;
  return [
    `Olá! Fiz um orçamento no site (nº ${p.numero}). Estes itens são com você:`, "",
    ...itensDaParte.map((i) => `• ${i.quantidade} de ${i.nome}${i.opcao ? ` (${i.opcao})` : ""}: ${i.valor}`), "",
    `Total do orçamento completo: ${p.total}`,
    `Nome: ${c.nome}`, `Contato: ${c.telefone}`, `Data: ${c.data}`,
    c.entrega ? `Entrega em: ${c.endereco}` : "Vou retirar",
    c.obs ? `Obs.: ${c.obs}` : "",
    p.pdf ? `PDF do orçamento: ${p.pdf}` : "",
  ].join("\n").trim();
}

// Guarda o PDF para a doceria abrir pelo link. Sem internet, segue sem o link.
async function guardarPdf(doc) {
  const nome = `${crypto.randomUUID()}.pdf`;
  try {
    await Banco.enviarPdf(nome, doc.output("blob"));
    return Banco.urlPdf(nome);
  } catch {
    return "";
  }
}

// Se o navegador bloquear a janela nova, abre na mesma aba
function abrirZap(endereco) {
  const janela = window.open(endereco, "_blank");
  if (janela) janela.opener = null;
  else location.href = endereco;
}

const botaoZap = (endereco, texto) => `<a class="botao" target="_blank" rel="noopener" href="${esc(endereco)}">${esc(texto)}</a>`;

// Um botão só: sem itens, abre a conversa; com itens, gera o PDF e envia o resumo com o link
$("#enviar").addEventListener("click", async () => {
  if (!itens.length) {
    abrirZap(linkZap(CONFIG.whatsapp, "Olá! Vim pelo site e gostaria de falar com você."));
    return;
  }
  const pedido = montarPedido();
  if (!pedido) return;
  const botao = $("#enviar");
  botao.disabled = true;
  botao.textContent = "Preparando...";
  $("#partes").innerHTML = "";

  if (window.jspdf) {
    const doc = gerarPdf(pedido);
    doc.save(`orcamento-dalicia-${pedido.numero}.pdf`);
    pedido.pdf = await guardarPdf(doc);
  } else {
    $("#erro").textContent = "Não foi possível gerar o PDF. Verifique a internet e recarregue a página.";
  }
  registrar(pedido);
  botao.disabled = false;
  botao.textContent = "Fale comigo no WhatsApp";

  const numeros = [...new Set(pedido.itens.map((i) => i.whatsapp))];
  if (numeros.length === 1) {
    abrirZap(linkZap(numeros[0], mensagem(pedido)));
    return;
  }
  // Itens de números diferentes: um botão para cada conversa
  $("#partes").innerHTML = "<p><strong>Falta enviar:</strong> seu pedido é atendido por mais de um número. Toque em cada botão.</p>" +
    numeros.map((n) => {
      const parte = pedido.itens.filter((i) => i.whatsapp === n);
      return botaoZap(linkZap(n, mensagemParte(pedido, parte)), `Enviar: ${parte.map((i) => i.nome).join(", ")}`);
    }).join("");
});

document.querySelectorAll("[data-arte]").forEach((el) => { el.innerHTML = desenho(el.dataset.arte); });
$("#aviso-exemplo").hidden = !CONFIG.exemplo;
$("#dados").elements.data.min = daquiA(CONFIG.antecedenciaDias);
$("#dica-data").textContent = `Pedimos ${CONFIG.antecedenciaDias} dias de antecedência.`;
$("#pagamento").innerHTML = formasDePagamento().map((f) => `<li>${esc(f)}</li>`).join("");
$("#dica-sinal").textContent = `Sinal de ${CONFIG.sinalPercentual}% para confirmar.`;
desenharCardapio();
desenharOrcamento();

// Esconde o botão flutuante do celular quando o orçamento já está na tela
new IntersectionObserver(([alvo]) => $("#barra").classList.toggle("fora", alvo.isIntersecting))
  .observe($("#orcamento"));

// Se o cadastro mudar em outra aba, o site se atualiza
window.addEventListener("storage", (e) => { if (e.key === "dalicia-catalogo") location.reload(); });

// Datas marcadas no calendário (só as que ainda não passaram)
function turmas(c) {
  const datas = (c.datas || []).filter((d) => d >= daquiA(0)).sort();
  if (!datas.length) return c.quando ? `<p class="quando">${esc(c.quando)}</p>` : "";
  return `<p class="quando">Próximas turmas (toque na data para reservar):</p><p class="datas">${datas.map((d) => {
    const dia = new Date(`${d}T12:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    const msg = `Olá! Quero reservar o curso "${c.nome}" no dia ${br(d)}.`;
    return `<a target="_blank" rel="noopener" href="https://wa.me/${esc(c.whatsapp || CONFIG.whatsapp)}?text=${encodeURIComponent(msg)}">${esc(dia)}</a>`;
  }).join("")}</p>`;
}

function desenharCursos() {
  $("#cursos").hidden = $("#link-cursos").hidden = !CURSOS.length;
  $("#lista-cursos").innerHTML = CURSOS.map((c) => {
    const msg = `Olá! Quero participar do curso "${c.nome}". Pode me passar as informações da próxima turma?`;
    return `<article class="curso">
      <div><h3>${esc(c.nome)}</h3><p>${esc(c.desc)}</p>${turmas(c)}</div>
      <div class="inscricao"><p class="preco">${c.preco ? moeda(c.preco) : "Sob consulta"}</p>
        <a class="botao" target="_blank" rel="noopener" href="https://wa.me/${esc(c.whatsapp || CONFIG.whatsapp)}?text=${encodeURIComponent(msg)}">Quero participar</a>
        <small>Reserva da data com ${CONFIG.sinalPercentual}%</small></div>
    </article>`;
  }).join("");
}
desenharCursos();
