// Serves the game for development, rebuilding it on every visit:
//   npm start            then open http://localhost:8092
import { createServer } from 'node:http';
import { buildPage } from './build.mts';

const PORT = 8092;
createServer((req, res) => {
  if (req.url !== '/') { res.writeHead(404).end(); return; }
  try {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(buildPage());
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end(String(e));
  }
}).listen(PORT, 'localhost', () => console.log(`http://localhost:${PORT}`));
