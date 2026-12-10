#!/usr/bin/env node
// Fetch graphics (icons, CC stock images, Pexels video/photos, HyperFrames blocks) and viral hook ideas from the internet.
// Usage:
//   node fetch_assets.mjs hooks  [--topic "whatsapp crm"] [--out hooks] [--live] [--count 5] [--download]
//   node fetch_assets.mjs icons  --query "whatsapp,rocket,shield" --out build/assets [--limit 3]
//   node fetch_assets.mjs images --query "office team laptop" --out build/assets [--limit 4] [--source auto|openverse|wikimedia|pexels]
//   node fetch_assets.mjs video  --query "typing laptop modern office" --out build/assets [--limit 3]   (uses PEXELS_API_KEY)
//   node fetch_assets.mjs blocks --query "glitch transition" [--limit 8]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.noDeprecation = true; // shell:true is only used for Windows .cmd shims (hyperframes) with fixed/quoted args

const here = path.dirname(fileURLToPath(import.meta.url));
const skill = path.resolve(here, '..');
const [cmd, ...rest] = process.argv.slice(2);

const flag = (n, d = null) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const hasFlag = (n) => rest.includes(n);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'asset';
const UA = 'AI-Video-Edits-AssetFetcher/1.0 (+https://github.com/local/frameflow)';

// Ensure local tools (yt-dlp, hyperframes) are on PATH
function addLocalToolsPath() {
  let cur = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(cur, 'tools'))) {
      const bins = [
        path.join(cur, 'tools', 'ffmpeg', 'bin'),
        path.join(cur, 'tools', 'venv', process.platform === 'win32' ? 'Scripts' : 'bin'),
        path.join(cur, 'tools', 'hyperframes', 'node_modules', '.bin'),
      ];
      process.env.PATH = [...bins, process.env.PATH].join(path.delimiter);
      return cur;
    }
    const p = path.dirname(cur);
    if (p === cur) break;
    cur = p;
  }
  return process.cwd();
}
const root = addLocalToolsPath();

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function downloadFile(url, dest, headers = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return buf.length;
}

