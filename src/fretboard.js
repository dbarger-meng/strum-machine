// Fretboard trainer logic: which note each string and fret gives, how that note is written on a
// treble staff, and checking an answer. Guitar music is written an octave above how it sounds,
// so written middle C (C4) is the C on the A string, 3rd fret.

import { OPEN_STRINGS } from './music.js?v=40';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_SPELL = [['C', ''], ['C', '#'], ['D', ''], ['D', '#'], ['E', ''], ['F', ''], ['F', '#'], ['G', ''], ['G', '#'], ['A', ''], ['A', '#'], ['B', '']];
const FLAT_SPELL = [['C', ''], ['D', 'b'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''], ['G', 'b'], ['G', ''], ['A', 'b'], ['A', ''], ['B', 'b'], ['B', '']];

/** Strings from high to low, the way tab and most fretboard diagrams show them. */
export const STRINGS = OPEN_STRINGS.map((open, i) => ({ index: i, open, name: ['E', 'A', 'D', 'G', 'B', 'e'][i] })).reverse();

export const isNatural = (midi) => [0, 2, 4, 5, 7, 9, 11].includes(((midi % 12) + 12) % 12);

/** Every playable position on the chosen strings (indices into OPEN_STRINGS) and frets. */
export function positionsFor({ strings = [0, 1, 2, 3, 4, 5], minFret = 0, maxFret = 12 } = {}) {
  const out = [];
  for (const s of strings) for (let fret = minFret; fret <= maxFret; fret++) out.push({ string: s, fret, midi: OPEN_STRINGS[s] + fret });
  return out;
}

/** How a written pitch is spelled: letter, accidental ('', '#' or 'b') and octave (C4 = middle C). */
export function spell(writtenMidi, flat = false) {
  const pc = ((writtenMidi % 12) + 12) % 12;
  const [letter, accidental] = (flat ? FLAT_SPELL : SHARP_SPELL)[pc];
  const octave = Math.floor((writtenMidi - NATURAL_PC[letter] - (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0)) / 12) - 1;
  return { letter, accidental, octave };
}

// ---------- keys ----------
/** Major keys offered, by key signature: positive counts sharps, negative counts flats. */
export const KEYS = [
  { name: 'C', sig: 0 }, { name: 'G', sig: 1 }, { name: 'D', sig: 2 }, { name: 'A', sig: 3 }, { name: 'E', sig: 4 }, { name: 'B', sig: 5 },
  { name: 'F', sig: -1 }, { name: 'Bb', sig: -2 }, { name: 'Eb', sig: -3 }, { name: 'Ab', sig: -4 }, { name: 'Db', sig: -5 },
];
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/** The accidental the key signature puts on a letter: '#', 'b' or ''. */
export const keyAccidental = (letter, sig = 0) => {
  if (sig > 0) return SHARP_ORDER.indexOf(letter) < sig ? '#' : '';
  if (sig < 0) return FLAT_ORDER.indexOf(letter) < -sig ? 'b' : '';
  return '';
};

/** The letters of a key signature in the order they are written, with their accidental. */
export const keySignature = (sig = 0) => (sig > 0 ? SHARP_ORDER.slice(0, sig).map((l) => ({ letter: l, accidental: '#' }))
  : FLAT_ORDER.slice(0, -sig).map((l) => ({ letter: l, accidental: 'b' })));

/** Staff steps of the key signature accidentals on a treble staff, in the usual places. */
const SIG_STEPS = { '#': { F: 8, C: 5, G: 9, D: 6, A: 3, E: 7, B: 4 }, b: { B: 4, E: 7, A: 3, D: 6, G: 2, C: 5, F: 1 } };
export const keySignatureSteps = (sig = 0) => keySignature(sig).map((k) => ({ ...k, step: SIG_STEPS[k.accidental][k.letter] }));

const ACC_SEMIS = { '': 0, '#': 1, b: -1 };
const withOctave = (writtenMidi, letter, accidental) => ({ letter, accidental, octave: Math.floor((writtenMidi - NATURAL_PC[letter] - ACC_SEMIS[accidental]) / 12) - 1 });

