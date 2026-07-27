/* ── Bass Basics — for Ellie ──────────────────────────────────────────── */
'use strict';

/* ═══════════════ Audio engine ═══════════════ */

let ac = null;
function audio() {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** A plucked-bass-ish tone: triangle body + a short filtered attack. */
function playNote(midi, dur = 1.1, vol = 0.5) {
  const ctx = audio();
  const t = ctx.currentTime;
  const f = midiToFreq(midi);

  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(vol, t + 0.012);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  out.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(4200, f * 14), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(200, f * 3), t + dur * 0.7);
  filter.Q.value = 1.2;
  filter.connect(out);

  [[1, 'triangle', 0.9], [2, 'sine', 0.28], [3, 'sine', 0.1]].forEach(([mult, type, amp]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f * mult, t);
    g.gain.value = amp;
    o.connect(g).connect(filter);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}

/* ═══════════════ Note maps ═══════════════ */

const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS  = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/* Listed high → low, which is how tab is written. */
const STRINGS = [
  { name: 'G', midi: 43, gauge: 3, desc: 'Thinnest, highest', short: 'thinnest', role: '4th string' },
  { name: 'D', midi: 38, gauge: 5, desc: 'Bright middle',     short: 'bright',   role: '3rd string' },
  { name: 'A', midi: 33, gauge: 7, desc: 'Warm middle',       short: 'warm',     role: '2nd string' },
  { name: 'E', midi: 28, gauge: 9, desc: 'Thickest, lowest',  short: 'thickest', role: '1st string' },
];

function noteName(midi, flats) {
  return (flats ? FLATS : SHARPS)[((midi % 12) + 12) % 12];
}
const isNatural = (midi) => !noteName(midi, false).includes('♯');

/* ═══════════════ 01 · Tab symbols ═══════════════ */

const SYMBOLS = [
  ['0',   'Open string',   'Play the string with no left-hand finger at all.'],
  ['h',   'Hammer-on',     '5h7 — pluck fret 5, then slam a finger onto 7 without plucking again.'],
  ['p',   'Pull-off',      '7p5 — from fret 7, flick the finger off to sound fret 5.'],
  ['/',   'Slide up',      '5/7 — pluck fret 5 and slide the finger up to 7, keeping pressure.'],
  ['\\',  'Slide down',    '7\\5 — same idea, moving back down the neck.'],
  ['x',   'Dead note',     'Mute the string with your left hand and pluck. A percussive click, no pitch.'],
  ['~',   'Vibrato',       'Wiggle the fretting finger to make the note shimmer.'],
  ['b',   'Bend',          '5b7 — push the string sideways until it sounds like fret 7. Rare on bass.'],
];

document.getElementById('symbolGrid').innerHTML = SYMBOLS.map(
  ([sym, name, desc]) => `<div class="symbol">
      <span class="sym">${sym}</span>
      <div class="sym-name">${name}</div>
      <div class="sym-desc">${desc}</div>
    </div>`
).join('');

/* ═══════════════ 02 · Strings ═══════════════ */

const stringList = document.getElementById('stringList');
stringList.innerHTML = STRINGS.map((s, i) => `
  <button class="string-row" data-i="${i}">
    <span class="string-note">${s.name}</span>
    <span class="string-viz"><i style="height:${s.gauge}px"></i></span>
    <span class="string-meta"><b>${s.desc}</b>${s.role} · ${midiToFreq(s.midi).toFixed(1)} Hz</span>
  </button>`).join('');

stringList.addEventListener('click', (e) => {
  const btn = e.target.closest('.string-row');
  if (!btn) return;
  const s = STRINGS[+btn.dataset.i];
  playNote(s.midi, 1.6, 0.55);
  btn.classList.remove('ringing');
  void btn.offsetWidth;
  btn.classList.add('ringing');
});

/* ═══════════════ 03 · Fretboard ═══════════════ */

const FRETS = 12;
const MARKERS = { 3: '•', 5: '•', 7: '•', 9: '•', 12: '••' };
const fretboardEl   = document.getElementById('fretboardEl');
const naturalsOnly  = document.getElementById('naturalsOnly');
const useFlats      = document.getElementById('useFlats');

function buildFretboard() {
  const flats = useFlats.checked;
  const dim = naturalsOnly.checked;
  let html = '';

  // fret numbers
  html += '<div class="fb-row"><span></span>';
  for (let f = 0; f <= FRETS; f++) {
    html += `<span class="fb-fretnum ${MARKERS[f] ? 'marked' : ''}">${f === 0 ? 'open' : f}</span>`;
  }
  html += '</div>';

  // strings
  for (const s of STRINGS) {
    html += `<div class="fb-row"><span class="fb-string-name">${s.name}<span class="fb-string-sub">${s.short}</span></span>`;
    for (let f = 0; f <= FRETS; f++) {
      const midi = s.midi + f;
      const nat = isNatural(midi);
      const cls = ['fb-cell'];
      if (f === 0) cls.push('open');
      if (!nat) cls.push('accidental');
      if (dim && !nat) cls.push('dimmed');
      html += `<button class="${cls.join(' ')}" data-midi="${midi}" title="${s.name} string, fret ${f}">${noteName(midi, flats)}</button>`;
    }
    html += '</div>';
  }

  // position markers
  html += '<div class="fb-row" style="margin-top:6px"><span></span>';
  for (let f = 0; f <= FRETS; f++) html += `<span class="fb-marker">${MARKERS[f] || ''}</span>`;
  html += '</div>';

  fretboardEl.innerHTML = html;
}
buildFretboard();

naturalsOnly.addEventListener('change', buildFretboard);
useFlats.addEventListener('change', buildFretboard);

fretboardEl.addEventListener('click', (e) => {
  const cell = e.target.closest('.fb-cell');
  if (!cell) return;
  playNote(+cell.dataset.midi, 1.3, 0.45);
  cell.classList.toggle('on');
  cell.classList.remove('hit');
  void cell.offsetWidth;
  cell.classList.add('hit');
});

document.getElementById('clearHl').addEventListener('click', () => {
  fretboardEl.querySelectorAll('.fb-cell.on').forEach((c) => c.classList.remove('on'));
});

/* ═══════════════ 04 · Fingers ═══════════════ */

const FINGERS = [
  [1, 'Index',  'the pointing finger'],
  [2, 'Middle', 'the tall one'],
  [3, 'Ring',   'the wedding-ring one 💍'],
  [4, 'Pinky',  'the weakest — train it the most'],
];

document.getElementById('handEl').innerHTML = FINGERS.map(
  ([n, name, note]) => `<div class="finger-row">
      <span class="finger-badge">${n}</span>
      <span><b>${name}</b> — <span>${note}</span></span>
    </div>`
).join('');

document.getElementById('opfEl').innerHTML = [1, 2, 3, 4].map(
  (n) => `<div><span class="of-finger">${n}</span><span class="of-fret">fret ${n}</span></div>`
).join('');

/* ═══════════════ 05 · Metronome ═══════════════ */

const bpmValue   = document.getElementById('bpmValue');
const bpmSlider  = document.getElementById('bpmSlider');
const tempoName  = document.getElementById('tempoName');
const beatsEl    = document.getElementById('beatsEl');
const playBtn    = document.getElementById('playBtn');
const tapBtn     = document.getElementById('tapBtn');
const tapHint    = document.getElementById('tapHint');
const meterEl    = document.getElementById('meterEl');
const subdivEl   = document.getElementById('subdivEl');
const accentTgl  = document.getElementById('accentToggle');
const volSlider  = document.getElementById('volSlider');

const miniBar    = document.getElementById('mini');
const miniBeats  = document.getElementById('miniBeats');
const miniValue  = document.getElementById('miniValue');

const MIN_BPM = 40, MAX_BPM = 240;
const TEMPO_NAMES = [
  [60,  'Largo — very slow'],
  [76,  'Adagio — slow and easy'],
  [108, 'Andante — walking pace'],
  [120, 'Moderato — moderate'],
  [168, 'Allegro — quick'],
  [200, 'Presto — fast'],
  [999, 'Prestissimo — hold on'],
];

let bpm = clampBpm(+(localStorage.getItem('bb-bpm') || 80));
let beatsPerBar = +(localStorage.getItem('bb-meter') || 4);
let subdiv = 1;
let playing = false;
let nextNoteTime = 0;
let step = 0;                 // index within the bar, counting subdivisions
let timerId = null;
const visualQueue = [];

const LOOKAHEAD = 25;         // ms between scheduler runs
const SCHEDULE_AHEAD = 0.12;  // seconds of audio scheduled in advance

function clampBpm(v) { return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(v || 80))); }

