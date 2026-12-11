// Practice page: this week's plan as a checklist, and the lesson examples, each of which can
// play its notes, its notes over a backing band, or the backing alone.

import { AudioEngine } from './audio.js?v=41';
import { holdToStep } from './hold-step.js?v=41';
import { parseChart, buildEvents, clickBeats } from './song.js?v=41';
import {
  WEEK, EXAMPLES, LESSONS, exampleById, tabNotes, asciiTab, dayMinutes, secondsPerQuarter, QUARTERS_PER_BEAT,
} from './practice.js?v=41';

const $ = (id) => document.getElementById(id);
const STORE = 'strumstudio.practice';
const TS = { num: 4, den: 4 };
const BACKING = [...'R.C.F.C.']; // boom-chuck
const engine = new AudioEngine();

const state = { day: 'mon', done: {}, tempos: {}, loop: true };

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE)) || {};
    if (s.week === WEEK.id) state.done = s.done || {};
    state.tempos = s.tempos || {};
    if (typeof s.loop === 'boolean') state.loop = s.loop;
    if (WEEK.days.some((d) => d.id === s.day)) state.day = s.day;
  } catch (e) { /* first visit */ }
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ week: WEEK.id, day: state.day, done: state.done, tempos: state.tempos, loop: state.loop }));
  } catch (e) { /* storage unavailable */ }
}

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// ---------- the plan ----------

function exLinks(ids) {
  const p = el('p', 'plan-ex');
  ids.forEach((id, i) => {
    const ex = exampleById(id);
    if (!ex) return;
    if (i) p.append(' · ');
    const a = el('a', null, `♪ ${ex.title}`);
    a.href = `#ex-${id}`;
    p.append(a);
  });
  return p;
}

function renderPlan() {
  $('weekLabel').textContent = WEEK.label;
  const tabs = $('days');
  tabs.innerHTML = '';
  for (const d of WEEK.days) {
    const b = el('button', null, d.name);
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(d.id === state.day));
    b.addEventListener('click', () => { state.day = d.id; save(); renderPlan(); });
    tabs.appendChild(b);
  }
  const day = WEEK.days.find((d) => d.id === state.day);
  const doneCount = day.blocks.filter((_, i) => state.done[`${day.id}-${i}`]).length;
  $('dayInfo').textContent = `${day.focus}. ${dayMinutes(day)} minutes, ${doneCount} of ${day.blocks.length} done.`;

  const list = $('blocks');
  list.innerHTML = '';
  day.blocks.forEach((b, i) => {
    const key = `${day.id}-${i}`;
    const li = el('li', 'plan-block');
    const label = el('label', 'plan-check');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !!state.done[key];
    box.addEventListener('change', () => {
      if (box.checked) state.done[key] = true; else delete state.done[key];
      save();
      renderPlan();
    });
    const head = el('span', 'plan-title');
    head.append(el('b', null, b.title), el('span', 'plan-min', ` ${b.min} min`));
    label.append(box, head);
    li.append(label, el('p', 'plan-text', b.text));
    if (b.ex) li.append(exLinks(b.ex));
    if (box.checked) li.classList.add('done');
    list.appendChild(li);
  });

  const extra = $('extra');
  extra.innerHTML = '';
  for (const x of WEEK.extra) {
    const li = el('li', null, x.text);
    if (x.ex) li.append(exLinks(x.ex));
    extra.appendChild(li);
  }
}

// ---------- how-to sections ----------

function renderLessons() {
  const wrap = $('lessons');
  wrap.innerHTML = '';
  for (const l of LESSONS) {
    const sec = el('section', 'card');
    sec.setAttribute('aria-labelledby', `h-${l.id}`);
    const head = el('div', 'card-head');
    const h = el('h2', null, l.title);
    h.id = `h-${l.id}`;
    head.append(h);
    sec.append(head);
    for (const p of l.paras) sec.append(el('p', 'lesson-text', p));
    sec.append(exLinks(l.ex));
    wrap.append(sec);
  }
}

