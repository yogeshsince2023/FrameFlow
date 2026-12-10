#!/usr/bin/env node
// Creates the folder layout for a company project and, optionally, one video inside it.
// Usage: node new_project.mjs <company-slug> [--video <video-slug>] [--root projects]
// Every video lives in its own folder: projects/<company>/videos/<NN-video-slug>/
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const company = args.find((a) => !a.startsWith('--') && a !== flag('--video') && a !== flag('--root'));
if (!company) { console.error('usage: new_project.mjs <company-slug> [--video <slug>] [--root projects]'); process.exit(1); }
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const root = path.resolve(flag('--root', 'projects'), slug(company));

const mk = (p) => fs.mkdirSync(path.join(root, p), { recursive: true });
const put = (p, text) => { const f = path.join(root, p); if (!fs.existsSync(f)) fs.writeFileSync(f, text); };

// shared by every video of this company
['brand/logos', 'brand/fonts', 'brand/site-capture', 'sources/docs', 'sources/references', 'assets/screens', 'assets/footage', 'videos'].forEach(mk);
put('brand/brand.json', JSON.stringify({ name: company, colors: { bg: '', surface: '', text: '', accent: '', accent2: '' }, fonts: { display: '', body: '', devanagari: 'Noto Sans Devanagari' }, tone: '', tagline: '', url: '' }, null, 2));
put('brand/facts.md', '# Verified facts\nOne line per claim: claim | source (URL, file + page) | ok to say on screen? (yes/no)\n\n');
put('README.md', `# ${company}\n\n- brand/      logos, colours, fonts, website capture, facts.md (shared by every video)\n- sources/    docs, PDFs and reference videos the user gave\n- assets/     product screenshots and footage\n- videos/     one folder per video: NN-name/ (brief, script, storyboard, audio, build, exports)\n`);

if (flag('--video')) {
  const n = String(fs.readdirSync(path.join(root, 'videos')).filter((d) => /^\d\d-/.test(d)).length + 1).padStart(2, '0');
  const v = `videos/${n}-${slug(flag('--video'))}`;
  ['audio', 'build', 'exports', 'review'].forEach((d) => mk(`${v}/${d}`));
  put(`${v}/brief.md`, `# Brief\n\n| Field | Value |\n|---|---|\n| Product / topic | |\n| Goal (what should the viewer do) | |\n| Audience | |\n| Platforms and ratios | 9:16 / 16:9 / 1:1 |\n| Language | English / Hindi / Hinglish / other |\n| Length | |\n| Tone and style | preset or reference video |\n| Voice | own recording / ElevenLabs / free neural / none |\n| Call to action | |\n| Must include | |\n| Must avoid | |\n`);
  put(`${v}/script.md`, '# Script\n');
  put(`${v}/storyboard.md`, '# Storyboard\n');
  console.log(`created ${path.relative(process.cwd(), path.join(root, v))}`);
}
console.log(`project: ${path.relative(process.cwd(), root)}`);
