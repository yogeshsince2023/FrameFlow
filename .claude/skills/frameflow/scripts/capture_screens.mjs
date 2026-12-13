#!/usr/bin/env node
// Capture the REAL product screen: sharp screenshots, element shots and short screen recordings of a live site,
// a localhost app, or a logged-in app (the user signs in themselves in a visible window; no password is typed here).
//
//   node capture_screens.mjs <url> --out build/assets [--size 1920x1080] [--dpr 2] [--pages /,/features] [--full]
//        [--shots ".hero,#pricing"] [--scroll 10] [--hide ".cookie,.chat-widget"] [--blur ".email,.phone"] [--wait 1500]
//   node capture_screens.mjs <url> --out build/assets --steps steps.json [--headed] [--profile .browser-profile]
//
// steps.json: [{"goto":"/inbox"},{"wait":1000},{"click":"text=Assign"},{"type":["#q","hello"]},
//              {"scroll":600},{"shot":"inbox"},{"record":"start","name":"flow"},{"record":"stop"}]
// Login: add --headed --login. A browser window opens, the user signs in, presses Enter in the terminal,
//        the session is kept in --profile (default .browser-profile, git-ignored) for later runs.
// Output: <name>.png (and <name>.mp4 for recordings). Use --blur/--hide to remove personal data BEFORE shooting.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const has = (n) => args.includes(n);
const url = args.find((a) => /^https?:\/\//.test(a));
if (!url) { console.error('usage: capture_screens.mjs <url> --out <dir> [--size 1920x1080] [--steps steps.json] [--headed --login]'); process.exit(1); }

const out = path.resolve(flag('--out', 'captures'));
fs.mkdirSync(out, { recursive: true });
const [W, H] = (flag('--size', '1920x1080')).split('x').map(Number);
const dpr = Number(flag('--dpr', 2));
const wait = Number(flag('--wait', 1500));
const slug = (s) => (s || 'home').toLowerCase().replace(/^https?:\/\/[^/]+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home';

// find puppeteer-core (installed with HyperFrames) and a Chrome
function findPuppeteer() {
  let cur = process.env.PV_ROOT || process.cwd();
  for (let i = 0; i < 8; i++) {
    const p = path.join(cur, 'tools', 'hyperframes', 'node_modules', 'puppeteer-core');
    if (fs.existsSync(p)) return createRequire(p + path.sep)(p);
    const up = path.dirname(cur); if (up === cur) break; cur = up;
  }
  for (const m of ['puppeteer-core', 'puppeteer']) { try { return createRequire(import.meta.url)(m); } catch {} }
  const g = spawnSync('npm', ['root', '-g'], { encoding: 'utf8', shell: true }).stdout.trim();
  for (const m of ['puppeteer-core', 'puppeteer']) { try { return createRequire(path.join(g, 'x.js'))(m); } catch {} }
  console.error('puppeteer-core not found. Run setup (installs HyperFrames) or: npm i -g puppeteer-core'); process.exit(1);
}
function findChrome() {
  const env = process.env.CHROME_PATH; if (env && fs.existsSync(env)) return env;
  const c = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    path.join(os.homedir(), '.cache', 'hyperframes', 'chrome'),
  ];
  for (const p of c) { try { if (fs.statSync(p).isFile()) return p; } catch {} }
  const root = path.join(os.homedir(), '.cache', 'puppeteer'); // managed chromium
  const walk = (d, n = 0) => { try { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isFile() && /^chrome(\.exe)?$/.test(e.name)) return f; if (e.isDirectory() && n < 4) { const r = walk(f, n + 1); if (r) return r; } } } catch {} };
  return walk(root);
}

const pptr = findPuppeteer();
const exe = findChrome();
if (!exe) { console.error('No Chrome found. Install Google Chrome or set CHROME_PATH.'); process.exit(1); }
const headed = has('--headed');
const profile = path.resolve(flag('--profile', '.browser-profile'));
const browser = await pptr.launch({
  executablePath: exe, headless: !headed, defaultViewport: { width: W, height: H, deviceScaleFactor: dpr },
  userDataDir: has('--login') || flag('--profile') ? profile : undefined,
  args: ['--hide-scrollbars', '--disable-features=Translate', '--no-first-run', `--window-size=${W},${H + 120}`],
});
const page = (await browser.pages())[0] || await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: dpr });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const abs = (u) => (/^https?:/.test(u) ? u : new URL(u, url).href);

