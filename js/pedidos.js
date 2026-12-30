// Orçamentos enviados pelo site. O conteúdo vem de fora: tudo passa por esc()
(() => {
  const lista = $("#lista-pedidos");
  const SITUACOES = { novo: "Novo", pedido: "Virou pedido", cancelado: "Não fechou" };
  let apagarId = null;

  // O endereço vem de fora: só vale se for um PDF da nossa pasta
  const nomeDoPdf = (o) => {
    const endereco = String(o.dados?.pdf || "");
    const nome = endereco.split("/").pop();
    return /^[a-f0-9-]{36}\.pdf$/.test(nome) && endereco === Banco.urlPdf(nome) ? nome : "";
  };
  let carregados = [];

  function item(o) {
    const d = o.dados || {};
    const c = d.cliente || {};
    const fone = String(c.telefone || "").replace(/\D/g, "");
    const itens = (Array.isArray(d.itens) ? d.itens : [])
      .map((i) => `<li>${esc(i?.quantidade)} de ${esc(i?.nome)}${i?.opcao ? ` (${esc(i.opcao)})` : ""}: ${esc(i?.valor)}</li>`).join("");
    return `<li class="pedido">
      <strong>${esc(c.nome)} · ${esc(d.total)}</strong>
      <small>Para ${esc(c.data)} · feito em ${new Date(o.criado_em).toLocaleDateString("pt-BR")}${d.cupom ? ` · cupom ${esc(d.cupom.codigo)}` : ""}</small>
      <ul>${itens}</ul>
      <small>${c.entrega ? `Entrega (a combinar): ${esc(c.endereco)}` : "Vai retirar"}${c.obs ? ` · Obs.: ${esc(c.obs)}` : ""}</small>
      <div>
        <a target="_blank" rel="noopener" href="https://wa.me/55${fone.replace(/^55(?=\d{10,11}$)/, "")}">${esc(c.telefone)}</a>
        ${nomeDoPdf(o) ? `<a target="_blank" rel="noopener" href="${esc(Banco.urlPdf(nomeDoPdf(o)))}">Abrir PDF</a>` : ""}
        <select data-status="${Number(o.id)}" aria-label="Situação">${Object.entries(SITUACOES).map(([v, t]) =>
          `<option value="${v}"${v === o.status ? " selected" : ""}>${t}</option>`).join("")}</select>
        <button type="button" class="remover" data-apagar="${Number(o.id)}">${apagarId === String(o.id) ? "Confirmar exclusão" : "Excluir"}</button>
      </div>
    </li>`;
  }

  async function listar() {
    try {
      const pedidos = await Banco.admin("/rest/v1/orcamentos?select=*&order=criado_em.desc&limit=100");
      carregados = pedidos;
      lista.innerHTML = pedidos.map(item).join("") || "<li>Nenhum orçamento ainda.</li>";
    } catch {
      lista.innerHTML = "<li>Não consegui carregar os orçamentos.</li>";
    }
  }

  const falhou = () => { $("#estado").textContent = "Não consegui alterar o orçamento. Tente de novo."; };
  lista.addEventListener("change", async (e) => {
    const id = Number(e.target.dataset.status);
    if (!id) return;
    try { await Banco.admin(`/rest/v1/orcamentos?id=eq.${id}`, { metodo: "PATCH", corpo: { status: e.target.value } }); }
    catch { falhou(); listar(); }
  });
  lista.addEventListener("click", async (e) => {
    const id = e.target.dataset.apagar;
    if (!id) return;
    if (apagarId !== id) { apagarId = id; e.target.textContent = "Confirmar exclusão"; return; }
    try {
      const pdf = nomeDoPdf(carregados.find((o) => String(o.id) === id) || {});
      // apaga o arquivo junto; se falhar, o orçamento continua na lista
      if (pdf) await Banco.admin(`/storage/v1/object/orcamentos/${pdf}`, { metodo: "DELETE" });
      await Banco.admin(`/rest/v1/orcamentos?id=eq.${Number(id)}`, { metodo: "DELETE" });
      apagarId = null;
    }
    catch { falhou(); }
    listar();
  });
  $("#atualizar-pedidos").addEventListener("click", listar);

  // Duas telas na mesma página: admin.html#cadastro e admin.html#orcamentos
  function mostrarTela() {
    const orcamentos = location.hash === "#orcamentos";
    $(".cadastro").classList.toggle("so-orcamentos", orcamentos);
    for (const link of document.querySelectorAll(".abas a")) {
      if ((link.hash === "#orcamentos") === orcamentos) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (orcamentos) listar();
    scrollTo(0, 0);
  }
  window.addEventListener("hashchange", mostrarTela);
  $(".abas").hidden = false;
  mostrarTela();
})();
