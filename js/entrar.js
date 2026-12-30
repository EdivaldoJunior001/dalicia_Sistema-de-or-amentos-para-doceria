// Login da dona. O cadastro só é carregado depois de entrar.
(() => {
  const q = (s) => document.querySelector(s);
  const login = q("#login");
  const erro = q("#erro-login");

  const carregarScript = (src) => new Promise((ok, falha) => {
    const script = Object.assign(document.createElement("script"), { src, onload: ok, onerror: falha });
    document.body.append(script);
  });

  async function abrirCadastro() {
    login.hidden = true;
    q("#estado").textContent = "Carregando...";
    try {
      const eu = await Banco.admin("/rest/v1/administradores?select=user_id");
      if (!eu.length) { Banco.sair(); throw new Error("Este login não é de administrador."); }
      window.cadastroInicial = await Dados.carregar();
      await carregarScript("js/admin.js");
      await carregarScript("js/pedidos.js");
      q(".cadastro").hidden = false;
      q("#sair").hidden = false;
      q("#estado").textContent = "";
    } catch (e) {
      login.hidden = false;
      q("#estado").textContent = "";
      erro.textContent = e.message.startsWith("Este login") ? e.message
        : e.status === 401 ? "Entre com seu e-mail e senha."
        : "Não foi possível abrir o cadastro. Confira a internet.";
    }
  }

  login.addEventListener("submit", async (e) => {
    e.preventDefault();
    erro.textContent = "";
    const botao = login.querySelector("button");
    botao.disabled = true;
    try {
      await Banco.entrar(login.elements.email.value.trim(), login.elements.senha.value);
      login.elements.senha.value = "";
      await abrirCadastro();
    } catch (e) {
      erro.textContent = e.status === 400 ? "E-mail ou senha incorretos." : "Não consegui entrar. Confira a internet.";
    } finally {
      botao.disabled = false;
    }
  });

  q("#sair").addEventListener("click", () => { Banco.sair(); location.reload(); });
  if (Banco.logado()) abrirCadastro();
})();
