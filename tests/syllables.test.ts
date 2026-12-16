import { describe, expect, it } from 'vitest';
import { ALPHABET } from '../src/data/alphabet';
import { clampSeconds, parseStoredSeconds, randomSyllable } from '../src/lib/syllables';
import { romanize } from '../src/lib/translit';

const VOWELS = new Set(ALPHABET.filter((a) => a.group === 'vowel').map((a) => a.lower));
const CONSONANTS = new Set(
  ALPHABET.filter((a) => a.group !== 'vowel' && a.lower !== 'և').map((a) => a.lower),
);

function sequence(...values: number[]): () => number {
  let cursor = 0;
  return () => values[cursor++ % values.length];
}

function hasVowelAndConsonant(letters: string): boolean {
  const chars = [...letters];
  return chars.some((ch) => VOWELS.has(ch)) && chars.some((ch) => CONSONANTS.has(ch));
}

describe('clampSeconds', () => {
  it('acota al mínimo', () => {
    expect(clampSeconds(0.2)).toBe(0.7);
  });

  it('acota al máximo', () => {
    expect(clampSeconds(15)).toBe(10);
  });

  it('redondea a un decimal', () => {
    expect(clampSeconds(0.74)).toBe(0.7);
    expect(clampSeconds(0.76)).toBe(0.8);
  });

  it('devuelve el valor por defecto si no es finito', () => {
    expect(clampSeconds(Number.NaN)).toBe(2);
    expect(clampSeconds(Number.POSITIVE_INFINITY)).toBe(2);
  });
});

describe('parseStoredSeconds', () => {
  it('devuelve el valor por defecto para ausencia o texto no numérico', () => {
    expect(parseStoredSeconds(null)).toBe(2);
    expect(parseStoredSeconds('')).toBe(2);
    expect(parseStoredSeconds('abc')).toBe(2);
  });

  it('acota los valores guardados', () => {
    expect(parseStoredSeconds('0.4')).toBe(0.7);
    expect(parseStoredSeconds('12')).toBe(10);
  });

  it('conserva un valor válido', () => {
    expect(parseStoredSeconds('3.4')).toBe(3.4);
  });
});

describe('randomSyllable', () => {
  it('patrón CV produce una consonante y una vocal', () => {
    const { letters, roman } = randomSyllable(sequence(0, 0, 0));
    expect(letters).toBe('բա');
    expect(letters).toHaveLength(2);
    expect(hasVowelAndConsonant(letters)).toBe(true);
    expect(roman).toBe(romanize(letters));
  });

  it('patrón VC produce una vocal y una consonante', () => {
    const { letters, roman } = randomSyllable(sequence(0.5, 0, 0));
    expect(letters).toBe('աբ');
    expect(letters).toHaveLength(2);
    expect(hasVowelAndConsonant(letters)).toBe(true);
    expect(roman).toBe(romanize(letters));
  });

  it('patrón CVC produce consonante, vocal y consonante', () => {
    const { letters, roman } = randomSyllable(sequence(0.9, 0, 0, 0));
    expect(letters).toBe('բաբ');
    expect(letters).toHaveLength(3);
    expect(hasVowelAndConsonant(letters)).toBe(true);
    expect(roman).toBe(romanize(letters));
  });

  it('incluye la vocal ու', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      const vowel = (i + 0.5) / 8;
      const { letters, roman } = randomSyllable(sequence(0, 0, vowel));
      expect(roman).toBe(romanize(letters));
      seen.add(letters);
    }
    expect(seen.size).toBe(8);
    expect([...seen].some((letters) => letters.includes('ու'))).toBe(true);
  });

  it('excluye la ligadura և al recorrer todas las consonantes', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const consonant = (i + 0.5) / 30;
      const { letters, roman } = randomSyllable(sequence(0, consonant, 0));
      expect(letters).not.toContain('և');
      expect(letters).toHaveLength(2);
      expect(hasVowelAndConsonant(letters)).toBe(true);
      expect(roman).toBe(romanize(letters));
      seen.add(letters);
    }
    expect(seen.size).toBe(30);
  });
});
