// Practice page data: this week's plan and the lesson examples, written as compact tab.
//
// Tab tokens, separated by spaces, with | marking bar lines:
//   3:2      string 3 (G), fret 2, an eighth note (half a beat)
//   3:2/1    the same note held for 1 beat; /t is a triplet eighth (a third of a beat)
//   2:5+3:5  two or more notes struck together; with three or more they are rolled in the
//            order written (low string first rolls up, high string first rolls down)
//   r/1      a rest of 1 beat
// Strings are numbered 1 (high e) to 6 (low E). Frets are counted from the capo.
// Lengths are in quarter notes, but the page's tempo counts half notes, two to the bar, the way
// bluegrass is counted and the way the Salt Creek sheet marks it (half note = 160).

const OPEN = [64, 59, 55, 50, 45, 40]; // string 1..6, no capo

/** Quarter notes per tempo beat: the tempo counts half notes. */
export const QUARTERS_PER_BEAT = 2;
/** Seconds per quarter note at a tempo given in half notes per minute. */
export const secondsPerQuarter = (tempo) => 60 / (tempo * QUARTERS_PER_BEAT);
const ROLL_GAP = 0.04; // beats between the notes of a rolled chord

export const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];

function parseDur(s) {
  if (s === undefined) return 0.5;
  if (s === 't') return 1 / 3;
  const d = Number(s);
  if (!Number.isFinite(d) || d <= 0) throw new Error(`Bad length "${s}"`);
  return d;
}

/** Split tab text into bars of tokens: [{ parts: [{ string, fret }] | null (rest), dur }]. */
export function parseTabBars(text) {
  return String(text).split('|').map((bar) => bar.trim()).filter(Boolean).map((bar) => bar.split(/\s+/).map((tok) => {
    const [head, len] = tok.split('/');
    const dur = parseDur(len);
    if (head === 'r') return { parts: null, dur };
    const parts = head.split('+').map((p) => {
      const m = /^([1-6]):(\d{1,2})$/.exec(p);
      if (!m) throw new Error(`Bad tab token "${tok}"`);
      return { string: Number(m[1]), fret: Number(m[2]) };
    });
    return { parts, dur };
  }));
}

/** Notes in beats from the start: [{ start, dur, midi, string, fret }], and the length in beats. */
export function tabNotes(text, { capo = 0 } = {}) {
  const notes = [];
  let t = 0;
  for (const bar of parseTabBars(text)) {
    for (const tok of bar) {
      if (tok.parts) {
        const roll = tok.parts.length >= 3;
        tok.parts.forEach((p, i) => {
          const off = roll ? i * ROLL_GAP : 0;
          notes.push({ start: t + off, dur: tok.dur - off, midi: OPEN[p.string - 1] + capo + p.fret, string: p.string, fret: p.fret });
        });
      }
      t += tok.dur;
    }
  }
  return { notes, beats: t };
}

/** Plain-text tab, six lines high e to low E, one column per note or chord. */
export function asciiTab(text) {
  const lines = STRING_NAMES.map((n) => `${n}|`);
  for (const bar of parseTabBars(text)) {
    for (const tok of bar) {
      const cells = new Array(6).fill('');
      if (tok.parts) for (const p of tok.parts) cells[p.string - 1] = String(p.fret);
      const w = Math.max(1, ...cells.map((c) => c.length));
      // Longer notes get more room, so the line reads a little like the rhythm.
      const pad = tok.dur >= 2 ? 4 : tok.dur >= 1 ? 2 : 1;
      cells.forEach((c, i) => { lines[i] += '-' + c.padEnd(w, '-') + '-'.repeat(pad - 1); });
    }
    for (let i = 0; i < 6; i++) lines[i] += '-|';
  }
  return lines.join('\n');
}

// ---------- the lesson examples ----------

const SALT_A = `
3:0/1 3:0 3:0 3:0/1 3:0 3:0 | 3:2 3:0 3:2 2:0 2:1/2 | 3:2 3:0 4:3 3:0 3:2 3:0 4:3 3:0 | 3:2 3:0 4:3 4:2 4:0/2 |
3:0/1 3:0 3:0 3:0/1 3:0 3:0 | 3:2 3:0 3:2 2:0 2:1/1 2:0 2:1 | 2:3 1:0 1:1 1:0 2:3 2:1 2:0 2:1 | 2:3 2:1 3:3 3:4 3:0/2 |`;
const SALT_B = `
1:1 1:3 1:3 1:3 1:3/1 1:3 1:5 | 1:7 1:5 1:7 1:5 1:3/2 | 1:0 1:1 1:1 1:1 1:1/1 1:1 1:3 | 1:5 1:3 1:5 1:3 1:1/2 |
1:1 1:3 1:3 1:3 1:3/1 1:3 1:5 | 1:7 1:5 1:7 1:5 1:3/1 2:0 2:1 | 2:3 1:0 1:1 1:0 2:3 2:1 2:0 2:1 | 2:3 2:1 3:3 3:4 3:0/2 |`;
const SALT_A_CHART = '| A | A D | G | G E | A | A D | G | E A |';
const SALT_B_CHART = '| A | A | G | G | A | A | G | E A |';

