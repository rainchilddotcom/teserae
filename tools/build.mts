// Builds the whole game into one HTML file, with nothing to install:
//   npm run build            writes dist/teserae.html
//   npm run build:unlisted   writes dist/unlisted/teserae/ to upload, behind a password
// Node removes the types. The bundler below supports only what src/ uses: named
// imports of local files, and exports written on the declaration itself.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { articleStyle, buildArticle } from './article.mts';
import { loadAssets } from './assets.mts';
import { installFiles, installable } from './install.mts';
import { TUNE_START, dumpTune } from './oracle/music.ts';

const root = new URL('../', import.meta.url);

export function bundle(entry: URL): string {
  const names = new Map<string, string>();
  const parts: string[] = [];
  const add = (url: URL): string => {
    const known = names.get(url.href);
    if (known) return known;
    const name = `module${names.size}`;
    names.set(url.href, name);
    const exported: string[] = [];
    const code = stripTypeScriptTypes(readFileSync(url, 'utf8'))
      .replace(/^import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)';/gm, (_, what: string, from: string) =>
        `const {${what.replace(/\s+as\s+/g, ': ')}} = ${add(new URL(from, url))};`)
      .replace(/^export (const|let|function|class) ([^=({]+)/gm, (_, kind: string, rest: string) => {
        exported.push(rest.trim().split(/\s/)[0]);
        return `${kind} ${rest}`;
      })
      .replace(/^export const /gm, 'const ');
    const left = code.match(/^(import|export)\b.*/m);
    if (left) throw new Error(`${url.pathname}: the bundler does not support "${left[0]}"`);
    // `export const A = 1, B = 2;` declares more than one name.
    for (const m of code.matchAll(/^const (\w+ = [^;\n]+);$/gm)) {
      if (!exported.includes(m[1].split(' ')[0])) continue;
      for (const extra of m[1].matchAll(/, ([A-Za-z_]\w*) = /g)) exported.push(extra[1]);
    }
    parts.push(`const ${name} = (() => {\n${code.replace(/[ \t]+$/gm, '')}\nreturn { ${exported.join(', ')} };\n})();`);
    return name;
  };
  add(entry);
  return parts.join('\n\n');
}

/** The tune never changes, and dumping it takes a second, so do it once. */
let tune: { gzip: string; loopTo: number } | undefined;

/** A sticky note's handwriting, without the comment about it. */
const words = (name: string) => readFileSync(new URL(`src/notes/${name}.svg`, root), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');

export function buildPage(): string {
  const kind = (a: object) => (a instanceof Uint8Array ? 'u8' : a instanceof Uint16Array ? 'u16' : 'i16');
  const assets = Object.fromEntries(Object.entries(loadAssets()).map(([name, a]) =>
    [name, [kind(a), Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')]]));
  const readme = readFileSync(new URL('original/Read_me.txt', root), 'latin1');
  tune ??= { gzip: gzipSync(dumpTune(), { level: 9 }).toString('base64'), loopTo: TUNE_START };
  const inScript = (s: string) => s.replace(/<\/(script)/gi, '<\\/$1');
  const data = inScript(JSON.stringify({ readme, assets, tune })), code = inScript(bundle(new URL('src/shell/main.ts', root)));
  return readFileSync(new URL('src/index.html', root), 'utf8').replace('%STYLE%', articleStyle).replace('%NOTE_START%', () => words('start')).replace('%NOTE_PAUSED%', () => words('paused')).replace('%NOTE_RECORD%', () => words('record')).replace('%ARTICLE%', buildArticle)
    .replace('%DATA%', () => data).replace('%CODE%', () => code);
}

/** The page for sharing before it is public: search engines are asked to skip it, and it does not link to the source. */
export function buildUnlisted(): string {
  let page = buildPage();
  const change = (from: string, to: string) => {
    if (page.split(from).length !== 2) throw new Error(`expected exactly one: ${from}`);
    page = page.replace(from, () => to);
  };
  change('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">');
  change('  <a href="https://github.com/rainchilddotcom/teserae" target="_blank" rel="noopener">Source code on GitHub</a>\n', '');
  change(", { text: 'Source code on GitHub', at: 146, does: 'source' }", '');
  change("source: 'https://github.com/rainchilddotcom/teserae'", "source: ''");
  return installable(page);
}

/**
 * Apache's password files for the folder. AuthUserFile must be a full path on the server.
 * The redirect comes after the password check, so plain http has to skip the check:
 * otherwise the password would be asked for, and sent, before the page is secure.
 */
export function passwordFiles({ user, password, folder }: { user: string; password: string; folder: string }) {
  return {
    '.htaccess': `DirectoryIndex index.html
Options -Indexes

RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=302]

AuthType Basic
AuthName "Teserae"
AuthUserFile "${folder.replace(/\/+$/, '')}/.htpasswd"
<RequireAny>
  Require expr "%{HTTPS} != 'on'"
  Require valid-user
</RequireAny>
# Shown only if the login is cancelled. It must be a page: a redirect here would
# replace the 401, and then browsers would never ask for the password.
ErrorDocument 401 "<!DOCTYPE html><title>Teserae</title><meta http-equiv='refresh' content='0;url=/'><a href='/'>Home</a>"

<IfModule mod_headers.c>
  Header set X-Robots-Tag "noindex, nofollow"
</IfModule>
`,
    '.htpasswd': `${user}:{SHA}${createHash('sha1').update(password).digest('base64')}\n`,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'unlisted') {
    // Never in git: .env.unlisted holds the user name, the password and the folder on the server.
    const file = new URL('.env.unlisted', root);
    const env = Object.fromEntries((existsSync(file) ? readFileSync(file, 'utf8') : '').split(/\r?\n/)
      .map((line) => line.match(/^(\w+)=(.+)$/)).filter((m) => m !== null).map((m) => [m[1], m[2].trim()]));
    const { TESERAE_USER: user, TESERAE_PASSWORD: password, TESERAE_FOLDER: folder } = env;
    if (!user || !password || !folder?.startsWith('/')) {
      console.error('Set TESERAE_USER, TESERAE_PASSWORD and TESERAE_FOLDER in .env.unlisted. The folder is the full path on the server, such as /home/someone/example.com/teserae');
      process.exit(1);
    }
    const out = new URL('dist/unlisted/teserae/', root);
    mkdirSync(out, { recursive: true });
    for (const [name, text] of Object.entries({ 'index.html': buildUnlisted(), ...installFiles, ...passwordFiles({ user, password, folder }) })) writeFileSync(new URL(name, out), text);
    console.log('dist/unlisted/teserae/');
  } else {
    const page = buildPage();
    mkdirSync(new URL('dist/', root), { recursive: true });
    writeFileSync(new URL('dist/teserae.html', root), page);
    console.log(`dist/teserae.html  ${Math.round(page.length / 1024)} KB`);
  }
}