// ---------- playback ----------

const play = { id: null, mode: null, events: [], loopLen: 0, lead: 0, tempo: 80, t0: 0, scheduledTo: 0, timer: null };
const spb = () => secondsPerQuarter(play.tempo); // seconds per quarter note
const beatAt = (t) => (t - play.t0) / spb();
const timeOf = (beat) => play.t0 + beat * spb();

function eventsFor(ex, mode) {
  const { bars } = parseChart(ex.chart);
  const melody = ex.tab ? { notes: tabNotes(ex.tab, { capo: ex.capo || 0 }).notes } : null;
  const built = buildEvents({ bars, timeSig: TS, pattern: { cells: BACKING }, bassRuns: 'some', melody });
  let events = built.events;
  if (mode === 'notes') events = events.filter((e) => e.kind === 'melody');
  if (mode === 'backing') events = events.filter((e) => e.kind !== 'melody');
  return { events, loopLen: built.loopLen, barLen: built.barLen };
}

/** Sound events with beats counted from the start of playback, count-in included. */
function eventsInRange(b0, b1) {
  const out = [];
  // Count-in clicks fall on the tempo beats (half notes), two to the bar.
  if (b0 < play.lead) {
    for (const c of clickBeats(b0, Math.min(b1, play.lead), 4)) if (c.beat % QUARTERS_PER_BEAT === 0) out.push(c);
  }
  const from = Math.max(0, Math.floor((b0 - play.lead) / play.loopLen));
  const to = Math.floor((b1 - play.lead) / play.loopLen);
  for (let k = from; k <= to; k++) {
    if (k > 0 && !state.loop) break;
    const base = play.lead + k * play.loopLen;
    for (const e of play.events) {
      const b = base + e.beat;
      if (b >= b0 && b < b1) out.push({ ...e, beat: b });
    }
  }
  return out;
}

function scheduleEvent(ev) {
  const t = Math.max(engine.ctx.currentTime, timeOf(ev.beat));
  const sec = (ev.dur || 0.5) * spb();
  const vel = ev.vel || 0.7;
  switch (ev.kind) {
    case 'click': engine.click(t, ev.accent); break;
    case 'strum': engine.strum(ev.notes, t, { dir: ev.dir, vel, dur: sec, spread: ev.spread, strings: ev.strings, chord: ev.chord, ring: ev.ring }); break;
    case 'bass': engine.bass(ev.notes[0], t, { vel, dur: sec }); break;
    case 'chop': engine.chop(ev.notes, t, { vel }); break;
    case 'melody': engine.melody(ev.midi, t, sec * 0.97, vel, 'guitar'); break;
    default: break;
  }
}

function tick() {
  const now = beatAt(engine.ctx.currentTime);
  if (!state.loop && now > play.lead + play.loopLen + 0.5) { stop(); return; }
  const horizon = beatAt(engine.ctx.currentTime + 0.3);
  if (horizon <= play.scheduledTo) return;
  for (const ev of eventsInRange(play.scheduledTo, horizon)) scheduleEvent(ev);
  play.scheduledTo = horizon;
}

function stop() {
  clearInterval(play.timer);
  play.timer = null;
  engine.stopAll();
  const was = play.id;
  play.id = null;
  play.mode = null;
  if (was) markPlaying(was, null);
}

function start(ex, mode) {
  if (play.id === ex.id && play.mode === mode) { stop(); return; }
  stop();
  const ctx = engine.ensure();
  engine.setVolume('melody', 0.9);
  engine.setVolume('click', 0.45);
  const built = eventsFor(ex, mode);
  Object.assign(play, {
    id: ex.id, mode, events: built.events, loopLen: built.loopLen,
    lead: mode === 'notes' ? 0 : 2 * built.barLen, // two bars of clicks (four beats) before the band comes in
    tempo: tempoOf(ex), t0: ctx.currentTime + 0.12, scheduledTo: 0,
  });
  markPlaying(ex.id, mode);
  tick();
  play.timer = setInterval(tick, 25);
}