export const EXAMPLES = [
  {
    id: 'box-shift', title: 'Box shift, G major pentatonic', tempo: 70,
    note: 'Strings 1 and 2, sliding up into each new box. Once it is easy, play the same idea on strings 2 and 3.',
    tab: '1:5 1:3 2:5 2:3 2:5 2:8 1:5 1:7 | 1:7 1:5 2:8 2:5 2:8 2:10 1:7 1:10 | 1:10 1:7 2:10 2:8 2:10 2:12 1:10 1:12 | 1:15/4 |',
    chart: '| G | G | G | G |',
  },
  {
    id: 'g-triads', title: 'G triads on strings 6 to 4, up the neck', tempo: 70,
    note: 'Root position at each spot. Improvise a little in the box around each one, then come back to the triad.',
    tab: '6:3/1 5:2/1 4:0/1 5:2/1 | 5:10/1 4:9/1 3:7/1 4:9/1 | 4:5/1 3:4/1 2:3/1 3:4/1 | 3:12/1 2:12/1 1:10/1 2:12/1 |',
    chart: '| G | G | G | G |',
  },
  {
    id: 'g-c-triads', title: 'G to C: add the IV chord a string up', tempo: 70,
    note: 'G on strings 6 to 4, then C on strings 5 to 3, low on the neck and again at the 10th fret.',
    tab: '6:3/1 5:2/1 4:0/1 5:2/1 | 5:3/1 4:2/1 3:0/1 4:2/1 | 5:10/1 4:9/1 3:7/1 4:9/1 | 5:10/1 4:10/1 3:9/1 4:10/1 |',
    chart: '| G | C | G | C |',
  },
  {
    id: 'lick-resolve', title: 'Lick: 3rd box, escape, resolve on low G', tempo: 80,
    note: 'Play the 3rd box into the escape on the D string (frets 7 to 8, or 8 to 9), then jump to open position and land on the lowest G.',
    tab: '1:7 1:5 2:8 2:5 3:7 3:4 4:7 4:8 | 3:0 4:2 4:0 3:0 4:2 4:0 5:2 5:0 | 6:3/4 |',
    chart: '| G | G | G |',
  },
  {
    id: 'lick-open', title: 'Lick: open, up to the 3rd box, and back', tempo: 80,
    note: 'Starts on the low G, climbs through open position into the 3rd box, and resolves on G.',
    tab: '6:3 5:0 5:1 5:2 4:0 4:2 4:0 3:0 | 3:2 3:3 3:4 2:3 2:5 2:3 1:3 1:5 | 1:6 1:7 1:6 1:5 2:8 1:5 2:8 2:5 | 3:7 2:8/3.5 |',
    chart: '| G | G | G | G |',
  },
  {
    id: 'rice-1', title: 'Tony Rice-style minor lick, part 1', tempo: 70,
    note: 'Roll the Am7 up and the Am9 down, then the single-note line over Am.',
    tab: '6:0+5:0+4:5+3:5+2:0+1:0/2 1:0+2:0+3:5+4:7+5:0+6:0/2 | 2:3/t 2:4/t 2:3/t 3:5 3:2 4:5 4:7 3:5 4:7 | 2:5+3:5 3:7 r 3:5 4:7 4:5 5:0/1 |',
    chart: '| Am | Am | Am |',
  },
  {
    id: 'rice-2', title: 'Tony Rice-style minor lick, part 2', tempo: 70,
    note: 'Slide into each three-note shape, with the open A string ringing as a pedal in between.',
    tab: '4:5+3:5+2:5/1 4:7+3:7+2:7/1 5:0/1 4:9+3:9+2:8/1 | 5:0/1 4:7+3:7+2:7/1 4:5+3:5+2:5/2 |',
    chart: '| C D Am Em | Am D C C |',
  },
  {
    id: 'salt-a', title: 'Salt Creek, A part', tempo: 80, capo: 2,
    note: 'Traditional fiddle tune, basic melody. Capo 2, so the G shapes sound in A. Work up to 100, then 110, then 160.',
    tab: SALT_A, chart: SALT_A_CHART,
  },
  {
    id: 'salt-b', title: 'Salt Creek, B part', tempo: 80, capo: 2,
    note: 'Two bars at a time at first. Watch the 7-5-7-5-3 run in the 2nd and 6th bars.',
    tab: SALT_B, chart: SALT_B_CHART,
  },
  {
    id: 'salt-full', title: 'Salt Creek, whole tune (AABB)', tempo: 100, capo: 2,
    note: 'The A part twice, then the B part twice. Record yourself once it holds together.',
    tab: SALT_A + SALT_A + SALT_B + SALT_B,
    chart: [SALT_A_CHART, SALT_A_CHART, SALT_B_CHART, SALT_B_CHART].join('\n'),
    hideTab: true,
  },
  {
    id: 'improv-c', title: 'Backing for improvising in C major', tempo: 90,
    note: 'Improvise from the triads and the box around them. Rhythm only.',
    chart: '| C | F | G | C |',
  },
  {
    id: 'improv-d', title: 'Backing for improvising in D major', tempo: 90,
    note: 'The same idea in D. Rhythm only.',
    chart: '| D | G | A | D |',
  },
  {
    id: 'dom7-circle', title: 'Dominant 7ths around the circle of fifths', tempo: 90,
    note: 'Counterclockwise from C: the plain chord for a bar, then its 7th for a bar, which leads into the next chord.',
    chart: '| C | C7 | F | F7 | Bb | Bb7 | Eb | Eb7 |\n| Ab | Ab7 | Db | Db7 | Gb | Gb7 | B | B7 |\n| E | E7 | A | A7 | D | D7 | G | G7 |',
  },
];

