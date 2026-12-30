// Servidor local só para testar no computador: node servidor.js
const http = require("http");
const fs = require("fs");
const path = require("path");

const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg" };

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  const arquivo = path.join(__dirname, url === "/" ? "index.html" : url);
  if (!arquivo.startsWith(__dirname + path.sep) || !tipos[path.extname(arquivo)]) { res.writeHead(404).end(); return; }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": tipos[path.extname(arquivo)] }).end(dados);
  });
}).listen(5173, "127.0.0.1", () => console.log("http://localhost:5173"));
