
import React, { useState, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { BookOpen, Palette, MessageCircle, Star, Trophy, Home, ArrowLeft, ArrowRight, Speaker } from 'lucide-react';
import { GameMode, WordItem, Achievement } from './types';
import { ALPHABET, WORDS, INITIAL_ACHIEVEMENTS } from './constants';
import { LetterCard } from './components/LetterCard';
import ChatWithMonster from './components/ChatWithMonster';
import { decode, decodeAudioData } from './services/audioUtils';

const App: React.FC = () => {
  const [mode, setMode] = useState<GameMode>(GameMode.HOME);
  const [stars, setStars] = useState(0);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [wordProgress, setWordProgress] = useState<string[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>(INITIAL_ACHIEVEMENTS);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Initialize word progress when word changes
  useEffect(() => {
    if (mode === GameMode.WORDS) {
      setWordProgress(new Array(WORDS[currentWordIndex].word.length).fill(''));
    }
  }, [mode, currentWordIndex]);

  const speakText = async (text: string) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Diga com voz de desenho animado: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(base64Audio), audioCtx, 24000, 1);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.onended = () => {
          setIsSpeaking(false);
          audioCtx.close();
        };
        source.start();
      } else {
        setIsSpeaking(false);
      }
    } catch (err) {
      console.error("TTS Error:", err);
      setIsSpeaking(false);
    }
  };

  const handleLetterClick = (letter: string) => {
    speakText(`Letra ${letter}`);
    setStars(s => s + 1);
    unlockAchievement('first_letter');
  };

  const handleWordLetterInput = (char: string, index: number) => {
    const targetChar = WORDS[currentWordIndex].word[index];
    if (char.toUpperCase() === targetChar) {
      const newProgress = [...wordProgress];
      newProgress[index] = char.toUpperCase();
      setWordProgress(newProgress);
      setStars(s => s + 2);
      
      // Check if finished
      if (newProgress.join('') === WORDS[currentWordIndex].word) {
        speakText(`Muito bem! Você escreveu ${WORDS[currentWordIndex].word}!`);
        unlockAchievement('word_master');
      }
    } else {
      // Small feedback
      const el = document.getElementById(`input-${index}`);
      el?.classList.add('animate-shake');
      setTimeout(() => el?.classList.remove('animate-shake'), 400);
    }
  };

  const unlockAchievement = (id: string) => {
    setAchievements(prev => prev.map(a => 
      a.id === id ? { ...a, unlocked: true } : a
    ));
  };

  const nextWord = () => {
    setCurrentWordIndex((prev) => (prev + 1) % WORDS.length);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-30 shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-400 p-2 rounded-xl">
             <BookOpen className="text-white" size={24} />
          </div>
          <h1 className="text-2xl font-kids text-blue-600">Alfabeto Mágico</h1>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-yellow-100 px-4 py-2 rounded-full border-2 border-yellow-200">
            <Star className="text-yellow-500 fill-yellow-500" size={20} />
            <span className="font-bold text-yellow-700">{stars}</span>
          </div>
          <div className="hidden sm:flex gap-2">
            {achievements.map(a => (
              <div 
                key={a.id} 
                title={a.title}
                className={`p-2 rounded-lg text-lg transition-all ${a.unlocked ? 'grayscale-0 scale-110' : 'grayscale opacity-30'}`}
              >
                {a.icon}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        
        {mode === GameMode.HOME && (
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
            <button 
              onClick={() => setMode(GameMode.ALPHABET)}
              className="bg-blue-500 hover:bg-blue-600 p-8 rounded-3xl text-white shadow-xl transform hover:scale-105 transition-all flex flex-col items-center gap-4 border-b-8 border-blue-700"
            >
              <Palette size={64} />
              <span className="text-3xl font-kids">Aprender Letras</span>
              <p className="text-blue-100">Conheça o som e o desenho de cada letra!</p>
            </button>

            <button 
              onClick={() => setMode(GameMode.WORDS)}
              className="bg-green-500 hover:bg-green-600 p-8 rounded-3xl text-white shadow-xl transform hover:scale-105 transition-all flex flex-col items-center gap-4 border-b-8 border-green-700"
            >
              <BookOpen size={64} />
              <span className="text-3xl font-kids">Montar Palavras</span>
              <p className="text-green-100">Desafio de completar as palavrinhas!</p>
            </button>

            <button 
              onClick={() => setMode(GameMode.CHAT)}
              className="md:col-span-2 bg-purple-500 hover:bg-purple-600 p-8 rounded-3xl text-white shadow-xl transform hover:scale-105 transition-all flex flex-col items-center gap-4 border-b-8 border-purple-700"
            >
              <MessageCircle size={64} />
              <span className="text-3xl font-kids">Falar com o Monstrinho</span>
              <p className="text-purple-100">Uma IA divertida para conversar e praticar a voz!</p>
            </button>
          </div>
        )}

        {mode === GameMode.ALPHABET && (
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-8">
              <button onClick={() => setMode(GameMode.HOME)} className="p-3 bg-white rounded-full shadow hover:bg-gray-50">
                <ArrowLeft />
              </button>
              <h2 className="text-3xl font-kids text-blue-600">Explore o Alfabeto</h2>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              {ALPHABET.map(letter => (
                <LetterCard 
                  key={letter} 
                  letter={letter} 
                  onClick={handleLetterClick} 
                />
              ))}
            </div>
          </div>
        )}

        {mode === GameMode.WORDS && (
          <div className="max-w-4xl mx-auto">
             <div className="flex items-center gap-4 mb-8">
              <button onClick={() => setMode(GameMode.HOME)} className="p-3 bg-white rounded-full shadow hover:bg-gray-50">
                <ArrowLeft />
              </button>
              <h2 className="text-3xl font-kids text-green-600">Qual é a palavra?</h2>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center">
              <div className="relative mb-8">
                <img 
                  src={WORDS[currentWordIndex].image} 
                  alt="Desafio" 
                  className="w-80 h-60 object-cover rounded-2xl shadow-lg border-4 border-green-100"
                />
                <div className="absolute -top-4 -right-4 bg-yellow-400 text-white px-4 py-1 rounded-full font-bold shadow">
                  {WORDS[currentWordIndex].category}
                </div>
              </div>

              <div className="flex gap-2 mb-12">
                {WORDS[currentWordIndex].word.split('').map((char, i) => (
                  <div 
                    key={i}
                    id={`input-${i}`}
                    className={`
                      w-12 h-16 md:w-16 md:h-20 
                      border-4 rounded-xl 
                      flex items-center justify-center 
                      text-3xl md:text-5xl font-kids
                      transition-all
                      ${wordProgress[i] ? 'bg-green-100 border-green-500 text-green-700' : 'bg-gray-50 border-gray-200 text-transparent'}
                    `}
                  >
                    {wordProgress[i]}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('').map(l => (
                   <button
                    key={l}
                    onClick={() => {
                      const firstEmpty = wordProgress.indexOf('');
                      if (firstEmpty !== -1) handleWordLetterInput(l, firstEmpty);
                    }}
                    className="w-10 h-10 md:w-12 md:h-12 bg-white border-2 border-gray-200 rounded-lg shadow hover:bg-blue-50 hover:border-blue-400 transition-colors font-bold text-xl flex items-center justify-center"
                   >
                     {l}
                   </button>
                ))}
              </div>

              <div className="mt-12 flex gap-4">
                <button 
                   onClick={() => speakText(WORDS[currentWordIndex].word)}
                   className="flex items-center gap-2 bg-blue-100 text-blue-600 px-6 py-3 rounded-full font-bold hover:bg-blue-200 transition-colors"
                >
                  <Speaker size={20} /> Ouvir Palavra
                </button>
                <button 
                  onClick={nextWord}
                  className="flex items-center gap-2 bg-green-500 text-white px-8 py-3 rounded-full font-bold hover:bg-green-600 transition-all shadow-lg"
                >
                  Próxima <ArrowRight size={20} />
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === GameMode.CHAT && (
          <ChatWithMonster onClose={() => {
            setMode(GameMode.HOME);
            unlockAchievement('chat_buddy');
          }} />
        )}
      </main>

      {/* Footer Navigation (Mobile friendly) */}
      <nav className="bg-white border-t border-gray-100 p-2 sm:hidden flex justify-around sticky bottom-0">
        <button onClick={() => setMode(GameMode.HOME)} className={`p-3 rounded-xl ${mode === GameMode.HOME ? 'bg-blue-100 text-blue-600' : 'text-gray-400'}`}>
          <Home />
        </button>
        <button onClick={() => setMode(GameMode.ALPHABET)} className={`p-3 rounded-xl ${mode === GameMode.ALPHABET ? 'bg-blue-100 text-blue-600' : 'text-gray-400'}`}>
          <Palette />
        </button>
        <button onClick={() => setMode(GameMode.WORDS)} className={`p-3 rounded-xl ${mode === GameMode.WORDS ? 'bg-blue-100 text-blue-600' : 'text-gray-400'}`}>
          <BookOpen />
        </button>
      </nav>

      {/* Styles for shake animation */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
          border-color: #ef4444 !important;
        }
      `}</style>
    </div>
  );
};

export default App;