function setTempo(ex, bpm) {
  const v = Math.max(40, Math.min(240, Math.round(bpm) || ex.tempo));
  state.tempos[ex.id] = v;
  save();
  const input = document.querySelector(`#ex-${ex.id} input[type="number"]`);
  if (input) input.value = v;
  if (play.id === ex.id && engine.ctx) {
    // Keep the beat we are on, so the change does not jump.
    const now = engine.ctx.currentTime;
    const beat = beatAt(now);
    play.tempo = v;
    play.t0 = now - beat * spb();
  }
}
const tempoOf = (ex) => state.tempos[ex.id] || ex.tempo;

const MODES = [['notes', 'Play notes'], ['both', 'Notes + backing'], ['backing', 'Backing only']];

function markPlaying(id, mode) {
  const card = document.getElementById(`ex-${id}`);
  if (!card) return;
  for (const b of card.querySelectorAll('button[data-mode]')) {
    const on = b.dataset.mode === mode;
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Stop' : b.dataset.label;
  }
}

// ---------- the examples ----------

function renderExamples() {
  const wrap = $('examples');
  wrap.innerHTML = '';
  for (const ex of EXAMPLES) {
    const card = el('article', 'ex-card');
    card.id = `ex-${ex.id}`;
    card.append(el('h3', 'sub', ex.title));
    const meta = [ex.capo ? `Capo ${ex.capo}` : null, `Starts at tempo ${ex.tempo}`, ex.tab ? null : 'Backing only'].filter(Boolean).join(' · ');
    card.append(el('p', 'hint', `${ex.note} ${meta}.`));
    if (ex.tab && !ex.hideTab) {
      const pre = el('pre', 'tab', asciiTab(ex.tab));
      pre.setAttribute('aria-label', `Tab for ${ex.title}`);
      card.append(pre);
    }
    const chords = el('p', 'ex-chart');
    chords.append(el('b', null, 'Backing: '), ex.chart.replace(/\n/g, ' '));
    card.append(chords);

    const row = el('div', 'row ex-controls');
    for (const [mode, text] of MODES) {
      if (!ex.tab && mode !== 'backing') continue;
      const b = el('button', mode === 'both' || (!ex.tab && mode === 'backing') ? 'primary' : 'quiet', text);
      b.type = 'button';
      b.dataset.mode = mode;
      b.dataset.label = text;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => start(ex, mode));
      row.append(b);
    }
    const tempo = el('span', 'tempo-inputs ex-tempo');
    const down = el('button', 'tempo-step', '−');
    down.type = 'button';
    down.setAttribute('aria-label', `Slower: ${ex.title}`);
    const num = document.createElement('input');
    num.type = 'number';
    num.min = '40';
    num.max = '240';
    num.value = String(tempoOf(ex));
    num.setAttribute('aria-label', `Tempo for ${ex.title}, beats per minute`);
    const up = el('button', 'tempo-step', '+');
    up.type = 'button';
    up.setAttribute('aria-label', `Faster: ${ex.title}`);
    holdToStep(down, (n) => setTempo(ex, tempoOf(ex) - n));
    holdToStep(up, (n) => setTempo(ex, tempoOf(ex) + n));
    num.addEventListener('change', () => setTempo(ex, Number(num.value)));
    tempo.append(down, num, up, el('span', 'unit', ' bpm'));
    row.append(tempo);
    card.append(row);
    wrap.append(card);
  }
}

function init() {
  load();
  renderPlan();
  renderLessons();
  renderExamples();
  const loop = $('loop');
  loop.checked = state.loop;
  loop.addEventListener('change', () => { state.loop = loop.checked; save(); });
  $('stopAll').addEventListener('click', stop);
  $('resetWeek').addEventListener('click', () => { state.done = {}; save(); renderPlan(); });
  engine.preload();
}

init();
