// doubao_say.js TEXT OUT.wav VOICE [SPEED]  -- 豆包语音 (火山引擎) through the console's trial websocket, inside the logged-in
// agent Chrome (CDP :9222; a volcengine console tab must be open). Uses the account's free quota. tts.py engine "command".
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const fs = require('fs'), os = require('os'), cp = require('child_process');
(async () => {
  const [text, out, voice, speed] = process.argv.slice(2);
  const wsUrl = fs.readFileSync(os.homedir() + '/.config/agent-browser/doubao_trial_ws.txt', 'utf8').trim().replace(/text-to-speech\/[^/]+\//, `text-to-speech/${voice}/`);
  const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const p = b.contexts()[0].pages().find(x => x.url().includes('volcengine.com'));
  if (!p) { console.error('no volcengine tab open'); process.exit(2); }
  let r = null;
  for (let k = 0; k < 3 && !(r && r.audio.length); k++) {
    r = await p.evaluate(([url, text, speed]) => new Promise((res) => {
      const ws = new WebSocket(url); const parts = []; let err = '';
      const done = () => res({audio: parts, err});
      ws.onopen = () => ws.send(JSON.stringify({event: 'init', session_id: crypto.randomUUID(), model_id: 'doubao-seed-tts-3.0', language_code: "zh", output_format: {format: 'mp3', sample_rate: 24000}, voice_settings: {speed, volume: 1, pitch: 0}}));
      ws.onmessage = (m) => { const d = JSON.parse(m.data);
        if (d.event === 'ready') { ws.send(JSON.stringify({event: 'text', content: text})); ws.send(JSON.stringify({event: 'flush'})); }
        else if (d.audio) parts.push(d.audio);
        else if (d.event === 'final') { ws.send(JSON.stringify({event: 'close'})); ws.close(); done(); }
        else { err += JSON.stringify(d).slice(0, 300); if (d.event === 'error') { ws.close(); done(); } } };
      ws.onerror = () => { err += 'wserror'; done(); };
      setTimeout(done, 90000);
    }), [wsUrl, text, +(speed || 1)]);
  }
  await b.close();
  if (!r.audio.length) { console.error('doubao failed', r.err); process.exit(1); }
  fs.writeFileSync(out + '.mp3', Buffer.concat(r.audio.map(a => Buffer.from(a, 'base64'))));
  cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out + '.mp3', '-ar', '48000', '-ac', '1', out]); fs.unlinkSync(out + '.mp3');
})();