function setBpm(v, save = true) {
  bpm = clampBpm(v);
  bpmValue.textContent = bpm;
  miniValue.textContent = bpm;
  bpmSlider.value = bpm;
  tempoName.textContent = TEMPO_NAMES.find(([max]) => bpm < max)[1];
  if (save) localStorage.setItem('bb-bpm', bpm);
}

function renderBeats() {
  const html = Array.from({ length: beatsPerBar }, (_, i) =>
    `<span class="beat ${i === 0 ? 'accent-beat' : ''}" data-b="${i}"></span>`).join('');
  beatsEl.innerHTML = html;
  miniBeats.innerHTML = html;
}

function renderSegments() {
  meterEl.innerHTML = [2, 3, 4, 6].map(
    (n) => `<button data-meter="${n}" class="${n === beatsPerBar ? 'sel' : ''}">${n}</button>`).join('');
  subdivEl.innerHTML = [[1, '♩'], [2, '♫'], [3, '3'], [4, '♬']].map(
    ([n, g]) => `<button data-subdiv="${n}" class="${n === subdiv ? 'sel' : ''}">${g}</button>`).join('');
}

function click(time, kind) {
  const ctx = audio();
  const vol = (+volSlider.value / 100) * (kind === 'sub' ? 0.32 : kind === 'accent' ? 1 : 0.7);
  if (vol <= 0) return;

  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square';
  o.frequency.value = kind === 'accent' ? 1760 : kind === 'beat' ? 1174 : 880;
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(vol * 0.35, time + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
  o.connect(g).connect(ctx.destination);
  o.start(time);
  o.stop(time + 0.07);
}

function scheduler() {
  const ctx = audio();
  while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD) {
    const isMain = step % subdiv === 0;
    const beat = step / subdiv;
    const kind = !isMain ? 'sub' : (beat === 0 && accentTgl.checked) ? 'accent' : 'beat';
    click(nextNoteTime, kind);
    if (isMain) visualQueue.push({ beat, time: nextNoteTime });

    nextNoteTime += 60 / bpm / subdiv;
    step = (step + 1) % (beatsPerBar * subdiv);
  }
}

