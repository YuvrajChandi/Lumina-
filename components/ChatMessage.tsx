
import React, { useState, useRef } from 'react';
import { Message, Role, MessageResponsePart, Tradition } from '../types';
import { User, Copy, Check, ThumbsUp, ThumbsDown, Volume2, Pause, Play, Loader2, BookOpen, MessageSquare, CornerDownRight } from 'lucide-react';
import { marked } from 'marked';
import { generateSpeech } from '../services/gemini';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === Role.USER;
  const [copiedTradition, setCopiedTradition] = useState<Tradition | null>(null);
  const [rating, setRating] = useState<{[key: string]: 'up' | 'down' | null}>({});
  const [showFeedback, setShowFeedback] = useState<{[key: string]: boolean}>({});
  
  // TTS State
  const [audioState, setAudioState] = useState<{[key: string]: 'idle' | 'loading' | 'playing' | 'paused'}>({});
  const audioContexts = useRef<{[key: string]: AudioContext}>({});

  const getHtml = (markdown?: any) => {
    // Explicitly check for null, undefined, or empty/non-string values before calling marked
    if (markdown === null || markdown === undefined || typeof markdown !== 'string' || markdown.trim() === '') {
      return { __html: '' };
    }
    try {
      return { __html: marked.parse(markdown) as string };
    } catch (e) {
      console.error("Marked parsing error", e);
      return { __html: String(markdown) };
    }
  };

  const handleCopy = async (text: string, tradition: Tradition) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTradition(tradition);
      setTimeout(() => setCopiedTradition(null), 2000);
    } catch (err) { console.error(err); }
  };

  const handleRating = (tradId: string, type: 'up' | 'down') => {
    setRating(prev => ({ ...prev, [tradId]: prev[tradId] === type ? null : type }));
    if (type === 'down') setShowFeedback(prev => ({ ...prev, [tradId]: !prev[tradId] }));
  };

  const handleTTS = async (text: string, tradId: string) => {
    const currentState = audioState[tradId] || 'idle';

    if (currentState === 'playing') {
      if (audioContexts.current[tradId]) {
        audioContexts.current[tradId].suspend();
        setAudioState(prev => ({ ...prev, [tradId]: 'paused' }));
      }
      return;
    }

    if (currentState === 'paused') {
      if (audioContexts.current[tradId]) {
        audioContexts.current[tradId].resume();
        setAudioState(prev => ({ ...prev, [tradId]: 'playing' }));
      }
      return;
    }

    // New Playback
    setAudioState(prev => ({ ...prev, [tradId]: 'loading' }));
    try {
      const buffer = await generateSpeech(text);
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContexts.current[tradId] = ctx;
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      source.onended = () => {
        setAudioState(prev => ({ ...prev, [tradId]: 'idle' }));
        delete audioContexts.current[tradId];
      };

      source.start(0);
      setAudioState(prev => ({ ...prev, [tradId]: 'playing' }));
    } catch (e) {
      console.error(e);
      setAudioState(prev => ({ ...prev, [tradId]: 'idle' }));
    }
  };

  if (isUser) {
    return (
      <div className="flex w-full justify-end mb-3 animate-in fade-in slide-in-from-right-2 duration-300 px-4 md:px-12">
        <div className="flex items-start gap-2 flex-row-reverse max-w-[80%] md:max-w-[70%]">
          <div className="flex-shrink-0 w-6 h-6 rounded bg-stone-800 flex items-center justify-center text-amber-500 shadow-xs mt-0.5">
            <User size={12} />
          </div>
          <div className="px-3.5 py-2 rounded-xl rounded-tr-none bg-stone-800 text-stone-100 text-[12px] leading-relaxed shadow-sm">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mb-6 animate-in fade-in duration-500 px-4 md:px-12">
      <div className={`grid grid-cols-1 ${message.responses && message.responses.length > 1 ? 'md:grid-cols-2' : 'max-w-3xl mx-auto w-full'} gap-3 w-full`}>
        {message.responses?.map((resp: MessageResponsePart, idx) => {
          const tradId = `${message.id}-${resp.tradition}`;
          const ttsState = audioState[tradId] || 'idle';
          
          return (
            <div key={idx} className="flex flex-col gap-1.5 w-full animate-in slide-in-from-bottom-2 duration-500" style={{ animationDelay: `${idx * 100}ms` }}>
               <div className="flex items-center justify-between px-1.5">
                 <div className="flex items-center gap-1.5">
                    <div className={`w-1 h-1 rounded-full ${resp.tradition === Tradition.HINDUISM ? 'bg-orange-400' : 'bg-stone-400'}`}></div>
                    <span className="text-[9px] font-bold text-stone-400 uppercase tracking-widest">{resp.tradition}</span>
                 </div>
                 <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => handleTTS(resp.content, tradId)} 
                      disabled={ttsState === 'loading'}
                      className="text-stone-300 hover:text-amber-600 transition-colors p-1" 
                      title={ttsState === 'playing' ? "Pause" : ttsState === 'paused' ? "Resume" : "Read Aloud"}
                    >
                      {ttsState === 'loading' ? <Loader2 size={10} className="animate-spin" /> : 
                       ttsState === 'playing' ? <Pause size={10} /> : 
                       ttsState === 'paused' ? <Play size={10} /> : <Volume2 size={10} />}
                    </button>
                    <button onClick={() => handleCopy(resp.content, resp.tradition)} className="text-stone-300 hover:text-amber-600 transition-colors p-1">
                      {copiedTradition === resp.tradition ? <Check size={10} className="text-amber-600" /> : <Copy size={10} />}
                    </button>
                 </div>
               </div>

               <div className="glass bg-white/80 p-4 rounded-xl shadow-xs border border-stone-200/40 relative">
                 <div className="prose prose-stone prose-xs max-w-none text-stone-800 text-[12px]" dangerouslySetInnerHTML={getHtml(resp.content)} />
                 
                 {resp.sources && resp.sources.length > 0 && (
                   <div className="mt-3 pt-2.5 border-t border-stone-100">
                     <div className="flex items-center gap-1 text-[8px] font-bold text-stone-300 uppercase tracking-[0.2em] mb-1.5">
                        <BookOpen size={9} /> <span>Foundation References</span>
                     </div>
                     <div className="space-y-1.5">
                        {resp.sources.map(s => {
                          const original = (s as any).arabicText || (s as any).devanagariText || (s as any).sanskritText;
                          return (
                            <div key={s.id} className="text-[10px] leading-tight text-stone-500 bg-stone-50/50 p-2 rounded-lg border border-stone-100 flex flex-col gap-1">
                               <div className="flex items-start gap-1.5">
                                 <CornerDownRight size={9} className="mt-0.5 text-stone-200 flex-shrink-0" />
                                 <span className="font-bold text-stone-700">{s.reference}</span>
                               </div>
                               {original && (
                                 <div className="pl-3.5 text-[11px] font-serif text-stone-600 leading-normal" dir={s.type === 'Quran' || s.type === 'Hadith' ? 'rtl' : 'ltr'}>
                                   {original}
                                 </div>
                               )}
                               <div className="pl-3.5 opacity-70 italic text-[9px]">"{s.text}"</div>
                            </div>
                          );
                        })}
                     </div>
                   </div>
                 )}

                 {/* Feedback System */}
                 <div className="mt-2.5 pt-2 border-t border-stone-50 flex items-center justify-between">
                    <div className="flex items-center gap-0.5">
                      <button 
                        onClick={() => handleRating(tradId, 'up')} 
                        className={`p-1 rounded-md transition-all ${rating[tradId] === 'up' ? 'text-teal-600 bg-teal-50' : 'text-stone-300 hover:text-teal-500'}`}
                        title="Helpful"
                      >
                        <ThumbsUp size={10} className={rating[tradId] === 'up' ? 'fill-current' : ''} />
                      </button>
                      <button 
                        onClick={() => handleRating(tradId, 'down')} 
                        className={`p-1 rounded-md transition-all ${rating[tradId] === 'down' ? 'text-red-500 bg-red-50' : 'text-stone-300 hover:text-red-400'}`}
                        title="Not Helpful"
                      >
                        <ThumbsDown size={10} className={rating[tradId] === 'down' ? 'fill-current' : ''} />
                      </button>
                    </div>
                    
                    <button 
                      onClick={() => setShowFeedback(prev => ({...prev, [tradId]: !prev[tradId]}))}
                      className={`text-[8px] font-bold flex items-center gap-1 transition-all ${showFeedback[tradId] ? 'text-amber-600' : 'text-stone-300 hover:text-stone-500'}`}
                    >
                      <MessageSquare size={9} /> {showFeedback[tradId] ? 'CLOSE FEEDBACK' : 'REPORT ISSUE'}
                    </button>
                 </div>

                 {/* Collapsible Feedback Form */}
                 {showFeedback[tradId] && (
                   <div className="mt-2.5 p-2.5 bg-stone-50 border border-stone-100 rounded-lg animate-in slide-in-from-top-1 duration-300">
                      <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-1.5 pl-1">Refine Wisdom Engine</p>
                      <div className="flex flex-wrap gap-1 mb-2">
                         {['Inaccurate', 'Out of context', 'Bad citation'].map(r => (
                           <button key={r} className="px-1.5 py-0.5 bg-white border border-stone-200 text-stone-500 text-[8px] font-bold rounded hover:bg-stone-100">{r}</button>
                         ))}
                      </div>
                      <textarea className="w-full bg-white border border-stone-200 rounded-lg p-1.5 text-[10px] placeholder-stone-300 focus:ring-1 focus:ring-amber-500/20 outline-none mb-2" placeholder="Details..." rows={2} />
                      <button className="w-full bg-stone-800 text-white text-[9px] font-bold py-1.5 rounded-lg hover:bg-stone-950 uppercase tracking-wider">Submit Report</button>
                   </div>
                 )}
               </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ChatMessage;
