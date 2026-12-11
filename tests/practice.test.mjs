import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAMPLES, WEEK, LESSONS, exampleById, tabNotes, parseTabBars, asciiTab, dayMinutes, secondsPerQuarter,
} from '../src/practice.js';
import { parseChart, buildEvents, barLength } from '../src/song.js';

const TS = { num: 4, den: 4 };

test('tab tokens become notes at the right pitch and time', () => {
  const { notes, beats } = tabNotes('3:0/1 2:1 | 6:3+5:2+4:0/2 r/1', { capo: 2 });
  assert.equal(beats, 4.5);
  assert.deepEqual(notes.slice(0, 2).map((n) => [n.start, n.dur, n.midi]), [[0, 1, 57], [1, 0.5, 62]]);
  // A three-note chord is rolled in the order written.
  const roll = notes.slice(2);
  assert.deepEqual(roll.map((n) => n.midi), [45, 49, 52]);
  assert.ok(roll[1].start > roll[0].start && roll[2].start > roll[1].start);
  assert.throws(() => tabNotes('7:0'));
  assert.throws(() => tabNotes('1:x'));
});

test('ASCII tab has six lines and a bar line per bar', () => {
  const lines = asciiTab('1:5 2:3/1 | 6:3/4 |').split('\n');
  assert.equal(lines.length, 6);
  assert.ok(lines[0].startsWith('e|-5'));
  assert.ok(lines[5].includes('-3'));
  for (const l of lines) assert.equal((l.match(/\|/g) || []).length, 3);
  assert.equal(new Set(lines.map((l) => l.length)).size, 1);
});

test('every example has a good chart, full bars and notes a guitar can play', () => {
  const ids = new Set();
  for (const ex of EXAMPLES) {
    assert.ok(!ids.has(ex.id), `duplicate id ${ex.id}`);
    ids.add(ex.id);
    const { bars, bad } = parseChart(ex.chart);
    assert.deepEqual(bad, [], `${ex.id}: chart has bad chords`);
    assert.ok(bars.length > 0, `${ex.id}: empty chart`);
    assert.ok(ex.tempo >= 40 && ex.tempo <= 240, `${ex.id}: tempo`);
    if (!ex.tab) continue;
    parseTabBars(ex.tab).forEach((bar, i) => {
      const len = bar.reduce((s, t) => s + t.dur, 0);
      assert.ok(Math.abs(len - barLength(TS)) < 1e-6, `${ex.id}: bar ${i + 1} is ${len} beats`);
    });
    const { notes, beats } = tabNotes(ex.tab, { capo: ex.capo || 0 });
    assert.ok(Math.abs(beats - bars.length * barLength(TS)) < 1e-6, `${ex.id}: tab and chart lengths differ`);
    for (const n of notes) assert.ok(n.fret <= 20 && n.midi >= 40 && n.midi <= 88, `${ex.id}: note out of range`);
    const built = buildEvents({ bars, timeSig: TS, pattern: { cells: [...'R.C.F.C.'] }, melody: { notes } });
    assert.equal(built.events.filter((e) => e.kind === 'melody').length, notes.length);
  }
});

test('the week plan adds up and points only at real examples', () => {
  assert.ok(WEEK.days.length >= 1);
  for (const d of WEEK.days) {
    assert.equal(dayMinutes(d), 60, `${d.id} is ${dayMinutes(d)} minutes`);
    for (const b of d.blocks) for (const id of b.ex || []) assert.ok(exampleById(id), `${d.id}: no example ${id}`);
  }
  for (const x of WEEK.extra) for (const id of x.ex || []) assert.ok(exampleById(id), `extra: no example ${id}`);
});

test('the tempo counts half notes, so eighth notes go four to a beat', () => {
  // Salt Creek is marked half note = 160: a bar of 4/4 takes 0.75 s and an eighth note 0.09375 s.
  assert.ok(Math.abs(secondsPerQuarter(160) * 4 - 0.75) < 1e-9);
  assert.ok(Math.abs(secondsPerQuarter(160) * 0.5 - 0.09375) < 1e-9);
});

test('how-to sections have text and point only at real examples', () => {
  assert.ok(LESSONS.length >= 1);
  for (const l of LESSONS) {
    assert.ok(l.title && l.paras.length > 0, `${l.id}: empty`);
    for (const id of l.ex) assert.ok(exampleById(id), `${l.id}: no example ${id}`);
  }
});

test('the triad-to-box examples stay in their chord\'s pentatonic scale', () => {
  const pcs = (names) => new Set(names);
  const G_PENT = pcs([7, 9, 11, 2, 4]);
  const C_PENT = pcs([0, 2, 4, 7, 9]);
  for (const [id, scale] of [['g-triad-box', G_PENT], ['c-triad-box', C_PENT]]) {
    for (const n of tabNotes(exampleById(id).tab).notes) assert.ok(scale.has(n.midi % 12), `${id}: ${n.string}:${n.fret} is outside the box`);
  }
});
