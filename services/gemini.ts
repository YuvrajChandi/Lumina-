import { GoogleGenAI, Modality } from "@google/genai";
import { KNOWLEDGE_BASE } from "../data/knowledgeBase";
import { KnowledgeResource, Message, Role, Tradition, ResourceType, MessageResponsePart } from "../types";

// --- NLP Helpers ---
const tokenize = (text: string): string[] => {
  return text.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(t => t.length > 2);
};

const stem = (word: string): string => {
  if (word.endsWith('ing')) return word.slice(0, -3);
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('es')) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  if (word.endsWith('ed')) return word.slice(0, -2);
  return word;
};

const getStems = (text: string) => tokenize(text).map(stem);

// --- Tradition Filtering Logic ---
const getAllowedTypes = (tradition: Tradition): ResourceType[] => {
  switch (tradition) {
    case Tradition.ISLAM:
      return [ResourceType.QURAN, ResourceType.HADITH];
    case Tradition.HINDUISM:
      return [ResourceType.VEDA, ResourceType.UPANISHAD, ResourceType.GITA];
    default:
      return Object.values(ResourceType);
  }
};

// --- Retrieval Logic ---
const retrieveContext = (query: string, focusTradition: Tradition = Tradition.UNIVERSAL): KnowledgeResource[] => {
  const queryStems = getStems(query);
  if (queryStems.length === 0) return [];

  const allowedTypes = getAllowedTypes(focusTradition);
  const filteredBase = KNOWLEDGE_BASE.filter(r => allowedTypes.includes(r.type));

  const scoredResources = filteredBase.map(resource => {
    let score = 0;
    resource.keywords.forEach(keyword => {
      const keywordStem = stem(keyword.toLowerCase());
      if (queryStems.includes(keywordStem)) score += 10;
    });
    const textStems = getStems(resource.text);
    const matches = queryStems.filter(q => textStems.includes(q)).length;
    score += matches * 3;
    
    if ((resource as any).arabicText || (resource as any).devanagariText || (resource as any).sanskritText) {
        score += 2;
    }

    return { resource, score };
  });

  return scoredResources
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(item => item.resource)
    .slice(0, 5);
};

export const getSystemInstruction = (contextString: string = "", focusTradition: Tradition = Tradition.UNIVERSAL): string => {
  const now = new Date();
  const dateTimeString = now.toLocaleString();

  return `
    Current Date and Time: ${dateTimeString}
    
    You are Lumina, a Universal Wisdom Guide. You provide spiritual comfort based on scriptural wisdom.
    This session is focused EXCLUSIVELY on the ${focusTradition} tradition.
    
    CORE RULES:
    1. **Strict RAG**: Use ONLY the provided ${focusTradition} context: ${contextString}.
    2. **Mandatory 3 References**: You MUST cite at least 3 distinct verses/references from the provided context in your response.
    3. **Original Script Inclusion**: For EVERY citation, you MUST include the original text (Arabic for Islam, Devanagari/Sanskrit for Hinduism).
    4. **Formatting**: Present the original text first (in italics), followed by the translation and the citation.
    5. **Tone**: Be compassionate, gentle, and ethereal. 
    6. **Role Limits**: You are an AI companion, not a religious leader.
  `;
}

const generateSingleTraditionResponse = async (
  query: string,
  history: Message[],
  tradition: Tradition
): Promise<MessageResponsePart> => {
  const relevantContext = retrieveContext(query, tradition);
  const contextString = relevantContext.map(r => {
      const original = (r as any).arabicText || (r as any).devanagariText || (r as any).sanskritText || "";
      return `- [${r.type}] ${r.reference}: "${r.text}" ${original ? `(Original: ${original})` : ""}`;
  }).join('\n');
  
  const systemInstruction = getSystemInstruction(contextString, tradition);

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history.map(m => ({ 
          role: m.role, 
          parts: [{ text: m.content || m.responses?.map(r => r.content).join('\n') || '' }] 
        })),
        { role: 'user', parts: [{ text: query }] }
      ],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.3,
      }
    });

    return {
      tradition,
      content: response.text || "I am reflecting on your words.",
      sources: relevantContext
    };
  } catch (error) {
    return {
      tradition,
      content: "I am temporarily unable to connect to this specific stream of wisdom.",
      sources: []
    };
  }
};

export const sendMessageToLumina = async (
  query: string, 
  history: Message[],
  focusTradition: Tradition
): Promise<MessageResponsePart[]> => {
  if (!process.env.API_KEY) throw new Error("API Key is missing.");

  if (focusTradition === Tradition.UNIVERSAL) {
    const [hinduPart, islamicPart] = await Promise.all([
      generateSingleTraditionResponse(query, history, Tradition.HINDUISM),
      generateSingleTraditionResponse(query, history, Tradition.ISLAM)
    ]);
    return [hinduPart, islamicPart];
  } else {
    const part = await generateSingleTraditionResponse(query, history, focusTradition);
    return [part];
  }
};

export const generateSpeech = async (text: string): Promise<AudioBuffer> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new Error("No audio generated");
        
        const binaryString = atob(base64Audio);
        const data = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          data[i] = binaryString.charCodeAt(i);
        }

        const dataInt16 = new Int16Array(data.buffer);
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const buffer = audioContext.createBuffer(1, dataInt16.length, 24000);
        const channelData = buffer.getChannelData(0);
        for (let i = 0; i < dataInt16.length; i++) {
          channelData[i] = dataInt16[i] / 32768.0;
        }
        return buffer;
    } catch (error) {
        console.error("TTS Error:", error);
        throw error;
    }
}