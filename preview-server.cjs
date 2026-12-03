// Dependency-free, local-only preview. Not used by GitHub Pages.
// Usage: node preview-server.cjs   →  http://127.0.0.1:4173
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8" };
const blocked = /^(?:\.git|node_modules|tools|preview-server\.cjs)/;
function serve(port = Number(process.env.PORT) || 4173) {
  return http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/+/, ""); }
    catch { res.writeHead(400); res.end("Bad request"); return; }
    if (rel === "" || rel.endsWith("/")) rel += "index.html";
    let file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || blocked.test(rel)) { res.writeHead(404); res.end("Not found"); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) { res.writeHead(301, { Location: "/" + rel + "/" }); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { // mimic GitHub Pages: custom 404 page
        fs.readFile(path.join(root, "404.html"), (e2, d2) => { res.writeHead(404, { "Content-Type": mime[".html"] }); res.end(e2 ? "Not found" : d2); });
        return;
      }
      res.writeHead(200, { "Content-Type": mime[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(data);
    });
  }).listen(port, "127.0.0.1", () => console.log(`Portfolio preview: http://127.0.0.1:${port}`));
}
if (require.main === module) serve();
module.exports = { serve };
