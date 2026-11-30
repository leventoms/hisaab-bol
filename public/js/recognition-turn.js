import {required} from './parser.js';

// Chrome supplies separate alternatives for each finalized phrase in a turn.
export function chooseTranscript(segments, inspect, rankByFields) {
  const top = segments.map(segment => segment[0].transcript.trim()).join(' ');
  const topParse = inspect(top);
  // Keep the browser's first reading for commands, confirmations and free-form names.
  const rank = rankByFields && !['yes','no','correction','query_all','query_days'].includes(topParse.intent);
  let candidates = [{text:'', guesses:[]}];
  for (const segment of segments) {
    const choices = rank ? segment : segment.slice(0, 1);
    const expanded = [];
    for (const prefix of candidates) {
      for (const guess of choices) {
        const text = (prefix.text + ' ' + guess.transcript).trim();
        const parsed = inspect(text);
        const fields = required.filter(k => parsed.fields[k] !== undefined && !parsed.conflicts.includes(k));
        const guesses = [...prefix.guesses, guess];
        const confidences = guesses.map(g => g.confidence).filter(c => c > 0);
        expanded.push({text, parsed, guesses, score:fields.length,
          confidence:confidences.length ? Math.min(...confidences) : 0});
      }
    }
    // Bound combinations for lengthy dictation. Equal coverage keeps Chrome's order.
    candidates = expanded.sort((a,b) => b.score - a.score).slice(0, 9);
  }
  return candidates[0];
}
