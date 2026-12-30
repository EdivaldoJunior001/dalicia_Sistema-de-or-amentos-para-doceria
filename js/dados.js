// Cadastro da doceria. O original fica no banco (ver banco.js); o navegador
// guarda uma cópia para o site abrir mesmo se a internet falhar.
const Dados = (() => {
  const CHAVE = "dalicia-catalogo";
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const padrao = copia({ config: CONFIG, produtos: PRODUTOS, cursos: CURSOS, cupons: CUPONS });

  const inteiro = (n, minimo) => Number.isFinite(n) && n >= minimo;
  const texto = (t) => typeof t === "string";

  // Recusa registros incompletos (ex.: arquivo de cópia errado ou alterado)
  function valido(p) {
    return p && texto(p.id) && /^[a-z0-9-]+$/.test(p.id) && texto(p.nome) && texto(p.categoria) && texto(p.unidade) &&
      p.min > 0 && p.passo > 0 &&
      (p.sobConsulta || (inteiro(p.preco, 0) && p.base > 0)) &&
      (!p.quantidades || (Array.isArray(p.quantidades) && p.quantidades.length > 0 && p.quantidades.every((n) => n > 0))) &&
      (!p.whatsapp || /^\d{12,13}$/.test(p.whatsapp)) &&
      (!p.foto || (texto(p.foto) && /^(data:image\/|img\/)/.test(p.foto))) &&
      (!p.opcoes || (Array.isArray(p.opcoes) && p.opcoes.every((o) => texto(o.nome) && Number.isFinite(o.extra))));
  }

  const cursoValido = (c) => c && texto(c.id) && /^[a-z0-9-]+$/.test(c.id) && texto(c.nome) && inteiro(c.preco, 0) && (!c.whatsapp || /^\d{12,13}$/.test(c.whatsapp)) &&
    (!c.datas || (Array.isArray(c.datas) && c.datas.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))));

  // Cadastros salvos antes das respostas da dona recebem os novos valores,
  // sem mexer no que foi alterado à mão
  function atualizar(d) {
    if (d.versao >= 2) return d;
    for (const p of d.produtos) {
      if (["brigadeiro", "docinho-fino"].includes(p.id)) p.quantidades = [25, 75, 100];
      if (p.id === "biscoito" && p.unidade === "un." && p.preco === 1500) {
        Object.assign(p, copia(padrao.produtos.find((n) => n.id === "biscoito")));
      }
    }
    for (const c of d.cursos || []) if (c.id === "curso-pintura" && c.preco === 10000) c.preco = 17500;
    if (d.config && !d.config.whatsapp) d.config.whatsapp = padrao.config.whatsapp;
    return d;
  }

  const cupomValido = (c) => c && texto(c.codigo) && /^[A-Z0-9]{3,20}$/.test(c.codigo) &&
    ["percentual", "valor"].includes(c.tipo) && c.desconto > 0 && (c.tipo === "valor" || c.desconto <= 100) &&
    texto(c.validade) && /^\d{4}-\d{2}-\d{2}$/.test(c.validade);

  function conferir(d) {
    if (!d || !Array.isArray(d.produtos) || !d.produtos.every(valido)) throw new Error("Catálogo inválido");
    const config = { ...padrao.config };
    for (const chave of Object.keys(config)) {
      if (typeof d.config?.[chave] === typeof config[chave]) config[chave] = d.config[chave];
    }
    // cadastros salvos antes de existirem os cursos recebem os iniciais
    const cursos = d.cursos === undefined ? copia(padrao.cursos) : d.cursos;
    if (!Array.isArray(cursos) || !cursos.every(cursoValido)) throw new Error("Cursos inválidos");
    const cupons = d.cupons === undefined ? [] : d.cupons;
    if (!Array.isArray(cupons) || !cupons.every(cupomValido)) throw new Error("Cupons inválidos");
    return { versao: 2, config, produtos: d.produtos, cursos, cupons };
  }

  function ler() {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) {
        const d = JSON.parse(salvo);
        conferir(d);
        return conferir(atualizar(d));
      }
    } catch { /* dados corrompidos: volta aos exemplos */ }
    return copia(padrao);
  }

  // Os cupons não vão na cópia nem no cadastro público
  const semCupons = ({ config, produtos, cursos }) => ({ versao: 2, config, produtos, cursos });
  const guardarCopia = (dados) => {
    try { localStorage.setItem(CHAVE, JSON.stringify(semCupons(dados))); } catch { /* sem espaço */ }
  };

  // Aplica no site: só entram os itens visíveis
  function aplicar(atual) {
    Object.assign(CONFIG, atual.config);
    PRODUTOS.splice(0, PRODUTOS.length, ...atual.produtos.filter((p) => !p.oculto));
    CATEGORIAS.splice(0, CATEGORIAS.length, ...new Set(PRODUTOS.map((p) => p.categoria)));
    CURSOS.splice(0, CURSOS.length, ...atual.cursos.filter((c) => !c.oculto));
  }

  // Cliente: busca o cardápio. Devolve false se não há o que mostrar.
  async function sincronizar() {
    try {
      const [linha] = await Banco.publico("/rest/v1/catalogo?id=eq.1&select=dados");
      if (linha) {
        const dados = conferir(linha.dados);
        guardarCopia(dados);
        aplicar(dados);
      }
      return true; // sem linha: ela ainda não salvou nada, valem os exemplos
    } catch {
      return !!localStorage.getItem(CHAVE);
    }
  }

  // Dona: traz tudo do banco. Na primeira vez, envia o que está neste navegador.
  let versao = null;
  async function carregar() {
    const [linha] = await Banco.admin("/rest/v1/catalogo?id=eq.1&select=dados,atualizado_em");
    const cupons = await Banco.admin("/rest/v1/cupons?select=codigo,tipo,desconto,validade,oculto&order=validade");
    if (linha) {
      versao = linha.atualizado_em;
      const dados = conferir({ ...linha.dados, cupons });
      guardarCopia(dados);
      return dados;
    }
    const inicial = { ...ler(), cupons: [] };
    await gravarCatalogo(inicial);
    return conferir({ ...inicial, cupons });
  }

  // Só grava se ninguém salvou depois que esta tela foi aberta (celular x computador)
  async function gravarCatalogo(dados) {
    const corpo = { dados: semCupons(dados), atualizado_em: new Date().toISOString() };
    const linhas = versao
      ? await Banco.admin(`/rest/v1/catalogo?id=eq.1&atualizado_em=eq.${encodeURIComponent(versao)}`,
          { metodo: "PATCH", corpo, prefer: "return=representation" })
      : await Banco.admin("/rest/v1/catalogo", { metodo: "POST", corpo: { id: 1, ...corpo }, prefer: "return=representation" });
    if (!linhas.length) throw Object.assign(new Error("desatualizado"), { status: 409 });
    versao = linhas[0].atualizado_em;
    guardarCopia(dados);
  }

  async function gravar(novo, anterior) {
    const limpo = conferir(novo);
    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (!igual(semCupons(limpo), semCupons(anterior))) await gravarCatalogo(limpo);
    const mudados = limpo.cupons.filter((c) => !anterior.cupons.some((a) => igual(a, c)));
    if (mudados.length) {
      await Banco.admin("/rest/v1/cupons", { metodo: "POST", corpo: mudados, prefer: "resolution=merge-duplicates" });
    }
    for (const { codigo } of anterior.cupons.filter((a) => !limpo.cupons.some((c) => c.codigo === a.codigo))) {
      await Banco.admin(`/rest/v1/cupons?codigo=eq.${encodeURIComponent(codigo)}`, { metodo: "DELETE" });
    }
  }

  const importar = (d) => (conferir(d), conferir(atualizar(d)));

  aplicar(ler());

  return { ler, conferir, importar, sincronizar, carregar, gravar };
})();

// Tudo o que foi digitado no cadastro passa por aqui antes de ir para a página
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
