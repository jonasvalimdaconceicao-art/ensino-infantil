
import React from 'react';

interface LetterCardProps {
  letter: string;
  onClick: (letter: string) => void;
  isActive?: boolean;
}

const COLORS = [
  'bg-red-400', 'bg-blue-400', 'bg-green-400', 
  'bg-yellow-400', 'bg-purple-400', 'bg-pink-400', 'bg-orange-400'
];

export const LetterCard: React.FC<LetterCardProps> = ({ letter, onClick, isActive }) => {
  const randomColor = COLORS[letter.charCodeAt(0) % COLORS.length];

  return (
    <button
      onClick={() => onClick(letter)}
      className={`
        ${randomColor} 
        w-20 h-20 md:w-28 md:h-28 
        rounded-2xl 
        flex items-center justify-center 
        text-4xl md:text-6xl 
        font-kids text-white 
        shadow-lg hover:shadow-xl 
        transform hover:scale-105 transition-all duration-200
        border-4 border-white/50
        ${isActive ? 'ring-4 ring-white scale-110' : ''}
      `}
    >
      {letter}
    </button>
  );
};
