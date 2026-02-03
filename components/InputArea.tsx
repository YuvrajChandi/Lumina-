import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Mic } from 'lucide-react';

interface InputAreaProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  placeholder?: string;
  onMicClick: () => void;
}

const InputArea: React.FC<InputAreaProps> = ({ onSend, isLoading, placeholder, onMicClick }) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input);
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 80) + 'px';
    }
  }, [input]);

  return (
    <div className="bg-stone-50/50 backdrop-blur-md border-t border-stone-100/50 p-3 sticky bottom-0 z-10">
      <div className="max-w-2xl mx-auto relative px-2">
        <form 
          onSubmit={handleSubmit} 
          className="relative flex items-end gap-1.5 glass bg-white p-0.5 rounded-xl border border-stone-200/60 shadow-md focus-within:shadow-lg focus-within:border-amber-500/20 transition-all duration-300"
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder || "Consult the scriptures..."}
            className="w-full bg-transparent border-none focus:ring-0 resize-none py-1.5 pl-4 pr-14 max-h-24 min-h-[32px] text-[12px] text-stone-800 placeholder-stone-300 font-medium leading-normal"
            rows={1}
            disabled={isLoading}
          />
          
          <div className="absolute right-1 bottom-1 flex items-center gap-0.5">
            <button
              type="button"
              onClick={onMicClick}
              disabled={isLoading}
              className="p-1 rounded-lg text-stone-300 hover:text-amber-500 hover:bg-stone-50 transition-all"
              title="Speak"
            >
              <Mic size={14} />
            </button>

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className={`p-1.5 rounded-lg transition-all ${
                input.trim() && !isLoading
                  ? 'bg-stone-800 text-amber-500 hover:bg-stone-950 shadow-sm'
                  : 'bg-stone-50 text-stone-200'
              }`}
            >
              {isLoading ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            </button>
          </div>
        </form>
        <p className="text-[7px] text-stone-300 font-bold uppercase tracking-[0.3em] text-center mt-1.5 opacity-40">
          Guided by Scripture • Comparative Wisdom Engine
        </p>
      </div>
    </div>
  );
};

export default InputArea;