// Monta o PDF do orçamento. Recebe o pedido já calculado.
// As fontes padrão do PDF não têm emojis: caracteres fora do latim são retirados.
const limpar = (t) => String(t)
  .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-")
  .replace(/\u00A0/g, " ").replace(/[^\n\x20-\x7E\xA1-\xFF]/g, "");

function gerarPdf(pedido) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const marrom = [95, 50, 50], amarelo = [255, 173, 0], cinza = [125, 101, 96];
  const esq = 16, dir = 194;
  let y;

  const texto = (t, x, yy, { tam = 10, cor = marrom, negrito = false, alinhar = "left" } = {}) => {
    doc.setFont("helvetica", negrito ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...cor);
    doc.text(t, x, yy, { align: alinhar });
  };
  const quebrar = (t, largura, tam = 10) => { doc.setFontSize(tam); return doc.splitTextToSize(limpar(t), largura); };
  const linha = (yy, cor = [227, 205, 187], esp = 0.2) => {
    doc.setDrawColor(...cor); doc.setLineWidth(esp); doc.line(esq, yy, dir, yy);
  };
  const cabecalhoTabela = () => {
    texto("Item", esq, y, { negrito: true, tam: 9 });
    texto("Quantidade", 135, y, { negrito: true, tam: 9, alinhar: "right" });
    texto("Preço", 164, y, { negrito: true, tam: 9, alinhar: "right" });
    texto("Valor", dir, y, { negrito: true, tam: 9, alinhar: "right" });
    linha(y + 2.5, marrom, 0.4);
    y += 9;
  };
  const garantir = (altura, comTabela) => {
    if (y + altura <= 280) return;
    doc.addPage();
    y = 20;
    if (comTabela) cabecalhoTabela();
  };

  // Cabeçalho (a logo tem margem transparente, por isso a posição negativa)
  doc.addImage(LOGO, "PNG", 6, 3, 74, 41.6, "logo", "FAST");
  texto("ORÇAMENTO", dir, 18, { tam: 18, negrito: true, alinhar: "right" });
  texto(`Nº ${pedido.numero}`, dir, 25, { cor: cinza, alinhar: "right" });
  texto(`Emitido em ${pedido.emissao}`, dir, 30, { cor: cinza, alinhar: "right" });
  texto(`Válido até ${pedido.validade}`, dir, 35, { cor: cinza, alinhar: "right" });
  linha(46, amarelo, 1.2);

  // Dados do cliente
  y = 55;
  const c = pedido.cliente;
  const dados = [
    ["Cliente", c.nome], ["WhatsApp", c.telefone], ["Data da encomenda", c.data],
    [c.entrega ? "Entrega em" : "Recebimento", c.entrega ? c.endereco : "Retirada no local"],
  ];
  for (const [rotulo, valor] of dados) {
    const partes = quebrar(valor, 135);
    texto(`${rotulo}:`, esq, y, { negrito: true });
    texto(partes, 58, y);
    y += 5 * partes.length + 1;
  }

  y += 8;
  cabecalhoTabela();
  for (const item of pedido.itens) {
    const nome = quebrar(item.nome, 92);
    const opcao = item.opcao ? quebrar(item.opcao, 92, 8.5) : [];
    const altura = 5 * nome.length + 4 * opcao.length + 5;
    garantir(altura, true);
    texto(nome, esq, y);
    if (opcao.length) texto(opcao, esq, y + 5 * nome.length - 0.5, { tam: 8.5, cor: cinza });
    texto(limpar(item.quantidade), 135, y, { alinhar: "right" });
    texto(limpar(item.preco), 164, y, { tam: 8.5, cor: cinza, alinhar: "right" });
    texto(limpar(item.valor), dir, y, { alinhar: "right" });
    y += altura;
    linha(y - 6);
  }

  // Totais
  garantir(30);
  y += 2;
  texto("Itens", 140, y); texto(limpar(pedido.subtotal), dir, y, { alinhar: "right" });
  if (pedido.cupom) {
    y += 6;
    texto("Desconto", 140, y); texto(limpar(`- ${pedido.desconto}`), dir, y, { alinhar: "right" });
  }
  if (c.entrega) {
    y += 6;
    texto("Entrega", 140, y); texto("A combinar", dir, y, { alinhar: "right" });
  }
  y += 10;
  texto("Total", 140, y, { tam: 15, negrito: true });
  texto(limpar(pedido.total), dir, y, { tam: 15, negrito: true, alinhar: "right" });
  y += 12;

  const avisos = [];
  if (pedido.temConsulta) avisos.push("Itens \"sob consulta\" não estão somados no total e serão orçados à parte.");
  avisos.push(`Para confirmar o pedido: sinal de ${pedido.sinalPercentual}% (${pedido.sinal}).`);
  if (pedido.pagamento.length) avisos.push(`Formas de pagamento: ${pedido.pagamento.join("; ")}.`);
  if (pedido.cupom) avisos.push(`Cupom ${pedido.cupom.codigo}: desconto válido para pedidos confirmados até ${pedido.cupom.validade}.`);
  if (c.entrega) avisos.push("O valor da entrega não está no total e será combinado com a doceria.");
  avisos.push("Orçamento sujeito à confirmação de disponibilidade para a data.");
  if (c.obs) avisos.push(`Observações do cliente: ${c.obs}`);
  if (pedido.exemplo) avisos.push("DOCUMENTO DE DEMONSTRAÇÃO: produtos e preços são exemplos, sem valor comercial.");
  for (const aviso of avisos) {
    const partes = quebrar(aviso, dir - esq, 9);
    garantir(4.5 * partes.length + 2);
    texto(partes, esq, y, { tam: 9, cor: cinza });
    y += 4.5 * partes.length + 2;
  }

  return doc;
}
