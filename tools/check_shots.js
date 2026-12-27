// check_shots.js PLAN.cjs  -- gate: a picture is shown once per episode and stays between MIN and MAX seconds
// (a picture repeated 3-4 times or held 10+ s looks stuck). Exit 1 when broken.
const {spec} = require(require('path').resolve(process.argv[2])); const MAX = +(process.env.MAX_SHOT || 7);
const MIN = +(process.env.MIN_SHOT || 3.5);   // a picture stays at least 3.5 s (2.3 s felt too short)
const runs = {}; // picture -> merged continuous runs (sub-shots of one picture count as one stay)
for (const i of [...spec.illus].sort((a, b) => a.t0 - b.t0)) {
	const k = i.src.split('/').pop().replace(/\.\w+$/, ''); const a = (runs[k] = runs[k] || []); const last = a[a.length - 1];
	if (last && i.t0 <= last[1] + 0.6) last[1] = Math.max(last[1], i.t1); else a.push([i.t0, i.t1]);
}
let bad = 0;
for (const [k, a] of Object.entries(runs)) {
	if (a.length > 1) { bad++; console.log(`REUSED ${k}: shown ${a.length} times at ${a.map(x => x[0].toFixed(0) + 's').join(', ')}`); }
	for (const [t0, t1] of a) if (t1 - t0 < MIN - 0.05) { bad++; console.log(`TOO SHORT ${k}: ${(t1 - t0).toFixed(1)}s from ${t0.toFixed(1)}s`); }
	for (const [t0, t1] of a) if (t1 - t0 > MAX) { bad++; console.log(`TOO LONG ${k}: ${(t1 - t0).toFixed(1)}s from ${t0.toFixed(1)}s`); }
}
console.log(`${Object.keys(runs).length} pictures, ${bad} problem(s)`); process.exit(bad ? 1 : 0);
