import React, { useState, useRef, useEffect } from 'react';
import { Menu, Sparkles, Compass, Loader2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import InputArea from './components/InputArea';
import DailyInspirationCard from './components/DailyInspirationCard';
import AuthModal from './components/AuthModal';
import LiveVoiceInterface from './components/LiveVoiceInterface';
import { sendMessageToLumina } from './services/gemini';
import { saveMessage, getChat, getChatSessions, checkRateLimit, createSession } from './services/storage';
import { supabase, signOut } from './services/supabase';
import { Message, Role, ChatSession, Tradition } from './types';

const generateId = () => crypto.randomUUID();

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [focusTradition, setFocusTradition] = useState<Tradition>(Tradition.UNIVERSAL);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => generateId());
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rateLimitExceeded, setRateLimitExceeded] = useState(false);
  const [isLiveActive, setIsLiveActive] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) loadUserPreference(session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) loadUserPreference(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadUserPreference = async (userId: string) => {
    try {
      const { data } = await supabase.from('profiles').select('preferred_tradition').eq('id', userId).maybeSingle();
      if (data?.preferred_tradition) setFocusTradition(data.preferred_tradition as Tradition);
    } catch (e) { console.error(e); }
  };

  const handleSetTradition = async (tradition: Tradition) => {
    setFocusTradition(tradition);
    setIsSyncing(true);
    if (session?.user) {
      try {
        await supabase.from('profiles').upsert({ id: session.user.id, preferred_tradition: tradition, email: session.user.email }, { onConflict: 'id' });
      } catch (e) { console.error(e); } finally { setIsSyncing(false); }
    } else { setIsSyncing(false); }
  };

  useEffect(() => {
    if (session) getChatSessions().then(setSessions);
  }, [session, currentSessionId]);

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); };
  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleNewChat = async () => {
    const newId = generateId();
    setCurrentSessionId(newId);
    setMessages([]);
    setSidebarOpen(false);
    await createSession(newId, "New Session", "Beginning...");
    getChatSessions().then(setSessions);
  };

  const handleLoadChat = async (sessionId: string) => {
    if (sessionId === currentSessionId) return;
    setIsLoading(true);
    const loadedMessages = await getChat(sessionId);
    setCurrentSessionId(sessionId);
    setMessages(loadedMessages);
    setSidebarOpen(false);
    setIsLoading(false);
  };

  const handleSendMessage = async (text: string) => {
    const canProceed = await checkRateLimit();
    if (!canProceed) { setRateLimitExceeded(true); return; }

    const userMsg: Message = { id: generateId(), role: Role.USER, content: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    await saveMessage(currentSessionId, userMsg);

    try {
      const parts = await sendMessageToLumina(text, messages, focusTradition);
      const aiMsg: Message = { id: generateId(), role: Role.ASSISTANT, content: "", responses: parts };
      setMessages(prev => [...prev, aiMsg]);
      await saveMessage(currentSessionId, aiMsg);
      getChatSessions().then(setSessions);
    } catch (error) {
      setMessages(prev => [...prev, { id: generateId(), role: Role.ASSISTANT, content: "Wisdom stream unreachable." }]);
    } finally { setIsLoading(false); }
  };

  if (!session) return <AuthModal />;

  return (
    <div className="flex h-screen bg-stone-50/20 text-stone-800 font-sans overflow-hidden">
      {isLiveActive && <LiveVoiceInterface onClose={() => setIsLiveActive(false)} />}
      <Sidebar 
        isOpen={sidebarOpen} toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onSelectTopic={handleSendMessage} onNewChat={handleNewChat}
        sessions={sessions} onLoadChat={handleLoadChat}
        currentSessionId={currentSessionId} onSignOut={signOut}
        userEmail={session.user?.email} focusTradition={focusTradition}
        onSetTradition={handleSetTradition} isSyncing={isSyncing}
      />

      <div className="flex-1 flex flex-col h-full relative w-full overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between px-5 py-1.5 border-b border-stone-200/50 bg-stone-50/90 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 text-stone-700 bg-stone-200/50 rounded-lg">
                <Menu size={14} />
            </button>
            <div className="flex flex-col">
              <span className="font-display font-bold text-sm text-stone-900 leading-none">Lumina</span>
              <span className="text-[7px] font-bold text-amber-600 uppercase tracking-widest mt-0.5">{focusTradition}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <div className="hidden md:flex items-center gap-1 px-3 py-0.5 rounded-full border border-stone-200/50 bg-stone-100/30 text-[8px] font-bold text-stone-400 uppercase tracking-widest">
                <Sparkles size={8} className="text-amber-500" />
                Comparative Study
             </div>
             <Compass className="text-stone-300 w-3.5 h-3.5" />
          </div>
        </div>

        {/* Dense Scroll Area */}
        <div className="flex-1 overflow-y-auto scroll-smooth py-4 custom-scrollbar">
          <div className="w-full">
            {messages.length === 0 && (
              <div className="animate-in fade-in zoom-in duration-500 max-w-xl mx-auto px-4 mt-2">
                <DailyInspirationCard />
                <div className="text-center py-8">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-amber-500 mx-auto mb-4 shadow-sm border border-stone-200 animate-float">
                     <Sparkles size={18} />
                  </div>
                  <h2 className="font-display text-lg text-stone-900 mb-1 font-bold">Ask the Great Traditions</h2>
                  <p className="text-stone-400 max-w-xs mx-auto text-[10px] font-medium leading-normal opacity-80">
                    Symmetrically bridge gaps between scriptural foundations.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {messages.map(msg => <ChatMessage key={msg.id} message={msg} />)}
              {isLoading && (
                <div className="flex justify-start w-full mb-4 animate-in slide-in-from-left-2 duration-300 px-4 md:px-12">
                   <div className="flex items-center gap-2 bg-white/40 glass px-3 py-2 rounded-lg border border-stone-200/40 shadow-xs">
                      {/* Fixed: Loader2 icon was used without being imported */}
                      <Loader2 size={10} className="text-amber-500 animate-spin" />
                      <span className="text-[8px] font-bold text-stone-400 uppercase tracking-widest">Consulting...</span>
                   </div>
                </div>
              )}
              <div ref={messagesEndRef} className="h-4" />
            </div>
          </div>
        </div>

        <InputArea 
          onSend={handleSendMessage} 
          isLoading={isLoading || rateLimitExceeded} 
          placeholder={rateLimitExceeded ? "Cooldown." : "Inquire..."}
          onMicClick={() => setIsLiveActive(true)}
        />
      </div>
    </div>
  );
};

export default App;