// Builds the whole game into one HTML file, with nothing to install. npm run build writes:
//   dist/teserae.html   the single file, to keep and open anywhere
//   dist/web/           the same page for a website, with icons, a preview picture and offline support
// Node removes the types. The bundler below supports only what src/ uses: named
// imports of local files, and exports written on the declaration itself.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { articleStyle, buildArticle } from './article.mts';
import { loadAssets } from './assets.mts';
import { webCopy } from './install.mts';
import { TUNE_START, dumpTune } from './oracle/music.ts';

const root = new URL('../', import.meta.url);

function bundle(entry: URL): string {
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
      });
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
  const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { version: string };
  tune ??= { gzip: gzipSync(dumpTune(), { level: 9 }).toString('base64'), loopTo: TUNE_START };
  const inScript = (s: string) => s.replace(/<\/(script)/gi, '<\\/$1');
  const parts: Record<string, string> = {
    PAGE_STYLE: readFileSync(new URL('src/page.css', root), 'utf8'),
    ARTICLE_STYLE: articleStyle(),
    NOTE_START: words('start'),
    NOTE_PAUSED: words('paused'),
    NOTE_RECORD: words('record'),
    ARTICLE: buildArticle(),
    DATA: inScript(JSON.stringify({ version, readme, assets, tune })),
    CODE: inScript(bundle(new URL('src/shell/main.ts', root))),
  };
  return readFileSync(new URL('src/index.html', root), 'utf8').replace(/%([A-Z_]+)%/g, (_, name: string) => {
    if (!(name in parts)) throw new Error(`index.html asks for %${name}%, which the build does not have`);
    return parts[name];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = buildPage(), web = new URL('dist/web/', root);
  mkdirSync(web, { recursive: true });
  writeFileSync(new URL('dist/teserae.html', root), page);
  for (const [name, content] of Object.entries(webCopy(page))) writeFileSync(new URL(name, web), content);
  console.log(`dist/teserae.html and dist/web/  ${Math.round(page.length / 1024)} KB`);
}
