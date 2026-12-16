import { ALPHABET } from '../data/alphabet';
import { romanize } from './translit';

export const MIN_SYLLABLE_SECONDS = 0.7;
export const MAX_SYLLABLE_SECONDS = 10;
export const DEFAULT_SYLLABLE_SECONDS = 2;
export const SYLLABLE_SECONDS_KEY = 'hy:syllables:seconds';

const VOWELS = ALPHABET.filter((entry) => entry.group === 'vowel').map((entry) => entry.lower);
const CONSONANTS = ALPHABET.filter(
  (entry) => entry.group !== 'vowel' && entry.lower !== 'և',
).map((entry) => entry.lower);
const PATTERNS = ['CV', 'VC', 'CVC'] as const;

export function clampSeconds(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SYLLABLE_SECONDS;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_SYLLABLE_SECONDS, Math.max(MIN_SYLLABLE_SECONDS, rounded));
}

export function parseStoredSeconds(raw: string | null): number {
  if (raw === null || raw.trim() === '') return DEFAULT_SYLLABLE_SECONDS;
  return clampSeconds(Number(raw));
}

export function randomSyllable(
  random: () => number = Math.random,
): { letters: string; roman: string } {
  const pattern = PATTERNS[Math.floor(random() * PATTERNS.length)];
  let letters = '';
  for (const symbol of pattern) {
    const pool = symbol === 'V' ? VOWELS : CONSONANTS;
    letters += pool[Math.floor(random() * pool.length)];
  }
  return { letters, roman: romanize(letters) };
}
