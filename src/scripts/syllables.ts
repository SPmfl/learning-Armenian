import { i18nText } from '../lib/dom';
import {
  SYLLABLE_SECONDS_KEY,
  clampSeconds,
  parseStoredSeconds,
  randomSyllable,
} from '../lib/syllables';

const secondsInput = document.getElementById('syllable-seconds');
const lettersNode = document.getElementById('syllable-letters');
const romanNode = document.getElementById('syllable-roman');
const pauseNode = document.querySelector<HTMLButtonElement>('[data-syllable-pause]');

if (
  secondsInput instanceof HTMLInputElement &&
  lettersNode &&
  romanNode &&
  pauseNode
) {
  const input = secondsInput;
  const lettersEl = lettersNode;
  const romanEl = romanNode;
  const pauseButton = pauseNode;

  let seconds = parseStoredSeconds(readStored());
  let paused = false;
  let timer: number | undefined;
  let currentLetters = '';

  function readStored(): string | null {
    try {
      return localStorage.getItem(SYLLABLE_SECONDS_KEY);
    } catch {
      return null;
    }
  }

  function writeStored(value: number): void {
    try {
      localStorage.setItem(SYLLABLE_SECONDS_KEY, String(value));
    } catch {
      // Almacenamiento no disponible: se usa el valor en memoria.
    }
  }

  function render(letters: string, roman: string): void {
    currentLetters = letters;
    lettersEl.textContent = letters;
    romanEl.textContent = roman;
  }

  function schedule(): void {
    clearTimeout(timer);
    timer = window.setTimeout(tick, seconds * 1000);
  }

  function tick(): void {
    let syllable = randomSyllable();
    for (let attempt = 0; attempt < 5 && syllable.letters === currentLetters; attempt++) {
      syllable = randomSyllable();
    }
    render(syllable.letters, syllable.roman);
    schedule();
  }

  input.value = String(seconds);
  const initial = randomSyllable();
  render(initial.letters, initial.roman);
  schedule();

  input.addEventListener('change', () => {
    seconds = clampSeconds(input.valueAsNumber);
    input.value = String(seconds);
    writeStored(seconds);
    if (!paused) schedule();
  });

  pauseButton.addEventListener('click', () => {
    paused = !paused;
    if (paused) {
      clearTimeout(timer);
      i18nText(pauseButton, 'practice.syllables.resume');
    } else {
      schedule();
      i18nText(pauseButton, 'practice.syllables.pause');
    }
  });
}
