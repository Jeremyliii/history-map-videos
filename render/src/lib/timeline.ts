// Helpers for writing an episode timeline against the voice timings (timings.json from tools/tts.py).
import type {Sub} from './types';

export type Timings = {duration: number; lines: {id: string; text: string; start: number; end: number; chunks: {text: string; start: number; end: number}[]}[]};

export const timeline = (tim: Timings, lead = 0.6) => {
	const byId = Object.fromEntries(tim.lines.map((l) => [l.id, l]));
	const get = (id: string) => {
		const l = byId[id];
		if (!l) throw new Error(`no line ${id}`);
		return l;
	};
	// start / end of a line; S('L12', 1.5) = 1.5 s after L12 starts
	const S = (id: string, off = 0) => get(id).start + lead + off;
	const E = (id: string, off = 0) => get(id).end + lead + off;
	// start of the subtitle chunk containing `text` in line `id` (for syncing a visual to a word)
	const W = (id: string, text: string, off = 0) => {
		const l = get(id);
		let acc = 0;
		for (const c of l.chunks) {
			const i = c.text.indexOf(text);
			if (i >= 0) {
				const frac = i / Math.max(1, c.text.length);
				return c.start + (c.end - c.start) * frac + lead + off;
			}
			acc++;
		}
		throw new Error(`"${text}" not in ${id}`);
	};
	const subs: Sub[] = tim.lines.flatMap((l) => l.chunks.map((c) => ({start: c.start + lead, end: c.end + lead, text: c.text.replace(/[“”"]/g, '')})));
	return {S, E, W, subs, lead, total: tim.duration + lead};
};
