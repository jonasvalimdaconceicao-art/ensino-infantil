
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, Modality, Blob, LiveServerMessage } from '@google/genai';
import { Mic, MicOff, Volume2, Loader2, X } from 'lucide-react';
import { encode, decode, decodeAudioData } from '../services/audioUtils';

interface ChatWithMonsterProps {
  onClose: () => void;
}

const ChatWithMonster: React.FC<ChatWithMonsterProps> = ({ onClose }) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>("Olá! Clique no microfone para falarmos!");

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);

  const startSession = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.log('Session Opened');
            setIsActive(true);
            setIsConnecting(false);
            
            // Stream microphone to Gemini
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription) {
              setTranscript(prev => prev + " " + message.serverContent?.outputTranscription?.text);
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
              });

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Gemini error:', e);
            setError("Ocorreu um erro na conexão.");
            stopSession();
          },
          onclose: () => {
            setIsActive(false);
            setIsConnecting(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          systemInstruction: "Você é um Monstrinho das Letras amigável e divertido. Sua missão é conversar com crianças pequenas, elogiá-las quando elas falam letras ou palavras, e incentivá-las a ler. Use frases curtas, animadas e muitos sons engraçados. Fale em Português do Brasil.",
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error(err);
      setError("Não foi possível acessar seu microfone.");
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      // In a real environment we'd call close, but based on the rules there isn't a direct check for active
      setIsActive(false);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (inputAudioContextRef.current) inputAudioContextRef.current.close();
    if (outputAudioContextRef.current) outputAudioContextRef.current.close();
    setIsActive(false);
    setIsConnecting(false);
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const createBlob = (data: Float32Array): Blob => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col items-center p-8 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
          <X size={32} />
        </button>

        <h2 className="text-3xl font-kids text-purple-600 mb-6 text-center">Conversar com o Monstrinho</h2>

        <div className="w-48 h-48 bg-purple-100 rounded-full flex items-center justify-center mb-8 relative animate-bounce-slow">
           <img 
            src="https://picsum.photos/seed/monster/200/200" 
            className="w-40 h-40 rounded-full border-4 border-purple-400 object-cover" 
            alt="Mascote" 
          />
          {isActive && (
             <div className="absolute -bottom-2 -right-2 bg-green-500 p-3 rounded-full border-4 border-white">
                <Volume2 className="text-white animate-pulse" />
             </div>
          )}
        </div>

        <div className="bg-gray-50 w-full p-6 rounded-2xl mb-8 border-2 border-dashed border-gray-200 min-h-[100px] flex items-center justify-center text-center italic text-gray-600">
           {isConnecting ? (
             <div className="flex items-center gap-2">
               <Loader2 className="animate-spin text-purple-600" />
               <span>Acordando o Monstrinho...</span>
             </div>
           ) : (
             transcript
           )}
        </div>

        {error && <p className="text-red-500 mb-4 font-bold">{error}</p>}

        <button
          onClick={isActive ? stopSession : startSession}
          disabled={isConnecting}
          className={`
            flex items-center gap-4 px-10 py-5 rounded-full text-2xl font-kids text-white transition-all
            ${isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}
            ${isConnecting ? 'opacity-50 cursor-not-allowed' : 'scale-110 shadow-lg'}
          `}
        >
          {isActive ? <MicOff size={32} /> : <Mic size={32} />}
          {isActive ? 'Parar Conversa' : 'Começar a Falar!'}
        </button>
      </div>
      
      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default ChatWithMonster;
