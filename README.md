# Strum Studio

A browser app for building bluegrass strum patterns and playing along with a tune. Inspired by [Strum Machine](https://strummachine.com), but it works differently: you design the strum yourself, and you can load a melody from tab or notation files.

No build step and no dependencies. The guitar uses recorded samples (bundled, about 300 KB); other sounds are synthesized in the browser, and nothing leaves your device.

## Install it as an app

Live at **https://dbarger-meng.github.io/strum-machine/**. It installs from the browser, with no app store:

- **Android (Chrome):** open the link, then tap **Install app** at the top of the page (or the **⋮** menu, then **Install app** / **Add to Home screen**). It appears in your app drawer and opens full screen.
- **Computer (Chrome or Edge):** click **Install app** on the page, or the install icon at the right of the address bar.
- **iPhone or iPad (Safari):** tap **Share**, then **Add to Home Screen**.

Once opened, the app keeps a copy on the device and works offline, including importing files. When online it picks up new releases automatically.

Phone notes: iPhones can silence web audio when the ringer switch is set to silent. Importing `.mxl` files needs Safari 16.4 or later.

## Run it

```
npm start        # serves the folder at http://localhost:8080
npm test         # parser, chart and pattern tests (Node 18+)
```

Browsers block ES modules opened from `file://`, so use `npm start` (or any static server). The folder also works as-is on GitHub Pages.

## What it does

**Song library.** 40 common bluegrass jam songs, gospel songs, fiddle tunes and waltzes (no lyrics). 14 of them, marked "♪ melody", also load their melody, which the Play switch can play alone or over the strum. One tap loads the chart, key, tempo, time signature and strum pattern; Undo puts back what you had. Charts follow the usual jam versions (mostly as charted in the Idaho Bluegrass Association's jam notes) and stay editable. Add songs in `src/library.js`; `npm test` checks every chart.

**Strum pattern editor.** One bar on a beat grid (eighth or sixteenth notes). Paint each step with a root bass, fifth bass, chuck, down strum, up strum, chop or rest. Presets cover boom-chuck, boom-chuck-a, boom-strum, mandolin-style chop, and waltz and 2/4 versions. Swing and looseness sliders shape the feel. Save patterns in your browser or copy a share link.

**Bass runs.** At chord changes the last beat can turn into a two-note stepwise run into the next chord (every change, or every other one).

**Chord chart.** Drag chords from the palette onto the bars. The palette shows the chords on each step of the key you pick, I to VII in order. A chord type switch shows them as they fall in the key, or all major, minor, 7th or diminished, and "Other chord" covers anything else. Drop on the + to put two or more chords in one bar, drag a chord in the chart to move it, or drag it to the bin to remove it. You can also tap a chord, then tap bars to place it. Each chord uses a guitar voicing (open shapes where they exist, barre shapes otherwise). Tempo, key shift, time signature, loop, count-in and click are in the transport bar. Tempo is in quarter notes per minute (50 to 320), set with the slider, the number box, or the − and + buttons (one tap is 1 bpm; hold to keep going); for 4/4 the bar also shows the bluegrass count, two beats to the bar, which is half that number.

**Metronome.** Switch the transport from Band to Metronome to hear just a click at the current tempo and time signature, accented on beat one, with lights showing the beat. It needs no chords. (In Band mode, the Click box adds the same click under the music.) Its volume is in Mix.

**Fretboard trainer.** A second page (`fretboard.html`, linked at the top) shows a note on a treble staff; tap every place it is played on the neck (within the frets and strings you choose). It reads like guitar sheet music, an octave above sounding pitch (written middle C is the A string, 3rd fret). Settings choose the frets (open position to 15th), the strings, naturals or sharps and flats, and whether any octave counts. It keeps a first-try score, a streak and your best streak. A **Practice heatmap** drop-down colours each spot on the neck by how often you missed it, or (switch) by your average time to find it, and lists the spots that need the most work. It is kept on the device; Clear the heatmap starts over.

**Intervals.** `intervals.html` has two drills. Find the interval: a note is marked on the neck and you tap the 5th, 3rd, octave and so on above it (every place it falls, if you like). Name the interval: two notes are marked and played, and you pick the interval. Common intervals or all of them, any fret range.

**Rhythm dictation.** `rhythm.html` plays a random four-bar melody in 4/4 or 6/8 and you write down its rhythm by tapping note values into each bar (whole, half, quarter, eighth, 16th and triplets in 4/4; dotted half, dotted quarter, quarter, eighth and 16th in 6/8). Check marks each bar and shows the correct rhythm in notation. Choose the note values, tempo, a one- or two-bar count-in (always at least four clicks; six in 6/8) and click.

**Triad shapes.** `triads.html` shows every major, minor, diminished and augmented triad on a set of three adjacent strings, up to the 15th fret, coloured by root, third and fifth. Tap a shape (root position, first or second inversion) to pick it out and hear it.

**Scale shapes.** `scales.html` shows major, natural minor, major and minor pentatonic, blues, Mixolydian and Dorian scales across the whole neck or one position at a time (the five pentatonic boxes; three notes per string for seven-note scales), labelled by note or scale degree, with a Play button. Notes are spelled for the key.

**Practice.** `practice.html` holds the week's practice plan: pick a day to see its blocks (about an hour), tick each one off as you go (kept on the device), and jump to the examples it uses. A how-to section explains using a first-position triad shape (G, then C a string up) to find the pentatonic box around it. Each lesson example shows its tab and can play the notes alone, the notes over a boom-chuck backing band, or the backing alone, at its own tempo, looped or once. The tempo here counts half notes, two to the bar, the way bluegrass is counted (the play-along page counts quarter notes). Change the plan and examples in `src/practice.js`; `npm test` checks that every bar adds up and every chart parses.

**Load a tune.** Drop a file or paste text:

| Format | Notes |
| --- | --- |
| ASCII guitar tab | Six-string staffs, standard tuning or labeled tunings (drop D, DADGAD), capo. Chord names written above a staff become the chart. |
| ABC (`.abc`) | Repeats, first and second endings, chords, ties, triplets, pickup bars. First tune in the file. |
| MusicXML (`.xml`, `.musicxml`, `.mxl`) | Repeats and endings, chord symbols, tempo, multiple parts. |
| MIDI (`.mid`) | Picks the most melody-like track; others can be chosen. |

The melody plays on the recorded guitar by default (synthesized fiddle and mandolin are also offered). With a melody loaded, a switch beside Play chooses melody and strum, melody only, or strum only. If the file has no chord symbols, chords are guessed from the melody and written into the chart so you can edit them.

## My tunes

Every tune you load (file or pasted text) is saved in the browser under **My tunes** in the Load a tune section, with its chart, tempo and key shift, and edits to the loaded tune are saved as you make them. Tap one to load it again; × deletes it. Up to 40 are kept, on this device only.

Pickup notes: a tune that starts with pickup notes plays them at the end of the loop, leading into the repeat, so the melody stays lined up with the bars.

## Limits

- **Scanned PDFs and photos of sheet music are not supported.** Reading notation from an image needs optical music recognition, which cannot run in a plain web page. Convert the page in MuseScore or Audiveris to MusicXML or MIDI first.
- Tab has no rhythm information. By default each bar is stretched to fit the time signature, so bar lines must line up. If your tab uses a fixed spacing, choose "Each dash is an eighth note" (or another value) under Tab timing.
- Chord guessing uses major and minor triads, so sevenths and other colors need to be added by hand.
- The guitar is one recorded steel-string guitar, repitched to each note, with a light room reverb. Strums are modelled on a real stroke: strings ring until they are hit again or the chord changes, the pick speeds up across the strings and is heard, down-strokes favour the low strings and up-strokes the high ones, and no two strokes are identical. The fiddle and mandolin melody sounds are still synthesized.

## Releasing

The site is published by GitHub Pages from `main`. Browsers keep files for a few minutes, so every local file URL carries a version stamp (`?v=3`). Whenever a shipped file changes, run `npm run bump` before committing; it also updates `ASSET_VERSION` in `sw.js`, so installed apps fetch the new files. `npm test` fails if the stamps are missing or mixed, or if a file in `src/` or `icons/` is missing from the offline list in `sw.js`.

During local development the service worker serves stamped files from its cache, so code edits may not show until you bump the version, or tick "Update on reload" in DevTools > Application > Service workers.

Icons are drawn in `icons/icon.svg`; `node scripts/make-icons.mjs` regenerates the PNGs.

## Credits

Library melodies in `src/melodies.js` are transcriptions of traditional tunes from the Nottingham Music Database (maintained by Eric Foxley; ABC version at abc.sourceforge.net/NMD, cleaned copy at github.com/jukedeck/nottingham-dataset), except Amazing Grace, which was written out for this app. The database is published for free download but carries no explicit license.

Notation symbols in `src/notation-glyphs.js` are outlines derived from the Bravura font by Steinberg Media Technologies GmbH, used under the SIL Open Font License 1.1 (`licenses/Bravura-OFL.txt`); that file stays under the same license.

Guitar recordings in `samples/guitar/` come from the FluidR3 GM soundfont by Frank Wen, as rendered to MP3 by [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts), and are used under the [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) license.

## Layout

```
index.html, styles.css
src/music.js     chords, voicings, bass notes, key and chord detection
src/song.js      chart parsing, presets, pattern to timed events
src/library.js   built-in song library (chord charts, keys, tempos, patterns)
src/melodies.js  melodies for library songs (ABC), by song id
fretboard.html   fretboard trainer page
src/fretboard.js trainer logic: positions, staff spelling, answer checking
src/trainer.js   trainer page: staff drawing, fretboard, scoring, settings
src/notation-glyphs.js  clef, notehead and accidental outlines (Bravura, OFL)
intervals.html   interval trainer page
src/intervals.js interval names, spelling and questions; src/intervals-page.js runs the page
rhythm.html      rhythm dictation page
src/rhythm.js    rhythm generation, answer checking and beaming; src/rhythm-notation.js draws bars
triads.html, scales.html  triad and scale shape pages
src/shapes.js    triad and scale shapes, positions and key-correct spelling
src/neck.js      neck diagram with labelled dots, shared by the shape pages
src/triads-page.js, src/scales-page.js  the shape pages' controls
practice.html    weekly practice plan and lesson examples
src/practice.js  the plan and examples (compact tab), tab parsing and ASCII tab; src/practice-page.js runs the page
src/chart-edit.js chord palette and drag-and-drop chart edits
src/parsers.js   tab, ABC, MusicXML/MXL and MIDI importers
src/audio.js     Web Audio: sampled guitar, Karplus-Strong fallback, fiddle, chop, click, reverb
samples/guitar/  steel-string guitar recordings, one every three semitones
src/app.js       UI, scheduler, import flow, install button
sw.js            offline cache (service worker)
manifest.webmanifest, icons/   app name, colors and icons for installing
tests/           node:test suite
```
