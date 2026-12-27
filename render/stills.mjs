// Render check frames (one bundle, many stills) and a contact sheet.
//   node stills.mjs <episode-id> <out-dir> <t1,t2,...|every:SECONDS> [scale]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const [id, outDir, times, scaleArg] = process.argv.slice(2);
const scale = Number(scaleArg ?? 0.5);
const here = path.dirname(new URL(import.meta.url).pathname);
const pub = path.join(here, '..', 'episodes', id, 'public');
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(here, 'src/index.ts'), publicDir: pub});
const browser = await openBrowser('chrome');
const comp = await selectComposition({serveUrl, id, puppeteerInstance: browser});
const dur = comp.durationInFrames / comp.fps;
let ts = times.startsWith('every:') ? Array.from({length: Math.floor(dur / Number(times.slice(6)))}, (_, i) => (i + 0.5) * Number(times.slice(6))) : times.split(',').map(Number);
for (const t of ts) {
	const frame = Math.min(comp.durationInFrames - 1, Math.round(t * comp.fps));
	const out = path.join(outDir, `t${String(t.toFixed(1)).padStart(6, '0')}.jpg`);
	await renderStill({composition: comp, serveUrl, output: out, frame, scale, imageFormat: 'jpeg', jpegQuality: 85, puppeteerInstance: browser});
	console.log(out);
}
await browser.close({silent: true});
