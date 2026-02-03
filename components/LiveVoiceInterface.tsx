
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { Mic, X, Key, ShieldAlert } from 'lucide-react';
import { getSystemInstruction } from '../services/gemini';
import { Tradition } from '../types';

interface LiveVoiceInterfaceProps {
  onClose: () => void;
}

// Define the AIStudio interface to match the environment's expectations
interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

// Fix: Make aistudio optional to match the global declaration's modifiers and resolve "identical modifiers" error
declare global {
  interface Window {
    aistudio?: AIStudio;
  }
}

const LiveVoiceInterface: React.FC<LiveVoiceInterfaceProps> = ({ onClose }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [status, setStatus] = useState("Initializing...");
  const [needsKey, setNeedsKey] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);

  // Refs for Audio Handling
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Connection
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const closeRef = useRef<() => void>(() => {});

  useEffect(() => {
    checkInitialState();
    return () => {
      stopSession();
    };
  }, []);

  const checkInitialState = async () => {
    try {
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          setNeedsKey(true);
          setStatus("Paid API Key Required");
          return;
        }
      }
      startSession();
    } catch (e) {
      console.error("Error checking initial state", e);
      startSession(); // Fallback to attempting session
    }
  };

  const handleSelectKey = async () => {
    try {
      if (window.aistudio) {
        await window.aistudio.openSelectKey();
        setNeedsKey(false);
        startSession();
      }
    } catch (e) {
      console.error("Error opening key selector", e);
    }
  };

  const startSession = async () => {
    try {
      setPermError(null);
      
      // 1. Microphone Stream Request
      setStatus("Requesting Microphone...");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
      } catch (micError: any) {
        console.error("Microphone access failed", micError);
        setPermError("Microphone permission was denied. Please check your browser settings.");
        setStatus("Access Denied");
        return;
      }

      // 2. Audio Context Setup
      setStatus("Preparing Audio...");
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000
      });

      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000
      });
      inputSourceRef.current = inputAudioContext.createMediaStreamSource(stream);
      processorRef.current = inputAudioContext.createScriptProcessor(4096, 1, 1);

      // 3. Connect to Live API
      setStatus("Connecting to Lumina...");
      // Always use process.env.API_KEY directly and create instance right before use
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setStatus("Wisdom Stream Active");
            
            processorRef.current!.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              // CRITICAL: Solely rely on sessionPromise resolves
              sessionPromiseRef.current?.then(session => {
                  session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            inputSourceRef.current?.connect(processorRef.current!);
            processorRef.current?.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              setIsTalking(true);
              setStatus("Lumina is speaking...");
              await playAudioChunk(base64Audio);
            }

            if (message.serverContent?.turnComplete) {
               setIsTalking(false);
               setStatus("Listening...");
            }
          },
          onclose: () => {
            onClose();
          },
          onerror: (err: any) => {
            console.error("Live session error", err);
            const errMsg = err?.message || String(err);
            // Re-prompt for key if "entity not found" error occurs as per guide
            if (errMsg.includes("Requested entity was not found") || errMsg.includes("Permission denied")) {
               setPermError("Access Denied: You may need a paid API key for this model.");
               setNeedsKey(true);
            }
            setStatus("Connection Error");
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: getSystemInstruction("You are Lumina, a wise companion responding via voice.", Tradition.UNIVERSAL)
        }
      };

      const sessionPromise = ai.live.connect(config);
      sessionPromiseRef.current = sessionPromise;

      sessionPromise.then(session => {
          closeRef.current = () => {
            try { session.close(); } catch(e) {}
          };
      });

    } catch (error: any) {
      console.error("Failed to start live session", error);
      setStatus("Initialization Failed");
    }
  };

  const stopSession = () => {
    if (closeRef.current) closeRef.current();
    streamRef.current?.getTracks().forEach(track => track.stop());
    processorRef.current?.disconnect();
    inputSourceRef.current?.disconnect();
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch(e) {}
    });
  };

  const playAudioChunk = async (base64Audio: string) => {
    if (!audioContextRef.current) return;

    // Use manual decoding as required by the Live API guide
    const bytes = decode(base64Audio);
    const audioBuffer = await decodeAudioData(bytes, audioContextRef.current, 24000, 1);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    
    const currentTime = audioContextRef.current.currentTime;
    // Track nextStartTime to ensure gapless playback
    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, currentTime);
    
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;
    
    sourcesRef.current.add(source);
    source.onended = () => {
        sourcesRef.current.delete(source);
        if (sourcesRef.current.size === 0) {
            setIsTalking(false);
            setStatus("Listening...");
        }
    };
  };

  // Manual encode/decode implementations as per Google GenAI guide
  function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }

  function encode(bytes: Uint8Array) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function createBlob(data: Float32Array): Blob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768; // Standard PCM scaling
    }
    
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/95 backdrop-blur-md p-4 animate-in fade-in duration-300">
      <div className="flex flex-col items-center justify-center w-full max-w-sm text-center">
        
        <div className={`mb-8 transition-all duration-500 ${isTalking ? 'scale-110' : 'scale-100'}`}>
          <div className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl relative ${
             isConnected ? 'bg-amber-600' : 'bg-stone-700'
          }`}>
             {isConnected && (
                 <>
                   <div className={`absolute inset-0 rounded-full bg-amber-400 opacity-20 animate-ping ${isTalking ? 'duration-1000' : 'duration-[3000ms]'}`}></div>
                   <div className={`absolute inset-[-10px] rounded-full bg-amber-500 opacity-10 animate-pulse`}></div>
                 </>
             )}
             
             {permError ? <ShieldAlert className="w-12 h-12 text-red-400" /> : <Mic className="w-12 h-12 text-white" />}
          </div>
        </div>

        <h3 className="text-2xl font-display font-bold text-white mb-2">Wisdom Dialogue</h3>
        
        {permError ? (
           <div className="px-6 py-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-8">
             <p className="text-red-300 text-xs font-medium leading-relaxed">
               {permError}
             </p>
           </div>
        ) : (
          <p className="text-amber-200/80 mb-8 font-medium tracking-wide min-h-[1.5em]">
              {status}
          </p>
        )}

        <div className="flex items-center gap-4">
          {needsKey && (
            <button 
              onClick={handleSelectKey}
              className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-full transition-all transform hover:scale-105 font-bold text-sm shadow-lg"
            >
              <Key size={18} />
              Select Paid Key
            </button>
          )}

          <button 
            onClick={onClose}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-full p-4 transition-all transform hover:scale-105"
          >
            <X size={24} />
          </button>
        </div>

        {needsKey && (
          <p className="mt-4 text-stone-400 text-[10px] max-w-[240px]">
            Lumina Live requires a paid Google Cloud project. 
            Visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-amber-500 underline">Billing Docs</a> for info.
          </p>
        )}

        <p className="mt-8 text-stone-500 text-[10px] uppercase tracking-widest font-bold">
           Lumina Live • Scriptural Voice Interface
        </p>
      </div>
    </div>
  );
};

export default LiveVoiceInterface;
