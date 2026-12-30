// Serves the game for development, rebuilding it on every visit:
//   npm start            then open http://localhost:8092
// To try it on a phone on the same network, give this computer's address there:
//   npm start -- --host=192.168.1.2
// To try the finished web copy, which also works offline and so never rebuilds:
//   npm start -- --web   then open http://localhost:8093
import { createServer } from 'node:http';
import { buildPage } from './build.mts';
import { installFiles, installable, webCopy } from './install.mts';

// A port of its own, or the offline helper would keep serving old pages at the usual one.
const web = process.argv.includes('--web') ? webCopy(buildPage()) : undefined, PORT = web ? 8093 : 8092;
const files = web ?? installFiles();
const TYPES: Record<string, string> = { png: 'image/png', json: 'application/json', js: 'text/javascript', html: 'text/html; charset=utf-8' };
const HOST = process.argv.find((a) => a.startsWith('--host='))?.slice(7) || 'localhost';
createServer((req, res) => {
  const asked = req.url!.slice(1).replace(/\?.*/, ''), name = asked === '' && web ? 'index.html' : asked;
  if (Object.hasOwn(files, name)) {
    res.writeHead(200, { 'content-type': TYPES[name.split('.').pop()!] }).end(files[name]);
    return;
  }
  if (name) { res.writeHead(404).end(); return; }
  try {
    const page = installable(buildPage()); // before the headers, so that a mistake can still be shown
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' }).end(String(e));
  }
}).listen(PORT, HOST, () => console.log(`http://${HOST}:${PORT}`));
