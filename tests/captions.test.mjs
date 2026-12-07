// Unit tests for the caption tokenizer: counting and drawing must agree, or words vanish on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdFor, lineOpacity, tokens, wordCount } from '../lib/captions.js';

test('punctuation right after an *accent* word stays with it and is not a word of its own', () => {
  assert.equal(wordCount('Tidepool gives it a small *wallet*.'), 6);
  const t = tokens('a *wallet*.');
  assert.deepEqual(t.map((x) => [x.text, x.word, x.accent]), [['a', true, false], [' ', false, false], ['wallet', true, true], ['.', false, false]]);
});

test('line breaks and trailing words survive', () => {
  assert.equal(wordCount('Count the *flashes*.\nThen check the chart.'), 7);
  assert.ok(tokens('one\ntwo').some((x) => x.text === '\n'), 'the line break is kept as a piece');
});

test('the owner\'s reading time', () => {
  assert.equal(holdFor(6), 2.5 + 1.8);
});

test('line fades: the default ramps in over 0.25 s and out over 0.2 s; fade [0, 0] cuts on the frame', () => {
  const it = { start: 1, end: 4 };
  assert.equal(lineOpacity(1, it), 0);
  assert.ok(lineOpacity(1.1, it) > 0 && lineOpacity(1.1, it) < 1, 'half-way through the default fade-in');
  assert.equal(lineOpacity(2, it), 1);
  assert.ok(lineOpacity(3.9, it) < 1, 'fading out in the last 0.2 s');
  // a cut: fully on from its first frame to its last, so the whole hold counts as reading time
  assert.equal(lineOpacity(1, it, [0, 0]), 1);
  assert.equal(lineOpacity(3.999, it, [0, 0]), 1);
  assert.ok(Math.abs(lineOpacity(1.05, it, [0.1, 0.1]) - (1 - (1 - 0.5) ** 3)) < 1e-9, 'eased half-way at 0.05 s of a 0.1 s fade');
});
