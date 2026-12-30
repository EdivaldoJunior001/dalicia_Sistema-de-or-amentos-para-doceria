// Ilustrações provisórias, enquanto não há fotos dos produtos.
// Para usar foto, acrescente foto: "img/arquivo.jpg" no produto.
const ARTES = (() => {
  const prato = '<ellipse cx="60" cy="88" rx="46" ry="7" fill="#e9d8c4"/>';
  const forminha = '<path d="M33 66h54l-7 22H40z" fill="#FFAD00"/><path d="M45 68l3 18M60 68v18M75 68l-3 18" stroke="#d98f00" stroke-width="2"/>';
  const doce = (cor, pontos) => prato + `<circle cx="60" cy="54" r="27" fill="${cor}"/>` +
    [[48,44],[62,36],[73,49],[55,56],[68,62],[45,60],[60,47],[76,61]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${pontos}"/>`).join("") + forminha;

  return {
    biscoito: prato + [[42,66],[78,66],[60,46]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="19" fill="#e0a455"/><circle cx="${x}" cy="${y}" r="6" fill="#a8323e"/>`).join(""),
    suspiro: prato + [[40,82,"#f3b9c0"],[80,82,"#f3b9c0"],[60,84,"#fff6ea"]].map(([x,y,c]) => `<path d="M${x-18} ${y}q0-18 12-24q2-12 8-18q0 10 6 16q12 8 10 26z" fill="${c}" stroke="#d99aa2" stroke-width="1.5"/>`).join(""),
    pao: prato + '<path d="M20 84q-4-26 16-30q6-18 24-12q18-6 24 12q20 4 16 30z" fill="#d8892b"/><ellipse cx="60" cy="58" rx="13" ry="7" fill="#8a4f1d"/>',
    marmita: prato + '<rect x="22" y="46" width="76" height="40" rx="9" fill="#FFAD00"/><rect x="18" y="38" width="84" height="14" rx="6" fill="#5F3232"/><rect x="50" y="30" width="20" height="10" rx="4" fill="#5F3232"/>',
    suco: prato + '<path d="M38 34h44l-7 54H45z" fill="#fff6ea" stroke="#5F3232" stroke-width="2"/><path d="M41 52h38l-5 34H46z" fill="#FFAD00"/><path d="M66 56L82 12" stroke="#c8434f" stroke-width="5" stroke-linecap="round"/>',
    bolo: prato + '<rect x="24" y="46" width="72" height="40" rx="6" fill="#f6d9a8"/><rect x="24" y="60" width="72" height="8" fill="#5F3232"/><path d="M24 52q0-8 8-8h56q8 0 8 8v4q-6 8-12 0q-6 10-12 0q-6 8-12 0q-6 10-12 0q-6 8-12 0q-6 6-12 0z" fill="#fff6ea"/><circle cx="60" cy="36" r="8" fill="#c8434f"/><path d="M60 28q4-8 10-8" stroke="#5F3232" stroke-width="2" fill="none"/>',
    caseiro: prato + '<path d="M22 84q0-42 38-42t38 42z" fill="#e59a3a"/><path d="M30 62q8-20 30-20t30 20q-8 8-12-1q-6 14-14 1q-8 11-15 0q-8 12-19 0z" fill="#5F3232"/>',
    personalizado: prato + '<rect x="26" y="60" width="68" height="26" rx="5" fill="#f3c9c4"/><rect x="38" y="38" width="44" height="24" rx="5" fill="#fff6ea"/><rect x="58" y="20" width="4" height="18" fill="#5F3232"/><path d="M60 8q7 8 0 13q-7-5 0-13z" fill="#FFAD00"/><path d="M26 66q8 9 17 0t17 0t17 0t17 0" stroke="#5F3232" stroke-width="3" fill="none"/>',
    brigadeiro: doce("#5F3232", "#2f1616"),
    beijinho: doce("#fff3dc", "#d8c3a0"),
    gourmet: doce("#9bb26b", "#5f7a35"),
    coxinha: prato + '<path d="M60 18c8 18 30 34 30 50 0 13-13 19-30 19s-30-6-30-19c0-16 22-32 30-50z" fill="#d8892b"/><path d="M50 52q-8 10-7 19" stroke="#f4bd66" stroke-width="5" stroke-linecap="round" fill="none"/>',
    empada: prato + '<path d="M28 56h64l-8 30H36z" fill="#d99a4a"/><ellipse cx="60" cy="56" rx="35" ry="14" fill="#f0bd63"/><circle cx="60" cy="50" r="6" fill="#d8892b"/>',
    torta: prato + '<path d="M18 68h84l-8 18H26z" fill="#c98a3e"/><path d="M20 68q4-22 16-12q4-24 20-10q10-20 22 2q18-6 22 20z" fill="#fff6ea"/><circle cx="60" cy="48" r="9" fill="#b9cf4a"/><circle cx="60" cy="48" r="5" fill="#e3ef9a"/>',
    pote: prato + '<rect x="36" y="30" width="48" height="56" rx="10" fill="#fff6ea" stroke="#5F3232" stroke-width="2"/><rect x="38" y="44" width="44" height="12" fill="#5F3232"/><rect x="38" y="56" width="44" height="12" fill="#f6d9a8"/><rect x="38" y="68" width="44" height="12" fill="#5F3232"/><rect x="33" y="22" width="54" height="11" rx="4" fill="#FFAD00"/>',
  };
})();

function desenho(nome) {
  return `<svg viewBox="0 0 120 100" aria-hidden="true">${ARTES[nome] || ARTES.bolo}</svg>`;
}
