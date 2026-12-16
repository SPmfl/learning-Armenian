import type { Localized } from './types';

export type PracticeActivity = {
  id: string;
  path: string; // ruta interna sin base, pasada por href()
  title: Localized;
  description: Localized;
};

export const flashcardsActivity: PracticeActivity = {
  id: 'tarjetas',
  path: '/practica/tarjetas',
  title: { es: 'Tarjetas', en: 'Flashcards' },
  description: {
    es: 'Repasa el vocabulario con repetición espaciada o en una sesión libre.',
    en: 'Review vocabulary with spaced repetition or in a free session.',
  },
};

export const practiceActivities: PracticeActivity[] = [flashcardsActivity];