function recordManifest(outDir, entries) {
  const mf = path.join(outDir, 'assets-manifest.json');
  let cur = [];
  if (fs.existsSync(mf)) {
    try { cur = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch {}
  }
  const byFile = new Map(cur.map((x) => [x.file, x]));
  for (const e of entries) byFile.set(e.file, e);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(mf, JSON.stringify([...byFile.values()], null, 2));
  return mf;
}

if (cmd === 'hooks') {
  const topic = flag('--topic', 'saas product');
  const count = Number(flag('--count', 5));
  const outDir = flag('--out') ? path.resolve(flag('--out')) : null;
  const live = hasFlag('--live');
  const download = hasFlag('--download');

  const library = JSON.parse(fs.readFileSync(path.join(skill, 'assets/hooks.json'), 'utf8'));
  const words = topic.toLowerCase().split(/\s+/).filter(Boolean);
  const scored = library
    .map((h) => {
      const hay = `${h.id} ${h.category} ${h.bestFor.join(' ')} ${h.visual}`.toLowerCase();
      const score = words.reduce((n, w) => n + (hay.includes(w) ? 2 : 0), 0) + (h.id === 'chaos-to-logo-collapse' ? 1 : 0);
      return { ...h, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count);

  let liveRefs = [];
  if (live) {
    const ytConf = path.join(root, 'tools', 'yt-dlp.conf');
    const confArgs = fs.existsSync(ytConf) ? ['--config-locations', ytConf] : [];
    const q = `ytsearch${Math.min(count, 5)}:${topic} product promo reel hook`;
    const r = spawnSync('yt-dlp', [...confArgs, '--dump-json', '--flat-playlist', '--no-warnings', q], { encoding: 'utf8', timeout: 30000 });
    if (r.status === 0 && r.stdout) {
      liveRefs = r.stdout.trim().split(/\r?\n/).map((line) => {
        try {
          const j = JSON.parse(line);
          return { id: j.id, title: j.title, duration: j.duration, viewCount: j.view_count, channel: j.channel || j.uploader, url: j.url || `https://www.youtube.com/watch?v=${j.id}` };
        } catch { return null; }
      }).filter(Boolean);

      if (download && outDir && liveRefs.length) {
        const refDir = path.join(outDir, 'refs');
        fs.mkdirSync(refDir, { recursive: true });
        for (const ref of liveRefs.slice(0, 2)) {
          spawnSync('yt-dlp', [...confArgs, '--no-playlist', '-f', 'bv*[height<=720]+ba/b[height<=720]', '--merge-output-format', 'mp4', '-P', refDir, '-o', '%(id)s.%(ext)s', ref.url], { encoding: 'utf8', timeout: 90000 });
        }
      }
    } else {
      console.warn(`yt-dlp live hook search failed: ${(r.stderr || '').trim().slice(0, 200)}`);
    }
  }

  const result = { topic, patterns: scored, liveReferences: liveRefs };
  if (outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'hooks.json'), JSON.stringify(result, null, 2));
  }
  console.log(JSON.stringify(result, null, 2));

} else if (cmd === 'icons') {
  const queries = (flag('--query', '') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const outDir = path.resolve(flag('--out', 'assets'));
  const limit = Number(flag('--limit', 2));
  if (!queries.length) { console.error('--query "icon1,icon2" required'); process.exit(1); }

  const saved = [];
  for (const q of queries) {
    try {
      const data = await getJson(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=${limit}`);
      const icons = data.icons || [];
      for (const iconId of icons.slice(0, limit)) {
        const [prefix, name] = iconId.split(':');
        if (!prefix || !name) continue;
        const svgUrl = `https://api.iconify.design/${prefix}/${name}.svg`;
        const rel = path.join('icons', `${slug(q)}-${slug(prefix)}-${slug(name)}.svg`).replace(/\\/g, '/');
        await downloadFile(svgUrl, path.join(outDir, rel));
        const col = data.collections?.[prefix];
        saved.push({
          type: 'icon',
          query: q,
          id: iconId,
          file: rel,
          source: svgUrl,
          license: col?.license?.title || col?.license?.spdx || 'See Iconify collection license',
          author: col?.author?.name || prefix,
        });
      }
    } catch (err) {
      console.warn(`icon search "${q}" failed: ${err.message}`);
    }
  }
  const mf = recordManifest(outDir, saved);
  console.log(`saved ${saved.length} icon(s) -> ${path.join(outDir, 'icons')} (manifest: ${mf})`);

} else if (cmd === 'images') {
  const query = flag('--query');
  const outDir = path.resolve(flag('--out', 'assets'));
  const limit = Number(flag('--limit', 4));
  const source = flag('--source', 'auto');
  if (!query) { console.error('--query required'); process.exit(1); }

  const saved = [];
  const tryOpenverse = async () => {
    const data = await getJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&license_type=commercial,modification&page_size=${limit * 2}`);
    for (const item of (data.results || []).slice(0, limit)) {
      const ext = (path.extname(new URL(item.url).pathname) || '.jpg').split('?')[0] || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext.toLowerCase()) ? ext : '.jpg';
      const rel = path.join('stock', `${slug(query)}-${slug(item.id || String(saved.length))}${safeExt}`).replace(/\\/g, '/');
      try {
        await downloadFile(item.url, path.join(outDir, rel));
        saved.push({
          type: 'image',
          provider: 'openverse',
          query,
          file: rel,
          title: item.title || query,
          author: item.creator || 'Unknown',
          license: `${item.license || 'cc'} ${item.license_version || ''}`.trim(),
          source: item.foreign_landing_url || item.url,
          width: item.width,
          height: item.height,
        });
      } catch {}
    }
  };

  const tryWikimedia = async () => {
    const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=${limit * 2}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280&format=json`;
    const data = await getJson(api);
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      if (saved.length >= limit) break;
      const info = p.imageinfo?.[0];
      const dlUrl = info?.thumburl || info?.url;
      if (!dlUrl) continue;
      const lic = info?.extmetadata?.LicenseShortName?.value || 'Wikimedia Commons';
      if (/fair use|non-free|copyrighted/i.test(lic)) continue;
      const rel = path.join('stock', `${slug(query)}-wm-${p.pageid}.jpg`).replace(/\\/g, '/');
      try {
        await downloadFile(dlUrl, path.join(outDir, rel));
        saved.push({
          type: 'image',
          provider: 'wikimedia',
          query,
          file: rel,
          title: p.title?.replace(/^File:/, '') || query,
          author: (info?.extmetadata?.Artist?.value || 'Wikimedia contributor').replace(/<[^>]+>/g, '').trim().slice(0, 80),
          license: lic,
          source: info.descriptionurl || dlUrl,
          width: info.thumbwidth || info.width,
          height: info.thumbheight || info.height,
        });
      } catch {}
    }
  };

  const tryPexels = async () => {
    const key = process.env.PEXELS_API_KEY;
    if (!key) throw new Error('PEXELS_API_KEY is not set');
    const data = await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${limit}`, { Authorization: key });
    for (const p of data.photos || []) {
      const rel = path.join('stock', `${slug(query)}-pexels-${p.id}.jpg`).replace(/\\/g, '/');
      await downloadFile(p.src.large2x || p.src.large, path.join(outDir, rel));
      saved.push({
        type: 'image',
        provider: 'pexels',
        query,
        file: rel,
        title: p.alt || query,
        author: p.photographer,
        license: 'Pexels License (free commercial use)',
        source: p.url,
        width: p.width,
        height: p.height,
      });
    }
  };

  if (source === 'pexels') await tryPexels();
  else if (source === 'wikimedia') await tryWikimedia();
  else if (source === 'openverse') await tryOpenverse();
  else {
    try { await tryOpenverse(); } catch (e) { console.warn(`openverse skipped: ${e.message}`); }
    if (saved.length < limit) {
      try { await tryWikimedia(); } catch (e) { console.warn(`wikimedia skipped: ${e.message}`); }
    }
    if (saved.length < limit && process.env.PEXELS_API_KEY) {
      try { await tryPexels(); } catch (e) { console.warn(`pexels skipped: ${e.message}`); }
    }
  }

  const mf = recordManifest(outDir, saved);
  console.log(`saved ${saved.length} image(s) -> ${path.join(outDir, 'stock')} (manifest: ${mf})`);

} else if (cmd === 'video') {
  const query = flag('--query');
  const outDir = path.resolve(flag('--out', 'assets'));
  const limit = Number(flag('--limit', 3));
  const key = process.env.PEXELS_API_KEY;
  if (!query) { console.error('--query required'); process.exit(1); }
  if (!key) {
    console.error('PEXELS_API_KEY is not set. Use `images` (Openverse/Wikimedia, no key needed) or set PEXELS_API_KEY for stock MP4 B-roll.');
    process.exit(1);
  }
  const data = await getJson(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=${limit}`, { Authorization: key });
  const saved = [];
  for (const v of data.videos || []) {
    const f = v.video_files?.find((x) => x.quality === 'hd' && x.width <= 1920) || v.video_files?.[0];
    if (!f) continue;
    const rel = path.join('stock', `${slug(query)}-pexels-${v.id}.mp4`).replace(/\\/g, '/');
    await downloadFile(f.link, path.join(outDir, rel));
    saved.push({
      type: 'video',
      provider: 'pexels',
      query,
      file: rel,
      title: query,
      author: v.user?.name || 'Pexels contributor',
      license: 'Pexels License (free commercial use)',
      source: v.url,
      duration: v.duration,
      width: f.width,
      height: f.height,
    });
  }
  const mf = recordManifest(outDir, saved);
  console.log(`saved ${saved.length} clip(s) -> ${path.join(outDir, 'stock')} (manifest: ${mf})`);

} else if (cmd === 'blocks') {
  const query = flag('--query');
  if (!query) { console.error('--query required'); process.exit(1); }
  const qArg = (s) => (process.platform === 'win32' && /\s/.test(s) ? `"${s}"` : s);
  const r = spawnSync('hyperframes', ['catalog', '--query', qArg(query), '--json'], { encoding: 'utf8', shell: process.platform === 'win32', timeout: 20000 });
  if (r.status !== 0) {
    console.error((r.stderr || r.stdout || 'hyperframes catalog failed').slice(-400));
    process.exit(1);
  }
  console.log(r.stdout);

} else {
  console.log('commands: hooks | icons | images | video | blocks  (see file header for flags)');
}