const beatHosts = [beatsEl, miniBeats];
const clearPulses = () =>
  beatHosts.forEach((h) => h.querySelectorAll('.pulse').forEach((d) => d.classList.remove('pulse')));

function drawLoop() {
  const ctx = ac;
  if (ctx) {
    while (visualQueue.length && visualQueue[0].time <= ctx.currentTime) {
      const { beat } = visualQueue.shift();
      clearPulses();
      const hold = Math.min(140, 60000 / bpm * 0.5);
      beatHosts.forEach((host) => {
        const dot = host.querySelector(`[data-b="${beat}"]`);
        if (!dot) return;
        dot.classList.add('pulse');
        setTimeout(() => dot.classList.remove('pulse'), hold);
      });
    }
  }
  requestAnimationFrame(drawLoop);
}
requestAnimationFrame(drawLoop);

function start() {
  const ctx = audio();
  playing = true;
  step = 0;
  visualQueue.length = 0;
  nextNoteTime = ctx.currentTime + 0.06;
  timerId = setInterval(scheduler, LOOKAHEAD);
  playBtn.textContent = 'Stop';
  playBtn.classList.add('playing');
  updateMini();
}

function stop() {
  playing = false;
  clearInterval(timerId);
  timerId = null;
  visualQueue.length = 0;
  clearPulses();
  playBtn.textContent = 'Start';
  playBtn.classList.remove('playing');
  updateMini();
}

const toggle = () => (playing ? stop() : start());

playBtn.addEventListener('click', toggle);

/* ── Mini bar: shows only while playing AND the full metronome is off-screen ── */
let metronomeVisible = true;

function updateMini() {
  const show = playing && !metronomeVisible;
  miniBar.classList.toggle('show', show);
  miniBar.setAttribute('aria-hidden', String(!show));
  document.documentElement.classList.toggle('has-mini', show);
}

/* The top margin means "once the card has slid up under the nav, it no longer counts
   as visible" — so the bar takes over before the real controls are out of reach. */
new IntersectionObserver(([entry]) => {
  metronomeVisible = entry.isIntersecting;
  updateMini();
}, { rootMargin: '-140px 0px 0px 0px', threshold: 0 })
  .observe(document.querySelector('.metronome'));

