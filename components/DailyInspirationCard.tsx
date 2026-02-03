import React, { useEffect, useState } from 'react';
import { getRandomInspiration } from '../data/knowledgeBase';
import { KnowledgeResource, ResourceType } from '../types';
import { Sparkles, Compass } from 'lucide-react';

const DailyInspirationCard: React.FC = () => {
  const [inspiration, setInspiration] = useState<KnowledgeResource | null>(null);

  useEffect(() => {
    setInspiration(getRandomInspiration());
  }, []);

  if (!inspiration) return null;

  const isIslamic = inspiration.type === ResourceType.QURAN || inspiration.type === ResourceType.HADITH;
  const scriptText = isIslamic 
    ? (inspiration as any).arabicText 
    : (inspiration as any).devanagariText || (inspiration as any).sanskritText;

  return (
    <div className="relative mx-auto max-w-xl overflow-hidden rounded-3xl bg-stone-900 p-8 text-stone-100 shadow-xl border border-stone-800 group">
      {/* Subtle Textures */}
      <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-500/5 blur-[60px] group-hover:bg-amber-500/10 transition-all duration-1000"></div>
      <div className="absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-teal-500/5 blur-[60px] group-hover:bg-teal-500/10 transition-all duration-1000"></div>
      
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="mb-5 flex items-center justify-center rounded-xl bg-white/5 p-2 backdrop-blur-md border border-white/5 shadow-inner">
          <Sparkles className="h-4 w-4 text-amber-400" />
        </div>
        
        {scriptText && (
          <p 
            className={`font-serif text-xl md:text-3xl mb-5 leading-tight text-stone-50 opacity-90 ${isIslamic ? 'rtl' : ''}`} 
            dir={isIslamic ? 'rtl' : 'ltr'}
          >
            {scriptText}
          </p>
        )}
        
        <div className="mb-6 max-w-md">
          <p className="font-display text-sm md:text-base font-light italic text-stone-300 leading-relaxed tracking-wide">
            "{inspiration.text}"
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="h-px w-6 bg-stone-700"></div>
          <div className="flex items-center gap-1.5">
             <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-500/80">
               {inspiration.reference}
             </span>
          </div>
          <div className="h-px w-6 bg-stone-700"></div>
        </div>
      </div>
    </div>
  );
};

export default DailyInspirationCard;