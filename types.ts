export enum Role {
  USER = 'user',
  ASSISTANT = 'model',
  SYSTEM = 'system'
}

export enum Tradition {
  UNIVERSAL = 'UNIVERSAL',
  ISLAM = 'ISLAM',
  HINDUISM = 'HINDUISM'
}

export enum ResourceType {
  QURAN = 'Quran',
  HADITH = 'Hadith',
  VEDA = 'Veda',
  UPANISHAD = 'Upanishad',
  GITA = 'Gita'
}

export interface IslamicResource {
  id: string;
  type: ResourceType.QURAN | ResourceType.HADITH;
  reference: string;
  text: string;
  arabicText?: string;
  keywords: string[];
}

export interface VedicResource {
  id: string;
  type: ResourceType.VEDA | ResourceType.UPANISHAD | ResourceType.GITA;
  reference: string;
  text: string;
  sanskritText?: string;
  devanagariText?: string;
  keywords: string[];
}

export type KnowledgeResource = IslamicResource | VedicResource;

export interface MessageResponsePart {
  tradition: Tradition;
  content: string;
  sources: KnowledgeResource[];
}

export interface Message {
  id: string;
  role: Role;
  content: string; // Used for User messages
  responses?: MessageResponsePart[]; // Used for Assistant messages in comparative mode
  isThinking?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  date: string;
  preview: string;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}