export const exampleById = (id) => EXAMPLES.find((e) => e.id === id) || null;

// ---------- this week's plan ----------

export const WEEK = {
  id: '2026-12-14',
  label: 'Monday Dec 14 to Wednesday Dec 16',
  days: [
    {
      id: 'mon', name: 'Monday', focus: 'Learn the Salt Creek B part slowly',
      blocks: [
        { min: 5, title: 'Warm-up: box shift', text: 'Strings 1 and 2 at tempo 60 to 70. Slide up into each new box.', ex: ['box-shift'] },
        { min: 10, title: 'G triads, strings 6 to 4', text: 'Find all four spots. Noodle in the box around each one, then come back to the triad.', ex: ['g-triads'] },
        { min: 10, title: 'Tony Rice-style minor lick', text: 'Part 1 only, slowly: the rolled chords, then the single-note line.', ex: ['rice-1'] },
        { min: 20, title: 'Salt Creek B part', text: 'At tempo 80, two bars at a time, then join them up.', ex: ['salt-b'] },
        { min: 10, title: 'Transcribe a vocal melody', text: 'Work out the first phrase of "No More Lonely Nights" by ear.' },
        { min: 5, title: 'Run-through', text: 'Salt Creek A part, then the B part, at tempo 80.', ex: ['salt-a', 'salt-b'] },
      ],
    },
    {
      id: 'tue', name: 'Tuesday', focus: 'Add the IV chord and the licks, and speed up the B part',
      blocks: [
        { min: 5, title: 'Warm-up: box shift', text: 'Tempo 70 to 80 on strings 1 and 2, then try strings 2 and 3.', ex: ['box-shift'] },
        { min: 10, title: 'Triads: add the IV chord', text: 'G on strings 6 to 4, then C a string up on strings 5 to 3.', ex: ['g-c-triads'] },
        { min: 10, title: 'Licks that resolve to G', text: 'The escape lick down to the lowest G, and the open to 3rd box to open lick.', ex: ['lick-resolve', 'lick-open'] },
        { min: 20, title: 'Salt Creek B part', text: 'Tempo 90 to 100. Clean up the 7-5-7-5-3 run, then play the A part into the B part.', ex: ['salt-b'] },
        { min: 10, title: 'Tony Rice-style minor lick', text: 'Part 1 at a steady tempo, then start part 2.', ex: ['rice-1', 'rice-2'] },
        { min: 5, title: 'Run-through', text: 'The whole tune, AABB, at tempo 90.', ex: ['salt-full'] },
      ],
    },
    {
      id: 'wed', name: 'Wednesday', focus: 'Put it all together and record Salt Creek',
      blocks: [
        { min: 5, title: 'Warm-up: box shift', text: 'Strings 2 and 3.', ex: ['box-shift'] },
        { min: 10, title: 'Triads and improvising', text: 'Use the triads to improvise in C, then in D.', ex: ['improv-c', 'improv-d'] },
        { min: 5, title: 'Tony Rice-style minor lick', text: 'Both parts, start to finish.', ex: ['rice-1', 'rice-2'] },
        { min: 10, title: 'Finish the transcription', text: 'Finish the "No More Lonely Nights" phrase and play it back.' },
        { min: 20, title: 'Salt Creek, whole tune', text: 'AABB at tempo 100 to 110. Record one take.', ex: ['salt-full'] },
        { min: 10, title: 'An older tune', text: 'Whiskey Before Breakfast or Arkansas Traveler, and the rhythm part in C.' },
      ],
    },
  ],
  extra: [
    { text: 'Learn another Tony Rice lick.' },
    { text: 'Improvise in C and D major over a backing.', ex: ['improv-c', 'improv-d'] },
    { text: 'Dominant 7th progression counterclockwise around the circle of fifths, with the 7th on the second bar.', ex: ['dom7-circle'] },
    { text: 'Revisit Whiskey Before Breakfast and Arkansas Traveler.' },
  ],
};

export const dayMinutes = (day) => day.blocks.reduce((s, b) => s + b.min, 0);
