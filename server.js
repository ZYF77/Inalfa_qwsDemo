/* Dependency-free static server for the QWS demo. */
var http = require("http");
var fs = require("fs");
var path = require("path");

var root = __dirname;
var port = Number(process.env.PORT) || 4173;
var types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".md": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendFile(file, res) {
  fs.readFile(file, function (err, buf) {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(buf);
  });
}

var server = http.createServer(function (req, res) {
  var urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  var file = path.normalize(path.join(root, urlPath));
  if (file !== root && file.indexOf(root + path.sep) !== 0) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.stat(file, function (err, st) {
    if (!err && st.isDirectory()) {
      sendFile(path.join(file, "index.html"), res);
      return;
    }
    sendFile(file, res);
  });
});

server.listen(port, "127.0.0.1", function () {
  console.log("QWS demo http://127.0.0.1:" + port + "/");
});
