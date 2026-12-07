// voice.js: the film's side of the voice track. Load voice/words.json (made by scripts/voice.mjs) in setup(), then
// time pictures to words: a drawing enters on the word that names it.
//
//   import { loadVoice } from '/lib/voice.js';
//   let voice;  // in setup(): voice = await loadVoice();
//   const tWallet = voice.at('wallet');           // when "wallet" is spoken (first time)
//   const k = progress(t, tWallet - 0.1, tWallet + 0.4);
//   cap.showVoice(t, voice, { mode: 'words' });   // caption of the line being spoken, word by word

// letters and digits only, as scripts/voice.mjs matches them (services drop apostrophes: Fish says "Its" for "It's")
const norm = (w) => String(w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function makeVoice(data) {
  const { words, lines } = data;
  return {
    ...data,
    /** Start time of the nth (1-based) time `word` is spoken; throws if it never is (a typo must not silently be 0). */
    at(word, nth = 1) {
      const n = norm(word);
      let seen = 0;
      for (const w of words) if (norm(w.text) === n && ++seen === nth) return w.start;
      throw new Error(`The voice never says "${word}"${nth > 1 ? ` ${nth} times` : ''}.`);
    },
    /** End time of the nth time `word` is spoken. */
    endOf(word, nth = 1) {
      const n = norm(word);
      let seen = 0;
      for (const w of words) if (norm(w.text) === n && ++seen === nth) return w.end;
      throw new Error(`The voice never says "${word}".`);
    },
    /** Index of the line being spoken (or just spoken: held until the next line starts) at t; -1 before the first. */
    lineAt(t) {
      let idx = -1;
      for (let i = 0; i < lines.length; i++) if (t >= lines[i].start) idx = i;
      return idx;
    },
    /** How many words of line i have started by time t. */
    spokenIn(i, t) { return words.filter((w) => w.line === i && w.start <= t).length; },
  };
}

export async function loadVoice(url = '/voice/words.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No voice timings at ${url}: run scripts/voice.mjs on the film first.`);
  return makeVoice(await res.json());
}
