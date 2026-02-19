
import { WordItem, Achievement } from './types';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const WORDS: WordItem[] = [
  { word: 'CASA', image: 'https://picsum.photos/id/10/400/300', category: 'Objetos' },
  { word: 'GATO', image: 'https://picsum.photos/id/219/400/300', category: 'Animais' },
  { word: 'SOL', image: 'https://picsum.photos/id/1025/400/300', category: 'Natureza' },
  { word: 'BOLA', image: 'https://picsum.photos/id/1040/400/300', category: 'Objetos' },
  { word: 'MACA', image: 'https://picsum.photos/id/102/400/300', category: 'Frutas' },
  { word: 'CACHORRO', image: 'https://picsum.photos/id/237/400/300', category: 'Animais' },
  { word: 'ARVORE', image: 'https://picsum.photos/id/10/400/300', category: 'Natureza' },
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_letter', title: 'Primeira Letra!', icon: '🌟', unlocked: false },
  { id: 'word_master', title: 'Mestre das Palavras', icon: '🏆', unlocked: false },
  { id: 'chat_buddy', title: 'Amigo do Robô', icon: '🤖', unlocked: false },
];
