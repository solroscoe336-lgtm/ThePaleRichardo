const http = require("http");
const fs = require("fs");
const path = require("path");

const base = "d:/cc-test/prototype";
const mediaBase = "f:/李翔 作品集";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
};

function serveFile(filePath, res, req) {
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || "application/octet-stream";

  // Range support for video seeking
  if (req.headers.range && (ext === ".mp4" || ext === ".webm")) {
    const range = req.headers.range;
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": mime,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  const headers = { "Content-Type": mime, "Content-Length": stat.size };
  if (ext === ".mp4" || ext === ".webm") headers["Accept-Ranges"] = "bytes";
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}

http.createServer((req, res) => {
  try {
    const url = req.url.split("?")[0];

    if (url.startsWith("/media/")) {
      const mediaFile = decodeURIComponent(url.slice(7));
      const filePath = path.join(mediaBase, mediaFile);
      if (fs.existsSync(filePath)) {
        serveFile(filePath, res, req);
      } else {
        res.writeHead(404); res.end("Media not found");
      }
      return;
    }

    const filePath = path.join(base, url === "/" ? "index.html" : "." + url);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      serveFile(filePath, res, req);
    } else {
      res.writeHead(404); res.end("Not found");
    }
  } catch (e) {
    console.error(e);
    res.writeHead(500); res.end("Server error");
  }
}).listen(8890, "127.0.0.1", () => console.log("http://127.0.0.1:8890"));
