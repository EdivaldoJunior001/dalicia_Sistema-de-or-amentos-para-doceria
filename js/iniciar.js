// Busca o cardápio no banco e só então monta a página
(async () => {
  if (await Dados.sincronizar()) {
    const script = document.createElement("script");
    script.src = "js/app.js";
    document.body.append(script);
  } else {
    document.querySelector("#grade").innerHTML =
      "<p>Não foi possível carregar o cardápio. Verifique a internet e atualize a página.</p>";
  }
})();
