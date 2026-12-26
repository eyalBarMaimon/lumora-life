// Happy, catchy background music generated live with Web Audio (no audio files): drums, bass, plucked chords
// and a bell/marimba lead over I–V–vi–IV progressions. Starts after the first tap/key (browser autoplay rules).
const BPM = 128, STEP = 60 / BPM / 2;           // eighth notes
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// two progressions in C major / F major flavour (root midi notes) and their chord tones
const SONG = [
  { roots: [48, 43, 45, 41], chords: [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]] },   // C G Am F
  { roots: [41, 43, 48, 48], chords: [[57, 60, 65], [59, 62, 67], [60, 64, 67], [60, 64, 67]] },   // F G C C
];
// lead phrases (scale steps in C major pentatonic, -1 = rest), 8 eighths per bar
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88];
const PHRASES = [
  [2, -1, 3, 4, 3, -1, 2, 0], [1, -1, 1, 2, 3, 2, 1, -1], [0, -1, 2, 4, 5, 4, 2, -1], [3, 2, 0, -1, 1, -1, 2, -1],
  [4, -1, 4, 5, 4, 3, 2, -1], [2, 3, 4, -1, 3, -1, 1, 0], [5, -1, 4, 2, 3, -1, 2, 1], [0, -1, -1, 2, 1, -1, 0, -1],
];
const KICK = [1, 0, 1, 0, 1, 0, 1, 0], SNARE = [0, 0, 1, 0, 0, 0, 1, 0], HAT = [0, 1, 0, 1, 0, 1, 0, 1];   // dance beat: kick on every beat, open hats on the off-beats

let party = false;
// a party makes the song faster, with a full beat and an extra synth riff
export function partyMusic(v) { party = v; }
let ctx = null, master = null, noise = null, timer = null, nextT = 0, step = 0, on = true, vol = 0.5;

function setup() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  master = ctx.createGain(); master.gain.value = 0;
  master.connect(comp); comp.connect(ctx.destination);
  const len = ctx.sampleRate * 0.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  noise = buf;
}
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(type, freq, t, peak, dec, dest = master, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
  env(g, t, 0.006, peak, dec); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dec + 0.05);
}
function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); env(g, t, 0.004, 0.55, 0.18); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25); }
function hiss(t, freq, q, peak, dec, type = 'highpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; env(g, t, 0.002, peak, dec); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dec + 0.05); }

function schedule() {
  while (nextT < ctx.currentTime + 0.25) {
    const t = nextT, bar = Math.floor(step / 8), s8 = step % 8, part = SONG[Math.floor(bar / 8) % SONG.length], ci = bar % 4;
    const intro = !party && bar % 32 < 2;                         // a light two-bar breather every loop
    // drums
    if (!intro && KICK[s8]) kick(t);
    if (!intro && SNARE[s8]) { hiss(t, 1500, 0.6, 0.26, 0.1, 'bandpass'); hiss(t + 0.012, 2200, 0.8, 0.18, 0.08, 'bandpass'); }   // hand clap
    if (HAT[s8]) hiss(t, 7000, 0.5, 0.07, 0.07); else hiss(t, 9000, 0.5, 0.03, 0.02);
    // bass: root on the beat, octave bounce on the off-beat
    const r = part.roots[ci];
    if (s8 % 2 === 0) tone('triangle', NOTE(r), t, 0.32, 0.22); else if (s8 === 3 || s8 === 7) tone('triangle', NOTE(r + 12), t, 0.18, 0.12);
    // plucked chords on the off-beats (ukulele-ish strum)
    if (s8 % 2 === 1) part.chords[ci].forEach((n, k) => tone('square', NOTE(n), t + k * 0.012, 0.035, 0.16, master, (k - 1) * 6));
    // lead: marimba/bell melody, a new phrase every bar, resting on the intro bars
    const ph = PHRASES[(bar + Math.floor(bar / 8)) % PHRASES.length][s8];
    if (!intro && ph >= 0) { const f = NOTE(PENTA[ph]); tone('square', f, t, 0.05, 0.22); tone('sine', f, t, 0.13, 0.3); tone('sine', f * 2, t, 0.04, 0.12); }
    // bright arpeggio over the chord (sixteenth feel on the off-beats) keeps it bouncy and uplifting
    if (!intro && bar % 8 >= 4) { const n = part.chords[ci][s8 % 3] + 24; tone('triangle', NOTE(n), t + STEP / 2, 0.03, 0.1); }
    if (party) { if (s8 % 2) hiss(t, 6000, 0.5, 0.1, 0.09); const n = part.chords[ci][(step * 2) % 3] + 12; tone('sawtooth', NOTE(n), t, 0.028, 0.12); tone('sawtooth', NOTE(n + 12), t + STEP * 0.45, 0.02, 0.09); }
    // sparkle at the top of every 4 bars
    if (s8 === 0 && bar % 4 === 0 && !intro) [84, 88, 91].forEach((n, k) => tone('sine', NOTE(n), t + k * 0.06, 0.05, 0.4));
    nextT += party ? STEP * 0.92 : STEP; step++;
  }
}
function start() {
  if (!on) return;
  if (!ctx) setup();
  if (ctx.state === 'suspended') ctx.resume();
  if (!timer) { nextT = ctx.currentTime + 0.1; timer = setInterval(schedule, 60); }
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.linearRampToValueAtTime(ducked ? 0 : vol * 0.5, ctx.currentTime + 1.5);
}
function stop() {
  if (!ctx) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
  setTimeout(() => { if (!on && timer) { clearInterval(timer); timer = null; } }, 500);
}
export function initMusic(settings) {
  on = settings.music !== false; vol = settings.musicVol ?? 0.5;
  const kick0 = () => { start(); removeEventListener('pointerdown', kick0); removeEventListener('keydown', kick0); };
  addEventListener('pointerdown', kick0); addEventListener('keydown', kick0);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
}
export function setMusic(v) { on = v; if (v) start(); else stop(); }
export function setMusicVolume(v) { vol = v; if (ctx && on && !ducked) master.gain.linearRampToValueAtTime(vol * 0.5, ctx.currentTime + 0.2); }
export const musicOn = () => on;
// the background music steps aside while something else plays (a film)
let ducked = false;
export function duckMusic(v) { ducked = v; if (!ctx || !on) return; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(v ? 0 : vol * 0.5, ctx.currentTime + 0.8); }
