
export enum GameMode {
  HOME = 'HOME',
  ALPHABET = 'ALPHABET',
  WORDS = 'WORDS',
  CHAT = 'CHAT'
}

export interface WordItem {
  word: string;
  image: string;
  category: string;
}

export interface Achievement {
  id: string;
  title: string;
  icon: string;
  unlocked: boolean;
}
