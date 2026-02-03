import React from 'react';
import { Plus, LogOut, User as UserIcon, Compass, RefreshCcw } from 'lucide-react';
import { ChatSession, Tradition } from '../types';

interface SidebarProps {
  onSelectTopic: (topic: string) => void;
  isOpen: boolean;
  toggleSidebar: () => void;
  onNewChat: () => void;
  sessions: ChatSession[];
  onLoadChat: (sessionId: string) => void;
  currentSessionId: string;
  onSignOut: () => void;
  userEmail?: string;
  focusTradition: Tradition;
  onSetTradition: (tradition: Tradition) => void;
  isSyncing?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  toggleSidebar, 
  onNewChat,
  sessions,
  onLoadChat,
  currentSessionId,
  onSignOut,
  userEmail,
  focusTradition,
  onSetTradition,
  isSyncing = false
}) => {
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-stone-900/10 backdrop-blur-md z-20 md:hidden" onClick={toggleSidebar} />
      )}

      <div className={`fixed inset-y-0 left-0 z-30 w-64 glass border-r border-stone-200/50 transform transition-all duration-300 md:translate-x-0 md:static ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } flex flex-col shadow-xl md:shadow-none`}>
        
        {/* Compact Header */}
        <div className="p-4 pb-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 bg-stone-800 rounded-lg flex items-center justify-center text-amber-500 font-display font-bold text-lg shadow-sm animate-float">L</div>
            <div>
              <h1 className="font-display text-base text-stone-900 font-bold leading-none">Lumina</h1>
              <p className="text-[8px] text-stone-400 uppercase tracking-widest font-bold mt-0.5">Wisdom Guide</p>
            </div>
          </div>

          <button 
            onClick={() => { onNewChat(); if (window.innerWidth < 768) toggleSidebar(); }}
            className="group w-full flex items-center justify-center gap-1.5 bg-stone-800 hover:bg-stone-900 text-white py-2 rounded-lg transition-all shadow-sm font-bold text-[10px] uppercase tracking-wider"
          >
            <Plus size={12} className="text-amber-500" />
            <span>New Session</span>
          </button>
        </div>

        {/* Dense Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
          <div className="px-1">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[8px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-1">
                <Compass size={10} /> Mode
              </h2>
              {isSyncing && <RefreshCcw size={8} className="text-amber-500 animate-spin" />}
            </div>
            <div className="flex bg-stone-100 border border-stone-200 p-0.5 rounded-lg">
               {Object.values(Tradition).map(t => (
                 <button
                   key={t}
                   onClick={() => onSetTradition(t)}
                   className={`flex-1 py-1 text-[8px] font-bold rounded-md transition-all ${
                     focusTradition === t ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-400 hover:text-stone-600'
                   }`}
                 >
                   {t.slice(0, 4)}
                 </button>
               ))}
            </div>
          </div>

          <div>
            <h2 className="text-[8px] font-bold text-stone-300 uppercase tracking-widest mb-2 px-1">Journey Logs</h2>
            <div className="space-y-0.5">
              {sessions.length === 0 ? (
                <p className="text-[10px] text-stone-300 italic px-2">No history yet</p>
              ) : (
                sessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => { onLoadChat(session.id); if (window.innerWidth < 768) toggleSidebar(); }}
                    className={`w-full px-2.5 py-2 rounded-lg text-[11px] text-left transition-all border ${
                      currentSessionId === session.id 
                        ? 'bg-white border-stone-200 shadow-xs text-stone-900 font-bold' 
                        : 'border-transparent hover:bg-white/40 text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    <div className="truncate">{session.title || 'Wisdom Reflection'}</div>
                    <div className="text-[8px] text-stone-300 mt-0.5">{formatDate(session.date)}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Minimal Footer */}
        <div className="p-3 border-t border-stone-100 bg-stone-50/20">
           <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-6 h-6 rounded-md bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400 flex-shrink-0">
                  <UserIcon size={12} />
                </div>
                <span className="text-[9px] font-bold text-stone-700 truncate max-w-[100px]">{userEmail?.split('@')[0]}</span>
              </div>
              <button onClick={onSignOut} className="text-stone-300 hover:text-stone-600 transition-colors p-1" title="Sign Out">
                <LogOut size={12} />
              </button>
           </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;