document.getElementById('miniPlay').addEventListener('click', toggle);
document.getElementById('miniUp').addEventListener('click', () => setBpm(bpm + 1));
document.getElementById('miniDown').addEventListener('click', () => setBpm(bpm - 1));
document.getElementById('miniJump').addEventListener('click', () => {
  document.getElementById('metronome').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

bpmSlider.addEventListener('input', () => setBpm(+bpmSlider.value));
document.getElementById('bpmUp').addEventListener('click', () => setBpm(bpm + 1));
document.getElementById('bpmDown').addEventListener('click', () => setBpm(bpm - 1));

meterEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-meter]');
  if (!b) return;
  beatsPerBar = +b.dataset.meter;
  localStorage.setItem('bb-meter', beatsPerBar);
  step = 0;
  renderBeats();
  renderSegments();
});

subdivEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-subdiv]');
  if (!b) return;
  subdiv = +b.dataset.subdiv;
  step = 0;
  renderSegments();
});

/* ── Tap tempo ── */
let taps = [];
function tap() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2500) taps = [];
  taps.push(now);
  if (taps.length > 6) taps.shift();

  if (taps.length >= 2) {
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    setBpm(60000 / avg);
    tapHint.textContent = `${taps.length} taps`;
  } else {
    tapHint.textContent = 'keep tapping…';
  }
  tapBtn.style.borderColor = 'var(--accent)';
  setTimeout(() => (tapBtn.style.borderColor = ''), 120);
}
tapBtn.addEventListener('click', tap);

/* ── Keyboard ── */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (e.code === 'Space')      { e.preventDefault(); toggle(); }
  else if (e.key.toLowerCase() === 't') { e.preventDefault(); tap(); }
  else if (e.key === 'ArrowUp')   { e.preventDefault(); setBpm(bpm + 1); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); setBpm(bpm - 1); }
});

setBpm(bpm, false);
renderBeats();
renderSegments();

/* ═══════════════ 06 · Exercises ═══════════════ */

/**
 * Render a tab block from a list of steps.
 * step = { s: 'E'|'A'|'D'|'G', f: fret, fin: left-hand finger }
 * Plucking alternates i / m automatically.
 */
function renderTab(steps, opts = {}) {
  const showFingers = opts.fingers !== false;
  const showPluck = opts.pluck !== false;

  const cells = steps.map((st, i) => {
    const txt = String(st.f);
    const w = txt.length + 2;
    return {
      s: st.s,
      w,
      note: '-' + txt + '-',
      dash: '-'.repeat(w),
      fin: String(st.fin).padStart(Math.ceil((w + 1) / 2)).padEnd(w),
      pluck: (i % 2 === 0 ? 'i' : 'm').padStart(Math.ceil((w + 1) / 2)).padEnd(w),
    };
  });

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let out = '';

  for (const str of STRINGS) {
    out += `<span class="s-name">${str.name}|</span>`;
    for (const c of cells) {
      out += c.s === str.name
        ? `<span class="dash">-</span><span class="fret">${esc(c.note.slice(1, -1))}</span><span class="dash">-</span>`
        : `<span class="dash">${c.dash}</span>`;
    }
    out += `<span class="dash">|</span>\n`;
  }

  if (showFingers) {
    out += `\n<span class="row-label">L|</span>`;
    for (const c of cells) out += `<span class="finger">${c.fin}</span>`;
    out += '\n';
  }
  if (showPluck) {
    out += `<span class="row-label">R|</span>`;
    for (const c of cells) out += `<span class="pluck-mark">${c.pluck}</span>`;
    out += '\n';
  }
  return `<pre class="tab-render">${out}</pre>`;
}

const seq = (s, frets, fingers) => frets.map((f, i) => ({ s, f, fin: fingers[i] }));
const ORDER_UP = ['E', 'A', 'D', 'G'];
const ORDER_DOWN = ['G', 'D', 'A', 'E'];

