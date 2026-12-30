// Opens a page in a real browser with no window, through its debugging connection.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Chrome or Edge, wherever they are usually installed. BROWSER can name another one like them. */
export const BROWSER = [
  process.env.BROWSER, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)']].flatMap((p) => [`${p}/Google/Chrome/Application/chrome.exe`, `${p}/Microsoft/Edge/Application/msedge.exe`]),
].find((path) => path && existsSync(path));

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Try until it gives something, for up to 20 seconds. */
export async function until<T>(what: string, attempt: () => T | Promise<T>): Promise<NonNullable<T>> {
  for (const end = Date.now() + 20_000; Date.now() < end; await sleep(50)) {
    const got = await attempt();
    if (got) return got;
  }
  throw new Error(`waited too long for ${what}`);
}

const KEYS = {
  Enter: { key: 'Enter', text: '\r', windowsVirtualKeyCode: 13 },
  Space: { key: ' ', text: ' ', windowsVirtualKeyCode: 32 },
  Escape: { key: 'Escape', windowsVirtualKeyCode: 27 },
};

export class Browser {
  /** Anything the page got wrong: exceptions, and files that would not load. */
  readonly errors: string[] = [];
  private readonly profile = mkdtempSync(join(tmpdir(), 'teserae-test-'));
  // GitHub's machines are thrown away after use, and may not allow the browser its own sandbox.
  private readonly program = spawn(BROWSER!, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${this.profile}`, '--no-first-run', '--disable-gpu', '--mute-audio', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  private socket!: WebSocket;
  private sent = 0;
  private readonly waiting = new Map<number, (answer: any) => void>();

  static async start(): Promise<Browser> {
    const b = new Browser();
    try { await b.connect(); } catch (e) { await b.close(); throw e; }
    return b;
  }
  private async connect() {
    const port = await until('the browser', () => { try { return readFileSync(join(this.profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { return undefined; } });
    const page = await until('a tab', async () => ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === 'page'));
    this.socket = new WebSocket(page.webSocketDebuggerUrl);
    this.socket.onmessage = ({ data }) => {
      const { id, method, params, result, error } = JSON.parse(String(data));
      if (id) { this.waiting.get(id)?.(result ?? error); this.waiting.delete(id); }
      if (method === 'Runtime.exceptionThrown') this.errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === 'Log.entryAdded' && params.entry.level === 'error') this.errors.push(`${params.entry.text} ${params.entry.url ?? ''}`);
    };
    await new Promise((done, failed) => { this.socket.onopen = done; this.socket.onerror = failed; });
    for (const part of ['Runtime', 'Log', 'Page']) await this.send(`${part}.enable`);
    await this.send('Emulation.setFocusEmulationEnabled', { enabled: true }); // or the page would think nobody is looking
  }
  private send(method: string, params = {}): Promise<any> {
    return new Promise((done) => { this.waiting.set(++this.sent, done); this.socket.send(JSON.stringify({ id: this.sent, method, params })); });
  }
  open(url: string) { return this.send('Page.navigate', { url }); }
  /** The value of some JavaScript in the page. */
  async ask(expression: string): Promise<any> { return (await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value; }
  /** A real key press, so the browser does whatever it would do with one. */
  async press(code: keyof typeof KEYS) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', code, ...KEYS[code] });
    await sleep(100); // the game looks 50 times a second
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', code, ...KEYS[code] });
  }
  async close() {
    const closed = new Promise((done) => this.program.once('exit', done));
    if (this.socket?.readyState === WebSocket.OPEN) void this.send('Browser.close');
    else this.program.kill();
    await Promise.race([closed, sleep(3000).then(() => this.program.kill())]);
    try { rmSync(this.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* still busy: the system clears its temporary files */ }
  }
}