/** Is this pitch one of the key's seven notes? */
export const inKey = (midi, sig = 0) => LETTERS.some((l) => (((NATURAL_PC[l] + ACC_SEMIS[keyAccidental(l, sig)] - midi) % 12) + 12) % 12 === 0);

/**
 * Spell a written pitch in a key: notes of the key take the key's spelling (F♯ in D), white-key
 * notes outside it are naturals (F♮ in D), and black-key notes outside it are spelled sharp, or
 * flat when `flat` is true.
 */
export function spellInKey(writtenMidi, sig = 0, flat = false) {
  for (const l of LETTERS) {
    const acc = keyAccidental(l, sig);
    if ((((NATURAL_PC[l] + ACC_SEMIS[acc] - writtenMidi) % 12) + 12) % 12 === 0) return withOctave(writtenMidi, l, acc);
  }
  return spell(writtenMidi, flat);
}

/** The accidental to draw beside the note, given the key signature: '#', 'b', 'n' (natural) or ''. */
export const shownAccidental = ({ letter, accidental }, sig = 0) => (accidental === keyAccidental(letter, sig) ? '' : accidental || 'n');

/** Staff position in half-spaces above the bottom line (E4): lines are the even numbers 0 to 8. */
export const staffStep = ({ letter, octave }) => LETTERS.indexOf(letter) + 7 * octave - (2 + 7 * 4);

/** Ledger lines a note needs (their staff steps). */
export function ledgerLines(step) {
  const out = [];
  for (let s = -2; s >= step; s -= 2) out.push(s);
  for (let s = 10; s <= step; s += 2) out.push(s);
  return out;
}

export const noteLabel = ({ letter, accidental, octave }) => `${letter}${accidental === '#' ? '♯' : accidental === 'b' ? '♭' : ''}${octave}`;

/**
 * Pick the next note to find. Returns { midi (sounding), written: spelling, step }.
 * `rand` is injectable for tests. Avoids repeating the previous pitch when there is a choice.
 */
export function nextQuestion({ positions, naturalsOnly = true, sig = 0, prev = null, rand = Math.random }) {
  let pool = [...new Set(positions.map((p) => p.midi))];
  // "Naturals only" means the key's own notes: the white keys in C, F♯ and C♯ as well in D.
  if (naturalsOnly) pool = pool.filter((m) => inKey(m, sig));
  if (pool.length > 1 && prev) pool = pool.filter((m) => m !== prev.midi);
  if (!pool.length) return null;
  const midi = pool[Math.floor(rand() * pool.length)];
  const written = spellInKey(midi + 12, sig, !isNatural(midi) && rand() < 0.5);
  return { midi, written, step: staffStep(written), shown: shownAccidental(written, sig) };
}

const samePitch = (a, b, anyOctave) => (anyOctave ? ((a - b) % 12 + 12) % 12 === 0 : a === b);

export const isCorrect = (question, position, anyOctave = false) => samePitch(OPEN_STRINGS[position.string] + position.fret, question.midi, anyOctave);

/** Every shown position that answers the question. */
export const answersFor = (question, positions, anyOctave = false) => positions.filter((p) => samePitch(p.midi, question.midi, anyOctave));

export const positionKey = (p) => `${p.string}:${p.fret}`;

/**
 * Judge one tap when every place the note is played must be found.
 * targets: answersFor(...); found: Set of positionKey()s already found (updated in place).
 * Returns 'wrong', 'again' (a place already found), 'found' (a new place, more to go) or 'done'.
 */
export function judgeTap(question, targets, found, position, anyOctave = false) {
  if (!isCorrect(question, position, anyOctave)) return 'wrong';
  const key = positionKey(position);
  if (found.has(key)) return 'again';
  found.add(key);
  return targets.every((t) => found.has(positionKey(t))) ? 'done' : 'found';
}

/**
 * Fretboard inlays, as on a real neck: single dots at frets 3, 5, 7, 9 and 15 in the middle of
 * the board (drawn on the edge between the G and D strings) and a double dot at 12 (between
 * B and G, and between D and A). Returns true for the string whose lower edge carries a dot.
 */
export const hasInlay = (string, fret) => ([3, 5, 7, 9, 15].includes(fret) && string === 3) || (fret === 12 && (string === 4 || string === 2));
