// Serves the game for development, rebuilding it on every visit:
//   npm start            then open http://localhost:8092
// To try it on a phone on the same network, give this computer's address there:
//   npm start -- --host=192.168.1.2
import { createServer } from 'node:http';
import { buildPage } from './build.mts';
import { installFiles, installable } from './install.mts';

const PORT = 8092;
const HOST = process.argv.find((a) => a.startsWith('--host='))?.slice(7) || 'localhost';
createServer((req, res) => {
  const name = req.url!.slice(1);
  if (Object.hasOwn(installFiles, name)) {
    res.writeHead(200, { 'content-type': name.endsWith('.png') ? 'image/png' : 'application/json' }).end(installFiles[name]);
    return;
  }
  if (name) { res.writeHead(404).end(); return; }
  try {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(installable(buildPage()));
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end(String(e));
  }
}).listen(PORT, HOST, () => console.log(`http://${HOST}:${PORT}`));
