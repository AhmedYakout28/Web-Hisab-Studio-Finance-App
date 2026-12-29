#!/usr/bin/env node
/**
 * Hisab Studio — Phase 6 QA smoke script (scripts/qa-smoke.mjs).
 *
 * Layer 1 (shared harness): spawn ~/.config/opencode/workflow/browser-qa.mjs
 *   --dir dist --expect-rtl --viewports 1440x900,768x1024,390x844 --json
 *   -> capture stdout into .opencode/work/hisab-studio-invoice-app/phase-6-browser-qa.json
 *   -> abort with harness exit code if non-zero.
 *
 * Layer 2 (deep checks via Chrome CDP — what browser-qa cannot express):
 *   1. print media: nav/header hidden, #invoice-print visible, no overflow
 *   2. bidi: default dir=rtl -> toggle -> ltr -> toggle -> restore rtl
 *   3. view smoke: invoices / expenses / data / dashboard reachable via nav
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HARNESS_PATH = path.join(os.homedir(), '.config', 'opencode', 'workflow', 'browser-qa.mjs');
const QA_ARTIFACT_PATH = path.join(projectRoot, '.opencode', 'work', 'hisab-studio-invoice-app', 'phase-6-browser-qa.json');
const DIST_DIR = path.join(projectRoot, 'dist');
const HARNESS_VIEWPORTS = '1440x900,768x1024,390x844';
const DEVTOOLS_TIMEOUT_MS = 20000;
const CDP_TIMEOUT_MS = 20000;

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv) {
  const args = Array.isArray(argv) ? argv : [];
  const skipBuild = args.includes('--skip-build');
  const help = args.includes('--help') || args.includes('-h');
  return { skipBuild, help };
}

function runBuild() {
  const res = spawnSync('npm run build', { cwd: projectRoot, stdio: 'inherit', shell: true });
  if (res.status !== 0) {
    const code = res.status === null || res.status === undefined ? 1 : res.status;
    process.stderr.write(`[qa-smoke] npm run build failed (exit ${code}); aborting.\n`);
    process.exit(code);
  }
}

function runSharedHarness() {
  const res = spawnSync(
    process.execPath,
    [HARNESS_PATH, '--dir', 'dist', '--expect-rtl', '--viewports', HARNESS_VIEWPORTS, '--json'],
    { cwd: projectRoot, encoding: 'utf8' },
  );
  const out = typeof res.stdout === 'string' ? res.stdout : '';
  fs.mkdirSync(path.dirname(QA_ARTIFACT_PATH), { recursive: true });
  fs.writeFileSync(QA_ARTIFACT_PATH, out);
  if (res.status !== 0) {
    const code = res.status === null || res.status === undefined ? 1 : res.status;
    process.stderr.write(`[qa-smoke] shared browser-qa harness failed (exit ${code}); aborting.\n`);
    process.exit(code);
  }
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const rawUrl = req.url || '/';
      const urlPath = rawUrl.split('?')[0].split('#')[0];
      const rel = urlPath.replace(/^\/+/, '');
      let filePath = path.join(rootDir, rel);
      if (rel.split('/').includes('..')) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.stat(filePath, (err, stat) => {
        let finalPath = filePath;
        if (err || !stat || !stat.isFile()) {
          finalPath = path.join(rootDir, 'index.html');
        }
        const ext = path.extname(finalPath).toLowerCase();
        fs.readFile(finalPath, (readErr, data) => {
          if (readErr) {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
          res.end(data);
        });
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function findBrowserBinary() {
  const envCandidates = [process.env.CHROME_PATH, process.env.OPENCODE_BROWSER_BIN].filter(Boolean);
  for (const candidate of envCandidates) {
    const resolved = path.resolve(candidate);
    if (isFile(resolved)) {
      return resolved;
    }
  }
  const standardPaths = [];
  if (process.platform === 'win32') {
    const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles (x86)'] || 'C:\\Program Files (x86)';
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    standardPaths.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(localAppData, 'Chromium', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Chromium', 'Application', 'chrome.exe'),
    );
  } else if (process.platform === 'darwin') {
    standardPaths.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    );
  } else {
    standardPaths.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
      '/snap/bin/chromium',
    );
  }
  for (const candidate of standardPaths) {
    if (isFile(candidate)) {
      return candidate;
    }
  }
  const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const exeNames =
    process.platform === 'win32'
      ? ['chrome.exe', 'msedge.exe']
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
  for (const dir of pathDirs) {
    for (const exe of exeNames) {
      const candidate = path.join(dir, exe);
      if (isFile(candidate)) {
        return candidate;
      }
    }
  }
  throw new Error('No Chrome/Edge browser binary found (set CHROME_PATH or OPENCODE_BROWSER_BIN).');
}

function launchBrowser(userDataDir) {
  const browserBin = findBrowserBinary();
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${userDataDir}`,
  ];
  const child = spawn(browserBin, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let stderrBuffer = '';
  let exited = false;
  let exitCode = null;
  let exitSignal = null;
  let spawnError = null;

  child.on('error', (err) => {
    spawnError = err;
  });
  child.stderr.on('data', (chunk) => {
    stderrBuffer += chunk.toString('utf8');
  });
  child.on('exit', (code, signal) => {
    exited = true;
    exitCode = code;
    exitSignal = signal;
  });

  return new Promise((resolve, reject) => {
    const cleanup = () => clearTimeout(timer);
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for browser DevTools endpoint (${DEVTOOLS_TIMEOUT_MS}ms)`));
    }, DEVTOOLS_TIMEOUT_MS);
    const poll = () => {
      if (spawnError) {
        cleanup();
        reject(new Error(`Failed to launch browser (--headless=new): ${spawnError.message}`));
        return;
      }
      const match = /DevTools listening on (ws:\/\/[^\s]+)/i.exec(stderrBuffer);
      if (match) {
        cleanup();
        const parsed = new URL(match[1]);
        resolve({
          child,
          browserBin,
          wsEndpoint: { port: Number.parseInt(parsed.port, 10), wsUrl: match[1] },
        });
        return;
      }
      if (exited) {
        cleanup();
        reject(
          new Error(`Browser exited prematurely (--headless=new, code=${exitCode}, signal=${exitSignal}): ${stderrBuffer.slice(-600)}`),
        );
        return;
      }
      setTimeout(poll, 100);
    };
    poll();
  });
}

function killBrowserProcess(child) {
  if (!child || !child.pid) {
    return;
  }
  if (process.platform === 'win32') {
    try {
      spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore' });
    } catch {
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
    }
    return;
  }
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      return;
    }
  }
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      return;
    }
  }
}

class CdpClient {
  constructor(wsUrl, timeoutMs) {
    this.wsUrl = wsUrl;
    this.timeoutMs = timeoutMs || CDP_TIMEOUT_MS;
    this.nextId = 1;
    this.pending = new Map();
    this.handlers = new Map();
    this.ws = null;
    this.closed = false;
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => {
        reject(new Error(`Timed out connecting to CDP WebSocket (${this.timeoutMs}ms)`));
      }, this.timeoutMs);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (event) => {
        clearTimeout(timer);
        const err = event && event.error ? event.error : new Error('CDP WebSocket error');
        this.rejectAll(err);
        reject(err);
      });
      ws.addEventListener('close', () => {
        this.closed = true;
        this.rejectAll(new Error('CDP WebSocket closed'));
      });
      ws.addEventListener('message', (event) => {
        let msg;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (typeof msg.id === 'number') {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            clearTimeout(entry.timer);
            if (msg.error) {
              entry.reject(new Error(`CDP error (${msg.method}): ${msg.error.message || JSON.stringify(msg.error)}`));
            } else {
              entry.resolve(msg.result || {});
            }
          }
        } else if (msg.method) {
          const handlers = this.handlers.get(msg.method);
          if (handlers) {
            for (const fn of [...handlers]) {
              try {
                fn(msg.params || {});
              } catch {
                // ignore handler errors
              }
            }
          }
        }
      });
    });
  }

  rejectAll(err) {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(err);
      this.pending.delete(id);
    }
  }

  on(event, handler) {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler);
    return () => {
      const s = this.handlers.get(event);
      if (s) {
        s.delete(handler);
        if (s.size === 0) {
          this.handlers.delete(event);
        }
      }
    };
  }

  async send(method, params) {
    const id = this.nextId++;
    const result = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command "${method}" timed out after ${this.timeoutMs}ms`));
      }, this.timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
    return result;
  }

  waitFor(event, timeoutMs) {
    return new Promise((resolve, reject) => {
      let settled = false;
      let off = () => {};
      const handler = (params) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        off();
        resolve(params);
      };
      off = this.on(event, handler);
      const timer = setTimeout(() => {
        off();
        reject(new Error(`Timeout waiting for CDP event ${event}`));
      }, timeoutMs || this.timeoutMs);
    });
  }

  close() {
    this.closed = true;
    this.rejectAll(new Error('CDP client closed'));
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }
  }
}

async function acquirePageWsUrl(port) {
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + DEVTOOLS_TIMEOUT_MS;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/json/list`);
      const list = await res.json();
      const page = Array.isArray(list) ? list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) : null;
      if (page && page.webSocketDebuggerUrl) {
        return page.webSocketDebuggerUrl;
      }
    } catch (err) {
      lastErr = err;
    }
    await sleep(100);
  }
  throw new Error(`Unable to acquire CDP page target on port ${port}: ${lastErr ? lastErr.message : 'timeout'}`);
}

async function evaluate(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', { returnByValue: true, expression });
  if (res.exceptionDetails) {
    const details = res.exceptionDetails;
    throw new Error(`Runtime.evaluate failed: ${details.exception?.description || details.text || 'unknown'}`);
  }
  const value = res.result ? res.result.value : undefined;
  if (value === undefined) {
    throw new Error('Runtime.evaluate returned undefined');
  }
  return value;
}

const DIR_EXPRESSION = `(() => ({ dirAttr: document.documentElement.getAttribute('dir'), computed: getComputedStyle(document.body).direction }))()`;

const PRINT_EXPRESSION = `(() => {
  const printEl = document.querySelector('#invoice-print');
  const navEl = document.querySelector('nav');
  const headerEl = document.querySelector('header');
  const footerEl = document.querySelector('footer');
  const formEl = document.querySelector('form');
  const listEl = document.querySelector('#invoice-list');
  const scrollWidth = document.documentElement.scrollWidth;
  const innerWidth = window.innerWidth;
  const info = (el) => (el ? { visibility: getComputedStyle(el).visibility, display: getComputedStyle(el).display } : null);
  return {
    print: printEl ? { visibility: getComputedStyle(printEl).visibility, display: getComputedStyle(printEl).display } : null,
    nav: navEl ? { visibility: getComputedStyle(navEl).visibility, display: getComputedStyle(navEl).display } : null,
    header: headerEl ? { visibility: getComputedStyle(headerEl).visibility, display: getComputedStyle(headerEl).display } : null,
    footer: footerEl ? { visibility: getComputedStyle(footerEl).visibility, display: getComputedStyle(footerEl).display } : null,
    form: formEl ? { visibility: getComputedStyle(formEl).visibility, display: getComputedStyle(formEl).display } : null,
    list: listEl ? { visibility: getComputedStyle(listEl).visibility, display: getComputedStyle(listEl).display } : null,
    scrollWidth: scrollWidth,
    innerWidth: innerWidth,
    overflow: scrollWidth > innerWidth + 1,
  };
})()`;

async function clickLanguageToggle(cdp) {
  const expression = `(() => {
    const btns = Array.from(document.querySelectorAll('nav button'));
    const btn = btns.find((b) => {
      const txt = (b.textContent || '').trim();
      return txt === 'EN' || txt === 'العربية';
    });
    if (!btn) { return { found: false }; }
    btn.click();
    return { found: true };
  })()`;
  const value = await evaluate(cdp, expression);
  if (!value || value.found !== true) {
    throw new Error('Language toggle button not found');
  }
}

function viewRootVisibleExpression(rootId) {
  return `((id) => {
    const el = document.getElementById(id);
    if (!el) { return { found: false }; }
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const visible = !el.hasAttribute('hidden') && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    return { found: true, id: id, hidden: el.hasAttribute('hidden'), display: style.display, visibility: style.visibility, width: rect.width, height: rect.height, visible: visible };
  })(${JSON.stringify(rootId)})`;
}

function dashboardVisibleExpression() {
  return `(() => {
    const mainEl = document.querySelector('main');
    if (!mainEl) { return { found: false }; }
    const viewDiv = mainEl.querySelector(':scope > div');
    if (!viewDiv) { return { found: false }; }
    const style = getComputedStyle(viewDiv);
    const rect = viewDiv.getBoundingClientRect();
    const visible = !viewDiv.hasAttribute('hidden') && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    return { found: true, hidden: viewDiv.hasAttribute('hidden'), display: style.display, visibility: style.visibility, width: rect.width, height: rect.height, visible: visible };
  })()`;
}

async function clickNav(cdp, navKey) {
  const selector = `[data-nav="${navKey}"]`;
  const expression = `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) { return { found: false }; } el.click(); return { found: true }; })()`;
  const value = await evaluate(cdp, expression);
  if (!value || value.found !== true) {
    throw new Error(`Nav button [data-nav="${navKey}"] not found`);
  }
}

async function main() {
  const { skipBuild, help } = parseArgs(process.argv.slice(2));
  if (help) {
    console.log('Usage: node scripts/qa-smoke.mjs [--skip-build]');
    return;
  }
  if (!skipBuild) {
    runBuild();
  }
  runSharedHarness();

  const results = [];
  const record = (name, ok, detail) => {
    results.push({ name, ok, detail });
  };

  let server = null;
  let browserProc = null;
  let tempUserDataDir = null;
  let cdp = null;

  try {
    server = await startStaticServer(DIST_DIR);
    tempUserDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hisab-qa-smoke-'));
    const launched = await launchBrowser(tempUserDataDir);
    browserProc = launched.child;
    const pageWsUrl = await acquirePageWsUrl(launched.wsEndpoint.port);
    cdp = new CdpClient(pageWsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: server.url });
    await cdp.waitFor('Page.loadEventFired', DEVTOOLS_TIMEOUT_MS);
    await sleep(400);

    // --- Deep check 1: print media visibility ---
    let printInfo = null;
    await cdp.send('Emulation.setEmulatedMedia', { media: 'print' });
    try {
      printInfo = await evaluate(cdp, PRINT_EXPRESSION);
    } finally {
      try {
        await cdp.send('Emulation.setEmulatedMedia', { media: 'screen' });
      } catch {
        // reset is best-effort
      }
    }
    const printOk = Boolean(printInfo && printInfo.print && printInfo.print.visibility === 'visible');
    const navOk = Boolean(printInfo && printInfo.nav && printInfo.nav.visibility === 'hidden');
    const headerOk = Boolean(printInfo && printInfo.header && printInfo.header.visibility === 'hidden');
    const overflowOk = Boolean(printInfo && !printInfo.overflow);
    record('print/preview-visible', printOk, `printEl=${JSON.stringify(printInfo && printInfo.print)}`);
    record('print/nav-hidden', navOk, `nav=${JSON.stringify(printInfo && printInfo.nav)}`);
    record('print/header-hidden', headerOk, `header=${JSON.stringify(printInfo && printInfo.header)}`);
    record('print/no-overflow', overflowOk, `scrollWidth=${printInfo ? printInfo.scrollWidth : 'n/a'} innerWidth=${printInfo ? printInfo.innerWidth : 'n/a'}`);

    // --- Deep check 2: bidi direction switch ---
    const dirState = await evaluate(cdp, DIR_EXPRESSION);
    const defaultRtlOk = dirState.dirAttr === 'rtl' && dirState.computed === 'rtl';
    record('bidi/default-rtl', defaultRtlOk, `dir=${dirState.dirAttr} computed=${dirState.computed}`);
    await clickLanguageToggle(cdp);
    await sleep(300);
    const switchState = await evaluate(cdp, DIR_EXPRESSION);
    const switchOk = switchState.dirAttr === 'ltr' && switchState.computed === 'ltr';
    record('bidi/switch-to-ltr', switchOk, `dir=${switchState.dirAttr} computed=${switchState.computed}`);
    await clickLanguageToggle(cdp);
    await sleep(300);
    const restoreState = await evaluate(cdp, DIR_EXPRESSION);
    const restoreOk = restoreState.dirAttr === 'rtl' && restoreState.computed === 'rtl';
    record('bidi/restore-rtl', restoreOk, `dir=${restoreState.dirAttr} computed=${restoreState.computed}`);

    // --- Deep check 3: view smoke via nav clicks ---
    const views = [
      { nav: 'invoices', rootId: 'invoice-form', name: 'view/invoices' },
      { nav: 'expenses', rootId: 'expense-panel', name: 'view/expenses' },
      { nav: 'data', rootId: 'import-export', name: 'view/data' },
    ];
    for (const view of views) {
      await clickNav(cdp, view.nav);
      await sleep(300);
      const info = await evaluate(cdp, viewRootVisibleExpression(view.rootId));
      record(view.name, Boolean(info && info.found && info.visible), `root=${view.rootId} found=${info ? info.found : false} visible=${info ? info.visible : false}`);
    }
    await clickNav(cdp, 'dashboard');
    await sleep(300);
    const dashInfo = await evaluate(cdp, dashboardVisibleExpression());
    record('view/dashboard', Boolean(dashInfo && dashInfo.found && dashInfo.visible), `found=${dashInfo ? dashInfo.found : false} visible=${dashInfo ? dashInfo.visible : false}`);

    const passed = results.filter((r) => r.ok).length;
    const failed = results.length - passed;
    for (const r of results) {
      if (r.ok) {
        console.log(`PASS ${r.name}`);
      } else {
        console.log(`FAIL ${r.name}: ${r.detail}`);
      }
    }
    console.log(`QA SMOKE: ${failed === 0 ? 'PASS' : 'FAIL'} (${passed}/${results.length})`);
    process.exitCode = failed === 0 ? 0 : 1;
  } finally {
    try {
      if (cdp) { cdp.close(); }
    } catch { }
    try {
      if (browserProc) { killBrowserProcess(browserProc); }
    } catch { }
    try {
      if (tempUserDataDir) { fs.rmSync(tempUserDataDir, { recursive: true, force: true }); }
    } catch { }
    try {
      if (server) { server.close(); }
    } catch { }
  }
}

process.on('unhandledRejection', (reason) => {
  console.error(`[qa-smoke] unhandledRejection: ${reason}`);
  process.exitCode = 1;
});
process.on('uncaughtException', (err) => {
  console.error(`[qa-smoke] uncaughtException: ${err && err.stack ? err.stack : err}`);
  process.exitCode = 1;
});

main()
  .then(() => {
    process.exit(process.exitCode ?? 0);
  })
  .catch((err) => {
    console.error(`[qa-smoke] ${err && err.message ? err.message : err}`);
    process.exitCode = 1;
    process.exit(1);
  });