const EXERCISES = [
  {
    tag: 'Warm-up',
    title: '1 · The chromatic climb',
    goal: 'The classic first exercise. One finger per fret, up all four strings. Sixteen notes, no shortcuts.',
    steps: ORDER_UP.flatMap((s) => seq(s, [1, 2, 3, 4], [1, 2, 3, 4])),
    tempo: 55,
    tips: [
      'Keep each finger pressed down as you add the next one — by fret 4 all four fingers are on the string.',
      'Listen for buzzing. Buzz means you are pressing too far from the fret wire, not too softly.',
      'Right hand strictly i m i m, never two plucks with the same finger.',
    ],
  },
  {
    tag: 'Warm-up',
    title: '2 · The chromatic descent',
    goal: 'The same idea in reverse, starting from the pinky. Harder than it looks — the pinky leading is a weak spot for everyone.',
    steps: ORDER_DOWN.flatMap((s) => seq(s, [4, 3, 2, 1], [4, 3, 2, 1])),
    tempo: 50,
    tips: [
      'Place all four fingers down before you start each string, then lift them one at a time.',
      'The note under the lifted finger must still ring cleanly — no accidental muting.',
    ],
  },
  {
    tag: 'Independence',
    title: '3 · The spider',
    goal: 'Fingers out of order (1‑3‑2‑4) so no two neighbours ever move together. This is the exercise that builds real independence.',
    steps: ORDER_UP.flatMap((s) => seq(s, [1, 3, 2, 4], [1, 3, 2, 4])),
    tempo: 50,
    tips: [
      'Fingers 3 and 4 share a tendon — this drill is exactly what teaches them to separate.',
      'If it falls apart, halve the tempo. There is no prize for rushing this one.',
      'Once comfortable, try the other permutations: 1‑4‑2‑3, 2‑4‑1‑3, 4‑2‑3‑1.',
    ],
  },
  {
    tag: 'Right hand',
    title: '4 · String crossing',
    goal: 'Jumping between E and D trains the plucking hand to find strings without looking, and keeps the alternation honest.',
    steps: [1, 2, 3, 4].flatMap((f, i) => [
      { s: 'E', f, fin: i + 1 },
      { s: 'D', f, fin: i + 1 },
    ]),
    tempo: 55,
    tips: [
      'Anchor your thumb on the pickup and let the fingers do the travelling.',
      'Rest the plucking finger on the next string after each note — that is a “rest stroke”, and it gives a fat tone.',
      'Mute the string you just left with the side of your thumb or a spare left-hand finger.',
    ],
  },
  {
    tag: 'Both hands',
    title: '5 · One finger, four strings',
    goal: 'Each finger takes a turn crossing all four strings. Great for evening out tone between fingers.',
    steps: [1, 2, 3, 4].flatMap((fin) => ORDER_UP.map((s) => ({ s, f: fin, fin }))),
    tempo: 60,
    tips: [
      'Every note should sound the same volume. If the pinky notes are quieter, slow down until they are not.',
      'Try it in reverse too: G to E on the way back.',
    ],
  },
  {
    tag: 'Shifting',
    title: '6 · Walking up the neck',
    goal: 'The same 1‑2‑3‑4 shape, moved up the E string. Teaches your hand to relocate accurately without staring at it.',
    steps: [1, 3, 5, 7].flatMap((start) => seq('E', [start, start + 1, start + 2, start + 3], [1, 2, 3, 4])),
    tempo: 55,
    tips: [
      'Release the thumb pressure during the shift, then re-plant it. Never drag a clamped hand up the neck.',
      'Look at the position dots (3, 5, 7, 9, 12) to land accurately — then try it with your eyes closed.',
      'The frets get closer together as you climb, so the stretch gets easier, not harder.',
    ],
  },
];

document.getElementById('exerciseList').innerHTML = EXERCISES.map((ex) => `
  <div class="card exercise">
    <div class="ex-head">
      <h3>${ex.title}</h3>
      <span class="ex-tag">${ex.tag}</span>
    </div>
    <p class="ex-goal">${ex.goal}</p>
    ${renderTab(ex.steps)}
    <ul class="ex-tips">${ex.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
    <div class="ex-tempo">
      Start around <b>${ex.tempo} BPM</b>
      <button class="set-bpm" data-bpm="${ex.tempo}">play it</button>
    </div>
  </div>`).join('') + `
  <p class="note" style="text-align:center;margin-top:24px">
    <b>L</b> = left-hand finger &nbsp;·&nbsp; <b>R</b> = plucking finger (i = index, m = middle)
  </p>`;

/* Set the tempo and start playing right here — no scrolling away from the tab.
   The sticky mini bar slides in and takes over as the control. */
document.getElementById('exerciseList').addEventListener('click', (e) => {
  const b = e.target.closest('.set-bpm');
  if (!b) return;
  setBpm(+b.dataset.bpm);
  if (!playing) start();
});

/* ═══════════════ Nav highlight ═══════════════ */

const links = [...document.querySelectorAll('.nav a')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href')));

const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const i = sections.indexOf(entry.target);
    links.forEach((a, j) => a.classList.toggle('active', i === j));
  });
}, { rootMargin: '-70px 0px -65% 0px', threshold: 0 });

sections.forEach((s) => s && spy.observe(s));
