// Ligação com o banco (Supabase). A chave abaixo é a PÚBLICA: pode ficar no site.
// Quem protege os dados são as regras de supabase/tabelas.sql.
// NUNCA coloque aqui a chave secreta nem a senha do banco.
const Banco = (() => {
  const URL_BANCO = "https://hxfqcproxtmrqvugmtmm.supabase.co";
  const CHAVE_PUBLICA = "sb_publishable_aCSMSppF_f-tWYS1ZxZhrA_mu05ReY2";
  const SESSAO = "dalicia-sessao";

  let sessao = null;
  try { sessao = JSON.parse(localStorage.getItem(SESSAO)); } catch { /* sem sessão */ }

  function guardar(nova) {
    sessao = nova;
    if (nova) localStorage.setItem(SESSAO, JSON.stringify(nova));
    else localStorage.removeItem(SESSAO);
  }

  async function chamar(caminho, { metodo = "GET", corpo, prefer, token } = {}) {
    const headers = { apikey: CHAVE_PUBLICA };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (corpo) headers["Content-Type"] = "application/json";
    if (prefer) headers.Prefer = prefer;
    const resposta = await fetch(URL_BANCO + caminho, {
      method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined,
      signal: AbortSignal.timeout(15000), keepalive: metodo === "POST" && caminho.includes("orcamentos"),
    });
    const texto = await resposta.text();
    if (!resposta.ok) throw Object.assign(new Error(texto), { status: resposta.status });
    return texto ? JSON.parse(texto) : null;
  }

  async function autenticar(tipo, corpo) {
    const r = await chamar(`/auth/v1/token?grant_type=${tipo}`, { metodo: "POST", corpo });
    guardar({ token: r.access_token, renovacao: r.refresh_token, expira: Date.now() + r.expires_in * 1000 });
  }

  // Devolve o token válido, renovando quando está para vencer
  async function token() {
    if (sessao && Date.now() > sessao.expira - 60000) {
      try { await autenticar("refresh_token", { refresh_token: sessao.renovacao }); }
      catch (e) {
        if (e.status >= 400 && e.status < 500) guardar(null);
        else throw e;
      }
    }
    return sessao?.token;
  }

  const urlPdf = (nome) => `${URL_BANCO}/storage/v1/object/public/orcamentos/${nome}`;

  async function enviarPdf(nome, arquivo) {
    const resposta = await fetch(`${URL_BANCO}/storage/v1/object/orcamentos/${nome}`, {
      method: "POST", headers: { apikey: CHAVE_PUBLICA, "Content-Type": "application/pdf" },
      body: arquivo, signal: AbortSignal.timeout(12000),
    });
    if (!resposta.ok) throw new Error(await resposta.text());
  }

  return {
    urlPdf, enviarPdf,
    // como visitante: o que qualquer cliente pode fazer
    publico: (caminho, opcoes) => chamar(caminho, opcoes),
    // como dona: exige login
    async admin(caminho, opcoes = {}) {
      const t = await token();
      if (!t) throw Object.assign(new Error("sem sessão"), { status: 401 });
      return chamar(caminho, { ...opcoes, token: t });
    },
    entrar: (email, password) => autenticar("password", { email, password }),
    sair: () => guardar(null),
    logado: () => !!sessao,
  };
})();
