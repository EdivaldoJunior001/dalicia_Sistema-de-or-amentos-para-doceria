// Cadastro inicial do site. Depois, as mudanças são feitas pela tela admin.html.
// ATENÇÃO: os preços dos produtos e as regras são EXEMPLOS.
// As linhas de produtos e o curso vêm do Instagram @que_dalicia.
// Os preços são em centavos: 1300 = R$ 13,00.

const CONFIG = {
  exemplo: true,            // mude para false quando os preços forem os reais
  whatsapp: "5598984316333", // número de teste; com 55 e DDD, só números
  antecedenciaDias: 3,      // prazo mínimo de encomenda
  validadeDias: 7,          // validade do orçamento
  sinalPercentual: 50,      // sinal para confirmar o pedido
  pagamento: "Pix\nDinheiro\nCartão em até 2x sem juros\nCartão a partir de 3x com juros",
};

const CATEGORIAS = ["Docinhos", "Bolos decorados", "Biscoitos e suspiros", "Pães", "Salgados", "Marmitas", "Sucos"];

// base = quantas unidades o preço cobre (100 = preço do cento)
// min e passo = quantidade mínima e de quanto em quanto aumenta
// quantidades = o cliente só escolhe entre esses tamanhos
const PRODUTOS = [
  { id: "brigadeiro", categoria: "Docinhos", nome: "Brigadeiro", desc: "O clássico de toda festa.",
    arte: "brigadeiro", preco: 12000, base: 100, unidade: "un.", min: 25, passo: 25, quantidades: [25, 75, 100] },
  { id: "docinho-fino", categoria: "Docinhos", nome: "Docinhos finos", desc: "Decorados um a um, na cor da sua festa.",
    arte: "gourmet", preco: 18000, base: 100, unidade: "un.", min: 25, passo: 25, quantidades: [25, 75, 100] },

  { id: "bolo-festa", categoria: "Bolos decorados", nome: "Bolo de festa", desc: "Rende cerca de 10 fatias por quilo.",
    arte: "bolo", preco: 7000, base: 1, unidade: "kg", min: 1, passo: 0.5, rotuloOpcao: "Recheio",
    opcoes: [ { nome: "Brigadeiro", extra: 0 }, { nome: "Ninho com morango", extra: 1200 }, { nome: "Doce de leite com nozes", extra: 1500 } ] },
  { id: "bolo-personalizado", categoria: "Bolos decorados", nome: "Bolo personalizado", desc: "Casamento, aniversário ou pintura em porcelana. O valor é combinado depois de ver a ideia.",
    arte: "personalizado", sobConsulta: true, unidade: "un.", min: 1, passo: 1 },

  { id: "biscoito", categoria: "Biscoitos e suspiros", nome: "Biscoitos amanteigados", desc: "Para presentear ou servir na festa.",
    arte: "biscoito", preco: 8000, base: 1, unidade: "kg", min: 1, passo: 0.5 },
  { id: "suspiro", categoria: "Biscoitos e suspiros", nome: "Suspiros", desc: "Saquinho com laço.",
    arte: "suspiro", preco: 800, base: 1, unidade: "un.", min: 10, passo: 1 },

  { id: "pao-recheado", categoria: "Pães", nome: "Pão recheado", desc: "Massa fofinha, assado em forma de furo.",
    arte: "pao", preco: 4500, base: 1, unidade: "un.", min: 1, passo: 1 },

  { id: "coxinha", categoria: "Salgados", nome: "Coxinha de festa", desc: "Frango temperado, massa leve.",
    arte: "coxinha", preco: 9000, base: 100, unidade: "un.", min: 50, passo: 25 },
  { id: "empada", categoria: "Salgados", nome: "Empadinha", desc: "Massa que desmancha na boca.",
    arte: "empada", preco: 11000, base: 100, unidade: "un.", min: 25, passo: 25 },

  { id: "marmita", categoria: "Marmitas", nome: "Marmita", desc: "Consulte o cardápio do dia.",
    arte: "marmita", sobConsulta: true, unidade: "un.", min: 1, passo: 1 },
  { id: "suquinho", categoria: "Sucos", nome: "Suquinho", desc: "Consulte os sabores disponíveis.",
    arte: "suco", sobConsulta: true, unidade: "un.", min: 1, passo: 1 },
];

const CURSOS = [
  { id: "curso-pintura", nome: "Pintura em bolo com cobertura de porcelana",
    desc: "Aprenda a técnica e crie seus próprios traços. Turmas reduzidas, com atenção individual.",
    preco: 17500, quando: "Próxima turma: 1º bimestre de 2027", datas: [] },
];

// Cupons de desconto, criados pela tela de cadastro
const CUPONS = [];