// remove cookie banners / personal data before any shot
async function clean() {
  const hide = (flag('--hide', '') + ',[id*=cookie i],[class*=cookie i],[class*=consent i],[id*=consent i]').replace(/^,/, '');
  const blur = flag('--blur', '');
  await page.addStyleTag({ content: `${hide}{display:none!important}${blur ? `${blur}{filter:blur(9px)!important}` : ''}*{caret-color:transparent!important}` }).catch(() => {});
  await page.evaluate(() => { const b = document.querySelector('button[class*=accept i],[id*=accept i]'); b && b.click(); }).catch(() => {});
}
async function settle() { await page.waitForNetworkIdle({ idleTime: 600, timeout: 15000 }).catch(() => {}); await sleep(wait); await clean(); }
async function shot(name, opts = {}) { const f = path.join(out, `${name}.png`); await page.screenshot({ path: f, ...opts }); console.log('shot', f); }

let rec = null;
async function recStart(name) {
  const f = path.join(out, `${name}.mp4`);
  try { rec = { f, r: await page.screencast({ path: f, speed: 1 }) }; console.log('recording', f); } catch (e) { console.error('screencast unavailable (needs ffmpeg on PATH):', e.message); }
}
async function recStop() { if (rec) { await rec.r.stop(); console.log('saved', rec.f); rec = null; } }

if (has('--login')) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  console.log('Sign in in the opened window yourself. Press Enter here when the app is on the screen you want.');
  await new Promise((r) => readline.createInterface({ input: process.stdin }).once('line', r));
}

const stepsFile = flag('--steps');
if (stepsFile) {
  const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
  if (!has('--login')) { await page.goto(url, { waitUntil: 'domcontentloaded' }); await settle(); }
  for (const s of steps) {
    try {
      if (s.goto) { await page.goto(abs(s.goto), { waitUntil: 'domcontentloaded' }); await settle(); }
      else if (s.wait) await sleep(s.wait);
      else if (s.click) { const sel = s.click.startsWith('text=') ? `::-p-text(${s.click.slice(5)})` : s.click; await (await page.waitForSelector(sel, { timeout: 8000 })).click(); await sleep(500); }
      else if (s.type) { await page.type(s.type[0], s.type[1], { delay: 40 }); }
      else if (s.scroll != null) { await page.evaluate((y) => window.scrollBy({ top: y, behavior: 'smooth' }), s.scroll); await sleep(900); }
      else if (s.shot) await shot(s.shot, s.selector ? undefined : {});
      else if (s.record === 'start') await recStart(s.name || 'recording');
      else if (s.record === 'stop') await recStop();
    } catch (e) { console.error('step failed', JSON.stringify(s), e.message); }
  }
  await recStop();
} else {
  const pages = (flag('--pages', '/')).split(',');
  for (const p of pages) {
    await page.goto(abs(p), { waitUntil: 'domcontentloaded' }); await settle();
    const name = slug(p);
    if (has('--brand')) {
      const brand = await page.evaluate(() => {
        const style = selector => getComputedStyle(document.querySelector(selector) || document.body);
        const body = style('body'), button = style('main button, header button, [role=button], button');
        const logo = document.querySelector('header img, img[alt*=logo i]');
        return {
          title: document.title, font: body.fontFamily, heading: style('h1').fontFamily,
          colors: [body.backgroundColor, body.color, button.backgroundColor],
          logo: logo?.currentSrc?.split(/[?#]/)[0]?.slice(0,512)
        };
      });
      fs.writeFileSync(path.join(out, name+'-brand.json'), JSON.stringify(brand,null,2));
    }
    await shot(name, { fullPage: has('--full') });
    for (const [i, sel] of (flag('--shots', '') ? flag('--shots').split(',') : []).entries()) {
      const el = await page.$(sel); if (el) { await el.screenshot({ path: path.join(out, `${name}-el${i + 1}.png`) }); console.log('shot', `${name}-el${i + 1}.png`, sel); }
    }
    const sc = Number(flag('--scroll', 0));
    if (sc > 0) { // smooth scroll recording of the page
      const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (let y = 0; y <= total; y += H * 0.6) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(250); } // wake lazy-loaded images
      await settle(); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(400); await recStart(`${name}-scroll`);
      const t0 = Date.now(); const dur = sc * 1000;
      while (Date.now() - t0 < dur) { const k = (Date.now() - t0) / dur; const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; await page.evaluate((y) => window.scrollTo(0, y), total * e); await sleep(33); }
      await recStop();
    }
  }
}
await browser.close();
