import {$,TAU,clamp,press} from './kit.js';
export const song={started:false};let burst=()=>{},readyMusic=()=>{},fetchSong=()=>{},rustle=()=>{};
{ const btn = $('#music'), Ctx = window.AudioContext || window.webkitAudioContext, FULL = .28, SKY = .42, SILK = .2, LEAD = 1.1; let ctx, gain, sky, cloth, shots, clip, begun = false, wanted = true, asked = false, off = 0, last = 0; btn.hidden = !Ctx; // LEAD: the recording is silent until here
  // the song comes in eleven pieces, each beginning a second before the last one ends. only the next one is ever needed, and a lost piece is asked for until it comes
  const PIECES = 11, EACH = 18, bytes = [], nap_ = ms => new Promise(r => setTimeout(r, ms));
  const fetched = k => bytes[k] ||= (async () => { for (let n = 0; ; n++) { try { const r = await fetch(`audio/song-${k}.mp3`); if (r.ok) return await r.arrayBuffer(); } catch { } await nap_(Math.min(6000, 700 * 1.6 ** n)); } })();
  const piece = async k => { for (let n = 0; ; n++) { try { const b = (await fetched(k)).slice(0); return await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); } catch { delete bytes[k]; await nap_(Math.min(6000, 1000 * 1.6 ** n)); } } };
  readyMusic = () => { if (Ctx) { wake(); clip ||= piece(0); clip.then(() => { if (song.started && !begun && !asked && ctx.state === 'running') { quiet(); play(2.4, 1); } }); } return clip; };
  fetchSong = async () => { if (Ctx) for (let k = 1; k < PIECES; k++) await fetched(k); };
  const fade = (v, secs, soft = 1.6) => { const t = ctx.currentTime, a = gain.gain.value, up = v > a, c = new Float32Array(129); // slow at both ends, and gentlest near silence, where the ear is keenest
    for (let i = 0; i < 129; i++) { const x = (up ? i : 128 - i) / 128; c[i] = Math.min(a, v) + Math.abs(v - a) * (x * x * (3 - 2 * x)) ** soft; } gain.gain.cancelScheduledValues(t); gain.gain.setValueCurveAtTime(c, t + .01, secs); };
  const report = k => { // one distant firework: a soft thud, its roll across the water, then falling crackle
    const rate = 24000, len = rate * 2.4 | 0, buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0); let seed = 11 + k * 97, lo = 0, lo2 = 0, roll = 0, ph = 0, spark = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < len; i++) { const t = i / rate, n = rnd() * 2 - 1, cut = .05 + .2 * Math.exp(-t * 9); lo += (n - lo) * cut; lo2 += (lo - lo2) * cut; roll += (n - roll) * .035; ph += TAU * (52 + k * 5 + 85 * Math.exp(-t * 16)) / rate;
      if (t > .3 && t < 2 && rnd() < .0021 * (2.1 - t)) spark = .35 + rnd() * .65; spark *= .982;
      d[i] = Math.min(1, t / .006) * (Math.sin(ph) * .5 * Math.exp(-t * 7) + lo2 * 2.3 * Math.exp(-t * 6.5) + roll * 1.1 * Math.exp(-t * 2.3)) + n * spark * .15 * Math.exp(-(t - .3) * 1.1); d[i] *= Math.min(1, (2.4 - t) * 4); }
    return buf; };
  burst = (x, near) => { if (!wanted || !shots || ctx.state !== 'running' || near < .05 || ctx.currentTime - last < .5) return; const t = last = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner && ctx.createStereoPanner(); src.buffer = shots[Math.random() * shots.length | 0]; src.playbackRate.value = .85 + Math.random() * .35; g.gain.value = near * (.55 + Math.random() * .45);
    src.connect(g); if (p) { p.pan.value = clamp(x, -1, 1) * .7; g.connect(p).connect(sky); } else g.connect(sky); src.start(t + .12); };
  rustle = (secs = 1.5) => { if (!wanted || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime, sr = ctx.sampleRate, n = sr * secs | 0, buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0); let lo = 0, fold = 0, to = 1;
    for (let i = 0; i < n; i++) { if (i % (sr * .055 | 0) === 0) to = .35 + Math.random() * .65; fold += (to - fold) * .0011; const w = Math.random() * 2 - 1; lo += (w - lo) * .32; d[i] = (lo * .8 + w * .2) * fold * Math.sin(Math.PI * (i / n) ** .7) ** 1.6; } // the folds catch and slip as they are drawn
    const src = ctx.createBufferSource(), hi = ctx.createBiquadFilter(), top = ctx.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 650; top.type = 'lowpass'; top.frequency.setValueAtTime(1900, t); top.frequency.linearRampToValueAtTime(4200, t + secs * .5); top.frequency.linearRampToValueAtTime(1700, t + secs); src.buffer = buf; cloth.gain.cancelScheduledValues(t); cloth.gain.setValueAtTime(SILK, t); src.connect(hi).connect(top).connect(cloth); src.start(t); };
  // the same second is in both pieces, sample for sample, so one hands over to the next without a seam
  const sing = async () => { for (let round = 0; ; round++) { let base = 0, done = null;
    for (let k = 0; k < PIECES; k++) { const buf = k ? await piece(k) : await clip, now_ = ctx.currentTime, src = ctx.createBufferSource(), env = ctx.createGain(), g = env.gain, last_ = k === PIECES - 1; let at = base + k * EACH, from = 0, rise = .5, wait = .3;
      if (!k) { at = now_ + (round ? .9 : .03); base = at - LEAD; from = LEAD; rise = round ? 4 : .05; wait = 0; } else if (at < now_ + .02) { at = now_ + .05; base = at - k * EACH; rise = 1.6; wait = 0; } // a piece that came late picks the tune up where it was left
      src.buffer = buf; src.connect(env).connect(gain); g.setValueAtTime(0, at); g.setValueAtTime(0, at + wait); g.linearRampToValueAtTime(1, at + wait + rise);
      const end = at + buf.duration - from; if (last_) { g.setValueAtTime(1, end - 9); g.setTargetAtTime(0, end - 9, 1.8); } else { const x = base + (k + 1) * EACH; g.setValueAtTime(1, x + .3); g.linearRampToValueAtTime(0, x + .8); }
      const over = new Promise(r => { src.onended = r; }); src.start(at, from); if (done) await done; done = over; } // when the one before has ended, make the next ready: never more than two in hand
    await done; } };
  const begin = () => { begun = true; shots = [0, 1, 2, 3].map(report); sing(); };
  const show = v => { wanted = v; btn.setAttribute('aria-pressed', v); };
  const play = async (secs = 4, soft) => { show(true); clearTimeout(off); ctx.resume(); try { readyMusic(); await clip; if (!wanted) return; if (!begun) begin(); sky.gain.setTargetAtTime(SKY, ctx.currentTime, .6); fade(FULL, secs, soft); } catch { show(false); } };
  const hush = (secs = 4) => { fade(0, secs); cloth.gain.setTargetAtTime(0, ctx.currentTime, .15); sky.gain.setTargetAtTime(0, ctx.currentTime, secs / 5); clearTimeout(off); off = setTimeout(() => { ctx.suspend(); }, secs * 1000 + 150); };
  const wake = () => { if (!ctx) { ctx = new Ctx(); [gain, sky, cloth] = [0, 0, 0].map(() => { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); return g; }); ctx.addEventListener('statechange', revive); } };
  // a call, a lock screen or a battery saver can halt the sound: whenever it may, it takes itself up again
  const revive = () => { if (begun && wanted && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => { }); }; for (const n of ['pointerup', 'touchend', 'focus', 'pageshow']) addEventListener(n, revive, true);
  press(btn, () => { quiet(); wake(); asked = true; if (wanted && begun) { show(false); hush(); } else begun ? play() : play(2.4, 1); });
  const first = e => { if (btn.contains(e.target) || !song.started && !$('#start').contains(e.target) || navigator.userActivation && !navigator.userActivation.hasBeenActive) return; quiet(); wake(); play(2.4, 1); }, taps = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'], quiet = () => taps.forEach(n => removeEventListener(n, first, true)); if (Ctx) taps.forEach(n => addEventListener(n, first, true));
  document.addEventListener('visibilitychange', () => { if (begun && wanted) document.hidden ? hush(1.5) : play(4); }); }
Object.assign(song,{ready:readyMusic,rest:fetchSong,burst,rustle});
